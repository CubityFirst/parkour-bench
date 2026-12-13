import type { InputFrame } from './InputFrame';
import { emptyInput } from './InputFrame';

/**
 * Keyboard + mouse capture. Key *edges* are latched until the next simulation
 * step consumes them, so a tap shorter than one frame is never lost, and the
 * fixed-timestep loop sees each press exactly once.
 */
export class Input {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  /** Test hook: overrides keyboard state when set. */
  override: Partial<InputFrame> | null = null;
  enabled = false;

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return;
    if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow') || (e.ctrlKey && e.code !== 'KeyR')) {
      e.preventDefault();
    }
    if (!e.repeat) this.pressed.add(e.code);
    this.held.add(e.code);
  };
  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };
  private readonly onBlur = (): void => {
    this.held.clear();
  };
  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || !document.pointerLockElement) return;
    this.lookX += e.movementX;
    this.lookY += e.movementY;
  };

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('mousemove', this.onMouseMove);
  }

  /** Mouse movement accumulated since the last call (pixels). */
  consumeLook(): { x: number; y: number } {
    const r = { x: this.lookX, y: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return r;
  }

  wasPressed(code: string): boolean {
    return this.pressed.delete(code);
  }

  /** Build one step of input and consume edge-triggered presses. */
  sample(): InputFrame {
    const f = emptyInput();
    const h = (c: string) => this.held.has(c);
    f.moveZ = (h('KeyW') || h('ArrowUp') ? 1 : 0) - (h('KeyS') || h('ArrowDown') ? 1 : 0);
    f.moveX = (h('KeyD') || h('ArrowRight') ? 1 : 0) - (h('KeyA') || h('ArrowLeft') ? 1 : 0);
    f.sprint = h('ShiftLeft') || h('ShiftRight');
    f.jumpHeld = h('Space');
    f.slideHeld = h('ControlLeft') || h('ControlRight') || h('KeyC');
    f.jumpPressed = this.pressed.delete('Space');
    f.slidePressed = this.pressed.delete('ControlLeft') || this.pressed.delete('ControlRight') || this.pressed.delete('KeyC');
    f.vaultPressed = this.pressed.delete('KeyE');
    if (this.override) Object.assign(f, this.override);
    return f;
  }

  /** Forget everything (used when the game pauses or restarts). */
  clear(): void {
    this.held.clear();
    this.pressed.clear();
    this.lookX = 0;
    this.lookY = 0;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('mousemove', this.onMouseMove);
  }
}
