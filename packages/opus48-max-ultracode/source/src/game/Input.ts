/** The per-frame input snapshot the player controller reads. */
export interface InputState {
  forward: number; // +1 W / -1 S
  strafe: number; // +1 D / -1 A
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean; // edge
  slideHeld: boolean;
  slidePressed: boolean; // edge
  vaultPressed: boolean; // edge
  mouseDX: number;
  mouseDY: number;
}

/**
 * Keyboard + pointer-lock mouse input. Deliberately uses only Pointer Lock —
 * never Fullscreen or the Keyboard Lock API — so it stays testable in a headless
 * browser and never seizes OS-level input. Edge events are latched and cleared
 * once per frame via endFrame().
 */
export class Input implements InputState {
  forward = 0;
  strafe = 0;
  sprint = false;
  jumpHeld = false;
  jumpPressed = false;
  slideHeld = false;
  slidePressed = false;
  vaultPressed = false;
  mouseDX = 0;
  mouseDY = 0;

  /** When false, movement keys are ignored (menus/pause) but listeners stay attached. */
  enabled = false;
  onRestart: (() => void) | null = null;
  onPauseKey: (() => void) | null = null;

  private readonly keys = new Set<string>();

  constructor(private readonly target: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
  }

  requestLock(): void {
    this.target.requestPointerLock();
  }
  exitLock(): void {
    if (this.locked) document.exitPointerLock();
  }
  get locked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Clear edge events + accumulated mouse delta. Call once per render frame. */
  endFrame(): void {
    this.jumpPressed = false;
    this.slidePressed = false;
    this.vaultPressed = false;
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || !this.locked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
    this.recompute();
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'KeyR') this.onRestart?.();
    if (code === 'Escape') this.onPauseKey?.();
    if (!this.enabled) return;

    if (this.isGameKey(code)) e.preventDefault();
    if (this.keys.has(code)) {
      this.recompute();
      return; // ignore auto-repeat for edges
    }
    this.keys.add(code);

    if (code === 'Space') this.jumpPressed = true;
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') this.slidePressed = true;
    if (code === 'KeyE') this.vaultPressed = true;
    this.recompute();
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    this.recompute();
  };

  private isGameKey(code: string): boolean {
    switch (code) {
      case 'KeyW':
      case 'KeyA':
      case 'KeyS':
      case 'KeyD':
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'Space':
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
      case 'KeyE':
        return true;
      default:
        return false;
    }
  }

  private recompute(): void {
    const k = this.keys;
    const fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const str = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    this.forward = fwd;
    this.strafe = str;
    this.sprint = k.has('ShiftLeft') || k.has('ShiftRight');
    this.jumpHeld = k.has('Space');
    this.slideHeld = k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC');
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
  }
}
