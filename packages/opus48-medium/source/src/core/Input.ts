/**
 * Keyboard + pointer-lock mouse input. Tracks held keys and edge-triggered
 * "pressed this frame" events so systems can react to a tap vs a hold.
 */
export class Input {
  private held = new Set<string>();
  private pressedBuffer = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  locked = false;

  onPause?: () => void;

  constructor(private canvasOwner: HTMLElement) {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("mousemove", this.onMouseMove);
    document.addEventListener("pointerlockchange", this.onLockChange);
  }

  private norm(code: string): string {
    return code;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const c = this.norm(e.code);
    if (c === "Escape") {
      this.onPause?.();
      return;
    }
    if (!this.held.has(c)) this.pressedBuffer.add(c);
    this.held.add(c);
    // Prevent page scroll on space / arrows while playing.
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(c)) {
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.held.delete(this.norm(e.code));
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.locked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private onLockChange = () => {
    this.locked = document.pointerLockElement === this.canvasOwner;
    if (!this.locked) {
      this.held.clear();
      this.pressedBuffer.clear();
    }
  };

  requestLock() {
    this.canvasOwner.requestPointerLock?.();
  }
  exitLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  isDown(...codes: string[]): boolean {
    return codes.some((c) => this.held.has(c));
  }

  /** True once per key press (consumed). */
  pressed(...codes: string[]): boolean {
    return codes.some((c) => this.pressedBuffer.has(c));
  }

  /** Movement axes from WASD / arrows. x = strafe (+right), y = forward (+fwd). */
  moveAxis(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.isDown("KeyW", "ArrowUp")) y += 1;
    if (this.isDown("KeyS", "ArrowDown")) y -= 1;
    if (this.isDown("KeyD", "ArrowRight")) x += 1;
    if (this.isDown("KeyA", "ArrowLeft")) x -= 1;
    return { x, y };
  }

  /** Call once per frame AFTER systems have read input. */
  endFrame() {
    this.pressedBuffer.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  dispose() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("mousemove", this.onMouseMove);
    document.removeEventListener("pointerlockchange", this.onLockChange);
  }
}
