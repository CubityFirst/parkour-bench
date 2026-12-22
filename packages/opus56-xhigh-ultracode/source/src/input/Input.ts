import { createMoveInput, type MoveInput } from '../player/MoveInput';
import { clamp } from '../util/math';

/** Radians per mouse count at sensitivity 1. */
const LOOK_SCALE = 0.0021;
const MAX_PITCH = (Math.PI / 2) * 0.985;
/**
 * Some browsers report a single absurd jump while the pointer is locked. A real flick can be just as
 * large on a fast mouse, but it builds up: only a big value out of nowhere is dropped.
 */
const SPIKE_SIZE = 500;
const SPIKE_RATIO = 10;

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'Space',
]);

/** Browser shortcuts that stay available while playing. */
const isBrowserKey = (code: string): boolean => /^(F\d+|Escape)$/.test(code);

/** What Game needs from an input device; a scripted runner can take its place. */
export interface MoveSource {
  sample(dt: number): MoveInput;
}

/** Keyboard state, mouse look and pointer lock. Knows nothing about the game rules. */
export class Input implements MoveSource {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  invertY = false;
  /** When false, keys are left alone so menus and browser shortcuts work normally. */
  active = false;

  onLockChange: (locked: boolean) => void = () => {};
  onRestart: () => void = () => {};

  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private readonly move = createMoveInput();
  private skipMoves = 0;
  private lastMoveSize = 0;

  constructor(private readonly element: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clear);
    window.addEventListener('wheel', this.swallow, { passive: false });
    window.addEventListener('contextmenu', this.swallow);
    window.addEventListener('mousedown', this.onMouseButton);
    window.addEventListener('mouseup', this.onMouseButton);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  get locked(): boolean {
    return document.pointerLockElement === this.element;
  }

  /** Resolves to false if the browser refused, e.g. during the short cool-down after Esc. */
  async lock(): Promise<boolean> {
    // Raw mouse input feels better where it is supported.
    return this.locked || (await this.requestLock({ unadjustedMovement: true })) || (await this.requestLock());
  }

  /** Not every browser returns a promise from requestPointerLock, but all of them send the events. */
  private requestLock(options?: PointerLockOptions): Promise<boolean> {
    return new Promise((resolve) => {
      const settle = (): void => {
        document.removeEventListener('pointerlockchange', settle);
        document.removeEventListener('pointerlockerror', settle);
        resolve(this.locked);
      };
      document.addEventListener('pointerlockchange', settle);
      document.addEventListener('pointerlockerror', settle);
      try {
        const request = this.element.requestPointerLock(options) as Promise<void> | undefined;
        request?.then(settle, settle);
      } catch {
        settle();
      }
    });
  }

  unlock(): void {
    if (this.locked) document.exitPointerLock();
  }

  setLook(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  /** Forgets everything held or pressed (pause, respawn, focus loss). */
  readonly clear = (): void => {
    this.held.clear();
    this.pressed.clear();
  };

  /** Drops key presses that nobody consumed yet, but keeps held keys. */
  clearPresses(): void {
    this.pressed.clear();
  }

  /** Input for one fixed step. Key presses are reported exactly once. */
  sample(): MoveInput {
    const m = this.move;
    const down = (...codes: string[]): boolean => codes.some((c) => this.held.has(c));
    const hit = (...codes: string[]): boolean => codes.some((c) => this.pressed.has(c));
    m.forward = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
    m.strafe = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
    m.sprint = down('ShiftLeft', 'ShiftRight');
    m.jumpHeld = down('Space');
    m.jumpPressed = hit('Space');
    m.crouchHeld = down('ControlLeft', 'ControlRight', 'KeyC');
    m.crouchPressed = hit('ControlLeft', 'ControlRight', 'KeyC');
    m.interactHeld = down('KeyE');
    m.interactPressed = hit('KeyE');
    m.yaw = this.yaw;
    m.pitch = this.pitch;
    this.pressed.clear();
    return m;
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    // Cmd shortcuts belong to the system, and macOS never reports the release of keys pressed with Cmd.
    if (!this.active || event.metaKey || isBrowserKey(event.code)) return;
    // Space must not scroll, Ctrl+S / Ctrl+D while sliding must not open dialogs, Alt must not open the
    // menu bar, Tab must not move the focus.
    event.preventDefault();
    this.dropStaleModifiers(event);
    if (!GAME_KEYS.has(event.code)) return;
    this.held.add(event.code);
    // A key that is still down after a pause only reports repeats: it counts as held, not as pressed.
    if (event.repeat) return;
    this.pressed.add(event.code);
    if (event.code === 'KeyR') this.onRestart();
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (event.code.startsWith('Meta')) this.clear();
    this.held.delete(event.code);
    this.dropStaleModifiers(event);
    // Firefox clicks a focused button on the release of Space.
    if (this.active) this.swallow(event);
  };

  /** With both Shift (or Ctrl) keys down, Windows reports the release of only one of them. */
  private dropStaleModifiers(event: KeyboardEvent): void {
    if (!event.shiftKey) {
      this.held.delete('ShiftLeft');
      this.held.delete('ShiftRight');
    }
    if (!event.ctrlKey) {
      this.held.delete('ControlLeft');
      this.held.delete('ControlRight');
    }
  }

  /** Ctrl + wheel would zoom the page in the middle of a slide, a right click would open a menu. */
  private readonly swallow = (event: Event): void => {
    if (this.active) event.preventDefault();
  };

  /** The side buttons of a mouse navigate back and forward. */
  private readonly onMouseButton = (event: MouseEvent): void => {
    if (event.button >= 3) this.swallow(event);
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.active || !this.locked) return;
    if (this.skipMoves > 0) {
      this.skipMoves--;
      return;
    }
    const size = Math.hypot(event.movementX, event.movementY);
    const isSpike = size > SPIKE_SIZE && size > SPIKE_RATIO * (this.lastMoveSize + 20);
    this.lastMoveSize = size;
    if (isSpike) return;
    const scale = LOOK_SCALE * this.sensitivity;
    this.yaw -= event.movementX * scale;
    this.pitch -= event.movementY * scale * (this.invertY ? -1 : 1);
    this.pitch = clamp(this.pitch, -MAX_PITCH, MAX_PITCH);
  };

  private readonly onPointerLockChange = (): void => {
    this.skipMoves = 1;
    this.lastMoveSize = 0;
    if (!this.locked) this.clear();
    this.onLockChange(this.locked);
  };

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clear);
    window.removeEventListener('wheel', this.swallow);
    window.removeEventListener('contextmenu', this.swallow);
    window.removeEventListener('mousedown', this.onMouseButton);
    window.removeEventListener('mouseup', this.onMouseButton);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }
}
