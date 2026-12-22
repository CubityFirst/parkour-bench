/** A snapshot of player intent consumed by one fixed simulation step. Pure data (testable in Node). */
export interface InputFrame {
  /** -1 (back) .. 1 (forward) */
  moveForward: number;
  /** -1 (left) .. 1 (right) */
  moveStrafe: number;
  sprint: boolean;
  jumpHeld: boolean;
  /** True only on the first step after the jump key went down. */
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  /** Vault / interact. */
  usePressed: boolean;
}

export const emptyInput = (): InputFrame => ({
  moveForward: 0,
  moveStrafe: 0,
  sprint: false,
  jumpHeld: false,
  jumpPressed: false,
  slideHeld: false,
  slidePressed: false,
  usePressed: false,
});
