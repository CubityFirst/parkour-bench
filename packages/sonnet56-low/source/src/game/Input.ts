/** Keyboard, mouse and pointer lock. */
import { emptyInput } from '../player/PlayerController.ts';

export class Input {
  state = emptyInput();
  private keys = new Set<string>();

  constructor(
    target: HTMLElement,
    handlers: { active(): boolean; look(dx: number, dy: number): void; key(code: string): void; unlock(): void },
  ) {
    addEventListener('keydown', (e) => {
      // Leave function keys (fullscreen, dev tools) to the browser.
      if (!handlers.active() || /^F\d+$/.test(e.code)) return;
      // Stop the browser acting on game keys (scroll, bookmarks, save...).
      e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      const s = this.state;
      if (e.code === 'Space') s.jumpPressed = true;
      if (e.code === 'KeyC' || e.code.startsWith('Control')) s.slidePressed = true;
      if (e.code === 'KeyE') s.interactPressed = true;
      this.sync();
      handlers.key(e.code);
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); this.sync(); });
    addEventListener('blur', () => this.clear());
    addEventListener('mousemove', (e) => {
      // Ignore the occasional huge spike some browsers report under pointer lock.
      if (document.pointerLockElement === target && handlers.active() && Math.abs(e.movementX) < 500) handlers.look(e.movementX, e.movementY);
    });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== target) { this.clear(); handlers.unlock(); }
    });
  }

  clear(): void {
    this.keys.clear();
    Object.assign(this.state, emptyInput());
  }

  private sync(): void {
    const k = (...codes: string[]) => codes.some((c) => this.keys.has(c));
    const s = this.state;
    s.forward = k('KeyW', 'ArrowUp');
    s.back = k('KeyS', 'ArrowDown');
    s.left = k('KeyA', 'ArrowLeft');
    s.right = k('KeyD', 'ArrowRight');
    s.sprint = k('ShiftLeft', 'ShiftRight');
    s.jump = k('Space');
    s.slide = k('KeyC', 'ControlLeft', 'ControlRight');
  }
}
