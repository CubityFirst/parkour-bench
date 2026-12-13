/**
 * Keyboard + mouse input with pointer-lock look handling.
 * Movement keys are read as a raw set; the controller converts them into
 * camera-relative wish directions.
 */
export class Input {
  private keys = new Set<string>();

  /** Accumulated mouse movement since last consume (radians already scaled). */
  public mouseDX = 0;
  public mouseDY = 0;

  /** Multiplier applied on top of the user's sensitivity setting. */
  public sensitivity = 1.0;

  private el: HTMLElement;
  private onKeyDown?: (code: string, e: KeyboardEvent) => void;
  private onKeyUp?: (code: string) => void;

  constructor(el: HTMLElement) {
    this.el = el;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('blur', this.handleBlur);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    // Prevent page scroll / browser shortcuts while playing.
    if (
      ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)
    ) {
      e.preventDefault();
    }
    if (!this.keys.has(e.code)) {
      this.keys.add(e.code);
      this.onKeyDown?.(e.code, e);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    this.onKeyUp?.(e.code);
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isLocked()) return;
    const scale = 0.0021 * this.sensitivity;
    this.mouseDX += e.movementX * scale;
    this.mouseDY += e.movementY * scale;
  };

  private handleBlur = () => {
    this.keys.clear();
  };

  /** Register a callback fired on fresh key-down (edge triggered). */
  public setKeyDownHandler(cb: (code: string, e: KeyboardEvent) => void) {
    this.onKeyDown = cb;
  }

  public setKeyUpHandler(cb: (code: string) => void) {
    this.onKeyUp = cb;
  }

  public isDown(code: string): boolean {
    return this.keys.has(code);
  }

  public anyDown(codes: string[]): boolean {
    return codes.some((c) => this.keys.has(c));
  }

  public isLocked(): boolean {
    return document.pointerLockElement === this.el;
  }

  public requestLock(): void {
    if (!this.isLocked()) {
      this.el.requestPointerLock() as unknown as Promise<void>;
    }
  }

  public exitLock(): void {
    if (this.isLocked()) document.exitPointerLock();
  }

  /** Consume accumulated mouse deltas (call once per frame). */
  public consumeMouse(): { dx: number; dy: number } {
    const out = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return out;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('blur', this.handleBlur);
  }
}