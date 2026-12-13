/**
 * Central tuning constants for movement, parkour and the camera.
 * All distances are in metres, speeds in m/s, time in seconds.
 *
 * These values were tuned together so that jumps are physically possible with
 * the level geometry. Changing one may break level completability — see
 * docs in Level.ts for the jump-distance math.
 */
export const CONFIG = {
  // --- Fixed timestep ---
  FIXED_DT: 1 / 120, // physics tick
  MAX_FRAME_DT: 0.1, // clamp huge frame gaps (tab switch) to avoid tunneling

  // --- Player body ---
  PLAYER_RADIUS: 0.35,
  STAND_HEIGHT: 1.8, // eye-ish; collision cylinder height
  SLIDE_HEIGHT: 1.0,
  EYE_OFFSET: 0.25, // eyes below the top of the stand cylinder
  STEP_HEIGHT: 0.45, // auto-step over small ledges

  // --- Gravity / jumping ---
  GRAVITY: 30,
  JUMP_SPEED: 10.2, // apex ~ v^2/2g = 1.73 m
  JUMP_CUT: 0.45, // velocity multiplier when jump released early
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.12,

  // --- Ground movement ---
  WALK_SPEED: 6.2,
  SPRINT_SPEED: 10.5,
  GROUND_ACCEL: 70,
  GROUND_FRICTION: 11,
  // --- Air movement ---
  AIR_ACCEL: 24,
  AIR_CONTROL: 0.55, // fraction of accel applied in air
  AIR_FRICTION: 0.2,

  // --- Sliding ---
  SLIDE_BOOST: 3.5, // added to current speed on slide start
  SLIDE_MAX_SPEED: 15,
  SLIDE_FRICTION: 2.6, // lower than ground -> keeps momentum
  SLIDE_MIN_SPEED: 3.5, // below this, slide ends
  SLIDE_MIN_ENTRY_SPEED: 5.0, // must be moving this fast to start a slide
  SLIDE_MAX_TIME: 1.4,

  // --- Wall running ---
  WALL_PROBE_DIST: 0.95, // how far sideways we look for a wall
  WALL_MIN_SPEED: 5.5, // min horizontal speed to start a wall-run
  WALL_RUN_GRAVITY: 5.5, // reduced gravity while on wall
  WALL_RUN_MAX_TIME: 2.0, // capped to prevent infinite wall-running
  WALL_RUN_SPEED: 11.5, // speed carried along the wall
  WALL_RUN_UP_BOOST: 2.4, // small initial upward kick
  WALL_JUMP_UP: 8.5,
  WALL_JUMP_OUT: 7.5, // push away from wall on wall-jump
  WALL_STICK: 2.0, // inward force keeping player on wall
  WALL_RUN_COOLDOWN: 0.25, // after leaving a wall, before re-attaching to same

  // --- Vault / mantle ---
  VAULT_MAX_HEIGHT: 1.3, // obstacle height vaultable
  VAULT_REACH: 1.4, // forward distance to detect vault target
  VAULT_DURATION: 0.32,
  MANTLE_MAX_HEIGHT: 2.1, // ledge grab height above feet
  MANTLE_DURATION: 0.42,
  MANTLE_REACH: 0.9,

  // --- Camera ---
  BASE_FOV: 78,
  SPEED_FOV_GAIN: 14, // extra FOV at full speed
  BOB_FREQ: 10.5,
  BOB_AMP: 0.055,
  STRAFE_ROLL: 0.03, // radians camera roll when strafing
  WALLRUN_ROLL: 0.22, // radians camera roll on a wall
  LAND_DIP: 0.18, // metres camera dips on hard landing
  MOUSE_SENS_BASE: 0.0022, // radians per pixel at sensitivity 1.0

  // --- World ---
  KILL_Y: 26, // below this height -> respawn (roofs sit at y≈34–40)
  SPAWN_PUSH: 0.02, // epsilon to avoid starting embedded in geometry
} as const;
