import type { MoveIntent } from '../player/PlayerState';

const PREVENT = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** Collects keyboard and mouse input and hands it out one fixed step at a time. */
export class InputManager {
  /** When false, keys are ignored so menus can be used normally. */
  enabled = false;
  onLook: (dx: number, dy: number) => void = () => {};
  onRestart: () => void = () => {};
  onLockChange: (locked: boolean) => void = () => {};

  private readonly held = new Set<string>();
  private jumpPressed = false;
  private slidePressed = false;
  private usePressed = false;
  private readonly abort = new AbortController();

  constructor(private readonly element: HTMLElement) {
    const { signal } = this.abort;
    document.addEventListener('keydown', this.onKeyDown, { signal });
    document.addEventListener('keyup', (e) => this.held.delete(e.code), { signal });
    window.addEventListener('blur', () => this.clear(), { signal });
    document.addEventListener(
      'mousemove',
      (e) => {
        if (!this.enabled || !this.locked) return;
        // Some browsers report an enormous delta right after the pointer locks.
        if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return;
        this.onLook(e.movementX, e.movementY);
      },
      { signal },
    );
    document.addEventListener('pointerlockchange', () => this.onLockChange(this.locked), { signal });
    element.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  /** Resolves to whether the pointer is now locked. Browsers may refuse briefly after Esc. */
  async lock(): Promise<boolean> {
    if (this.locked) return true;
    try {
      await this.element.requestPointerLock({ unadjustedMovement: true });
    } catch {
      try {
        await this.element.requestPointerLock();
      } catch {
        return false;
      }
    }
    // Older browsers return nothing and report through the event instead.
    if (!this.locked) await new Promise((resolve) => setTimeout(resolve, 150));
    return this.locked;
  }

  unlock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  clear(): void {
    this.held.clear();
    this.jumpPressed = this.slidePressed = this.usePressed = false;
  }

  /** Reads the current intent; one-shot presses are consumed. */
  consume(yaw: number): MoveIntent {
    const down = (...codes: string[]) => codes.some((c) => this.held.has(c));
    const intent: MoveIntent = {
      forward: Number(down('KeyW', 'ArrowUp')) - Number(down('KeyS', 'ArrowDown')),
      strafe: Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft')),
      sprint: down('ShiftLeft', 'ShiftRight'),
      jumpHeld: down('Space'),
      jumpPressed: this.jumpPressed,
      slideHeld: down('ControlLeft', 'ControlRight', 'KeyC'),
      slidePressed: this.slidePressed,
      usePressed: this.usePressed,
      yaw,
    };
    this.jumpPressed = this.slidePressed = this.usePressed = false;
    return intent;
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return;
    // Ctrl is a movement key here, so swallow browser shortcuts it would trigger.
    if (PREVENT.has(e.code) || e.ctrlKey) e.preventDefault();
    if (e.repeat) return;
    this.held.add(e.code);
    if (e.code === 'Space') this.jumpPressed = true;
    else if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') this.slidePressed = true;
    else if (e.code === 'KeyE') this.usePressed = true;
    else if (e.code === 'KeyR') this.onRestart();
  };

  dispose(): void {
    this.abort.abort();
  }
}
