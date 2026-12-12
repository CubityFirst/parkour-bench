import * as THREE from 'three';

/**
 * Tuning constants for movement + parkour. All values in meters / seconds.
 * Jump reach with these numbers: ~1.3 m up, ~6.6 m across at full sprint,
 * which the level design respects (largest normal gap is 5 m).
 */
export const PHYS = {
  gravity: 22,
  walkSpeed: 6.0,
  sprintSpeed: 9.6,
  groundAccel: 55,
  airAccel: 16,
  groundFriction: 9,
  jumpVel: 7.6,
  /** Rising speed clamped to this when Space is released (variable jump height). */
  jumpCutVel: 3.0,
  coyoteTime: 0.1,
  jumpBuffer: 0.12,

  standHeight: 1.75,
  slideHeight: 0.9,
  halfX: 0.35,
  halfZ: 0.35,

  slideMinSpeed: 4.5,
  slideFriction: 2.4,
  slideSteer: 7,

  wallRunMinSpeed: 6.0,
  wallRunGravityScale: 0.12,
  wallRunMaxTime: 1.8,
  wallRunEntryLift: 2.2,
  wallRunFallClamp: -1.2,
  wallRunDecay: 0.55,
  wallJumpSide: 4.4,
  wallRunCooldown: 0.35,
  wallGap: 0.3,

  vaultMinSpeed: 2.5,
  vaultTime: 0.46,
  vaultMinHeight: 0.55,
  vaultMaxHeight: 1.45,
  vaultMaxDepth: 2.0,

  ledgeTime: 0.62,
  ledgeCooldown: 0.8,
  ledgeMinHeight: 0.25,
  ledgeMaxHeight: 1.45,

  maxFallSpeed: -42
} as const;

/**
 * Quake-style ground/air acceleration: adds speed along the wish direction but
 * never beyond `cap`, so existing momentum is preserved when steering mid-air.
 */
export function accelerate(
  vel: THREE.Vector3,
  wishX: number,
  wishZ: number,
  cap: number,
  accel: number,
  dt: number
): void {
  const len = Math.hypot(wishX, wishZ);
  if (len < 1e-6) return;
  const wx = wishX / len;
  const wz = wishZ / len;
  const speedAlong = vel.x * wx + vel.z * wz;
  const add = Math.min(Math.max(0, cap - speedAlong), accel * dt);
  vel.x += wx * add;
  vel.z += wz * add;
}

/** Exponential-ish horizontal friction used while grounded with no input. */
export function applyFriction(vel: THREE.Vector3, dt: number): void {
  const speed = Math.hypot(vel.x, vel.z);
  if (speed < 1e-6) return;
  const drop = speed * PHYS.groundFriction * dt;
  const factor = Math.max(0, speed - drop) / speed;
  vel.x *= factor;
  vel.z *= factor;
}

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const damp = (current: number, target: number, rate: number, dt: number): number =>
  current + (target - current) * (1 - Math.exp(-rate * dt));
