/** Raw keyboard/mouse/pointer-lock input. Exposes held-key state as getters and discrete
 *  single-press "edges" (consumed once) for jump, vault, restart and pause. */
export class PlayerController {
  isPointerLocked = false;

  private keys = new Set<string>();
  private jumpEdge = false;
  private vaultEdge = false;
  private restartEdge = false;
  private pauseEdge = false;
  private mouseDx = 0;
  private mouseDy = 0;
  private wasLocked = false;
  private lockLostCallback: (() => void) | null = null;
  private lockErrorCallback: (() => void) | null = null;
  private lockAcquiredCallback: (() => void) | null = null;

  constructor(private readonly domElement: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    window.addEventListener('blur', this.onBlur);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    window.removeEventListener('blur', this.onBlur);
  }

  /** Fires only on an actual locked->unlocked transition (Esc, alt-tab, browser UI),
   *  never during the brief async gap right after requestPointerLock() is called. */
  onLockLost(cb: () => void): void {
    this.lockLostCallback = cb;
  }

  onLockError(cb: () => void): void {
    this.lockErrorCallback = cb;
  }

  onLockAcquired(cb: () => void): void {
    this.lockAcquiredCallback = cb;
  }

  requestPointerLock(): void {
    this.domElement.requestPointerLock();
  }

  exitPointerLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  consumeMouseDelta(): { dx: number; dy: number } {
    const d = { dx: this.mouseDx, dy: this.mouseDy };
    this.mouseDx = 0;
    this.mouseDy = 0;
    return d;
  }

  consumeJumpEdge(): boolean {
    const v = this.jumpEdge;
    this.jumpEdge = false;
    return v;
  }

  consumeVaultEdge(): boolean {
    const v = this.vaultEdge;
    this.vaultEdge = false;
    return v;
  }

  consumeRestartEdge(): boolean {
    const v = this.restartEdge;
    this.restartEdge = false;
    return v;
  }

  consumePauseEdge(): boolean {
    const v = this.pauseEdge;
    this.pauseEdge = false;
    return v;
  }

  clearHeldKeys(): void {
    this.keys.clear();
  }

  get forward(): number {
    let f = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) f += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) f -= 1;
    return f;
  }

  get right(): number {
    let r = 0;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) r += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) r -= 1;
    return r;
  }

  get sprintHeld(): boolean {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  get jumpHeld(): boolean {
    return this.keys.has('Space');
  }

  get slideHeld(): boolean {
    return this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const k = e.code;
    if (!this.keys.has(k)) {
      if (k === 'Space') this.jumpEdge = true;
      if (k === 'KeyE') this.vaultEdge = true;
      if (k === 'KeyR') this.restartEdge = true;
      if (k === 'Escape') this.pauseEdge = true;
    }
    this.keys.add(k);
    if (k === 'Space' || k === 'Tab') e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.isPointerLocked) return;
    this.mouseDx += e.movementX;
    this.mouseDy += e.movementY;
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.domElement;
    if (this.wasLocked && !locked) this.lockLostCallback?.();
    if (!this.wasLocked && locked) this.lockAcquiredCallback?.();
    this.isPointerLocked = locked;
    this.wasLocked = locked;
  };

  private onPointerLockError = (): void => {
    this.isPointerLocked = false;
    this.wasLocked = false;
    this.lockErrorCallback?.();
  };

  private onBlur = (): void => {
    this.keys.clear();
  };
}
