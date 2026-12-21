import type { PlayerInput } from '../player/PlayerState';
import type { Settings } from '../game/Settings';

const RADIANS_PER_PIXEL = 0.0021;
const MAX_PITCH = Math.PI / 2 - 0.03;
/** Larger deltas are only believed when they continue a real movement. */
const BIG_MOUSE_MOVE = 400;
const MAX_MOUSE_MOVE = 2000;

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'Space', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR',
]);

const MOVE_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight',
]);

/** Keys the browser would otherwise act on while Ctrl is held to slide. */
const LOCKED_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyR', 'KeyC', 'Space', 'ControlLeft', 'ControlRight', 'ShiftLeft'];

interface KeyboardLock { lock(keys?: string[]): Promise<void>; unlock(): void }

/** Keyboard, mouse and pointer lock. Everything else sees only PlayerInput. */
export class Input {
  yaw = 0;
  pitch = 0;
  /** Set by the game: keys only count while a run is in progress. */
  enabled = false;

  private readonly held = new Set<string>();
  /** Keys physically down, tracked even while the game ignores them. */
  private readonly physical = new Set<string>();
  private lockedAt = 0;
  private lastMove = { x: 0, y: 0 };
  private jumpPressed = false;
  private crouchPressed = false;
  private interactPressed = false;
  private readonly player: PlayerInput = {
    strafe: 0, forward: 0, sprint: false, jumpHeld: false, jumpPressed: false,
    crouchHeld: false, crouchPressed: false, interactPressed: false, yaw: 0, pitch: 0,
  };

  constructor(
    private readonly target: HTMLElement,
    private readonly settings: Settings,
    private readonly handlers: { lockLost: () => void; restart: () => void },
  ) {
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onLockChange);
    window.addEventListener('blur', this.onBlur);
  }

  dispose(): void {
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    window.removeEventListener('blur', this.onBlur);
  }

  get locked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Resolves true once the mouse is captured. Must follow a user gesture. */
  async capture(): Promise<boolean> {
    if (this.locked) return true;
    try {
      await this.target.requestPointerLock();
    } catch {
      return false; // Usually the short cooldown after Esc.
    }
    // Older browsers return nothing and report through the event instead.
    for (let i = 0; i < 20 && !this.locked; i++) await new Promise((done) => setTimeout(done, 25));
    return this.locked;
  }

  release(): void {
    if (this.locked) document.exitPointerLock();
  }

  /** Optional: in fullscreen, Chromium can pass Ctrl+W through to the page. */
  async enterFullscreen(): Promise<void> {
    if (!this.settings.fullscreen || document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen();
      await (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard?.lock?.(LOCKED_KEYS);
    } catch { /* Not allowed here. The game works in a window too. */ }
  }

  leaveFullscreen(): void {
    if (!document.fullscreenElement) return;
    (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard?.unlock?.();
    document.exitFullscreen().catch(() => { /* Already leaving. */ });
  }

  setView(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  clear(): void {
    this.held.clear();
    this.jumpPressed = this.crouchPressed = this.interactPressed = false;
  }

  /** Picks up movement keys already held when a run starts or resumes. */
  adoptHeldKeys(): void {
    for (const code of this.physical) if (MOVE_KEYS.has(code)) this.held.add(code);
  }

  /** Input for the next fixed step. Presses are handed over exactly once. */
  sample(): PlayerInput {
    const p = this.player;
    const down = (...codes: string[]): boolean => codes.some((code) => this.held.has(code));
    p.forward = Number(down('KeyW', 'ArrowUp')) - Number(down('KeyS', 'ArrowDown'));
    p.strafe = Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft'));
    p.sprint = this.settings.autoSprint || down('ShiftLeft', 'ShiftRight');
    p.jumpHeld = down('Space');
    p.crouchHeld = down('ControlLeft', 'ControlRight', 'KeyC');
    p.jumpPressed = this.jumpPressed;
    p.crouchPressed = this.crouchPressed;
    p.interactPressed = this.interactPressed;
    p.yaw = this.yaw;
    p.pitch = this.pitch;
    this.jumpPressed = this.crouchPressed = this.interactPressed = false;
    return p;
  }

  /** The last sampled input, with the current view. Consumes nothing. */
  peek(): PlayerInput {
    this.player.yaw = this.yaw;
    this.player.pitch = this.pitch;
    return this.player;
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!GAME_KEYS.has(event.code)) return;
    this.physical.add(event.code);
    if (!this.enabled) return;
    event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);
    if (event.code === 'Space') this.jumpPressed = true;
    else if (event.code === 'KeyC' || event.code.startsWith('Control')) this.crouchPressed = true;
    else if (event.code === 'KeyE') this.interactPressed = true;
    else if (event.code === 'KeyR') this.handlers.restart();
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
    this.physical.delete(event.code);
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.enabled || !this.locked) return;
    const { movementX: dx, movementY: dy } = event;
    if (this.isBogusMove(dx, dy)) return;
    const scale = RADIANS_PER_PIXEL * this.settings.sensitivity;
    this.yaw -= dx * scale;
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.pitch - dy * scale));
  };

  /**
   * Browsers sometimes report one huge jump right after locking, or a lone spike
   * later on. A real flick builds up, so its big deltas follow others.
   */
  private isBogusMove(dx: number, dy: number): boolean {
    const size = Math.hypot(dx, dy);
    const previous = this.lastMove;
    const continues = dx * previous.x + dy * previous.y > 0 && Math.hypot(previous.x, previous.y) > 60;
    this.lastMove = { x: dx, y: dy };
    if (size <= BIG_MOUSE_MOVE) return false;
    return size > MAX_MOUSE_MOVE || !continues || performance.now() - this.lockedAt < 100;
  }

  private readonly onLockChange = (): void => {
    this.lastMove = { x: 0, y: 0 };
    if (this.locked) {
      this.lockedAt = performance.now();
      return;
    }
    this.clear();
    this.handlers.lockLost();
  };

  private readonly onBlur = (): void => {
    this.clear();
    this.physical.clear();
    if (this.enabled) this.handlers.lockLost();
  };
}
