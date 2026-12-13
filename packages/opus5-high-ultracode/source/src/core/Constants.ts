/**
 * ROOFTOP FLOW - central tuning constants.
 *
 * Units are metres and seconds. All gameplay code reads from here so that the
 * level designer, the physics code and the automated reachability tests all
 * agree on exactly how far the player can jump.
 *
 * Derived reachability (see tests/physics-sim.mjs, which re-derives these):
 *   - Rising with jump held:  8.0 / 20 = 0.400 s, peak height 1.60 m
 *   - Falling back to level:  sqrt(2 * 1.60 / 32) = 0.316 s
 *   - Total flat air time:    ~0.716 s
 *   - Flat sprint jump range: 10.0 m/s * 0.716 s = ~7.1 m
 *   => Design normal gaps at <= 6.0 m. Anything over 8.5 m needs a wall run.
 */

export const PHYSICS_HZ = 120;
export const FIXED_DT = 1 / PHYSICS_HZ;
/** Never simulate more than this much wall-clock time in one frame. */
export const MAX_FRAME_TIME = 0.25;

/* ------------------------------------------------------------------ player */

export const PLAYER_RADIUS = 0.35;
export const PLAYER_HEIGHT_STAND = 1.8;
export const PLAYER_HEIGHT_SLIDE = 0.9;
/** Eye offset above the feet, per stance. */
export const EYE_HEIGHT_STAND = 1.62;
export const EYE_HEIGHT_SLIDE = 0.68;
/** Vertical ledges below this height are stepped over automatically. */
export const STEP_HEIGHT = 0.36;

/* ----------------------------------------------------------------- gravity */

/** Gravity while rising with the jump key still held (floaty, long jumps). */
export const GRAVITY_RISE_HELD = 20.0;
/** Gravity while rising after the jump key was released (variable jump height). */
export const GRAVITY_RISE_RELEASED = 38.0;
/** Gravity while falling (snappy, non-floaty descent). */
export const GRAVITY_FALL = 32.0;
export const MAX_FALL_SPEED = 62.0;

/* ---------------------------------------------------------------- movement */

export const WALK_SPEED = 5.6;
export const SPRINT_SPEED = 10.0;
export const CROUCH_SPEED = 3.0;
/** Ground acceleration towards the wish velocity. */
export const GROUND_ACCEL = 70.0;
/** Ground deceleration when there is no input (friction). */
export const GROUND_FRICTION = 11.0;
/** Extra friction applied for a short moment after a hard landing. */
export const LANDING_FRICTION_BONUS = 9.0;
export const LANDING_FRICTION_TIME = 0.14;
/** Air acceleration - deliberately low so momentum matters. */
export const AIR_ACCEL = 16.0;
/** Air strafe acceleration cap: you may steer but not gain free speed. */
export const AIR_CONTROL = 0.55;

/* -------------------------------------------------------------------- jump */

export const JUMP_SPEED = 8.0;
export const COYOTE_TIME = 0.14;
export const JUMP_BUFFER_TIME = 0.14;
/** Minimum upward speed kept when the jump key is released very early. */
export const JUMP_MIN_SPEED = 3.4;

/* ------------------------------------------------------------------- slide */

/** Speed added when a slide starts (rewards sliding out of a sprint). */
export const SLIDE_BOOST = 3.0;
export const SLIDE_MAX_SPEED = 13.5;
/** Minimum speed required to begin a slide. */
export const SLIDE_ENTRY_SPEED = 4.6;
/** Drag applied while sliding on a flat surface. */
export const SLIDE_FRICTION = 3.6;
/** Below this speed the slide ends on its own. */
export const SLIDE_EXIT_SPEED = 3.6;
export const SLIDE_MAX_TIME = 1.7;
/** Steering authority while sliding (very low - slides commit you). */
export const SLIDE_STEER = 2.6;
/** Cooldown before another slide may be started. */
export const SLIDE_COOLDOWN = 0.25;

/* --------------------------------------------------------------- wall run */

/** Horizontal speed required to latch onto a wall. */
export const WALLRUN_MIN_SPEED = 6.0;
/**
 * How far sideways we probe for a wall, measured from the player's centre.
 * PLAYER_RADIUS of that is inside the player, so the effective reach past the
 * shoulder is about 0.7 m - roughly an outstretched arm. Anything much tighter
 * and a player running down the middle of a wall-run ledge silently fails to
 * latch, which reads as the mechanic being broken.
 */
export const WALLRUN_PROBE_DIST = 1.05;
/** Reduced gravity while wall running. */
export const WALLRUN_GRAVITY = 4.5;
/** Small upward kick given at the very start of a wall run. */
export const WALLRUN_ENTRY_LIFT = 2.6;
/** Target speed along the wall. */
export const WALLRUN_SPEED = 10.2;
export const WALLRUN_MAX_TIME = 1.75;
/** Vertical speed of a wall jump. */
export const WALLRUN_JUMP_UP = 7.4;
/** Speed pushed away from the wall when jumping off. */
export const WALLRUN_JUMP_OUT = 5.6;
/** Forward speed preserved into a wall jump. */
export const WALLRUN_JUMP_FORWARD = 6.5;
/** Time after leaving a wall before the same wall can be latched again. */
export const WALLRUN_SAME_WALL_LOCKOUT = 0.5;
/** Wall must be at least this tall above the player's feet. */
export const WALLRUN_MIN_WALL_HEIGHT = 2.0;
/** The player must not be looking more than this far away from the wall tangent. */
export const WALLRUN_MAX_ANGLE = Math.PI * 0.42;

/* ------------------------------------------------------------------ vault */

export const VAULT_MIN_HEIGHT = 0.40;
export const VAULT_MAX_HEIGHT = 1.30;
/** Obstacles deeper than this cannot be vaulted (they are walls). */
export const VAULT_MAX_DEPTH = 2.2;
export const VAULT_PROBE_DIST = 1.15;
export const VAULT_DURATION = 0.34;
/** Minimum forward speed to vault. */
export const VAULT_MIN_SPEED = 2.2;
/** Exit speed floor - vaulting never kills your momentum. */
export const VAULT_EXIT_SPEED = 7.6;

/* ----------------------------------------------------------------- mantle */

/** Highest ledge (relative to the feet) that can be mantled. */
export const MANTLE_MAX_HEIGHT = 2.25;
export const MANTLE_MIN_HEIGHT = 0.5;
export const MANTLE_PROBE_DIST = 0.95;
export const MANTLE_DURATION = 0.42;
/** Clear space required on top of the ledge for the player to stand. */
export const MANTLE_CLEARANCE = 1.85;
export const MANTLE_EXIT_SPEED = 4.2;

/* ----------------------------------------------------------------- camera */

export const FOV_BASE = 78;
export const FOV_SPRINT_BONUS = 12;
/** Speed at which the FOV bonus is fully applied. */
export const FOV_FULL_SPEED = 12.0;
export const FOV_LERP = 6.0;

export const MOUSE_SENSITIVITY_DEFAULT = 0.0022;
export const PITCH_LIMIT = Math.PI / 2 - 0.02;

export const HEADBOB_WALK_FREQ = 9.0;
export const HEADBOB_AMPLITUDE = 0.045;
export const CAMERA_STRAFE_ROLL = 0.035;
export const CAMERA_WALLRUN_ROLL = 0.26;
export const CAMERA_SLIDE_ROLL = 0.05;

/* ------------------------------------------------------------------ world */

/** Falling below this Y respawns the player at the last checkpoint. */
export const KILL_PLANE_Y = -24;
export const ROOFTOP_BASE_Y = 0;

/* ------------------------------------------------------------------ colour */

export const COLOR_WHITE = 0xf2f4f6;
export const COLOR_WHITE_WARM = 0xe9ecef;
export const COLOR_CONCRETE = 0xc9ced4;
export const COLOR_GRAY = 0x9aa2ab;
export const COLOR_DARK = 0x4c555f;
export const COLOR_RED = 0xe8232a;
export const COLOR_RED_DEEP = 0xb3161d;
export const COLOR_GLASS = 0x7fa6c9;
export const COLOR_SKY = 0x4f93d8;
export const COLOR_HORIZON = 0xcfe4f4;
export const COLOR_FOG = 0xc6dced;

export const FOG_NEAR = 150;
export const FOG_FAR = 1150;
