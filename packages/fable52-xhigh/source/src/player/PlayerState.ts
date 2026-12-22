/** One fixed step worth of player intent. Produced by Input, the route bot or tests. */
export interface InputFrame {
  /** Strafe axis, -1 (left) to 1 (right). */
  moveX: number;
  /** Forward axis, -1 (back) to 1 (forward). */
  moveZ: number;
  sprint: boolean;
  jump: boolean;
  slide: boolean;
  /** Edge flags: true only for the step in which the key went down. */
  jumpPressed: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export function emptyInput(): InputFrame {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jump: false,
    slide: false,
    jumpPressed: false,
    slidePressed: false,
    vaultPressed: false,
  };
}

export type MoveState = 'ground' | 'crouch' | 'slide' | 'air' | 'wallrun' | 'vault' | 'mantle';

/** Things that happened during a step. Camera, audio and body animation react to these. */
export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number; hard: boolean }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallrunStart'; side: number }
  | { type: 'wallrunEnd' }
  | { type: 'wallJump' }
  | { type: 'vault'; climb: boolean }
  | { type: 'mantle'; height: number }
  | { type: 'step'; wall: boolean; speed: number };
