export interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpPressed: boolean; // just-pressed edge (consumed each tick)
  jumpReleased: boolean; // just-released edge
  sprint: boolean;
  slide: boolean;
  slidePressed: boolean;
  interact: boolean;
  interactPressed: boolean;
  restart: boolean;
}

export class InputManager {
  readonly state: InputState = {
    forward: false,
    back: false,
    left: false,
    right: false,
    jump: false,
    jumpPressed: false,
    jumpReleased: false,
    sprint: false,
    slide: false,
    slidePressed: false,
    interact: false,
    interactPressed: false,
    restart: false,
  };

  // Mouse deltas (accumulated between consumes)
  mouseDX = 0;
  mouseDY = 0;

  private down = new Set<string>();
  private enabled = false;

  // Edges flushed at consume()
  private edgeJumpP = false;
  private edgeJumpR = false;
  private edgeSlideP = false;
  private edgeInteractP = false;
  private edgeRestart = false;

  // Callbacks for things that aren't player-movement
  onPauseToggle: (() => void) | null = null;
  onRestartLevel: (() => void) | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("mousemove", this.onMouseMove);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("pointerlockchange", this.onPointerLockChange);
  }

  enable(): void { this.enabled = true; }
  disable(): void {
    this.enabled = false;
    this.clearKeys();
  }
  isEnabled(): boolean { return this.enabled; }

  requestPointerLock(): void {
    this.canvas.requestPointerLock();
  }

  releasePointerLock(): void {
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }
  }

  isPointerLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  /** Called once per frame AFTER physics tick to clear per-frame edges. */
  consume(): void {
    this.state.jumpPressed = this.edgeJumpP;
    this.state.jumpReleased = this.edgeJumpR;
    this.state.slidePressed = this.edgeSlideP;
    this.state.interactPressed = this.edgeInteractP;
    this.state.restart = this.edgeRestart;
    this.edgeJumpP = false;
    this.edgeJumpR = false;
    this.edgeSlideP = false;
    this.edgeInteractP = false;
    this.edgeRestart = false;
  }

  consumeMouse(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    // Esc toggles pause regardless of enabled (so pausing works while playing).
    if (e.code === "Escape") {
      e.preventDefault();
      if (this.onPauseToggle) this.onPauseToggle();
      return;
    }

    if (!this.enabled) return;
    if (this.down.has(e.code)) return;
    this.down.add(e.code);

    switch (e.code) {
      case "KeyW": case "ArrowUp": this.state.forward = true; break;
      case "KeyS": case "ArrowDown": this.state.back = true; break;
      case "KeyA": case "ArrowLeft": this.state.left = true; break;
      case "KeyD": case "ArrowRight": this.state.right = true; break;
      case "ShiftLeft": case "ShiftRight": this.state.sprint = true; break;
      case "Space":
        this.state.jump = true;
        this.edgeJumpP = true;
        e.preventDefault();
        break;
      case "ControlLeft": case "ControlRight": case "KeyC":
        this.state.slide = true;
        this.edgeSlideP = true;
        break;
      case "KeyE":
        this.state.interact = true;
        this.edgeInteractP = true;
        break;
      case "KeyR":
        this.edgeRestart = true;
        break;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (!this.enabled) return;
    if (!this.down.has(e.code)) return;
    this.down.delete(e.code);

    switch (e.code) {
      case "KeyW": case "ArrowUp": this.state.forward = false; break;
      case "KeyS": case "ArrowDown": this.state.back = false; break;
      case "KeyA": case "ArrowLeft": this.state.left = false; break;
      case "KeyD": case "ArrowRight": this.state.right = false; break;
      case "ShiftLeft": case "ShiftRight": this.state.sprint = false; break;
      case "Space":
        this.state.jump = false;
        this.edgeJumpR = true;
        break;
      case "ControlLeft": case "ControlRight": case "KeyC":
        this.state.slide = false;
        break;
      case "KeyE":
        this.state.interact = false;
        break;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.enabled) return;
    if (!this.isPointerLocked()) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private onBlur = () => {
    this.clearKeys();
  };

  private onPointerLockChange = () => {
    if (!this.isPointerLocked()) {
      this.clearKeys();
    }
  };

  private clearKeys(): void {
    this.down.clear();
    this.state.forward = false;
    this.state.back = false;
    this.state.left = false;
    this.state.right = false;
    this.state.sprint = false;
    this.state.jump = false;
    this.state.slide = false;
    this.state.interact = false;
    this.mouseDX = 0;
    this.mouseDY = 0;
  }
}
