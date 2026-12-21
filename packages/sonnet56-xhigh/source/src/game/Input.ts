/**
 * Raw keyboard and mouse state. Presses are latched until a physics step reads
 * them, so a tap between two steps is never lost.
 */
import type { MoveInput } from '../player/PlayerController.ts';

const SLIDE_KEYS = ['ControlLeft', 'ControlRight', 'KeyC'];
const BOUND = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyR', 'Space', 'ShiftLeft', 'ShiftRight',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ...SLIDE_KEYS,
]);

export class Input {
  private readonly held = new Set<string>();
  private jump = false;
  private slide = false;
  private interact = false;
  private restart = false;
  private mouseX = 0;
  private mouseY = 0;
  /** Only while true are game keys captured. */
  active = false;

  constructor() {
    window.addEventListener('keydown', (event) => this.keyDown(event));
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('mousemove', (event) => {
      if (!this.active) return;
      // Some browsers report a huge jump on the first locked frame.
      if (Math.abs(event.movementX) > 600 || Math.abs(event.movementY) > 600) return;
      this.mouseX += event.movementX || 0;
      this.mouseY += event.movementY || 0;
    });
  }

  private keyDown(event: KeyboardEvent): void {
    if (!this.active) return;
    if (BOUND.has(event.code)) event.preventDefault();
    else if (event.ctrlKey && /^Key|^Digit/.test(event.code)) event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);
    if (event.code === 'Space') this.jump = true;
    if (SLIDE_KEYS.includes(event.code)) this.slide = true;
    if (event.code === 'KeyE') this.interact = true;
    if (event.code === 'KeyR') this.restart = true;
  }

  private any(...codes: string[]): boolean {
    return codes.some((code) => this.held.has(code));
  }

  takeMouse(): [number, number] {
    const delta: [number, number] = [this.mouseX, this.mouseY];
    this.mouseX = this.mouseY = 0;
    return delta;
  }

  takeRestart(): boolean {
    const value = this.restart;
    this.restart = false;
    return value;
  }

  /** Builds one step's input and consumes the latched presses. */
  read(): MoveInput {
    const input: MoveInput = {
      moveX: (this.any('KeyD', 'ArrowRight') ? 1 : 0) - (this.any('KeyA', 'ArrowLeft') ? 1 : 0),
      moveZ: (this.any('KeyW', 'ArrowUp') ? 1 : 0) - (this.any('KeyS', 'ArrowDown') ? 1 : 0),
      sprint: this.any('ShiftLeft', 'ShiftRight'),
      jumpHeld: this.any('Space'),
      jumpPressed: this.jump,
      slideHeld: this.any(...SLIDE_KEYS),
      slidePressed: this.slide,
      interactPressed: this.interact,
    };
    this.jump = this.slide = this.interact = false;
    return input;
  }

  clear(): void {
    this.held.clear();
    this.jump = this.slide = this.interact = this.restart = false;
    this.mouseX = this.mouseY = 0;
  }
}
