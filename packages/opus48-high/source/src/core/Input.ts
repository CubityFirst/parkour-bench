/**
 * Input — centralised keyboard + mouse state.
 *
 * Keyboard is polled (held keys) with edge-detection helpers for "just pressed".
 * Mouse movement is accumulated between frames and consumed by the camera.
 * Pointer lock is managed here and reported via a callback so the game can
 * pause when the pointer is released (Esc / tab-out).
 */

export type Action =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'jump'
  | 'sprint'
  | 'slide'
  | 'vault';

const KEY_MAP: Record<string, Action> = {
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
};

export class Input {
  private held = new Set<Action>();
  private pressedThisFrame = new Set<Action>();

  mouseDX = 0;
  mouseDY = 0;

  pointerLocked = false;

  /** Called when pointer lock is lost unexpectedly (e.g. Esc). */
  onPointerUnlock: (() => void) | null = null;
  /** Called on Esc keydown (works even when not locked). */
  onEscape: (() => void) | null = null;
  /** Called on R keydown — restart from checkpoint. */
  onRestart: (() => void) | null = null;

  private domElement: HTMLElement;

  constructor(domElement: HTMLElement) {
    this.domElement = domElement;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onLockChange);
    window.addEventListener('blur', this.onBlur);
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    window.removeEventListener('blur', this.onBlur);
  }

  requestLock() {
    this.domElement.requestPointerLock?.();
  }

  exitLock() {
    if (document.pointerLockElement) document.exitPointerLock?.();
  }

  isDown(a: Action): boolean {
    return this.held.has(a);
  }

  /** True only on the frame the action went down. Cleared by endFrame(). */
  justPressed(a: Action): boolean {
    return this.pressedThisFrame.has(a);
  }

  /** Consume accumulated mouse delta; returns and resets. */
  consumeMouse(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  /** Clear per-frame edge state. Call at end of each frame. */
  endFrame() {
    this.pressedThisFrame.clear();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape') {
      this.onEscape?.();
      return;
    }
    if (e.code === 'KeyR') {
      // Avoid hijacking browser refresh (Ctrl/Cmd+R).
      if (!e.ctrlKey && !e.metaKey) this.onRestart?.();
      return;
    }
    const action = KEY_MAP[e.code];
    if (!action) return;
    // Prevent space/arrows from scrolling the page while locked/playing.
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!this.held.has(action)) this.pressedThisFrame.add(action);
    this.held.add(action);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const action = KEY_MAP[e.code];
    if (action) this.held.delete(action);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.pointerLocked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private onLockChange = () => {
    const locked = document.pointerLockElement === this.domElement;
    const wasLocked = this.pointerLocked;
    this.pointerLocked = locked;
    if (wasLocked && !locked) {
      this.onPointerUnlock?.();
    }
  };

  private onBlur = () => {
    // Drop all held keys so the player doesn't keep moving after tab-out.
    this.held.clear();
    this.pressedThisFrame.clear();
  };
}
