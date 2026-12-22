import type { PlayerInput } from '../player/PlayerController.ts';

/** Keyboard + pointer-lock mouse input. Mouse deltas accumulate until consumed. */
export class Input {
  readonly state: PlayerInput = { moveX: 0, moveZ: 0, sprint: false, jump: false, slide: false, interact: false };
  /** Called for single-press game keys (restart, etc.). */
  onKey: (code: string) => void = () => {};

  private keys = new Set<string>();
  private mouseDX = 0;
  private mouseDY = 0;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clear);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  get locked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  /** Refreshes the movement state from the held keys. */
  poll(): PlayerInput {
    const k = this.keys;
    const s = this.state;
    s.moveX = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    s.moveZ = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    s.sprint = k.has('ShiftLeft') || k.has('ShiftRight');
    s.jump = k.has('Space');
    s.slide = k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC');
    s.interact = k.has('KeyE');
    return s;
  }

  consumeMouse(): { dx: number; dy: number } {
    const out = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return out;
  }

  clear = (): void => {
    this.keys.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  };

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clear);
    document.removeEventListener('mousemove', this.onMouseMove);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'BUTTON') && e.code !== 'Escape') return;
    // Stop the page from scrolling or the browser from acting on game keys where it lets us.
    if (e.code === 'Space' || e.code.startsWith('Arrow') || (e.ctrlKey && ['KeyS', 'KeyD', 'KeyA', 'KeyE', 'KeyR'].includes(e.code))) {
      e.preventDefault();
    }
    if (!e.repeat) {
      this.keys.add(e.code);
      this.onKey(e.code);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.locked) return;
    // Some browsers report a huge bogus delta right after locking; drop those.
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };
}
