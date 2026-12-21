import type { PlayerInput } from '../player/PlayerTypes.ts';

const PITCH_LIMIT = 1.5;
const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'Space', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR',
]);

/** Keyboard, mouse and pointer lock. Knows nothing about the game rules. */
export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  /** While false, game keys and mouse movement are ignored. */
  active = false;
  onLockChange: (locked: boolean) => void = () => {};
  onRespawn: () => void = () => {};

  private readonly held = new Set<string>();
  private jump = false;
  private slide = false;
  private use = false;
  private lockedAt = 0;
  private readonly element: HTMLElement;

  constructor(element: HTMLElement) {
    this.element = element;
    addEventListener('keydown', (e) => this.keyDown(e));
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.clear());
    document.addEventListener('mousemove', (e) => this.mouseMove(e));
    document.addEventListener('pointerlockchange', () => {
      this.lockedAt = performance.now();
      this.onLockChange(this.locked);
    });
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  /** Resolves to false when the browser refuses (e.g. just after pressing Esc). */
  async lock(): Promise<boolean> {
    if (this.locked) return true;
    return new Promise<boolean>((resolve) => {
      const finish = (ok: boolean): void => {
        clearTimeout(timer);
        document.removeEventListener('pointerlockchange', changed);
        document.removeEventListener('pointerlockerror', failed);
        resolve(ok);
      };
      const changed = (): void => finish(this.locked);
      const failed = (): void => finish(false);
      const timer = setTimeout(() => finish(this.locked), 1500);
      document.addEventListener('pointerlockchange', changed);
      document.addEventListener('pointerlockerror', failed);
      try {
        // Older browsers return undefined instead of a promise.
        const request = this.element.requestPointerLock() as Promise<void> | undefined;
        request?.catch(failed);
      } catch { failed(); }
    });
  }

  unlock(): void {
    if (this.locked) document.exitPointerLock();
  }

  clear(): void {
    this.held.clear();
    this.jump = this.slide = this.use = false;
  }

  /** Snapshot for one fixed step; key presses are consumed by it. */
  sample(): PlayerInput {
    const h = this.held;
    const axis = (neg: string[], pos: string[]): number =>
      (pos.some((k) => h.has(k)) ? 1 : 0) - (neg.some((k) => h.has(k)) ? 1 : 0);
    const out: PlayerInput = {
      strafe: axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']),
      forward: axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']),
      sprint: h.has('ShiftLeft') || h.has('ShiftRight'),
      jumpHeld: h.has('Space'),
      slideHeld: h.has('KeyC') || h.has('ControlLeft') || h.has('ControlRight'),
      jumpPressed: this.jump,
      slidePressed: this.slide,
      usePressed: this.use,
      yaw: this.yaw,
    };
    this.jump = this.slide = this.use = false;
    return out;
  }

  private keyDown(e: KeyboardEvent): void {
    if (!this.active || !GAME_KEYS.has(e.code)) return;
    e.preventDefault(); // no page scroll, and no Ctrl+S / Ctrl+D while sliding
    this.held.add(e.code); // repeats too: the key may be down since before play began
    if (e.repeat) return;
    if (e.code === 'Space') this.jump = true;
    else if (e.code === 'KeyC' || e.code.startsWith('Control')) this.slide = true;
    else if (e.code === 'KeyE') this.use = true;
    else if (e.code === 'KeyR' && !e.ctrlKey) this.onRespawn();
  }

  private mouseMove(e: MouseEvent): void {
    if (!this.active || !this.locked) return;
    // Some browsers report rare huge deltas right after locking; drop those.
    const jump = Math.max(Math.abs(e.movementX), Math.abs(e.movementY));
    if (jump > 300 && performance.now() - this.lockedAt < 150) return;
    const k = 0.0021 * this.sensitivity;
    this.yaw -= e.movementX * k;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch - e.movementY * k));
  }
}
