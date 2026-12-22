/**
 * Keyboard and mouse input.
 *
 * Keys are read by physical position (`KeyboardEvent.code`), so WASD works on every
 * keyboard layout. Held keys become axes; presses become one-shot flags the game clears
 * once a physics step has seen them. Mouse movement is accumulated between frames.
 */

const FORWARD = ['KeyW', 'ArrowUp'];
const BACK = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const SPRINT = ['ShiftLeft', 'ShiftRight'];
const JUMP = ['Space'];
const SLIDE = ['ControlLeft', 'ControlRight', 'KeyC'];
const INTERACT = ['KeyE'];
const RESTART = ['KeyR'];

const GAME_KEYS = new Set<string>([...FORWARD, ...BACK, ...LEFT, ...RIGHT, ...SPRINT, ...JUMP, ...SLIDE, ...INTERACT, ...RESTART, 'KeyP', 'Tab']);

/** Keys handed to the page instead of the browser while fullscreen (so Ctrl+W slides, not closes). */
const LOCKED_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'KeyP', 'KeyN', 'KeyT', 'KeyF', 'KeyQ', 'Tab', 'Space'];

interface KeyboardLock {
  lock?: (keys?: string[]) => Promise<void>;
  unlock?: () => void;
}

export class Input {
  /** Gameplay capture: when false, keys are left to the page (menus, sliders). */
  enabled = false;
  /** One-shot flags; the game clears them. */
  jumpPressed = false;
  slidePressed = false;
  interactPressed = false;
  restartPressed = false;
  /** Escape only ever pauses; P toggles (Escape cannot recapture the mouse). */
  escapePressed = false;
  pauseTogglePressed = false;
  /** True after any key or button went down (used to start the clock). */
  anyPressed = false;
  /** Pointer lock could not be obtained: look by dragging with the left button instead. */
  dragLook = false;

  onLockChange: ((locked: boolean) => void) | null = null;

  private readonly element: HTMLElement;
  private readonly down = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  private dragging = false;
  private pending: Array<(locked: boolean) => void> = [];

  constructor(element: HTMLElement) {
    this.element = element;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
    document.addEventListener('visibilitychange', this.releaseAll);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mousedown', this.onMouseDown);
    document.addEventListener('mouseup', this.onMouseUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    element.addEventListener('contextmenu', (e) => e.preventDefault());
    // Ctrl is the slide key and W is forward: without this, Ctrl+W would close the tab
    // mid-run. The browser asks for confirmation instead.
    window.addEventListener('beforeunload', (e) => {
      if (this.enabled && (this.down.has('ControlLeft') || this.down.has('ControlRight'))) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  // ------------------------------------------------------------------------- state

  private any(codes: string[]): boolean {
    for (const c of codes) if (this.down.has(c)) return true;
    return false;
  }

  get moveX(): number {
    return (this.any(RIGHT) ? 1 : 0) - (this.any(LEFT) ? 1 : 0);
  }

  get moveZ(): number {
    return (this.any(FORWARD) ? 1 : 0) - (this.any(BACK) ? 1 : 0);
  }

  get sprint(): boolean {
    return this.any(SPRINT);
  }

  get jumpHeld(): boolean {
    return this.any(JUMP);
  }

  get slideHeld(): boolean {
    return this.any(SLIDE);
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  /** Mouse movement since the last call, in pixels. */
  consumeLook(out: { x: number; y: number }): void {
    out.x = this.lookX;
    out.y = this.lookY;
    this.lookX = 0;
    this.lookY = 0;
  }

  clearPresses(): void {
    this.jumpPressed = false;
    this.slidePressed = false;
    this.interactPressed = false;
  }

  /** Forget everything that is held (focus loss, pause, respawn). */
  readonly releaseAll = (): void => {
    this.down.clear();
    this.dragging = false;
    this.lookX = 0;
    this.lookY = 0;
    this.jumpPressed = false;
    this.slidePressed = false;
    this.interactPressed = false;
    this.restartPressed = false;
    this.anyPressed = false;
  };

  // ------------------------------------------------------------------ pointer lock

  /** Captures the mouse. Resolves to false if the browser refuses. */
  requestLock(): Promise<boolean> {
    if (this.locked) return Promise.resolve(true);
    const el = this.element as HTMLElement & {
      requestPointerLock: (options?: { unadjustedMovement?: boolean }) => Promise<void> | void;
    };
    if (typeof el.requestPointerLock !== 'function') return Promise.resolve(false);

    return new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (ok: boolean): void => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        this.pending = this.pending.filter((p) => p !== done);
        resolve(ok);
      };
      const timer = window.setTimeout(() => done(this.locked), 1500);
      this.pending.push(done);

      const attempt = (raw: boolean): void => {
        let result: Promise<void> | void;
        try {
          // Raw input bypasses the operating system's pointer acceleration.
          result = raw ? el.requestPointerLock({ unadjustedMovement: true }) : el.requestPointerLock();
        } catch {
          if (raw) attempt(false);
          else done(false);
          return;
        }
        if (result && typeof result.then === 'function') {
          result.then(
            () => done(true),
            (err: unknown) => {
              const name = err instanceof Error ? err.name : '';
              if (raw && name === 'NotSupportedError') attempt(false);
              else done(false);
            },
          );
        }
      };
      attempt(true);
    });
  }

  exitLock(): void {
    if (document.pointerLockElement && typeof document.exitPointerLock === 'function') document.exitPointerLock();
  }

  private readonly onPointerLockChange = (): void => {
    const locked = this.locked;
    for (const p of this.pending.slice()) p(locked);
    if (!locked) this.releaseAll();
    this.onLockChange?.(locked);
  };

  private readonly onPointerLockError = (): void => {
    for (const p of this.pending.slice()) p(false);
  };

  // ------------------------------------------------------------ fullscreen helpers

  async enterFullscreen(): Promise<void> {
    const root = document.documentElement;
    try {
      if (!document.fullscreenElement && typeof root.requestFullscreen === 'function') {
        await root.requestFullscreen({ navigationUI: 'hide' });
      }
      const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
      if (document.fullscreenElement && keyboard?.lock) await keyboard.lock(LOCKED_KEYS);
    } catch {
      // Fullscreen is a nicety; the game plays the same in a window.
    }
  }

  exitFullscreen(): void {
    try {
      const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
      keyboard?.unlock?.();
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') void document.exitFullscreen();
    } catch {
      // ignore
    }
  }

  // ------------------------------------------------------------------------ events

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'Escape' || code === 'KeyP') {
      if (!e.repeat) {
        if (code === 'Escape') this.escapePressed = true;
        else this.pauseTogglePressed = true;
      }
      if (this.enabled) e.preventDefault();
      return;
    }
    if (!this.enabled) return;

    // While running, the game owns the keyboard: no page scrolling on Space, no "save
    // page" on Ctrl+S, no reload on Ctrl+R.
    if (GAME_KEYS.has(code) || e.ctrlKey || e.altKey) e.preventDefault();
    if (e.repeat) return;
    this.down.add(code);
    this.anyPressed = true;
    if (JUMP.includes(code)) this.jumpPressed = true;
    else if (SLIDE.includes(code)) this.slidePressed = true;
    else if (INTERACT.includes(code)) this.interactPressed = true;
    else if (RESTART.includes(code)) this.restartPressed = true;
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
    if (this.enabled && GAME_KEYS.has(e.code)) e.preventDefault();
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled) return;
    if (!this.locked && !(this.dragLook && this.dragging)) return;
    const dx = e.movementX || 0;
    const dy = e.movementY || 0;
    // Some browsers occasionally report one huge bogus delta while the pointer is locked.
    if (Math.abs(dx) > 600 || Math.abs(dy) > 600) return;
    this.lookX += dx;
    this.lookY += dy;
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (!this.enabled) return;
    if (e.button === 0 && !this.locked) this.dragging = true;
    if (this.locked) e.preventDefault();
  };

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.dragging = false;
  };
}
