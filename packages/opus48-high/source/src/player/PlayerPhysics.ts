/**
 * PlayerPhysics — the player's mutable state plus low-level movement helpers.
 *
 * Position is stored as the FEET point (bottom-centre of the collision AABB).
 * The player is a vertical box: half-extents (radius, height/2, radius).
 *
 * The movement model is a lightweight Quake-style accelerate/friction pair.
 * It gives the responsive, momentum-preserving feel the design calls for:
 * friction only bleeds speed on the ground, air motion is conserved, and
 * strafing while airborne allows subtle steering without killing momentum.
 */

import * as THREE from 'three';
import { CollisionWorld, MoveResult, SurfaceTag } from '../world/CollisionWorld';

/** Tuning constants. All distances in metres, speeds in m/s, time in seconds. */
export const PHYS = {
  gravity: 24,

  walkSpeed: 5.6,
  sprintSpeed: 9.7,
  crouchSpeed: 3.2,

  groundAccel: 95,
  groundFriction: 9,
  stopSpeed: 1.6,
  airAccel: 26,

  jumpSpeed: 8.5, // => apex ~1.5 m; sprint-jump reach ~6.6 m
  jumpCutoffFactor: 0.45, // short-hop when the jump key is released early

  coyoteTime: 0.12,
  jumpBuffer: 0.12,

  radius: 0.35,
  standHeight: 1.82,
  slideHeight: 0.95,
  standEye: 1.62,
  slideEye: 0.72,

  // Slide
  slideBoost: 2.4, // speed added at slide start
  slideSpeedCap: 13.5,
  slideFriction: 5.2,
  slideMinSpeed: 3.6, // below this the slide ends
  slideMaxTime: 1.25,
  slideSteer: 7, // lateral steering accel during slide

  // Wall run
  wallRunMinSpeed: 6.0,
  wallRunMaxTime: 1.6,
  wallRunGravity: 6.5, // reduced gravity while attached
  wallRunUpImpulse: 2.6, // small initial lift when latching
  wallRunForwardBoost: 10.4, // along-wall target speed
  wallJumpOut: 6.8,
  wallJumpUp: 7.4,
  wallStickTime: 0.12, // grace before gravity ramps back
  wallReattachCooldown: 0.25,

  // Vault / mantle
  vaultReach: 1.1,
  vaultMinTop: 0.4,
  vaultMaxTop: 1.35,
  vaultTime: 0.26,
  mantleReach: 0.7,
  mantleMinTop: 1.2,
  mantleMaxTop: 2.3,
  mantleTime: 0.3,
  stepUpMax: 0.4, // auto-step small lips while walking
};

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'mantle' | 'vault';

export type PlayerEventType =
  | 'jump'
  | 'land'
  | 'footstep'
  | 'slidestart'
  | 'slideend'
  | 'wallstart'
  | 'walljump'
  | 'vault'
  | 'mantle';

export interface PlayerEvent {
  type: PlayerEventType;
  /** Generic magnitude (e.g. landing speed) for scaling feedback. */
  intensity?: number;
}

export class PlayerPhysics {
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();

  radius = PHYS.radius;
  height = PHYS.standHeight;

  mode: MoveMode = 'air';
  onGround = false;
  groundTag: SurfaceTag | null = null;

  // Look direction (yaw) supplied by the camera each step — drives wish dir.
  yaw = 0;

  // Input snapshot for this step (filled by controller).
  wishX = 0; // strafe: -1 left .. +1 right
  wishZ = 0; // forward: +1 forward .. -1 back
  sprinting = false;

  // Timers
  coyoteTimer = 0;
  jumpBufferTimer = 0;
  airborneTime = 0;
  slideTimer = 0;
  wallRunTimer = 0;
  wallCooldown = 0;
  footstepDistance = 0;

  // Jump handling
  jumpHeld = false;
  canCutJump = false;

  // Slide state
  sliding = false;

  // Wall-run state
  wallRunning = false;
  wallSide = 0; // -1 wall on left, +1 wall on right
  wallNormal = new THREE.Vector3();

  // Scripted moves (vault / mantle) progress
  scripted: null | {
    type: 'vault' | 'mantle';
    from: THREE.Vector3;
    to: THREE.Vector3;
    elapsed: number;
    duration: number;
    arc: number;
  } = null;

  // Landing feedback captured for the camera.
  landImpact = 0;

  events: PlayerEvent[] = [];

  private _center = new THREE.Vector3();
  private _half = new THREE.Vector3();

  emit(type: PlayerEventType, intensity?: number) {
    this.events.push({ type, intensity });
  }

  drainEvents(): PlayerEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  center(out = this._center): THREE.Vector3 {
    return out.set(this.position.x, this.position.y + this.height / 2, this.position.z);
  }

  half(out = this._half): THREE.Vector3 {
    return out.set(this.radius, this.height / 2, this.radius);
  }

  horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  /** Current eye height above the feet, interpolated for slide crouch. */
  get isCrouched(): boolean {
    return this.height < PHYS.standHeight - 0.05;
  }

  /** Forward unit vector from yaw (XZ plane). */
  forward(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  /** Right unit vector from yaw (XZ plane). */
  right(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  // ---- Movement model helpers ----

  /** Quake-style ground friction: bleed horizontal speed toward zero. */
  applyFriction(friction: number, dt: number) {
    const speed = this.horizontalSpeed();
    if (speed < 0.05) {
      this.velocity.x = 0;
      this.velocity.z = 0;
      return;
    }
    const control = speed < PHYS.stopSpeed ? PHYS.stopSpeed : speed;
    const drop = control * friction * dt;
    const newSpeed = Math.max(0, speed - drop) / speed;
    this.velocity.x *= newSpeed;
    this.velocity.z *= newSpeed;
  }

  /** Quake-style acceleration toward a wish direction, capped at wishSpeed. */
  accelerate(wishDir: THREE.Vector3, wishSpeed: number, accel: number, dt: number) {
    const current = this.velocity.x * wishDir.x + this.velocity.z * wishDir.z;
    const add = wishSpeed - current;
    if (add <= 0) return;
    let accelSpeed = accel * wishSpeed * dt;
    if (accelSpeed > add) accelSpeed = add;
    this.velocity.x += wishDir.x * accelSpeed;
    this.velocity.z += wishDir.z * accelSpeed;
  }

  /** Resolve the current velocity against the world for `dt`. */
  integrate(world: CollisionWorld, dt: number): MoveResult {
    const center = this.center();
    const half = this.half();
    const res = world.moveAABB(center, half, this.velocity, dt);
    // center -> feet
    this.position.set(center.x, center.y - this.height / 2, center.z);
    this.onGround = res.onGround;
    this.groundTag = res.groundTag;
    if (res.hitCeiling) this.velocity.y = Math.min(this.velocity.y, 0);
    return res;
  }
}
