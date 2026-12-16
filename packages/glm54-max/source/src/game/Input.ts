/**
 * Input - keyboard state, pointer-lock mouse look and per-step polling.
 *
 * Key edges (pressed since the last physics step) are buffered so a quick tap
 * between two fixed steps is never lost, and jump buffering in the controller
 * makes such taps forgiving even at low frame rates.
 *
 * A small debug interface (debugSetKey / debugPress / debugSetYaw) lets
 * automated tests drive the exact same input path as a human player.
 */

export interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  yaw: number;
}

export const KEY = {
  FORWARD: ['KeyW', 'ArrowUp'],
  BACK: ['KeyS', 'ArrowDown'],
  LEFT: ['KeyA', 'ArrowLeft'],
  RIGHT: ['KeyD', 'ArrowRight'],
  SPRINT: ['ShiftLeft', 'ShiftRight'],
  JUMP: ['Space'],
  SLIDE: ['ControlLeft', 'ControlRight', 'KeyC'],
  VAULT: ['KeyE'],
} as const;

const BLOCK_DEFAULT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
const MOUSE_SENSITIVITY = 0.0022;

export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;

  private readonly keys = new Set<string>();
  private readonly pressed = new Set<string>();
  private mouseDX = 0;
  private mouseDY = 0;
  private readonly canvas: HTMLCanvasElement;
  private debugYaw: number | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.reset);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.reset);
    document.removeEventListener('mousemove', this.onMouseMove);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (BLOCK_DEFAULT.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    this.pressed.add(e.code);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.isLocked()) return;
    // Guard against the occasional huge movement spike some drivers report.
    const dx = Math.max(-250, Math.min(250, e.movementX || 0));
    const dy = Math.max(-250, Math.min(250, e.movementY || 0));
    this.mouseDX += dx;
    this.mouseDY += dy;
  };

  isLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  /** Applies accumulated mouse movement to the look angles. Call once per rendered frame. */
  applyMouse(): void {
    if (this.mouseDX === 0 && this.mouseDY === 0) return;
    const k = MOUSE_SENSITIVITY * this.sensitivity;
    this.yaw -= this.mouseDX * k;
    this.pitch -= this.mouseDY * k;
    this.pitch = Math.max(-1.52, Math.min(1.52, this.pitch));
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  /** Builds the input snapshot for one physics step and consumes key edges. */
  poll(): InputState {
    const has = (codes: readonly string[]): boolean => codes.some((c) => this.keys.has(c));
    const edge = (codes: readonly string[]): boolean => codes.some((c) => this.pressed.has(c));
    const state: InputState = {
      forward: has(KEY.FORWARD),
      back: has(KEY.BACK),
      left: has(KEY.LEFT),
      right: has(KEY.RIGHT),
      sprint: has(KEY.SPRINT),
      jumpHeld: has(KEY.JUMP),
      jumpPressed: edge(KEY.JUMP),
      slideHeld: has(KEY.SLIDE),
      slidePressed: edge(KEY.SLIDE),
      vaultPressed: edge(KEY.VAULT),
      yaw: this.debugYaw ?? this.yaw,
    };
    this.pressed.clear();
    return state;
  }

  isDown(code: string): boolean {
    return this.keys.has(code);
  }

  /** Clears all held keys (used when pausing so nothing stays stuck). */
  reset = (): void => {
    this.keys.clear();
    this.pressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  };

  // ---- debug / automation -------------------------------------------------

  debugSetKey(code: string, down: boolean): void {
    if (down) {
      if (!this.keys.has(code)) this.pressed.add(code);
      this.keys.add(code);
    } else {
      this.keys.delete(code);
    }
  }

  debugPress(code: string): void {
    this.pressed.add(code);
    this.keys.add(code);
  }

  debugSetYaw(yaw: number | null): void {
    this.debugYaw = yaw;
  }

  /** Forces the look angles (used by respawn and automated tests). */
  setLook(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }
}
