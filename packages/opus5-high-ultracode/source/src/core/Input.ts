/**
 * Keyboard + mouse input.
 *
 * Deliberately conservative about what it touches in the browser:
 *  - it never requests fullscreen
 *  - it never uses the Keyboard Lock API
 *  - pointer lock is only requested from a real user gesture
 *
 * That keeps the game well behaved for automated head-less testing while
 * leaving normal controls completely intact for a human player.
 */

export type ActionName =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'jump'
  | 'sprint'
  | 'slide'
  | 'vault'
  | 'restart';

const KEY_MAP: Record<string, ActionName> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'jump',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  ControlLeft: 'slide',
  ControlRight: 'slide',
  KeyC: 'slide',
  KeyE: 'vault',
  KeyR: 'restart',
};

export class Input {
  /** Held state for every action. */
  private down = new Set<ActionName>();
  /** Actions that transitioned to "down" since the last `endFrame()`. */
  private pressed = new Set<ActionName>();
  /** Actions that transitioned to "up" since the last `endFrame()`. */
  private released = new Set<ActionName>();

  mouseDX = 0;
  mouseDY = 0;

  pointerLocked = false;
  /** Raised when Escape is pressed or pointer lock is lost. */
  onPause: (() => void) | null = null;
  onPointerLockChange: ((locked: boolean) => void) | null = null;

  private element: HTMLElement;
  private enabled = true;
  private boundKeyDown = (e: KeyboardEvent) => this.handleKey(e, true);
  private boundKeyUp = (e: KeyboardEvent) => this.handleKey(e, false);
  private boundMouseMove = (e: MouseEvent) => this.handleMouse(e);
  private boundLockChange = () => this.handleLockChange();
  private boundBlur = () => this.releaseAll();

  constructor(element: HTMLElement) {
    this.element = element;
    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    document.addEventListener('pointerlockchange', this.boundLockChange);
    window.addEventListener('blur', this.boundBlur);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    document.removeEventListener('pointerlockchange', this.boundLockChange);
    window.removeEventListener('blur', this.boundBlur);
  }

  /** Suspends movement input (used while a menu is open). */
  setEnabled(v: boolean): void {
    if (this.enabled === v) return;
    this.enabled = v;
    if (!v) this.releaseAll();
  }

  private handleKey(e: KeyboardEvent, isDown: boolean): void {
    if (e.code === 'Escape') {
      if (isDown && !e.repeat) this.onPause?.();
      return;
    }
    const action = KEY_MAP[e.code];
    if (!action) return;
    // Stop space / arrows from scrolling the page.
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    if (!this.enabled) return;

    if (isDown) {
      if (!this.down.has(action)) this.pressed.add(action);
      this.down.add(action);
    } else {
      this.down.delete(action);
      this.released.add(action);
    }
  }

  private handleMouse(e: MouseEvent): void {
    if (!this.pointerLocked || !this.enabled) return;
    this.mouseDX += e.movementX || 0;
    this.mouseDY += e.movementY || 0;
  }

  private handleLockChange(): void {
    const locked = document.pointerLockElement === this.element;
    const wasLocked = this.pointerLocked;
    this.pointerLocked = locked;
    this.onPointerLockChange?.(locked);
    if (wasLocked && !locked) {
      this.releaseAll();
      this.onPause?.();
    }
  }

  private releaseAll(): void {
    this.down.clear();
    this.pressed.clear();
    this.released.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  requestPointerLock(): void {
    const el = this.element as HTMLElement & {
      requestPointerLock?: (opts?: { unadjustedMovement?: boolean }) => Promise<void> | void;
    };
    try {
      const r = el.requestPointerLock?.();
      if (r && typeof (r as Promise<void>).catch === 'function') {
        (r as Promise<void>).catch(() => {
          /* user agent refused - the game stays playable, just unlocked */
        });
      }
    } catch {
      /* ignore */
    }
  }

  exitPointerLock(): void {
    try {
      if (document.pointerLockElement) document.exitPointerLock();
    } catch {
      /* ignore */
    }
  }

  isDown(a: ActionName): boolean {
    return this.down.has(a);
  }

  wasPressed(a: ActionName): boolean {
    return this.pressed.has(a);
  }

  wasReleased(a: ActionName): boolean {
    return this.released.has(a);
  }

  /** Consumes a press so it is not handled twice. */
  consumePress(a: ActionName): boolean {
    if (this.pressed.has(a)) {
      this.pressed.delete(a);
      return true;
    }
    return false;
  }

  takeMouseDelta(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  /** Clears one-frame state. Call once at the very end of every frame. */
  endFrame(): void {
    this.pressed.clear();
    this.released.clear();
  }
}
