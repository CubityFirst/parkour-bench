/**
 * Keyboard + mouse input with pointer lock.
 *
 * Held state is polled by the fixed-step movement code; one-shot presses are
 * exposed as small "buffer" timers so a press is never lost between two
 * physics steps (used for jump buffering, vault, slide).
 */

export type ActionName =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'sprint'
  | 'jump'
  | 'slide'
  | 'vault'
  | 'restart';

const BINDINGS: Record<ActionName, string[]> = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  slide: ['ControlLeft', 'ControlRight', 'KeyC'],
  vault: ['KeyE'],
  restart: ['KeyR'],
};

/** Codes we swallow so the browser does not scroll / search while playing. */
const SWALLOW = new Set([
  'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Slash', 'KeyQ',
]);

export class Input {
  private readonly held = new Set<string>();
  private readonly actionHeld = new Set<ActionName>();
  /** code -> action lookup built once from BINDINGS */
  private readonly lookup = new Map<string, ActionName>();

  /** Accumulated, unconsumed mouse movement (radians-worth of raw pixels). */
  mouseDX = 0;
  mouseDY = 0;

  /** Press buffers in seconds; > 0 means "pressed very recently". */
  private readonly buffers: Record<ActionName, number> = {
    forward: 0, back: 0, left: 0, right: 0, sprint: 0, jump: 0, slide: 0, vault: 0, restart: 0,
  };

  locked = false;
  enabled = false;

  onPause: (() => void) | null = null;
  onLockChange: ((locked: boolean) => void) | null = null;
  onRestart: (() => void) | null = null;

  constructor(private readonly element: HTMLElement) {
    for (const [action, codes] of Object.entries(BINDINGS) as [ActionName, string[]][]) {
      for (const code of codes) this.lookup.set(code, action);
    }

    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) {
      if (SWALLOW.has(e.code) && this.locked) e.preventDefault();
      return;
    }
    if (e.code === 'Escape') {
      // The browser exits pointer lock itself; `pointerlockchange` drives the pause.
      this.onPause?.();
      return;
    }
    if (SWALLOW.has(e.code) && this.locked) e.preventDefault();

    this.held.add(e.code);
    const action = this.lookup.get(e.code);
    if (action) {
      this.actionHeld.add(action);
      this.buffers[action] = BUFFER_TIME;
      if (action === 'restart' && this.enabled) this.onRestart?.();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
    const action = this.lookup.get(e.code);
    if (!action) return;
    // Only clear the action if no other bound key for it is still down.
    const stillDown = BINDINGS[action].some((code) => this.held.has(code));
    if (!stillDown) this.actionHeld.delete(action);
  };

  private onBlur = (): void => {
    this.held.clear();
    this.actionHeld.clear();
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.locked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.element;
    if (locked === this.locked) return;
    this.locked = locked;
    if (!locked) {
      this.held.clear();
      this.actionHeld.clear();
    }
    this.onLockChange?.(locked);
  };

  requestLock(): void {
    // Chrome throws if a lock is requested too soon after an un-lock; ignore.
    const p = this.element.requestPointerLock() as unknown as Promise<void> | undefined;
    if (p && typeof p.catch === 'function') p.catch(() => undefined);
  }

  releaseLock(): void {
    if (document.pointerLockElement === this.element) document.exitPointerLock();
  }

  isDown(action: ActionName): boolean {
    return this.enabled && this.actionHeld.has(action);
  }

  /** True if the action was pressed within the buffer window; does not consume it. */
  buffered(action: ActionName): boolean {
    return this.enabled && this.buffers[action] > 0;
  }

  /** True once per press — clears the buffer. */
  consume(action: ActionName): boolean {
    if (!this.enabled || this.buffers[action] <= 0) return false;
    this.buffers[action] = 0;
    return true;
  }

  clearBuffer(action: ActionName): void {
    this.buffers[action] = 0;
  }

  /** Decay the press buffers. Called once per fixed step. */
  tick(dt: number): void {
    for (const key of Object.keys(this.buffers) as ActionName[]) {
      if (this.buffers[key] > 0) this.buffers[key] = Math.max(0, this.buffers[key] - dt);
    }
  }

  /** Returns and clears the accumulated mouse delta. */
  takeMouseDelta(out: { x: number; y: number }): void {
    out.x = this.mouseDX;
    out.y = this.mouseDY;
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  /** Wipe every transient state — used on respawn and when leaving a menu. */
  reset(): void {
    this.mouseDX = 0;
    this.mouseDY = 0;
    for (const key of Object.keys(this.buffers) as ActionName[]) this.buffers[key] = 0;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
  }
}

/** How long a press stays "fresh" (seconds). Doubles as the jump buffer window. */
const BUFFER_TIME = 0.16;
