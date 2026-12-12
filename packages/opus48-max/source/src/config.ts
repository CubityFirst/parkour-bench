/**
 * Central tuning constants for ROOFTOP FLOW.
 *
 * All units are metres and seconds unless noted. Movement feel is the single
 * most important part of the game, so every value that affects it lives here
 * where it can be tuned in one place.
 */

export const PHYSICS = {
  /** Fixed physics timestep. The simulation always advances in these steps,
   *  independent of the render frame rate, so behaviour is identical at 30,
   *  60 or 144 FPS. */
  FIXED_DT: 1 / 120,
  /** Max substeps per rendered frame (guards against spiral-of-death on lag). */
  MAX_SUBSTEPS: 8,
  GRAVITY: 20.0,
};

export const PLAYER = {
  RADIUS: 0.35, // horizontal half-extent of the collider (treated as a box)
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.95,
  EYE_STAND: 1.62,
  EYE_SLIDE: 0.75,

  // Horizontal speeds
  WALK_SPEED: 6.4,
  SPRINT_SPEED: 10.5,
  CROUCH_SPEED: 3.6,

  // Ground movement (Quake-style accelerate + friction gives momentum feel)
  GROUND_ACCEL: 12.0,
  GROUND_FRICTION: 8.5,
  STOP_SPEED: 2.5, // friction floor so low speeds still bleed off cleanly

  // Air movement — limited control, momentum preserved
  AIR_ACCEL: 14.0,
  AIR_WISH_CAP: 1.3, // cap on the wish-speed used for air acceleration
  AIR_STEER_DEG: 70, // gentle direct steering (deg/sec) toward input in air

  // Jump
  JUMP_SPEED: 7.7,
  JUMP_CUT: 0.42, // velocity multiplier when jump released while rising
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.12,
};

export const SLIDE = {
  FRICTION: 2.6,
  MIN_SPEED: 3.4, // slide ends when horizontal speed drops below this
  ENTRY_BOOST: 1.22, // multiplier applied to entry speed
  ENTRY_MAX: 13.5, // cap on boosted entry speed
  MAX_TIME: 1.7, // safety cap on slide duration
  STEER: 3.2, // mild steering acceleration while sliding
  MIN_ENTRY_SPEED: 4.2, // must be moving at least this fast to start a slide
};

export const WALLRUN = {
  MIN_SPEED: 5.2, // horizontal speed required to attach
  GRAVITY: 4.2, // reduced gravity during the run
  MAX_TIME: 1.9,
  DETECT_EXTRA: 0.22, // probe distance beyond the player radius
  STICK_ACCEL: 9.0, // pull toward the wall to stay attached
  ACCEL: 10.0, // accelerate along the wall toward MIN keep-speed
  KEEP_SPEED: 8.6, // target along-wall speed
  UP_IMPULSE: 2.4, // small upward kick on attach to help clear gaps
  JUMP_UP: 6.6,
  JUMP_SIDE: 6.2, // push away from the wall
  JUMP_FWD: 3.0, // forward retention
  CAMERA_ROLL_DEG: 15,
  COOLDOWN: 0.28, // after leaving, before the same wall can re-attach
  MIN_WALL_HEIGHT: 2.0, // wall must be at least this tall above feet
};

export const VAULT = {
  MAX_HEIGHT: 1.25, // obstacle top may be at most this far above feet
  MIN_HEIGHT: 0.25,
  REACH: 1.15, // how far ahead the obstacle may be
  DEPTH_MAX: 2.2, // obstacle may be at most this thick (front to back)
  DURATION: 0.34,
  MIN_SPEED: 2.5, // need some forward intent to vault
};

export const MANTLE = {
  MAX_UP: 1.7, // ledge top may be at most this far above feet
  MIN_UP: 0.35,
  REACH: 0.75, // horizontal distance to the ledge wall
  DURATION: 0.42,
  CLEAR_HEIGHT: 0.6, // required free space above the ledge top to stand up
};

export const CAMERA = {
  FOV_BASE: 80,
  FOV_MAX: 102,
  FOV_SPEED_REF: PLAYER.SPRINT_SPEED, // speed that reaches (almost) FOV_MAX
  FOV_LERP: 7, // responsiveness of FOV changes
  FOV_SLIDE_BONUS: 6,

  BOB_FREQ: 2.05, // bob cycles per metre travelled (sprint feels ~right)
  BOB_AMP_WALK: 0.035,
  BOB_AMP_SPRINT: 0.075,
  BOB_SIDE_AMP: 0.03,

  ROLL_STRAFE_DEG: 1.7,
  ROLL_LERP: 8,

  LAND_DIP_MAX: 0.28, // max downward camera dip on a hard landing
  LAND_DIP_SPEED_REF: 12, // impact speed that produces the max dip
  LAND_RECOVER: 9, // recovery speed of the landing dip

  PITCH_CLAMP_DEG: 88,

  MOUSE_SENS_DEFAULT: 0.0022,
  MOUSE_SENS_MIN: 0.0006,
  MOUSE_SENS_MAX: 0.006,

  HEIGHT_LERP: 12, // crouch/slide camera height transition speed
};

export const WORLD = {
  GROUND_Y: 0, // street level (far below the rooftops)
  KILL_Y: 2.0, // falling below this respawns the player
  FOG_COLOR: 0xcfe4f2,
  FOG_NEAR: 60,
  FOG_FAR: 520,
  SKY_TOP: 0x3f8fd6,
  SKY_MID: 0x9fc9ec,
  SKY_HORIZON: 0xe6f3fb,
  SUN_COLOR: 0xfff4e6,
  SUN_INTENSITY: 2.4,
  HEMI_SKY: 0xcfe8ff,
  HEMI_GROUND: 0x9aa0a8,
  HEMI_INTENSITY: 1.15,
};

export const COLORS = {
  WHITE: 0xf3f5f8,
  WHITE_WARM: 0xeef0f2,
  CONCRETE: 0xc9ced4,
  CONCRETE_DARK: 0xa9b0b8,
  RED: 0xe02a1d,
  RED_DARK: 0xb21f16,
  GLASS: 0x9fc0da,
  GLASS_DARK: 0x6f93b0,
  DARK_METAL: 0x3b4149,
  ACCENT_ORANGE: 0xf0612a,
};
