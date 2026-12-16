/**
 * Keyboard + mouse input. Mouse look only accumulates while pointer-locked;
 * key edges (jump/slide/vault) are consumed once per simulation frame.
 */
export class Input {
  locked = false;
  onLockChange: (locked: boolean) => void = () => {};

  private keys = new Set<string>();
  private mouseDX = 0;
  private mouseDY = 0;
  private canvas: HTMLCanvasElement | null = null;

  jumpPressed = false;
  slidePressed = false;
  vaultPressed = false;
  restartPressed = false;
  escapePressed = false;

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      this.escapePressed = true;
      return;
    }
    if (!this.locked) return;
    if (GAME_CODES.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'Space') this.jumpPressed = true;
    if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') this.slidePressed = true;
    if (e.code === 'KeyE') this.vaultPressed = true;
    if (e.code === 'KeyR') this.restartPressed = true;
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.locked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private handleLockChange = (): void => {
    this.locked = document.pointerLockElement === this.canvas;
    if (!this.locked) this.keys.clear();
    this.onLockChange(this.locked);
  };

  private onBlur = (): void => {
    this.keys.clear();
  };

  private onClick = (): void => {
    if (!this.locked) this.requestLock();
  };

  attach(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.handleLockChange);
    canvas.addEventListener('click', this.onClick);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.handleLockChange);
    this.canvas?.removeEventListener('click', this.onClick);
  }

  requestLock(): void {
    const el = this.canvas;
    if (!el || document.pointerLockElement === el) return;
    try {
      const result = el.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch {
      /* pointer lock unavailable: click-to-play overlay stays visible */
    }
  }

  exitLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  consumeMouse(): { dx: number; dy: number } {
    const out = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return out;
  }

  clearEdges(): void {
    this.jumpPressed = false;
    this.slidePressed = false;
    this.vaultPressed = false;
    this.restartPressed = false;
    this.escapePressed = false;
  }

  down(code: string): boolean {
    return this.keys.has(code);
  }

  get moveX(): number {
    return (this.down('KeyD') ? 1 : 0) - (this.down('KeyA') ? 1 : 0);
  }

  get moveY(): number {
    return (this.down('KeyW') ? 1 : 0) - (this.down('KeyS') ? 1 : 0);
  }

  get sprint(): boolean {
    return this.down('ShiftLeft') || this.down('ShiftRight');
  }

  get jumpHeld(): boolean {
    return this.down('Space');
  }

  get slideHeld(): boolean {
    return this.down('ControlLeft') || this.down('ControlRight') || this.down('KeyC');
  }
}

const GAME_CODES = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'Space',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'KeyC',
  'KeyE',
  'KeyR',
]);
