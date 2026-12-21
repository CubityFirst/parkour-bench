/** One fixed-step snapshot of the player's intent. */
export interface PlayerInput {
  /** -1 left .. 1 right */
  strafe: number;
  /** -1 back .. 1 forward */
  forward: number;
  sprint: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  /** Edge-triggered presses, true for exactly one fixed step. */
  jumpPressed: boolean;
  slidePressed: boolean;
  usePressed: boolean;
  yaw: number;
}

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'cable';

export type PlayerEvent =
  | { type: 'jump'; kind: 'normal' | 'board' | 'wall' | 'cable' }
  | { type: 'land'; impact: number }
  | { type: 'slide' }
  | { type: 'wallrun' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'cable' };

/** All movement tuning lives here. Units are metres and seconds. */
export const TUNING = {
  walkSpeed: 5.6,
  sprintSpeed: 10.2,
  crouchSpeed: 3.2,
  gravity: 22,
  jumpSpeed: 8.6,
  /** Upward speed kept when the jump key is released early. */
  jumpCutSpeed: 3.4,
  coyoteTime: 0.12,
  jumpBuffer: 0.14,
  useBuffer: 0.32,
  slideMinSpeed: 4.5,
  slideStopSpeed: 3,
  slideFriction: 3.1,
  slideBoost: 1.2,
  slideMaxSpeed: 11.8,
  airAccel: 15,
  wallRunMinSpeed: 5,
  wallRunTime: 1.8,
  wallRunGravity: 5,
  wallJumpUp: 8,
  wallJumpOut: 5,
  cableAccel: 8,
  cableMaxSpeed: 17,
  /** Height of the hands above the feet while hanging. */
  hangHeight: 2.15,
} as const;
