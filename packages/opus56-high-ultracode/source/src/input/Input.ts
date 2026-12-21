import type { PlayerInput } from '../player/PlayerController.ts';

const RADIANS_PER_PIXEL = 0.0021;
const MAX_PITCH = Math.PI / 2 - 0.02;
/** Some browsers report a huge jump right after locking the pointer. */
const SETTLE_TIME = 120;
const SETTLE_MAX_DELTA = 150;

type Action = 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide' | 'action';

const BINDINGS: Readonly<Record<string, Action>> = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'jump',
  ControlLeft: 'slide', ControlRight: 'slide', KeyC: 'slide',
  KeyE: 'action',
};

export interface InputCallbacks {
  lockChanged(locked: boolean): void;
  lockFailed(): void;
  restart(): void;
}

/**
 * Keyboard and mouse state. Key presses are latched until a physics step reads
 * them, so a tap shorter than a frame still counts.
 */
export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  invertY = false;
  autoSprint = false;
  /** Gameplay keys are ignored (and left to the page) while this is false. */
  enabled = false;

  private readonly held = new Map<string, Action>();
  private readonly pressed = new Set<Action>();
  private readonly target: HTMLElement;
  private lockedAt = 0;
  /** Browsers whose lock request returns a promise report failure there, not by event. */
  private lockUsesPromise = false;
  private readonly callbacks: InputCallbacks;
  private readonly listeners = new AbortController();

  constructor(target: HTMLElement, callbacks: InputCallbacks) {
    this.target = target;
    this.callbacks = callbacks;
    const { signal } = this.listeners;
    window.addEventListener('keydown', (event) => this.onKeyDown(event), { signal });
    window.addEventListener('keyup', (event) => this.held.delete(event.code), { signal });
    window.addEventListener('blur', () => this.release(), { signal });
    document.addEventListener('mousemove', (event) => this.onMouseMove(event), { signal });
    document.addEventListener('pointerlockchange', () => {
      this.lockedAt = performance.now();
      callbacks.lockChanged(this.locked);
    }, { signal });
    document.addEventListener('pointerlockerror', () => {
      if (!this.lockUsesPromise) callbacks.lockFailed();
    }, { signal });
    target.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
  }

  get locked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Must be called from a click or key press. */
  async lock(): Promise<void> {
    if (this.locked) return;
    try {
      // Raw movement skips the system's pointer acceleration where supported.
      const request: unknown = this.target.requestPointerLock({ unadjustedMovement: true });
      this.lockUsesPromise = request instanceof Promise;
      await request;
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'NotSupportedError') {
        this.callbacks.lockFailed();
        return;
      }
      try {
        await this.target.requestPointerLock();
      } catch {
        this.callbacks.lockFailed();
      }
    }
  }

  unlock(): void {
    if (this.locked) document.exitPointerLock();
  }

  /** Forgets every key, e.g. when pausing or respawning. */
  release(): void {
    this.held.clear();
    this.pressed.clear();
  }

  /** Drops presses that were not used, but keeps held keys. */
  clearPresses(): void {
    this.pressed.clear();
  }

  setView(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  get wantsToMove(): boolean {
    return this.isHeld('forward') || this.isHeld('back') || this.isHeld('left') || this.isHeld('right') || this.pressed.has('jump');
  }

  /** Writes the state for one physics step and consumes the latched presses. */
  sample(out: PlayerInput): void {
    out.forward = Number(this.isHeld('forward')) - Number(this.isHeld('back'));
    out.strafe = Number(this.isHeld('right')) - Number(this.isHeld('left'));
    out.sprint = this.isHeld('sprint') !== this.autoSprint;
    out.jumpHeld = this.isHeld('jump');
    out.slideHeld = this.isHeld('slide');
    out.jumpPressed = this.pressed.has('jump');
    out.slidePressed = this.pressed.has('slide');
    out.actionPressed = this.pressed.has('action');
    out.yaw = this.yaw;
    out.pitch = this.pitch;
    this.pressed.clear();
  }

  dispose(): void {
    this.listeners.abort();
  }

  private isHeld(action: Action): boolean {
    for (const value of this.held.values()) if (value === action) return true;
    return false;
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = BINDINGS[event.code];
    if (!this.enabled) {
      // Remember it, so a key held through the start or resume click works at once.
      if (action) this.held.set(event.code, action);
      return;
    }
    if (event.code === 'KeyR' && !event.metaKey) {
      // Ctrl is a slide key, so Ctrl+R means "restart" here, not "reload".
      event.preventDefault();
      if (!event.repeat) this.callbacks.restart();
      return;
    }
    if (!action) return;
    // Stops Space from scrolling and Ctrl+S/D/... from opening browser dialogs mid-slide.
    event.preventDefault();
    if (event.repeat) return;
    this.held.set(event.code, action);
    this.pressed.add(action);
  }

  private onMouseMove(event: MouseEvent): void {
    if (!this.enabled || !this.locked) return;
    const { movementX, movementY } = event;
    const settling = performance.now() - this.lockedAt < SETTLE_TIME;
    if (settling && Math.max(Math.abs(movementX), Math.abs(movementY)) > SETTLE_MAX_DELTA) return;
    const scale = RADIANS_PER_PIXEL * this.sensitivity;
    this.yaw -= movementX * scale;
    this.pitch -= movementY * scale * (this.invertY ? -1 : 1);
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.pitch));
  }
}
