/**
 * Keyboard, mouse and pointer lock. Presses are queued until a simulation step
 * consumes them, so a tap between two frames is never lost.
 */

import { idleIntent, type Intent } from '../player/PlayerController.ts';

const FORWARD = ['KeyW', 'ArrowUp'];
const BACK = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const SPRINT = ['ShiftLeft', 'ShiftRight'];
const JUMP = ['Space'];
const SLIDE = ['KeyC', 'ControlLeft', 'ControlRight'];
const ACTION = ['KeyE'];
const GAME_KEYS = new Set([...FORWARD, ...BACK, ...LEFT, ...RIGHT, ...SPRINT, ...JUMP, ...SLIDE, ...ACTION, 'KeyR']);

export interface InputHandlers {
  pause(): void;
  restart(): void;
  lockChanged(locked: boolean): void;
}

export class Input {
  /** Gameplay keys are only read and swallowed while this is true. */
  active = false;
  private readonly held = new Set<string>();
  private jumpPressed = false;
  private slidePressed = false;
  private actionPressed = false;
  private lookX = 0;
  private lookY = 0;
  private readonly canvas: HTMLCanvasElement;
  private readonly handlers: InputHandlers;

  constructor(canvas: HTMLCanvasElement, handlers: InputHandlers) {
    this.canvas = canvas;
    this.handlers = handlers;

    window.addEventListener('keydown', (event) => this.keyDown(event));
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('mousemove', (event) => {
      if (!this.active || !this.locked) return;
      // Some browsers report one huge jump right after locking.
      if (Math.abs(event.movementX) > 600 || Math.abs(event.movementY) > 600) return;
      this.lookX += event.movementX || 0;
      this.lookY += event.movementY || 0;
    });
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('pointerlockchange', () => {
      if (!this.locked) this.clear();
      this.handlers.lockChanged(this.locked);
    });
  }

  get locked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  /** Ask for the mouse. Browsers may refuse, so callers check `locked` after. */
  async lock(): Promise<void> {
    if (this.locked || !this.canvas.requestPointerLock) return;
    try {
      await this.canvas.requestPointerLock({ unadjustedMovement: true });
    } catch {
      try {
        await this.canvas.requestPointerLock();
      } catch {
        // Refused (for example straight after Esc); the player can click again.
      }
    }
  }

  unlock(): void {
    if (this.locked) document.exitPointerLock();
  }

  clear(): void {
    this.held.clear();
    this.jumpPressed = this.slidePressed = this.actionPressed = false;
    this.lookX = this.lookY = 0;
  }

  /** Mouse movement since the last call. */
  takeLook(): [number, number] {
    const look: [number, number] = [this.lookX, this.lookY];
    this.lookX = this.lookY = 0;
    return look;
  }

  get strafe(): number {
    return (this.down(RIGHT) ? 1 : 0) - (this.down(LEFT) ? 1 : 0);
  }

  /** The current controls as movement intent; consumes queued presses. */
  intent(yaw: number): Intent {
    const intent: Intent = {
      ...idleIntent(yaw),
      forward: (this.down(FORWARD) ? 1 : 0) - (this.down(BACK) ? 1 : 0),
      strafe: this.strafe,
      sprint: this.down(SPRINT),
      jump: this.down(JUMP) || this.jumpPressed,
      jumpPressed: this.jumpPressed,
      slide: this.down(SLIDE),
      slidePressed: this.slidePressed,
      actionPressed: this.actionPressed,
    };
    this.jumpPressed = this.slidePressed = this.actionPressed = false;
    return intent;
  }

  private down(codes: string[]): boolean {
    return codes.some((code) => this.held.has(code));
  }

  private keyDown(event: KeyboardEvent): void {
    if (!this.active) return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
      event.preventDefault();
      this.handlers.pause();
      return;
    }
    // Ctrl is the slide key: keep Ctrl+S, Ctrl+D and friends from firing.
    if (GAME_KEYS.has(event.code) || event.ctrlKey) event.preventDefault();
    // Auto-repeat still marks a key as held, so one kept down through a pause
    // carries on; it just isn't a fresh press.
    this.held.add(event.code);
    if (event.repeat) return;
    if (JUMP.includes(event.code)) this.jumpPressed = true;
    else if (SLIDE.includes(event.code)) this.slidePressed = true;
    else if (ACTION.includes(event.code)) this.actionPressed = true;
    else if (event.code === 'KeyR') this.handlers.restart();
  }
}
