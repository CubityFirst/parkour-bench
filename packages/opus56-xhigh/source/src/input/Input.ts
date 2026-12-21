import type { PlayerInput } from '../player/PlayerController.ts';

type Action = 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide' | 'vault' | 'restart' | 'pause';

const KEYS: Record<string, Action> = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'jump',
  KeyC: 'slide', ControlLeft: 'slide', ControlRight: 'slide',
  KeyE: 'vault',
  KeyR: 'restart',
  KeyP: 'pause', Escape: 'pause',
};

const PITCH_LIMIT = (88 * Math.PI) / 180;
const RADIANS_PER_PIXEL = 0.0021;

/**
 * Keyboard and mouse. Holds which actions are down, remembers key-down edges
 * until the simulation has used them, and turns mouse movement into a look
 * direction. Look is applied straight from the events, without smoothing or
 * delay, because any lag there is the first thing a player notices.
 */
export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  /** Look and movement are ignored while false. */
  active = false;

  onRestart: () => void = () => {};
  onPause: () => void = () => {};
  onLockChange: (locked: boolean) => void = () => {};
  onLockError: () => void = () => {};

  private readonly held = new Set<string>();
  private readonly edges = new Set<Action>();
  private readonly element: HTMLElement;
  private readonly abort = new AbortController();
  /** Set when the browser refuses to lock the pointer: look with a free cursor. */
  private unlockedLook = false;

  constructor(element: HTMLElement) {
    this.element = element;
    const options = { signal: this.abort.signal };
    window.addEventListener('keydown', (e) => this.keyDown(e), options);
    window.addEventListener('keyup', (e) => this.held.delete(e.code), options);
    window.addEventListener('blur', () => this.release(), options);
    document.addEventListener('mousemove', (e) => this.mouseMove(e), options);
    document.addEventListener('pointerlockchange', () => this.onLockChange(this.locked), options);
    document.addEventListener('pointerlockerror', () => this.onLockError(), options);
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  /** Asks for the mouse. Must be called from a click or key press. */
  lock(): void {
    if (this.locked) return;
    const request = (options?: { unadjustedMovement: boolean }): Promise<void> | undefined =>
      (this.element.requestPointerLock as (o?: { unadjustedMovement: boolean }) => Promise<void> | undefined).call(this.element, options);
    try {
      // Raw movement skips the system's pointer acceleration where supported.
      const pending = request({ unadjustedMovement: true });
      pending?.catch?.((error: unknown) => {
        if (error instanceof DOMException && error.name === 'NotSupportedError') {
          request()?.catch?.(() => this.onLockError());
        } else {
          this.onLockError();
        }
      });
    } catch {
      this.onLockError();
    }
  }

  unlock(): void {
    if (this.locked) document.exitPointerLock();
  }

  /** Lets the game run where pointer lock is not available at all. */
  allowUnlockedLook(): void {
    this.unlockedLook = true;
  }

  release(): void {
    this.held.clear();
    this.edges.clear();
  }

  face(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  isDown(action: Action): boolean {
    for (const code of this.held) if (KEYS[code] === action) return true;
    return false;
  }

  /** Fills in what the runner should do. Edges are reported once and then cleared. */
  read(out: PlayerInput): void {
    out.forward = (this.isDown('forward') ? 1 : 0) - (this.isDown('back') ? 1 : 0);
    out.strafe = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    out.sprint = this.isDown('sprint');
    out.jumpHeld = this.isDown('jump');
    out.slideHeld = this.isDown('slide');
    out.jumpPressed = this.edges.has('jump');
    out.slidePressed = this.edges.has('slide');
    out.vaultPressed = this.edges.has('vault');
    out.yaw = this.yaw;
    this.edges.clear();
  }

  private keyDown(event: KeyboardEvent): void {
    const action = KEYS[event.code];
    if (!action) return;
    if (action === 'pause') {
      // With the pointer locked, Escape is handled by the browser itself.
      if (!event.repeat && (event.code === 'KeyP' || !this.locked)) this.onPause();
      return;
    }
    if (!this.active) return;
    // Stops page scrolling and shortcuts such as Ctrl+S while running.
    event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);
    if (action === 'restart') this.onRestart();
    else this.edges.add(action);
  }

  private mouseMove(event: MouseEvent): void {
    if (!this.active || !(this.locked || this.unlockedLook)) return;
    // Some browsers report a huge jump right after the pointer is captured.
    if (Math.abs(event.movementX) > 500 || Math.abs(event.movementY) > 500) return;
    const k = RADIANS_PER_PIXEL * this.sensitivity;
    this.yaw -= event.movementX * k;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch - event.movementY * k));
  }

  dispose(): void {
    this.abort.abort();
  }
}
