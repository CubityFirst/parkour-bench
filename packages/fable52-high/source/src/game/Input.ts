import type { InputFrame } from '../player/PlayerController';

const GAME_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'ControlLeft',
  'ControlRight',
  'KeyC',
  'KeyE',
  'KeyR',
]);

const BASE_SENSITIVITY = 0.0022; // radians per pixel of mouse travel at 1.0x
const MAX_PITCH = Math.PI / 2 - 0.02;

/**
 * Keyboard and mouse state. Key presses are latched as edges until the next fixed
 * physics step consumes them, so a quick tap is never lost between frames.
 */
export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  autoSprint = false;
  /** Only read input while the game is actually being played. */
  enabled = false;
  onRestartCheckpoint: (() => void) | null = null;

  private readonly held = new Set<string>();
  private jumpEdge = false;
  private slideEdge = false;
  private vaultEdge = false;
  private readonly frame: InputFrame = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    vaultPressed: false,
    yaw: 0,
  };

  constructor(private readonly canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clear);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('visibilitychange', this.clear);
  }

  get locked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.held.add(e.code);
    switch (e.code) {
      case 'Space':
        this.jumpEdge = true;
        break;
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
        this.slideEdge = true;
        break;
      case 'KeyE':
        this.vaultEdge = true;
        break;
      case 'KeyR':
        this.onRestartCheckpoint?.();
        break;
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || !this.locked) return;
    // Ignore the occasional huge delta browsers report right after locking.
    const dx = Math.max(-400, Math.min(400, e.movementX || 0));
    const dy = Math.max(-400, Math.min(400, e.movementY || 0));
    const scale = BASE_SENSITIVITY * this.sensitivity;
    this.yaw -= dx * scale;
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch - dy * scale));
  };

  readonly clear = (): void => {
    this.held.clear();
    this.jumpEdge = false;
    this.slideEdge = false;
    this.vaultEdge = false;
  };

  private down(...codes: string[]): boolean {
    for (const c of codes) if (this.held.has(c)) return true;
    return false;
  }

  /** True while any movement key is held (used to start the run clock). */
  get anyMovement(): boolean {
    return this.down('KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space');
  }

  /** Builds the input for one fixed step. Edges are delivered once, then cleared. */
  sample(): InputFrame {
    const f = this.frame;
    f.moveZ = (this.down('KeyW', 'ArrowUp') ? 1 : 0) - (this.down('KeyS', 'ArrowDown') ? 1 : 0);
    f.moveX = (this.down('KeyD', 'ArrowRight') ? 1 : 0) - (this.down('KeyA', 'ArrowLeft') ? 1 : 0);
    const shift = this.down('ShiftLeft', 'ShiftRight');
    f.sprint = this.autoSprint ? !shift : shift;
    f.jumpHeld = this.down('Space');
    f.slideHeld = this.down('ControlLeft', 'ControlRight', 'KeyC');
    f.jumpPressed = this.jumpEdge;
    f.slidePressed = this.slideEdge;
    f.vaultPressed = this.vaultEdge;
    f.yaw = this.yaw;
    this.jumpEdge = false;
    this.slideEdge = false;
    this.vaultEdge = false;
    return f;
  }

  setLook(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clear);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('visibilitychange', this.clear);
  }
}
