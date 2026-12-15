import * as THREE from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { WallCandidate } from './ParkourSystem';
import {
  ParkourSystem,
  SLIDE_EYE_HEIGHT,
  SLIDE_HEIGHT,
  STAND_EYE_HEIGHT,
  STAND_HEIGHT,
  type MantlePlan,
  type VaultPlan,
} from './ParkourSystem';
import { PLAYER_RADIUS, PlayerPhysics } from './PlayerPhysics';

export const MOVE = {
  WALK_SPEED: 5.6,
  SPRINT_SPEED: 9.3,
  GROUND_ACCEL: 52,
  GROUND_FRICTION: 9.5,
  GROUND_STEER_RATE: 3.2,
  AIR_ACCEL: 13.5,
  AIR_STEER_RATE: 1.65,
  AIR_FALL_STEER_RATE: 2.2,
  GRAVITY: 25,
  MAX_FALL_SPEED: 42,
  JUMP_SPEED: 8.5,
  JUMP_CUT_MULTIPLIER: 0.55,
  COYOTE_TIME: 0.13,
  JUMP_BUFFER: 0.14,
  SLIDE_MIN_SPEED: 4.6,
  SLIDE_END_SPEED: 3.55,
  SLIDE_BOOST_FACTOR: 1.07,
  SLIDE_BOOST_MAX: 12.2,
  SLIDE_DRAG: 0.86,
  SLIDE_STEER_RATE: 1.25,
  SLIDE_MAX_TIME: 2.05,
  SLIDE_BUFFER: 0.16,
  SLIDE_COOLDOWN: 0.24,
  CRAWL_SPEED: 4.2,
  WALLRUN_MIN_ENTRY_SPEED: 5.0,
  WALLRUN_ATTACH_SPEED: 9.6,
  WALLRUN_KEEP_SPEED: 9.45,
  WALLRUN_MAX_TANGENT: 12.6,
  WALLRUN_MAX_TIME: 2.15,
  WALLRUN_GRAVITY: 4.2,
  WALLRUN_ATTACH_UP: 2.8,
  WALLRUN_MIN_UP: -2.1,
  WALLRUN_STICK: 3.2,
  WALLRUN_JUMP_OUT: 5.9,
  WALLRUN_JUMP_UP: 7.9,
  WALLRUN_JUMP_COOLDOWN: 0.32,
  WALLRUN_END_COOLDOWN: 0.2,
  FOOTSTEP_STRIDE_WALK: 1.85,
  FOOTSTEP_STRIDE_SPRINT: 2.35,
} as const;

export interface PlayerInput {
  /** -1 (left) .. 1 (right) */
  moveX: number;
  /** -1 (back) .. 1 (forward) */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'footstep'; sprint: boolean }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'vaultStart' }
  | { type: 'vaultEnd' }
  | { type: 'mantleStart' }
  | { type: 'mantleEnd' }
  | { type: 'wallRunStart' }
  | { type: 'wallRunEnd'; reason: 'timeout' | 'leftWall' | 'jump' }
  | { type: 'wallJump' };

interface VaultState {
  plan: VaultPlan;
  elapsed: number;
}

interface MantleState {
  plan: MantlePlan;
  elapsed: number;
}

const _forward = new THREE.Vector3();

/**
 * First-person movement brain. It owns the player's kinematic state and turns
 * an input snapshot into a fixed-timestep simulation step.
 */
export class PlayerController {
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  readonly platform: PlayerPhysics;
  readonly parkour: ParkourSystem;

  yaw = 0;
  onGround = true;
  groundId: number | null = null;
  height: number = STAND_HEIGHT;
  eyeTarget: number = STAND_EYE_HEIGHT;

  sliding = false;
  slideTime = 0;
  slideCooldown = 0;
  private slideBuffer = 0;

  sprinting = false;
  private jumpBuffer = 0;
  private coyote = 0;
  private jumping = false;
  private jumpCutAvailable = false;
  private footstepAccum = 0;

  wallRunActive = false;
  wallRunSide: 1 | -1 = 1;
  readonly wallRunNormal = new THREE.Vector3(1, 0, 0);
  wallRunColliderId: number | null = null;
  wallRunTime = 0;
  wallRunCooldown = 0;
  private wallSnapX: number | null = null;
  private wallSnapZ: number | null = null;
  private wallRunBlockedId: number | null = null;

  vault: VaultState | null = null;
  mantle: MantleState | null = null;

  readonly events: PlayerEvent[] = [];

  constructor(private readonly world: CollisionWorld) {
    this.platform = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world);
  }

  reset(x: number, y: number, z: number, yaw: number): void {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.onGround = true;
    this.groundId = null;
    this.height = STAND_HEIGHT;
    this.eyeTarget = STAND_EYE_HEIGHT;
    this.sliding = false;
    this.slideTime = 0;
    this.slideCooldown = 0;
    this.slideBuffer = 0;
    this.sprinting = false;
    this.jumpBuffer = 0;
    this.coyote = MOVE.COYOTE_TIME;
    this.jumping = false;
    this.jumpCutAvailable = false;
    this.footstepAccum = 0;
    this.wallRunActive = false;
    this.wallRunSide = 1;
    this.wallRunNormal.set(1, 0, 0);
    this.wallRunColliderId = null;
    this.wallRunTime = 0;
    this.wallRunCooldown = 0;
    this.wallSnapX = null;
    this.wallSnapZ = null;
    this.wallRunBlockedId = null;
    this.vault = null;
    this.mantle = null;
    this.events.length = 0;
  }

  setYaw(yaw: number): void {
    this.yaw = yaw;
  }

  /** Horizontal forward vector derived from the current camera yaw. */
  getForward(out = _forward): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  getForward3D(out: THREE.Vector3): THREE.Vector3 {
    return this.getForward(out);
  }

  getHorizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  getSpeedKmh(): number {
    return Math.round(Math.hypot(this.velocity.x, this.velocity.z) * 3.6);
  }

  isInAction(): boolean {
    return this.vault !== null || this.mantle !== null;
  }

  getVaultProgress(): number | null {
    if (!this.vault) return null;
    return Math.max(0, Math.min(1, this.vault.elapsed / this.vault.plan.duration));
  }

  getMantleProgress(): number | null {
    if (!this.mantle) return null;
    return Math.max(0, Math.min(1, this.mantle.elapsed / this.mantle.plan.duration));
  }

  drainEvents(): PlayerEvent[] {
    if (this.events.length === 0) return [];
    return this.events.splice(0, this.events.length);
  }

  update(input: PlayerInput, dt: number): void {
    const wasOnGround = this.onGround;

    // ---- Timers and buffered inputs ----------------------------------------
    if (wasOnGround) {
      this.coyote = MOVE.COYOTE_TIME;
      this.wallRunTime = 0;
      this.wallRunBlockedId = null;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = Math.max(0, this.slideBuffer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);

    if (input.jumpPressed) this.jumpBuffer = MOVE.JUMP_BUFFER;
    if (input.slidePressed) this.slideBuffer = MOVE.SLIDE_BUFFER;

    // ---- Action overrides (vault / mantle) ---------------------------------
    if (this.vault) {
      this.updateVault(dt);
      this.housekeeping();
      return;
    }
    if (this.mantle) {
      this.updateMantle(dt);
      this.housekeeping();
      return;
    }

    // ---- Desired movement direction ----------------------------------------
    const forward = this.getForward(_forward);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    let wishX = forward.x * input.moveZ + rightX * input.moveX;
    let wishZ = forward.z * input.moveZ + rightZ * input.moveX;
    const wishLength = Math.hypot(wishX, wishZ);
    if (wishLength > 1e-4) {
      wishX /= wishLength;
      wishZ /= wishLength;
    } else {
      wishX = 0;
      wishZ = 0;
    }
    const maxGroundSpeed = input.sprint ? MOVE.SPRINT_SPEED : MOVE.WALK_SPEED;
    this.sprinting = input.sprint && wishLength > 0.01;

    // ---- Vault request ------------------------------------------------------
    if (input.vaultPressed) {
      const plan = this.parkour.findVaultPlan(this.position, forward, this.getHorizontalSpeed(), this.height);
      if (plan) {
        this.beginVault(plan);
        this.updateVault(0);
        this.housekeeping();
        return;
      }
    }

    // ---- Maintain or validate an active wall run ----------------------------
    if (this.wallRunActive) {
      const candidate = this.parkour.findWallCandidate(
        this.position,
        this.velocity,
        this.yaw,
        this.height,
        this.wallRunColliderId,
      );
      if (!candidate) {
        this.endWallRun('leftWall');
      } else {
        this.wallRunNormal.copy(candidate.normal);
        this.wallRunSide = candidate.side;
        this.wallSnapX = candidate.snapX;
        this.wallSnapZ = candidate.snapZ;
        this.updateWallRun(dt);
      }
    }

    // ---- Jumping / wall jumping --------------------------------------------
    if (this.jumpBuffer > 0) {
      if (this.wallRunActive) {
        this.performWallJump();
      } else if (this.coyote > 0) {
        const canStand = !this.sliding || this.hasStandingHeadroom();
        if (canStand) {
          if (this.sliding) this.stopSlide();
          this.velocity.y = MOVE.JUMP_SPEED;
          this.onGround = false;
          this.coyote = 0;
          this.jumpBuffer = 0;
          this.jumping = true;
          this.jumpCutAvailable = true;
          this.events.push({ type: 'jump' });
        }
      }
    }

    // Releasing jump early trims upward velocity for variable jump height.
    if (this.jumping && this.jumpCutAvailable && !input.jumpHeld && this.velocity.y > 0) {
      this.velocity.y *= MOVE.JUMP_CUT_MULTIPLIER;
      this.jumpCutAvailable = false;
    }

    // ---- Start a slide -------------------------------------------------------
    const speedBeforeSlide = this.getHorizontalSpeed();
    if (
      this.slideBuffer > 0 &&
      !this.sliding &&
      this.onGround &&
      this.slideCooldown <= 0 &&
      speedBeforeSlide >= MOVE.SLIDE_MIN_SPEED
    ) {
      this.beginSlide(speedBeforeSlide);
    }

    // ---- Slide upkeep --------------------------------------------------------
    if (this.sliding) {
      this.slideTime += dt;
      const speed = this.getHorizontalSpeed();
      const shouldTryStand =
        this.slideTime >= MOVE.SLIDE_MAX_TIME || (speed < MOVE.SLIDE_END_SPEED && this.slideTime > 0.08);
      if (shouldTryStand && (this.onGround ? this.hasStandingHeadroom() : this.world.isFree(
        this.position.x,
        this.position.y + 0.025,
        this.position.z,
        PLAYER_RADIUS,
        STAND_HEIGHT,
      ))) {
        this.stopSlide();
      }
    }
    this.height = this.sliding ? SLIDE_HEIGHT : STAND_HEIGHT;
    this.eyeTarget = this.sliding ? SLIDE_EYE_HEIGHT : STAND_EYE_HEIGHT;

    // ---- Attach to a wall-run surface while airborne -------------------------
    if (
      !this.onGround &&
      !this.wallRunActive &&
      this.wallRunCooldown <= 0 &&
      this.wallRunTime < MOVE.WALLRUN_MAX_TIME &&
      this.getHorizontalSpeed() >= MOVE.WALLRUN_MIN_ENTRY_SPEED
    ) {
      const candidate = this.parkour.findWallCandidate(
        this.position,
        this.velocity,
        this.yaw,
        this.height,
        this.wallRunBlockedId,
      );
      if (candidate) this.beginWallRun(candidate);
    }

    // ---- Horizontal motion ---------------------------------------------------
    if (!this.wallRunActive) {
      if (this.sliding && this.onGround) {
        this.applySlideMotion(wishX, wishZ, wishLength, dt);
      } else if (this.onGround) {
        this.applyGroundMotion(wishX, wishZ, wishLength, maxGroundSpeed, dt);
      } else {
        this.applyAirMotion(wishX, wishZ, wishLength, input.sprint, dt);
      }
    }

    // ---- Gravity -------------------------------------------------------------
    if (this.wallRunActive) {
      this.velocity.y -= MOVE.WALLRUN_GRAVITY * dt;
      if (this.velocity.y < MOVE.WALLRUN_MIN_UP) this.velocity.y = MOVE.WALLRUN_MIN_UP;
    } else {
      this.velocity.y -= MOVE.GRAVITY * dt;
      if (this.velocity.y < -MOVE.MAX_FALL_SPEED) this.velocity.y = -MOVE.MAX_FALL_SPEED;
    }

    // ---- Integrate and collide ----------------------------------------------
    const incomingVy = this.velocity.y;
    const prevX = this.position.x;
    const prevZ = this.position.z;
    const wasGroundedNow = this.onGround;

    const result = this.platform.moveAndCollide(
      this.position,
      this.velocity,
      this.height,
      dt,
      wasGroundedNow && !this.wallRunActive,
    );

    // Leaving a wall because it ended mid-air does not count as landing.
    if (result.onGround) {
      if (!this.wallRunActive) {
        this.coyote = MOVE.COYOTE_TIME;
        this.wallRunTime = 0;
        this.wallRunBlockedId = null;
        this.wallRunCooldown = 0;
        this.jumping = false;
        this.jumpCutAvailable = false;
      }
      if (!this.onGround) {
        // First contact after being airborne: landing feedback.
        this.wallRunActive = false;
        this.velocity.y = 0;
        const impact = Math.max(0, -incomingVy);
        this.events.push({ type: 'land', impact });
        if (this.sliding) {
          this.height = SLIDE_HEIGHT;
        } else {
          this.height = STAND_HEIGHT;
        }
      }
      this.onGround = true;
      this.groundId = result.groundId;
    } else {
      this.onGround = false;
      this.groundId = null;
    }

    // ---- Footsteps -----------------------------------------------------------
    if (this.onGround && !this.sliding && !this.wallRunActive) {
      const moved = Math.hypot(this.position.x - prevX, this.position.z - prevZ);
      this.footstepAccum += moved;
      const stride = this.sprinting ? MOVE.FOOTSTEP_STRIDE_SPRINT : MOVE.FOOTSTEP_STRIDE_WALK;
      if (this.footstepAccum >= stride) {
        this.footstepAccum -= stride;
        if (this.footstepAccum > stride) this.footstepAccum = 0;
        this.events.push({ type: 'footstep', sprint: this.sprinting });
      }
    } else {
      this.footstepAccum = Math.min(this.footstepAccum, 0.5);
    }

    // ---- Ledge recovery (automatic when falling just below a rooftop) --------
    if (!this.onGround && !this.wallRunActive && this.velocity.y < 1.25 && !this.vault && !this.mantle) {
      const plan = this.parkour.findMantlePlan(this.position, this.velocity, forward);
      if (plan) this.beginMantle(plan);
    }

    this.housekeeping();
  }

  /** Shared bookkeeping for eye height and collision height after each step. */
  private housekeeping(): void {
    if (this.vault || this.mantle) {
      this.eyeTarget = STAND_EYE_HEIGHT;
      this.height = STAND_HEIGHT;
    } else if (this.sliding) {
      this.height = SLIDE_HEIGHT;
      this.eyeTarget = SLIDE_EYE_HEIGHT;
    } else {
      this.height = STAND_HEIGHT;
      this.eyeTarget = STAND_EYE_HEIGHT;
    }
  }

  // ---------------------------------------------------------------------------
  // Ground / air / slide locomotion
  // ---------------------------------------------------------------------------

  private accelerateToward(targetX: number, targetZ: number, maxDeltaV: number, dt: number): void {
    const dvx = targetX - this.velocity.x;
    const dvz = targetZ - this.velocity.z;
    const dv = Math.hypot(dvx, dvz);
    if (dv < 1e-5) return;
    const scale = Math.min(1, (maxDeltaV * dt) / dv);
    this.velocity.x += dvx * scale;
    this.velocity.z += dvz * scale;
  }

  /** Rotates (dirX, dirZ) toward (targetX, targetZ) by at most maxRadians. */
  private steerVelocity(dirX: number, dirZ: number, targetX: number, targetZ: number, maxRadians: number): void {
    const dot = Math.max(-1, Math.min(1, dirX * targetX + dirZ * targetZ));
    const cross = dirX * targetZ - dirZ * targetX;
    const angle = Math.atan2(cross, dot);
    const step = Math.max(-maxRadians, Math.min(maxRadians, angle));
    const c = Math.cos(step);
    const s = Math.sin(step);
    const nx = dirX * c - dirZ * s;
    const nz = dirX * s + dirZ * c;
    dirX = nx;
    dirZ = nz;
    const speed = this.getHorizontalSpeed();
    this.velocity.x = dirX * speed;
    this.velocity.z = dirZ * speed;
  }

  private applyGroundMotion(wishX: number, wishZ: number, wishLength: number, maxSpeed: number, dt: number): void {
    const speed = this.getHorizontalSpeed();
    if (wishLength < 1e-4) {
      // Controlled friction: brisk stop, but momentum above walk speed decays
      // gently enough to feel like carving rather than hitting a brake wall.
      const drop = Math.exp(-MOVE.GROUND_FRICTION * dt);
      this.velocity.x *= drop;
      this.velocity.z *= drop;
      if (speed < 0.06) {
        this.velocity.x = 0;
        this.velocity.z = 0;
      }
      return;
    }

    if (speed > maxSpeed + 0.06) {
      // Preserve excess momentum (slide-jump landings, wall jump exits) while
      // letting the player carve toward the desired direction.
      const dirX = this.velocity.x / speed;
      const dirZ = this.velocity.z / speed;
      const dot = dirX * wishX + dirZ * wishZ;
      if (dot < -0.3) {
        // Actively pushing against travel = skid/brake.
        this.accelerateToward(wishX * maxSpeed, wishZ * maxSpeed, MOVE.GROUND_ACCEL * 1.35, dt);
      } else {
        this.steerVelocity(dirX, dirZ, wishX, wishZ, MOVE.GROUND_STEER_RATE * dt);
        // Bleed only a whisper of excess speed so chains stay rewarding.
        const bleed = Math.exp(-0.35 * dt);
        const newSpeed = speed * bleed;
        const s2 = Math.max(0, this.getHorizontalSpeed());
        if (s2 > 1e-4) {
          this.velocity.x *= newSpeed / s2;
          this.velocity.z *= newSpeed / s2;
        }
      }
      return;
    }

    this.accelerateToward(wishX * maxSpeed, wishZ * maxSpeed, MOVE.GROUND_ACCEL, dt);
  }

  private applyAirMotion(wishX: number, wishZ: number, wishLength: number, sprint: boolean, dt: number): void {
    if (wishLength < 1e-4) return;
    const speed = this.getHorizontalSpeed();
    const targetSpeed = sprint ? MOVE.SPRINT_SPEED : Math.max(MOVE.WALK_SPEED, 5.4);

    if (speed > targetSpeed + 0.08) {
      const dirX = this.velocity.x / speed;
      const dirZ = this.velocity.z / speed;
      const dot = dirX * wishX + dirZ * wishZ;
      if (dot < -0.25) {
        this.accelerateToward(wishX * targetSpeed, wishZ * targetSpeed, MOVE.AIR_ACCEL * 1.15, dt);
      } else {
        const rate = this.velocity.y > 0 ? MOVE.AIR_STEER_RATE : MOVE.AIR_FALL_STEER_RATE;
        this.steerVelocity(dirX, dirZ, wishX, wishZ, rate * dt);
      }
    } else {
      this.accelerateToward(wishX * targetSpeed, wishZ * targetSpeed, MOVE.AIR_ACCEL, dt);
    }
  }

  private applySlideMotion(wishX: number, wishZ: number, wishLength: number, dt: number): void {
    const speedBefore = this.getHorizontalSpeed();
    const drag = Math.exp(-MOVE.SLIDE_DRAG * dt);
    this.velocity.x *= drag;
    this.velocity.z *= drag;

    let speed = speedBefore * drag;
    if (wishLength > 1e-4 && speed > 0.15) {
      this.steerVelocity(this.velocity.x / speed, this.velocity.z / speed, wishX, wishZ, MOVE.SLIDE_STEER_RATE * dt);
      speed = this.getHorizontalSpeed();
    }

    // If the slide has slowed to a crawl underneath a low ceiling and cannot
    // stand up yet, allow a crouched shuffle so the player can never get stuck.
    if (speed < MOVE.SLIDE_END_SPEED && !this.hasStandingHeadroom() && wishLength > 1e-4) {
      this.accelerateToward(wishX * MOVE.CRAWL_SPEED, wishZ * MOVE.CRAWL_SPEED, 18, dt);
    }
  }

  // ---------------------------------------------------------------------------
  // Slide
  // ---------------------------------------------------------------------------

  private hasStandingHeadroom(): boolean {
    return this.world.isFree(this.position.x, this.position.y + 0.025, this.position.z, PLAYER_RADIUS, STAND_HEIGHT);
  }

  private beginSlide(speed: number): void {
    this.sliding = true;
    this.slideTime = 0;
    this.slideBuffer = 0;
    this.height = SLIDE_HEIGHT;
    this.eyeTarget = SLIDE_EYE_HEIGHT;
    const boosted = Math.min(Math.max(speed, speed * MOVE.SLIDE_BOOST_FACTOR), Math.max(speed, MOVE.SLIDE_BOOST_MAX));
    if (speed > 0.01) {
      this.velocity.x *= boosted / speed;
      this.velocity.z *= boosted / speed;
    }
    this.events.push({ type: 'slideStart' });
  }

  private stopSlide(): void {
    if (!this.sliding) return;
    this.sliding = false;
    this.slideCooldown = MOVE.SLIDE_COOLDOWN;
    this.height = STAND_HEIGHT;
    this.eyeTarget = STAND_EYE_HEIGHT;
    this.events.push({ type: 'slideEnd' });
  }

  // ---------------------------------------------------------------------------
  // Wall running
  // ---------------------------------------------------------------------------

  private beginWallRun(candidate: WallCandidate): void {
    const n = candidate.normal;
    if (candidate.snapX !== null) this.position.x = candidate.snapX;
    if (candidate.snapZ !== null) this.position.z = candidate.snapZ;

    const normalSpeed = this.velocity.x * n.x + this.velocity.z * n.z;
    const tx = this.velocity.x - n.x * normalSpeed;
    const tz = this.velocity.z - n.z * normalSpeed;
    const tangentSpeed = Math.hypot(tx, tz);
    if (tangentSpeed < 3.5) return;

    const newSpeed = Math.min(
      MOVE.WALLRUN_MAX_TANGENT,
      Math.max(tangentSpeed, MOVE.WALLRUN_ATTACH_SPEED),
    );
    const txUnit = tx / tangentSpeed;
    const tzUnit = tz / tangentSpeed;

    this.wallRunActive = true;
    this.wallRunColliderId = candidate.collider.id;
    this.wallRunNormal.copy(n);
    this.wallRunSide = candidate.side;
    this.wallSnapX = candidate.snapX;
    this.wallSnapZ = candidate.snapZ;
    this.velocity.x = txUnit * newSpeed - n.x * MOVE.WALLRUN_STICK;
    this.velocity.z = tzUnit * newSpeed - n.z * MOVE.WALLRUN_STICK;
    // Cap the jump's upward velocity on attach. Without this a fresh jump
    // would rocket straight up the wall and out of its runnable band.
    this.velocity.y = MOVE.WALLRUN_ATTACH_UP;
    this.onGround = false;
    this.coyote = 0;
    this.jumping = false;
    this.jumpCutAvailable = false;
    if (this.sliding) this.stopSlide();
    this.events.push({ type: 'wallRunStart' });
  }

  private updateWallRun(dt: number): void {
    this.wallRunTime += dt;
    if (this.wallRunTime > MOVE.WALLRUN_MAX_TIME) {
      this.endWallRun('timeout');
      return;
    }

    const n = this.wallRunNormal;
    if (this.wallSnapX !== null) this.position.x = this.wallSnapX;
    if (this.wallSnapZ !== null) this.position.z = this.wallSnapZ;

    const normalSpeed = this.velocity.x * n.x + this.velocity.z * n.z;
    const tx = this.velocity.x - n.x * normalSpeed;
    const tz = this.velocity.z - n.z * normalSpeed;
    const tangentSpeed = Math.hypot(tx, tz);
    if (tangentSpeed < 4.0) {
      this.endWallRun('leftWall');
      return;
    }

    let newSpeed = tangentSpeed;
    if (newSpeed < MOVE.WALLRUN_KEEP_SPEED) newSpeed = MOVE.WALLRUN_KEEP_SPEED;
    if (newSpeed > MOVE.WALLRUN_MAX_TANGENT) newSpeed = MOVE.WALLRUN_MAX_TANGENT;

    this.velocity.x = (tx / tangentSpeed) * newSpeed - n.x * MOVE.WALLRUN_STICK;
    this.velocity.z = (tz / tangentSpeed) * newSpeed - n.z * MOVE.WALLRUN_STICK;
    this.onGround = false;
  }

  private endWallRun(reason: 'timeout' | 'leftWall' | 'jump'): void {
    if (!this.wallRunActive) return;
    this.wallRunActive = false;
    this.wallRunBlockedId = this.wallRunColliderId;
    this.wallRunCooldown = Math.max(this.wallRunCooldown, MOVE.WALLRUN_END_COOLDOWN);
    if (reason === 'timeout') this.wallRunTime = MOVE.WALLRUN_MAX_TIME + 0.01;

    // Remove the inward sticking velocity so we peel away cleanly.
    const n = this.wallRunNormal;
    const vn = this.velocity.x * n.x + this.velocity.z * n.z;
    if (vn < 0) {
      this.velocity.x -= n.x * vn;
      this.velocity.z -= n.z * vn;
    }
    this.wallSnapX = null;
    this.wallSnapZ = null;
    this.wallRunColliderId = null;
    this.events.push({ type: 'wallRunEnd', reason });
  }

  private performWallJump(): void {
    const n = this.wallRunNormal;
    const normalSpeed = this.velocity.x * n.x + this.velocity.z * n.z;
    const tx = this.velocity.x - n.x * normalSpeed;
    const tz = this.velocity.z - n.z * normalSpeed;
    const tangentSpeed = Math.hypot(tx, tz);
    const unitX = tangentSpeed > 0.01 ? tx / tangentSpeed : 0;
    const unitZ = tangentSpeed > 0.01 ? tz / tangentSpeed : -1;
    const exitSpeed = Math.min(
      MOVE.WALLRUN_MAX_TANGENT,
      Math.max(tangentSpeed, MOVE.WALLRUN_KEEP_SPEED),
    );

    const blocked = this.wallRunColliderId;
    this.wallRunActive = false;
    this.wallRunBlockedId = blocked;
    this.wallRunColliderId = null;
    this.wallSnapX = null;
    this.wallSnapZ = null;
    this.wallRunCooldown = MOVE.WALLRUN_JUMP_COOLDOWN;
    // Exhaust the airtime wall-run budget: a wall jump cannot be used to chain
    // endlessly along the same wall without landing first.
    this.wallRunTime = MOVE.WALLRUN_MAX_TIME + 0.01;

    this.velocity.x = unitX * exitSpeed + n.x * MOVE.WALLRUN_JUMP_OUT;
    this.velocity.z = unitZ * exitSpeed + n.z * MOVE.WALLRUN_JUMP_OUT;
    this.velocity.y = MOVE.WALLRUN_JUMP_UP;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumping = true;
    this.jumpCutAvailable = true;

    this.events.push({ type: 'wallRunEnd', reason: 'jump' });
    this.events.push({ type: 'wallJump' });
  }

  // ---------------------------------------------------------------------------
  // Vaulting
  // ---------------------------------------------------------------------------

  private beginVault(plan: VaultPlan): void {
    if (this.sliding) this.stopSlide();
    this.wallRunActive = false;
    this.wallRunColliderId = null;
    this.vault = { plan, elapsed: 0 };
    this.onGround = false;
    this.jumping = false;
    this.jumpCutAvailable = false;
    this.coyote = 0;
    this.height = STAND_HEIGHT;
    this.eyeTarget = STAND_EYE_HEIGHT;
    this.velocity.set(0, 0, 0);
    this.events.push({ type: 'vaultStart' });
  }

  private updateVault(dt: number): void {
    const state = this.vault;
    if (!state) return;
    const plan = state.plan;
    state.elapsed += dt;
    const t = Math.max(0, Math.min(1, state.elapsed / plan.duration));
    const smooth = t * t * (3 - 2 * t);

    this.position.x = plan.start.x + (plan.landing.x - plan.start.x) * smooth;
    this.position.z = plan.start.z + (plan.landing.z - plan.start.z) * smooth;
    this.position.y =
      plan.start.y + (plan.landing.y - plan.start.y) * smooth + plan.arcHeight * Math.sin(Math.PI * t);
    this.velocity.set(0, 0, 0);
    this.height = STAND_HEIGHT;
    this.eyeTarget = STAND_EYE_HEIGHT;
    this.onGround = false;

    if (t >= 1) {
      this.position.copy(plan.landing);
      this.velocity.copy(plan.exitVelocity);
      this.velocity.y = 0;
      this.vault = null;
      this.onGround = true;
      this.wallRunTime = 0;
      this.wallRunBlockedId = null;
      this.wallRunCooldown = 0;
      this.coyote = MOVE.COYOTE_TIME;
      this.height = STAND_HEIGHT;
      this.events.push({ type: 'vaultEnd' });
    }
  }

  // ---------------------------------------------------------------------------
  // Ledges / mantling
  // ---------------------------------------------------------------------------

  private beginMantle(plan: MantlePlan): void {
    if (this.sliding) this.stopSlide();
    this.mantle = { plan, elapsed: 0 };
    if (this.wallRunActive) {
      this.wallRunActive = false;
      this.wallRunColliderId = null;
      this.wallSnapX = null;
      this.wallSnapZ = null;
    }
    this.onGround = false;
    this.jumping = false;
    this.jumpCutAvailable = false;
    this.height = STAND_HEIGHT;
    this.eyeTarget = STAND_EYE_HEIGHT;
    this.velocity.set(0, 0, 0);
    this.events.push({ type: 'mantleStart' });
  }

  private updateMantle(dt: number): void {
    const state = this.mantle;
    if (!state) return;
    const plan = state.plan;
    state.elapsed += dt;
    const t = Math.max(0, Math.min(1, state.elapsed / plan.duration));

    // Rise first, then travel inward: feet are above the roof plane before the
    // body crosses the ledge, preventing any visible clipping through the wall.
    const riseT = Math.max(0, Math.min(1, t / 0.62));
    const moveT = Math.max(0, Math.min(1, (t - 0.2) / 0.8));
    const rise = riseT * riseT * (3 - 2 * riseT);
    const move = moveT * moveT * (3 - 2 * moveT);

    this.position.x = plan.start.x + (plan.landing.x - plan.start.x) * move;
    this.position.z = plan.start.z + (plan.landing.z - plan.start.z) * move;
    this.position.y = plan.start.y + (plan.landing.y - plan.start.y) * rise;
    this.velocity.set(0, 0, 0);
    this.height = STAND_HEIGHT;
    this.eyeTarget = STAND_EYE_HEIGHT;
    this.onGround = false;

    if (t >= 1) {
      this.position.copy(plan.landing);
      this.velocity.copy(plan.exitVelocity);
      this.velocity.y = 0;
      this.mantle = null;
      this.onGround = true;
      this.wallRunTime = 0;
      this.wallRunBlockedId = null;
      this.wallRunCooldown = 0;
      this.coyote = MOVE.COYOTE_TIME;
      this.height = STAND_HEIGHT;
      this.events.push({ type: 'mantleEnd' });
    }
  }
}
