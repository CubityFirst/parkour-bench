import { PlayerInputState } from './ParkourSystem';

export interface ControllerCallbacks {
  onPointerLockChange?: (locked: boolean) => void;
  onRestartCheckpoint?: () => void;
  onPauseRequested?: () => void;
  onMouseLook?: (dx: number, dy: number) => void;
}

export class PlayerController {
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: ControllerCallbacks;

  private readonly keysDown = new Set<string>();
  private jumpQueued = false;
  private slideQueued = false;
  private vaultQueued = false;
  private enabled = false;
  public isPointerLocked = false;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onMouseMoveBound: (e: MouseEvent) => void;
  private readonly onPointerLockChangeBound: () => void;
  private readonly onBlurBound: () => void;

  constructor(canvas: HTMLCanvasElement, callbacks: ControllerCallbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onPointerLockChangeBound = this.handlePointerLockChange.bind(this);
    this.onBlurBound = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clearInputs();
    }
  }

  public requestPointerLock(): void {
    try {
      const result = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Pointer lock rejection (e.g. rapid Escape) handled cleanly via pointerlockchange
        });
      }
    } catch {
      // Ignore if unavailable
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  public clearInputs(): void {
    this.keysDown.clear();
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
  }

  public consumeInput(): PlayerInputState {
    const state: PlayerInputState = {
      forward: this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp'),
      backward: this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown'),
      left: this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft'),
      right: this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight'),
      sprint: this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight'),
      jumpHeld: this.keysDown.has('Space'),
      jumpPressed: this.jumpQueued,
      slideHeld:
        this.keysDown.has('ControlLeft') ||
        this.keysDown.has('ControlRight') ||
        this.keysDown.has('KeyC'),
      slidePressed: this.slideQueued,
      vaultPressed: this.vaultQueued,
    };

    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    return state;
  }

  public getStrafeAxis(): number {
    const r = this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight') ? 1 : 0;
    const l = this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft') ? 1 : 0;
    return r - l;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      if (this.enabled && !this.isPointerLocked) {
        this.callbacks.onPauseRequested?.();
      }
      return;
    }

    if (!this.enabled) return;

    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (e.code === 'Space') this.jumpQueued = true;
      if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') {
        this.slideQueued = true;
      }
      if (e.code === 'KeyE') this.vaultQueued = true;
      if (e.code === 'KeyR') {
        this.callbacks.onRestartCheckpoint?.();
      }
    }

    this.keysDown.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysDown.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.enabled || !this.isPointerLocked) return;
    // Clamp extreme browser spike deltas on initial pointer lock acquisition
    const dx = Math.max(-140, Math.min(140, e.movementX || 0));
    const dy = Math.max(-140, Math.min(140, e.movementY || 0));
    this.callbacks.onMouseLook?.(dx, dy);
  }

  private handlePointerLockChange(): void {
    this.isPointerLocked = document.pointerLockElement === this.canvas;
    if (!this.isPointerLocked) {
      this.clearInputs();
    }
    this.callbacks.onPointerLockChange?.(this.isPointerLocked);
  }

  private handleBlur(): void {
    this.clearInputs();
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.removeEventListener('blur', this.onBlurBound);
  }
}
