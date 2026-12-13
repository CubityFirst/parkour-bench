/**
 * ROOFTOP FLOW - central tuning constants.
 *
 * Units: metres, seconds, radians. World axes: +X east, +Y up, -Z north.
 * yaw = 0 looks toward -Z; a positive yaw turns left (counter-clockwise seen from above).
 *
 * Everything that influences "feel" or level feasibility lives here so that the
 * movement code, the level designer and the camera all agree on the same numbers.
 */

/** Fixed-timestep simulation (rendering is interpolated). */
export const SIM = {
  FIXED_DT: 1 / 120,
  /** Longest frame time we will try to catch up on (avoids the spiral of death). */
  MAX_FRAME_DT: 0.1,
  MAX_STEPS_PER_FRAME: 14,
} as const;

/** Player collider (an axis aligned box; position is the centre of the feet). */
export const PLAYER = {
  HALF_WIDTH: 0.32,
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.9,
  EYE_STAND: 1.62,
  EYE_SLIDE: 0.6,
  /** Ledges up to this height are stepped over without a jump. */
  STEP_HEIGHT: 0.3,
} as const;

/** Core locomotion. */
export const MOVE = {
  WALK_SPEED: 6.0,
  SPRINT_SPEED: 10.5,
  /** Extra top speed earned by sustained sprinting (momentum meter 0..1). */
  MOMENTUM_BONUS: 2.0,
  /** Seconds of uninterrupted sprinting to fill the momentum meter. */
  MOMENTUM_FILL_TIME: 2.2,
  /** Hard cap on horizontal speed, whatever happens. */
  MAX_HORIZONTAL_SPEED: 15.5,
  CROUCH_SPEED: 3.0,

  /** ~0.3 s from standstill to sprint speed: snappy but visibly ramps up. */
  GROUND_ACCEL: 36,
  /** Deceleration when there is no input. */
  GROUND_DECEL: 26,
  /** Deceleration applied when faster than the current top speed (keeps momentum around). */
  OVERSPEED_DECEL: 7,
  /** Air steering acceleration (m/s^2). Can rotate/brake velocity, never add speed beyond max(current, AIR_SPEED_CAP). */
  AIR_ACCEL: 12,
  AIR_SPEED_CAP: 6.0,

  GRAVITY_UP: 27,
  GRAVITY_DOWN: 36,
  TERMINAL_FALL: 55,

  JUMP_SPEED: 9.0,
  /** Releasing jump while rising clamps the upward speed to this (variable jump height): a tap hops ~0.5 m, holding gives 1.5 m. */
  JUMP_CUT_SPEED: 5.0,
  /** Grace time after leaving a ledge during which a jump is still allowed. */
  COYOTE_TIME: 0.12,
  /** A jump pressed this long before landing is remembered. */
  JUMP_BUFFER: 0.15,

  /** Landings faster than this start to cost horizontal speed. */
  HARD_LANDING_SPEED: 14,
  /** Max fraction of speed lost to a very hard landing. */
  HARD_LANDING_MAX_LOSS: 0.45,
  /** Window after touchdown with boosted ground friction (unless sprinting forward / sliding). */
  LANDING_FRICTION_TIME: 0.16,
} as const;

export const SLIDE = {
  /** Minimum horizontal speed to start a slide (below it the key just crouches). */
  MIN_SPEED: 5.0,
  /** Friction (m/s^2) - a sprint-speed slide lasts roughly 1.5 s. */
  FRICTION: 5.2,
  /** Direction change rate while sliding (rad/s). */
  STEER_RATE: 1.1,
  /** Below this speed the slide becomes a crouch walk. */
  END_SPEED: 2.8,
  COOLDOWN: 0.3,
} as const;

export const WALL_RUN = {
  MIN_SPEED: 6.0,
  /** Hard limit per wall run (seconds). */
  MAX_TIME: 2.2,
  /** Total wall running allowed per airborne sequence (reset on touchdown). */
  MAX_TOTAL_TIME: 3.0,
  /** Wall attachments allowed per airborne sequence (reset on touchdown). */
  MAX_ATTACHES: 3,
  GRAVITY_SCALE: 0.14,
  MAX_FALL_SPEED: 3.2,
  /** Upward kick when attaching (only if rising slower than this). */
  ATTACH_LIFT: 1.6,
  /**
   * Side detection distance, measured from the collider side to the wall. Generous on purpose: a jump that is aimed
   * roughly along a red wall from a metre or two away still catches it (the entry angle check keeps head-on hits out).
   */
  DETECT_DIST: 1.5,
  /** Must be at least this far above the ground to start. */
  MIN_HEIGHT_ABOVE_GROUND: 0.5,
  /** Velocity must be within this angle (deg) of the wall tangent. */
  MAX_ENTRY_ANGLE_DEG: 62,
  /** Speed along the wall is kept at >= this while running. */
  HOLD_SPEED: 8.0,
  JUMP_UP: 8.6,
  JUMP_OUT: 5.6,
  /** No re-attach to any wall for this long after leaving one. */
  COOLDOWN: 0.3,
  /** Camera roll toward the wall (rad). */
  CAMERA_ROLL: 0.2,
} as const;

export const VAULT = {
  MIN_HEIGHT: 0.5,
  MAX_HEIGHT: 1.4,
  /** Obstacles deeper than this are walls, not vaultable. */
  MAX_DEPTH: 1.8,
  /** How far ahead of the collider the obstacle may be when E is pressed. */
  REACH: 1.2,
  /** Looking further ahead when moving fast. */
  REACH_PER_SPEED: 0.07,
  /** An E press made this many seconds before the obstacle is in reach still vaults (like the jump buffer). */
  BUFFER: 0.25,
  MIN_DURATION: 0.32,
  MAX_DURATION: 0.52,
  /** Foot clearance above the obstacle top while passing over. */
  CLEARANCE: 0.12,
  /** Speed after the vault, relative to entry speed (>= EXIT_MIN). */
  EXIT_KEEP: 0.95,
  EXIT_MIN: 6.5,
} as const;

export const MANTLE = {
  /** Ledge top relative to the feet: reachable window ("just below the edge", not a second jump). */
  MIN_HEIGHT: 0.4,
  MAX_HEIGHT: 2.0,
  /** How close to the ledge face the collider must be (gap between collider and wall). */
  REACH: 0.5,
  /** Only grab while rising slower than this. */
  MAX_RISE_SPEED: 6.0,
  /** Only grab while falling slower than this. */
  MAX_FALL_SPEED: 14.0,
  MIN_DURATION: 0.42,
  MAX_DURATION: 0.62,
  EXIT_KEEP: 0.5,
  EXIT_MIN: 4.0,
} as const;

/** Camera presentation. */
export const CAMERA = {
  BASE_FOV: 75,
  /** Extra FOV at top speed (degrees). */
  FOV_SPEED_BONUS: 14,
  NEAR: 0.06,
  FAR: 6000,
  /** Radians per pixel at sensitivity 1.0. */
  MOUSE_RAD_PER_PIXEL: 0.0021,
  MAX_PITCH: (89 * Math.PI) / 180,
} as const;

/** Level / run rules. */
export const RUN = {
  /** Respawn when this far below the last supported height. */
  FALL_RESPAWN_DEPTH: 26,
  /** Seconds of fade before a respawn completes. */
  RESPAWN_FADE: 0.45,
} as const;

/** Brand palette (sRGB hex). Red is reserved for Runner Vision traversal cues + UI accent. */
export const PALETTE = {
  RED: 0xe3262b,
  RED_DEEP: 0xb81a20,
  WHITE: 0xf6f8fb,
  CONCRETE: 0xe4e8ee,
  GRAY: 0x9aa3ad,
  DARK: 0x23272d,
  GLASS: 0x6fa8d6,
  SKY_TOP: 0x2f7fe0,
  SKY_HORIZON: 0xcfe6fa,
  HAZE: 0xcfe3f6,
} as const;

/** Direction pointing toward the sun (unit-ish; normalise before use). High sun = short, soft shadows. */
export const SUN_DIRECTION: readonly [number, number, number] = [-0.32, 0.86, -0.4];

/**
 * Time (s) a standing jump needs to come back to the take-off height + `dy`
 * (dy > 0: landing platform is higher). Returns 0 when the apex does not reach `dy`.
 * Uses the same asymmetric gravity as the player physics (variable jump held to the apex).
 */
export function jumpAirtime(dy = 0): number {
  const tUp = MOVE.JUMP_SPEED / MOVE.GRAVITY_UP;
  const apex = (MOVE.JUMP_SPEED * MOVE.JUMP_SPEED) / (2 * MOVE.GRAVITY_UP);
  if (dy > apex) return 0;
  const tDown = Math.sqrt((2 * (apex - dy)) / MOVE.GRAVITY_DOWN);
  return tUp + tDown;
}

/**
 * Maximum gap (m) a straight jump can clear at horizontal speed `speed` towards a
 * platform `dy` metres higher (negative = lower). Measured between the take-off edge
 * and the landing edge, ignoring collider width and coyote time (design with >= 20% margin).
 */
export function jumpDistance(speed: number, dy = 0): number {
  return speed * jumpAirtime(dy);
}
