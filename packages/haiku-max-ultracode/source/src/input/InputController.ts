import type { PlayerInput } from '../player/PlayerController.js';

const FORWARD = ['KeyW'];
const BACK = ['KeyS'];
const LEFT = ['KeyA'];
const RIGHT = ['KeyD'];
const SPRINT = ['ShiftLeft', 'ShiftRight'];
const JUMP = ['Space'];
const SLIDE = ['ControlLeft', 'ControlRight', 'KeyC'];
const VAULT = ['KeyE'];
/** Keys the game uses while the mouse is captured. Their default browser action is suppressed. */
const GAME_KEYS = new Set<string>([...FORWARD, ...BACK, ...LEFT, ...RIGHT, ...SPRINT, ...JUMP, ...SLIDE, ...VAULT, 'KeyR', 'Escape']);

/**
 * Keyboard and mouse input. Held keys feed movement every fixed step. Presses are edge events that
 * are queued until a fixed step consumes them, so a press between frames is never lost.
 */
export class InputController {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  private disposed = false;

  /** True while the browser has the mouse captured (the game is being played). */
  locked = false;
  onLockChange: ((locked: boolean) => void) | null = null;

  constructor(private readonly target: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  /** Builds the input for one fixed step. Edge presses are consumed here. */
  sample(): PlayerInput {
    return {
      forward: (this.isHeld(FORWARD) ? 1 : 0) - (this.isHeld(BACK) ? 1 : 0),
      strafe: this.moveStrafe(),
      sprint: this.isHeld(SPRINT),
      jumpHeld: this.isHeld(JUMP),
      jumpPressed: this.consume(JUMP),
      slidePressed: this.consume(SLIDE),
      vaultPressed: this.consume(VAULT),
    };
  }

  /** Current strafe axis (D = +1, A = -1). Used for camera roll, not for the physics step. */
  moveStrafe(): number {
    return (this.isHeld(RIGHT) ? 1 : 0) - (this.isHeld(LEFT) ? 1 : 0);
  }

  /** Consumes one press of a specific key code (for example 'KeyR' or 'Escape'). */
  consumeEdge(code: string): boolean {
    return this.pressed.delete(code);
  }

  /** Drops queued presses, so a key pressed in a menu does not fire when play resumes. */
  clearEdges(): void {
    this.pressed.clear();
  }

  /** Returns the mouse movement since the last call, or null when there was none. */
  takeLook(): { dx: number; dy: number } | null {
    if (this.lookX === 0 && this.lookY === 0) return null;
    const look = { dx: this.lookX, dy: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return look;
  }

  requestLock(): void {
    const result: unknown = this.target.requestPointerLock();
    if (result instanceof Promise) result.catch(() => undefined);
  }

  exitLock(): void {
    if (document.pointerLockElement === this.target) document.exitPointerLock();
  }

  releaseAll = (): void => {
    this.held.clear();
    this.pressed.clear();
    this.lookX = 0;
    this.lookY = 0;
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.releaseAll);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }

  private isHeld(codes: readonly string[]): boolean {
    return codes.some((code) => this.held.has(code));
  }

  private consume(codes: readonly string[]): boolean {
    let hit = false;
    for (const code of codes) {
      if (this.pressed.delete(code)) hit = true;
    }
    return hit;
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (this.locked && GAME_KEYS.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);
    this.pressed.add(event.code);
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private onMouseMove = (event: MouseEvent): void => {
    if (!this.locked) return;
    this.lookX += event.movementX;
    this.lookY += event.movementY;
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.target;
    this.locked = locked;
    if (!locked) this.releaseAll();
    this.onLockChange?.(locked);
  };
}
