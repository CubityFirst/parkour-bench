/**
 * Central tuning values. All distances are meters, speeds m/s, times seconds.
 * Movement values are chosen so that the level's jump gaps and step heights
 * are reachable with the implemented physics (see Level.ts for the layout).
 */

export const FIXED_DT = 1 / 120;          // physics step, independent of render FPS
export const MAX_FRAME_DT = 0.1;          // clamp to avoid spiral of death after tab switch

export const GRAVITY = 30;
export const MAX_FALL_SPEED = 42;

// Player collider (feet-centred AABB)
export const PLAYER_HALF_WIDTH = 0.32;
export const PLAYER_STAND_HEIGHT = 1.8;
export const PLAYER_SLIDE_HEIGHT = 0.9;
export const PLAYER_STAND_EYE = 1.62;
export const PLAYER_SLIDE_EYE = 0.72;
export const CROUCH_LERP_SPEED = 12;     // how fast the collider changes height (7 left the body ~1.0 m tall at a 1.0 m beam)

// Ground movement
export const WALK_SPEED = 7.5;
export const SPRINT_SPEED = 13;
export const GROUND_ACCEL = 48;          // m/s^2 towards the wish speed
export const GROUND_FRICTION = 7;        // m/s^2 when no input
export const MOMENTUM_DECEL = 1.6;       // m/s^2 bleed-off when faster than the wish speed

// Air movement: limited steering, momentum is never removed by air control
export const AIR_STEER_ACCEL = 9;        // m/s^2 of steering towards the wish direction
export const AIR_WISH_SPEED = 7.5;       // air steering is capped at this component

// Jumping
export const JUMP_VELOCITY = 9.4;        // apex ~1.48 m
export const JUMP_CUT_FACTOR = 0.45;     // release early -> shorter hop
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER_TIME = 0.14;

// Sliding
export const SLIDE_MIN_START_SPEED = 5.5;
export const SLIDE_BOOST_SPEED = 11.5;   // slide keeps at least this speed when started at sprint
export const SLIDE_FRICTION = 3.2;       // m/s^2 bleed-off while sliding
export const SLIDE_END_SPEED = 2.2;

// Wall running
export const WALL_DETECT_DIST = 0.26;
export const WALL_MIN_SPEED = 8;
export const WALL_RUN_TIME = 1.35;
export const WALL_RUN_SPEED = 11.5;
export const WALL_VERTICAL_LIMIT = -1.1; // max downward speed while wall running
export const WALL_JUMP_OUT = 7.5;        // horizontal push away from the wall
export const WALL_JUMP_UP = 8.6;

// Vault / mantle ("climb assist")
export const VAULT_MIN_HEIGHT = 0.22;    // ledge top above feet
export const VAULT_MAX_HEIGHT = 1.25;
export const VAULT_MAX_DEPTH = 1.6;      // thin obstacles only; big walls cannot be vaulted
export const MANTLE_MAX_HEIGHT = 1.85;
export const CLIMB_REACH = 0.62;         // how far in front of the body a ledge may be
export const CLIMB_DURATION = 0.42;      // seconds before the climb assist gives up
export const AUTO_GRAB_MAX_BELOW = 0.75; // auto grab: ledge top may be this far above feet while falling

// World
export const KILL_PLANE_Y = -22;         // falling below this respawns at the last checkpoint
export const RESPAWN_FADE_TIME = 0.55;

// Camera
export const FOV_BASE = 72;
export const FOV_SPRINT_BONUS = 9;
export const CAMERA_NEAR = 0.05;
export const CAMERA_FAR = 900;
