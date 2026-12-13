import type { InputSample } from '../types';

/**
 * Keyboard and mouse input. Held keys are polled every physics step; "pressed"
 * edges are latched on keydown and consumed by exactly one physics step, so a
 * tap is never lost between fixed-timestep updates.
 */
export class InputManager {
  private held = new Set<string>();
  private pendingJump = false;
  private pendingSlide = false;
  private pendingVault = false;
  private mouseDx = 0;
  private mouseDy = 0;

  /** Called when R is pressed (respawn at checkpoint). */
  onRestartKey: (() => void) | null = null;
  /** Called on Escape when the pointer is not locked (pause/menu). */
  onEscapeKey: (() => void) | null = null;

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    this.held.add(e.code);
    if (e.code === 'Space') this.pendingJump = true;
    if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') this.pendingSlide = true;
    if (e.code === 'KeyE') this.pendingVault = true;
    if (e.code === 'KeyR') this.onRestartKey?.();
    if (e.code === 'Escape') this.onEscapeKey?.();
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    this.mouseDx += e.movementX;
    this.mouseDy += e.movementY;
  };

  private readonly onBlur = (): void => {
    this.held.clear();
    this.pendingJump = this.pendingSlide = this.pendingVault = false;
  };

  constructor(private readonly target: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
  }

  /** Returns the input snapshot for one physics step and clears the edge latches. */
  sample(): InputSample {
    const forward =
      (this.isHeld('KeyW') || this.isHeld('ArrowUp') ? 1 : 0) -
      (this.isHeld('KeyS') || this.isHeld('ArrowDown') ? 1 : 0);
    const strafe =
      (this.isHeld('KeyD') || this.isHeld('ArrowRight') ? 1 : 0) -
      (this.isHeld('KeyA') || this.isHeld('ArrowLeft') ? 1 : 0);

    const sample: InputSample = {
      forward,
      strafe,
      sprintHeld: this.isHeld('ShiftLeft') || this.isHeld('ShiftRight'),
      slideHeld: this.isHeld('ControlLeft') || this.isHeld('ControlRight') || this.isHeld('KeyC'),
      slidePressed: this.pendingSlide,
      jumpHeld: this.isHeld('Space'),
      jumpPressed: this.pendingJump,
      vaultPressed: this.pendingVault,
    };
    this.pendingJump = this.pendingSlide = this.pendingVault = false;
    return sample;
  }

  /** Mouse movement since the last call, in raw pixels. */
  takeMouseDelta(): { dx: number; dy: number } {
    const delta = { dx: this.mouseDx, dy: this.mouseDy };
    this.mouseDx = 0;
    this.mouseDy = 0;
    return delta;
  }

  /** Forgets all held keys (used when the game pauses or the pointer unlocks). */
  releaseAll(): void {
    this.held.clear();
    this.pendingJump = this.pendingSlide = this.pendingVault = false;
    this.mouseDx = 0;
    this.mouseDy = 0;
  }

  isPointerLocked(): boolean {
    return document.pointerLockElement === this.target;
  }

  requestPointerLock(): void {
    if (!this.isPointerLocked()) this.target.requestPointerLock();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
  }

  private isHeld(code: string): boolean {
    return this.held.has(code);
  }
}
