/** Keyboard + pointer-lock mouse. Turns DOM events into per-physics-step `Intent`s. */
import type { Intent } from '../player/types.ts';

export interface InputCallbacks {
  look(dx: number, dy: number): void;
  restartCheckpoint(): void;
  pause(): void;
  /** pointer lock was lost (Esc, alt-tab, ...) */
  lockLost(): void;
}

const BLOCKED = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export class Input {
  /** gameplay keys are only consumed while active */
  active = false;
  private readonly held = new Set<string>();
  private jumpEdge = false;
  private slideEdge = false;
  private useEdge = false;
  private readonly abort = new AbortController();
  private readonly canvas: HTMLElement;
  private readonly cb: InputCallbacks;

  constructor(canvas: HTMLElement, cb: InputCallbacks) {
    this.canvas = canvas;
    this.cb = cb;
    const opts = { signal: this.abort.signal };
    window.addEventListener('keydown', (e) => this.onKey(e), opts);
    window.addEventListener('keyup', (e) => this.held.delete(e.code), opts);
    window.addEventListener('blur', () => this.clear(), opts);
    document.addEventListener('mousemove', (e) => {
      if (!this.active || document.pointerLockElement !== this.canvas) return;
      // some browsers emit a huge spurious delta right after locking
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.cb.look(e.movementX, e.movementY);
    }, opts);
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== this.canvas && this.active) this.cb.lockLost();
    }, opts);
    canvas.addEventListener('mousedown', () => { if (this.active) this.lock(); }, opts);
    // Ctrl+W cannot be intercepted; at least ask before the tab closes mid-run
    window.addEventListener('beforeunload', (e) => { if (this.active) e.preventDefault(); }, opts);
  }

  lock(): void {
    if (document.pointerLockElement === this.canvas) return;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch(() => { /* needs a user gesture; clicking the canvas retries */ });
    } catch { /* unsupported */ }
  }

  unlock(): void { if (document.pointerLockElement) document.exitPointerLock(); }

  clear(): void {
    this.held.clear();
    this.clearEdges();
  }

  /** Forget queued presses but keep keys that are still physically down (used on respawn). */
  clearEdges(): void {
    this.jumpEdge = this.slideEdge = this.useEdge = false;
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.active) return;
    if (BLOCKED.has(e.code) || e.ctrlKey) e.preventDefault();
    this.held.add(e.code);
    if (e.repeat) return;
    switch (e.code) {
      case 'Space': this.jumpEdge = true; break;
      case 'KeyC': case 'ControlLeft': case 'ControlRight': this.slideEdge = true; break;
      case 'KeyE': this.useEdge = true; break;
      case 'KeyR': this.cb.restartCheckpoint(); break;
      case 'Escape': case 'KeyP': e.preventDefault(); this.cb.pause(); break;
    }
  }

  private down(...codes: string[]): boolean { return codes.some((c) => this.held.has(c)); }

  /** Edge flags are handed out once, to the first physics step that asks. */
  consume(): Intent {
    const intent: Intent = {
      forward: (this.down('KeyW', 'ArrowUp') ? 1 : 0) - (this.down('KeyS', 'ArrowDown') ? 1 : 0),
      strafe: (this.down('KeyD', 'ArrowRight') ? 1 : 0) - (this.down('KeyA', 'ArrowLeft') ? 1 : 0),
      sprint: this.down('ShiftLeft', 'ShiftRight'),
      jumpHeld: this.down('Space'),
      jumpPressed: this.jumpEdge,
      slideHeld: this.down('KeyC', 'ControlLeft', 'ControlRight'),
      slidePressed: this.slideEdge,
      usePressed: this.useEdge,
    };
    this.jumpEdge = this.slideEdge = this.useEdge = false;
    return intent;
  }

  dispose(): void { this.abort.abort(); }
}
