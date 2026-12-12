/**
 * Input - centralises keyboard, mouse and Pointer Lock handling.
 *
 * - Movement keys are polled (held state) by the player each fixed step.
 * - "Pressed this step" edges (jump, slide, vault, restart) are latched so a
 *   single physics step reliably sees them even across variable frame rates.
 * - Mouse motion is accumulated between frames and consumed by the camera.
 */

export type ActionKey = 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide' | 'vault' | 'restart';

export class Input {
  // Held state
  private held: Record<ActionKey, boolean> = {
    forward: false,
    back: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
    slide: false,
    vault: false,
    restart: false,
  };

  // Edge latches (set on keydown, cleared when consumed)
  private pressed: Partial<Record<ActionKey, boolean>> = {};

  // Accumulated mouse delta since last consume
  private mouseDX = 0;
  private mouseDY = 0;

  pointerLocked = false;

  // headless / scripted simulation override (used by the debug harness & tests)
  private sim: { held: Record<ActionKey, boolean>; pressed: Set<ActionKey> } | null = null;

  // callbacks the Game wires up
  onPause: (() => void) | null = null;
  onPointerLockChange: ((locked: boolean) => void) | null = null;

  private readonly element: HTMLElement;

  constructor(element: HTMLElement) {
    this.element = element;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onLockChange);
    // Lost focus should release all keys to avoid "stuck" inputs.
    window.addEventListener('blur', this.releaseAll);
  }

  private keyToAction(code: string): ActionKey | null {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        return 'forward';
      case 'KeyS':
      case 'ArrowDown':
        return 'back';
      case 'KeyA':
      case 'ArrowLeft':
        return 'left';
      case 'KeyD':
      case 'ArrowRight':
        return 'right';
      case 'ShiftLeft':
      case 'ShiftRight':
        return 'sprint';
      case 'Space':
        return 'jump';
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
        return 'slide';
      case 'KeyE':
        return 'vault';
      case 'KeyR':
        return 'restart';
      default:
        return null;
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape') {
      // Esc is handled by the browser for pointer lock exit, but we also
      // trigger our pause explicitly so the menu appears.
      this.onPause?.();
      return;
    }
    const action = this.keyToAction(e.code);
    if (!action) return;
    // Prevent space/arrow page scroll while playing.
    if (this.pointerLocked) e.preventDefault();
    if (!this.held[action]) this.pressed[action] = true;
    this.held[action] = true;
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const action = this.keyToAction(e.code);
    if (!action) return;
    this.held[action] = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.pointerLocked) return;
    this.mouseDX += e.movementX || 0;
    this.mouseDY += e.movementY || 0;
  };

  private onLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.element;
    if (!this.pointerLocked) this.releaseAll();
    this.onPointerLockChange?.(this.pointerLocked);
  };

  private releaseAll = () => {
    (Object.keys(this.held) as ActionKey[]).forEach((k) => (this.held[k] = false));
  };

  requestLock() {
    // requestPointerLock may return a promise in newer browsers; ignore errors.
    const res = this.element.requestPointerLock() as unknown as Promise<void> | undefined;
    if (res && typeof res.catch === 'function') res.catch(() => {});
  }

  exitLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  setSim(held: Record<ActionKey, boolean>, pressed: ActionKey[]) {
    this.sim = { held, pressed: new Set(pressed) };
  }

  clearSim() {
    this.sim = null;
  }

  /** Held state query. */
  isDown(a: ActionKey): boolean {
    if (this.sim) return !!this.sim.held[a];
    return this.held[a];
  }

  /** Consume a pressed edge (true once per keypress). */
  consumePressed(a: ActionKey): boolean {
    if (this.sim) {
      if (this.sim.pressed.has(a)) {
        this.sim.pressed.delete(a);
        return true;
      }
      return false;
    }
    if (this.pressed[a]) {
      this.pressed[a] = false;
      return true;
    }
    return false;
  }

  /** Peek a pressed edge without consuming. */
  wasPressed(a: ActionKey): boolean {
    return !!this.pressed[a];
  }

  /** Read & clear accumulated mouse delta. */
  consumeMouse(): { dx: number; dy: number } {
    const dx = this.mouseDX;
    const dy = this.mouseDY;
    this.mouseDX = 0;
    this.mouseDY = 0;
    return { dx, dy };
  }

  /** Movement input vector in local space: x = right, z = forward. */
  moveVector(): { x: number; z: number } {
    const x = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    const z = (this.isDown('forward') ? 1 : 0) - (this.isDown('back') ? 1 : 0);
    return { x, z };
  }

  clearEdges() {
    this.pressed = {};
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    window.removeEventListener('blur', this.releaseAll);
  }
}
