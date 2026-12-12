/** Owns raw keyboard/mouse/pointer-lock state. No game logic lives here. */
export class InputManager {
  private keys = new Set<string>();
  private justPressedKeys = new Set<string>();

  mouseDeltaX = 0;
  mouseDeltaY = 0;
  sensitivity = 1.0;

  isPointerLocked = false;

  onPointerLockChange: ((locked: boolean) => void) | null = null;

  constructor(private readonly domElement: HTMLElement) {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    domElement.addEventListener('click', this.requestPointerLock);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (!this.keys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isPointerLocked) return;
    this.mouseDeltaX += e.movementX;
    this.mouseDeltaY += e.movementY;
  };

  private handlePointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.domElement;
    this.onPointerLockChange?.(this.isPointerLocked);
  };

  requestPointerLock = () => {
    if (document.pointerLockElement !== this.domElement) {
      this.domElement.requestPointerLock();
    }
  };

  exitPointerLock(): void {
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock();
    }
  }

  isDown(code: string): boolean {
    return this.keys.has(code);
  }

  /** True only on the frame the key transitioned from up to down. Call consumeJustPressed() once per frame. */
  wasJustPressed(code: string): boolean {
    return this.justPressedKeys.has(code);
  }

  /** Consume accumulated mouse delta for this frame (scaled by sensitivity). */
  consumeMouseDelta(): { dx: number; dy: number } {
    const dx = this.mouseDeltaX * this.sensitivity;
    const dy = this.mouseDeltaY * this.sensitivity;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    return { dx, dy };
  }

  endFrame(): void {
    this.justPressedKeys.clear();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.domElement.removeEventListener('click', this.requestPointerLock);
  }
}
