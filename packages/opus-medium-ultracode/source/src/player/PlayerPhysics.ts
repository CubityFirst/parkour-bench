/**
 * Movement tuning and the low-level velocity integration helpers used by PlayerController.
 *
 * All values are in metres / seconds. They were chosen together with the level layout:
 *   - flat sprint jump distance ≈ 6.7 m (sprint 11 m/s, ~0.61 s airtime)
 *   - walking jump distance ≈ 3.6 m (so rooftop gaps of 4–5.5 m require sprinting)
 *   - jump apex ≈ 1.29 m (1.0 m vault boxes can be hopped, 2 m ledges need a mantle)
 *   - wall run ≈ 1.6 s at 10–13 m/s (crosses 14–16 m gaps a normal jump never could)
 */
export const PHYS = {
  FIXED_DT: 1 / 120,

  RADIUS: 0.34,
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.95,
  EYE_STAND: 1.64,
  EYE_SLIDE: 0.78,
  STEP_HEIGHT: 0.42,

  WALK_SPEED: 6.0,
  SPRINT_SPEED: 11.0,
  BACK_SPEED_SCALE: 0.75,
  /** Ground acceleration below walking speed (snappy start). */
  ACCEL_LOW: 60,
  /** Ground acceleration from walk to sprint speed (builds momentum). */
  ACCEL_HIGH: 24,
  /** Deceleration with no input. */
  FRICTION: 42,
  /** How fast speed above the current maximum (from wall jumps / slides) bleeds off on the ground. */
  OVERSPEED_DECAY: 5,
  /** Hard cap on horizontal speed. */
  MAX_SPEED: 16,

  AIR_ACCEL: 14,
  GRAVITY_UP: 26,
  GRAVITY_DOWN: 31,
  TERMINAL_VELOCITY: 48,
  JUMP_VELOCITY: 8.2,
  /** Velocity multiplier applied once when jump is released early on the way up. */
  JUMP_CUT: 0.5,
  JUMP_CUT_WINDOW: 0.32,
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.15,
  /** Landing faster than this (downwards) costs some horizontal speed unless you roll/slide. */
  HARD_LANDING_SPEED: 15,

  SLIDE_MIN_SPEED: 4.5,
  SLIDE_BOOST: 1.6,
  SLIDE_MAX_ENTRY_SPEED: 13.5,
  SLIDE_FRICTION: 4.0,
  SLIDE_END_SPEED: 2.6,
  SLIDE_MIN_TIME: 0.3,
  CROUCH_SPEED: 3.0,

  WALLRUN_MIN_SPEED: 6.5,
  WALLRUN_MAX_TIME: 1.6,
  WALLRUN_MIN_ALONG_SPEED: 10,
  WALLRUN_MAX_ALONG_SPEED: 13,
  WALLRUN_GRAVITY_SCALE: 0.22,
  WALLRUN_GRAVITY_LATE_SCALE: 0.45,
  /** Upward velocity range applied when a wall run starts (a small kick up the wall). */
  WALLRUN_START_VY_MIN: 4.0,
  WALLRUN_START_VY_MAX: 5.0,
  WALLRUN_MAX_FALL: 4.5,
  WALLRUN_PROBE: 0.5,
  WALLJUMP_OUT: 5.0,
  WALLJUMP_UP: 7.8,
  WALL_COYOTE: 0.15,

  VAULT_MIN_HEIGHT: 0.3,
  VAULT_MAX_HEIGHT: 1.45,
  VAULT_MAX_DEPTH: 2.2,
  VAULT_REACH: 1.35,
  VAULT_MIN_EXIT_SPEED: 7,

  MANTLE_MIN_HEIGHT: 0.45,
  MANTLE_MAX_HEIGHT: 2.3,
  MANTLE_REACH: 0.6,
  MANTLE_DURATION: 0.42,

  ZIP_ATTACH_DIST: 1.5,
  ZIP_HANG: 2.05,
  ZIP_MAX_SPEED: 21,
  ZIP_ACCEL: 9,
} as const;

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

/** Moves (vx,vz) toward (tx,tz) by at most `maxDelta`. */
export function approach2(vx: number, vz: number, tx: number, tz: number, maxDelta: number): [number, number] {
  const dx = tx - vx;
  const dz = tz - vz;
  const d = Math.hypot(dx, dz);
  if (d <= maxDelta || d < 1e-6) return [tx, tz];
  const s = maxDelta / d;
  return [vx + dx * s, vz + dz * s];
}

/**
 * Ground movement. `wishX/Z` is a unit (or zero) direction, `maxSpeed` the current cap.
 * Speed above the cap (carried momentum) decays slowly instead of being clamped,
 * which is what makes chained moves feel rewarding.
 */
export function groundAccelerate(vx: number, vz: number, wishX: number, wishZ: number, maxSpeed: number, dt: number): [number, number] {
  const speed = Math.hypot(vx, vz);
  const hasWish = wishX !== 0 || wishZ !== 0;
  if (!hasWish) return approach2(vx, vz, 0, 0, PHYS.FRICTION * dt);

  if (speed > maxSpeed + 0.01) {
    // Overspeed: steer toward the wish direction keeping (slowly decaying) magnitude.
    const keep = Math.max(maxSpeed, speed - PHYS.OVERSPEED_DECAY * dt);
    let [nx, nz] = approach2(vx, vz, wishX * speed, wishZ * speed, PHYS.ACCEL_LOW * dt);
    const m = Math.hypot(nx, nz) || 1;
    nx = (nx / m) * keep;
    nz = (nz / m) * keep;
    return [nx, nz];
  }
  const accel = speed < PHYS.WALK_SPEED ? PHYS.ACCEL_LOW : PHYS.ACCEL_HIGH;
  // Changing direction sharply uses the faster low-speed accel so turning stays responsive.
  const along = speed > 0.01 ? (vx * wishX + vz * wishZ) / speed : 1;
  const rate = along < 0.7 ? PHYS.ACCEL_LOW : accel;
  return approach2(vx, vz, wishX * maxSpeed, wishZ * maxSpeed, rate * dt);
}

/** Limited air control: steer without gaining speed beyond max(current, walk). */
export function airAccelerate(vx: number, vz: number, wishX: number, wishZ: number, dt: number): [number, number] {
  if (wishX === 0 && wishZ === 0) return [vx, vz];
  const speed = Math.hypot(vx, vz);
  const cap = Math.max(speed, PHYS.WALK_SPEED * 0.85);
  let nx = vx + wishX * PHYS.AIR_ACCEL * dt;
  let nz = vz + wishZ * PHYS.AIR_ACCEL * dt;
  const m = Math.hypot(nx, nz);
  if (m > cap) {
    nx = (nx / m) * cap;
    nz = (nz / m) * cap;
  }
  return [nx, nz];
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}
