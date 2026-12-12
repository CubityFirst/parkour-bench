export class Input {
  private keys = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  locked = false;
  jumpQueued = false;
  vaultQueued = false;

  constructor(private el: HTMLElement, private onEsc: () => void) {
    window.addEventListener("keydown", (e) => {
      const k = e.code;
      if (["Space", "ShiftLeft", "ControlLeft", "KeyC"].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) {
        if (k === "Space") this.jumpQueued = true;
        if (k === "KeyE") this.vaultQueued = true;
      }
      this.keys.add(k);
      if (k === "Escape") this.onEsc();
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    document.addEventListener("mousemove", (e) => {
      if (!this.locked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
    document.addEventListener("pointerlockchange", () => {
      this.locked = document.pointerLockElement === this.el;
      if (!this.locked) this.keys.clear();
    });
  }

  requestLock() {
    this.el.requestPointerLock();
  }
  exitLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  has(code: string) {
    return this.keys.has(code);
  }
  get forward() { return this.has("KeyW"); }
  get back() { return this.has("KeyS"); }
  get left() { return this.has("KeyA"); }
  get right() { return this.has("KeyD"); }
  get sprint() { return this.has("ShiftLeft") || this.has("ShiftRight"); }
  get crouch() { return this.has("ControlLeft") || this.has("KeyC"); }
  get jumpHeld() { return this.has("Space"); }

  consumeMouse() {
    const d = { x: this.mouseDX, y: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }
}
