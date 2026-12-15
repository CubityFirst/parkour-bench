const CAPTURED_CODES = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'ControlLeft',
  'ControlRight',
  'KeyC',
  'KeyE',
  'KeyR',
]);

/**
 * Owns keyboard state, one-shot key presses and accumulated pointer-lock mouse deltas.
 * Movement logic reads from this class only during fixed updates.
 */
export class Input {
  private readonly keys = new Set<string>();
  private readonly pressed = new Set<string>();
  private mouseDX = 0;
  private mouseDY = 0;
  private enabled = false;

  constructor(private readonly mouseTarget: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.pressed.clear();
      this.mouseDX = 0;
      this.mouseDY = 0;
    }
  }

  isDown(code: string): boolean {
    return this.enabled && this.keys.has(code);
  }

  /** Returns true once for each physical key press, until consumed. */
  consumePress(code: string): boolean {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  clearPresses(): void {
    this.pressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  consumeMouseDelta(): { dx: number; dy: number } {
    const delta = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return delta;
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!this.enabled) return;
    if (!CAPTURED_CODES.has(event.code)) return;
    // Stop Space from scrolling and prevent browser shortcuts for most captured keys.
    event.preventDefault();
    if (event.repeat) return;
    this.keys.add(event.code);
    this.pressed.add(event.code);
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
  };

  private onMouseMove = (event: MouseEvent): void => {
    if (!this.enabled) return;
    if (document.pointerLockElement !== this.mouseTarget) return;
    // Clamp pathological deltas that some browsers emit right after locking.
    const dx = Math.max(-250, Math.min(250, event.movementX || 0));
    const dy = Math.max(-250, Math.min(250, event.movementY || 0));
    this.mouseDX += dx;
    this.mouseDY += dy;
  };
}
