/** Keyboard + pointer-lock mouse input. Edge-triggered actions are consumed by the player. */
export class Input {
  private down = new Set<string>();
  private pressedThisFrame = new Set<string>();
  private releasedThisFrame = new Set<string>();

  mouseDX = 0;
  mouseDY = 0;
  sensitivity = 1;
  locked = false;
  private ignoreMouseUntil = 0;

  onPause: (() => void) | null = null;
  onPointerLockChange: ((locked: boolean) => void) | null = null;

  private canvas: HTMLElement;
  private boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
  private boundKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
  private boundMouse = (e: MouseEvent) => this.handleMouse(e);
  private boundLock = () => this.handleLockChange();
  private boundBlur = () => this.down.clear();

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    document.addEventListener('mousemove', this.boundMouse);
    document.addEventListener('pointerlockchange', this.boundLock);
    window.addEventListener('blur', this.boundBlur);
  }

  dispose() {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    document.removeEventListener('mousemove', this.boundMouse);
    document.removeEventListener('pointerlockchange', this.boundLock);
    window.removeEventListener('blur', this.boundBlur);
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (e.code === 'Escape') {
      this.onPause?.();
      return;
    }
    // Stop the browser scrolling / selecting while playing.
    if (['Space', 'ControlLeft', 'ControlRight', 'Tab', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.down.add(e.code);
    this.pressedThisFrame.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.down.delete(e.code);
    this.releasedThisFrame.add(e.code);
  }

  private handleMouse(e: MouseEvent) {
    if (!this.locked) return;
    // Browsers can deliver one huge delta right after the pointer locks; swallowing the
    // first few milliseconds stops the view from snapping when the run starts.
    if (performance.now() < this.ignoreMouseUntil) return;
    // Clamp absurd deltas (alt-tab, driver spikes) so the view can never snap wildly.
    const dx = Math.max(-140, Math.min(140, e.movementX || 0));
    const dy = Math.max(-140, Math.min(140, e.movementY || 0));
    this.mouseDX += dx * this.sensitivity;
    this.mouseDY += dy * this.sensitivity;
  }

  private handleLockChange() {
    this.locked = document.pointerLockElement === this.canvas;
    this.ignoreMouseUntil = performance.now() + 120;
    this.mouseDX = 0;
    this.mouseDY = 0;
    if (!this.locked) this.down.clear();
    this.onPointerLockChange?.(this.locked);
  }

  requestLock() {
    const el = this.canvas as HTMLElement & { requestPointerLock(opts?: object): Promise<void> | void };
    const r = el.requestPointerLock({ unadjustedMovement: true }) as Promise<void> | void;
    if (r && typeof (r as Promise<void>).catch === 'function') {
      (r as Promise<void>).catch(() => this.canvas.requestPointerLock());
    }
  }

  exitLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  isDown(...codes: string[]): boolean {
    for (const c of codes) if (this.down.has(c)) return true;
    return false;
  }
  pressed(...codes: string[]): boolean {
    for (const c of codes) if (this.pressedThisFrame.has(c)) return true;
    return false;
  }
  released(...codes: string[]): boolean {
    for (const c of codes) if (this.releasedThisFrame.has(c)) return true;
    return false;
  }

  /** Movement axes in local space: x = right, z = forward. */
  get moveX(): number {
    return (this.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (this.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
  }
  get moveZ(): number {
    return (this.isDown('KeyW', 'ArrowUp') ? 1 : 0) - (this.isDown('KeyS', 'ArrowDown') ? 1 : 0);
  }
  get sprint(): boolean { return this.isDown('ShiftLeft', 'ShiftRight'); }
  get jumpHeld(): boolean { return this.isDown('Space'); }
  get slideHeld(): boolean { return this.isDown('ControlLeft', 'ControlRight', 'KeyC'); }

  endFrame() {
    this.pressedThisFrame.clear();
    this.releasedThisFrame.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }
}
