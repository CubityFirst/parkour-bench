import * as THREE from 'three';
import { ParkourAction } from '../game/GameState';
import {
  CollisionWorld,
  SurfaceType,
  VaultTarget,
  ZiplineDef,
} from '../world/CollisionWorld';
import { PHYSICS, PlayerPhysics } from './PlayerPhysics';

export interface PlayerInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export interface ParkourCallbacks {
  onJump?: (isWallJump: boolean, isLaunchBoost: boolean) => void;
  onLand?: (impactSpeed: number, surface: SurfaceType) => void;
  onSlideStart?: () => void;
  onSlideEnd?: () => void;
  onWallRunStart?: (side: 'left' | 'right') => void;
  onWallRunEnd?: () => void;
  onVault?: () => void;
  onMantle?: () => void;
  onZiplineStart?: () => void;
  onZiplineEnd?: () => void;
}

interface ActiveVault {
  startPos: THREE.Vector3;
  peakPos: THREE.Vector3;
  endPos: THREE.Vector3;
  forwardX: number;
  forwardZ: number;
  exitSpeed: number;
  elapsed: number;
  duration: number;
}

interface ActiveMantle {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  forwardX: number;
  forwardZ: number;
  elapsed: number;
  duration: number;
}

interface ActiveWallRun {
  side: 'left' | 'right';
  boxId: number;
  normalX: number;
  normalZ: number;
  tangentX: number;
  tangentZ: number;
  elapsed: number;
}

interface ActiveZipline {
  def: ZiplineDef;
  t: number;
  speed: number;
}

export class ParkourSystem {
  public action: ParkourAction = 'idle';
  public flowMomentum = 0; // 0..1 momentum build-up while sprinting/chaining
  public vaultPromptAvailable = false;
  public ziplinePromptAvailable = false;
  public activeWallSide: 'left' | 'right' | null = null;
  public vaultProgress = 0; // 0..1 for camera/hand animation
  public mantleProgress = 0; // 0..1 for camera/hand animation
  public slideIntensity = 0; // 0..1
  public ziplineSpeed = 0;

  private jumpBufferTimer = 0;
  private vaultBufferTimer = 0;
  private slideBufferTimer = 0;
  private isSliding = false;
  private isCrouching = false;

  private wallRun: ActiveWallRun | null = null;
  private wallRunCooldown = 0;
  private lastWallBoxId = -1;

  private vault: ActiveVault | null = null;
  private mantle: ActiveMantle | null = null;
  private zipline: ActiveZipline | null = null;
  private lastZiplineId: string | null = null;
  private ziplineCooldown = 0;

  private readonly callbacks: ParkourCallbacks;

  constructor(callbacks: ParkourCallbacks = {}) {
    this.callbacks = callbacks;
  }

  public reset(): void {
    this.action = 'idle';
    this.flowMomentum = 0;
    this.vaultPromptAvailable = false;
    this.ziplinePromptAvailable = false;
    this.activeWallSide = null;
    this.vaultProgress = 0;
    this.mantleProgress = 0;
    this.slideIntensity = 0;
    this.ziplineSpeed = 0;
    this.jumpBufferTimer = 0;
    this.vaultBufferTimer = 0;
    this.slideBufferTimer = 0;
    this.isSliding = false;
    this.isCrouching = false;
    this.wallRun = null;
    this.wallRunCooldown = 0;
    this.lastWallBoxId = -1;
    this.vault = null;
    this.mantle = null;
    this.zipline = null;
    this.lastZiplineId = null;
    this.ziplineCooldown = 0;
  }

  public update(
    physics: PlayerPhysics,
    world: CollisionWorld,
    input: PlayerInputState,
    yaw: number,
    dt: number
  ): void {
    const s = physics.state;

    // Forward & right vectors in XZ from camera yaw (Three.js forward is -Z at yaw=0)
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    // Input buffering timers
    if (input.jumpPressed) this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    else this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (input.vaultPressed) this.vaultBufferTimer = PHYSICS.VAULT_BUFFER_TIME;
    else this.vaultBufferTimer = Math.max(0, this.vaultBufferTimer - dt);

    if (input.slidePressed) this.slideBufferTimer = 0.16;
    else this.slideBufferTimer = Math.max(0, this.slideBufferTimer - dt);

    if (this.wallRunCooldown > 0) this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);
    if (this.ziplineCooldown > 0) {
      this.ziplineCooldown = Math.max(0, this.ziplineCooldown - dt);
      if (this.ziplineCooldown === 0) this.lastZiplineId = null;
    }

    // 1. Handle scripted parkour transitions first (Vault, Mantle, Zipline)
    if (this.zipline) {
      this.updateZipline(physics, dt);
      return;
    }

    if (this.vault) {
      this.updateVault(physics, dt);
      return;
    }

    if (this.mantle) {
      this.updateMantle(physics, dt);
      return;
    }

    // 2. Check Zipline grab (auto-grab while airborne or pressing E near cable)
    const nearbyZip = world.findNearbyZipline(s.position, PHYSICS.STAND_EYE_HEIGHT, this.lastZiplineId);
    this.ziplinePromptAvailable = nearbyZip !== null;
    if (nearbyZip && (!s.grounded || this.vaultBufferTimer > 0)) {
      this.startZipline(physics, nearbyZip.zipline, nearbyZip.t);
      return;
    }

    // 3. Check Vault availability and execution (E key)
    const vaultTarget = !this.isSliding
      ? world.findVaultTarget(
          s.position.x,
          s.position.y,
          s.position.z,
          fwdX,
          fwdZ,
          PHYSICS.PLAYER_RADIUS,
          PHYSICS.STAND_HEIGHT
        )
      : null;
    this.vaultPromptAvailable = vaultTarget !== null;

    if (vaultTarget && this.vaultBufferTimer > 0) {
      this.vaultBufferTimer = 0;
      this.startVault(physics, vaultTarget);
      return;
    }

    // 4. Active Wall Run handling
    if (this.wallRun) {
      this.updateWallRun(physics, world, input, fwdX, fwdZ, rightX, rightZ, dt);
      return;
    }

    // 5. Ground reset of wall-run lockout
    if (s.grounded) {
      this.lastWallBoxId = -1;
    }

    // 6. Compute desired horizontal input vector
    const moveForward = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const moveStrafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let wishX = fwdX * moveForward + rightX * moveStrafe;
    let wishZ = fwdZ * moveForward + rightZ * moveStrafe;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 0.001) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }

    const horizSpeed = physics.getHorizontalSpeed();

    // 7. Update Slide / Crouch state
    this.updateSlideAndCrouch(physics, world, input, horizSpeed, dt);

    // 8. Horizontal acceleration & momentum
    if (s.grounded) {
      if (this.isSliding) {
        // Apply smooth slide friction while allowing very gentle directional steer
        const speed = physics.getHorizontalSpeed();
        const drop = PHYSICS.SLIDE_FRICTION * dt;
        const nextSpeed = Math.max(0, speed - drop);
        if (speed > 0.01) {
          let dirX = s.velocity.x / speed;
          let dirZ = s.velocity.z / speed;
          if (wishLen > 0.1) {
            dirX += wishX * 1.4 * dt;
            dirZ += wishZ * 1.4 * dt;
            const n = Math.hypot(dirX, dirZ);
            dirX /= n;
            dirZ /= n;
          }
          s.velocity.x = dirX * nextSpeed;
          s.velocity.z = dirZ * nextSpeed;
        }
        this.slideIntensity = Math.min(1, nextSpeed / 10);
      } else {
        this.slideIntensity = Math.max(0, this.slideIntensity - dt * 5);
        const wantsSprint = input.sprint && moveForward > 0 && !this.isCrouching;

        // Momentum flow builds smoothly when sprinting forward
        if (wantsSprint && horizSpeed > 8.5) {
          this.flowMomentum = Math.min(1, this.flowMomentum + dt * 0.42);
        } else if (!wantsSprint) {
          this.flowMomentum = Math.max(0, this.flowMomentum - dt * 1.4);
        }

        const targetSpeed = this.isCrouching
          ? PHYSICS.CROUCH_SPEED
          : wantsSprint
          ? PHYSICS.SPRINT_SPEED + (PHYSICS.FLOW_MAX_SPEED - PHYSICS.SPRINT_SPEED) * this.flowMomentum
          : PHYSICS.WALK_SPEED;

        if (wishLen > 0.01) {
          // Preserve extra momentum gently above targetSpeed (e.g., landing from a boost)
          const effectiveTarget = Math.max(targetSpeed, horizSpeed - 12 * dt);
          const desiredVX = wishX * effectiveTarget;
          const desiredVZ = wishZ * effectiveTarget;
          const accel = PHYSICS.GROUND_ACCEL * dt;
          const dx = desiredVX - s.velocity.x;
          const dz = desiredVZ - s.velocity.z;
          const dLen = Math.hypot(dx, dz);
          if (dLen <= accel) {
            s.velocity.x = desiredVX;
            s.velocity.z = desiredVZ;
          } else {
            s.velocity.x += (dx / dLen) * accel;
            s.velocity.z += (dz / dLen) * accel;
          }
        } else {
          // Crisp deceleration
          const decel = PHYSICS.GROUND_DECEL * dt;
          if (horizSpeed <= decel) {
            s.velocity.x = 0;
            s.velocity.z = 0;
          } else {
            const scale = (horizSpeed - decel) / horizSpeed;
            s.velocity.x *= scale;
            s.velocity.z *= scale;
          }
        }
      }
    } else {
      // Airborne steering: preserve sprint momentum while permitting agile landing adjustments
      this.slideIntensity = Math.max(0, this.slideIntensity - dt * 5);
      if (wishLen > 0.01) {
        const airTarget = Math.max(
          input.sprint ? PHYSICS.SPRINT_SPEED : PHYSICS.WALK_SPEED + 1.5,
          horizSpeed
        );
        const addX = wishX * PHYSICS.AIR_ACCEL * dt;
        const addZ = wishZ * PHYSICS.AIR_ACCEL * dt;
        const nextVX = s.velocity.x + addX;
        const nextVZ = s.velocity.z + addZ;
        const nextLen = Math.hypot(nextVX, nextVZ);
        if (nextLen > airTarget) {
          const clampScale = airTarget / nextLen;
          s.velocity.x = nextVX * clampScale;
          s.velocity.z = nextVZ * clampScale;
        } else {
          s.velocity.x = nextVX;
          s.velocity.z = nextVZ;
        }
      } else {
        const drag = Math.max(0, 1 - PHYSICS.AIR_DRAG * dt);
        s.velocity.x *= drag;
        s.velocity.z *= drag;
      }
    }

    // 9. Jump execution (with Coyote Time, Jump Buffer, Slide Jump & Launch Ramp boost!)
    const canJump = s.grounded || s.coyoteTimer > 0;
    if (this.jumpBufferTimer > 0 && canJump) {
      const canStand =
        !this.isSliding && !this.isCrouching
          ? true
          : world.hasHeadroom(
              s.position.x,
              s.position.y,
              s.position.z,
              PHYSICS.PLAYER_RADIUS,
              PHYSICS.STAND_HEIGHT
            );

      if (canStand) {
        this.jumpBufferTimer = 0;
        s.coyoteTimer = 0;

        const wasSliding = this.isSliding;
        if (this.isSliding) {
          this.isSliding = false;
          this.callbacks.onSlideEnd?.();
        }
        this.isCrouching = false;
        s.height = PHYSICS.STAND_HEIGHT;

        // Check if jumping off a Signal Red springboard launch ramp
        const boostRamp = s.onRamp?.isLaunchRamp ? s.onRamp : s.lastLaunchRamp;
        const isLaunchBoost = boostRamp !== null;

        if (boostRamp) {
          s.velocity.y = boostRamp.launchBoostY;
          const speed = physics.getHorizontalSpeed();
          const minSpd = boostRamp.launchMinSpeed;
          if (speed > 0.2 && speed < minSpd) {
            const sc = minSpd / speed;
            s.velocity.x *= sc;
            s.velocity.z *= sc;
          } else if (speed <= 0.2) {
            s.velocity.x = fwdX * minSpd;
            s.velocity.z = fwdZ * minSpd;
          }
          this.flowMomentum = Math.min(1, this.flowMomentum + 0.35);
        } else {
          s.velocity.y = PHYSICS.JUMP_VELOCITY;
          if (wasSliding) {
            // Slide-jump preserves momentum cleanly
            const speed = physics.getHorizontalSpeed();
            if (speed > 0.5 && speed < PHYSICS.SPRINT_SPEED + 0.8) {
              const sc = Math.min(PHYSICS.SPRINT_SPEED + 0.8, speed + 0.8) / speed;
              s.velocity.x *= sc;
              s.velocity.z *= sc;
            }
          }
        }

        s.grounded = false;
        s.onRamp = null;
        s.lastLaunchRamp = null;
        s.launchRampGraceTimer = 0;
        this.callbacks.onJump?.(false, isLaunchBoost);
      }
    }

    // 10. Gravity (with variable jump height when Space released early)
    if (!s.grounded) {
      let grav = PHYSICS.GRAVITY;
      if (s.velocity.y > 2.4 && !input.jumpHeld) {
        grav *= PHYSICS.JUMP_CUT_GRAVITY_MULT;
      }
      s.velocity.y -= grav * dt;
      s.velocity.y = Math.max(-42, s.velocity.y);
    }

    // 11. Move and resolve solid + ramp collisions
    physics.moveAndCollide(world, dt);

    // Landing feedback callback
    if (s.grounded && !s.wasGrounded && s.landImpactSpeed > 2.4) {
      this.callbacks.onLand?.(s.landImpactSpeed, s.groundSurface);
    }

    // 12. Airborne Parkour Checks: Wall Run Entry & Ledge Recovery (Mantle)
    if (!s.grounded) {
      // Try starting Wall Run if moving forward fast enough beside a runnable wall
      if (this.wallRunCooldown <= 0 && !this.isSliding) {
        const curHorizSpeed = physics.getHorizontalSpeed();
        if (curHorizSpeed >= PHYSICS.WALLRUN_MIN_SPEED && s.velocity.y > -12.0 && input.forward) {
          if (this.tryStartWallRun(physics, world, fwdX, fwdZ, rightX, rightZ)) {
            return;
          }
        }
      }

      // Try Ledge Recovery (Mantle) when near a ledge edge while airborne & pushing forward/up
      if ((input.forward || input.jumpHeld) && s.velocity.y < 6.0 && s.airTime > 0.08) {
        const mantleTarget = world.findMantleTarget(
          s.position.x,
          s.position.y,
          s.position.z,
          fwdX,
          fwdZ,
          PHYSICS.PLAYER_RADIUS,
          PHYSICS.STAND_HEIGHT
        );
        if (mantleTarget) {
          this.startMantle(physics, mantleTarget.landX, mantleTarget.ledgeY, mantleTarget.landZ, fwdX, fwdZ);
          return;
        }
      }
    }

    // 13. Update action state label
    this.refreshActionState(physics, input);
  }

  private updateSlideAndCrouch(
    physics: PlayerPhysics,
    world: CollisionWorld,
    input: PlayerInputState,
    horizSpeed: number,
    _dt: number
  ): void {
    const s = physics.state;

    // Trigger slide when Ctrl/C is pressed (or buffered right before landing) while moving fast
    if (s.grounded && !this.isSliding) {
      if ((this.slideBufferTimer > 0 || input.slideHeld) && horizSpeed >= PHYSICS.SLIDE_MIN_ENTRY_SPEED) {
        if (this.slideBufferTimer > 0 || input.slidePressed) {
          this.slideBufferTimer = 0;
          this.isSliding = true;
          this.isCrouching = false;
          s.height = PHYSICS.SLIDE_HEIGHT;

          // Boost forward momentum cleanly into the slide
          const boosted = Math.min(PHYSICS.SLIDE_MAX_SPEED, horizSpeed + PHYSICS.SLIDE_BOOST);
          const sc = boosted / Math.max(0.01, horizSpeed);
          s.velocity.x *= sc;
          s.velocity.z *= sc;
          this.flowMomentum = Math.min(1, this.flowMomentum + 0.18);
          this.callbacks.onSlideStart?.();
          return;
        }
      }
    }

    if (this.isSliding) {
      const wantsExit = !input.slideHeld || horizSpeed < PHYSICS.SLIDE_EXIT_SPEED || !s.grounded;
      if (wantsExit) {
        const canStand = world.hasHeadroom(
          s.position.x,
          s.position.y,
          s.position.z,
          PHYSICS.PLAYER_RADIUS,
          PHYSICS.STAND_HEIGHT
        );
        this.isSliding = false;
        this.callbacks.onSlideEnd?.();
        if (canStand && !input.slideHeld) {
          this.isCrouching = false;
          s.height = PHYSICS.STAND_HEIGHT;
        } else {
          // Stay crouched under low ventilation duct until clear!
          this.isCrouching = true;
          s.height = PHYSICS.SLIDE_HEIGHT;
        }
      }
    } else if (this.isCrouching) {
      if (!input.slideHeld) {
        const canStand = world.hasHeadroom(
          s.position.x,
          s.position.y,
          s.position.z,
          PHYSICS.PLAYER_RADIUS,
          PHYSICS.STAND_HEIGHT
        );
        if (canStand) {
          this.isCrouching = false;
          s.height = PHYSICS.STAND_HEIGHT;
        }
      }
    } else if (input.slideHeld && s.grounded && horizSpeed < PHYSICS.SLIDE_MIN_ENTRY_SPEED) {
      this.isCrouching = true;
      s.height = PHYSICS.SLIDE_HEIGHT;
    }
  }

  private tryStartWallRun(
    physics: PlayerPhysics,
    world: CollisionWorld,
    fwdX: number,
    fwdZ: number,
    rightX: number,
    rightZ: number
  ): boolean {
    const s = physics.state;
    const rightHit = world.probeWallRun(
      s.position.x,
      s.position.y,
      s.position.z,
      PHYSICS.PLAYER_RADIUS,
      s.height,
      rightX,
      rightZ,
      1.0
    );
    const leftHit = world.probeWallRun(
      s.position.x,
      s.position.y,
      s.position.z,
      PHYSICS.PLAYER_RADIUS,
      s.height,
      -rightX,
      -rightZ,
      1.0
    );

    const chosen =
      rightHit && leftHit
        ? rightHit.distance <= leftHit.distance
          ? { hit: rightHit, side: 'right' as const }
          : { hit: leftHit, side: 'left' as const }
        : rightHit
        ? { hit: rightHit, side: 'right' as const }
        : leftHit
        ? { hit: leftHit, side: 'left' as const }
        : null;

    if (!chosen) return false;
    if (chosen.hit.box.id === this.lastWallBoxId) return false;

    const nx = chosen.hit.normalX;
    const nz = chosen.hit.normalZ;

    // Two tangents along the vertical wall
    let tx = -nz;
    let tz = nx;
    if (tx * fwdX + tz * fwdZ < 0) {
      tx = -tx;
      tz = -tz;
    }

    // Require player to be moving somewhat parallel to the wall (not slamming straight into it)
    const fwdDot = tx * fwdX + tz * fwdZ;
    if (fwdDot < 0.25) return false;

    const entryAlong = Math.max(
      PHYSICS.WALLRUN_TARGET_SPEED,
      Math.hypot(s.velocity.x, s.velocity.z)
    );

    s.velocity.x = tx * entryAlong;
    s.velocity.z = tz * entryAlong;
    // Buoyant arc entry on wall run
    s.velocity.y = Math.max(s.velocity.y * 0.45, 2.4);

    this.wallRun = {
      side: chosen.side,
      boxId: chosen.hit.box.id,
      normalX: nx,
      normalZ: nz,
      tangentX: tx,
      tangentZ: tz,
      elapsed: 0,
    };
    this.activeWallSide = chosen.side;
    this.lastWallBoxId = chosen.hit.box.id;
    this.action = chosen.side === 'left' ? 'wallrun-left' : 'wallrun-right';
    this.flowMomentum = Math.min(1, this.flowMomentum + 0.25);
    this.callbacks.onWallRunStart?.(chosen.side);
    return true;
  }

  private updateWallRun(
    physics: PlayerPhysics,
    world: CollisionWorld,
    input: PlayerInputState,
    _fwdX: number,
    _fwdZ: number,
    rightX: number,
    rightZ: number,
    dt: number
  ): void {
    const wr = this.wallRun!;
    const s = physics.state;
    wr.elapsed += dt;

    // Check wall jump immediately
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      s.velocity.x = wr.tangentX * PHYSICS.WALLRUN_JUMP_FWD + wr.normalX * PHYSICS.WALLRUN_JUMP_OUT;
      s.velocity.z = wr.tangentZ * PHYSICS.WALLRUN_JUMP_FWD + wr.normalZ * PHYSICS.WALLRUN_JUMP_OUT;
      s.velocity.y = PHYSICS.WALLRUN_JUMP_UP;

      this.endWallRun();
      this.callbacks.onJump?.(true, false);
      physics.moveAndCollide(world, dt);
      this.action = 'airborne';
      return;
    }

    // Verify wall still exists beside player
    const probeDirX = wr.side === 'right' ? rightX : -rightX;
    const probeDirZ = wr.side === 'right' ? rightZ : -rightZ;
    // Also probe directly opposite normal so looking slightly away doesn't prematurely drop the wall run
    const hit =
      world.probeWallRun(
        s.position.x,
        s.position.y,
        s.position.z,
        PHYSICS.PLAYER_RADIUS,
        s.height,
        -wr.normalX,
        -wr.normalZ,
        1.1
      ) ??
      world.probeWallRun(
        s.position.x,
        s.position.y,
        s.position.z,
        PHYSICS.PLAYER_RADIUS,
        s.height,
        probeDirX,
        probeDirZ,
        0.95
      );

    const expired = wr.elapsed >= PHYSICS.WALLRUN_MAX_TIME;
    const releasedForward = !input.forward && wr.elapsed > 0.22;

    if (!hit || expired || releasedForward) {
      // Gently push off wall when ending naturally so player doesn't snag the far corner
      s.velocity.x += wr.normalX * 1.8;
      s.velocity.z += wr.normalZ * 1.8;
      this.endWallRun();
      physics.moveAndCollide(world, dt);
      this.action = s.grounded ? 'sprint' : 'airborne';
      return;
    }

    // Drive player smoothly along wall tangent with light gravity & gentle inward magnetism
    // Use tangent-only speed so inward wall-hug velocity never compounds horizontal speed!
    const tangentSpeed = Math.abs(s.velocity.x * wr.tangentX + s.velocity.z * wr.tangentZ);
    const runSpeed = Math.min(
      PHYSICS.FLOW_MAX_SPEED,
      Math.max(PHYSICS.WALLRUN_TARGET_SPEED, tangentSpeed)
    );
    const hugStrength = hit.distance > 0.08 ? 4.2 : 1.2;
    s.velocity.x = wr.tangentX * runSpeed - wr.normalX * hugStrength;
    s.velocity.z = wr.tangentZ * runSpeed - wr.normalZ * hugStrength;
    s.velocity.y -= PHYSICS.WALLRUN_GRAVITY * dt;
    s.velocity.y = Math.max(-3.6, s.velocity.y);

    physics.moveAndCollide(world, dt);

    if (s.grounded) {
      this.endWallRun();
      this.action = 'sprint';
    } else {
      this.action = wr.side === 'left' ? 'wallrun-left' : 'wallrun-right';
    }
  }

  private endWallRun(): void {
    if (!this.wallRun) return;
    this.wallRun = null;
    this.activeWallSide = null;
    this.wallRunCooldown = PHYSICS.WALLRUN_COOLDOWN;
    this.callbacks.onWallRunEnd?.();
  }

  private startVault(physics: PlayerPhysics, target: VaultTarget): void {
    const s = physics.state;
    const entrySpeed = Math.max(PHYSICS.VAULT_MIN_EXIT_SPEED, physics.getHorizontalSpeed() + 0.6);

    if (this.isSliding) {
      this.isSliding = false;
      this.callbacks.onSlideEnd?.();
    }
    this.isCrouching = false;
    s.height = PHYSICS.STAND_HEIGHT;

    const startPos = s.position.clone();
    const endPos = new THREE.Vector3(target.landX, target.landY, target.landZ);
    const peakPos = new THREE.Vector3(
      (startPos.x + endPos.x) * 0.5,
      Math.max(target.topY + 0.32, startPos.y + 0.45),
      (startPos.z + endPos.z) * 0.5
    );

    this.vault = {
      startPos,
      peakPos,
      endPos,
      forwardX: target.forwardX,
      forwardZ: target.forwardZ,
      exitSpeed: Math.min(PHYSICS.FLOW_MAX_SPEED + 0.8, entrySpeed),
      elapsed: 0,
      duration: PHYSICS.VAULT_DURATION,
    };

    this.vaultProgress = 0;
    this.action = 'vault';
    this.flowMomentum = Math.min(1, this.flowMomentum + 0.25);
    this.callbacks.onVault?.();
  }

  private updateVault(physics: PlayerPhysics, dt: number): void {
    const v = this.vault!;
    const s = physics.state;
    v.elapsed += dt;
    const t = Math.min(1, v.elapsed / v.duration);
    this.vaultProgress = t;

    // Smooth quadratic Bezier arc over the obstacle
    const inv = 1 - t;
    s.position.x = inv * inv * v.startPos.x + 2 * inv * t * v.peakPos.x + t * t * v.endPos.x;
    s.position.y = inv * inv * v.startPos.y + 2 * inv * t * v.peakPos.y + t * t * v.endPos.y;
    s.position.z = inv * inv * v.startPos.z + 2 * inv * t * v.peakPos.z + t * t * v.endPos.z;
    s.grounded = false;

    if (t >= 1) {
      s.velocity.set(v.forwardX * v.exitSpeed, 0.8, v.forwardZ * v.exitSpeed);
      this.vault = null;
      this.vaultProgress = 0;
      this.action = 'sprint';
    } else {
      this.action = 'vault';
    }
  }

  private startMantle(
    physics: PlayerPhysics,
    landX: number,
    ledgeY: number,
    landZ: number,
    fwdX: number,
    fwdZ: number
  ): void {
    const s = physics.state;
    this.endWallRun();
    this.isSliding = false;
    this.isCrouching = false;
    s.height = PHYSICS.STAND_HEIGHT;

    this.mantle = {
      startPos: s.position.clone(),
      endPos: new THREE.Vector3(landX, ledgeY + 0.02, landZ),
      forwardX: fwdX,
      forwardZ: fwdZ,
      elapsed: 0,
      duration: PHYSICS.MANTLE_DURATION,
    };
    this.mantleProgress = 0;
    this.action = 'mantle';
    this.callbacks.onMantle?.();
  }

  private updateMantle(physics: PlayerPhysics, dt: number): void {
    const m = this.mantle!;
    const s = physics.state;
    m.elapsed += dt;
    const t = Math.min(1, m.elapsed / m.duration);
    this.mantleProgress = t;

    // Lift vertically first, then smoothly pull forward onto rooftop deck
    const verticalT = Math.min(1, t * 1.45);
    const smoothV = verticalT * verticalT * (3 - 2 * verticalT);
    const smoothH = t * t * (3 - 2 * t);

    s.position.x = m.startPos.x + (m.endPos.x - m.startPos.x) * smoothH;
    s.position.y = m.startPos.y + (m.endPos.y - m.startPos.y) * smoothV;
    s.position.z = m.startPos.z + (m.endPos.z - m.startPos.z) * smoothH;
    s.grounded = false;

    if (t >= 1) {
      s.position.copy(m.endPos);
      s.velocity.set(m.forwardX * PHYSICS.MANTLE_EXIT_SPEED, 0, m.forwardZ * PHYSICS.MANTLE_EXIT_SPEED);
      s.grounded = true;
      this.mantle = null;
      this.mantleProgress = 0;
      this.action = 'sprint';
    } else {
      this.action = 'mantle';
    }
  }

  private startZipline(physics: PlayerPhysics, def: ZiplineDef, startT: number): void {
    const s = physics.state;
    this.endWallRun();
    if (this.isSliding) {
      this.isSliding = false;
      this.callbacks.onSlideEnd?.();
    }
    this.isCrouching = false;
    s.height = PHYSICS.STAND_HEIGHT;

    this.zipline = {
      def,
      t: startT,
      speed: Math.max(def.speed, physics.getHorizontalSpeed() + 5.5),
    };
    this.ziplineSpeed = this.zipline.speed;
    this.action = 'zipline';
    this.flowMomentum = 1;
    this.callbacks.onZiplineStart?.();
  }

  private updateZipline(physics: PlayerPhysics, dt: number): void {
    const z = this.zipline!;
    const s = physics.state;

    // Slight gravity acceleration down sloped cable
    const downhillAccel = Math.max(0, -z.def.direction.y) * 9.5;
    z.speed = Math.min(24.5, z.speed + downhillAccel * dt);
    this.ziplineSpeed = z.speed;
    z.t += (z.speed * dt) / z.def.length;

    const clampedT = Math.min(1, z.t);
    const cableX = z.def.start.x + z.def.direction.x * clampedT * z.def.length;
    const cableY = z.def.start.y + z.def.direction.y * clampedT * z.def.length;
    const cableZ = z.def.start.z + z.def.direction.z * clampedT * z.def.length;

    // Player hangs comfortably below cable (sleek clear sightline under overhead steel cable)
    s.position.set(cableX, cableY - 2.04, cableZ);
    s.velocity.copy(z.def.direction).multiplyScalar(z.speed);
    s.grounded = false;
    this.action = 'zipline';

    // Early jump-off or reaching end of zipline
    if (this.jumpBufferTimer > 0 && z.t > 0.08) {
      this.jumpBufferTimer = 0;
      const horizDir = new THREE.Vector3(z.def.direction.x, 0, z.def.direction.z).normalize();
      s.velocity.set(horizDir.x * Math.min(13.5, z.speed * 0.65), 6.2, horizDir.z * Math.min(13.5, z.speed * 0.65));
      this.endZipline(z.def.id);
      this.callbacks.onJump?.(false, false);
      return;
    }

    if (z.t >= 0.985) {
      const horizDir = new THREE.Vector3(z.def.direction.x, 0, z.def.direction.z).normalize();
      s.velocity.set(horizDir.x * 11.4, 2.2, horizDir.z * 11.4);
      this.endZipline(z.def.id);
    }
  }

  private endZipline(defId: string): void {
    this.zipline = null;
    this.ziplineSpeed = 0;
    this.lastZiplineId = defId;
    this.ziplineCooldown = 0.7;
    this.callbacks.onZiplineEnd?.();
  }

  private refreshActionState(physics: PlayerPhysics, input: PlayerInputState): void {
    const s = physics.state;
    const speed = physics.getHorizontalSpeed();
    if (!s.grounded) {
      this.action = 'airborne';
    } else if (this.isSliding) {
      this.action = 'slide';
    } else if (this.isCrouching) {
      this.action = 'crouch';
    } else if (speed > 8.4 && input.sprint) {
      this.action = 'sprint';
    } else if (speed > 0.4) {
      this.action = 'walk';
    } else {
      this.action = 'idle';
    }
  }
}
