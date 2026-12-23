/**
 * Every movement constant lives here: one source of truth for the controller, the course layout
 * and the automated course check.
 *
 * Units: metres, seconds, radians (unless a name says DEG).
 *
 * Two groups:
 *  - ENVELOPE values decide what the player can physically reach. The course is measured against
 *    them, so changing one means re-running the course check (`npm run verify`).
 *  - FEEL values only change how getting there feels (acceleration curves, timers, friction).
 */
export const TUNING = {
  // ------------------------------------------------------------------ simulation
  /** Fixed physics step. Rendering interpolates between ticks. */
  FIXED_DT: 1 / 120,

  // ------------------------------------------------------------------ ENVELOPE: body
  HULL_HALF_WIDTH: 0.3,
  HULL_HEIGHT: 1.8,
  /** Hull height while sliding or crouched. Fits under a 1.0 m clearance. */
  HULL_HEIGHT_LOW: 0.9,
  EYE_HEIGHT: 1.62,
  EYE_HEIGHT_LOW: 0.62,
  /** Ledges up to this height are walked up without jumping. */
  STEP_HEIGHT: 0.4,
  /** While falling, an edge missed by less than this is stepped onto instead of bumped into. */
  AIR_STEP_HEIGHT: 0.3,

  // ------------------------------------------------------------------ ENVELOPE: speeds
  RUN_SPEED: 5.6,
  SPRINT_SPEED: 8.2,
  /** Extra top speed earned by keeping momentum: sprint cap = SPRINT_SPEED + flow * FLOW_BONUS_SPEED. */
  FLOW_BONUS_SPEED: 1.8,
  CROUCH_SPEED: 2.6,
  /** Speed multiplier when moving backward / purely sideways. */
  BACKWARD_FACTOR: 0.72,
  STRAFE_FACTOR: 0.88,

  // ------------------------------------------------------------------ ENVELOPE: jump and gravity
  /** Gravity while rising with jump held. */
  GRAVITY_RISE: 24,
  /** Gravity while falling: heavier, so jumps feel athletic rather than floaty. */
  GRAVITY_FALL: 32,
  JUMP_SPEED: 7.8,
  /** Releasing jump early caps upward speed to this (variable jump height). */
  JUMP_CUT_SPEED: 3.0,
  TERMINAL_SPEED: 55,
  /** Grace period after running off an edge during which a jump still works. */
  COYOTE_TIME: 0.11,
  /** A jump pressed this long before landing fires on touchdown. */
  JUMP_BUFFER: 0.13,

  // ------------------------------------------------------------------ ENVELOPE: slide
  SLIDE_MIN_ENTRY_SPEED: 4.5,
  SLIDE_BOOST: 1.3,
  /** The entry boost never pushes speed above this. */
  SLIDE_BOOST_MAX_SPEED: 10.6,
  SLIDE_FRICTION: 5.0,
  /** Below this speed the slide ends (stand up, or stay crouched if there is no headroom). */
  SLIDE_END_SPEED: 3.4,
  SLIDE_MAX_TIME: 1.7,

  // ------------------------------------------------------------------ ENVELOPE: wall run
  WALLRUN_MIN_SPEED: 5.0,
  WALLRUN_MAX_TIME: 1.6,
  /** Speed along the wall eases toward this (plus the flow bonus). */
  WALLRUN_SPEED: 8.8,
  /**
   * The reach of the wall-run catch: the wall must be within this distance of the hull side. A
   * person takes off half a metre and more off the wall with the eyes on where the run lands, so
   * the reach is long where missing the wall means falling: beyond WALLRUN_CLOSE_DIST a wall is
   * caught only over a drop (WALLRUN_FAR_DROP) and only if it goes on (WALLRUN_FAR_WALL_AHEAD).
   */
  WALLRUN_DETECT_DIST: 0.9,
  /** Within this distance of the hull side a wall is caught wherever it stands, over a floor too. */
  WALLRUN_CLOSE_DIST: 0.42,
  /**
   * "Over a drop": no floor within this depth under the feet. A little more than the height of a
   * jump, so a jump along a wall on a level roof never catches that wall from further off than
   * WALLRUN_CLOSE_DIST.
   */
  WALLRUN_FAR_DROP: 1.5,
  /**
   * A wall caught from beyond WALLRUN_CLOSE_DIST must go on at least this far ahead of the body:
   * the body travels up to 1.6 m while it is drawn onto the wall, and a catch costs the jump its
   * height (WALLRUN_ENTRY_VY_MAX), so a wall that ends before a run on it is worth that is left
   * alone.
   */
  WALLRUN_FAR_WALL_AHEAD: 3.0,
  /** Largest angle between travel direction and the wall plane that still attaches. */
  WALLRUN_MAX_ENTRY_ANGLE_DEG: 52,
  /** Cannot attach while falling faster than this. */
  WALLRUN_MAX_FALL_SPEED: 11,
  /** Vertical speed eases from START to END over the run: a shallow rise, then a sink. */
  WALLRUN_VY_START: 0.9,
  WALLRUN_VY_END: -2.3,
  WALLRUN_ENTRY_VY_MAX: 3.4,
  WALLJUMP_UP: 7.4,
  WALLJUMP_PUSH: 4.6,
  /** Wall runs allowed before the player must touch the ground again. */
  WALLRUN_CHAIN_MAX: 3,
  /** Each successive wall run in a chain lasts this fraction of the previous one. */
  WALLRUN_CHAIN_TIME_FACTOR: 0.75,

  // ------------------------------------------------------------------ ENVELOPE: vault
  VAULT_MIN_HEIGHT: 0.4,
  VAULT_MAX_HEIGHT: 1.3,
  /** Obstacles deeper than this (along the vault direction) are climbed onto, not vaulted over. */
  VAULT_MAX_DEPTH: 2.4,
  VAULT_REACH_BASE: 0.7,
  VAULT_REACH_PER_SPEED: 0.11,
  VAULT_EXIT_MIN_SPEED: 6.0,

  // ------------------------------------------------------------------ ENVELOPE: mantle
  /** Ledge top must be between MIN and MAX above the feet to be grabbed. */
  MANTLE_MIN_HEIGHT: 0.3,
  MANTLE_MAX_HEIGHT: 2.05,
  /** Ledge face must be within this distance in front of the hull. */
  MANTLE_REACH: 0.45,

  // ------------------------------------------------------------------ FEEL: ground
  /** Acceleration from rest; tapers to GROUND_ACCEL * GROUND_ACCEL_TOP_FACTOR at top speed. */
  GROUND_ACCEL: 44,
  GROUND_ACCEL_TOP_FACTOR: 0.24,
  /** How fast sideways drift (velocity not along the wish direction) is removed. */
  GROUND_GRIP: 46,
  /** Deceleration when the wish direction opposes current motion. */
  GROUND_BRAKE: 58,
  /** Deceleration with no input. */
  GROUND_FRICTION: 30,
  /** Speed above the current cap (from slides, wall runs, flow) bleeds off this slowly. */
  OVERSPEED_DECAY: 3.2,

  // ------------------------------------------------------------------ FEEL: air
  AIR_ACCEL: 7.5,
  /** Air control can build up to this speed from a standing jump but never adds speed beyond it. */
  AIR_BASE_SPEED: 4.2,

  // ------------------------------------------------------------------ FEEL: flow (momentum meter 0..1)
  FLOW_BUILD_RATE: 0.3,
  FLOW_DECAY_RATE: 1.6,
  /** Flow builds above this speed and decays below it. */
  FLOW_KEEP_SPEED: 7.2,
  FLOW_GAIN_VAULT: 0.15,
  FLOW_GAIN_WALLRUN: 0.2,
  FLOW_GAIN_SLIDE: 0.1,
  FLOW_GAIN_MANTLE: 0.05,

  // ------------------------------------------------------------------ FEEL: slide
  SLIDE_MIN_TIME: 0.3,
  SLIDE_BOOST_COOLDOWN: 1.4,
  /** How fast the slide direction can be steered toward the look direction (rad/s). */
  SLIDE_STEER_RATE: 1.4,

  // ------------------------------------------------------------------ FEEL: wall run
  WALLRUN_ACCEL: 6,
  WALLRUN_MIN_KEEP_SPEED: 7.2,
  WALLRUN_VY_RATE: 14,
  /** Must have been airborne this long before attaching. */
  WALLRUN_MIN_AIR_TIME: 0.06,
  /** Jump still works this long after the wall ends or the run times out. */
  WALL_COYOTE_TIME: 0.14,
  /**
   * A body leaving the wall at up to this angle still attaches. The view is rarely square to the
   * wall at take-off (the player looks at where the run lands), and the run-up follows the view.
   * Kept well under the angle of a wall jump (atan(WALLJUMP_PUSH / speed along the wall), never
   * less than 20 degrees), so a kick is never taken for a run-up along a wall.
   */
  WALLRUN_MAX_AWAY_ANGLE_DEG: 15,
  /**
   * For this long after a jump off the floor, a press of the jump key does not kick off a wall:
   * the second press of a double tap at the take-off is not a wish to leave the wall just reached.
   * The same time counts from the catch when a wall catches a body that has just run off the lip
   * without a jump: the late press of that take-off is not a kick either.
   */
  WALLJUMP_DOUBLE_TAP_GUARD: 0.35,

  // ------------------------------------------------------------------ FEEL: vault / mantle
  VAULT_MIN_TIME: 0.26,
  VAULT_MAX_TIME: 0.5,
  /** E pressed this long before reaching an obstacle still triggers the vault. */
  VAULT_BUFFER: 0.25,
  MANTLE_RISE_SPEED: 4.4,
  MANTLE_MIN_TIME: 0.2,
  MANTLE_MAX_TIME: 0.62,
  MANTLE_COOLDOWN: 0.2,

  // ------------------------------------------------------------------ FEEL: landing
  /** Impact speeds (m/s, downward) separating soft / medium / hard landings. */
  LAND_MEDIUM_SPEED: 12.5,
  LAND_HARD_SPEED: 19,
  LAND_MEDIUM_KEEP: 0.86,
  LAND_HARD_KEEP: 0.5,

  // ------------------------------------------------------------------ FEEL: look
  PITCH_LIMIT: 1.54,
  /** Metres travelled per footstep at sprint speed (stride lengthens with speed). */
  STRIDE_LENGTH_RUN: 1.55,
  STRIDE_LENGTH_SPRINT: 2.25,
  /** Stride length multiplier while crouched. */
  STRIDE_CROUCH_FACTOR: 0.6,

  // ------------------------------------------------------------------ FEEL: simulation core details
  /** Decay rate (1/s) of the visual offset left behind by a step up, a snap down or an air step. */
  STEP_OFFSET_DECAY: 14,
  /** The air step (popping onto an edge missed by a little) is not used while rising faster than this. */
  AIR_STEP_MAX_RISE_SPEED: 2,
  /**
   * A hull that clips an obstacle by no more than this slips past it sideways instead of stopping
   * dead (cladding a few centimetres proud of a wall, a door jamb, the corner of a chimney), and a
   * wall run carries on across a step of up to this much in the face of its wall.
   */
  CORNER_SLIP: 0.08,
  /** A wall has to take away at least this much horizontal speed in one tick to count as a bonk. */
  BONK_MIN_SPEED: 4,
  /** Flow lost on a hard landing, rolled out with a slide or not (the roll saves the speed). */
  FLOW_LOSS_HARD_LANDING: 0.5,
  /** Below this speed E acts along the look direction instead of the travel direction. */
  INTERACT_LOOK_SPEED: 1.5,

  /** Vertical speed is clamped to ENTRY_VY_MIN .. WALLRUN_ENTRY_VY_MAX when a wall run starts. */
  WALLRUN_ENTRY_VY_MIN: -1.5,
  /** How fast the hull closes the last few centimetres to the wall after attaching. */
  WALLRUN_STICK_SPEED: 6,
  /** The wall run ends when forward has been released for longer than this. */
  WALLRUN_RELEASE_TIME: 0.12,
  /** The wall run ends when strafe has been held away from the wall for longer than this. */
  WALLRUN_STRAFE_OFF_TIME: 0.18,
  /** Sideways speed given by the wall when a run times out. */
  WALLRUN_TIMEOUT_PUSH: 1.2,
  /** The wall run ends below this speed along the wall. */
  WALLRUN_END_SPEED: 3,
  /** No wall run starts while descending with a floor closer than this below the feet. */
  WALLRUN_LAND_CLEARANCE: 0.5,
  /** No wall run starts unless the wall goes on at least this far ahead of the body. */
  WALLRUN_MIN_WALL_AHEAD: 0.3,

  /** Height of the feet above the obstacle top while crossing it. */
  VAULT_CLEARANCE: 0.05,
  /** Behind an obstacle the ground must be at least this much lower than its top to vault over it. */
  VAULT_MIN_DROP_BEHIND: 0.25,
  /** Distance behind the obstacle over which the vault comes down, when there is room. */
  VAULT_LANDING_RUN: 0.8,
  /** Downward speed at the end of a vault. */
  VAULT_EXIT_FALL_SPEED: 1.0,
  /** Time of the second half of a mantle: moving from the face onto the ledge. */
  MANTLE_OVER_TIME: 0.15,
  /** A mantle ends with the hull centre HULL_HALF_WIDTH + this far past the edge. */
  MANTLE_LEDGE_INSET: 0.1,
  /** Wish and look direction must both be within this angle of the ledge face normal. */
  MANTLE_AIM_ANGLE_DEG: 60,
} as const;

export type Tuning = typeof TUNING;

// ---------------------------------------------------------------------- derived envelope helpers

/** Height of a full (held) jump. */
export function jumpApex(t: Tuning = TUNING): number {
  return (t.JUMP_SPEED * t.JUMP_SPEED) / (2 * t.GRAVITY_RISE);
}

/**
 * Air time of a full jump that lands `drop` metres below the take-off height
 * (negative drop = landing higher than take-off; returns 0 if out of reach).
 */
export function jumpAirTime(drop = 0, t: Tuning = TUNING): number {
  const apex = jumpApex(t);
  const fall = apex + drop;
  if (fall < 0) return 0;
  return t.JUMP_SPEED / t.GRAVITY_RISE + Math.sqrt((2 * fall) / t.GRAVITY_FALL);
}

/**
 * Largest gap (edge to edge) a full jump clears at a given horizontal speed, with perfect timing
 * and no coyote time or ledge recovery. The hull keeps the player supported until its trailing
 * edge leaves the roof and catches the far roof with its leading edge, hence the extra hull width.
 */
export function jumpReach(speed: number, drop = 0, t: Tuning = TUNING): number {
  const air = jumpAirTime(drop, t);
  return air <= 0 ? 0 : speed * air + 2 * t.HULL_HALF_WIDTH;
}
