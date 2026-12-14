const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight',
  'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR', 'KeyM',
]);

export class Input {
  private readonly down = new Set<string>();
  private readonly pressed = new Set<string>();
  private readonly released = new Set<string>();
  private mouseX = 0;
  private mouseY = 0;
  private enabled = false;

  constructor(private readonly element: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp, { passive: false });
    window.addEventListener('blur', this.clear);
    document.addEventListener('mousemove', this.onMouseMove);
    element.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.clear();
  }

  isDown(...codes: string[]): boolean {
    return codes.some((code) => this.down.has(code));
  }

  wasPressed(code: string): boolean {
    return this.pressed.has(code);
  }

  wasReleased(code: string): boolean {
    return this.released.has(code);
  }

  consumeMouse(): { x: number; y: number } {
    const delta = { x: this.mouseX, y: this.mouseY };
    this.mouseX = 0;
    this.mouseY = 0;
    return delta;
  }

  endStep(): void {
    this.pressed.clear();
    this.released.clear();
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.enabled && GAME_KEYS.has(event.code)) event.preventDefault();
    if (!this.down.has(event.code)) this.pressed.add(event.code);
    this.down.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (this.enabled && GAME_KEYS.has(event.code)) event.preventDefault();
    this.down.delete(event.code);
    this.released.add(event.code);
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (!this.enabled || document.pointerLockElement !== this.element) return;
    this.mouseX += event.movementX;
    this.mouseY += event.movementY;
  };

  private readonly clear = (): void => {
    this.down.clear();
    this.pressed.clear();
    this.released.clear();
    this.mouseX = 0;
    this.mouseY = 0;
  };
}
