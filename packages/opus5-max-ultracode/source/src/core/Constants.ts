/**
 * ROOFTOP FLOW - central movement & world tuning.
 *
 * All units are metres and seconds. Every number that affects movement feel or
 * level feasibility lives here so the level designer and the physics code agree
 * on exactly one source of truth.
 *
 * Derived values you can rely on when designing jumps (see TUNING_NOTES below):
 *   apex height      = JUMP_SPEED^2 / (2*GRAVITY)   = 1.63 m
 *   flat air time    = 2*JUMP_SPEED / GRAVITY       = 0.708 s
 *   flat sprint jump = SPRINT_SPEED * flat air time = 7.43 m  (centre to centre)
 */

/* ------------------------------------------------------------------ */
/* Simulation                                                          */
/* ------------------------------------------------------------------ */

/** Fixed physics timestep. The renderer is decoupled from this. */
export const FIXED_DT = 1 / 120;
/** Never simulate more than this many fixed steps for one rendered frame. */
export const MAX_STEPS_PER_FRAME = 8;
/** Clamp for a single frame's delta (tab-out protection). */
export const MAX_FRAME_DELTA = 0.25;

/* ------------------------------------------------------------------ */
/* Player body                                                         */
/* ------------------------------------------------------------------ */

export const PLAYER_RADIUS = 0.34;
export const PLAYER_HEIGHT_STAND = 1.8;
export const PLAYER_HEIGHT_SLIDE = 0.95;
/** Eye offset from the feet while standing / sliding. */
export const EYE_HEIGHT_STAND = 1.62;
export const EYE_HEIGHT_SLIDE = 0.76;
/** Metres per second the collider/eye height lerps between stances. */
export const STANCE_LERP_SPEED = 9.0;
/** Ledges at or below this height are stepped over automatically. */
export const STEP_HEIGHT = 0.42;

/* ------------------------------------------------------------------ */
/* Ground movement                                                     */
/* ------------------------------------------------------------------ */

export const WALK_SPEED = 6.0;
export const SPRINT_SPEED = 10.5;
/** Backwards / pure-strafe movement is capped lower than forward sprinting. */
export const BACKWARD_SPEED_FACTOR = 0.62;
export const GROUND_ACCEL = 60.0;
export const GROUND_FRICTION = 42.0;
/** Friction applied in the first moments after a hard landing. */
export const LANDING_FRICTION = 26.0;
export const LANDING_FRICTION_TIME = 0.12;

/* ------------------------------------------------------------------ */
/* Air movement                                                        */
/* ------------------------------------------------------------------ */

export const GRAVITY = 26.0;
/** Terminal velocity (downwards). */
export const MAX_FALL_SPEED = 55.0;
/** Quake-style air acceleration: strong steering, almost no free speed. */
export const AIR_ACCEL = 24.0;
/** Projected wish-speed cap for air accel - keeps air strafing from breaking level design. */
export const AIR_MAX_WISH_SPEED = 2.2;
/** Very light horizontal drag in the air so long jumps stay predictable. */
export const AIR_DRAG = 0.12;

/* ------------------------------------------------------------------ */
/* Jumping                                                             */
/* ------------------------------------------------------------------ */

export const JUMP_SPEED = 9.2;
/** Vertical velocity multiplier when jump is released early (variable height). */
export const JUMP_CUT_FACTOR = 0.45;
/** Grace period after walking off a ledge during which jump still works. */
export const COYOTE_TIME = 0.12;
/** Pressing jump this long before landing still triggers a jump on touchdown. */
export const JUMP_BUFFER_TIME = 0.15;
/** Minimum time between two jumps (prevents double-fire on one press). */
export const JUMP_COOLDOWN = 0.08;

/* ------------------------------------------------------------------ */
/* Sliding                                                             */
/* ------------------------------------------------------------------ */

/** Minimum horizontal speed required to start a slide. */
export const SLIDE_MIN_SPEED = 5.0;
/** Entry speed = clamp(currentSpeed * SLIDE_BOOST, SLIDE_ENTRY_MIN, SLIDE_MAX_SPEED). */
export const SLIDE_BOOST = 1.18;
export const SLIDE_ENTRY_MIN = 10.0;
export const SLIDE_MAX_SPEED = 14.0;
/** Deceleration while sliding on a flat roof. */
export const SLIDE_FRICTION = 7.0;
/** Below this speed the slide ends (if there is headroom). */
export const SLIDE_END_SPEED = 4.2;
/** Hard cap on a single slide. */
export const SLIDE_MAX_TIME = 1.35;
/** Steering authority while sliding (fraction of normal ground accel). */
export const SLIDE_STEER = 0.22;
/** Cooldown before the player may slide again. */
export const SLIDE_COOLDOWN = 0.25;

/* ------------------------------------------------------------------ */
/* Wall running                                                        */
/* ------------------------------------------------------------------ */

/** Horizontal speed needed to latch onto a wall. */
export const WALLRUN_MIN_SPEED = 5.5;
/** How far sideways a wall may be to latch (from the collider surface). */
export const WALLRUN_PROBE_DIST = 0.55;
/** Max |dot(viewForward, wallNormal)| allowed - keeps you from latching head-on. */
export const WALLRUN_MAX_FACING_DOT = 0.72;
/** Gravity multiplier at the start of the wall run; ramps to 1 over the duration. */
export const WALLRUN_GRAVITY_START = 0.14;
export const WALLRUN_GRAVITY_END = 0.85;
/** Upward kick when entering a wall run while rising or level. */
export const WALLRUN_ENTRY_LIFT = 2.4;
/** Vertical velocity is clamped into this band during the run. */
export const WALLRUN_MAX_RISE = 3.2;
export const WALLRUN_MAX_FALL = 6.0;
export const WALLRUN_SPEED = 11.0;
export const WALLRUN_MAX_TIME = 1.5;
/** Camera roll towards the wall, radians. */
export const WALLRUN_CAMERA_ROLL = 0.245; // ~14 deg
/** Wall jump impulse: along the wall, away from it, and up. */
export const WALLJUMP_TANGENT = 0.8;
export const WALLJUMP_NORMAL = 7.0;
export const WALLJUMP_UP = 8.6;
/** After leaving a wall, the same wall cannot be re-latched for this long. */
export const WALLRUN_SAME_WALL_LOCKOUT = 0.9;
/** Grace window after leaving a wall where a jump still counts as a wall jump. */
export const WALLRUN_COYOTE = 0.14;

/* ------------------------------------------------------------------ */
/* Vaulting                                                            */
/* ------------------------------------------------------------------ */

/** Obstacles between these heights (above the feet) can be vaulted. */
export const VAULT_MIN_HEIGHT = 0.45;
export const VAULT_MAX_HEIGHT = 1.4;
/** How far in front of the collider surface a vault target may be. */
export const VAULT_REACH = 1.15;
/** Minimum horizontal speed required to vault. */
export const VAULT_MIN_SPEED = 3.0;
export const VAULT_DURATION = 0.34;
/** Horizontal speed retained through the vault. */
export const VAULT_SPEED_KEEP = 0.96;
/** Extra forward distance past the obstacle's far edge. */
export const VAULT_OVERSHOOT = 0.55;

/* ------------------------------------------------------------------ */
/* Ledge mantle                                                        */
/* ------------------------------------------------------------------ */

/** Ledge tops within this band above the feet can be mantled. */
export const MANTLE_MIN_HEIGHT = 0.35;
export const MANTLE_MAX_HEIGHT = 2.2;
export const MANTLE_REACH = 0.95;
export const MANTLE_DURATION = 0.4;
/** Forward speed granted on top of the ledge. */
export const MANTLE_EXIT_SPEED = 4.5;
/** Only mantle when falling slower than this (m/s upwards is positive). */
export const MANTLE_MAX_RISE_SPEED = 2.5;

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */

export const FOV_BASE = 82;
export const FOV_SPRINT_BONUS = 10;
export const FOV_SLIDE_BONUS = 5;
export const FOV_LERP = 6.0;
export const PITCH_LIMIT = Math.PI / 2 - 0.02;
/** Radians of yaw per pixel of mouse movement at sensitivity 1.0. */
export const MOUSE_SENSITIVITY_BASE = 0.0022;
export const HEADBOB_AMPLITUDE = 0.036;
export const HEADBOB_LATERAL = 0.024;
/** Bob cycles per metre travelled. */
export const HEADBOB_FREQUENCY = 0.62;
export const STRAFE_ROLL = 0.038; // ~2.2 deg
export const LAND_DIP_MAX = 0.3;
export const LAND_DIP_PER_SPEED = 0.018;
export const LAND_DIP_RECOVER = 11.0;

/* ------------------------------------------------------------------ */
/* World / gameplay                                                    */
/* ------------------------------------------------------------------ */

/** Falling below this Y respawns the player at the last checkpoint. */
export const KILL_PLANE_Y = -22;
/** Respawn also triggers after falling this far below the last checkpoint. */
export const FALL_RESPAWN_DEPTH = 24;
/**
 * Blue aerial haze, as LINEAR RADIANCE.
 *
 * Fog is mixed in after tone mapping, and three.js hands the uniform over in
 * whatever space the current render target is in. On the default High quality
 * setting the scene renders linear into the bloom composer, so this value is
 * used as radiance and is itself tone mapped - which is why it looks dark as a
 * swatch but lands as pale blue haze on screen. Keep it just above the dome a
 * few degrees over the horizon, or the skyline ends in a visible band.
 */
export const FOG_COLOR = 0x4b78ae;
/** Thin enough that the mid-distance city stays legible and only the far skyline fades. */
export const FOG_DENSITY = 0.0019;
/**
 * Dome gradient hues. `Sky.ts` scales both by `SKY_GAIN` to turn them into the
 * low scene radiance the renderer actually wants (see that file).
 */
export const SKY_TOP_COLOR = 0x1b6ec6;
export const SKY_HORIZON_COLOR = 0x74b6ff;
/** ~42 degrees up: high enough for bright decks, low enough for long readable shadows. */
export const SUN_DIRECTION: readonly [number, number, number] = [-0.48, 0.62, 0.5];

/** localStorage keys. */
export const STORAGE_BEST_TIME = 'rooftop-flow-best-time';
export const STORAGE_SETTINGS = 'rooftop-flow-settings';

/* ------------------------------------------------------------------ *
 * TUNING_NOTES - jump reach table (computed from the values above).
 *
 *   level jump, sprinting .................. 7.43 m
 *   level jump, running (no sprint) ........ 4.25 m
 *   sprint jump dropping 2 m ............... 9.4 m
 *   sprint jump dropping 4 m ............... 10.9 m
 *   sprint jump rising 1 m ................. 5.9 m
 *
 * Level design budget: a "comfortable" sprint gap is <= 6.5 m, a "committed"
 * gap is <= 7.0 m, and anything above 7.4 m MUST be crossed with a wall run,
 * a drop, or a mantle. tests/physics.test.mjs asserts these numbers.
 * ------------------------------------------------------------------ */
