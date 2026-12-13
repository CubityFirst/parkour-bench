/**
 * Input - keyboard, mouse look and Pointer Lock.
 *
 * Keyboard state is sampled once per rendered frame via poll(). "Pressed" edges are latched
 * until a fixed physics step actually consumes them (consumeEdges), so a tap that happens
 * between two physics steps - or on a frame that runs zero steps at high refresh rates - is
 * never lost, and a frame that runs several steps never fires the same press twice.
 */
import type { InputSnapshot } from '../types';

const MAX_LOOK_DELTA = 400; // ignore the occasional bogus giant mouse delta some browsers emit

export class Input {
  /** Fired when pointer lock is gained / lost. */
  onLockChange: ((locked: boolean) => void) | null = null;
  /** Fired when the browser refuses a pointer-lock request. */
  onLockError: (() => void) | null = null;
  /** Fired on the R key (restart from checkpoint). */
  onRestartKey: (() => void) | null = null;

  locked = false;
  /**
   * Gameplay keys (and R) are only processed while enabled - the game turns this on while a run
   * is active, so menus keep their normal keyboard behaviour (Space / Enter on buttons ...).
   */
  enabled = false;
  /**
   * Fallback for browsers that refuse pointer lock (e.g. Chrome's ~1 s cool-down after Esc):
   * mouse movement is still used for looking, so the game stays playable until the next click
   * re-acquires the lock.
   */
  unlockedLook = false;
  /** When set, poll() returns this instead of real input (used by the headless test harness). */
  sim: Partial<InputSnapshot> | null = null;

  private readonly held = new Set<string>();
  private jumpEdge = false;
  private slideEdge = false;
  private vaultEdge = false;
  private lookX = 0;
  private lookY = 0;
  private attached = false;

  constructor(private readonly target: HTMLElement) {}

  attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onLockChanged);
    document.addEventListener('pointerlockerror', this.onLockFailed);
    document.addEventListener('contextmenu', this.onContextMenu);
  }

  detach(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onLockChanged);
    document.removeEventListener('pointerlockerror', this.onLockFailed);
    document.removeEventListener('contextmenu', this.onContextMenu);
    if (document.pointerLockElement === this.target) document.exitPointerLock();
  }

  /** Ask for pointer lock (must run inside a user gesture such as a click). */
  requestLock(): void {
    const el = this.target as HTMLElement & {
      requestPointerLock(options?: { unadjustedMovement?: boolean }): Promise<void> | void;
    };
    const plain = () => {
      try {
        void el.requestPointerLock();
      } catch {
        this.onLockError?.();
      }
    };
    try {
      // Raw (unaccelerated) mouse movement where supported, plain lock otherwise.
      const p = el.requestPointerLock({ unadjustedMovement: true });
      if (p && typeof p.catch === 'function') p.catch(plain);
    } catch {
      plain();
    }
  }

  exitLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Releases every held key and pending edge (call when the game pauses / loses focus). */
  clear(): void {
    this.held.clear();
    this.jumpEdge = false;
    this.slideEdge = false;
    this.vaultEdge = false;
    this.lookX = 0;
    this.lookY = 0;
  }

  /** Accumulated mouse movement since the last call (pixels). */
  consumeLook(out: { x: number; y: number }): void {
    out.x = this.lookX;
    out.y = this.lookY;
    this.lookX = 0;
    this.lookY = 0;
  }

  poll(): InputSnapshot {
    if (this.sim) {
      const s = this.sim;
      return {
        moveX: s.moveX ?? 0,
        moveY: s.moveY ?? 0,
        sprint: s.sprint ?? false,
        jumpHeld: s.jumpHeld ?? false,
        slideHeld: s.slideHeld ?? false,
        jumpPressed: s.jumpPressed ?? false,
        slidePressed: s.slidePressed ?? false,
        vaultPressed: s.vaultPressed ?? false,
      };
    }
    const h = this.held;
    const right = h.has('KeyD') || h.has('ArrowRight') ? 1 : 0;
    const left = h.has('KeyA') || h.has('ArrowLeft') ? 1 : 0;
    const fwd = h.has('KeyW') || h.has('ArrowUp') ? 1 : 0;
    const back = h.has('KeyS') || h.has('ArrowDown') ? 1 : 0;
    return {
      moveX: right - left,
      moveY: fwd - back,
      sprint: h.has('ShiftLeft') || h.has('ShiftRight'),
      jumpHeld: h.has('Space'),
      slideHeld: h.has('ControlLeft') || h.has('ControlRight') || h.has('KeyC'),
      jumpPressed: this.jumpEdge,
      slidePressed: this.slideEdge,
      vaultPressed: this.vaultEdge,
    };
  }

  /** Called after the first physics step of a frame has seen the edge flags. */
  consumeEdges(): void {
    this.jumpEdge = false;
    this.slideEdge = false;
    this.vaultEdge = false;
  }

  /* ---------------------------------------------------------------------- */

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return; // menus handle their own keys
    const code = e.code;
    if (isGameKey(code)) e.preventDefault();
    if (e.repeat) return;
    this.held.add(code);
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
        this.vaultEdge = true;
        break;
      case 'KeyR':
        this.onRestartKey?.();
        break;
      default:
        break;
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private readonly onBlur = (): void => {
    this.clear();
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || (!this.locked && !this.unlockedLook)) return;
    if (Math.abs(e.movementX) > MAX_LOOK_DELTA || Math.abs(e.movementY) > MAX_LOOK_DELTA) return;
    this.lookX += e.movementX;
    this.lookY += e.movementY;
  };

  private readonly onLockChanged = (): void => {
    this.locked = document.pointerLockElement === this.target;
    if (this.locked) this.unlockedLook = false;
    else this.clear();
    this.onLockChange?.(this.locked);
  };

  private readonly onLockFailed = (): void => {
    this.onLockError?.();
  };

  private readonly onContextMenu = (e: Event): void => {
    if (this.locked) e.preventDefault();
  };
}

function isGameKey(code: string): boolean {
  switch (code) {
    case 'Space':
    case 'KeyW':
    case 'KeyA':
    case 'KeyS':
    case 'KeyD':
    case 'KeyE':
    case 'KeyC':
    case 'KeyR':
    case 'ShiftLeft':
    case 'ShiftRight':
    case 'ControlLeft':
    case 'ControlRight':
    case 'ArrowUp':
    case 'ArrowDown':
    case 'ArrowLeft':
    case 'ArrowRight':
    case 'Tab':
      return true;
    default:
      return false;
  }
}
