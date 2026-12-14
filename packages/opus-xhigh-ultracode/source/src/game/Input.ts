/**
 * Keyboard + mouse input.
 *
 * - Keys are tracked by `KeyboardEvent.code` so the layout does not matter (WASD stays WASD on AZERTY).
 * - "pressed" edges are latched until the fixed-step simulation consumes them, so a key tapped
 *   between two physics ticks is never lost (important for jump buffering at low frame rates).
 * - Mouse deltas are accumulated only while the pointer is locked.
 * - A simulation override lets automated tests drive the game deterministically.
 */

export type Action = 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide' | 'vault' | 'restart' | 'pause';

const BINDINGS: Record<Action, string[]> = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  slide: ['ControlLeft', 'ControlRight', 'KeyC'],
  vault: ['KeyE'],
  restart: ['KeyR'],
  pause: ['Escape', 'KeyP'],
};

/** Keys whose default browser behavior must be suppressed during play (scrolling, focus activation...). */
const PREVENT_DEFAULT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyC', 'ControlLeft', 'ControlRight', 'Tab']);

export interface SimInput {
  held: Partial<Record<Action, boolean>>;
}

export class Input {
  private readonly down = new Set<string>();
  private readonly pressedEdges = new Set<Action>();
  private mouseDX = 0;
  private mouseDY = 0;
  private sim: SimInput | null = null;
  private readonly simPressed = new Set<Action>();
  /** When false (menus open) key presses are not latched as gameplay actions. */
  gameplayEnabled = false;
  /** Fired on every keydown with the action it maps to (used for pause/restart handling). */
  onAction: ((action: Action) => void) | null = null;

  private readonly target: HTMLElement;

  constructor(target: HTMLElement) {
    this.target = target;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('visibilitychange', this.handleBlur);
  }

  get pointerLocked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Must be called from a user gesture (click / key handler) to be honored by the browser. */
  requestPointerLock(): Promise<boolean> {
    if (this.pointerLocked) return Promise.resolve(true);
    try {
      const result = this.target.requestPointerLock() as unknown;
      if (result && typeof (result as Promise<void>).then === 'function') {
        return (result as Promise<void>).then(
          () => true,
          () => false,
        );
      }
      return Promise.resolve(true);
    } catch {
      return Promise.resolve(false);
    }
  }

  exitPointerLock(): void {
    if (this.pointerLocked) document.exitPointerLock();
  }

  /** True while the action's key is held (or the simulation says so). */
  isHeld(action: Action): boolean {
    if (this.sim) return !!this.sim.held[action];
    for (const code of BINDINGS[action]) if (this.down.has(code)) return true;
    return false;
  }

  /** Returns true once per press. Consumed by the fixed-step update. */
  consumePressed(action: Action): boolean {
    if (this.sim) {
      const had = this.simPressed.has(action);
      this.simPressed.delete(action);
      return had;
    }
    const had = this.pressedEdges.has(action);
    this.pressedEdges.delete(action);
    return had;
  }

  /** Discard latched presses (used when resuming/respawning so stale presses don't fire). */
  clearPressed(): void {
    this.pressedEdges.clear();
    this.simPressed.clear();
  }

  /** Returns and resets accumulated mouse movement in pixels. */
  consumeMouse(): { dx: number; dy: number } {
    const result = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return result;
  }

  /** Test hook: override held keys (null restores the real keyboard). */
  setSim(sim: SimInput | null, pressed: Action[] = []): void {
    this.sim = sim;
    for (const a of pressed) this.simPressed.add(a);
  }

  get simulated(): boolean {
    return this.sim !== null;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('visibilitychange', this.handleBlur);
  }

  private actionFor(code: string): Action | null {
    for (const action of Object.keys(BINDINGS) as Action[]) {
      if (BINDINGS[action].includes(code)) return action;
    }
    return null;
  }

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    const action = this.actionFor(e.code);
    if (this.gameplayEnabled) {
      if (PREVENT_DEFAULT.has(e.code)) e.preventDefault();
      // Ctrl is the slide key, so Ctrl + any bound key (R restart, E vault, P pause, S/A/D move...)
      // must not trigger the browser shortcut (reload, address bar, print, save...) while playing.
      // Reserved shortcuts such as Ctrl+W cannot be blocked by pages; beforeunload covers those.
      if ((e.ctrlKey || e.metaKey) && action) e.preventDefault();
    }
    if (e.repeat) return;
    this.down.add(e.code);
    if (action && this.gameplayEnabled) this.pressedEdges.add(action);
    if (action) this.onAction?.(action);
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
  };

  private readonly handleBlur = (): void => {
    this.down.clear();
    this.pressedEdges.clear();
  };

  private readonly handleMouseMove = (e: MouseEvent): void => {
    if (!this.pointerLocked) return;
    // Some browsers report huge spikes when the lock engages; ignore absurd deltas.
    if (Math.abs(e.movementX) > 600 || Math.abs(e.movementY) > 600) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };
}
