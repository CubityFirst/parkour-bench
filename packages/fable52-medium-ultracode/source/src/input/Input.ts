/**
 * Browser keyboard + mouse input. This is the only player-side module that touches the DOM.
 *
 * Held keys are tracked by `event.code`; presses of jump / slide / interact are latched
 * as edges and handed out exactly once by `sample()`, so a quick tap between two fixed
 * steps is never lost and never counted twice.
 */
import type { InputState } from '../core/types';

const GAME_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'ControlLeft',
  'ControlRight',
  'KeyC',
  'KeyE',
  'KeyR',
]);

/**
 * Keys whose browser default would take the keyboard away from a run in progress: Tab moves
 * focus into the browser UI, Quote and Slash open Firefox's quick find.
 */
const FOCUS_KEYS = new Set(['Tab', 'Quote', 'Slash']);

/** Ignore absurd single-event mouse deltas (browser glitches when the lock engages). */
const MAX_MOUSE_DELTA = 400;

export function createInputState(): InputState {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    interactPressed: false,
  };
}

export interface LookDelta {
  /** Accumulated mouse movement in pixels since the last consume (+x = right, +y = down). */
  x: number;
  y: number;
}

export class Input {
  /** R pressed (restart from checkpoint). */
  onRestart: (() => void) | null = null;
  /** Esc pressed while the pointer is NOT locked (while locked the browser swallows Esc and unlocks). */
  onEscape: (() => void) | null = null;
  /** Pointer lock gained / lost (losing it is how Esc pauses the game). */
  onLockChange: ((locked: boolean) => void) | null = null;
  /** A gameplay key went down (a user gesture: the game may retry a refused pointer lock here). */
  onGameKey: (() => void) | null = null;

  private readonly down = new Set<string>();
  private jumpEdge = false;
  private slideEdge = false;
  private interactEdge = false;
  private lookX = 0;
  private lookY = 0;
  private locked = false;
  private active = false;
  private attached = false;
  private readonly state = createInputState();
  private readonly look: LookDelta = { x: 0, y: 0 };

  /** @param element the element that takes pointer lock (normally the game canvas). */
  constructor(private readonly element: HTMLElement) {}

  get isLocked(): boolean {
    return this.locked;
  }

  /** True while gameplay keys are being accepted (pointer locked, or the game forced it on). */
  get isActive(): boolean {
    return this.locked || this.active;
  }

  /**
   * Lets the game accept gameplay keys even without pointer lock, so a browser that refuses
   * or lacks the lock still gets a playable (keyboard + drag-to-look) game. Turning it off
   * drops every held key.
   */
  setActive(active: boolean): void {
    if (this.active === active) return;
    this.active = active;
    if (!active) this.clear();
  }

  /** Whether this browser can lock the pointer at all. */
  get canLock(): boolean {
    return typeof this.element.requestPointerLock === 'function';
  }

  attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handleLockChange);
    document.addEventListener('pointerlockerror', this.handleLockError);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  dispose(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handleLockChange);
    document.removeEventListener('pointerlockerror', this.handleLockError);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.clear();
  }

  /** Must be called from a user gesture (click / key press). */
  requestLock(): void {
    if (document.pointerLockElement === this.element) return;
    if (typeof this.element.requestPointerLock !== 'function') return;
    try {
      const result = this.element.requestPointerLock() as unknown;
      // Newer browsers return a promise that rejects when the lock is refused.
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => undefined);
      }
    } catch {
      // Refused (e.g. called too soon after an unlock) - the game carries on without the lock.
    }
  }

  exitLock(): void {
    if (document.pointerLockElement === this.element && typeof document.exitPointerLock === 'function') {
      document.exitPointerLock();
    }
  }

  /** Drops every held key, pending edge and pending mouse movement. */
  clear(): void {
    this.down.clear();
    this.jumpEdge = false;
    this.slideEdge = false;
    this.interactEdge = false;
    this.lookX = 0;
    this.lookY = 0;
  }

  /**
   * Input for ONE fixed step. The *Pressed edges are consumed: they are true in the
   * first sample after the key went down and false afterwards. The returned object is reused.
   */
  sample(): InputState {
    const d = this.down;
    const s = this.state;
    const right = d.has('KeyD') || d.has('ArrowRight');
    const left = d.has('KeyA') || d.has('ArrowLeft');
    const forward = d.has('KeyW') || d.has('ArrowUp');
    const back = d.has('KeyS') || d.has('ArrowDown');
    s.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    s.moveZ = (forward ? 1 : 0) - (back ? 1 : 0);
    s.sprint = d.has('ShiftLeft') || d.has('ShiftRight');
    s.jumpHeld = d.has('Space');
    s.slideHeld = d.has('ControlLeft') || d.has('ControlRight') || d.has('KeyC');
    s.jumpPressed = this.jumpEdge;
    s.slidePressed = this.slideEdge;
    s.interactPressed = this.interactEdge;
    this.jumpEdge = false;
    this.slideEdge = false;
    this.interactEdge = false;
    return s;
  }

  /** Mouse movement accumulated since the last call, in pixels. The returned object is reused. */
  consumeLook(): LookDelta {
    this.look.x = this.lookX;
    this.look.y = this.lookY;
    this.lookX = 0;
    this.lookY = 0;
    return this.look;
  }

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'Escape') {
      if (!this.locked && !e.repeat) this.onEscape?.();
      return;
    }
    if (!this.locked && !this.active) return;
    if (e.altKey || e.metaKey) return;
    if (FOCUS_KEYS.has(code)) {
      e.preventDefault();
      return;
    }
    const gameKey = GAME_KEYS.has(code);
    if (gameKey) e.preventDefault();
    if (this.down.has(code)) return;
    if (e.repeat) {
      // Still physically held after the key set was cleared (lock change, resume): count it as
      // held again, but never as a fresh press.
      if (gameKey) this.down.add(code);
      return;
    }
    this.down.add(code);
    if (gameKey) this.onGameKey?.();
    switch (code) {
      case 'Space':
        this.jumpEdge = true;
        break;
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
        this.slideEdge = true;
        break;
      case 'KeyE':
        this.interactEdge = true;
        break;
      case 'KeyR':
        this.onRestart?.();
        break;
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
  };

  private readonly handleMouseMove = (e: MouseEvent): void => {
    // Without the lock (refused / unsupported) the view is turned by dragging with a button held.
    if (!this.locked && !(this.active && e.buttons !== 0)) return;
    const dx = e.movementX || 0;
    const dy = e.movementY || 0;
    if (Math.abs(dx) > MAX_MOUSE_DELTA || Math.abs(dy) > MAX_MOUSE_DELTA) return;
    this.lookX += dx;
    this.lookY += dy;
  };

  private readonly handleLockChange = (): void => {
    const locked = document.pointerLockElement === this.element;
    if (locked === this.locked) return;
    this.locked = locked;
    if (locked) {
      // Gaining the lock keeps the held keys (the player may already be running without it);
      // only the mouse travel from before the lock is dropped.
      this.lookX = 0;
      this.lookY = 0;
    } else {
      this.clear();
    }
    this.onLockChange?.(locked);
  };

  private readonly handleLockError = (): void => {
    if (this.locked) {
      this.locked = false;
      this.clear();
    }
    this.onLockChange?.(false);
  };

  private readonly handleBlur = (): void => {
    this.clear();
  };

  private readonly handleVisibility = (): void => {
    if (document.hidden) this.clear();
  };
}
