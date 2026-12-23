/**
 * Keyboard, mouse and pointer-lock handling. Turns raw browser events into one `InputFrame` per
 * fixed physics tick plus an accumulated look delta per rendered frame. No game rules live here.
 */
import type { InputFrame } from '../player/PlayerTypes';
import { BASE_LOOK_RADIANS_PER_PIXEL, type Settings } from '../core/Settings';

/** Keys that are not movement: reported once per press through `Input.onAction`. */
export type InputAction = 'pause' | 'restartCheckpoint' | 'restartRun';

const FORWARD = ['KeyW', 'ArrowUp'];
const BACKWARD = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const SPRINT = ['ShiftLeft', 'ShiftRight'];
const JUMP = ['Space'];
const SLIDE = ['ControlLeft', 'ControlRight', 'KeyC'];
const INTERACT = ['KeyE'];

/** Keys whose browser default (scrolling, Ctrl+S, Ctrl+D ...) must not fire during play. */
const GAME_KEYS = new Set<string>([
  ...FORWARD, ...BACKWARD, ...LEFT, ...RIGHT, ...SPRINT, ...JUMP, ...SLIDE, ...INTERACT, 'KeyR', 'Backspace', 'Tab',
]);

/**
 * The most one mouse event may turn the view, in radians: half a turn. No hand does that between two events,
 * so a report that claims more is the backlog of a stall or a driver glitch and is cut down to this much. It is
 * a limit on the angle, not on the counts, and it limits instead of discarding: a count limit that suits one
 * mouse throws away the fast flicks of another with four times the resolution.
 */
const MAX_LOOK_PER_EVENT = Math.PI;

const KEY_NAME_TO_CODE: Readonly<Record<string, string>> = {
  w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', c: 'KeyC', e: 'KeyE', r: 'KeyR',
  ' ': 'Space', spacebar: 'Space', shift: 'ShiftLeft', control: 'ControlLeft', escape: 'Escape', esc: 'Escape',
  arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight',
  backspace: 'Backspace', enter: 'Enter', tab: 'Tab',
};

/**
 * Physical key of an event. `code` is layout independent (WASD stays where it is on AZERTY);
 * events without a code (some synthetic or remapped inputs) fall back to the key name.
 */
function physicalKey(event: KeyboardEvent): string {
  if (event.code) return event.code;
  return KEY_NAME_TO_CODE[(event.key ?? '').toLowerCase()] ?? '';
}

export class Input {
  /** Called once per press of a non-movement key while gameplay input is enabled. */
  onAction: (action: InputAction) => void = () => {};

  private readonly held = new Set<string>();
  private jumpEdge = false;
  private slideEdge = false;
  private interactEdge = false;
  private lookPixelsX = 0;
  private lookPixelsY = 0;
  private gameplay = false;
  private override: InputFrame | null = null;
  private readonly abort = new AbortController();

  constructor(private readonly settings: Settings) {
    const options = { signal: this.abort.signal } as const;
    window.addEventListener('keydown', this.onKeyDown, options);
    window.addEventListener('keyup', this.onKeyUp, options);
    window.addEventListener('blur', this.releaseAll, options);
    document.addEventListener('mousemove', this.onMouseMove, options);
    document.addEventListener('visibilitychange', this.releaseAll, options);
    // The context menu would steal the pointer mid-run.
    window.addEventListener('contextmenu', this.onContextMenu, options);
  }

  dispose(): void {
    this.abort.abort();
    this.releaseAll();
  }

  /**
   * Gameplay input is only read while a run is live and the mouse is captured. Keys that are
   * physically down stay down across the switch (holding forward through the Start click, or
   * through a pause, keeps working); presses and mouse travel from before it are dropped.
   */
  setGameplayEnabled(enabled: boolean): void {
    if (this.gameplay === enabled) return;
    this.gameplay = enabled;
    this.clearTransient();
  }

  get gameplayEnabled(): boolean {
    return this.gameplay;
  }

  /** Test hook: replace keyboard state with a fixed frame (null returns control to the keyboard). */
  setOverride(frame: InputFrame | null): void {
    this.override = frame ? { ...frame } : null;
  }

  /**
   * Fill `frame` for one fixed tick. Edge flags (`jumpPressed` ...) are true for exactly one tick
   * per key press, however many ticks or rendered frames happen in between.
   */
  sampleFrame(frame: InputFrame): InputFrame {
    if (this.override) {
      Object.assign(frame, this.override);
      // An override's edges also fire once.
      this.override.jumpPressed = false;
      this.override.slidePressed = false;
      this.override.interactPressed = false;
      return frame;
    }
    const forward = this.any(FORWARD) ? 1 : 0;
    const backward = this.any(BACKWARD) ? 1 : 0;
    const left = this.any(LEFT) ? 1 : 0;
    const right = this.any(RIGHT) ? 1 : 0;
    frame.moveZ = forward - backward;
    frame.moveX = right - left;
    const shift = this.any(SPRINT);
    // With "always sprint" on, Shift becomes the key that slows to a run instead.
    frame.sprint = this.settings.value.alwaysSprint ? !shift : shift;
    frame.jump = this.any(JUMP);
    frame.slide = this.any(SLIDE);
    frame.jumpPressed = this.jumpEdge;
    frame.slidePressed = this.slideEdge;
    frame.interactPressed = this.interactEdge;
    this.jumpEdge = false;
    this.slideEdge = false;
    this.interactEdge = false;
    return frame;
  }

  /**
   * Mouse movement since the last call, converted to look angles in radians.
   * Positive yaw turns left, positive pitch looks up.
   */
  consumeLook(out: { yaw: number; pitch: number }): void {
    const settings = this.settings.value;
    const scale = BASE_LOOK_RADIANS_PER_PIXEL * settings.mouseSensitivity;
    out.yaw = -this.lookPixelsX * scale;
    out.pitch = -this.lookPixelsY * scale * (settings.invertY ? -1 : 1);
    this.lookPixelsX = 0;
    this.lookPixelsY = 0;
  }

  private any(codes: readonly string[]): boolean {
    for (const code of codes) if (this.held.has(code)) return true;
    return false;
  }

  /** Forget presses and mouse travel that have not been consumed yet. */
  private clearTransient(): void {
    this.jumpEdge = false;
    this.slideEdge = false;
    this.interactEdge = false;
    this.lookPixelsX = 0;
    this.lookPixelsY = 0;
  }

  /** The window lost the keyboard: key-up events will not arrive, so nothing can be assumed held. */
  private readonly releaseAll = (): void => {
    this.held.clear();
    this.clearTransient();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const code = physicalKey(event);
    if (!code) return;
    const fresh = !event.repeat && !this.held.has(code);
    // Tracked even while a menu is open, so a key already down when play starts or resumes counts.
    if (fresh) this.held.add(code);
    if (!this.gameplay) return;
    // Escape reaches the page when the mouse is not natively captured (or the keyboard is locked in fullscreen).
    if (code === 'Escape') {
      event.preventDefault();
      if (fresh) this.onAction('pause');
      return;
    }
    if (GAME_KEYS.has(code)) event.preventDefault();
    if (!fresh) return;
    if (JUMP.includes(code)) this.jumpEdge = true;
    else if (SLIDE.includes(code)) this.slideEdge = true;
    else if (INTERACT.includes(code)) this.interactEdge = true;
    else if (code === 'KeyR') this.onAction('restartCheckpoint');
    else if (code === 'Backspace') this.onAction('restartRun');
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(physicalKey(event));
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.gameplay || !document.pointerLockElement) return;
    const limit = MAX_LOOK_PER_EVENT / (BASE_LOOK_RADIANS_PER_PIXEL * this.settings.value.mouseSensitivity);
    this.lookPixelsX += Math.max(-limit, Math.min(limit, event.movementX || 0));
    this.lookPixelsY += Math.max(-limit, Math.min(limit, event.movementY || 0));
  };

  private readonly onContextMenu = (event: Event): void => {
    if (this.gameplay) event.preventDefault();
  };
}

/**
 * Pointer Lock wrapper. Browsers refuse a new lock for about a second after the player presses
 * Escape, and some never fire the change event, so the state is exposed for polling as well as
 * through callbacks, and a refused request is reported instead of being silently lost.
 */
export class PointerLock {
  private readonly abort = new AbortController();
  private lastKnown = false;
  private pendingRequests = 0;

  constructor(
    private readonly element: HTMLElement,
    private readonly onChange: (locked: boolean) => void,
    private readonly onRefused: () => void,
  ) {
    const options = { signal: this.abort.signal } as const;
    document.addEventListener('pointerlockchange', this.sync, options);
    document.addEventListener('pointerlockerror', this.refused, options);
    this.lastKnown = this.locked;
  }

  get supported(): boolean {
    return typeof this.element.requestPointerLock === 'function';
  }

  get locked(): boolean {
    return !!document.pointerLockElement;
  }

  /** Must be called from a user gesture (click or key press). */
  request(): void {
    if (this.locked) {
      this.sync();
      return;
    }
    if (!this.supported) {
      this.onRefused();
      return;
    }
    // Ask for raw, unaccelerated mouse input first; not every platform supports it.
    this.tryRequest({ unadjustedMovement: true }, () => this.tryRequest(undefined, this.onRefused));
  }

  exit(): void {
    if (document.pointerLockElement && typeof document.exitPointerLock === 'function') document.exitPointerLock();
  }

  /** Call once per frame: catches lock changes that arrive without an event. */
  poll(): void {
    this.sync();
  }

  dispose(): void {
    this.abort.abort();
  }

  private tryRequest(options: PointerLockOptions | undefined, onFail: () => void): void {
    let result: unknown;
    try {
      result = options ? this.element.requestPointerLock(options) : this.element.requestPointerLock();
    } catch {
      onFail();
      return;
    }
    if (result && typeof (result as Promise<void>).then === 'function') {
      // Promise-based browsers: the promise decides, so the error event of a first attempt cannot
      // report a refusal while the fallback attempt is still on its way.
      this.pendingRequests++;
      (result as Promise<void>).then(
        () => {
          this.pendingRequests--;
          this.sync();
        },
        () => {
          this.pendingRequests--;
          onFail();
        },
      );
    }
  }

  private readonly sync = (): void => {
    const locked = this.locked;
    if (locked === this.lastKnown) return;
    this.lastKnown = locked;
    this.onChange(locked);
  };

  private readonly refused = (): void => {
    if (this.pendingRequests === 0 && !this.locked) this.onRefused();
  };
}
