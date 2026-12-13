import { Vec3 } from '../core/Vec3.ts';
import { emptyEvents, type PlayerEvents } from '../game/GameState.ts';
import {
  EYE_HEIGHT_STAND,
  PLAYER_HEIGHT_STAND,
} from '../core/Constants.ts';

/** Which movement state machine currently owns the player. */
export type MoveMode = 'ground' | 'air' | 'wallrun' | 'vault' | 'mantle';

/** Collision posture. */
export type Stance = 'stand' | 'slide';

/**
 * The complete, authoritative player state.
 *
 * Written by `PlayerController`; read by the camera, the view model, the HUD
 * and the audio manager. Nothing outside `PlayerController` may mutate it
 * (except `yaw`/`pitch`, which `FirstPersonCamera` owns).
 */
export interface PlayerState {
  /** Feet position - centre of the bottom face of the collision box. */
  position: Vec3;
  /** Feet position at the start of the previous fixed step (render interpolation). */
  prevPosition: Vec3;
  velocity: Vec3;

  /** Look direction. Owned by FirstPersonCamera, read by the physics. */
  yaw: number;
  pitch: number;

  grounded: boolean;
  mode: MoveMode;
  stance: Stance;

  /** Current collision height (stand or slide). */
  height: number;
  /** Smoothed eye offset above the feet. */
  eyeHeight: number;
  /** Horizontal speed in m/s. */
  speed: number;
  sprinting: boolean;
  /** True while the player is holding a movement key. */
  moving: boolean;

  /** -1 = wall on the player's left, +1 = right, 0 = none. */
  wallSide: -1 | 0 | 1;
  /** Unit normal pointing away from the wall, towards the player. */
  wallNormalX: number;
  wallNormalZ: number;
  wallRunTime: number;

  slideTime: number;
  airTime: number;
  coyoteTimer: number;
  jumpBufferTimer: number;

  /** 0..1 progress through the current scripted move (vault / mantle). */
  actionProgress: number;
  /** 0..1 strength of the most recent landing, drives the camera dip. */
  landImpact: number;

  events: PlayerEvents;

  /** Index of the most recently reached checkpoint. */
  checkpoint: number;
  alive: boolean;
}

export function createPlayerState(): PlayerState {
  return {
    position: new Vec3(),
    prevPosition: new Vec3(),
    velocity: new Vec3(),
    yaw: 0,
    pitch: 0,
    grounded: false,
    mode: 'air',
    stance: 'stand',
    height: PLAYER_HEIGHT_STAND,
    eyeHeight: EYE_HEIGHT_STAND,
    speed: 0,
    sprinting: false,
    moving: false,
    wallSide: 0,
    wallNormalX: 0,
    wallNormalZ: 0,
    wallRunTime: 0,
    slideTime: 0,
    airTime: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    actionProgress: 0,
    landImpact: 0,
    events: emptyEvents(),
    checkpoint: 0,
    alive: true,
  };
}

/** Forward unit vector in the XZ plane for a given yaw. */
export function forwardX(yaw: number): number {
  return Math.cos(yaw);
}
export function forwardZ(yaw: number): number {
  return Math.sin(yaw);
}
/**
 * Right-hand unit vector in the XZ plane for a given yaw: `forward x up`.
 *
 * At yaw = 0 the player looks down +X and this is (0, 0, 1), i.e. +Z is the
 * player's right and renders on the right of the screen. Getting this backwards
 * silently mirrors strafing, the wall-run side, the camera roll, the HUD wall
 * indicator and the view model's reaching arm all at once, so it is worth
 * stating explicitly.
 */
export function rightX(yaw: number): number {
  return -Math.sin(yaw);
}
export function rightZ(yaw: number): number {
  return Math.cos(yaw);
}
