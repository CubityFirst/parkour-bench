/** Keyboard + pointer-lock mouse input, sampled by the fixed-step simulation. */
export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  locked = false;

  constructor(private canvas: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ControlLeft', 'ControlRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (!this.locked) this.down.clear();
    });
  }

  /** Request pointer lock; resolves false if the browser refuses. */
  lock(): Promise<boolean> {
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.then === 'function') return p.then(() => true, () => false);
    } catch { return Promise.resolve(false); }
    return Promise.resolve(true);
  }
  unlock(): void { if (document.pointerLockElement) document.exitPointerLock(); }

  isDown(code: string): boolean { return this.down.has(code); }
  /** True once per physical key press (consumed). */
  consume(code: string): boolean {
    if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
    return false;
  }
  peek(code: string): boolean { return this.pressed.has(code); }
  clearPressed(): void { this.pressed.clear(); }
  takeMouse(): [number, number] {
    const r: [number, number] = [this.mouseDX, this.mouseDY];
    this.mouseDX = 0; this.mouseDY = 0;
    return r;
  }

  get forward(): number { return (this.isDown('KeyW') || this.isDown('ArrowUp') ? 1 : 0) - (this.isDown('KeyS') || this.isDown('ArrowDown') ? 1 : 0); }
  get strafe(): number { return (this.isDown('KeyD') || this.isDown('ArrowRight') ? 1 : 0) - (this.isDown('KeyA') || this.isDown('ArrowLeft') ? 1 : 0); }
  get sprint(): boolean { return this.isDown('ShiftLeft') || this.isDown('ShiftRight'); }
  get jumpHeld(): boolean { return this.isDown('Space'); }
  get slideHeld(): boolean { return this.isDown('ControlLeft') || this.isDown('ControlRight') || this.isDown('KeyC'); }
  consumeSlide(): boolean {
    const a = this.consume('ControlLeft'), b = this.consume('ControlRight'), c = this.consume('KeyC');
    return a || b || c;
  }
}
