/**
 * Keyboard and mouse. Holds keys as state and presses as latched edges, which are consumed
 * by the next fixed simulation step so none are lost at high refresh rates.
 */
import { clamp } from './math.ts';
import { emptyInput, type SimInput } from '../player/types.ts';

const LOOK_RADIANS_PER_PIXEL = 0.0022;
const PITCH_LIMIT = (89 * Math.PI) / 180;

const SLIDE_KEYS = ['ControlLeft', 'ControlRight', 'KeyC'];
/** Keys whose browser default would pull focus or open something mid-run. */
const BLOCKED_KEYS = new Set(['Tab', 'AltLeft', 'AltRight', 'Slash', 'Quote']);
const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'Space', 'KeyE', 'KeyR', ...SLIDE_KEYS,
]);

export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  /** Only while true are keys captured and the mouse applied. */
  active = false;

  /** Called when the restart-from-checkpoint key is pressed during play. */
  onRestart: () => void = () => {};

  private readonly held = new Set<string>();
  private jumpPressed = false;
  private slidePressed = false;
  private actionPressed = false;
  /** Browsers can report one huge jump right after locking. */
  private skipNextMove = false;

  constructor(target: Window, lockElement: Element) {
    target.addEventListener('keydown', (e) => this.keyDown(e));
    target.addEventListener('keyup', (e) => this.held.delete(e.code));
    target.addEventListener('blur', () => this.clear());
    target.document.addEventListener('pointerlockchange', () => {
      this.skipNextMove = target.document.pointerLockElement === lockElement;
    });
    target.addEventListener('mousemove', (e) => {
      if (!this.active || target.document.pointerLockElement !== lockElement) return;
      if (this.skipNextMove) {
        this.skipNextMove = false;
        return;
      }
      this.look(e.movementX, e.movementY);
    });
  }

  /** Apply a relative mouse movement in pixels. */
  look(dx: number, dy: number): void {
    // Only absurd values are dropped: a hard flick is well over a thousand pixels.
    if (Math.abs(dx) > 4000 || Math.abs(dy) > 4000) return;
    const scale = LOOK_RADIANS_PER_PIXEL * this.sensitivity;
    this.yaw -= dx * scale;
    this.pitch = clamp(this.pitch - dy * scale, -PITCH_LIMIT, PITCH_LIMIT);
  }

  setLook(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  /** Release everything, e.g. when the window loses focus or the game pauses. */
  clear(): void {
    this.held.clear();
    this.jumpPressed = false;
    this.slidePressed = false;
    this.actionPressed = false;
  }

  /** Input for one simulation step. Press edges are reported once. */
  sample(): SimInput {
    const has = (...codes: string[]): boolean => codes.some((c) => this.held.has(c));
    const input = emptyInput();
    input.moveZ = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0);
    input.moveX = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
    input.sprint = has('ShiftLeft', 'ShiftRight');
    input.jumpHeld = has('Space');
    input.slideHeld = has(...SLIDE_KEYS);
    input.jumpPressed = this.jumpPressed;
    input.slidePressed = this.slidePressed;
    input.actionPressed = this.actionPressed;
    input.yaw = this.yaw;
    input.pitch = this.pitch;
    this.jumpPressed = this.slidePressed = this.actionPressed = false;
    return input;
  }

  private keyDown(e: KeyboardEvent): void {
    if (!this.active) return;
    // Keep Ctrl+S, Ctrl+D and friends from opening browser panels mid-run.
    if (GAME_KEYS.has(e.code) || BLOCKED_KEYS.has(e.code) || e.ctrlKey) e.preventDefault();
    if (e.repeat || !GAME_KEYS.has(e.code)) return;
    this.held.add(e.code);
    if (e.code === 'Space') this.jumpPressed = true;
    else if (SLIDE_KEYS.includes(e.code)) this.slidePressed = true;
    else if (e.code === 'KeyE') this.actionPressed = true;
    else if (e.code === 'KeyR') this.onRestart();
  }
}
