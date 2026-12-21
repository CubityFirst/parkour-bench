/** Keyboard, mouse look and pointer lock. Produces InputState for the physics. */
import type { InputState } from '../player/PlayerController';

export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  /** Mouse look and movement are only read while enabled. */
  enabled = false;
  private keys = new Set<string>();
  private jumpEdge = false;
  private crouchEdge = false;
  private actionEdge = false;
  onRestart: () => void = () => {};
  onEscape: () => void = () => {};
  onLockChange: (locked: boolean) => void = () => {};

  constructor(private element: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') { if (!e.repeat) this.onEscape(); return; }
      if (!this.enabled) return;
      // Stop the browser acting on game keys (scrolling, Ctrl+S, Ctrl+D ...).
      if (/^(Key[WASDCERF]|Space|Control|Shift|Arrow)/.test(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') this.jumpEdge = true;
      if (e.code === 'KeyC' || e.code.startsWith('Control')) this.crouchEdge = true;
      if (e.code === 'KeyE') this.actionEdge = true;
      if (e.code === 'KeyR') this.onRestart();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('mousemove', (e) => {
      if (!this.enabled || !this.locked) return;
      // Discard the occasional huge spike some browsers report on lock.
      if (Math.abs(e.movementX) > 600 || Math.abs(e.movementY) > 600) return;
      const s = 0.0022 * this.sensitivity;
      this.yaw -= e.movementX * s;
      this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * s));
    });
    document.addEventListener('pointerlockchange', () => this.onLockChange(this.locked));
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  lock(): void {
    try {
      // Browsers reject a re-lock made too soon after Esc; the HUD then asks for a click.
      const result = this.element.requestPointerLock() as unknown as Promise<void> | undefined;
      result?.catch(() => {});
    } catch { /* unsupported */ }
  }

  unlock(): void {
    if (this.locked) document.exitPointerLock();
  }

  clear(): void {
    this.keys.clear();
    this.jumpEdge = this.crouchEdge = this.actionEdge = false;
  }

  private down(...codes: string[]): number {
    return codes.some((c) => this.keys.has(c)) ? 1 : 0;
  }

  get strafe(): number {
    return this.down('KeyD', 'ArrowRight') - this.down('KeyA', 'ArrowLeft');
  }

  read(): InputState {
    return {
      forward: this.down('KeyW', 'ArrowUp') - this.down('KeyS', 'ArrowDown'),
      right: this.strafe,
      sprint: this.down('ShiftLeft', 'ShiftRight') === 1,
      jumpHeld: this.down('Space') === 1,
      jumpPressed: this.jumpEdge,
      crouchHeld: this.down('KeyC', 'ControlLeft', 'ControlRight') === 1,
      crouchPressed: this.crouchEdge,
      actionPressed: this.actionEdge,
      yaw: this.yaw,
    };
  }

  /** Call after a physics step has seen the one-shot presses. */
  consume(): void {
    this.jumpEdge = this.crouchEdge = this.actionEdge = false;
  }
}
