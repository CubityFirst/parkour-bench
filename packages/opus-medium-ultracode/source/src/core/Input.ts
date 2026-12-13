/**
 * Keyboard + mouse input.
 *
 * - Held keys are tracked by KeyboardEvent.code (layout independent).
 * - "Pressed" edges are latched until the fixed-step simulation consumes them, so a quick
 *   tap that starts and ends between two physics steps is never lost.
 * - Mouse movement is only accumulated while pointer lock is active.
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

const ACTIONS = Object.keys(BINDINGS) as Action[];

export class Input {
  private held = new Set<string>();
  private pressedLatch = new Set<Action>();
  private mouseDX = 0;
  private mouseDY = 0;
  /** Optional simulated input used by automated tests (window.__SF debug API). */
  private sim: { held: Set<Action>; pressed: Set<Action> } | null = null;
  /** When false, keyboard events are ignored (menus open). */
  enabled = true;
  onPausePressed: (() => void) | null = null;
  onRestartPressed: (() => void) | null = null;

  constructor(private readonly target: HTMLElement) {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('mousemove', this.handleMouseMove);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const action = actionFor(e.code);
    // Block browser defaults for game keys (space scrolling, Ctrl+key shortcuts where possible).
    if (action && action !== 'pause' && this.enabled) e.preventDefault();
    if (e.ctrlKey && this.enabled && (e.code === 'KeyW' || e.code === 'KeyS' || e.code === 'KeyD' || e.code === 'KeyA')) {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.held.add(e.code);
    if (!action) return;
    if (action === 'pause') {
      this.onPausePressed?.();
      return;
    }
    if (!this.enabled) return;
    if (action === 'restart') this.onRestartPressed?.();
    this.pressedLatch.add(action);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private handleBlur = (): void => {
    this.held.clear();
    this.pressedLatch.clear();
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (document.pointerLockElement !== this.target && !this.pointerLockOverride) return;
    // Some browsers report huge spikes when lock is (re)acquired; ignore absurd values.
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  /** Tests can flag pointer lock as active without the real API. */
  pointerLockOverride = false;

  isHeld(a: Action): boolean {
    if (this.sim) return this.sim.held.has(a);
    if (!this.enabled) return false;
    for (const code of BINDINGS[a]) if (this.held.has(code)) return true;
    return false;
  }

  /** True once per key press; cleared by consumePressed() after a fixed step. */
  wasPressed(a: Action): boolean {
    if (this.sim) return this.sim.pressed.has(a);
    return this.pressedLatch.has(a);
  }

  /** Called after each fixed simulation step so edges are seen exactly once. */
  consumePressed(): void {
    this.pressedLatch.clear();
    if (this.sim) this.sim.pressed.clear();
  }

  takeMouseDelta(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  /** Drop latched presses and mouse motion but keep the set of physically held keys. */
  clearEdges(): void {
    this.pressedLatch.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  clear(): void {
    this.held.clear();
    this.pressedLatch.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  /** Debug/test hook: replace real input with a scripted state (null restores real input). */
  setSim(held: Action[] | null, pressed: Action[] = []): void {
    if (held === null) {
      this.sim = null;
      return;
    }
    this.sim = { held: new Set(held), pressed: new Set(pressed) };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('mousemove', this.handleMouseMove);
  }
}

function actionFor(code: string): Action | null {
  for (const a of ACTIONS) if (BINDINGS[a].includes(code)) return a;
  return null;
}
