// Keyboard, mouse and pointer lock. Presses are latched until a physics step consumes
// them, so a quick tap between two frames is never lost.

import type { Command } from './PlayerController.ts';

const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR']);

export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  /** Gameplay keys are ignored while a menu is up. */
  enabled = false;
  onRespawn: () => void = () => {};
  onPause: () => void = () => {};

  private keys = new Set<string>();
  private jumpPressed = false;
  private slidePressed = false;
  private interactPressed = false;
  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.keyDown);
    window.addEventListener('keyup', this.keyUp);
    window.addEventListener('mousemove', this.mouseMove);
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('pointerlockchange', () => {
      // Esc releases the lock without sending a key event, so this is how we pause.
      if (!this.locked && this.enabled) this.onPause();
    });
  }

  get locked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  requestLock(): void {
    if (this.locked) return;
    // Browsers refuse a re-lock straight after Esc; the pause screen then stays up.
    try {
      const result = this.canvas.requestPointerLock() as unknown;
      if (result instanceof Promise) result.catch(() => this.onPause());
    } catch {
      this.onPause();
    }
  }

  releaseLock(): void {
    if (this.locked) document.exitPointerLock();
  }

  get moving(): boolean {
    return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].some((k) => this.keys.has(k));
  }

  clear(): void {
    this.keys.clear();
    this.jumpPressed = this.slidePressed = this.interactPressed = false;
  }

  /** The command for one physics step. */
  command(): Command {
    const has = (code: string) => this.keys.has(code);
    const command: Command = {
      forward: (has('KeyW') ? 1 : 0) - (has('KeyS') ? 1 : 0),
      strafe: (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0),
      sprint: has('ShiftLeft') || has('ShiftRight'),
      jump: has('Space'),
      jumpPressed: this.jumpPressed,
      slide: has('ControlLeft') || has('ControlRight') || has('KeyC'),
      slidePressed: this.slidePressed,
      interactPressed: this.interactPressed,
      yaw: this.yaw,
    };
    this.jumpPressed = this.slidePressed = this.interactPressed = false;
    return command;
  }

  private keyDown = (event: KeyboardEvent): void => {
    if (!this.enabled) return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
      this.onPause();
      return;
    }
    if (!GAME_KEYS.has(event.code)) return;
    // Stops page scrolling and most Ctrl shortcuts while sliding.
    event.preventDefault();
    if (event.repeat) return;
    this.keys.add(event.code);
    if (event.code === 'Space') this.jumpPressed = true;
    if (event.code === 'KeyC' || event.code.startsWith('Control')) this.slidePressed = true;
    if (event.code === 'KeyE') this.interactPressed = true;
    if (event.code === 'KeyR') this.onRespawn();
  };

  private keyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private mouseMove = (event: MouseEvent): void => {
    if (!this.enabled || !this.locked) return;
    // Some browsers occasionally report a huge jump right after locking.
    if (Math.abs(event.movementX) > 500 || Math.abs(event.movementY) > 500) return;
    const k = 0.0022 * this.sensitivity;
    this.yaw -= event.movementX * k;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - event.movementY * k));
  };
}
