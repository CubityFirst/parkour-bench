/**
 * Keyboard, mouse-look and pointer-lock input.
 *
 * Key state is collected from DOM events and handed to the fixed-step simulation one
 * `InputFrame` per tick, while the look angles are updated the moment the mouse moves and
 * read by the renderer every frame, so looking around never waits for a physics tick.
 * Automated tests can replace the keyboard and mouse with an input source function.
 */
import { createNeutralInput, type InputFrame, type PlayerState } from '../player/PlayerTypes';
import type { Settings } from './Settings';

/** Replaces keyboard and mouse: called once per fixed tick with the live player state. */
export type InputSource = (state: PlayerState) => InputFrame;

/** One-shot key commands that are not part of the per-tick input. */
export type InputCommand = 'respawn' | 'pause' | 'togglePause';

const Action = {
  Forward: 0,
  Back: 1,
  Left: 2,
  Right: 3,
  Sprint: 4,
  Jump: 5,
  Slide: 6,
  Interact: 7,
} as const;
type ActionIndex = (typeof Action)[keyof typeof Action];
const ACTION_COUNT = 8;

/** Physical key (`KeyboardEvent.code`, independent of the keyboard layout) -> held action. */
const ACTION_BINDINGS: ReadonlyMap<string, ActionIndex> = new Map<string, ActionIndex>([
  ['KeyW', Action.Forward],
  ['ArrowUp', Action.Forward],
  ['KeyS', Action.Back],
  ['ArrowDown', Action.Back],
  ['KeyA', Action.Left],
  ['ArrowLeft', Action.Left],
  ['KeyD', Action.Right],
  ['ArrowRight', Action.Right],
  ['ShiftLeft', Action.Sprint],
  ['ShiftRight', Action.Sprint],
  ['Space', Action.Jump],
  ['ControlLeft', Action.Slide],
  ['ControlRight', Action.Slide],
  ['KeyC', Action.Slide],
  ['KeyE', Action.Interact],
]);

const COMMAND_BINDINGS: ReadonlyMap<string, InputCommand> = new Map<string, InputCommand>([
  ['KeyR', 'respawn'],
  ['Escape', 'pause'],
  ['KeyP', 'togglePause'],
]);

/**
 * Keys whose browser default is suppressed during play: scrolling (Space, arrows), moving
 * focus out of the page (Tab, and Alt, which opens the browser menu) and shortcuts.
 */
const CAPTURED_CODES: ReadonlySet<string> = new Set([
  ...ACTION_BINDINGS.keys(),
  ...COMMAND_BINDINGS.keys(),
  'Tab',
  'AltLeft',
  'AltRight',
]);

/**
 * Keys handed to the page while fullscreen (Keyboard Lock API): Escape, so it pauses instead
 * of dropping out of fullscreen, and the keys whose Ctrl shortcuts would close or cover the
 * tab in the middle of a slide (Ctrl is the slide key). Tab is left to the system on
 * purpose: locking it would also swallow Alt+Tab.
 */
const LOCKED_KEY_CODES: readonly string[] = [
  'Escape',
  'Space',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyC',
  'KeyE',
  'KeyR',
  'KeyP',
  'KeyT',
  'KeyN',
  'KeyQ',
];

/**
 * macOS never sends the key-up of a key that is released while Command is held, so when
 * Command itself comes up every key is taken as released. One that is in fact still down
 * comes back with its auto-repeat or its next press.
 */
const KEY_UP_EATING_CODES: ReadonlySet<string> = new Set(['MetaLeft', 'MetaRight']);

/** Radians of rotation per pixel of mouse travel at sensitivity 1. */
const LOOK_RADIANS_PER_PIXEL = 0.0022;
const MAX_PITCH = (89 * Math.PI) / 180;
/** Browsers occasionally report one absurd delta while the pointer is locked: larger moves are dropped. */
const ROGUE_DELTA_PIXELS = 1500;
/** A lock request that never answered stops blocking new requests after this long. */
const LOCK_REQUEST_TIMEOUT_MS = 1000;
/** A fullscreen request that never answered no longer counts as a switch in progress after this long. */
const FULLSCREEN_ANSWER_TIMEOUT_MS = 3000;
/** Browsers may still be rearranging things this long after reporting that fullscreen was entered. */
const FULLSCREEN_SETTLE_MS = 300;

const RAW_MOUSE_LOCK: PointerLockOptions = { unadjustedMovement: true };

interface LockRequest {
  startedAt: number;
  /** Older browsers return no promise: the outcome arrives as pointerlockchange / pointerlockerror. */
  settlesByEvent: boolean;
}

/** Keyboard Lock API (Chromium only, absent from the standard DOM typings). */
interface KeyboardLock {
  lock?(keyCodes?: readonly string[]): Promise<void>;
  unlock?(): void;
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | null | undefined)?.then === 'function';
}

/**
 * Runs an optional browser feature (fullscreen, keyboard lock). A refusal, thrown or
 * rejected, is ignored on purpose: the game plays exactly the same without it.
 */
function attemptQuietly(action: () => unknown): void {
  try {
    const result = action();
    if (isThenable(result)) result.then(undefined, () => {});
  } catch {
    /* unavailable or denied */
  }
}

function clampPitch(pitch: number): number {
  return Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch));
}

export class Input {
  private lookYaw = 0;
  private lookPitch = 0;

  /** How many pressed keys are bound to each action (several keys can share one). */
  private readonly heldCounts = new Uint8Array(ACTION_COUNT);
  private readonly downCodes = new Set<string>();
  /** Presses waiting for the next tick, so a tap shorter than one tick is never lost. */
  private jumpQueued = false;
  private slideQueued = false;
  private interactQueued = false;
  /** Reused for every keyboard sample: the simulation only reads it during the tick. */
  private readonly frame = createNeutralInput();

  private source: InputSource | null = null;
  private gameplayActive = false;
  private runInProgress = false;
  private wasLocked = false;
  private lockRequest: LockRequest | null = null;
  /** `performance.now()` time until which a fullscreen request counts as waiting for the browser's answer. */
  private fullscreenAnswerDeadline = 0;
  /** `performance.now()` time until which the browser may still be rearranging things after entering fullscreen. */
  private fullscreenSettleUntil = 0;

  private readonly lockListeners = new Set<(locked: boolean) => void>();
  private readonly lockErrorListeners = new Set<() => void>();
  private readonly fullscreenListeners = new Set<(active: boolean) => void>();
  private readonly commandListeners = new Set<(command: InputCommand) => void>();
  private readonly teardown = new AbortController();
  private readonly unsubscribeSettings: () => void;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly settings: Settings,
  ) {
    const options: AddEventListenerOptions = { signal: this.teardown.signal };
    window.addEventListener('keydown', this.onKeyDown, options);
    window.addEventListener('keyup', this.onKeyUp, options);
    window.addEventListener('blur', this.releaseAllKeys, options);
    document.addEventListener('visibilitychange', this.releaseAllKeys, options);
    document.addEventListener('mousemove', this.onMouseMove, options);
    document.addEventListener('pointerlockchange', this.onPointerLockChange, options);
    document.addEventListener('pointerlockerror', this.onPointerLockError, options);
    document.addEventListener('fullscreenchange', this.onDocumentFullscreenChange, options);
    document.addEventListener('fullscreenerror', this.onDocumentFullscreenError, options);
    canvas.addEventListener('contextmenu', this.onContextMenu, options);
    canvas.addEventListener('wheel', this.onWheel, { signal: this.teardown.signal, passive: false });
    this.wasLocked = this.isLocked;

    this.unsubscribeSettings = settings.onChange((values) => {
      if (!values.fullscreen && this.isFullscreen) attemptQuietly(() => document.exitFullscreen());
    });
  }

  // ---------------------------------------------------------------- look

  /** Look yaw in radians (three.js `rotation.y`: 0 looks toward -Z, positive turns left). */
  get yaw(): number {
    return this.lookYaw;
  }

  /** Look pitch in radians, positive looking up. */
  get pitch(): number {
    return this.lookPitch;
  }

  setLook(yaw: number, pitch: number): void {
    this.lookYaw = yaw;
    this.lookPitch = clampPitch(pitch);
  }

  // ---------------------------------------------------------------- per-tick input

  /**
   * Input for ONE fixed tick. The `*Pressed` flags are true on exactly one tick per key
   * press. The returned frame is reused by the next call: copy it to keep it.
   */
  sample(state: PlayerState): InputFrame {
    if (this.source) {
      const sourced = this.source(state);
      this.setLook(sourced.yaw, sourced.pitch);
      return sourced;
    }

    const held = this.heldCounts;
    const frame = this.frame;
    // Opposing keys cancel each other out.
    frame.moveX = (held[Action.Right] > 0 ? 1 : 0) - (held[Action.Left] > 0 ? 1 : 0);
    frame.moveZ = (held[Action.Forward] > 0 ? 1 : 0) - (held[Action.Back] > 0 ? 1 : 0);
    frame.sprint = held[Action.Sprint] > 0;
    // A key pressed and released between two ticks still reads as held on the tick that
    // reports the press, so the simulation never sees a press without its key.
    frame.jumpPressed = this.jumpQueued;
    frame.jumpHeld = this.jumpQueued || held[Action.Jump] > 0;
    frame.slidePressed = this.slideQueued;
    frame.slideHeld = this.slideQueued || held[Action.Slide] > 0;
    frame.interactPressed = this.interactQueued;
    this.clearQueuedPresses();
    frame.yaw = this.lookYaw;
    frame.pitch = this.lookPitch;
    return frame;
  }

  /** Replaces keyboard and mouse with `source` (its frames also set the look angles). Null restores them. */
  setSource(source: InputSource | null): void {
    this.source = source;
    this.clearQueuedPresses();
  }

  get hasSource(): boolean {
    return this.source !== null;
  }

  /** Subscribes to one-shot key commands (respawn, pause). Returns an unsubscribe function. */
  onCommand(listener: (command: InputCommand) => void): () => void {
    this.commandListeners.add(listener);
    return () => this.commandListeners.delete(listener);
  }

  /**
   * While active the game keys no longer scroll the page, move focus or trigger browser
   * shortcuts, key presses are queued for the simulation and the mouse turns the view.
   */
  setGameplayActive(active: boolean): void {
    if (active === this.gameplayActive) return;
    this.gameplayActive = active;
    this.clearQueuedPresses();
    if (active) {
      // A menu button that kept focus would be "clicked" again by Space or Enter.
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && focused !== document.body) focused.blur();
    }
    this.syncKeyboardLock();
  }

  // ---------------------------------------------------------------- pointer lock

  get isLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  /**
   * Asks the browser to capture the mouse. Must be called from a user gesture. The outcome
   * is reported through `onLockChange` or `onLockError`; calls made while a request is
   * still pending are ignored, so impatient clicking never floods the browser.
   */
  requestLock(): void {
    if (this.isLocked) return;
    const now = performance.now();
    if (this.lockRequest && now - this.lockRequest.startedAt < LOCK_REQUEST_TIMEOUT_MS) return;

    const request: LockRequest = { startedAt: now, settlesByEvent: false };
    this.lockRequest = request;
    // Raw, unaccelerated mouse movement feels best. Platforms without it reject the
    // request, and the plain one is tried instead.
    this.attemptLock(request, RAW_MOUSE_LOCK, () =>
      this.attemptLock(request, undefined, () => this.failLockRequest(request)),
    );
  }

  exitLock(): void {
    this.lockRequest = null;
    if (this.isLocked) document.exitPointerLock();
  }

  /** Subscribes to pointer-lock gains and losses. Returns an unsubscribe function. */
  onLockChange(listener: (locked: boolean) => void): () => void {
    this.lockListeners.add(listener);
    return () => this.lockListeners.delete(listener);
  }

  /** Subscribes to refused lock requests. Returns an unsubscribe function. */
  onLockError(listener: () => void): () => void {
    this.lockErrorListeners.add(listener);
    return () => this.lockErrorListeners.delete(listener);
  }

  private attemptLock(request: LockRequest, options: PointerLockOptions | undefined, onRejected: () => void): void {
    if (this.lockRequest !== request) return;
    let result: unknown;
    try {
      result = this.canvas.requestPointerLock(options);
    } catch {
      onRejected();
      return;
    }
    if (isThenable(result)) result.then(() => this.settleLockRequest(request), onRejected);
    else request.settlesByEvent = true;
  }

  /**
   * The browser says the request succeeded. Its promise and the pointerlockchange event
   * arrive in either order, so whichever comes first reports the lock. If the lock is not
   * there (it was dropped again at once, or this browser sets it later), the request simply
   * stops counting as pending: the event still reports a lock that arrives, and the next
   * click may ask again right away instead of waiting behind a request nobody will answer.
   */
  private settleLockRequest(request: LockRequest): void {
    if (this.lockRequest !== request) return;
    if (this.isLocked) this.onPointerLockChange();
    else this.lockRequest = null;
  }

  private failLockRequest(request: LockRequest): void {
    if (this.lockRequest !== request) return;
    this.lockRequest = null;
    for (const listener of this.lockErrorListeners) listener();
  }

  private readonly onPointerLockChange = (): void => {
    const locked = this.isLocked;
    // A lock that answers a pending request is always reported, even when no loss was seen
    // in between (released and requested again before the browser got round to either).
    const answersRequest = locked && this.lockRequest !== null;
    if (locked) this.lockRequest = null;
    if (locked === this.wasLocked && !answersRequest) return;
    this.wasLocked = locked;
    for (const listener of this.lockListeners) listener(locked);
  };

  private readonly onPointerLockError = (): void => {
    // Browsers that return a promise also fire this event (even for the raw-mouse attempt
    // that is retried), so there the promise alone decides.
    const request = this.lockRequest;
    if (request?.settlesByEvent) this.failLockRequest(request);
  };

  // ---------------------------------------------------------------- fullscreen

  /**
   * Optional comfort, to be called from the user gesture that starts or resumes a run:
   * inside fullscreen the keyboard can be locked, so Ctrl+W cannot close the tab mid-slide.
   * Returns true when a switch to fullscreen was requested (it may still be denied).
   */
  enterFullscreen(): boolean {
    if (!this.settings.values.fullscreen || !document.fullscreenEnabled || document.fullscreenElement) return false;
    // A second click while the browser is still switching must not ask twice: the refusal
    // of the second request would read as the end of the first.
    if (this.isAwaitingFullscreen) return true;
    this.fullscreenAnswerDeadline = performance.now() + FULLSCREEN_ANSWER_TIMEOUT_MS;
    const abandonSwitch = (): void => {
      this.fullscreenAnswerDeadline = 0;
    };
    try {
      // Older browsers return nothing: there the outcome arrives as fullscreenchange / fullscreenerror alone.
      const outcome: unknown = document.documentElement.requestFullscreen();
      if (isThenable(outcome)) outcome.then(undefined, abandonSwitch);
    } catch {
      abandonSwitch();
    }
    return true;
  }

  get isFullscreen(): boolean {
    return Boolean(document.fullscreenElement);
  }

  /** True from a fullscreen request until the browser reports that it entered fullscreen, or refuses. */
  get isAwaitingFullscreen(): boolean {
    return performance.now() < this.fullscreenAnswerDeadline;
  }

  /**
   * True from a fullscreen request until shortly after the browser has completed it. A
   * pointer lock that is lost or refused inside this window was dropped by the switch
   * itself, not by the player.
   */
  get isSwitchingToFullscreen(): boolean {
    return this.isAwaitingFullscreen || performance.now() < this.fullscreenSettleUntil;
  }

  /** Subscribes to fullscreen being entered (true) or left (false). Returns an unsubscribe function. */
  onFullscreenChange(listener: (active: boolean) => void): () => void {
    this.fullscreenListeners.add(listener);
    return () => this.fullscreenListeners.delete(listener);
  }

  /** While a run is in progress outside fullscreen, leaving the page asks for confirmation. */
  setRunInProgress(inProgress: boolean): void {
    if (inProgress === this.runInProgress) return;
    this.runInProgress = inProgress;
    if (inProgress) window.addEventListener('beforeunload', this.onBeforeUnload, { signal: this.teardown.signal });
    else window.removeEventListener('beforeunload', this.onBeforeUnload);
  }

  private readonly onDocumentFullscreenChange = (): void => {
    const active = this.isFullscreen;
    this.fullscreenAnswerDeadline = 0;
    this.fullscreenSettleUntil = active ? performance.now() + FULLSCREEN_SETTLE_MS : 0;
    this.syncKeyboardLock();
    for (const listener of this.fullscreenListeners) listener(active);
  };

  private readonly onDocumentFullscreenError = (): void => {
    this.fullscreenAnswerDeadline = 0;
  };

  /** The keyboard is locked exactly while a run is being played in fullscreen. */
  private syncKeyboardLock(): void {
    const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
    if (!keyboard) return;
    if (this.gameplayActive && this.isFullscreen) attemptQuietly(() => keyboard.lock?.(LOCKED_KEY_CODES));
    else attemptQuietly(() => keyboard.unlock?.());
  }

  private readonly onBeforeUnload = (event: BeforeUnloadEvent): void => {
    // Inside fullscreen the keyboard lock already stops an accidental Ctrl+W.
    if (this.isFullscreen) return;
    // Browsers only show the confirmation on a page the user has clicked or typed in. Asking
    // on any other page (a run driven by a script) is refused and logged as an error.
    if (navigator.userActivation?.hasBeenActive === false) return;
    event.preventDefault();
  };

  // ---------------------------------------------------------------- keyboard and mouse events

  private capturesKey(event: KeyboardEvent): boolean {
    return this.gameplayActive && (event.ctrlKey || CAPTURED_CODES.has(event.code));
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.capturesKey(event)) event.preventDefault();

    const action = ACTION_BINDINGS.get(event.code);
    if (action !== undefined) {
      if (!this.downCodes.has(event.code)) {
        this.downCodes.add(event.code);
        this.heldCounts[action]++;
      }
      // Auto-repeat is never a new press: it only says that a key whose state was dropped
      // (after a focus loss) is still down. A key that goes down again without having come
      // up, on the other hand, lost its key-up on the way and IS pressed anew.
      if (this.gameplayActive && !event.repeat) this.queuePress(action);
      return;
    }
    if (event.repeat) return;
    const command = COMMAND_BINDINGS.get(event.code);
    if (command !== undefined) {
      for (const listener of this.commandListeners) listener(command);
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (this.capturesKey(event)) event.preventDefault();
    if (KEY_UP_EATING_CODES.has(event.code)) {
      this.releaseAllKeys();
      return;
    }
    if (!this.downCodes.delete(event.code)) return;
    const action = ACTION_BINDINGS.get(event.code);
    if (action !== undefined) this.heldCounts[action]--;
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.gameplayActive || this.source || !this.isLocked) return;
    const deltaX = event.movementX;
    const deltaY = event.movementY;
    if (Math.abs(deltaX) > ROGUE_DELTA_PIXELS || Math.abs(deltaY) > ROGUE_DELTA_PIXELS) return;
    const radiansPerPixel = LOOK_RADIANS_PER_PIXEL * this.settings.values.sensitivity;
    this.lookYaw -= deltaX * radiansPerPixel;
    this.lookPitch = clampPitch(this.lookPitch - deltaY * radiansPerPixel);
  };

  private readonly onContextMenu = (event: Event): void => {
    event.preventDefault();
  };

  private readonly onWheel = (event: WheelEvent): void => {
    // Ctrl is the slide key, and Ctrl + wheel zooms the page: a nudge of the wheel in the
    // middle of a slide must not do that (nor may a sideways swipe navigate back).
    if (this.gameplayActive) event.preventDefault();
  };

  private queuePress(action: ActionIndex): void {
    if (action === Action.Jump) this.jumpQueued = true;
    else if (action === Action.Slide) this.slideQueued = true;
    else if (action === Action.Interact) this.interactQueued = true;
  }

  private clearQueuedPresses(): void {
    this.jumpQueued = false;
    this.slideQueued = false;
    this.interactQueued = false;
  }

  /**
   * No stuck keys: once the window has lost focus the matching key-ups never arrive. Losing
   * only the pointer lock (a pause) is different: the keyboard is still ours, so a key that
   * is held through a pause keeps working when the run resumes.
   */
  private readonly releaseAllKeys = (): void => {
    this.downCodes.clear();
    this.heldCounts.fill(0);
    this.clearQueuedPresses();
  };

  // ---------------------------------------------------------------- teardown

  dispose(): void {
    this.teardown.abort();
    this.unsubscribeSettings();
    this.exitLock();
    this.gameplayActive = false;
    this.syncKeyboardLock();
    this.lockListeners.clear();
    this.lockErrorListeners.clear();
    this.fullscreenListeners.clear();
    this.commandListeners.clear();
  }
}
