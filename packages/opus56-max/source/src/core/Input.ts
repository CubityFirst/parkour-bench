import type { PlayerInput } from '../player/PlayerController.ts';

/** Keys the game uses. Physical positions, so WASD works on any layout. */
const FORWARD = ['KeyW', 'ArrowUp'];
const BACK = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const SPRINT = ['ShiftLeft', 'ShiftRight'];
const SLIDE = ['ControlLeft', 'ControlRight', 'KeyC'];
const JUMP = 'Space';
const VAULT = 'KeyE';
const RESTART = 'KeyR';
const PAUSE = 'Escape';

const GAME_KEYS = new Set([
  ...FORWARD, ...BACK, ...LEFT, ...RIGHT, ...SPRINT, ...SLIDE, JUMP, VAULT, RESTART, PAUSE,
]);

/** Radians of view rotation per pixel of mouse movement at sensitivity 1. */
const RADIANS_PER_PIXEL = 0.0021;
/** Chrome refuses a new pointer lock for a moment after Esc ended the last one. */
const LOCK_RETRY_MS = 120;
const LOCK_TIMEOUT_MS = 2200;

interface KeyboardLock {
  lock?: (codes?: string[]) => Promise<void>;
  unlock?: () => void;
}

/**
 * Turns browser events into one tidy snapshot per simulation tick. Presses are
 * remembered until a tick consumes them, so a quick tap is never lost however
 * low the frame rate is.
 */
export class Input {
  /** Called when the mouse leaves the game, by Esc or by switching windows. */
  onReleased: () => void = () => {};
  onPauseKey: () => void = () => {};

  sensitivity = 1;
  /** While true, game keys are kept from the browser. */
  active = false;

  private readonly element: HTMLElement;
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private turnX = 0;
  private turnY = 0;
  private lastMove = 0;
  /** Mouse look without pointer lock, for places where the lock is not allowed. */
  private unlockedLook = false;
  private wantsLock = false;
  private keysLocked = false;
  private readonly snapshot: PlayerInput = {
    strafe: 0,
    forward: 0,
    sprint: false,
    jumpHeld: false,
    slideHeld: false,
    jumpPressed: false,
    slidePressed: false,
    vaultPressed: false,
    yaw: 0,
  };
  private readonly listeners = new AbortController();

  constructor(element: HTMLElement) {
    this.element = element;
    const { signal } = this.listeners;
    window.addEventListener('keydown', this.onKeyDown, { signal });
    window.addEventListener('keyup', this.onKeyUp, { signal });
    window.addEventListener('blur', this.onBlur, { signal });
    document.addEventListener('mousemove', this.onMouseMove, { signal });
    document.addEventListener('pointerlockchange', this.onLockChange, { signal });
    // The right button does nothing in the game, so its menu would only be in the way.
    element.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
  }

  get isLocked(): boolean {
    return document.pointerLockElement === this.element;
  }

  /** True while the browser leaves every game key to the game, even Ctrl+W. */
  get ownsKeyboard(): boolean {
    return this.keysLocked && document.fullscreenElement !== null;
  }

  /** How far the view has turned since the last call, in radians. */
  takeLook(): { yaw: number; pitch: number } {
    const scale = RADIANS_PER_PIXEL * this.sensitivity;
    const look = { yaw: -this.turnX * scale, pitch: -this.turnY * scale };
    this.turnX = 0;
    this.turnY = 0;
    return look;
  }

  /** The state of the controls for one tick. Consumes pending presses. */
  takeTick(yaw: number): PlayerInput {
    const { snapshot } = this;
    const any = (codes: readonly string[]): boolean => codes.some((code) => this.held.has(code));
    snapshot.strafe = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0);
    snapshot.forward = (any(FORWARD) ? 1 : 0) - (any(BACK) ? 1 : 0);
    snapshot.sprint = any(SPRINT);
    snapshot.jumpHeld = this.held.has(JUMP);
    snapshot.slideHeld = any(SLIDE);
    snapshot.jumpPressed = this.pressed.delete(JUMP);
    snapshot.vaultPressed = this.pressed.delete(VAULT);
    snapshot.slidePressed = false;
    for (const code of SLIDE) if (this.pressed.delete(code)) snapshot.slidePressed = true;
    snapshot.yaw = yaw;
    return snapshot;
  }

  get restartHeld(): boolean {
    return this.held.has(RESTART);
  }

  takeRestart(): boolean {
    return this.pressed.delete(RESTART);
  }

  /** Forgets everything held or pending, for example after a pause. */
  clear(): void {
    this.held.clear();
    this.pressed.clear();
    this.turnX = 0;
    this.turnY = 0;
  }

  /**
   * Captures the mouse. Must be called from a click or key press. Resolves to
   * false if the browser never allows it, in which case mouse look still works
   * from plain mouse movement.
   */
  async capture(): Promise<boolean> {
    this.wantsLock = true;
    this.unlockedLook = false;
    const deadline = performance.now() + LOCK_TIMEOUT_MS;
    while (this.wantsLock) {
      if (this.isLocked) return true;
      if (await this.requestLock()) return true;
      if (performance.now() > deadline) break;
      await new Promise((resolve) => setTimeout(resolve, LOCK_RETRY_MS));
    }
    if (this.wantsLock) this.unlockedLook = true;
    return false;
  }

  private async requestLock(): Promise<boolean> {
    if (!this.element.requestPointerLock) return false;
    const arrived = new Promise<boolean>((resolve) => {
      const done = (locked: boolean) => (): void => {
        document.removeEventListener('pointerlockchange', changed);
        document.removeEventListener('pointerlockerror', failed);
        resolve(locked);
      };
      const changed = done(true);
      const failed = done(false);
      document.addEventListener('pointerlockchange', changed, { once: true });
      document.addEventListener('pointerlockerror', failed, { once: true });
      setTimeout(failed, 600);
    });
    try {
      // Raw movement without the system's acceleration, where supported.
      await this.element.requestPointerLock({ unadjustedMovement: true });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'NotSupportedError') {
        try {
          await this.element.requestPointerLock();
        } catch {
          return false;
        }
      } else {
        return false;
      }
    }
    return this.isLocked || ((await arrived) && this.isLocked);
  }

  release(): void {
    this.wantsLock = false;
    this.unlockedLook = false;
    if (this.isLocked) document.exitPointerLock();
  }

  /**
   * Fullscreen, and with it the right to use keys such as Ctrl+W that would
   * otherwise close the tab in the middle of a slide.
   */
  async enterFullscreen(): Promise<void> {
    const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
      if (document.fullscreenElement && keyboard?.lock) {
        await keyboard.lock([...GAME_KEYS]);
        this.keysLocked = true;
      }
    } catch {
      // Not allowed here. The game works in a window just as well.
    }
  }

  dispose(): void {
    this.release();
    this.listeners.abort();
  }

  // --------------------------------------------------------------- events

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!GAME_KEYS.has(event.code)) return;
    if (event.code === PAUSE) {
      if (!event.repeat) this.onPauseKey();
      return;
    }
    if (!this.active) return;
    event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);
    this.pressed.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
    if (this.active && GAME_KEYS.has(event.code)) event.preventDefault();
  };

  private readonly onBlur = (): void => {
    this.clear();
    if (this.active) this.onReleased();
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.active || !(this.isLocked || this.unlockedLook)) return;
    const size = Math.hypot(event.movementX, event.movementY);
    // Some drivers report a single huge jump now and then. A real flick builds
    // up over several events, so a lone spike is safe to drop.
    const spike = size > 320 && size > this.lastMove * 12;
    this.lastMove = size;
    if (spike) return;
    this.turnX += event.movementX;
    this.turnY += event.movementY;
  };

  private readonly onLockChange = (): void => {
    if (this.isLocked) {
      this.lastMove = 0;
      return;
    }
    if (this.active && !this.unlockedLook) this.onReleased();
  };
}
