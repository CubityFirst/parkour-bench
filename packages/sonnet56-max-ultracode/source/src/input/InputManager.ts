/**
 * Keyboard, mouse and pointer lock. Turns raw DOM events into `InputFrame` snapshots; key presses are
 * latched until a simulation step consumes them, so taps are never lost between frames.
 */
import { emptyInput, type InputFrame } from './InputFrame.ts';

const BINDINGS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  slide: ['KeyC', 'ControlLeft', 'ControlRight'],
  use: ['KeyE'],
  restart: ['KeyR'],
  pause: ['KeyP'],
  fullscreen: ['KeyF'],
} as const;

export type Command = 'restart' | 'pause' | 'fullscreen';

/** Single mouse events larger than this are browser glitches, not movement. */
const MOUSE_SPIKE = 600;

export interface InputCallbacks {
  onLockChange(locked: boolean): void;
  onLockError(): void;
  onCommand(command: Command): void;
}

export class InputManager {
  private readonly target: HTMLElement;
  private readonly callbacks: InputCallbacks;
  private readonly held = new Set<string>();
  private jumpPressed = false;
  private slidePressed = false;
  private usePressed = false;
  private mouseX = 0;
  private mouseY = 0;
  private readonly abort = new AbortController();
  /** The browser has said it has no unaccelerated movement to give, so it is not asked again. */
  private rawUnsupported = false;
  /** The latest lock request answers through a promise, which makes `pointerlockerror` redundant. */
  private promised = false;
  /** True while the game wants keys for itself (suppresses browser shortcuts). */
  capturing = false;

  constructor(target: HTMLElement, callbacks: InputCallbacks) {
    this.target = target;
    this.callbacks = callbacks;
    const signal = this.abort.signal;
    window.addEventListener('keydown', (e) => this.onKeyDown(e), { signal });
    window.addEventListener('keyup', (e) => this.onKeyUp(e), { signal });
    window.addEventListener('blur', () => this.releaseAll(), { signal });
    document.addEventListener('mousemove', (e) => this.onMouseMove(e), { signal });
    document.addEventListener(
      'pointerlockchange',
      () => {
        if (!this.locked) this.releaseAll();
        this.callbacks.onLockChange(this.locked);
      },
      { signal },
    );
    // Only browsers whose request returns nothing need this event. The others also fire it for a raw
    // request that is about to be retried without raw input, so there the promise is what counts.
    document.addEventListener(
      'pointerlockerror',
      () => {
        if (!this.promised) this.callbacks.onLockError();
      },
      { signal },
    );
  }

  get locked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Must be called from a user gesture. Prefers raw (unaccelerated) mouse input. */
  requestLock(): void {
    if (this.locked) {
      this.callbacks.onLockChange(true);
      return;
    }
    this.sendLockRequest(!this.rawUnsupported);
  }

  /** One request, followed by a plain one if the raw input asked for is not there. */
  private sendLockRequest(raw: boolean): void {
    try {
      const options = raw ? { unadjustedMovement: true } : undefined;
      const result = this.target.requestPointerLock(options) as unknown as Promise<void> | undefined;
      this.promised = result !== undefined;
      result?.catch((error: unknown) => {
        if (raw && (error as DOMException)?.name === 'NotSupportedError') {
          this.rawUnsupported = true;
          this.sendLockRequest(false);
        } else {
          this.callbacks.onLockError();
        }
      });
    } catch {
      if (raw) this.sendLockRequest(false);
      else this.callbacks.onLockError();
    }
  }

  exitLock(): void {
    if (this.locked) document.exitPointerLock();
  }

  /** Mouse movement since the previous call. */
  consumeMouse(): { dx: number; dy: number } {
    const out = { dx: this.mouseX, dy: this.mouseY };
    this.mouseX = 0;
    this.mouseY = 0;
    return out;
  }

  /** Snapshot for one simulation step; consumes latched presses. */
  poll(): InputFrame {
    const frame = emptyInput();
    frame.moveForward = (this.any(BINDINGS.forward) ? 1 : 0) - (this.any(BINDINGS.back) ? 1 : 0);
    frame.moveStrafe = (this.any(BINDINGS.right) ? 1 : 0) - (this.any(BINDINGS.left) ? 1 : 0);
    frame.sprint = this.any(BINDINGS.sprint);
    frame.jumpHeld = this.any(BINDINGS.jump);
    frame.slideHeld = this.any(BINDINGS.slide);
    frame.jumpPressed = this.jumpPressed;
    frame.slidePressed = this.slidePressed;
    frame.usePressed = this.usePressed;
    this.jumpPressed = this.slidePressed = this.usePressed = false;
    return frame;
  }

  get strafe(): number {
    return (this.any(BINDINGS.right) ? 1 : 0) - (this.any(BINDINGS.left) ? 1 : 0);
  }

  releaseAll(): void {
    this.held.clear();
    this.jumpPressed = this.slidePressed = this.usePressed = false;
    this.mouseX = this.mouseY = 0;
  }

  dispose(): void {
    this.abort.abort();
  }

  private any(codes: readonly string[]): boolean {
    return codes.some((code) => this.held.has(code));
  }

  private onKeyDown(event: KeyboardEvent): void {
    const code = event.code;
    const is = (codes: readonly string[]): boolean => codes.includes(code);
    const bound = Object.values(BINDINGS).some((codes) => is(codes));
    // While playing, keep Space from scrolling and Ctrl+S / Ctrl+D / Ctrl+A from opening dialogs.
    if (this.capturing && (bound || event.ctrlKey)) event.preventDefault();
    if (event.repeat) return;

    if (!event.ctrlKey && !event.metaKey && !event.altKey) {
      if (is(BINDINGS.fullscreen)) this.callbacks.onCommand('fullscreen');
    }
    if (!this.capturing) return;
    this.held.add(code);
    if (is(BINDINGS.jump)) this.jumpPressed = true;
    if (is(BINDINGS.slide)) this.slidePressed = true;
    if (is(BINDINGS.use)) this.usePressed = true;
    if (is(BINDINGS.restart)) this.callbacks.onCommand('restart');
    if (is(BINDINGS.pause)) this.callbacks.onCommand('pause');
  }

  private onKeyUp(event: KeyboardEvent): void {
    this.held.delete(event.code);
  }

  private onMouseMove(event: MouseEvent): void {
    if (!this.locked) return;
    if (Math.abs(event.movementX) > MOUSE_SPIKE || Math.abs(event.movementY) > MOUSE_SPIKE) return;
    this.mouseX += event.movementX;
    this.mouseY += event.movementY;
  }
}
