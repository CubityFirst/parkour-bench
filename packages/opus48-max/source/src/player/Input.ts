/**
 * Keyboard + mouse input. Key state is tracked by logical action so the rest
 * of the game never touches raw key codes. Mouse deltas accumulate while the
 * pointer is locked and are drained once per rendered frame.
 */
export type Action =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'jump'
  | 'sprint'
  | 'slide'
  | 'interact'
  | 'restart';

const KEY_MAP: Record<string, Action> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'jump',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  ControlLeft: 'slide',
  ControlRight: 'slide',
  KeyC: 'slide',
  KeyE: 'interact',
  KeyR: 'restart',
};

export class Input {
  private held = new Set<Action>();
  /** Actions that transitioned to pressed since the last `beginFrame()`. */
  private pressed = new Set<Action>();

  mouseDX = 0;
  mouseDY = 0;

  private enabled = false;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
  }

  /** Enable/disable movement input (disabled in menus). Mouse-look is gated
   *  separately by pointer lock. */
  setEnabled(v: boolean): void {
    this.enabled = v;
    if (!v) {
      this.held.clear();
      this.pressed.clear();
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const action = KEY_MAP[e.code];
    if (!action) return;
    // Stop space/arrows from scrolling the page while playing.
    if (this.enabled) e.preventDefault();
    if (!e.repeat) this.pressed.add(action);
    this.held.add(action);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const action = KEY_MAP[e.code];
    if (!action) return;
    this.held.delete(action);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (document.pointerLockElement) {
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    }
  };

  private onBlur = (): void => {
    this.held.clear();
    this.pressed.clear();
  };

  isHeld(action: Action): boolean {
    return this.enabled && this.held.has(action);
  }

  wasPressed(action: Action): boolean {
    return this.enabled && this.pressed.has(action);
  }

  /** Call once at the start of each rendered frame AFTER reading edges. */
  endFrame(): void {
    this.pressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  // --- headless test hooks (no effect unless input is enabled) ---
  debugHold(action: Action, v: boolean): void {
    if (!this.enabled) return;
    if (v) this.held.add(action);
    else this.held.delete(action);
  }

  debugPressOnce(action: Action): void {
    if (!this.enabled) return;
    this.pressed.add(action);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
  }
}
