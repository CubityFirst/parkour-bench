import type { InputFrame } from '../player/PlayerController';

/**
 * Keyboard + pointer-lock mouse input. Mouse deltas are accumulated and then
 * smoothed into the view angles so looking around feels weighty but precise.
 */
export class InputManager {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  pointerLocked = false;
  /** When false, gameplay keys are ignored (menus are open). */
  enabled = false;

  onRestart?: () => void;
  onPause?: () => void;
  onLockChange?: (locked: boolean) => void;
  onFirstInput?: () => void;

  private keys = new Set<string>();
  private jumpQueued = false;
  private interactQueued = false;
  private targetYaw = 0;
  private targetPitch = 0;
  private mouseDX = 0;
  private mouseDY = 0;
  private hadInput = false;

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Tab') e.preventDefault();
    if (this.enabled) {
      if (['Space', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR', 'ShiftLeft'].includes(e.code)) {
        e.preventDefault();
      }
    }
    if (e.repeat) return;
    this.keys.add(e.code);

    if (!this.enabled) return;

    if (e.code === 'Space') this.jumpQueued = true;
    if (e.code === 'KeyE') this.interactQueued = true;
    if (e.code === 'KeyR') this.onRestart?.();
    if (e.code === 'Escape') this.onPause?.();

    if (!this.hadInput) {
      this.hadInput = true;
      this.onFirstInput?.();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent) => {
    if (!this.pointerLocked || !this.enabled) return;
    this.mouseDX += e.movementX || 0;
    this.mouseDY += e.movementY || 0;
  };

  private readonly onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
    this.onLockChange?.(this.pointerLocked);
  };

  private readonly onBlur = () => {
    this.keys.clear();
  };

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  requestLock(): void {
    if (document.pointerLockElement === this.canvas) return;
    const p = this.canvas.requestPointerLock?.();
    if (p && typeof (p as Promise<void>).catch === 'function') {
      (p as Promise<void>).catch(() => {
        /* pointer lock can be refused without a user gesture; ignore */
      });
    }
  }

  releaseLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  setLook(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.targetYaw = yaw;
    this.pitch = pitch;
    this.targetPitch = pitch;
  }

  /** Builds the frame consumed by the controller, applying mouse smoothing. */
  update(dt: number): InputFrame {
    const sens = 0.0021 * this.sensitivity;
    this.targetYaw -= this.mouseDX * sens;
    this.targetPitch -= this.mouseDY * sens;
    this.mouseDX = 0;
    this.mouseDY = 0;

    const maxPitch = Math.PI / 2 - 0.06;
    this.targetPitch = Math.max(-maxPitch, Math.min(maxPitch, this.targetPitch));
    // keep yaw bounded so the float never drifts
    if (this.targetYaw > Math.PI) this.targetYaw -= Math.PI * 2;
    if (this.targetYaw < -Math.PI) this.targetYaw += Math.PI * 2;

    const k = 1 - Math.exp(-28 * dt);
    this.yaw += shortestAngle(this.yaw, this.targetYaw) * k;
    this.pitch += (this.targetPitch - this.pitch) * k;

    const frame: InputFrame = {
      moveZ: 0,
      moveX: 0,
      jumpHeld: this.keys.has('Space'),
      jumpPressed: this.jumpQueued,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      slide: this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC'),
      interactPressed: this.interactQueued,
      yaw: this.yaw,
      pitch: this.pitch,
    };

    if (this.enabled) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) frame.moveZ += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) frame.moveZ -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) frame.moveX += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) frame.moveX -= 1;
    }

    this.jumpQueued = false;
    this.interactQueued = false;
    return frame;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }
}

function shortestAngle(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
