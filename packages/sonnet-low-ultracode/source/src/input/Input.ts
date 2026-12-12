/**
 * Input - keyboard + mouse (Pointer Lock). Held keys are polled; "pressed" edges are latched until a
 * fixed physics step consumes them so no key press is lost between frames.
 */
export class Input {
  private held = new Set<string>();
  private latched = new Set<string>();
  lookDX = 0;
  lookDY = 0;
  locked = false;
  /** true while gameplay should receive input (set by Game) */
  enabled = false;

  onLockChange: (locked: boolean) => void = () => {};
  onKeyAction: (code: string) => void = () => {};

  constructor(private canvas: HTMLElement) {
    window.addEventListener('keydown', this.keyDown);
    window.addEventListener('keyup', this.keyUp);
    window.addEventListener('blur', this.clear);
    document.addEventListener('mousemove', this.mouseMove);
    document.addEventListener('pointerlockchange', this.lockChange);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.keyDown);
    window.removeEventListener('keyup', this.keyUp);
    window.removeEventListener('blur', this.clear);
    document.removeEventListener('mousemove', this.mouseMove);
    document.removeEventListener('pointerlockchange', this.lockChange);
  }

  requestLock(): void {
    try {
      const p = (this.canvas as HTMLCanvasElement).requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch { /* pointer lock may be unavailable (e.g. headless); play continues without it */ }
  }

  exitLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private clear = (): void => { this.held.clear(); this.latched.clear(); };

  private keyDown = (e: KeyboardEvent): void => {
    if (this.enabled) {
      // keep the browser from scrolling / triggering shortcuts while playing
      if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow') || e.ctrlKey) e.preventDefault();
    }
    if (!e.repeat) {
      this.latched.add(e.code);
      this.onKeyAction(e.code);
    }
    this.held.add(e.code);
  };

  private keyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private mouseMove = (e: MouseEvent): void => {
    if (!this.locked || !this.enabled) return;
    // guard against the occasional huge spike some browsers emit when the lock engages
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
    this.lookDX += e.movementX;
    this.lookDY += e.movementY;
  };

  private lockChange = (): void => {
    this.locked = document.pointerLockElement === this.canvas;
    this.onLockChange(this.locked);
  };

  isDown(...codes: string[]): boolean {
    for (const c of codes) if (this.held.has(c)) return true;
    return false;
  }

  /** Returns true once per physical key press. */
  consume(...codes: string[]): boolean {
    let hit = false;
    for (const c of codes) if (this.latched.delete(c)) hit = true;
    return hit;
  }

  clearLatched(): void { this.latched.clear(); }

  takeLook(): { dx: number; dy: number } {
    const r = { dx: this.lookDX, dy: this.lookDY };
    this.lookDX = 0; this.lookDY = 0;
    return r;
  }

  /** Programmatic input used by automated tests (window.__game). */
  inject(code: string, down: boolean): void {
    if (down) { if (!this.held.has(code)) this.latched.add(code); this.held.add(code); }
    else this.held.delete(code);
  }
}
