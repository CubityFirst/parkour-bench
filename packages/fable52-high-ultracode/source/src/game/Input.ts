/**
 * Keyboard + pointer-locked mouse -> InputFrame.
 *
 * Two different clocks meet here:
 *  - Mouse look is applied to `yaw` / `pitch` the moment the browser reports
 *    the movement, so the view can be rendered with the newest look direction
 *    on every frame, whatever the simulation rate is.
 *  - Keys are sampled by the fixed-step simulation through `sample()`.
 *    "Pressed" inputs (jump, slide, vault) are latched on key-down and handed
 *    out to exactly ONE fixed step, so a tap is never lost on a frame that
 *    runs no simulation step and never seen twice on a frame that runs several.
 *
 * Gameplay input is only handed out while the class is enabled (while a run is
 * being played). The physical state of the bound keys is followed all the
 * time, though: a movement key that is still down when play starts or resumes
 * (W held while clicking Resume) counts from the first step. Presses of the
 * one-shot keys (jump, slide, vault, restart) never carry over, and everything
 * is forgotten when the window loses focus or the browser asks whether to
 * leave the page, because key releases that happen while something else has
 * the keyboard are never reported.
 */
import { BASE_MOUSE_SENSITIVITY } from '../core/constants';
import type { InputFrame } from '../core/types';

/** The view can look this far up / down (just short of straight up, to keep the yaw meaningful). */
const MAX_PITCH = (89 * Math.PI) / 180;

/**
 * Mouse movement of one event is limited to this many counts per axis. The
 * game asks for raw (unadjusted) movement, so a high-DPI mouse really does
 * report thousands of counts for one fast flick or after one slow frame: such
 * an event is clamped, never thrown away, or the view would freeze mid-turn.
 */
const MAX_MOUSE_DELTA = 5000;
/**
 * The very first movement after play starts is dropped when it is larger than
 * this: some browsers report the jump of the OS cursor to the middle of the
 * window as one huge delta when the pointer lock begins.
 */
const LOCK_SPIKE_DELTA = 600;

type Action = 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide' | 'interact' | 'restart';

/** Physical key (KeyboardEvent.code, layout independent) -> game action. */
const KEY_BINDINGS: Readonly<Record<string, Action>> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Space: 'jump',
  ControlLeft: 'slide',
  ControlRight: 'slide',
  KeyC: 'slide',
  KeyE: 'interact',
  KeyR: 'restart',
};

/** Actions that are read as "is the key down" only; the others also fire once per press. */
const HOLD_ACTIONS: ReadonlySet<Action> = new Set<Action>(['forward', 'back', 'left', 'right', 'sprint']);

/**
 * Keys the browser keeps for itself even during play: reload / fullscreen /
 * dev tools. Everything else is swallowed while playing, because Ctrl (slide)
 * and Shift (sprint) are held most of the time and would otherwise turn
 * ordinary game keys into browser shortcuts (Ctrl+S, Ctrl+D, Ctrl+E, Ctrl+R...).
 */
const BROWSER_KEYS: ReadonlySet<string> = new Set(['F5', 'F11', 'F12']);

export interface InputCallbacks {
  /** Esc was pressed while playing. (With a real pointer lock the browser usually eats this key and just drops the lock.) */
  onPause(): void;
  /** R was pressed while playing. */
  onRestart(): void;
  /** A slide was started with a Ctrl key (rather than C) while playing. */
  onCtrlSlide?(): void;
}

export function createInputFrame(): InputFrame {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    interactPressed: false,
    yaw: 0,
    pitch: 0,
  };
}

/** True when the frame contains anything that moves the runner (looking around does not count). */
export function hasMovementInput(frame: InputFrame): boolean {
  return (
    frame.moveX !== 0 ||
    frame.moveZ !== 0 ||
    frame.jumpPressed ||
    frame.jumpHeld ||
    frame.slidePressed ||
    frame.slideHeld ||
    frame.interactPressed
  );
}

export class Input {
  /** Look direction in radians (see the conventions in core/types.ts). Updated immediately on mouse movement. */
  yaw = 0;
  pitch = 0;

  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: InputCallbacks;
  private enabled = false;
  private sensitivity = 1;

  /** Bound physical keys currently down (KeyboardEvent.code). Several keys can map to one action. */
  private readonly heldKeys = new Set<string>();
  /** True until the first mouse movement after play (re)started has been seen. */
  private awaitingFirstMove = true;
  // Latched edge triggers, cleared when a fixed step consumes them.
  private jumpQueued = false;
  private slideQueued = false;
  private interactQueued = false;

  constructor(canvas: HTMLCanvasElement, callbacks: InputCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onFocusLost);
    window.addEventListener('beforeunload', this.onFocusLost);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('mousemove', this.onMouseMove);
    // Not passive: Ctrl (slide) + wheel would zoom the page, and only preventDefault stops that.
    window.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onFocusLost);
    window.removeEventListener('beforeunload', this.onFocusLost);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.releaseAll();
  }

  /**
   * Gameplay input is only read while enabled. Movement keys that are
   * physically down at that moment keep counting; one-shot keys (jump, slide,
   * vault, restart) have to be pressed again.
   */
  setEnabled(enabled: boolean): void {
    if (enabled === this.enabled) return;
    this.enabled = enabled;
    this.clearPresses();
    if (!enabled) return;
    this.awaitingFirstMove = true;
    for (const code of this.heldKeys) {
      if (!HOLD_ACTIONS.has(KEY_BINDINGS[code]!)) this.heldKeys.delete(code);
    }
  }

  /** Mouse sensitivity multiplier from the settings (1 = default). */
  setSensitivity(multiplier: number): void {
    if (Number.isFinite(multiplier) && multiplier > 0) this.sensitivity = multiplier;
  }

  /** Points the view (respawn, teleport). */
  setLook(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch));
  }

  /** Forgets every held key and every latched press. */
  releaseAll(): void {
    this.heldKeys.clear();
    this.clearPresses();
  }

  /** Drops presses that have not been consumed yet (after a respawn, so a stale jump does not fire there). */
  clearPresses(): void {
    this.jumpQueued = false;
    this.slideQueued = false;
    this.interactQueued = false;
  }

  /**
   * Fills `out` with the input for ONE fixed step and consumes the latched
   * presses. Call it once per simulation step, never per rendered frame.
   */
  sample(out: InputFrame): InputFrame {
    const right = this.isHeld('right') ? 1 : 0;
    const left = this.isHeld('left') ? 1 : 0;
    const forward = this.isHeld('forward') ? 1 : 0;
    const back = this.isHeld('back') ? 1 : 0;
    out.moveX = right - left;
    out.moveZ = forward - back;
    out.sprint = this.isHeld('sprint');
    out.jumpHeld = this.isHeld('jump');
    out.slideHeld = this.isHeld('slide');
    out.jumpPressed = this.jumpQueued;
    out.slidePressed = this.slideQueued;
    out.interactPressed = this.interactQueued;
    out.yaw = this.yaw;
    out.pitch = this.pitch;
    this.clearPresses();
    return out;
  }

  private isHeld(action: Action): boolean {
    for (const code of this.heldKeys) {
      if (KEY_BINDINGS[code] === action) return true;
    }
    return false;
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const action = KEY_BINDINGS[event.code];

    if (!this.enabled) {
      // Menus: the key is left to the page, only its physical state is noted (see setEnabled).
      if (action !== undefined) this.heldKeys.add(event.code);
      return;
    }

    // While playing the page must not scroll, move focus or run browser shortcuts.
    if (!BROWSER_KEYS.has(event.code) && !event.metaKey) event.preventDefault();

    if (event.code === 'Escape') {
      if (!event.repeat) this.callbacks.onPause();
      return;
    }

    if (action === undefined) return;
    if (this.heldKeys.has(event.code)) return;
    if (event.repeat) {
      // Auto-repeat is not a new press. It does prove that the key is down, though: a movement
      // key whose press was never seen (it went down while another window had the keyboard)
      // is picked up here; a one-shot key has to be released and pressed again.
      if (HOLD_ACTIONS.has(action)) this.heldKeys.add(event.code);
      return;
    }
    this.heldKeys.add(event.code);

    switch (action) {
      case 'jump':
        this.jumpQueued = true;
        break;
      case 'slide':
        this.slideQueued = true;
        if (event.code !== 'KeyC') this.callbacks.onCtrlSlide?.();
        break;
      case 'interact':
        this.interactQueued = true;
        break;
      case 'restart':
        this.callbacks.onRestart();
        break;
      default:
        break;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    // Always tracked, so a key released while paused can never be remembered as held.
    this.heldKeys.delete(event.code);
    if (this.enabled && KEY_BINDINGS[event.code] !== undefined) event.preventDefault();
  };

  /**
   * Another window, or a dialog of the browser ("Leave site?" after Ctrl + W), has the
   * keyboard: key releases are no longer reported, so no key may be remembered as held.
   */
  private readonly onFocusLost = (): void => {
    this.releaseAll();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) this.releaseAll();
  };

  private readonly onWheel = (event: WheelEvent): void => {
    // The wheel does nothing in the game; with Ctrl (slide) held it must not zoom the page either.
    if (this.enabled) event.preventDefault();
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.enabled || document.pointerLockElement !== this.canvas) return;
    let dx = event.movementX;
    let dy = event.movementY;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const first = this.awaitingFirstMove;
    this.awaitingFirstMove = false;
    if (first && (Math.abs(dx) > LOCK_SPIKE_DELTA || Math.abs(dy) > LOCK_SPIKE_DELTA)) return;
    dx = Math.min(MAX_MOUSE_DELTA, Math.max(-MAX_MOUSE_DELTA, dx));
    dy = Math.min(MAX_MOUSE_DELTA, Math.max(-MAX_MOUSE_DELTA, dy));

    const radiansPerPixel = BASE_MOUSE_SENSITIVITY * this.sensitivity;
    // Mouse right turns right, which is a NEGATIVE yaw; mouse up looks up.
    this.yaw -= dx * radiansPerPixel;
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.pitch - dy * radiansPerPixel));
    // Keep the yaw in a small range so its float precision never degrades over a long session.
    if (this.yaw > Math.PI * 64 || this.yaw < -Math.PI * 64) this.yaw %= Math.PI * 2;
  };

  private readonly onContextMenu = (event: Event): void => {
    if (this.enabled) event.preventDefault();
  };
}
