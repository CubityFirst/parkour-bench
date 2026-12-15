const CAPTURED_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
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
 * Keyboard state with edge-triggered "pressed" tracking. Presses stay queued
 * until a simulation step consumes them, so a quick tap is never lost on a
 * frame that happens to run zero fixed steps.
 */
export class Input {
  private readonly down = new Set<string>();
  private readonly pressed = new Set<string>();
  capturing = false;

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
    if (!event.repeat) this.pressed.add(event.code);
    this.down.add(event.code);
    if (this.capturing && CAPTURED_KEYS.has(event.code)) event.preventDefault();
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.down.delete(event.code);
  };

  private readonly handleBlur = (): void => {
    this.down.clear();
    this.pressed.clear();
  };

  isDown(code: string): boolean {
    return this.down.has(code);
  }

  consumePress(code: string): boolean {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  /** True if any of the provided key codes was pressed since the last check. */
  consumeAnyPress(...codes: string[]): boolean {
    let found = false;
    for (const code of codes) {
      if (this.pressed.delete(code)) found = true;
    }
    return found;
  }

  clear(): void {
    this.down.clear();
    this.pressed.clear();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
