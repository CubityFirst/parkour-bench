import type { ParkourAction } from '../game/GameState';
import type { SurfaceType, Vec3, ZiplineCable } from '../world/CollisionWorld';

export const PHYSICS_CONSTANTS = {
  FIXED_DT: 1 / 120,
  RADIUS: 0.38,
  STAND_HEIGHT: 1.8,
  STAND_EYE: 1.62,
  SLIDE_HEIGHT: 0.9,
  SLIDE_EYE: 0.76,

  WALK_SPEED: 7.8,
  SPRINT_SPEED: 12.0,
  MAX_MOMENTUM_SPEED: 14.2,
  CROUCH_SPEED: 4.5,

  GROUND_ACCEL: 54.0,
  GROUND_FRICTION: 11.5,
  AIR_ACCEL: 19.5,
  AIR_DRAG: 0.35,

  GRAVITY: 26.0,
  JUMP_VELOCITY: 9.8,
  JUMP_CUT_MULTIPLIER: 0.54,
  COYOTE_TIME: 0.14,
  JUMP_BUFFER: 0.15,

  SLIDE_BOOST: 1.65,
  SLIDE_MIN_START_SPEED: 4.2,
  SLIDE_FRICTION: 4.1,
  SLIDE_END_SPEED: 3.1,

  WALLRUN_REACH: 0.85,
  WALLRUN_MIN_SPEED: 4.8,
  WALLRUN_CRUISE_SPEED: 11.6,
  WALLRUN_GRAVITY: 4.2,
  WALLRUN_MAX_TIME: 2.05,
  WALLRUN_JUMP_UP: 9.5,
  WALLRUN_JUMP_AWAY: 7.6,
  WALLRUN_JUMP_FORWARD: 11.8,
  WALLRUN_COOLDOWN: 0.34,

  VAULT_DURATION: 0.31,
  VAULT_REACH: 2.35,
  VAULT_MIN_EXIT_SPEED: 10.6,

  MANTLE_DURATION: 0.27,
  MANTLE_EXIT_SPEED: 4.8,

  RESPAWN_FALL_Y: 8.0,
} as const;

export interface PlayerInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  jumpPressed: boolean; // edge-triggered per step
  slidePressed: boolean; // edge-triggered per step
  vaultPressed: boolean; // edge-triggered per step
}

export interface PlayerEvents {
  jumped: boolean;
  landed: number; // impact downward speed > 0 if landed this step
  footstep: SurfaceType | null;
  vaulted: boolean;
  mantled: boolean;
  slideStarted: boolean;
  wallRunStarted: 'left' | 'right' | null;
  wallJumped: boolean;
  ziplineStarted: boolean;
  ziplineEnded: boolean;
  launchRampBoosted: boolean;
  fell: boolean;
}

export function createEmptyEvents(): PlayerEvents {
  return {
    jumped: false,
    landed: 0,
    footstep: null,
    vaulted: false,
    mantled: false,
    slideStarted: false,
    wallRunStarted: null,
    wallJumped: false,
    ziplineStarted: false,
    ziplineEnded: false,
    launchRampBoosted: false,
    fell: false,
  };
}

export interface ParkourTransition {
  active: boolean;
  kind: 'vault' | 'mantle';
  timer: number;
  duration: number;
  startPos: Vec3;
  endPos: Vec3;
  apexY: number;
  exitVel: Vec3;
  handSide: 'left' | 'right' | 'both';
}

export interface PlayerState {
  pos: Vec3; // feet position
  vel: Vec3;
  yaw: number; // radians, 0 faces -Z
  pitch: number; // radians
  height: number;
  eyeHeight: number;
  grounded: boolean;
  groundSurface: SurfaceType;
  onLaunchRamp: boolean;
  lastLaunchRampId: string | null;

  coyoteTimer: number;
  jumpBufferTimer: number;
  slideBufferTimer: number;
  isSliding: boolean;
  isForcedCrouch: boolean;

  wallRunSide: 'left' | 'right' | null;
  wallRunPanelId: string | null;
  wallRunNormalX: number;
  wallRunNormalZ: number;
  wallRunTangentX: number;
  wallRunTangentZ: number;
  wallRunTimer: number;
  lastWallRunId: string | null;
  wallRunCooldown: number;

  activeZipline: ZiplineCable | null;
  ziplineProgress: number; // meters along cable
  ziplineSpeed: number;
  lastZiplineId: string | null;
  ziplineCooldown: number;

  transition: ParkourTransition | null;

  stepDistance: number;
  airTime: number;
  action: ParkourAction;
  contextHint: string | null;
  fallFloorY: number;
}

export function createPlayerState(spawnPos: Vec3, spawnYaw = 0): PlayerState {
  return {
    pos: { ...spawnPos },
    vel: { x: 0, y: 0, z: 0 },
    yaw: spawnYaw,
    pitch: 0,
    height: PHYSICS_CONSTANTS.STAND_HEIGHT,
    eyeHeight: PHYSICS_CONSTANTS.STAND_EYE,
    grounded: false,
    groundSurface: 'concrete',
    onLaunchRamp: false,
    lastLaunchRampId: null,

    coyoteTimer: 0,
    jumpBufferTimer: 0,
    slideBufferTimer: 0,
    isSliding: false,
    isForcedCrouch: false,

    wallRunSide: null,
    wallRunPanelId: null,
    wallRunNormalX: 0,
    wallRunNormalZ: 0,
    wallRunTangentX: 0,
    wallRunTangentZ: -1,
    wallRunTimer: 0,
    lastWallRunId: null,
    wallRunCooldown: 0,

    activeZipline: null,
    ziplineProgress: 0,
    ziplineSpeed: 0,
    lastZiplineId: null,
    ziplineCooldown: 0,

    transition: null,

    stepDistance: 0,
    airTime: 0,
    action: 'idle',
    contextHint: null,
    fallFloorY: PHYSICS_CONSTANTS.RESPAWN_FALL_Y,
  };
}

export function resetPlayerState(state: PlayerState, spawnPos: Vec3, spawnYaw: number): void {
  const next = createPlayerState(spawnPos, spawnYaw);
  Object.assign(state, next);
}
