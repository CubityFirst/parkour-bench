/**
 * One simulation step worth of player intent. Produced by the DOM `Input`
 * class (or injected by the debug / test harness) and consumed by the
 * controller, so the movement code never touches the keyboard directly.
 */
export interface InputFrame {
  /** Strafe axis: +1 right, -1 left. */
  moveX: number;
  /** Forward axis: +1 forward, -1 back. */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  /** True only on the first step after the key went down. */
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export function emptyInput(): InputFrame {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    vaultPressed: false,
  };
}
