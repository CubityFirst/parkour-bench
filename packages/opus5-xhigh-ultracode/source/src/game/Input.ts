import { createInput, type InputState } from '../player/PlayerState';

export type InputAction = 'pause' | 'restart' | 'lockLost' | 'lockGained';

/**
 * Keyboard + pointer-lock mouse input.
 *
 * Deliberately avoids the Fullscreen and Keyboard Lock APIs: pointer lock on
 * its own is enough for a first-person game and keeps the page well behaved.
 */
export class Input {
  readonly state: InputState = createInput();
  private keys = new Set<string>();
  private mouseDX = 0;
  private mouseDY = 0;
  private listeners: Array<() => void> = [];
  private actionHandlers = new Map<InputAction, Array<() => void>>();

  /** True while the pointer is locked to the canvas. */
  locked = false;
  private capture = true;

  /** Set when input should be ignored (menus, pause). Disabling it also drops
   *  every held key, so holding W through a pause does not resume you running. */
  get captureMovement(): boolean {
    return this.capture;
  }

  set captureMovement(value: boolean) {
    if (!value && this.capture) this.keys.clear();
    this.capture = value;
  }

  constructor(private readonly element: HTMLElement) {}

  attach(): void {
    const onKeyDown = (e: KeyboardEvent): void => {
      // Record the key before the auto-repeat guard. The held-key set is
      // cleared on pointer-lock loss and on blur, and the OS only ever sends
      // repeats for a key that is still physically down - so if repeats were
      // dropped here, a key held across a pause could never be seen again
      // until the player released and pressed it.
      this.keys.add(e.code);
      // Stop the page scrolling under the game. Only while the game owns the
      // keyboard, or Tab/Space/arrows would stop working in the menus.
      if (this.capture && SCROLL_KEYS.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      switch (e.code) {
        case 'Space':
          this.state.jumpPressed = true;
          break;
        case 'ControlLeft':
        case 'ControlRight':
        case 'KeyC':
          this.state.slidePressed = true;
          break;
        case 'KeyE':
          this.state.vaultPressed = true;
          break;
        case 'KeyR':
          this.fire('restart');
          break;
        case 'Escape':
          this.fire('pause');
          break;
        default:
          break;
      }
    };
    const onKeyUp = (e: KeyboardEvent): void => {
      this.keys.delete(e.code);
    };
    const onMouseMove = (e: MouseEvent): void => {
      if (!this.locked) return;
      this.mouseDX += e.movementX ?? 0;
      this.mouseDY += e.movementY ?? 0;
    };
    const onLockChange = (): void => {
      this.locked = document.pointerLockElement === this.element;
      if (this.locked) {
        this.fire('lockGained');
      } else {
        this.keys.clear();
        this.fire('lockLost');
      }
    };
    const onBlur = (): void => {
      this.keys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', onLockChange);
    window.addEventListener('blur', onBlur);

    this.listeners = [
      () => window.removeEventListener('keydown', onKeyDown),
      () => window.removeEventListener('keyup', onKeyUp),
      () => document.removeEventListener('mousemove', onMouseMove),
      () => document.removeEventListener('pointerlockchange', onLockChange),
      () => window.removeEventListener('blur', onBlur),
    ];
  }

  detach(): void {
    for (const off of this.listeners) off();
    this.listeners = [];
  }

  on(action: InputAction, handler: () => void): void {
    const list = this.actionHandlers.get(action) ?? [];
    list.push(handler);
    this.actionHandlers.set(action, list);
  }

  private fire(action: InputAction): void {
    for (const h of this.actionHandlers.get(action) ?? []) h();
  }

  requestLock(): void {
    const el = this.element as HTMLElement & { requestPointerLock?: () => Promise<void> | void };
    try {
      const result = el.requestPointerLock?.();
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => {
          /* the browser refused; the game still runs, just without mouse look */
        });
      }
    } catch {
      /* ignore */
    }
  }

  releaseLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Mouse delta accumulated since the last call. */
  takeMouseDelta(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  /** Refreshes the held-key part of the input state. Edges persist until the
   *  simulation consumes them. */
  sample(yaw: number, autoSprint: boolean): InputState {
    const s = this.state;
    if (!this.capture) {
      s.forward = 0;
      s.right = 0;
      s.sprint = false;
      s.jumpHeld = false;
      s.slideHeld = false;
      s.jumpPressed = false;
      s.slidePressed = false;
      s.vaultPressed = false;
      s.yaw = yaw;
      return s;
    }
    const k = this.keys;
    const fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const right = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    s.forward = fwd;
    s.right = right;
    s.sprint = autoSprint ? !k.has('ShiftLeft') && !k.has('ShiftRight') : k.has('ShiftLeft') || k.has('ShiftRight');
    s.jumpHeld = k.has('Space');
    s.slideHeld = k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC');
    s.yaw = yaw;
    return s;
  }

  clearEdges(): void {
    this.state.jumpPressed = false;
    this.state.slidePressed = false;
    this.state.vaultPressed = false;
  }
}

const SCROLL_KEYS = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Tab',
]);
