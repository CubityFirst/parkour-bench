import type { PlayerInput } from '../player/PlayerState';

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR', 'Tab',
]);

/** Keyboard, mouse and pointer lock. Key presses are latched until a simulation step reads them. */
export class Input {
  onLook: (dx: number, dy: number) => void = () => {};
  onLockChange: (locked: boolean) => void = () => {};
  onRestart: () => void = () => {};
  onEscape: () => void = () => {};
  /** True while the game should swallow browser shortcuts on its keys. */
  active = false;

  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private lockTries = 0;
  private lockTimer = 0;

  constructor(private readonly element: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !e.repeat) this.onEscape();
      if (!this.active || !GAME_KEYS.has(e.code)) return;
      e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.add(e.code);
      if (e.code === 'KeyR') this.onRestart();
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('mousemove', (e) => {
      if (!this.locked || !this.active) return;
      // Browsers occasionally report one absurd delta right after locking.
      if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return;
      this.onLook(e.movementX, e.movementY);
    });
    document.addEventListener('pointerlockchange', () => {
      if (this.locked) this.cancelLock();
      this.onLockChange(this.locked);
    });
    document.addEventListener('pointerlockerror', () => this.retryLock());
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  /** Requests the mouse. Browsers refuse for about a second after Esc, so refusals are retried. */
  lock(): void {
    this.cancelLock();
    this.lockTries = 8;
    this.tryLock();
  }

  unlock(): void {
    this.cancelLock();
    if (this.locked) document.exitPointerLock();
  }

  private cancelLock(): void {
    window.clearTimeout(this.lockTimer);
    this.lockTries = 0;
  }

  private tryLock(): void {
    const result = this.element.requestPointerLock() as Promise<void> | undefined;
    result?.catch(() => this.retryLock());
  }

  private retryLock(): void {
    if (this.lockTries <= 0 || this.locked) return;
    this.lockTries--;
    window.clearTimeout(this.lockTimer);
    this.lockTimer = window.setTimeout(() => this.tryLock(), 250);
  }

  clear(): void {
    this.held.clear();
    this.pressed.clear();
  }

  private any(set: Set<string>, ...codes: string[]): boolean {
    return codes.some((c) => set.has(c));
  }

  get strafe(): number {
    return Number(this.any(this.held, 'KeyD', 'ArrowRight')) - Number(this.any(this.held, 'KeyA', 'ArrowLeft'));
  }

  /** Reads the state for one fixed step and consumes the latched presses. */
  sample(yaw: number): PlayerInput {
    const input: PlayerInput = {
      yaw,
      strafe: this.strafe,
      forward: Number(this.any(this.held, 'KeyW', 'ArrowUp')) - Number(this.any(this.held, 'KeyS', 'ArrowDown')),
      sprint: this.any(this.held, 'ShiftLeft', 'ShiftRight'),
      jumpHeld: this.held.has('Space'),
      jumpPressed: this.pressed.has('Space'),
      slideHeld: this.any(this.held, 'ControlLeft', 'ControlRight', 'KeyC'),
      slidePressed: this.any(this.pressed, 'ControlLeft', 'ControlRight', 'KeyC'),
      vaultPressed: this.pressed.has('KeyE'),
    };
    this.pressed.clear();
    return input;
  }
}
