export interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  sprint: boolean;
  slide: boolean;
  vault: boolean;
  jumpBuffered: boolean;
  jumpHeld: boolean;
}

export class PlayerController {
  input: InputState = {
    forward: false, back: false, left: false, right: false,
    jump: false, sprint: false, slide: false, vault: false,
    jumpBuffered: false, jumpHeld: false
  };

  private jumpBufferTimer = 0;
  onPointerLock: (() => void) | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('click', this.requestPointerLock);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  private requestPointerLock = () => {
    this.canvas.requestPointerLock();
  };

  private onPointerLockChange = () => {
    if (document.pointerLockElement === this.canvas) {
      this.onPointerLock?.();
    }
  };

  mouseDX = 0;
  mouseDY = 0;

  private onMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement === this.canvas) {
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    }
  };

  consumeMouse(): { dx: number; dy: number } {
    const r = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return r;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': this.input.forward = true; break;
      case 'KeyS': case 'ArrowDown': this.input.back = true; break;
      case 'KeyA': case 'ArrowLeft': this.input.left = true; break;
      case 'KeyD': case 'ArrowRight': this.input.right = true; break;
      case 'Space': {
        e.preventDefault();
        this.input.jump = true;
        this.input.jumpHeld = true;
        this.jumpBufferTimer = 0.15;
        this.input.jumpBuffered = true;
        break;
      }
      case 'ShiftLeft': case 'ShiftRight': this.input.sprint = true; break;
      case 'ControlLeft': case 'KeyC': this.input.slide = true; break;
      case 'KeyE': this.input.vault = true; break;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': this.input.forward = false; break;
      case 'KeyS': case 'ArrowDown': this.input.back = false; break;
      case 'KeyA': case 'ArrowLeft': this.input.left = false; break;
      case 'KeyD': case 'ArrowRight': this.input.right = false; break;
      case 'Space': this.input.jump = false; this.input.jumpHeld = false; break;
      case 'ShiftLeft': case 'ShiftRight': this.input.sprint = false; break;
      case 'ControlLeft': case 'KeyC': this.input.slide = false; break;
      case 'KeyE': this.input.vault = false; break;
    }
  };

  update(dt: number) {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.jumpBufferTimer <= 0) {
        this.input.jumpBuffered = false;
      }
    }
  }

  consumeJump(): boolean {
    if (this.input.jumpBuffered) {
      this.input.jumpBuffered = false;
      this.jumpBufferTimer = 0;
      return true;
    }
    return false;
  }

  consumeVault(): boolean {
    if (this.input.vault) {
      this.input.vault = false;
      return true;
    }
    return false;
  }

  isLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('click', this.requestPointerLock);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
  }
}
