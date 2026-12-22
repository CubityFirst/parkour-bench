/**
 * Shared player contracts: the input sampled for one physics tick, the simulated
 * player state, and the events the controller emits for camera, audio and HUD.
 *
 * Conventions
 * - Units are metres and seconds, Y is up.
 * - `yaw` follows three.js `rotation.y`: 0 looks toward -Z, positive yaw turns left.
 *   forward = (-sin(yaw), 0, -cos(yaw)),  right = (cos(yaw), 0, -sin(yaw)).
 * - `pitch` is positive when looking up.
 * - The player's `position` is the centre of the bottom face of the collision box (the feet).
 */
import type { Vector3 } from 'three';

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Input for exactly one fixed physics tick. Pure data, so tests and bots can drive the player. */
export interface InputFrame {
  /** Strafe axis: -1 = left, +1 = right. */
  moveX: number;
  /** Forward axis: +1 = forward, -1 = backward. */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  /** True only on the first tick after the jump key went down. */
  jumpPressed: boolean;
  slideHeld: boolean;
  /** True only on the first tick after the slide key went down. */
  slidePressed: boolean;
  /** True only on the first tick after the vault / interact key went down. */
  interactPressed: boolean;
  yaw: number;
  pitch: number;
}

/** What the vault / interact key would do right now (drives the contextual HUD hint). */
export type ContextAction = 'none' | 'vault' | 'climb';

export interface PlayerState {
  /** Feet position (bottom centre of the collision box). */
  position: Vector3;
  /** Feet position at the start of the latest fixed tick (render interpolation). */
  prevPosition: Vector3;
  velocity: Vector3;
  mode: MoveMode;
  grounded: boolean;
  /** Sprint is engaged (key held, moving forward, on the ground or carrying sprint speed). */
  sprinting: boolean;
  /** The collision box is at slide height (sliding, or forced to stay low under a ceiling). */
  crouching: boolean;
  /** Current collision-box height. */
  height: number;
  /** Eye height above the feet, already smoothed by the simulation. */
  eyeHeight: number;
  /** `eyeHeight` at the start of the latest fixed tick (render interpolation). */
  prevEyeHeight: number;
  /** Horizontal speed in m/s. */
  speed: number;
  /** 0..1 momentum meter: builds while the player keeps moving fast, raises top speed slightly. */
  flow: number;
  /** While wall-running: +1 = wall on the player's right, -1 = on the left. Otherwise 0. */
  wallSide: -1 | 0 | 1;
  /** Outward normal of the wall being run on (only meaningful while `mode === 'wallrun'`). */
  wallNormal: Vector3;
  /** Seconds spent in the current mode. */
  modeTime: number;
  /** 0..1 progress of the current vault or mantle, otherwise 0. */
  actionProgress: number;
  /** Seconds since the feet last touched the ground. */
  airTime: number;
  /** Radians; advances by PI per footstep while running on the ground (camera bob and footsteps stay in sync). */
  stridePhase: number;
  /** What pressing the vault / interact key would do this tick. */
  context: ContextAction;
}

export type JumpKind = 'ground' | 'slide' | 'wall';
export type VaultKind = 'over' | 'onto';

/** Discrete things that happened during a physics tick. */
export type PlayerEvent =
  | { type: 'jump'; kind: JumpKind }
  /** `impact` is the downward speed in m/s at touchdown; `hard` when it was a heavy landing. */
  | { type: 'land'; impact: number; hard: boolean }
  | { type: 'footstep'; foot: 0 | 1; speed: number }
  | { type: 'slideStart'; speed: number }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: -1 | 1 }
  | { type: 'wallRunEnd'; jumped: boolean }
  | { type: 'vaultStart'; kind: VaultKind; duration: number }
  | { type: 'vaultEnd' }
  | { type: 'mantleStart'; duration: number; height: number }
  | { type: 'mantleEnd' }
  /** The player ran or slid into something solid and lost speed. */
  | { type: 'bump'; speedLost: number };

export type PlayerEventType = PlayerEvent['type'];

export function createNeutralInput(yaw = 0, pitch = 0): InputFrame {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    interactPressed: false,
    yaw,
    pitch,
  };
}
