import type { Vec3 } from '../world/types';

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

/**
 * One fixed step of intent. `*Pressed` flags are edges: true for exactly one step
 * after the key goes down.
 */
export interface PlayerInput {
  /** -1 (left) to 1 (right). */
  moveX: number;
  /** -1 (back) to 1 (forward). */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  interactPressed: boolean;
}

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number; hard: boolean }
  | { type: 'roll' }
  | { type: 'footstep'; speed: number; onWall: boolean }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallrunStart'; side: -1 | 1 }
  | { type: 'wallrunEnd' }
  | { type: 'walljump' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'pad' }
  | { type: 'zipStart' }
  | { type: 'zipEnd' };

export interface PlayerState {
  /** Feet position (centre of the footprint). */
  pos: Vec3;
  vel: Vec3;
  /** Look direction, radians. Yaw 0 faces -Z; positive yaw turns left. */
  yaw: number;
  pitch: number;
  mode: MoveMode;
  /** Current collision height. */
  height: number;
  /** +1 when the wall being run on is to the right, -1 to the left, 0 otherwise. */
  wallSide: -1 | 0 | 1;
  /** 0..1 progress through a vault or mantle. */
  moveProgress: number;
}

export function createPlayerState(): PlayerState {
  return {
    pos: { x: 0, y: 0, z: 0 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    mode: 'ground',
    height: 1.8,
    wallSide: 0,
    moveProgress: 0,
  };
}

export function idleInput(): PlayerInput {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    interactPressed: false,
  };
}
