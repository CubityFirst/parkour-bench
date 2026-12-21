import type { MoveCommand } from '../player/PlayerController.ts';

type LockNavigator = Navigator & { keyboard?: { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void } };

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR', 'Space',
]);

/** Keyboard, mouse and pointer lock. Knows nothing about the game's rules. */
export class Input {
  /** Look movement since the last read, in raw mouse counts. */
  private lookX = 0;
  private lookY = 0;
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private readonly target: HTMLElement;
  onLockChange: (locked: boolean) => void = () => {};
  onLockError: () => void = () => {};
  /** Only swallow keys while the run is live, so menus keep normal keyboard use. */
  active = false;

  constructor(target: HTMLElement) {
    this.target = target;
    addEventListener('keydown', (e) => {
      if (!this.active || !GAME_KEYS.has(e.code)) return;
      e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.clear());
    document.addEventListener('mousemove', (e) => {
      if (!this.active || !this.locked) return;
      // Some browsers report a huge jump right after locking; ignore it.
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.lookX += e.movementX;
      this.lookY += e.movementY;
    });
    document.addEventListener('pointerlockchange', () => {
      this.clear();
      this.onLockChange(this.locked);
    });
    document.addEventListener('pointerlockerror', () => this.onLockError());
    // Outside fullscreen the browser owns Ctrl+W; at least ask before closing.
    addEventListener('beforeunload', (e) => {
      if (this.active) e.preventDefault();
    });
  }

  get locked(): boolean { return document.pointerLockElement === this.target; }

  /** Must be called from a click or key press. */
  async capture(fullscreen: boolean): Promise<void> {
    if (fullscreen && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
        // Lets Ctrl (slide) be held together with W without closing the tab.
        await (navigator as LockNavigator).keyboard?.lock?.([...GAME_KEYS]);
      } catch { /* windowed play is fine */ }
    }
    try {
      await this.target.requestPointerLock();
    } catch {
      this.onLockError();
    }
  }

  release(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  clear(): void {
    this.held.clear();
    this.pressed.clear();
    this.lookX = this.lookY = 0;
  }

  takeLook(): { x: number; y: number } {
    const out = { x: this.lookX, y: this.lookY };
    this.lookX = this.lookY = 0;
    return out;
  }

  takePress(code: string): boolean { return this.pressed.delete(code); }

  /** Current intent. Presses stay queued until `consumePresses`. */
  command(): MoveCommand {
    const h = (...codes: string[]): boolean => codes.some((c) => this.held.has(c));
    const p = (...codes: string[]): boolean => codes.some((c) => this.pressed.has(c));
    const axis = (plus: boolean, minus: boolean): number => (plus ? 1 : 0) - (minus ? 1 : 0);
    return {
      forward: axis(h('KeyW', 'ArrowUp'), h('KeyS', 'ArrowDown')),
      right: axis(h('KeyD', 'ArrowRight'), h('KeyA', 'ArrowLeft')),
      sprint: h('ShiftLeft', 'ShiftRight'),
      jumpHeld: h('Space'),
      slideHeld: h('ControlLeft', 'ControlRight', 'KeyC'),
      jumpPressed: p('Space'),
      slidePressed: p('ControlLeft', 'ControlRight', 'KeyC'),
      usePressed: p('KeyE'),
    };
  }

  consumePresses(): void { this.pressed.clear(); }
}
