/** Keyboard and pointer-lock mouse input, turned into per-step InputFrames. */
import type { InputFrame } from '../types';

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'Space',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

export class Input {
  private readonly held = new Set<string>();
  private jumpPressed = false;
  private slidePressed = false;
  private interactPressed = false;
  private restartPressed = false;
  private mouseX = 0;
  private mouseY = 0;
  /** Only while true are game keys captured and mouse movement used. */
  private active = false;
  private readonly cleanup: (() => void)[] = [];

  constructor() {
    this.listen(window, 'keydown', (e: KeyboardEvent) => {
      if (!this.active) return;
      if (GAME_KEYS.has(e.code) || e.ctrlKey) e.preventDefault();
      this.held.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') this.jumpPressed = true;
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') this.slidePressed = true;
      if (e.code === 'KeyE') this.interactPressed = true;
      if (e.code === 'KeyR') this.restartPressed = true;
    });
    this.listen(window, 'keyup', (e: KeyboardEvent) => this.held.delete(e.code));
    this.listen(window, 'blur', () => this.clear());
    this.listen(document, 'mousemove', (e: MouseEvent) => {
      if (!this.active) return;
      // Some browsers occasionally report a huge jump right after locking.
      if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return;
      this.mouseX += e.movementX;
      this.mouseY += e.movementY;
    });
  }

  setActive(active: boolean): void {
    this.active = active;
    this.clear();
  }

  clear(): void {
    this.held.clear();
    this.clearEdges();
  }

  /** Drops queued presses and mouse movement but remembers which keys are down. */
  clearEdges(): void {
    this.jumpPressed = this.slidePressed = this.interactPressed = this.restartPressed = false;
    this.mouseX = this.mouseY = 0;
  }

  /** Mouse movement since the last call. */
  takeMouse(): { x: number; y: number } {
    const out = { x: this.mouseX, y: this.mouseY };
    this.mouseX = this.mouseY = 0;
    return out;
  }

  takeRestart(): boolean {
    const r = this.restartPressed;
    this.restartPressed = false;
    return r;
  }

  /** Builds the intent for one fixed step and consumes the press edges. */
  frame(): InputFrame {
    const down = (...codes: string[]) => (codes.some((c) => this.held.has(c)) ? 1 : 0);
    const f: InputFrame = {
      forward: down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
      strafe: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      sprint: down('ShiftLeft', 'ShiftRight') === 1,
      jumpHeld: down('Space') === 1,
      jumpPressed: this.jumpPressed,
      slideHeld: down('KeyC', 'ControlLeft', 'ControlRight') === 1,
      slidePressed: this.slidePressed,
      interactPressed: this.interactPressed,
    };
    this.jumpPressed = this.slidePressed = this.interactPressed = false;
    return f;
  }

  dispose(): void {
    for (const off of this.cleanup) off();
  }

  private listen<E extends Event>(target: EventTarget, type: string, handler: (e: E) => void): void {
    target.addEventListener(type, handler as EventListener);
    this.cleanup.push(() => target.removeEventListener(type, handler as EventListener));
  }
}
