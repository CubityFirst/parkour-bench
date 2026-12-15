import { Vector3 } from 'three';
import type { Input } from '../game/Input';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';
import {
  clamp01,
  findMantlePlan,
  findVaultPlan,
  findWallRunContact,
  isTouchingWallRunWall,
  mantlePathPoint,
  vaultPathPoint,
  type MantlePlan,
  type VaultPlan,
  type WallSide,
} from './ParkourSystem';
import { COLLISION_EPS, MOVEMENT, resolveMovement } from './PlayerPhysics';

export type MotionState = 'normal' | 'sliding' | 'wallrun' | 'vault' | 'mantle';

export interface PlayerCallbacks {
  onJump?: () => void;
  onLand?: (impact: number) => void;
  onSlideStart?: () => void;
  onSlideEnd?: () => void;
  onWallRunStart?: (side: WallSide) => void;
  onWallRunEnd?: () => void;
  onWallJump?: () => void;
  onVaultStart?: () => void;
  onVaultEnd?: () => void;
  onMantleStart?: () => void;
  onMantleEnd?: () => void;
  onFootstep?: (intensity: number) => void;
  onStateChange?: (state: MotionState) => void;
}

interface Wish {
  x: number;
  z: number;
  mag: number;
  sprinting: boolean;
}

const scratchPos = new Vector3();

export class PlayerController {
  readonly position = new Vector3();
  readonly velocity = new Vector3();

  state: MotionState = 'normal';
  height: number = MOVEMENT.standHeight;
  grounded = false;

  /** Distance-like accumulator used by the procedural body animation. */
  footstepClock = 0;

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private vaultBuffer = 0;
  private jumpCutPending = false;
  private wallCooldown = 0;
  private stepAccum = 0;

  // Sliding
  private slideTimer = 0;
  private slideDirX = 0;
  private slideDirZ = -1;

  // Wall running
  private wallSide: WallSide | null = null;
  private wallCollider: Collider | null = null;
  private wallTimer = 0;
  private readonly exhaustedWalls = new Set<string>();

  // Vault / mantle
  private vaultPlan: VaultPlan | null = null;
  private vaultDir = new Vector3(0, 0, -1);
  private vaultExitSpeed = 0;
  private mantlePlan: MantlePlan | null = null;
  private mantleDir = new Vector3(0, 0, -1);
  private mantleExitSpeed = 0;
  private stateTimer = 0;
  private stateDuration = 0.35;

  constructor(
    private readonly world: CollisionWorld,
    private readonly callbacks: PlayerCallbacks = {},
  ) {}

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  get activeWallSide(): WallSide | null {
    return this.state === 'wallrun' ? this.wallSide : null;
  }

  get motionProgress(): number {
    if (this.state !== 'vault' && this.state !== 'mantle') return 0;
    return clamp01(this.stateTimer / this.stateDuration);
  }

  get slideProgress(): number {
    if (this.state !== 'sliding') return 0;
    return clamp01(this.slideTimer / MOVEMENT.slideDuration);
  }

  reset(x: number, y: number, z: number): void {
    this.position.set(x, y + COLLISION_EPS, z);
    this.velocity.set(0, 0, 0);
    this.state = 'normal';
    this.height = MOVEMENT.standHeight;
    this.grounded = true;
    this.coyote = MOVEMENT.coyoteTime;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.vaultBuffer = 0;
    this.jumpCutPending = false;
    this.wallCooldown = 0;
    this.stepAccum = 0;
    this.slideTimer = 0;
    this.wallSide = null;
    this.wallCollider = null;
    this.wallTimer = 0;
    this.exhaustedWalls.clear();
    this.vaultPlan = null;
    this.mantlePlan = null;
    this.stateTimer = 0;
    this.stateDuration = 0.35;
    this.callbacks.onStateChange?.('normal');
  }

  private emitState(): void {
    this.callbacks.onStateChange?.(this.state);
  }

  private getWish(input: Input, yaw: number): Wish {
    const forward = (input.isDown('KeyW') ? 1 : 0) - (input.isDown('KeyS') ? 1 : 0);
    const strafe = (input.isDown('KeyD') ? 1 : 0) - (input.isDown('KeyA') ? 1 : 0);
    if (forward === 0 && strafe === 0) {
      return { x: 0, z: 0, mag: 0, sprinting: false };
    }
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    // Camera forward is -Z rotated by yaw; right is +X rotated by yaw.
    const forwardX = -sinY;
    const forwardZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;
    let dx = forwardX * forward + rightX * strafe;
    let dz = forwardZ * forward + rightZ * strafe;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const wantsSprint = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
    return {
      x: dx,
      z: dz,
      mag: 1,
      sprinting: wantsSprint && forward > 0,
    };
  }

  private cameraForward(yaw: number, out: Vector3): Vector3 {
    return out.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  }

  private clampHorizontal(): void {
    const max = MOVEMENT.maxHorizontalSpeed;
    const speed = this.horizontalSpeed;
    if (speed > max) {
      const k = max / speed;
      this.velocity.x *= k;
      this.velocity.z *= k;
    }
  }

  private applyGroundControl(dt: number, wish: Wish): void {
    const v = this.velocity;
    const hsp = this.horizontalSpeed;
    const incomingSpeed = hsp;

    if (wish.mag > 0.01) {
      const targetSpeed = wish.sprinting ? MOVEMENT.sprintSpeed : MOVEMENT.walkSpeed;
      const currentAlong = v.x * wish.x + v.z * wish.z;
      const missing = targetSpeed - currentAlong;
      if (missing > 0) {
        const accel = Math.min(MOVEMENT.groundAccel * dt, missing);
        v.x += wish.x * accel;
        v.z += wish.z * accel;
      } else {
        // Above the target speed (e.g. right after a slide): bleed speed gently so momentum matters.
        const drag = Math.exp(-1.15 * dt);
        v.x *= drag;
        v.z *= drag;
      }
    } else if (hsp > 0.0001) {
      const drop = Math.max(hsp, MOVEMENT.stopSpeed) * MOVEMENT.groundFriction * dt;
      const newSpeed = Math.max(0, hsp - drop);
      const k = newSpeed / hsp;
      v.x *= k;
      v.z *= k;
    }
    // Running cannot generate new speed above sprint pace by zig-zagging, but momentum
    // carried in from a slide, vault or wall-run is preserved and fades naturally.
    const cap = Math.max(MOVEMENT.sprintSpeed, Math.min(MOVEMENT.maxHorizontalSpeed, incomingSpeed));
    const after = this.horizontalSpeed;
    if (after > cap) {
      const k = cap / after;
      v.x *= k;
      v.z *= k;
    }
    this.clampHorizontal();
  }

  private applyAirControl(dt: number, wish: Wish): void {
    if (wish.mag > 0.01) {
      const v = this.velocity;
      const currentAlong = v.x * wish.x + v.z * wish.z;
      const missing = MOVEMENT.airWishSpeed - currentAlong;
      if (missing > 0) {
        const accel = Math.min(MOVEMENT.airAccel * dt, missing);
        v.x += wish.x * accel;
        v.z += wish.z * accel;
      }
    }
    this.clampHorizontal();
  }

  private canStand(): boolean {
    return !this.world.isBlocked(
      this.position.x,
      this.position.y,
      this.position.z,
      MOVEMENT.radius * 0.99,
      MOVEMENT.standHeight,
    );
  }

  private performJump(): void {
    this.velocity.y = MOVEMENT.jumpSpeed;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCutPending = true;
    this.callbacks.onJump?.();
  }

  fixedUpdate(dt: number, input: Input, yaw: number): void {
    // Timers and buffered inputs
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = Math.max(0, this.slideBuffer - dt);
    this.vaultBuffer = Math.max(0, this.vaultBuffer - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.coyote = Math.max(0, this.coyote - dt);

    if (input.consumePress('Space')) this.jumpBuffer = MOVEMENT.jumpBufferTime;
    if (
      input.consumePress('KeyC') ||
      input.consumePress('ControlLeft') ||
      input.consumePress('ControlRight')
    ) {
      this.slideBuffer = MOVEMENT.slideBufferTime;
    }
    if (input.consumePress('KeyE')) this.vaultBuffer = 0.16;
    const jumpHeld = input.isDown('Space');
    const wish = this.getWish(input, yaw);

    if (this.state === 'vault') {
      this.updateVault(dt);
      return;
    }
    if (this.state === 'mantle') {
      this.updateMantle(dt);
      return;
    }
    if (this.state === 'wallrun') {
      this.updateWallRun(dt);
      return;
    }
    if (this.state === 'sliding') {
      this.updateSlide(dt, wish, yaw);
      return;
    }

    // --- Normal state ---
    if (this.vaultBuffer > 0 && this.grounded) {
      if (this.tryStartVault(wish, yaw)) return;
    }

    let jumped = false;
    if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0)) {
      this.performJump();
      jumped = true;
    }

    if (
      !jumped &&
      this.slideBuffer > 0 &&
      this.grounded &&
      this.horizontalSpeed >= MOVEMENT.slideStartMinSpeed &&
      this.canStand()
    ) {
      this.slideBuffer = 0;
      this.startSlide();
      return;
    }

    // Variable jump height: releasing Space early trims upward velocity once.
    if (this.jumpCutPending && !jumpHeld && this.velocity.y > MOVEMENT.jumpCutMinSpeed) {
      this.velocity.y *= MOVEMENT.jumpCutMultiplier;
      this.jumpCutPending = false;
    }

    if (this.grounded) {
      this.applyGroundControl(dt, wish);
    } else {
      this.applyAirControl(dt, wish);
    }

    // Gravity is applied every step, even while grounded, so the downward Y sweep
    // re-confirms floor contact on every fixed tick (preventing a grounded flicker).
    this.velocity.y -= MOVEMENT.gravity * dt;
    if (!this.grounded) {
      if (this.wallCooldown <= 0 && this.tryAttachWallRun(wish)) return;
      if (this.tryStartMantle(wish, yaw)) return;
    }

    const preVy = this.velocity.y;
    const wasGrounded = this.grounded;
    const result = resolveMovement(this.position, this.velocity, this.height, dt, this.world);

    if (result.landed) {
      this.grounded = true;
      this.coyote = MOVEMENT.coyoteTime;
      if (!wasGrounded) {
        const impact = Math.max(result.landingSpeed, Math.abs(preVy));
        this.handleLanding(impact);
      } else {
        this.exhaustedWalls.clear();
      }
    } else {
      if (wasGrounded) {
        // Walked off an edge: grant the full coyote window.
        this.coyote = MOVEMENT.coyoteTime;
      }
      this.grounded = false;
    }

    // Footsteps + stride clock
    if (this.grounded && this.state === 'normal') {
      const speed = this.horizontalSpeed;
      if (speed > 0.6) {
        this.footstepClock += speed * dt;
      }
      if (speed > 1.4) {
        this.stepAccum += speed * dt;
        const stride = speed > 7.2 ? 2.9 : 2.15;
        if (this.stepAccum >= stride) {
          this.stepAccum -= stride;
          this.callbacks.onFootstep?.(Math.min(1, speed / MOVEMENT.sprintSpeed));
        }
      } else if (speed < 0.6) {
        this.stepAccum = 0;
      }
    }
  }

  private handleLanding(impact: number): void {
    this.velocity.y = 0;
    this.exhaustedWalls.clear();
    this.jumpCutPending = false;
    this.stepAccum = 0;
    this.callbacks.onLand?.(impact);

    // Landing in a slide is buffered so pressing C just before touchdown flows into a slide.
    if (
      this.slideBuffer > 0 &&
      this.state === 'normal' &&
      this.horizontalSpeed >= MOVEMENT.slideStartMinSpeed &&
      this.canStand()
    ) {
      this.slideBuffer = 0;
      this.startSlide();
    }
  }

  // ---------------------------------------------------------------------------
  // Sliding
  // ---------------------------------------------------------------------------

  private startSlide(): void {
    const speed = this.horizontalSpeed;
    if (speed < 0.1) return;
    const boosted = Math.min(MOVEMENT.slideBoostCap, speed + MOVEMENT.slideBoost);
    const dirX = this.velocity.x / speed;
    const dirZ = this.velocity.z / speed;
    this.velocity.x = dirX * boosted;
    this.velocity.z = dirZ * boosted;
    this.slideDirX = dirX;
    this.slideDirZ = dirZ;
    this.slideTimer = 0;
    this.height = MOVEMENT.slideHeight;
    this.state = 'sliding';
    this.jumpCutPending = false;
    this.callbacks.onSlideStart?.();
    this.emitState();
  }

  private endSlide(): void {
    if (this.state !== 'sliding') return;
    this.state = 'normal';
    this.height = MOVEMENT.standHeight;
    this.slideTimer = 0;
    this.callbacks.onSlideEnd?.();
    this.emitState();
  }

  private updateSlide(dt: number, wish: Wish, yaw: number): void {
    this.slideTimer += dt;
    const headroom = this.canStand();

    // Vault pressed during a slide: pop up if possible, then vault on this or a later tick.
    if (this.vaultBuffer > 0 && this.grounded && headroom) {
      this.endSlide();
      // If the obstacle is still a little too far away, the buffered vault fires from
      // the normal state on an upcoming tick.
      this.tryStartVault(wish, yaw);
      return;
    }

    // Jump out of a slide whenever there is room to stand up.
    if (this.jumpBuffer > 0 && this.grounded && headroom) {
      this.endSlide();
      this.performJump();
      this.velocity.y -= MOVEMENT.gravity * dt;
      this.applyAirControl(dt, wish);
      const preVy = this.velocity.y;
      const result = resolveMovement(this.position, this.velocity, this.height, dt, this.world);
      this.grounded = result.landed;
      if (result.landed) {
        this.coyote = MOVEMENT.coyoteTime;
        this.grounded = true;
        if (preVy < -8) this.callbacks.onLand?.(-preVy * 0.4);
      }
      return;
    }

    let vx = this.velocity.x;
    let vz = this.velocity.z;
    let speed = Math.hypot(vx, vz);
    let dirX = speed > 0.001 ? vx / speed : this.slideDirX;
    let dirZ = speed > 0.001 ? vz / speed : this.slideDirZ;

    // A/D carves the slide slightly left/right without feeding extra forward speed
    // (friction always wins, so the slide preserves momentum and gradually slows).
    if (wish.mag > 0.01 && speed > 0.1) {
      const along = wish.x * dirX + wish.z * dirZ;
      const perpX = wish.x - dirX * along;
      const perpZ = wish.z - dirZ * along;
      const perpLen = Math.hypot(perpX, perpZ);
      if (perpLen > 0.01) {
        const steer = MOVEMENT.slideSteer * dt;
        vx += (perpX / perpLen) * steer;
        vz += (perpZ / perpLen) * steer;
        speed = Math.hypot(vx, vz);
        dirX = vx / speed;
        dirZ = vz / speed;
      }
    }

    const lowCeiling = !headroom;
    const wantsToStand = this.slideTimer >= MOVEMENT.slideDuration || speed <= MOVEMENT.slideEndSpeed;

    if (wantsToStand && headroom && this.grounded) {
      // Stand up, then let normal movement take over next tick.
      this.velocity.x = vx;
      this.velocity.z = vz;
      this.endSlide();
      return;
    }

    const decel = lowCeiling ? 1.4 : MOVEMENT.slideFriction;
    speed = Math.max(0, speed - decel * dt);
    if (speed > 1e-4) {
      vx = dirX * speed;
      vz = dirZ * speed;
    } else {
      vx = 0;
      vz = 0;
    }

    // Never leave the player stranded under a low ceiling: keep a steady crouch-slide going.
    if (lowCeiling && speed < MOVEMENT.slideCrawlSpeed) {
      const px = wish.mag > 0.05 ? wish.x : this.slideDirX;
      const pz = wish.mag > 0.05 ? wish.z : this.slideDirZ;
      const n = Math.hypot(px, pz) || 1;
      vx = (px / n) * MOVEMENT.slideCrawlSpeed;
      vz = (pz / n) * MOVEMENT.slideCrawlSpeed;
      speed = MOVEMENT.slideCrawlSpeed;
      dirX = vx / speed;
      dirZ = vz / speed;
    }

    if (speed > 0.1) {
      this.slideDirX = dirX;
      this.slideDirZ = dirZ;
    }
    this.velocity.x = vx;
    this.velocity.z = vz;
    this.clampHorizontal();

    const preVy = this.velocity.y;
    const wasGrounded = this.grounded;
    this.velocity.y -= MOVEMENT.gravity * dt;
    const result = resolveMovement(this.position, this.velocity, this.height, dt, this.world);

    if (result.landed) {
      this.grounded = true;
      this.coyote = MOVEMENT.coyoteTime;
      if (!wasGrounded) {
        this.callbacks.onLand?.(Math.min(12, Math.max(result.landingSpeed, Math.abs(preVy)) * 0.55));
      }
    } else {
      if (wasGrounded) this.coyote = MOVEMENT.coyoteTime;
      this.grounded = false;
      // Slid off an edge: pop back to standing in the air if there is room.
      if (this.canStand()) this.endSlide();
    }
  }

  // ---------------------------------------------------------------------------
  // Wall running
  // ---------------------------------------------------------------------------

  private tryAttachWallRun(wish: Wish): boolean {
    if (wish.mag < 0.1) return false;
    const hsp = this.horizontalSpeed;
    if (hsp < MOVEMENT.wallRunMinSpeed) return false;

    const contact = findWallRunContact(this.position, this.height, this.world, MOVEMENT.wallProbe);
    if (!contact || this.exhaustedWalls.has(contact.collider.id)) return false;

    const vz = this.velocity.z;
    if (Math.abs(vz) < MOVEMENT.wallRunMinForward) return false;
    // Wall-running is for jumping roughly along a wall, not straight sideways into it.
    if (Math.abs(vz) / Math.max(hsp, 0.001) < 0.55) return false;

    const sign = Math.sign(vz);
    const targetSpeed = Math.min(
      MOVEMENT.wallRunMaxSpeed,
      Math.max(Math.abs(vz), MOVEMENT.wallRunMinCarry),
    );

    this.state = 'wallrun';
    this.wallSide = contact.side;
    this.wallCollider = contact.collider;
    this.wallTimer = 0;
    this.velocity.set(0, MOVEMENT.wallRunStartVy, sign * targetSpeed);
    const r = MOVEMENT.radius;
    this.position.x =
      contact.side === 'right' ? contact.faceX - r - 0.002 : contact.faceX + r + 0.002;
    this.height = MOVEMENT.standHeight;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.jumpCutPending = false;
    this.callbacks.onWallRunStart?.(contact.side);
    this.emitState();
    return true;
  }

  private updateWallRun(dt: number): void {
    this.wallTimer += dt;
    const wall = this.wallCollider;
    const side = this.wallSide;

    if (!wall || !side) {
      this.endWallRun();
      return;
    }

    // Fresh Space press launches away from the wall.
    if (this.jumpBuffer > 0) {
      this.performWallJump();
      return;
    }

    const stillOnWall = isTouchingWallRunWall(wall, side, this.position, this.height, 0.6);
    if (!stillOnWall || this.wallTimer >= MOVEMENT.wallRunMaxTime) {
      this.endWallRun();
      return;
    }

    const r = MOVEMENT.radius;
    // Glue to the wall face while moving along the tangent (Z axis for all level walls).
    this.position.x = side === 'right' ? wall.minX - r - 0.002 : wall.maxX + r + 0.002;

    let speed = Math.abs(this.velocity.z);
    if (speed < 0.05) {
      this.endWallRun();
      return;
    }
    const sign = Math.sign(this.velocity.z);
    speed = Math.min(MOVEMENT.wallRunMaxSpeed, speed + MOVEMENT.wallRunAccel * dt);
    this.velocity.x = 0;
    this.velocity.z = sign * speed;
    this.velocity.y -= MOVEMENT.wallRunGravity * dt;
    if (this.velocity.y < -3.2) this.velocity.y = -3.2;

    const preVy = this.velocity.y;
    const result = resolveMovement(this.position, this.velocity, this.height, dt, this.world);
    this.position.x = side === 'right' ? wall.minX - r - 0.002 : wall.maxX + r + 0.002;

    if (result.landed) {
      const impact = Math.max(result.landingSpeed, Math.abs(preVy));
      this.velocity.y = 0;
      this.grounded = true;
      this.coyote = MOVEMENT.coyoteTime;
      this.finishWallRun(true);
      this.callbacks.onLand?.(impact);
      this.tryBufferedSlideOnLand();
      return;
    }

    this.grounded = false;
    if ((result.hitZ || result.hitWall) && Math.abs(this.velocity.z) < 1.2) {
      this.endWallRun();
    }
  }

  private finishWallRun(addExhausted: boolean): void {
    const wall = this.wallCollider;
    if (addExhausted && wall) this.exhaustedWalls.add(wall.id);
    this.state = 'normal';
    this.wallSide = null;
    this.wallCollider = null;
    this.wallCooldown = MOVEMENT.wallRunCooldown;
    this.jumpCutPending = false;
    this.callbacks.onWallRunEnd?.();
    this.emitState();
  }

  private endWallRun(): void {
    this.finishWallRun(true);
  }

  private performWallJump(): void {
    const wall = this.wallCollider;
    const side = this.wallSide;
    if (!side) return;
    const normalX = side === 'right' ? -1 : 1;
    this.velocity.x = normalX * MOVEMENT.wallJumpAway;
    this.velocity.y = MOVEMENT.wallJumpUp;
    // Keep the tangent velocity built up along the wall.
    if (wall) this.exhaustedWalls.add(wall.id);
    this.state = 'normal';
    this.wallSide = null;
    this.wallCollider = null;
    this.wallCooldown = MOVEMENT.wallRunCooldown;
    this.jumpBuffer = 0;
    this.jumpCutPending = true;
    this.grounded = false;
    this.coyote = 0;
    this.callbacks.onWallRunEnd?.();
    this.callbacks.onWallJump?.();
    this.emitState();
  }

  private tryBufferedSlideOnLand(): void {
    if (
      this.slideBuffer > 0 &&
      this.state === 'normal' &&
      this.horizontalSpeed >= MOVEMENT.slideStartMinSpeed &&
      this.canStand()
    ) {
      this.slideBuffer = 0;
      this.startSlide();
    }
  }

  // ---------------------------------------------------------------------------
  // Vaulting
  // ---------------------------------------------------------------------------

  private tryStartVault(wish: Wish, yaw: number): boolean {
    const dir = new Vector3();
    if (wish.mag > 0.1) dir.set(wish.x, 0, wish.z);
    else this.cameraForward(yaw, dir);
    dir.normalize();

    const plan = findVaultPlan(this.position, dir, this.world);
    if (!plan) return false;

    this.vaultPlan = plan;
    this.vaultDir.copy(dir);
    this.vaultExitSpeed = Math.min(Math.max(this.horizontalSpeed, 5.2), 12.6);
    this.state = 'vault';
    this.stateTimer = 0;
    this.stateDuration = Math.min(0.44, Math.max(0.3, 0.25 + plan.distance * 0.055));
    this.height = MOVEMENT.standHeight;
    this.grounded = false;
    this.coyote = 0;
    this.jumpCutPending = false;
    this.slideBuffer = 0;
    this.vaultBuffer = 0;
    this.velocity.set(0, 0, 0);
    this.callbacks.onVaultStart?.();
    this.emitState();
    return true;
  }

  private updateVault(dt: number): void {
    const plan = this.vaultPlan;
    if (!plan) {
      this.state = 'normal';
      this.emitState();
      return;
    }
    this.stateTimer += dt;
    const t = clamp01(this.stateTimer / this.stateDuration);
    vaultPathPoint(plan, t, scratchPos);
    this.position.copy(scratchPos);
    this.velocity.set(
      this.vaultDir.x * this.vaultExitSpeed,
      0,
      this.vaultDir.z * this.vaultExitSpeed,
    );

    if (t >= 1) {
      this.position.set(plan.targetX, plan.targetY + COLLISION_EPS, plan.targetZ);
      this.state = 'normal';
      this.height = MOVEMENT.standHeight;
      this.grounded = true;
      this.coyote = MOVEMENT.coyoteTime;
      this.jumpCutPending = false;
      this.vaultPlan = null;
      this.callbacks.onVaultEnd?.();
      this.emitState();
    }
  }

  // ---------------------------------------------------------------------------
  // Ledge recovery (mantle)
  // ---------------------------------------------------------------------------

  private tryStartMantle(wish: Wish, yaw: number): boolean {
    const dir = new Vector3();
    if (wish.mag > 0.15) dir.set(wish.x, 0, wish.z);
    else this.cameraForward(yaw, dir);
    dir.normalize();

    // With no movement input, only recover when genuinely drifting toward the ledge.
    if (wish.mag <= 0.15) {
      const along = this.velocity.x * dir.x + this.velocity.z * dir.z;
      if (along < 1.2) return false;
    }

    const plan = findMantlePlan(this.position, dir, this.world);
    if (!plan) return false;

    this.mantlePlan = plan;
    this.mantleDir.copy(dir);
    this.mantleExitSpeed = Math.min(Math.max(this.horizontalSpeed, 2.8), 9.5);
    this.state = 'mantle';
    this.stateTimer = 0;
    this.stateDuration = 0.36;
    this.height = MOVEMENT.standHeight;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.jumpCutPending = false;
    this.velocity.set(0, 0, 0);
    this.callbacks.onMantleStart?.();
    this.emitState();
    return true;
  }

  private updateMantle(dt: number): void {
    const plan = this.mantlePlan;
    if (!plan) {
      this.state = 'normal';
      this.emitState();
      return;
    }
    this.stateTimer += dt;
    const t = clamp01(this.stateTimer / this.stateDuration);
    mantlePathPoint(plan, t, scratchPos);
    this.position.copy(scratchPos);

    if (t >= 1) {
      this.position.set(plan.targetX, plan.targetY + COLLISION_EPS, plan.targetZ);
      this.state = 'normal';
      this.height = MOVEMENT.standHeight;
      this.grounded = true;
      this.coyote = MOVEMENT.coyoteTime;
      this.jumpCutPending = false;
      this.velocity.set(
        this.mantleDir.x * this.mantleExitSpeed,
        0,
        this.mantleDir.z * this.mantleExitSpeed,
      );
      this.mantlePlan = null;
      this.callbacks.onMantleEnd?.();
      this.emitState();
    }
  }
}
