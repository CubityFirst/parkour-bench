import type { InputState } from '../types';

/**
 * Keyboard + pointer-lock mouse input.
 *
 * Normal controls per the spec:
 *   WASD move, Mouse look, Shift sprint, Space jump, Ctrl/C slide,
 *   E vault/interact, R restart, Esc pause.
 *
 * Mouse movement is accumulated and consumed once per frame by the camera.
 * "Pressed" edge flags (jump/slide/interact) are true for a single consume().
 */
export class Input {
  private keys = new Set<string>();
  private justPressed = new Set<string>();

  mouseDX = 0;
  mouseDY = 0;

  /** True when pointer lock is active (mouse look engaged). */
  locked = false;

  /** Callbacks the game wires up. */
  onPause: (() => void) | null = null;
  onRestart: (() => void) | null = null;
  onPointerLockChange: ((locked: boolean) => void) | null = null;

  private readonly canvas: HTMLElement;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    // If the browser refuses pointer lock (e.g. Chrome's post-Esc cooldown),
    // keep state sane AND notify the game so it doesn't get stuck "playing"
    // with no mouse-look and no way to pause.
    document.addEventListener('pointerlockerror', () => {
      this.locked = false;
      this.onPointerLockChange?.(false);
    });
  }

  /** Request pointer lock on the game canvas (must be from a user gesture). */
  requestLock(): void {
    const el = this.canvas as HTMLElement & { requestPointerLock?: () => void };
    el.requestPointerLock?.();
  }

  exitLock(): void {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  private handlePointerLockChange = (): void => {
    this.locked = document.pointerLockElement === this.canvas;
    this.onPointerLockChange?.(this.locked);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'Escape') {
      this.onPause?.();
      return;
    }
    if (code === 'KeyR') {
      this.onRestart?.();
    }
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);
    // Prevent space/arrow scrolling while playing.
    if (
      this.locked &&
      ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)
    ) {
      e.preventDefault();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.locked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  /** Build the per-frame input snapshot and clear edge flags. */
  consume(): InputState {
    const down = (c: string) => this.keys.has(c);
    const pressed = (c: string) => this.justPressed.has(c);

    const state: InputState = {
      forward: down('KeyW') || down('ArrowUp'),
      back: down('KeyS') || down('ArrowDown'),
      left: down('KeyA') || down('ArrowLeft'),
      right: down('KeyD') || down('ArrowRight'),
      jump: down('Space'),
      jumpPressed: pressed('Space'),
      sprint: down('ShiftLeft') || down('ShiftRight'),
      slide: down('ControlLeft') || down('ControlRight') || down('KeyC'),
      slidePressed:
        pressed('ControlLeft') || pressed('ControlRight') || pressed('KeyC'),
      interact: down('KeyE'),
      interactPressed: pressed('KeyE'),
    };

    this.justPressed.clear();
    return state;
  }

  /** Read & reset accumulated mouse delta. */
  consumeMouse(): { dx: number; dy: number } {
    const dx = this.mouseDX;
    const dy = this.mouseDY;
    this.mouseDX = 0;
    this.mouseDY = 0;
    return { dx, dy };
  }

  /** Drop any buffered edge presses and accumulated mouse delta. Called on
   *  pause/resume so keys pressed in a menu don't fire when play resumes. */
  clearTransient(): void {
    this.justPressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  /** For headless testing: inject key state without real DOM events. */
  setKeyForTest(code: string, isDown: boolean): void {
    if (isDown) {
      if (!this.keys.has(code)) this.justPressed.add(code);
      this.keys.add(code);
    } else {
      this.keys.delete(code);
    }
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
  }
}
