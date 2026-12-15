/**
 * Keyboard + mouse input with pointer lock.
 *
 * Held keys are tracked by `KeyboardEvent.code` (layout independent). One-shot presses
 * (jump, slide, vault) are latched until the next physics step consumes them, so a
 * press can never fall between two fixed steps, whatever the frame rate.
 * Mouse movement accumulates between rendered frames and is consumed by the camera.
 */
import type { InputFrame } from '../player/PlayerController';

type Action = 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide' | 'vault' | 'restart';

const BINDINGS: Record<string, Action> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Space: 'jump',
  KeyC: 'slide',
  ControlLeft: 'slide',
  ControlRight: 'slide',
  KeyE: 'vault',
  KeyR: 'restart',
};

/**
 * Browser zoom shortcuts with Ctrl (the slide key): -, = / + and 0, on the main row or the keypad.
 * Matched by key as well as by code, because on some layouts + sits on another physical key.
 */
const ZOOM_KEYS = new Set(['-', '_', '=', '+', '0']);
const ZOOM_CODES = new Set(['Minus', 'Equal', 'Digit0', 'NumpadAdd', 'NumpadSubtract', 'Numpad0']);

export class Input {
  /** When false, key events are ignored (menus) and nothing is prevented. */
  enabled = false;
  /** Called on R (restart from checkpoint). */
  onRestart: (() => void) | null = null;
  /** Called on Escape when pointer lock is NOT active (fallback pause). */
  onEscape: (() => void) | null = null;
  /** Called whenever pointer lock is gained or lost. */
  onPointerLockChange: ((locked: boolean) => void) | null = null;

  private readonly held = new Set<Action>();
  private readonly latched = new Set<Action>();
  private mouseDX = 0;
  private mouseDY = 0;
  private skipNextMouse = false;
  private lockRequestedAt = -1;

  constructor(private readonly target: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown, { capture: true });
    window.addEventListener('keyup', this.onKeyUp, { capture: true });
    window.addEventListener('blur', this.releaseAll);
    window.addEventListener('wheel', this.onWheel, { capture: true, passive: false });
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('pointerlockerror', this.onLockError);
  }

  get pointerLocked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /**
   * Requests pointer lock (must be called from a user gesture). Uses raw mouse input
   * where supported and falls back gracefully. Resolves true when locked.
   */
  requestPointerLock(): Promise<boolean> {
    if (this.pointerLocked) return Promise.resolve(true);
    this.lockRequestedAt = performance.now();
    const el = this.target as HTMLElement & {
      requestPointerLock(options?: { unadjustedMovement?: boolean }): Promise<void> | void;
    };
    const plain = (): Promise<boolean> => {
      try {
        const r = el.requestPointerLock();
        return r instanceof Promise ? r.then(() => true, () => false) : Promise.resolve(true);
      } catch {
        return Promise.resolve(false);
      }
    };
    try {
      const r = el.requestPointerLock({ unadjustedMovement: true });
      if (r instanceof Promise) return r.then(() => true, () => plain());
      return Promise.resolve(true);
    } catch {
      return plain();
    }
  }

  exitPointerLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Accumulated mouse movement since the last call (pixels). */
  consumeMouse(out: { dx: number; dy: number }): void {
    out.dx = this.mouseDX;
    out.dy = this.mouseDY;
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  /** Fills `out` for one physics step and consumes the latched presses. */
  sample(out: InputFrame, yaw: number, pitch: number): void {
    out.moveZ = (this.held.has('forward') ? 1 : 0) - (this.held.has('back') ? 1 : 0);
    out.moveX = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    out.sprint = this.held.has('sprint');
    out.jumpHeld = this.held.has('jump');
    out.slideHeld = this.held.has('slide');
    out.jumpPressed = this.latched.has('jump');
    out.slidePressed = this.latched.has('slide');
    out.vaultPressed = this.latched.has('vault');
    out.yaw = yaw;
    out.pitch = pitch;
    this.latched.clear();
  }

  /** Drops one-shot presses and mouse motion but keeps keys that are still held (respawn). */
  clearPresses(): void {
    this.latched.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  /** Drops all held keys and pending presses (pause, blur). */
  readonly releaseAll = (): void => {
    this.held.clear();
    this.latched.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  };

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown, { capture: true });
    window.removeEventListener('keyup', this.onKeyUp, { capture: true });
    window.removeEventListener('blur', this.releaseAll);
    window.removeEventListener('wheel', this.onWheel, { capture: true });
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    document.removeEventListener('pointerlockerror', this.onLockError);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return;
    if (e.code === 'Escape') {
      if (!this.pointerLocked) this.onEscape?.();
      return;
    }
    // Tab (next to Shift) would move focus off the page: the window blurs, every held key is
    // dropped and the pointer lock ends.
    if (e.code === 'Tab') {
      e.preventDefault();
      return;
    }
    // Ctrl (sliding) plus a zoom key would zoom the page mid-run, resizing the canvas (see onWheel).
    if (e.ctrlKey && (ZOOM_KEYS.has(e.key) || ZOOM_CODES.has(e.code))) {
      e.preventDefault();
      return;
    }
    const action = BINDINGS[e.code];
    if (!action) return;
    // Keep the page from scrolling / browser shortcuts (Ctrl+S, Ctrl+D, Ctrl+R...) from firing mid-run.
    e.preventDefault();
    if (action === 'restart') {
      if (!e.repeat) this.onRestart?.();
      return;
    }
    // Auto-repeat re-holds a key that is still down after its state was dropped (blur, pause
    // and resume), but never repeats a one-shot press.
    this.held.add(action);
    if (!e.repeat && (action === 'jump' || action === 'slide' || action === 'vault')) this.latched.add(action);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    const action = BINDINGS[e.code];
    if (!action) return;
    this.held.delete(action);
    if (this.enabled) e.preventDefault();
  };

  /** Ctrl is the slide key: Ctrl + mouse wheel (or a trackpad pinch) mid-run would zoom the page. */
  private readonly onWheel = (e: WheelEvent): void => {
    if (this.enabled && e.ctrlKey) e.preventDefault();
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || !this.pointerLocked) return;
    // Some browsers report one huge bogus delta right after locking.
    if (this.skipNextMouse) {
      this.skipNextMouse = false;
      if (Math.abs(e.movementX) > 200 || Math.abs(e.movementY) > 200) return;
    }
    if (Math.abs(e.movementX) > 1500 || Math.abs(e.movementY) > 1500) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private readonly onLockChange = (): void => {
    const locked = this.pointerLocked;
    if (locked) this.skipNextMouse = true;
    else this.releaseAll();
    this.onPointerLockChange?.(locked);
  };

  private readonly onLockError = (): void => {
    if (this.lockRequestedAt >= 0) this.onPointerLockChange?.(this.pointerLocked);
  };
}
