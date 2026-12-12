/** Centralised keyboard + mouse input. Edge-triggered helpers for actions. */
export class Input {
  private down = new Set<string>();
  private pressedThisFrame = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  locked = false;

  constructor(private canvas: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      const k = e.code;
      if (!this.down.has(k)) this.pressedThisFrame.add(k);
      this.down.add(k);
      if (
        ['Space', 'ControlLeft', 'ControlRight', 'KeyC', 'ShiftLeft'].includes(k) &&
        this.locked
      ) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    document.addEventListener('mousemove', (e) => {
      if (this.locked) {
        this.mouseDX += e.movementX;
        this.mouseDY += e.movementY;
      }
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
    });
  }

  requestLock() {
    this.canvas.requestPointerLock();
  }
  releaseLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  isDown(code: string): boolean {
    return this.down.has(code);
  }
  pressed(code: string): boolean {
    return this.pressedThisFrame.has(code);
  }

  // Semantic aggregates
  get forward() {
    return this.isDown('KeyW');
  }
  get back() {
    return this.isDown('KeyS');
  }
  get left() {
    return this.isDown('KeyA');
  }
  get right() {
    return this.isDown('KeyD');
  }
  get sprint() {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight');
  }
  get jump() {
    return this.isDown('Space');
  }
  get jumpPressed() {
    return this.pressed('Space');
  }
  get slide() {
    return this.isDown('ControlLeft') || this.isDown('ControlRight') || this.isDown('KeyC');
  }
  get slidePressed() {
    return this.pressed('ControlLeft') || this.pressed('ControlRight') || this.pressed('KeyC');
  }
  get vaultPressed() {
    return this.pressed('KeyE');
  }
  get restartPressed() {
    return this.pressed('KeyR');
  }

  consumeMouse(): [number, number] {
    const d: [number, number] = [this.mouseDX, this.mouseDY];
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  endFrame() {
    this.pressedThisFrame.clear();
  }
}
