import { emptyInput, MoveInput } from './PlayerController';

export interface InputCallbacks {
  /** pointer lock gained / lost (Esc or alt-tab unlocks it) */
  onLockChange(locked: boolean): void;
  onLockError(): void;
  onRestartCheckpoint(): void;
}

/**
 * Input - keyboard state, pointer lock and mouse deltas.
 *
 * Edge-triggered keys (jump, slide, vault) are *latched* when pressed and only
 * cleared when a physics step consumes them, so a tap is never lost even if a
 * render frame happens to run zero fixed steps.
 */
export class Input {
  private held = new Set<string>();
  private latchJump = false;
  private latchSlide = false;
  private latchVault = false;
  private mouseDX = 0;
  private mouseDY = 0;
  locked = false;
  /** radians per pixel at sensitivity 1 */
  baseSensitivity = 0.0021;

  constructor(private readonly canvas: HTMLElement, private readonly cb: InputCallbacks) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('pointerlockerror', this.onLockError);
    document.addEventListener('visibilitychange', this.releaseAll);
  }

  requestLock(): void {
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') p.catch(() => this.cb.onLockError());
    } catch { this.cb.onLockError(); }
  }

  exitLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  releaseAll = (): void => {
    this.held.clear();
  };

  /** Mouse movement since the last call (pixels). */
  consumeMouse(): { dx: number; dy: number } {
    const r = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0; this.mouseDY = 0;
    return r;
  }

  /** Builds the input for one physics step (yaw is filled in by the caller). */
  poll(consumeEdges: boolean): MoveInput {
    const m = emptyInput();
    const h = this.held;
    m.moveZ = (h.has('KeyW') || h.has('ArrowUp') ? 1 : 0) - (h.has('KeyS') || h.has('ArrowDown') ? 1 : 0);
    m.moveX = (h.has('KeyD') || h.has('ArrowRight') ? 1 : 0) - (h.has('KeyA') || h.has('ArrowLeft') ? 1 : 0);
    m.sprint = h.has('ShiftLeft') || h.has('ShiftRight');
    m.jumpHeld = h.has('Space');
    m.slideHeld = h.has('ControlLeft') || h.has('ControlRight') || h.has('KeyC');
    if (consumeEdges) {
      m.jumpPressed = this.latchJump;
      m.slidePressed = this.latchSlide;
      m.vaultPressed = this.latchVault;
      this.latchJump = this.latchSlide = this.latchVault = false;
    }
    return m;
  }

  clearLatches(): void {
    this.latchJump = this.latchSlide = this.latchVault = false;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.releaseAll);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    document.removeEventListener('pointerlockerror', this.onLockError);
    document.removeEventListener('visibilitychange', this.releaseAll);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.locked) {
      // stop the browser from scrolling / tabbing / saving while playing
      if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab' || (e.ctrlKey && e.code !== 'KeyW')) e.preventDefault();
    }
    if (e.repeat) return;
    this.held.add(e.code);
    if (!this.locked) return;
    switch (e.code) {
      case 'Space': this.latchJump = true; break;
      case 'ControlLeft': case 'ControlRight': case 'KeyC': this.latchSlide = true; break;
      case 'KeyE': this.latchVault = true; break;
      case 'KeyR': this.cb.onRestartCheckpoint(); break;
      default: break;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.locked) return;
    // ignore the occasional huge spike some browsers report right after locking
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private onLockChange = (): void => {
    this.locked = document.pointerLockElement === this.canvas;
    if (!this.locked) this.releaseAll();
    this.mouseDX = this.mouseDY = 0;
    this.clearLatches();
    this.cb.onLockChange(this.locked);
  };

  private onLockError = (): void => {
    this.cb.onLockError();
  };
}
