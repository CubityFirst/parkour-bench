export class Input {
  keys = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  sensitivity = 1;
  jumpBuffered = 0; // seconds
  vaultPressed = false;
  restartPressed = false;

  private canvas: HTMLElement;
  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.code;
    this.keys.add(k);
    if (k === 'Space') this.jumpBuffered = 0.12;
    if (k === 'KeyE') this.vaultPressed = true;
    if (k === 'KeyR') this.restartPressed = true;
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };
  private onMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement !== this.canvas) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
  }

  consumeMouse(): { dx: number; dy: number } {
    const r = { dx: this.mouseDX * 0.0022 * this.sensitivity, dy: this.mouseDY * 0.0022 * this.sensitivity };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return r;
  }

  isDown(code: string): boolean { return this.keys.has(code); }

  consumeJumpBuffer(): boolean {
    if (this.jumpBuffered > 0) { this.jumpBuffered = 0; return true; }
    return false;
  }
  consumeVault(): boolean {
    if (this.vaultPressed) { this.vaultPressed = false; return true; }
    return false;
  }
  consumeRestart(): boolean {
    if (this.restartPressed) { this.restartPressed = false; return true; }
    return false;
  }
  tickBuffer(dt: number) {
    if (this.jumpBuffered > 0) this.jumpBuffered = Math.max(0, this.jumpBuffered - dt);
  }
}
