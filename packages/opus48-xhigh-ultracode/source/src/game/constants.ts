/* ============================================================================
   Central tuning constants.

   These values define the entire "feel" of the game and are shared between the
   runtime and the headless reachability/physics tests, so the level is always
   validated against the exact numbers the player experiences.

   Units: metres, seconds, metres/second, metres/second^2.
   ========================================================================== */

/** Fixed physics timestep. Movement is integrated at a constant rate that is
 *  independent of the rendering frame rate. */
export const FIXED_DT = 1 / 120;
/** Maximum physics substeps per rendered frame (prevents a spiral of death on
 *  a slow frame / tab regaining focus). */
export const MAX_SUBSTEPS = 8;

/* ----------------------------- Player body ------------------------------ */
export const PLAYER_RADIUS = 0.35;
export const STAND_HEIGHT = 1.85;
export const SLIDE_HEIGHT = 0.95;
export const EYE_STAND = 1.62;
export const EYE_SLIDE = 0.72;
/** How quickly the collision/eye height eases between stand and slide. */
export const HEIGHT_LERP = 14;

/* ----------------------------- Locomotion ------------------------------- */
export const GRAVITY = 24;
export const WALK_SPEED = 6.4;
export const SPRINT_SPEED = 10.5;
export const CROUCH_SPEED = 3.6;
/** Hard ceiling on horizontal speed so the level stays predictable. */
export const MAX_H_SPEED = 17;

export const GROUND_ACCEL = 85;
export const GROUND_FRICTION = 9;
export const AIR_ACCEL = 16;
/** Speeds below this are treated as this value in the friction curve so the
 *  player comes to a crisp stop instead of creeping. */
export const STOP_SPEED = 2.2;

/* ------------------------------- Jumping -------------------------------- */
export const JUMP_VELOCITY = 8.8;
/** Time after leaving a ledge during which a jump still counts (coyote time). */
export const COYOTE_TIME = 0.1;
/** Pressing jump this long before landing still triggers a jump on touchdown. */
export const JUMP_BUFFER = 0.12;
/** Releasing jump early while still rising scales remaining upward velocity
 *  (variable jump height). */
export const JUMP_CUT = 0.45;
export const TERMINAL_FALL = 42;

/* ------------------------------- Sliding -------------------------------- */
/** Minimum horizontal speed required to begin a slide. */
export const SLIDE_MIN_SPEED = 4.5;
/** Horizontal speed the slide is boosted to on entry (if currently slower). */
export const SLIDE_BOOST = 12.5;
/** Low friction while sliding — the player glides. */
export const SLIDE_FRICTION = 3.2;
/** Slide ends automatically once speed drops below this. */
export const SLIDE_END_SPEED = 3.6;
export const SLIDE_MAX_TIME = 1.45;
/** Limited steering authority while sliding. */
export const SLIDE_STEER = 4.0;

/* ------------------------------ Wall run -------------------------------- */
export const WALLRUN_MIN_SPEED = 6.0;
/** Reduced gravity while attached to a wall. */
export const WALLRUN_GRAVITY = 5.5;
export const WALLRUN_MAX_TIME = 1.35;
/** How far to the side a runnable wall may be (from the player's centre). */
export const WALLRUN_DETECT = PLAYER_RADIUS + 0.45;
export const WALLRUN_MIN_WALL_HEIGHT = 2.0;
/** Inward pull that keeps the player hugging the wall. */
export const WALLRUN_STICK = 7.0;
/** Small upward kick when first attaching, for a satisfying launch. */
export const WALLRUN_ATTACH_UP = 2.4;
/** Forward drive that keeps wall-run speed from decaying too fast. */
export const WALLRUN_FORWARD = 10.0;
/** Cannot re-attach to a wall for this long after detaching (anti-exploit). */
export const WALLRUN_COOLDOWN = 0.32;
export const WALL_JUMP_UP = 7.6;
export const WALL_JUMP_AWAY = 6.6;
export const WALL_JUMP_FORWARD = 3.0;

/* ------------------------------ Vaulting -------------------------------- */
export const VAULT_REACH = 0.95;
export const VAULT_MIN_HEIGHT = 0.4;
export const VAULT_MAX_HEIGHT = 1.35;
export const VAULT_DURATION = 0.26;
/** Minimum clearance required on the far side of a vault obstacle. */
export const VAULT_CLEARANCE = STAND_HEIGHT * 0.75;

/* -------------------------- Ledge recovery ------------------------------ */
/** Highest a ledge can be above the feet and still be mantled. */
export const MANTLE_REACH_UP = 1.45;
/** How far in front the ledge may be. */
export const MANTLE_REACH_FWD = 0.8;
export const MANTLE_DURATION = 0.3;

/* ------------------------------- World ---------------------------------- */
/** Falling below this absolute Y respawns the player at the last checkpoint. */
export const KILL_Y = 24;

/* ------------------------------- Camera --------------------------------- */
export const BASE_FOV = 78;
export const MAX_FOV = 95;
/** Default mouse sensitivity (radians of yaw per pixel) at the mid slider. */
export const MOUSE_SENS_BASE = 0.0022;
export const PITCH_LIMIT = Math.PI / 2 - 0.02;
