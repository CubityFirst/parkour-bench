import * as THREE from 'three';
import { MovementState } from '../game/GameState';
import { CollisionWorld, WallCheckResult } from '../world/CollisionWorld';
import {
  InputSnapshot,
  PLAYER_CONSTANTS,
  PhysicsState,
  applyAirMovement,
  applyGroundMovement,
  getHorizontalForward,
  getHorizontalRight,
  getHorizontalSpeed,
} from './PlayerPhysics';

export interface ParkourEvents {
  jumped: boolean;
  landed: boolean;
  landedStrength: number;
  slideStarted: boolean;
  vaultStarted: boolean;
  mantleStarted: boolean;
  wallRunStarted: boolean;
  wallJumped: boolean;
}

/**
 * Coordinates core movement physics and Mirror's Edge parkour mechanics:
 * - Running & sprinting with momentum
 * - Variable jumping with coyote time and jump buffering
 * - Sliding underneath low obstacles + slide-jumping
 * - Left & right wall-running with wall-jumping and anti-exploit cooldown
 * - Vaulting low obstacles (E key)
 * - Ledge recovery / mantling
 */
export class ParkourSystem {
  public state: MovementState = 'idle';
  public canVaultNow = false;
  public canMantleNow = false;

  // Slide state
  private sliding = false;
  private slideDir = new THREE.Vector3();
  private slideCooldownTimer = 0;

  // Wall-run state
  private wallRunning = false;
  private wallRunSide: 'left' | 'right' = 'right';
  private wallRunNormal = new THREE.Vector3();
  private wallRunDir = new THREE.Vector3();
  private wallRunTimer = 0;
  private wallRunColliderId = -1;
  private lastWallColliderId = -1;
  private wallCooldownTimer = 0;

  // Vault / Mantle scripted arc state
  private activeAction: 'none' | 'vault' | 'mantle' = 'none';
  private actionTimer = 0;
  private actionDuration = 0.25;
  private actionStart = new THREE.Vector3();
  private actionEnd = new THREE.Vector3();
  private actionPeakY = 0;
  private actionExitVel = new THREE.Vector3();

  // Reusable scratch vectors
  private readonly fwd = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly wishDir = new THREE.Vector3();

  public reset(): void {
    this.state = 'idle';
    this.canVaultNow = false;
    this.canMantleNow = false;
    this.sliding = false;
    this.slideCooldownTimer = 0;
    this.wallRunning = false;
    this.wallRunTimer = 0;
    this.wallRunColliderId = -1;
    this.lastWallColliderId = -1;
    this.wallCooldownTimer = 0;
    this.activeAction = 'none';
    this.actionTimer = 0;
  }

  public isWallRunning(): boolean {
    return this.wallRunning;
  }

  public getWallRunSide(): 'left' | 'right' | null {
    return this.wallRunning ? this.wallRunSide : null;
  }

  public isSliding(): boolean {
    return this.sliding;
  }

  public getActionProgress(): { type: 'none' | 'vault' | 'mantle'; t: number } {
    if (this.activeAction === 'none') return { type: 'none', t: 0 };
    return {
      type: this.activeAction,
      t: Math.min(1, this.actionTimer / this.actionDuration),
    };
  }

  public step(
    phys: PhysicsState,
    input: InputSnapshot,
    world: CollisionWorld,
    dt: number
  ): ParkourEvents {
    const events: ParkourEvents = {
      jumped: false,
      landed: false,
      landedStrength: 0,
      slideStarted: false,
      vaultStarted: false,
      mantleStarted: false,
      wallRunStarted: false,
      wallJumped: false,
    };

    phys.wasGrounded = phys.grounded;
    phys.landingImpact = 0;

    // Timers
    if (this.slideCooldownTimer > 0) this.slideCooldownTimer = Math.max(0, this.slideCooldownTimer - dt);
    if (this.wallCooldownTimer > 0) this.wallCooldownTimer = Math.max(0, this.wallCooldownTimer - dt);
    if (phys.coyoteTimer > 0) phys.coyoteTimer = Math.max(0, phys.coyoteTimer - dt);
    if (phys.jumpBufferTimer > 0) phys.jumpBufferTimer = Math.max(0, phys.jumpBufferTimer - dt);

    if (input.jumpPressed) {
      phys.jumpBufferTimer = PLAYER_CONSTANTS.jumpBufferTime;
    }

    getHorizontalForward(phys.yaw, this.fwd);
    getHorizontalRight(phys.yaw, this.right);
    this.wishDir
      .set(0, 0, 0)
      .addScaledVector(this.fwd, input.forward)
      .addScaledVector(this.right, input.right);
    if (this.wishDir.lengthSq() > 1) this.wishDir.normalize();

    // 1. Handle ongoing Vault or Mantle animation
    if (this.activeAction !== 'none') {
      this.actionTimer += dt;
      const t = Math.min(1, this.actionTimer / this.actionDuration);
      const smoothT = t * t * (3 - 2 * t);

      phys.position.x = THREE.MathUtils.lerp(this.actionStart.x, this.actionEnd.x, smoothT);
      phys.position.z = THREE.MathUtils.lerp(this.actionStart.z, this.actionEnd.z, smoothT);

      if (this.activeAction === 'vault') {
        // Parabolic arc over obstacle
        const baseY = THREE.MathUtils.lerp(this.actionStart.y, this.actionEnd.y, smoothT);
        const arcBoost = Math.sin(t * Math.PI) * Math.max(0.2, this.actionPeakY - baseY);
        phys.position.y = baseY + arcBoost;
      } else {
        // Mantle rises swiftly then pulls forward
        const riseT = Math.min(1, t * 1.35);
        const smoothRise = 1 - (1 - riseT) * (1 - riseT);
        phys.position.y = THREE.MathUtils.lerp(this.actionStart.y, this.actionEnd.y, smoothRise);
      }

      phys.height = PLAYER_CONSTANTS.standingHeight;
      phys.velocity.copy(this.actionExitVel);

      if (t >= 1) {
        phys.position.copy(this.actionEnd);
        phys.velocity.copy(this.actionExitVel);
        phys.grounded = this.activeAction === 'mantle';
        this.activeAction = 'none';
      }

      this.canVaultNow = false;
      this.canMantleNow = false;
      this.state = this.activeAction === 'mantle' ? 'mantle' : 'vault';
      return events;
    }

    // 2. Check Vault availability (and trigger on E)
    const vaultTarget = !this.sliding && !this.wallRunning
      ? world.findVaultTarget(phys.position, this.fwd, PLAYER_CONSTANTS.radius, PLAYER_CONSTANTS.standingHeight)
      : null;
    this.canVaultNow = vaultTarget !== null;

    if (vaultTarget && input.vaultPressed) {
      this.startVault(phys, vaultTarget.landingPosition, vaultTarget.peakY);
      events.vaultStarted = true;
      this.state = 'vault';
      return events;
    }

    // 3. Check Ledge Recovery / Mantle when airborne and approaching a rooftop edge
    const mantleTarget = !phys.grounded && !this.wallRunning && phys.velocity.y < 4.5
      ? world.findMantleTarget(phys.position, this.fwd, PLAYER_CONSTANTS.radius, PLAYER_CONSTANTS.standingHeight)
      : null;
    this.canMantleNow = mantleTarget !== null;

    if (mantleTarget && (input.jumpHeld || input.forward > 0.4 || input.vaultPressed)) {
      this.startMantle(phys, mantleTarget.targetPosition);
      events.mantleStarted = true;
      this.state = 'mantle';
      return events;
    }

    // 4. Sliding logic
    if (this.sliding) {
      const horizSpeed = getHorizontalSpeed(phys.velocity);
      const canStand = world.canStandUp(phys.position, PLAYER_CONSTANTS.radius, PLAYER_CONSTANTS.standingHeight);

      // Jump out of slide
      if (phys.jumpBufferTimer > 0 && phys.grounded && canStand) {
        this.sliding = false;
        this.slideCooldownTimer = PLAYER_CONSTANTS.slideCooldown;
        phys.height = PLAYER_CONSTANTS.standingHeight;
        phys.velocity.y = PLAYER_CONSTANTS.jumpVelocity;
        phys.grounded = false;
        phys.coyoteTimer = 0;
        phys.jumpBufferTimer = 0;
        events.jumped = true;
      } else if ((!input.slideHeld || horizSpeed < PLAYER_CONSTANTS.slideStopSpeed || !phys.grounded) && canStand) {
        this.sliding = false;
        this.slideCooldownTimer = PLAYER_CONSTANTS.slideCooldown;
        phys.height = PLAYER_CONSTANTS.standingHeight;
      }
    } else if (
      input.slidePressed &&
      phys.grounded &&
      this.slideCooldownTimer <= 0 &&
      getHorizontalSpeed(phys.velocity) >= PLAYER_CONSTANTS.slideMinSpeed
    ) {
      this.sliding = true;
      phys.height = PLAYER_CONSTANTS.slideHeight;
      const curSpeed = getHorizontalSpeed(phys.velocity);
      const slideSpeed = Math.min(
        PLAYER_CONSTANTS.slideMaxInitialSpeed,
        Math.max(curSpeed + PLAYER_CONSTANTS.slideBoost, PLAYER_CONSTANTS.sprintSpeed)
      );
      this.slideDir.set(phys.velocity.x, 0, phys.velocity.z).normalize();
      phys.velocity.x = this.slideDir.x * slideSpeed;
      phys.velocity.z = this.slideDir.z * slideSpeed;
      events.slideStarted = true;
    }

    // 5. Wall-Running entry & update
    if (!phys.grounded && !this.sliding) {
      if (this.wallRunning) {
        this.updateWallRun(phys, input, world, dt, events);
      } else {
        this.tryEnterWallRun(phys, input, world, events);
      }
    } else if (this.wallRunning) {
      this.exitWallRun(false);
    }

    // 6. Standard Ground / Air / Slide Velocity Update
    if (!this.wallRunning) {
      if (this.sliding) {
        // Apply friction along slide direction with slight steering
        const curSpeed = getHorizontalSpeed(phys.velocity);
        const newSpeed = Math.max(0, curSpeed - PLAYER_CONSTANTS.slideFriction * dt);
        if (curSpeed > 0.01) {
          phys.velocity.x = (phys.velocity.x / curSpeed) * newSpeed;
          phys.velocity.z = (phys.velocity.z / curSpeed) * newSpeed;
        }
        // Subtle steering while sliding
        if (input.right !== 0) {
          phys.velocity.x += this.right.x * input.right * 4.0 * dt;
          phys.velocity.z += this.right.z * input.right * 4.0 * dt;
        }
      } else if (phys.grounded) {
        const targetSpeed = input.sprint && input.forward > 0
          ? PLAYER_CONSTANTS.sprintSpeed
          : PLAYER_CONSTANTS.walkSpeed;
        applyGroundMovement(phys.velocity, this.wishDir, targetSpeed, dt);
      } else {
        const airTarget = input.sprint ? PLAYER_CONSTANTS.sprintSpeed : PLAYER_CONSTANTS.walkSpeed;
        applyAirMovement(phys.velocity, this.wishDir, airTarget, dt);
      }

      // Ground / Coyote Jump
      if (phys.jumpBufferTimer > 0 && (phys.grounded || phys.coyoteTimer > 0) && !this.sliding) {
        phys.velocity.y = PLAYER_CONSTANTS.jumpVelocity;
        phys.grounded = false;
        phys.coyoteTimer = 0;
        phys.jumpBufferTimer = 0;
        events.jumped = true;
      }

      // Variable jump height (cut upward velocity when space is released early)
      if (!input.jumpHeld && phys.velocity.y > 3.5) {
        phys.velocity.y *= Math.pow(PLAYER_CONSTANTS.jumpCutMultiplier, dt * 10);
      }

      // Gravity
      phys.velocity.y = Math.max(
        -PLAYER_CONSTANTS.maxFallSpeed,
        phys.velocity.y - PLAYER_CONSTANTS.gravity * dt
      );
    }

    // 7. Collision Integration
    const prevVelY = phys.velocity.y;
    const moveRes = world.moveAndCollide(
      phys.position,
      phys.velocity,
      PLAYER_CONSTANTS.radius,
      phys.height,
      dt
    );
    phys.grounded = moveRes.grounded;

    // Track coyote time & landing impact
    if (phys.grounded) {
      phys.coyoteTimer = PLAYER_CONSTANTS.coyoteTime;
      this.lastWallColliderId = -1;
      if (!phys.wasGrounded) {
        const impact = Math.min(1, Math.max(0, (-prevVelY - 4.0) / 14.0));
        phys.landingImpact = impact;
        phys.fallDistance = Math.max(0, phys.peakAirY - phys.position.y);
        events.landed = true;
        events.landedStrength = impact;
      }
      phys.peakAirY = phys.position.y;
    } else {
      if (phys.position.y > phys.peakAirY) {
        phys.peakAirY = phys.position.y;
      }
    }

    // 8. Derive high-level MovementState for camera, HUD, and audio
    if (this.wallRunning) {
      this.state = this.wallRunSide === 'left' ? 'wallrun_left' : 'wallrun_right';
    } else if (this.sliding) {
      this.state = 'slide';
    } else if (!phys.grounded) {
      this.state = 'air';
    } else {
      const speed = getHorizontalSpeed(phys.velocity);
      if (speed < 0.4) {
        this.state = 'idle';
      } else if (input.sprint && speed > PLAYER_CONSTANTS.walkSpeed + 1.2) {
        this.state = 'sprint';
      } else {
        this.state = 'walk';
      }
    }

    return events;
  }

  private tryEnterWallRun(
    phys: PhysicsState,
    input: InputSnapshot,
    world: CollisionWorld,
    events: ParkourEvents
  ): void {
    const horizSpeed = getHorizontalSpeed(phys.velocity);
    if (horizSpeed < PLAYER_CONSTANTS.wallRunMinSpeed || input.forward <= 0.1) return;

    const wall = world.findRunnableWall(
      phys.position,
      this.right,
      PLAYER_CONSTANTS.radius,
      phys.height
    );
    if (!wall) return;

    // Prevent infinite re-attaching to the same wall
    if (wall.collider.id === this.lastWallColliderId && this.wallCooldownTimer > 0) return;

    this.enterWallRun(phys, wall);
    events.wallRunStarted = true;
  }

  private enterWallRun(phys: PhysicsState, wall: WallCheckResult): void {
    this.wallRunning = true;
    this.wallRunSide = wall.side;
    this.wallRunNormal.copy(wall.normal);
    this.wallRunColliderId = wall.collider.id;
    this.wallRunTimer = 0;

    // Direction along the wall aligned with player's forward look
    const tangent = new THREE.Vector3(-wall.normal.z, 0, wall.normal.x).normalize();
    if (tangent.dot(this.fwd) < 0) tangent.negate();
    this.wallRunDir.copy(tangent);

    const runSpeed = Math.max(getHorizontalSpeed(phys.velocity), PLAYER_CONSTANTS.wallRunSpeed);
    phys.velocity.x = this.wallRunDir.x * runSpeed;
    phys.velocity.z = this.wallRunDir.z * runSpeed;
    phys.velocity.y = Math.max(phys.velocity.y * 0.4, PLAYER_CONSTANTS.wallRunEntryUpBoost);
  }

  private updateWallRun(
    phys: PhysicsState,
    input: InputSnapshot,
    world: CollisionWorld,
    dt: number,
    events: ParkourEvents
  ): void {
    this.wallRunTimer += dt;

    // Wall jump!
    if (phys.jumpBufferTimer > 0) {
      phys.jumpBufferTimer = 0;
      const jumpForward = Math.max(getHorizontalSpeed(phys.velocity), PLAYER_CONSTANTS.wallJumpForward);
      phys.velocity.x = this.wallRunDir.x * jumpForward + this.wallRunNormal.x * PLAYER_CONSTANTS.wallJumpAway;
      phys.velocity.z = this.wallRunDir.z * jumpForward + this.wallRunNormal.z * PLAYER_CONSTANTS.wallJumpAway;
      phys.velocity.y = PLAYER_CONSTANTS.wallJumpUp;
      this.exitWallRun(true);
      events.wallJumped = true;
      events.jumped = true;
      return;
    }

    // Check if wall still exists beside player
    const wall = world.findRunnableWall(
      phys.position,
      this.right,
      PLAYER_CONSTANTS.radius,
      phys.height,
      0.85
    );

    if (
      !wall ||
      wall.side !== this.wallRunSide ||
      this.wallRunTimer >= PLAYER_CONSTANTS.wallRunMaxDuration ||
      input.forward < -0.2
    ) {
      this.exitWallRun(true);
      return;
    }

    // Keep moving smoothly along wall with reduced gravity
    const runSpeed = Math.max(PLAYER_CONSTANTS.wallRunSpeed, getHorizontalSpeed(phys.velocity));
    phys.velocity.x = this.wallRunDir.x * runSpeed - this.wallRunNormal.x * 1.2;
    phys.velocity.z = this.wallRunDir.z * runSpeed - this.wallRunNormal.z * 1.2;
    phys.velocity.y -= PLAYER_CONSTANTS.wallRunGravity * dt;
    if (phys.velocity.y < -3.5) phys.velocity.y = -3.5;
  }

  private exitWallRun(applyCooldown: boolean): void {
    this.wallRunning = false;
    if (applyCooldown) {
      this.lastWallColliderId = this.wallRunColliderId;
      this.wallCooldownTimer = PLAYER_CONSTANTS.wallRunCooldown;
    }
    this.wallRunColliderId = -1;
  }

  private startVault(phys: PhysicsState, landingPos: THREE.Vector3, peakY: number): void {
    this.activeAction = 'vault';
    this.actionTimer = 0;
    this.actionDuration = PLAYER_CONSTANTS.vaultDuration;
    this.actionStart.copy(phys.position);
    this.actionEnd.copy(landingPos);
    this.actionPeakY = peakY;

    const exitSpeed = Math.max(getHorizontalSpeed(phys.velocity), PLAYER_CONSTANTS.vaultMinExitSpeed);
    const dir = new THREE.Vector3(landingPos.x - phys.position.x, 0, landingPos.z - phys.position.z);
    if (dir.lengthSq() > 0.0001) {
      dir.normalize();
    } else {
      dir.copy(this.fwd);
    }
    this.actionExitVel.set(dir.x * exitSpeed, 0.8, dir.z * exitSpeed);
  }

  private startMantle(phys: PhysicsState, targetPos: THREE.Vector3): void {
    this.activeAction = 'mantle';
    this.actionTimer = 0;
    this.actionDuration = PLAYER_CONSTANTS.mantleDuration;
    this.actionStart.copy(phys.position);
    this.actionEnd.copy(targetPos);
    this.actionPeakY = targetPos.y;

    const exitSpeed = Math.min(Math.max(getHorizontalSpeed(phys.velocity) * 0.7, 4.5), 8.0);
    this.actionExitVel.set(this.fwd.x * exitSpeed, 0, this.fwd.z * exitSpeed);
  }
}
