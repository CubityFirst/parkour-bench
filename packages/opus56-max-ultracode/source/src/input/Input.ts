import type { PlayerIntent } from '../player/PlayerState';

type Action = 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide' | 'use' | 'restart';

const BINDINGS: Readonly<Record<string, Action>> = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'jump',
  ControlLeft: 'slide', ControlRight: 'slide', KeyC: 'slide',
  KeyE: 'use',
  KeyR: 'restart',
};

const RADIANS_PER_PIXEL = 0.0021;
const MAX_PITCH = 1.5;
/** Browsers occasionally report one absurd jump right after the pointer locks. */
const MAX_PIXELS_PER_EVENT = 700;
/**
 * Browsers refuse to hand the mouse back for a moment after Esc (1.25 s in
 * Chrome). Keep asking for this many milliseconds before giving up.
 */
const LOCK_PATIENCE = 1700;

/**
 * Keyboard and mouse. Tracks which actions are held, remembers fresh key
 * presses until the simulation has seen them, and owns the view angles.
 */
export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  invertY = false;
  /** Only while true do keys and mouse drive the game. */
  enabled = false;
  /** Called when the pointer is released without the game asking (Esc, alt-tab). */
  onPointerLost: () => void = () => {};

  private readonly held = new Map<string, Action>();
  private readonly pressed = new Set<Action>();
  private wantsLock = false;

  constructor(private readonly target: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onLockChange);
  }

  get pointerLocked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Asks for the mouse, patiently. Resolves false if the browser keeps refusing. */
  async lockPointer(): Promise<boolean> {
    this.wantsLock = true;
    const deadline = performance.now() + LOCK_PATIENCE;
    // Raw mouse input avoids the desktop's acceleration curve, but not every system offers it.
    let raw = true;
    while (this.wantsLock && !this.pointerLocked) {
      try {
        await this.target.requestPointerLock(raw ? { unadjustedMovement: true } : undefined);
        // Older browsers return nothing and report the outcome through an event instead.
        if (this.pointerLocked || await this.waitForLock()) return true;
      } catch (error) {
        if (raw && error instanceof DOMException && error.name === 'NotSupportedError') {
          raw = false;
          continue;
        }
      }
      if (performance.now() > deadline) {
        // One last try the plain way, in case raw input failed for a reason of its own.
        if (!raw) break;
        raw = false;
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 120));
      }
    }
    this.wantsLock = this.pointerLocked;
    return this.pointerLocked;
  }

  releasePointer(): void {
    this.wantsLock = false;
    if (this.pointerLocked) document.exitPointerLock();
  }

  /** Drops presses the simulation has not seen yet. Keys that are still down stay down. */
  forgetPresses(): void {
    this.pressed.clear();
  }

  look(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  /** True once per press. */
  take(action: Action): boolean {
    return this.pressed.delete(action);
  }

  /** Fills in the intent for one simulation step and uses up any fresh presses. */
  sample(intent: PlayerIntent): void {
    const { held } = this;
    let forward = 0;
    let strafe = 0;
    intent.sprint = false;
    intent.jumpHeld = false;
    intent.slideHeld = false;
    for (const action of new Set(held.values())) {
      if (action === 'forward') forward += 1;
      else if (action === 'back') forward -= 1;
      else if (action === 'right') strafe += 1;
      else if (action === 'left') strafe -= 1;
      else if (action === 'sprint') intent.sprint = true;
      else if (action === 'jump') intent.jumpHeld = true;
      else if (action === 'slide') intent.slideHeld = true;
    }
    intent.forward = forward;
    intent.strafe = strafe;
    intent.yaw = this.yaw;
    intent.jumpPressed = this.take('jump');
    intent.slidePressed = this.take('slide');
    intent.usePressed = this.take('use');
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const action = BINDINGS[event.code];
    if (!action) return;
    const fresh = !event.repeat && !this.held.has(event.code);
    // Tracked in menus too: whoever holds W while they press Resume expects to run.
    this.held.set(event.code, action);
    if (!this.enabled) return;
    // Stops the page scrolling on Space, and Ctrl/Shift combinations such as Ctrl+S or Ctrl+D.
    event.preventDefault();
    if (fresh) this.pressed.add(action);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  /** Without the focus, nobody tells us when keys are let go. */
  private readonly onBlur = (): void => {
    this.held.clear();
    this.pressed.clear();
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.enabled || !this.pointerLocked) return;
    const { movementX, movementY } = event;
    if (Math.abs(movementX) > MAX_PIXELS_PER_EVENT || Math.abs(movementY) > MAX_PIXELS_PER_EVENT) return;
    const scale = RADIANS_PER_PIXEL * this.sensitivity;
    this.yaw -= movementX * scale;
    const pitch = this.pitch - movementY * scale * (this.invertY ? -1 : 1);
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch));
  };

  private readonly onLockChange = (): void => {
    if (this.pointerLocked || !this.wantsLock) return;
    this.wantsLock = false;
    this.onPointerLost();
  };

  private waitForLock(): Promise<boolean> {
    return new Promise((resolve) => {
      const finish = (): void => {
        window.clearTimeout(timer);
        document.removeEventListener('pointerlockchange', finish);
        document.removeEventListener('pointerlockerror', finish);
        resolve(this.pointerLocked);
      };
      const timer = window.setTimeout(finish, 400);
      document.addEventListener('pointerlockchange', finish);
      document.addEventListener('pointerlockerror', finish);
    });
  }
}
