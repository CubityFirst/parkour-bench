export type InputAction =
  | 'forward' | 'back' | 'left' | 'right'
  | 'sprint' | 'jump' | 'slide' | 'vault' | 'restart' | 'pause';

const BINDINGS: Record<string, InputAction> = {
  'KeyW': 'forward', 'ArrowUp': 'forward',
  'KeyS': 'back', 'ArrowDown': 'back',
  'KeyA': 'left', 'ArrowLeft': 'left',
  'KeyD': 'right', 'ArrowRight': 'right',
  'ShiftLeft': 'sprint', 'ShiftRight': 'sprint',
  'Space': 'jump',
  'ControlLeft': 'slide', 'ControlRight': 'slide', 'KeyC': 'slide',
  'KeyE': 'vault',
  'KeyR': 'restart',
  'Escape': 'pause'
};

export class InputState {
  pressed = new Set<InputAction>();
  // Edge-triggered presses, consumed with consumePress().
  private justPressed = new Set<InputAction>();
  // Jump button hold duration (for variable jump height).
  jumpHeldTime = 0;
  private jumpHeld = false;
  // Mouse look delta accumulated per frame.
  mouseDX = 0;
  mouseDY = 0;
  sensitivity = 0.18;

  // Pointer lock state.
  locked = false;
  private canvas: HTMLElement;
  // Listener bookkeeping for teardown.
  private kd = (e: KeyboardEvent) => this.onKey(e, true);
  private ku = (e: KeyboardEvent) => this.onKey(e, false);
  private mm = (e: MouseEvent) => {
    if (!this.locked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };
  private pl = () => {
    this.locked = document.pointerLockElement === this.canvas;
    if (!this.locked) {
      this.pressed.clear();
      this.jumpHeld = false;
      if (this.onUnlock) this.onUnlock();
    } else if (this.onLock) {
      this.onLock();
    }
  };

  onLock: (() => void) | null = null;
  onUnlock: (() => void) | null = null;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.kd);
    window.addEventListener('keyup', this.ku);
    window.addEventListener('mousemove', this.mm);
    document.addEventListener('pointerlockchange', this.pl);
    // Block default browser scroll/space actions when locked.
    window.addEventListener('keydown', (e) => {
      if (this.locked && (e.code === 'Space' || e.code.startsWith('Arrow'))) e.preventDefault();
    });
  }

  requestLock() {
    (this.canvas as any).requestPointerLock?.();
  }

  releaseLock() {
    document.exitPointerLock?.();
  }

  private onKey(e: KeyboardEvent, down: boolean) {
    const action = BINDINGS[e.code];
    if (!action) return;
    if (down) {
      if (!this.pressed.has(action)) this.justPressed.add(action);
      this.pressed.add(action);
      if (action === 'jump') this.jumpHeld = true;
    } else {
      this.pressed.delete(action);
      if (action === 'jump') {
        this.jumpHeld = false;
        this.jumpHeldTime = 0;
      }
    }
  }

  // Call once per frame to roll time-based state.
  tick(dt: number) {
    if (this.jumpHeld) this.jumpHeldTime += dt;
    else this.jumpHeldTime = 0;
  }

  consumePress(action: InputAction): boolean {
    if (this.justPressed.has(action)) {
      this.justPressed.delete(action);
      return true;
    }
    return false;
  }

  clearJustPressed() {
    this.justPressed.clear();
  }

  consumeMouse(): { dx: number; dy: number } {
    const dx = this.mouseDX * this.sensitivity;
    const dy = this.mouseDY * this.sensitivity;
    this.mouseDX = 0;
    this.mouseDY = 0;
    return { dx, dy };
  }

  dispose() {
    window.removeEventListener('keydown', this.kd);
    window.removeEventListener('keyup', this.ku);
    window.removeEventListener('mousemove', this.mm);
    document.removeEventListener('pointerlockchange', this.pl);
  }
}
