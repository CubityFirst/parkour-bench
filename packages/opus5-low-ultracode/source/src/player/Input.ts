/**
 * Keyboard + pointer-lock mouse input.
 *
 * Keys are tracked as held/pressed pairs: `pressed` is consumed by the fixed
 * physics step so a single tap can never be missed even if the frame rate
 * dips below the tick rate.
 */
export class Input {
  private held = new Set<string>();
  private pressedQueue = new Set<string>();
  private pressedThisStep = new Set<string>();

  mouseDX = 0;
  mouseDY = 0;
  locked = false;

  onEscape: (() => void) | null = null;
  onLockChange: ((locked: boolean) => void) | null = null;

  private canvas: HTMLElement;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundLockChange: () => void;
  private boundBlur: () => void;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;

    this.boundKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        this.onEscape?.();
        return;
      }
      // Stop the browser scrolling / quick-find while playing.
      if (
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Slash'].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      if (!this.held.has(e.code)) this.pressedQueue.add(e.code);
      this.held.add(e.code);
    };

    this.boundKeyUp = (e: KeyboardEvent) => {
      this.held.delete(e.code);
    };

    this.boundMouseMove = (e: MouseEvent) => {
      if (!this.locked) return;
      this.mouseDX += e.movementX || 0;
      this.mouseDY += e.movementY || 0;
    };

    this.boundLockChange = () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (!this.locked) this.held.clear();
      this.onLockChange?.(this.locked);
    };

    this.boundBlur = () => {
      this.held.clear();
      this.pressedQueue.clear();
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('pointerlockchange', this.boundLockChange);
  }

  requestLock(): void {
    const el = this.canvas as HTMLElement & {
      requestPointerLock(options?: { unadjustedMovement?: boolean }): void;
    };
    try {
      el.requestPointerLock({ unadjustedMovement: true });
    } catch {
      el.requestPointerLock();
    }
  }

  releaseLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Called once per fixed step: promotes queued presses into this step. */
  beginStep(): void {
    this.pressedThisStep.clear();
    for (const code of this.pressedQueue) this.pressedThisStep.add(code);
    this.pressedQueue.clear();
  }

  isDown(...codes: string[]): boolean {
    for (const c of codes) if (this.held.has(c)) return true;
    return false;
  }

  wasPressed(...codes: string[]): boolean {
    for (const c of codes) if (this.pressedThisStep.has(c)) return true;
    return false;
  }

  consumeMouse(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  clearAll(): void {
    this.held.clear();
    this.pressedQueue.clear();
    this.pressedThisStep.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('pointerlockchange', this.boundLockChange);
  }
}
