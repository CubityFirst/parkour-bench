/** Every movement tuning value in one place. Metres, seconds, metres per second. */

/** Fixed simulation step. Movement is identical at any display refresh rate. */
export const FIXED_DT = 1 / 120;

// Body
export const RADIUS = 0.35;
export const STAND_HEIGHT = 1.8;
export const CROUCH_HEIGHT = 0.92;
export const EYE_STAND = 1.64;
export const EYE_CROUCH = 0.74;
/** Ledges this low are stepped onto without breaking stride. */
export const STEP_HEIGHT = 0.45;

// Gravity
export const GRAVITY = 23;
export const MAX_FALL = 42;
/** Extra gravity while rising with jump released: gives variable jump height. */
export const JUMP_CUT_GRAVITY = 2.2;

// Running
export const WALK_SPEED = 5.2;
export const SPRINT_SPEED = 8.5;
/** Top speed reached by keeping a sprint going ("flow"). */
export const FLOW_SPEED = 10.2;
export const FLOW_BUILD_TIME = 3.2;
/** Acceleration up to walking pace: snappy. */
export const GROUND_ACCEL = 40;
/** Acceleration from walking pace to a full sprint: momentum is earned. */
export const SPRINT_ACCEL = 15;
/** How fast running velocity can swing round to a new heading (radians per second). */
export const GROUND_TURN_RATE = 11;
export const GROUND_DECEL = 34;
/** Gentle bleed for speed above the current target, so momentum carries. */
export const OVERSPEED_DECEL = 4.5;
export const CROUCH_SPEED = 3.0;

// Air
export const AIR_ACCEL = 11;
/** Air steering can build up to this speed from a standstill, never beyond current speed otherwise. */
export const AIR_STEER_SPEED = 5.2;

// Jumping
export const JUMP_VELOCITY = 7.8;
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER = 0.14;

// Landing
/** Fall speed above which an unrolled landing kills momentum. */
export const HARD_LANDING_SPEED = 17;
export const ROLL_LANDING_SPEED = 12;

// Sliding
export const SLIDE_MIN_SPEED = 4.6;
export const SLIDE_BOOST = 1.7;
export const SLIDE_BOOST_CAP = 11.6;
export const SLIDE_BOOST_COOLDOWN = 1.1;
export const SLIDE_FRICTION = 3.2;
export const SLIDE_END_SPEED = 3.4;
export const SLIDE_MIN_TIME = 0.4;
export const SLIDE_BUFFER = 0.3;
export const SLIDE_STEER_RATE = 1.3;

// Wall running
export const WALLRUN_MIN_SPEED = 5.0;
export const WALLRUN_SPEED_FLOOR = 8.4;
export const WALLRUN_DURATION = 2.0;
export const WALLRUN_GRAVITY_START = 2.0;
export const WALLRUN_GRAVITY_END = 13;
export const WALLRUN_ENTRY_LIFT = 2.6;
export const WALLRUN_MAX_SINK = 6;
/** How far from the body a runnable wall is still caught. */
export const WALL_PROBE = 0.85;
export const WALLJUMP_UP = 7.4;
export const WALLJUMP_AWAY = 5.6;
/** Short grace period for kicking off just after a wall run ends. */
export const WALL_COYOTE = 0.16;
/**
 * A kick off is only accepted this far into a run, unless the view is turned well away from
 * the wall. A late jump press beside a wall must never fling the runner into the gap.
 */
export const WALL_KICK_ARM = 0.9;
/** Cosine of the angle between view and wall normal that counts as deliberately looking away. */
export const WALL_KICK_AIM = 0.75;
/** Wall runs allowed before touching the ground again. */
export const WALLRUN_CHAIN_LIMIT = 4;

// Vault and mantle
/** An early press of the action key is remembered this long. */
export const ACTION_BUFFER = 0.3;
export const VAULT_MAX_HEIGHT = 1.35;
export const VAULT_REACH = 1.9;
export const VAULT_MAX_DEPTH = 2.6;
export const MANTLE_MAX_HEIGHT = 2.25;
/** Reach when the runner ran off an edge without jumping: a gap has to be jumped. */
export const MANTLE_FALL_HEIGHT = 1.1;
export const MANTLE_REACH = 0.55;

// Zipline
export const ZIP_ACCEL = 11;
export const ZIP_MAX_SPEED = 17;
export const ZIP_MIN_SPEED = 7;
/** Height of the hands above the feet while riding. */
export const ZIP_HANG = 2.05;
export const ZIP_CAPTURE = 2.3;
