import type { InputSnapshot } from '../core/types';

/**
 * Keyboard + pointer input. Tracks held keys and edge-triggered presses, plus
 * accumulated mouse delta while the pointer is locked. Designed so headless
 * tests can drive it without real OS input (see setKey / addMouse).
 */
export class Input {
  private readonly held = new Set<string>();
  private readonly pressedThisFrame = new Set<string>();
  private mouseDX = 0;
  private mouseDY = 0;

  /** Whether gameplay input should be consumed (pointer locked / active). */
  enabled = false;

  constructor(private readonly target: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return;
    const code = e.code;
    if (!this.held.has(code)) this.pressedThisFrame.add(code);
    this.held.add(code);
    // Prevent page scroll on space / arrows.
    if (code === 'Space' || code.startsWith('Arrow')) e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private onBlur = (): void => {
    this.held.clear();
    this.pressedThisFrame.clear();
  };

  /** Consume accumulated mouse delta (resets to zero). */
  consumeMouse(): { dx: number; dy: number } {
    const dx = this.mouseDX;
    const dy = this.mouseDY;
    this.mouseDX = 0;
    this.mouseDY = 0;
    return { dx, dy };
  }

  private isHeld(...codes: string[]): boolean {
    return codes.some((c) => this.held.has(c));
  }

  private wasPressed(...codes: string[]): boolean {
    return codes.some((c) => this.pressedThisFrame.has(c));
  }

  /** Build the per-tick snapshot. Call snapshot() then endFrame() each frame. */
  snapshot(): InputSnapshot {
    const forward = (this.isHeld('KeyW', 'ArrowUp') ? 1 : 0) - (this.isHeld('KeyS', 'ArrowDown') ? 1 : 0);
    const right = (this.isHeld('KeyD', 'ArrowRight') ? 1 : 0) - (this.isHeld('KeyA', 'ArrowLeft') ? 1 : 0);
    return {
      forward,
      right,
      jump: this.isHeld('Space'),
      jumpPressed: this.wasPressed('Space'),
      sprint: this.isHeld('ShiftLeft', 'ShiftRight'),
      slide: this.isHeld('ControlLeft', 'ControlRight', 'KeyC'),
      slidePressed: this.wasPressed('ControlLeft', 'ControlRight', 'KeyC'),
      vault: this.wasPressed('KeyE'),
      restart: this.wasPressed('KeyR'),
    };
  }

  /** Clear edge-triggered state. Call at the very end of a frame. */
  endFrame(): void {
    this.pressedThisFrame.clear();
  }

  // --- Test hooks (used by headless smoke tests; never take real OS focus) ---
  setKey(code: string, down: boolean): void {
    if (down) {
      if (!this.held.has(code)) this.pressedThisFrame.add(code);
      this.held.add(code);
    } else {
      this.held.delete(code);
    }
  }

  addMouse(dx: number, dy: number): void {
    this.mouseDX += dx;
    this.mouseDY += dy;
  }
}
