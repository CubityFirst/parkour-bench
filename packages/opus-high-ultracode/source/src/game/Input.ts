/**
 * Input – keyboard + pointer-lock mouse state.
 *
 * Gameplay code never reads DOM events directly. It reads:
 *  - `held(action)` for continuous actions (move, sprint, slide, jump-hold)
 *  - `consumePressed(action)` for edge-triggered actions (jump, vault, restart)
 *  - `consumeMouse()` for accumulated mouse delta since the last call
 *
 * A simulation override (`setSim`) lets automated tests inject inputs
 * deterministically without touching real devices.
 */

export type Action =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'sprint'
  | 'jump'
  | 'slide'
  | 'vault'
  | 'restart'
  | 'pause';

const KEYMAP: Record<string, Action> = {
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
  KeyE: 'vault',
  KeyR: 'restart',
  Escape: 'pause',
  KeyP: 'pause',
};

export class Input {
  private heldKeys = new Set<string>();
  private pressedActions = new Set<Action>();
  private mouseDX = 0;
  private mouseDY = 0;
  private sim: { held: Set<Action> } | null = null;
  /** Gameplay input is only collected while enabled (pointer locked & playing). */
  enabled = false;

  constructor(private readonly target: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown, { capture: true });
    window.addEventListener('keyup', this.onKeyUp, { capture: true });
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('mousemove', this.onMouseMove);
    // Right-click context menus would steal focus mid-run
    this.target.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (this.enabled) {
      // Prevent browser defaults (page scroll on Space, Ctrl+key shortcuts where possible)
      if (action !== 'pause') e.preventDefault();
    }
    // Edge presses only count during gameplay, so keys pressed in menus
    // don't leak into the next run as a jump / slide.
    if (!e.repeat && (this.enabled || this.sim)) {
      this.pressedActions.add(action);
    }
    this.heldKeys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
    // Releasing Ctrl while other keys are held can leave stale state in some browsers.
    if (e.key === 'Control') {
      this.heldKeys.delete('ControlLeft');
      this.heldKeys.delete('ControlRight');
    }
  };

  private onBlur = (): void => {
    this.heldKeys.clear();
    this.pressedActions.clear();
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled) return;
    if (document.pointerLockElement !== this.target) return;
    // Clamp absurd spikes that some browsers emit when (re)locking the pointer.
    const dx = Math.max(-300, Math.min(300, e.movementX || 0));
    const dy = Math.max(-300, Math.min(300, e.movementY || 0));
    this.mouseDX += dx;
    this.mouseDY += dy;
  };

  held(action: Action): boolean {
    if (this.sim) return this.sim.held.has(action);
    if (!this.enabled) return false;
    for (const code of this.heldKeys) {
      if (KEYMAP[code] === action) return true;
    }
    return false;
  }

  /** Returns true once per physical press (edge triggered). */
  consumePressed(action: Action): boolean {
    if (this.pressedActions.has(action)) {
      this.pressedActions.delete(action);
      return !!this.sim || this.enabled || action === 'pause';
    }
    return false;
  }

  /** Peek without consuming (used to latch presses into the fixed-step buffer). */
  wasPressed(action: Action): boolean {
    return this.pressedActions.has(action);
  }

  consumeMouse(): { dx: number; dy: number } {
    const r = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return r;
  }

  /** Drops all queued presses and mouse motion (on pause/resume/respawn). */
  flush(): void {
    this.pressedActions.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  releaseAll(): void {
    this.heldKeys.clear();
    this.flush();
  }

  /** Test hook: override held actions and queue presses. Pass null to return to real input. */
  setSim(held: Action[] | null, pressed: Action[] = []): void {
    if (held === null) {
      this.sim = null;
    } else {
      this.sim = { held: new Set(held) };
    }
    for (const a of pressed) this.pressedActions.add(a);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown, { capture: true });
    window.removeEventListener('keyup', this.onKeyUp, { capture: true });
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('mousemove', this.onMouseMove);
  }
}
