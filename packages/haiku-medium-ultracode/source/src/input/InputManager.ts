/** What the player wants to do this frame, in player-relative terms. */
export interface PlayerIntent {
  /** -1..1, W is forward. */
  forward: number;
  /** -1..1, D is right. */
  strafe: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  /** Camera yaw in radians. */
  yaw: number;
}

const PREVENT_DEFAULT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * Keyboard and mouse state. Presses are latched until endFrame() so a tap
 * that happens between frames is never lost. Mouse look is only active while
 * the pointer is locked to the canvas.
 */
export class InputManager {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private lookX = 0;
  private lookY = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      if (PREVENT_DEFAULT.has(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === this.canvas) {
        this.lookX += e.movementX;
        this.lookY += e.movementY;
      }
    });
  }

  /** True once if the key was pressed this frame. */
  takePressed(code: string): boolean {
    return this.pressed.delete(code);
  }

  /** Mouse movement since the last call, in pixels. */
  consumeLook(): { dx: number; dy: number } {
    const look = { dx: this.lookX, dy: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return look;
  }

  readIntent(yaw: number): PlayerIntent {
    const held = (...codes: string[]): boolean => codes.some((c) => this.held.has(c));
    const pressed = (...codes: string[]): boolean => codes.some((c) => this.pressed.has(c));
    return {
      forward: (held('KeyW', 'ArrowUp') ? 1 : 0) - (held('KeyS', 'ArrowDown') ? 1 : 0),
      strafe: (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0),
      sprint: held('ShiftLeft', 'ShiftRight'),
      jumpHeld: held('Space'),
      jumpPressed: pressed('Space'),
      slidePressed: pressed('ControlLeft', 'ControlRight', 'KeyC'),
      vaultPressed: pressed('KeyE'),
      yaw,
    };
  }

  /** Clears one-shot presses. Call at the end of every frame. */
  endFrame(): void {
    this.pressed.clear();
  }
}
