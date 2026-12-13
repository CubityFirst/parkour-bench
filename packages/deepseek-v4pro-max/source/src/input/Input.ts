/**
 * Keyboard + mouse input with per-frame edge queries and pointer-lock
 * management. Mouse deltas use `movementX/Y` when pointer-locked and fall
 * back to client-coordinate deltas (headless / simulated environments).
 */

export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();
  private released = new Set<string>();

  mouseDX = 0;
  mouseDY = 0;

  pointerLocked = false;
  lockListeners: Array<(locked: boolean) => void> = [];

  private canvas: HTMLElement | null = null;
  private lastClientX = 0;
  private lastClientY = 0;
  private hasLastClient = false;

  attach(canvas: HTMLElement): void {
    this.canvas = canvas;

    window.addEventListener("keydown", (e) => {
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
      if (e.code === "Space" || e.code === "Tab") e.preventDefault();
    });
    window.addEventListener("keyup", (e) => {
      this.down.delete(e.code);
      this.released.add(e.code);
    });
    window.addEventListener("blur", () => {
      this.down.clear();
    });

    window.addEventListener("mousemove", (e) => {
      if (this.pointerLocked) {
        let dx = e.movementX;
        let dy = e.movementY;
        // Simulated / headless environments often report zero movement,
        // fall back to client-coordinate deltas.
        if (dx === 0 && dy === 0 && this.hasLastClient) {
          dx = e.clientX - this.lastClientX;
          dy = e.clientY - this.lastClientY;
        }
        this.mouseDX += dx;
        this.mouseDY += dy;
      }
      this.lastClientX = e.clientX;
      this.lastClientY = e.clientY;
      this.hasLastClient = true;
    });

    document.addEventListener("pointerlockchange", () => {
      this.pointerLocked = document.pointerLockElement === canvas;
      for (const fn of this.lockListeners) fn(this.pointerLocked);
    });
    document.addEventListener("pointerlockerror", () => {
      this.pointerLocked = false;
      for (const fn of this.lockListeners) fn(false);
    });
  }

  onLockChange(fn: (locked: boolean) => void): void {
    this.lockListeners.push(fn);
  }

  /** Must be called directly from a user gesture. Async in some browsers. */
  requestLock(): void {
    if (!this.canvas) return;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          /* pointerlockerror handles it */
        });
      }
    } catch {
      /* pointerlockerror handles it */
    }
  }

  exitLock(): void {
    try {
      if (document.pointerLockElement) document.exitPointerLock();
    } catch {
      /* ignore */
    }
  }

  isDown(code: string): boolean {
    return this.down.has(code);
  }

  wasPressed(code: string): boolean {
    return this.pressed.has(code);
  }

  wasReleased(code: string): boolean {
    return this.released.has(code);
  }

  /** Frame boundary: consume edges, keep mouse deltas until the game reads them. */
  endFrame(): void {
    this.pressed.clear();
    this.released.clear();
  }

  /** Read + clear accumulated mouse deltas. */
  takeMouse(): { dx: number; dy: number } {
    const out = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return out;
  }
}
