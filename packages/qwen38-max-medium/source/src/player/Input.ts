/**
 * Keyboard / mouse / pointer-lock input.
 *
 * Edges (jump / slide / vault presses) are stored as timestamps in seconds so
 * the fixed-timestep simulation can implement jump buffering without losing
 * presses between steps.
 */

export class Input {
  private down = new Set<string>();
  private mouseDX = 0;
  private mouseDY = 0;

  /** performance.now()/1000 of the last non-repeat press; -1 when consumed. */
  jumpPressAt = -1;
  vaultPressAt = -1;
  slidePressAt = -1;

  pointerLocked = false;
  onLockChange: ((locked: boolean) => void) | null = null;

  /** Debug hooks used by the headless smoke test. */
  debugAxis: { x: number; y: number } | null = null;
  debugSprint = false;

  private canvas: HTMLCanvasElement | null = null;

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (this.pointerLocked && PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      const t = now();
      if (e.code === 'Space') this.jumpPressAt = t;
      if (e.code === 'KeyE') this.vaultPressAt = t;
      if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') this.slidePressAt = t;
    }
    this.down.add(e.code);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.pointerLocked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private readonly onLockChangeInternal = (): void => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
    if (!this.pointerLocked) {
      this.down.clear();
      this.mouseDX = 0;
      this.mouseDY = 0;
    }
    this.onLockChange?.(this.pointerLocked);
  };

  private readonly onBlur = (): void => {
    this.down.clear();
  };

  attach(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('pointerlockchange', this.onLockChangeInternal);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('pointerlockchange', this.onLockChangeInternal);
  }

  requestLock(): void {
    this.canvas?.requestPointerLock();
  }

  exitLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  isDown(code: string): boolean {
    return this.down.has(code);
  }

  isSprintDown(): boolean {
    return this.debugSprint || this.isDown('ShiftLeft') || this.isDown('ShiftRight');
  }

  isSlideDown(): boolean {
    return this.isDown('ControlLeft') || this.isDown('ControlRight') || this.isDown('KeyC');
  }

  isVaultDown(): boolean {
    return this.isDown('KeyE');
  }

  isRestartDown(): boolean {
    return this.isDown('KeyR');
  }

  /** Wish direction in local space: x = strafe (D+), y = forward (W+). */
  axis(): { x: number; y: number } {
    if (this.debugAxis) return this.debugAxis;
    let x = 0;
    let y = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y += 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    return { x, y };
  }

  /** Accumulated mouse delta since the last consume. */
  consumeMouse(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }
}

const PREVENT = new Set(['Space', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'Tab']);

function now(): number {
  return performance.now() / 1000;
}
