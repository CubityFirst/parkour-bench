export const PLAYER_CONSTANTS = {
  RADIUS: 0.38,
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.85,
  STAND_EYE_HEIGHT: 1.65,
  SLIDE_EYE_HEIGHT: 0.68,

  WALK_SPEED: 7.4,
  SPRINT_SPEED: 13.0,
  GROUND_ACCEL: 58.0,
  GROUND_DECEL: 38.0,
  AIR_ACCEL: 18.0,
  AIR_MAX_STEER: 1.25,

  GRAVITY: 26.5,
  JUMP_VELOCITY: 10.4,
  JUMP_CUT_MULTIPLIER: 0.52,
  COYOTE_TIME: 0.14,
  JUMP_BUFFER_TIME: 0.14,

  SLIDE_BOOST: 14.5,
  SLIDE_FRICTION: 7.8,
  SLIDE_MIN_SPEED: 4.5,
  SLIDE_COOLDOWN: 0.2,

  WALLRUN_GRAVITY: 4.2,
  WALLRUN_MAX_TIME: 1.45,
  WALLRUN_MIN_SPEED: 5.5,
  WALLRUN_SPEED_FLOOR: 11.2,
  WALLRUN_DETECT_DIST: 0.85,
  WALLRUN_JUMP_UP: 9.8,
  WALLRUN_JUMP_OUT: 10.8,
  WALLRUN_JUMP_FORWARD: 12.2,
  WALLRUN_COOLDOWN: 0.25,

  VAULT_RANGE: 1.75,
  VAULT_DURATION: 0.26,
  MANTLE_DURATION: 0.28,
} as const;

export interface PlayerInputState {
  forward: number; // -1..1
  right: number; // -1..1
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export interface MovementTelemetry {
  speed: number;
  grounded: boolean;
  sprinting: boolean;
  sliding: boolean;
  wallRunning: boolean;
  wallRunSide: -1 | 0 | 1;
  vaulting: boolean;
  mantling: boolean;
  canVault: boolean;
  canWallRun: boolean;
  strafing: number;
  landingImpact: number;
  stepPhase: number;
}
