const GAME_KEYS = new Set([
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
  'KeyM',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

/** Keyboard state with per-physics-step edge detection for jump/buffered actions. */
export class InputManager {
  private readonly keys = new Set<string>();
  private readonly pressed = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  private active = false;

  onEscape: (() => void) | null = null;
  onActionKey: ((code: string) => void) | null = null;

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  setActive(active: boolean): void {
    this.active = active;
    if (!active) this.clear();
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      this.onEscape?.();
      return;
    }
    if (!this.active) return;
    if (!GAME_KEYS.has(e.code) && !e.code.startsWith('Shift') && !e.code.startsWith('Control')) return;
    // Stop Space / arrows / Ctrl from scrolling or triggering focused buttons while running.
    e.preventDefault();
    if (!this.keys.has(e.code)) {
      this.pressed.add(e.code);
      if (e.code === 'KeyR' || e.code === 'KeyM') this.onActionKey?.(e.code);
    }
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.pressed.clear();
    this.lookX = 0;
    this.lookY = 0;
  };

  private handleVisibility = (): void => {
    if (document.hidden) this.handleBlur();
  };

  isDown(code: string): boolean {
    return this.keys.has(code);
  }

  consumePress(code: string): boolean {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  /** Clear one-shot edges after at least one physics step consumed input this frame. */
  endPhysicsStep(): void {
    this.pressed.clear();
  }

  clear(): void {
    this.keys.clear();
    this.pressed.clear();
    this.lookX = 0;
    this.lookY = 0;
  }

  addLook(dx: number, dy: number): void {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    // Clamp huge synthetic mouse jumps (some browsers emit spikes on pointer-lock entry).
    this.lookX += Math.max(-220, Math.min(220, dx));
    this.lookY += Math.max(-220, Math.min(220, dy));
  }

  consumeLook(): { x: number; y: number } {
    const out = { x: this.lookX, y: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return out;
  }

  get forwardAxis(): number {
    return (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
  }

  get rightAxis(): number {
    return (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
  }

  get sprinting(): boolean {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  get jumpHeld(): boolean {
    return this.keys.has('Space');
  }

  get anyMoveKey(): boolean {
    return this.forwardAxis !== 0 || this.rightAxis !== 0;
  }

  /* ---- Deterministic input injection for headless tests ---- */

  debugSnapshot(): { keys: string[]; pressed: string[]; lookX: number; lookY: number } {
    return {
      keys: [...this.keys],
      pressed: [...this.pressed],
      lookX: this.lookX,
      lookY: this.lookY,
    };
  }

  debugRestore(snapshot: { keys: string[]; pressed: string[]; lookX: number; lookY: number }): void {
    this.keys.clear();
    this.pressed.clear();
    for (const k of snapshot.keys) this.keys.add(k);
    for (const k of snapshot.pressed) this.pressed.add(k);
    this.lookX = snapshot.lookX;
    this.lookY = snapshot.lookY;
  }

  debugSet(keys: string[], pressed: string[] = []): void {
    this.keys.clear();
    this.pressed.clear();
    for (const k of keys) this.keys.add(k);
    for (const k of pressed) this.pressed.add(k);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }
}
