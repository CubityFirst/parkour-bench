import type { InputState } from '../player/PlayerController';

export interface InputEvents {
  jump: () => void;
  climb: () => void;
  restart: () => void;
  pause: () => void;
  mute: () => void;
}

/**
 * Keyboard and mouse input. Held keys are polled each frame; presses are
 * delivered as callbacks so the player's buffers see every press exactly once.
 */
export class Input {
  private held = new Set<string>();
  /** Accumulated pointer-lock mouse deltas since the last read. */
  mouseDX = 0;
  mouseDY = 0;
  locked = false;

  constructor(private canvas: HTMLElement, private events: InputEvents) {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
    });
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    this.held.add(e.code);
    switch (e.code) {
      case 'Space': e.preventDefault(); this.events.jump(); break;
      case 'KeyE': this.events.climb(); break;
      case 'KeyR': this.events.restart(); break;
      case 'KeyM': this.events.mute(); break;
      case 'Escape': this.events.pause(); break;
    }
  }

  /** Snapshot of held movement keys. */
  state(): InputState {
    const h = this.held;
    return {
      forward: h.has('KeyW') || h.has('ArrowUp'),
      back: h.has('KeyS') || h.has('ArrowDown'),
      left: h.has('KeyA') || h.has('ArrowLeft'),
      right: h.has('KeyD') || h.has('ArrowRight'),
      sprint: h.has('ShiftLeft') || h.has('ShiftRight'),
      jumpHeld: h.has('Space'),
      slideHeld: h.has('ControlLeft') || h.has('ControlRight') || h.has('KeyC'),
    };
  }

  /** Consume mouse movement accumulated since the last call. */
  takeMouse(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  /** True when a key is currently held (used for slide edge detection by the game). */
  isHeld(code: string): boolean { return this.held.has(code); }

  /** Clear held state (e.g. when a menu opens) so movement does not stick. */
  clear(): void { this.held.clear(); }
}
