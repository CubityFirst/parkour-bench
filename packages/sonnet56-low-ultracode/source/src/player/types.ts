export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zip';

/** One frame of player intent. `...Pressed` flags are edges, true for a single physics step. */
export interface Intent {
  forward: number; // -1..1
  strafe: number;  // -1..1, right positive
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  usePressed: boolean;
}

export const idleIntent = (): Intent => ({
  forward: 0, strafe: 0, sprint: false, jumpHeld: false, jumpPressed: false,
  slideHeld: false, slidePressed: false, usePressed: false,
});

export type PlayerEvent =
  | { type: 'jump'; spring: boolean }
  | { type: 'land'; impact: number }
  | { type: 'step'; speed: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallStart'; side: number }
  | { type: 'wallEnd' }
  | { type: 'wallJump' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'zipStart' }
  | { type: 'zipEnd' };
