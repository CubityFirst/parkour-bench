import * as THREE from 'three';

/**
 * Central movement tuning. Every number the level design depends on lives here
 * so jump distances can be reasoned about:
 *
 *   rise time   = JUMP_SPEED / GRAVITY                 = 8.6 / 24  ≈ 0.358 s
 *   flat airtime (land at same height) ≈ 2 * 0.358     ≈ 0.717 s
 *   flat sprint jump distance ≈ SPRINT_SPEED * airtime ≈ 11.5 * 0.717 ≈ 8.2 m
 *
 * Level gaps are therefore kept at or below ~7 m, leaving landing margin.
 */
export const TUNE = {
  // --- body ---
  RADIUS: 0.36,
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.95,
  EYE_OFFSET: 1.62, // from feet when standing
  SLIDE_EYE_OFFSET: 0.72,

  // --- ground movement ---
  WALK_SPEED: 6.2,
  SPRINT_SPEED: 11.5,
  GROUND_ACCEL: 70,
  GROUND_FRICTION: 11,
  /** Friction applied for a moment after landing, so landings feel planted. */
  LANDING_FRICTION: 5,

  // --- air ---
  GRAVITY: 24,
  /** Gravity multiplier while the jump key is held and we're still rising. */
  JUMP_HOLD_GRAVITY_SCALE: 0.52,
  AIR_ACCEL: 26,
  AIR_CONTROL: 0.62,
  TERMINAL_VELOCITY: 58,

  // --- jumping ---
  JUMP_SPEED: 8.6,
  COYOTE_TIME: 0.13,
  JUMP_BUFFER: 0.14,
  /** Minimum upward speed kept when the jump key is released early. */
  MIN_JUMP_SPEED: 3.6,

  // --- sliding ---
  SLIDE_MIN_SPEED: 6.0,
  SLIDE_BOOST: 2.4,
  SLIDE_MAX_SPEED: 15.5,
  SLIDE_FRICTION: 0.85,
  SLIDE_MAX_TIME: 1.7,
  SLIDE_STEER: 3.4,
  SLIDE_JUMP_BONUS: 0.6,
  SLIDE_COOLDOWN: 0.22,

  // --- wall running ---
  WALLRUN_MIN_SPEED: 6.5,
  WALLRUN_GRAVITY: 3.2,
  /** Hard floor on descent speed during a wall run. */
  WALLRUN_MAX_FALL: -5.5,
  WALLRUN_MAX_TIME: 1.9,
  WALLRUN_SPEED: 12.4,
  WALLRUN_ACCEL: 34,
  WALLRUN_STICK: 9.0,
  /** How fast the player closes the remaining gap to the wall on attach. */
  WALLRUN_CLOSE_TIME: 0.1,
  WALLRUN_ATTACH_BOOST: 1.9,
  WALLRUN_REACH: 2.2,
  /** Upward speed below which a wall-run can start (prevents attaching on the way up). */
  WALLRUN_MAX_RISE: 4.0,
  WALLRUN_JUMP_UP: 8.0,
  WALLRUN_JUMP_OUT: 6.4,
  /** Re-attaching to the same wall is blocked for this long after leaving it. */
  WALLRUN_RECHARGE: 0.45,

  // --- vault / mantle ---
  VAULT_REACH: 0.45,
  VAULT_MIN_HEIGHT: 0.35,
  VAULT_MAX_HEIGHT: 1.45,
  VAULT_TIME: 0.26,
  VAULT_EXIT_SPEED: 1.02, // momentum multiplier on exit
  MANTLE_MIN_HEIGHT: 0.4,
  MANTLE_MAX_HEIGHT: 2.15,
  MANTLE_TIME: 0.34,
  MANTLE_MIN_FORWARD: 1.5,

  // --- misc ---
  FIXED_DT: 1 / 120,
  MAX_FRAME_TIME: 0.25,
  FALL_RESPAWN_DROP: 26,
} as const;

/**
 * Source-engine style directional acceleration: only accelerates along `dir`
 * up to `maxSpeed`, so existing momentum perpendicular to the input is kept.
 * This is what makes air control feel like momentum rather than a joystick.
 */
export function accelerate(
  vel: THREE.Vector3,
  dir: THREE.Vector3,
  maxSpeed: number,
  accel: number,
  dt: number
): void {
  const current = vel.x * dir.x + vel.z * dir.z;
  const add = maxSpeed - current;
  if (add <= 0) return;
  const amount = Math.min(accel * dt, add);
  vel.x += dir.x * amount;
  vel.z += dir.z * amount;
}

/** Exponential-ish friction that never overshoots into reverse. */
export function applyFriction(vel: THREE.Vector3, friction: number, dt: number): void {
  const speed = Math.hypot(vel.x, vel.z);
  if (speed < 0.0001) {
    vel.x = 0;
    vel.z = 0;
    return;
  }
  const drop = speed * friction * dt;
  const scale = Math.max(0, speed - drop) / speed;
  vel.x *= scale;
  vel.z *= scale;
}

/** Hard clamp of the horizontal speed. */
export function clampHorizontal(vel: THREE.Vector3, max: number): void {
  const speed = Math.hypot(vel.x, vel.z);
  if (speed > max) {
    const s = max / speed;
    vel.x *= s;
    vel.z *= s;
  }
}

export function horizontalSpeed(vel: THREE.Vector3): number {
  return Math.hypot(vel.x, vel.z);
}
