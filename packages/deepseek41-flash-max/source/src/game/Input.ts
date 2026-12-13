export type InputAction =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'sprint'
  | 'jump'
  | 'crouch'
  | 'interact';

const ACTION_KEYS: Record<InputAction, string[]> = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  crouch: ['ControlLeft', 'ControlRight', 'KeyC'],
  interact: ['KeyE'],
};

/**
 * Keyboard/mouse input with pointer lock and a small virtual-input layer used
 * by the headless test harness.
 */
export class Input {
  jumpPressed = false;
  crouchPressed = false;
  interactPressed = false;
  restartPressed = false;

  private readonly keys = new Set<string>();
  private readonly virtualHeld = new Set<InputAction>();
  private readonly virtualPressed = new Set<InputAction>();
  private mouseDX = 0;
  private mouseDY = 0;
  private canvas: HTMLCanvasElement | null = null;
  private testMode = false;

  onPause: (() => void) | null = null;
  onInteraction: (() => void) | null = null;

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
  }

  bind(canvas: HTMLCanvasElement, testMode: boolean): void {
    this.canvas = canvas;
    this.testMode = testMode;
    canvas.addEventListener('click', this.handleCanvasClick);
  }

  setTestMode(testMode: boolean): void {
    this.testMode = testMode;
  }

  get pointerLocked(): boolean {
    return this.testMode || document.pointerLockElement === this.canvas;
  }

  isDown(action: InputAction): boolean {
    if (this.virtualHeld.has(action)) return true;
    for (const code of ACTION_KEYS[action]) {
      if (this.keys.has(code)) return true;
    }
    return false;
  }

  /** Returns and clears the accumulated mouse delta. */
  consumeMouseDelta(): { x: number; y: number } {
    const result = { x: this.mouseDX, y: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return result;
  }

  addMouseDelta(x: number, y: number): void {
    this.mouseDX += x;
    this.mouseDY += y;
  }

  setVirtual(action: InputAction, down: boolean): void {
    if (down) this.virtualHeld.add(action);
    else this.virtualHeld.delete(action);
  }

  pressVirtual(action: InputAction): void {
    this.virtualPressed.add(action);
    this.syncEdges(action);
  }

  clearVirtual(): void {
    this.virtualHeld.clear();
    this.virtualPressed.clear();
  }

  /** Called once per rendered frame after all fixed simulation steps. */
  endFrame(): void {
    this.clearPressedEdges();
  }

  /** Clears one-shot key presses while keeping held keys intact. */
  clearPressedEdges(): void {
    this.jumpPressed = false;
    this.crouchPressed = false;
    this.interactPressed = false;
    this.restartPressed = false;
  }

  get playerInput() {
    return {
      forward: this.isDown('forward'),
      back: this.isDown('back'),
      left: this.isDown('left'),
      right: this.isDown('right'),
      sprint: this.isDown('sprint'),
      crouch: this.isDown('crouch'),
      crouchPressed: this.crouchPressed,
      jumpHeld: this.isDown('jump'),
      jumpPressed: this.jumpPressed,
      interactPressed: this.interactPressed,
    };
  }

  requestPointerLock(): void {
    if (this.testMode) return;
    if (document.pointerLockElement === this.canvas) return;
    if (!this.canvas) return;
    try {
      const request = this.canvas.requestPointerLock as (options?: {
        unadjustedMovement?: boolean;
      }) => Promise<void> | void;
      const result = request.call(this.canvas, { unadjustedMovement: true });
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          try {
            this.canvas?.requestPointerLock();
          } catch {
            /* pointer lock unavailable */
          }
        });
      }
    } catch {
      try {
        this.canvas.requestPointerLock();
      } catch {
        /* pointer lock unavailable */
      }
    }
  }

  releasePointerLock(): void {
    if (this.testMode) return;
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
  }

  private syncEdges(action: InputAction): void {
    if (action === 'jump') this.jumpPressed = true;
    if (action === 'crouch') this.crouchPressed = true;
    if (action === 'interact') {
      this.interactPressed = true;
      this.onInteraction?.();
    }
  }

  private actionForCode(code: string): InputAction | null {
    for (const action of Object.keys(ACTION_KEYS) as InputAction[]) {
      if (ACTION_KEYS[action].includes(code)) return action;
    }
    return null;
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    if (event.code === 'KeyR' && !event.repeat) {
      this.restartPressed = true;
    }
    if (event.code === 'Escape' && !event.repeat) {
      this.onPause?.();
    }

    const action = this.actionForCode(event.code);
    if (action) {
      if (event.code === 'Space' || event.code === 'ControlLeft' || event.code === 'ControlRight') {
        event.preventDefault();
      }
      if (!this.keys.has(event.code) && !event.repeat) {
        this.syncEdges(action);
      }
      this.keys.add(event.code);
    }
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private handleMouseMove = (event: MouseEvent): void => {
    if (!this.pointerLocked) return;
    this.mouseDX += event.movementX;
    this.mouseDY += event.movementY;
  };

  private handleBlur = (): void => {
    this.keys.clear();
    if (!this.testMode) this.onPause?.();
  };

  private handlePointerLockChange = (): void => {
    this.mouseDX = 0;
    this.mouseDY = 0;
    if (!this.pointerLocked) {
      this.keys.clear();
      this.onPause?.();
    }
  };

  private handleCanvasClick = (): void => {
    if (!this.pointerLocked) this.requestPointerLock();
  };

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.canvas?.removeEventListener('click', this.handleCanvasClick);
  }
}
