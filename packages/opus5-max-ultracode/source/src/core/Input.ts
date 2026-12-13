/**
 * ROOFTOP FLOW - keyboard + mouse input.
 *
 * The renderer and the fixed-step simulation run at different rates, so input is
 * accumulated by the DOM listeners here and sampled with `consume()` once per
 * fixed step:
 *
 *  - Held keys are level-triggered: true for as long as the key is physically
 *    down, keyed by `event.code` so the layout (QWERTY/AZERTY/Dvorak) is
 *    irrelevant.
 *  - jump / slide / interact are edge-triggered and **latched**. A press that
 *    happens and is released inside one rendered frame still produces exactly
 *    one `*Pressed` step, and a single press is never seen by two steps - which
 *    matters because one rendered frame can run up to MAX_STEPS_PER_FRAME
 *    physics steps.
 *  - Mouse movement is summed in pixels and handed over in one lump, so look
 *    input is neither lost nor applied twice when the frame rate varies.
 *
 * Key map: KeyW/ArrowUp forward, KeyS/ArrowDown back, KeyA/ArrowLeft left,
 * KeyD/ArrowRight right, Space jump, ShiftLeft/ShiftRight sprint,
 * ControlLeft/ControlRight/KeyC slide, KeyE interact, KeyR restart at the last
 * checkpoint, Escape pause.
 *
 * This module deliberately never calls `requestFullscreen()` or
 * `navigator.keyboard.lock()`: the headless tests disable both.
 */

import type { InputState } from './Types.ts';

/** Keys whose browser default would scroll the page or move focus mid-run. */
const PREVENT_DEFAULT_CODES = new Set<string>([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Tab',
]);

/** Text fields keep their native key handling (the settings sliders use arrows). */
function isEditableTarget(target: EventTarget | null): boolean {
  if (target === null || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

function clearInputState(out: InputState): void {
  out.forward = false;
  out.back = false;
  out.left = false;
  out.right = false;
  out.jump = false;
  out.jumpPressed = false;
  out.sprint = false;
  out.slide = false;
  out.slidePressed = false;
  out.interact = false;
  out.interactPressed = false;
  out.lookX = 0;
  out.lookY = 0;
}

/** Copy an override provider's state into `out`, hardening every field. */
function copyInputState(src: InputState, out: InputState): void {
  out.forward = src.forward === true;
  out.back = src.back === true;
  out.left = src.left === true;
  out.right = src.right === true;
  out.jump = src.jump === true;
  out.jumpPressed = src.jumpPressed === true;
  out.sprint = src.sprint === true;
  out.slide = src.slide === true;
  out.slidePressed = src.slidePressed === true;
  out.interact = src.interact === true;
  out.interactPressed = src.interactPressed === true;
  out.lookX = Number.isFinite(src.lookX) ? src.lookX : 0;
  out.lookY = Number.isFinite(src.lookY) ? src.lookY : 0;
}

export class Input {
  /** Fired whenever pointer lock is gained or lost (including by Escape). */
  onLockChange: ((locked: boolean) => void) | null = null;
  /**
   * Fired when a pointer-lock request is refused (most often Chrome's ~1.25 s
   * cooldown right after the player pressed Escape). Without this the caller
   * cannot tell "locked" from "asked and was turned down", and the run carries
   * on with dead mouse-look.
   */
  onLockFailed: (() => void) | null = null;
  onPauseKey: (() => void) | null = null;
  onRestartKey: (() => void) | null = null;

  private readonly target: HTMLCanvasElement;
  /** Every physically held `event.code`. */
  private readonly held: Set<string> = new Set<string>();
  private enabled: boolean = true;
  private overrideProvider: (() => InputState) | null = null;
  private jumpLatch: boolean = false;
  private slideLatch: boolean = false;
  private interactLatch: boolean = false;
  private lookAccumX: number = 0;
  private lookAccumY: number = 0;
  /** Mirror of the lock state, so onLockChange only fires on real transitions. */
  private lockedFlag: boolean = false;
  private disposed: boolean = false;

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    // Escape works even while gameplay input is disabled so the pause menu can
    // be toggled back off from the keyboard. Never prevented: the browser also
    // uses it to drop pointer lock.
    if (code === 'Escape') {
      if (this.onPauseKey !== null) this.onPauseKey();
      return;
    }

    if (!this.enabled) return;

    if (PREVENT_DEFAULT_CODES.has(code) && !isEditableTarget(e.target)) {
      e.preventDefault();
    }

    const wasHeld = this.held.has(code);
    this.held.add(code);
    // Auto-repeat and duplicate downs must not re-arm an edge flag.
    if (e.repeat || wasHeld) return;

    if (code === 'Space') {
      this.jumpLatch = true;
    } else if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
      this.slideLatch = true;
    } else if (code === 'KeyE') {
      this.interactLatch = true;
    } else if (code === 'KeyR') {
      if (this.onRestartKey !== null) this.onRestartKey();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    if (this.enabled && PREVENT_DEFAULT_CODES.has(e.code) && !isEditableTarget(e.target)) {
      e.preventDefault();
    }
    // Always release, even while disabled, so nothing can stick down.
    this.held.delete(e.code);
  };

  private readonly handleMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || !this.isLocked()) return;
    const dx = e.movementX;
    const dy = e.movementY;
    if (Number.isFinite(dx)) this.lookAccumX += dx;
    if (Number.isFinite(dy)) this.lookAccumY += dy;
  };

  private readonly handlePointerLockChange = (): void => {
    this.syncLock();
  };

  private readonly handlePointerLockError = (): void => {
    this.releaseAll();
    this.syncLock();
    // syncLock only reports a CHANGE; a refused request leaves the flag already
    // false, so the failure has to be announced separately.
    if (this.onLockFailed !== null) this.onLockFailed();
  };

  /** Alt-tabbing away mid-sprint must not come back still sprinting. */
  private readonly handleBlur = (): void => {
    this.releaseAll();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') this.releaseAll();
  };

  private readonly handleContextMenu = (e: Event): void => {
    // Scoped to the canvas only - the menus and the rest of the page keep their
    // native context menu.
    e.preventDefault();
  };

  constructor(target: HTMLCanvasElement) {
    this.target = target;
    this.lockedFlag = document.pointerLockElement === target;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
    document.addEventListener('mousemove', this.handleMouseMove, { passive: true });
    target.addEventListener('contextmenu', this.handleContextMenu);
  }

  /** Sample and clear edge flags + accumulated look deltas. */
  consume(out: InputState): InputState {
    const provider = this.overrideProvider;
    if (provider !== null) {
      copyInputState(provider(), out);
      // Hardware presses captured while the autopilot drives must not leak into
      // the game when the override is removed.
      this.clearEdges();
      return out;
    }

    if (!this.enabled) {
      clearInputState(out);
      return out;
    }

    const held = this.held;
    out.forward = held.has('KeyW') || held.has('ArrowUp');
    out.back = held.has('KeyS') || held.has('ArrowDown');
    out.left = held.has('KeyA') || held.has('ArrowLeft');
    out.right = held.has('KeyD') || held.has('ArrowRight');
    out.jump = held.has('Space');
    out.sprint = held.has('ShiftLeft') || held.has('ShiftRight');
    out.slide = held.has('ControlLeft') || held.has('ControlRight') || held.has('KeyC');
    out.interact = held.has('KeyE');

    out.jumpPressed = this.jumpLatch;
    out.slidePressed = this.slideLatch;
    out.interactPressed = this.interactLatch;
    out.lookX = this.lookAccumX;
    out.lookY = this.lookAccumY;

    // Edges belong to exactly one step; the look delta has now been handed over.
    this.clearEdges();
    return out;
  }

  /** Gate real hardware input (menus call this with false). */
  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    // Never carry a held key or a stale press across the boundary.
    this.releaseAll();
  }

  /** When set, consume() returns this instead of real input (autopilot/tests). */
  setOverride(provider: (() => InputState) | null): void {
    this.overrideProvider = provider;
    // Held keys stay (they reflect physical reality when control comes back),
    // but a half-consumed press or look delta would be a phantom input.
    this.clearEdges();
  }

  requestLock(): void {
    if (this.disposed || this.isLocked()) return;
    try {
      const pending = this.target.requestPointerLock() as Promise<void> | undefined;
      if (pending !== undefined && typeof pending.catch === 'function') {
        pending.catch(() => {
          // The browser refused the lock (Escape cooldown, missing gesture).
          if (!this.disposed && this.onLockFailed !== null) this.onLockFailed();
        });
      }
    } catch {
      /* Older browsers throw synchronously instead of rejecting. */
      if (this.onLockFailed !== null) this.onLockFailed();
    }
  }

  exitLock(): void {
    try {
      if (this.isLocked()) document.exitPointerLock();
    } catch {
      /* Already released, or the document is gone. */
    }
  }

  get locked(): boolean {
    return this.isLocked();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    document.removeEventListener('mousemove', this.handleMouseMove);
    this.target.removeEventListener('contextmenu', this.handleContextMenu);

    this.releaseAll();
    this.overrideProvider = null;
    this.onLockChange = null;
    this.onLockFailed = null;
    this.onPauseKey = null;
    this.onRestartKey = null;
  }

  private isLocked(): boolean {
    return document.pointerLockElement === this.target;
  }

  private syncLock(): void {
    const nowLocked = this.isLocked();
    if (nowLocked === this.lockedFlag) return;
    this.lockedFlag = nowLocked;
    // Losing the lock means the player is no longer driving: drop everything.
    if (!nowLocked) this.releaseAll();
    if (this.onLockChange !== null) this.onLockChange(nowLocked);
  }

  private clearEdges(): void {
    this.jumpLatch = false;
    this.slideLatch = false;
    this.interactLatch = false;
    this.lookAccumX = 0;
    this.lookAccumY = 0;
  }

  private releaseAll(): void {
    this.held.clear();
    this.clearEdges();
  }
}

export function createInputState(): InputState {
  return {
    forward: false,
    back: false,
    left: false,
    right: false,
    jump: false,
    jumpPressed: false,
    sprint: false,
    slide: false,
    slidePressed: false,
    interact: false,
    interactPressed: false,
    lookX: 0,
    lookY: 0,
  };
}
