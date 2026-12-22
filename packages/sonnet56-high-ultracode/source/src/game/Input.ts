/** Keyboard, mouse and pointer lock. Turns raw events into one PlayerInput per fixed step. */
import type { PlayerInput } from '../player/types';

const BOUND_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'Space', 'KeyC', 'ControlLeft', 'ControlRight', 'KeyE', 'KeyR',
]);

/** Radians of look per mouse count at sensitivity 1. */
const LOOK_SCALE = 0.0022;

export class Input {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  private active = false;
  /** Set on each new lock: only the first movement after it can be a bogus spike. */
  private freshLock = false;

  /** Called when the browser releases the mouse (Esc, alt-tab, ...). */
  onUnlock: () => void = () => {};
  onRestartKey: () => void = () => {};
  onPauseKey: () => void = () => {};

  constructor(private readonly element: HTMLElement) {
    window.addEventListener('keydown', this.keyDown);
    window.addEventListener('keyup', this.keyUp);
    window.addEventListener('blur', this.clear);
    document.addEventListener('mousemove', this.mouseMove);
    document.addEventListener('pointerlockchange', this.lockChange);
    element.addEventListener('contextmenu', this.preventDefault);
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  /** Gameplay keys are only captured while a run is active. */
  setActive(active: boolean): void {
    this.active = active;
    if (!active) this.clear();
  }

  /** Must be called from a click handler. Failure is not fatal: the player can click again. */
  requestLock(): void {
    if (this.locked) return;
    try {
      const result: unknown = this.element.requestPointerLock();
      if (result instanceof Promise) result.catch(() => {});
    } catch {
      // some browsers throw if called too soon after Esc
    }
  }

  releaseLock(): void {
    if (this.locked) document.exitPointerLock();
  }

  /** Drops press edges and mouse movement gathered while the simulation was held. */
  flush(): void {
    this.pressed.clear();
    this.lookX = 0;
    this.lookY = 0;
  }

  /** Accumulated mouse movement in radians since the last call. */
  consumeLook(sensitivity: number): { yaw: number; pitch: number } {
    const look = { yaw: -this.lookX * LOOK_SCALE * sensitivity, pitch: -this.lookY * LOOK_SCALE * sensitivity };
    this.lookX = 0;
    this.lookY = 0;
    return look;
  }

  /** Input for one simulation step; press edges are consumed. */
  sample(): PlayerInput {
    const any = (...codes: string[]) => codes.some((c) => this.held.has(c));
    const edge = (...codes: string[]) => codes.some((c) => this.pressed.has(c));
    const input: PlayerInput = {
      moveX: (any('KeyD', 'ArrowRight') ? 1 : 0) - (any('KeyA', 'ArrowLeft') ? 1 : 0),
      moveZ: (any('KeyW', 'ArrowUp') ? 1 : 0) - (any('KeyS', 'ArrowDown') ? 1 : 0),
      sprint: any('ShiftLeft', 'ShiftRight'),
      jumpHeld: any('Space'),
      jumpPressed: edge('Space'),
      slideHeld: any('KeyC', 'ControlLeft', 'ControlRight'),
      slidePressed: edge('KeyC', 'ControlLeft', 'ControlRight'),
      interactPressed: edge('KeyE'),
    };
    this.pressed.clear();
    return input;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.keyDown);
    window.removeEventListener('keyup', this.keyUp);
    window.removeEventListener('blur', this.clear);
    document.removeEventListener('mousemove', this.mouseMove);
    document.removeEventListener('pointerlockchange', this.lockChange);
    this.element.removeEventListener('contextmenu', this.preventDefault);
  }

  private readonly keyDown = (event: KeyboardEvent): void => {
    if (!this.active) return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
      // With pointer lock on, the browser swallows Esc and fires pointerlockchange instead.
      this.onPauseKey();
      return;
    }
    if (!BOUND_KEYS.has(event.code)) return;
    // Stops Space scrolling and most Ctrl shortcuts from firing mid-run.
    event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);
    this.pressed.add(event.code);
    if (event.code === 'KeyR') this.onRestartKey();
  };

  private readonly keyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private readonly clear = (): void => {
    this.held.clear();
    this.pressed.clear();
    this.lookX = 0;
    this.lookY = 0;
  };

  private readonly mouseMove = (event: MouseEvent): void => {
    if (!this.active || !this.locked) return;
    // Some browsers report a huge spike on the first locked event; drop it. Later large values
    // are real flicks, since the browser merges mouse movement per frame.
    const spike = Math.abs(event.movementX) > 500 || Math.abs(event.movementY) > 500;
    if (this.freshLock && spike) {
      this.freshLock = false;
      return;
    }
    this.freshLock = false;
    this.lookX += event.movementX;
    this.lookY += event.movementY;
  };

  private readonly lockChange = (): void => {
    if (this.locked) this.freshLock = true;
    else this.onUnlock();
  };

  private readonly preventDefault = (event: Event): void => event.preventDefault();
}
