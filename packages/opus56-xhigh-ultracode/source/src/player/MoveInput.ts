/** One simulation step worth of player intent. Produced by Input, or by a script in the tests. */
export interface MoveInput {
  /** -1..1, forward positive. */
  forward: number;
  /** -1..1, right positive. */
  strafe: number;
  sprint: boolean;
  jumpHeld: boolean;
  /** True only on the step the key went down. */
  jumpPressed: boolean;
  crouchHeld: boolean;
  crouchPressed: boolean;
  interactHeld: boolean;
  interactPressed: boolean;
  yaw: number;
  pitch: number;
}

export function createMoveInput(): MoveInput {
  return {
    forward: 0,
    strafe: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    crouchHeld: false,
    crouchPressed: false,
    interactHeld: false,
    interactPressed: false,
    yaw: 0,
    pitch: 0,
  };
}
