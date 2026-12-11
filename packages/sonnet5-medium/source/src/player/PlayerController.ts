export interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpPressed: boolean; // edge-triggered, consumed by physics
  jumpHeld: boolean;
  slideHeld: boolean;
  vaultPressed: boolean;
  restartPressed: boolean;
  mouseDX: number;
  mouseDY: number;
}

/**
 * Captures raw keyboard/mouse input. The physics step consumes and clears
 * edge-triggered fields each fixed update so presses are never duplicated
 * or lost between frames.
 */
export class PlayerController {
  readonly input: InputState = {
    forward: false,
    back: false,
    left: false,
    right: false,
    sprint: false,
    jumpPressed: false,
    jumpHeld: false,
    slideHeld: false,
    vaultPressed: false,
    restartPressed: false,
    mouseDX: 0,
    mouseDY: 0,
  };

  sensitivity = 1.0;
  private locked = false;
  private element: HTMLElement;
  private onLockChange: (locked: boolean) => void;

  constructor(element: HTMLElement, onLockChange: (locked: boolean) => void) {
    this.element = element;
    this.onLockChange = onLockChange;

    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
  }

  requestLock() {
    this.element.requestPointerLock();
  }

  exitLock() {
    if (document.pointerLockElement === this.element) {
      document.exitPointerLock();
    }
  }

  isLocked(): boolean {
    return this.locked;
  }

  private handlePointerLockChange = () => {
    this.locked = document.pointerLockElement === this.element;
    this.onLockChange(this.locked);
    if (!this.locked) {
      this.input.forward = this.input.back = this.input.left = this.input.right = false;
      this.input.sprint = false;
      this.input.jumpHeld = false;
      this.input.slideHeld = false;
    }
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.locked) return;
    this.input.mouseDX += e.movementX;
    this.input.mouseDY += e.movementY;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.locked) return;
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.input.forward = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.input.back = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.input.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.input.right = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.input.sprint = true;
        break;
      case 'Space':
        if (!this.input.jumpHeld) this.input.jumpPressed = true;
        this.input.jumpHeld = true;
        e.preventDefault();
        break;
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
        this.input.slideHeld = true;
        break;
      case 'KeyE':
        this.input.vaultPressed = true;
        break;
      case 'KeyR':
        this.input.restartPressed = true;
        break;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.input.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.input.back = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.input.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.input.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.input.sprint = false;
        break;
      case 'Space':
        this.input.jumpHeld = false;
        break;
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
        this.input.slideHeld = false;
        break;
    }
  };

  consumeMouseDelta(): { dx: number; dy: number } {
    const dx = this.input.mouseDX;
    const dy = this.input.mouseDY;
    this.input.mouseDX = 0;
    this.input.mouseDY = 0;
    return { dx, dy };
  }

  dispose() {
    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
  }
}
