/**
 * Input layer: keyboard + pointer-locked mouse look. Produces the per-step
 * input for PlayerPhysics and owns the look angles.
 */
import type { StepInput } from './PlayerPhysics.ts';

export class PlayerController {
  yaw = 0;
  pitch = 0;
  /** Multiplier from the settings menu (1 = default). */
  sensitivity = 1;
  /** Called for one-shot keys that the game (not the player body) handles. */
  onRestartKey: (() => void) | null = null;
  onMuteKey: (() => void) | null = null;
  enabled = false;

  private keys = new Set<string>();
  private jumpQueued = false;
  private vaultBuffer = 0;
  private target: HTMLElement;
  private readonly listeners: Array<() => void> = [];

  constructor(target: HTMLElement) {
    this.target = target;
    const on = <K extends keyof DocumentEventMap>(type: K, fn: (e: DocumentEventMap[K]) => void) => {
      document.addEventListener(type, fn);
      this.listeners.push(() => document.removeEventListener(type, fn));
    };
    on('keydown', (e) => this.onKeyDown(e));
    on('keyup', (e) => this.keys.delete(e.code));
    on('mousemove', (e) => this.onMouseMove(e));
    const blur = () => this.keys.clear();
    window.addEventListener('blur', blur);
    this.listeners.push(() => window.removeEventListener('blur', blur));
  }

  get locked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Must be called from a user gesture. Resolves to false if the browser refused. */
  async requestLock(): Promise<boolean> {
    if (this.locked) return true;
    try {
      await (this.target.requestPointerLock() as unknown as Promise<void> | undefined);
    } catch {
      return false;
    }
    return true;
  }

  releaseLock(): void {
    if (this.locked) document.exitPointerLock();
  }

  setLook(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  clearInput(): void {
    this.keys.clear();
    this.jumpQueued = false;
    this.vaultBuffer = 0;
  }

  /** The vault key stays "pressed" for a moment so it works slightly before reaching an obstacle. */
  consumeVault(): void {
    this.vaultBuffer = 0;
  }

  get strafe(): number {
    return (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
  }

  get anyMoveKey(): boolean {
    return this.keys.has('KeyW') || this.keys.has('KeyA') || this.keys.has('KeyS') || this.keys.has('KeyD') || this.keys.has('Space');
  }

  /** Builds the input for one fixed physics step. Edge-triggered flags are consumed. */
  sample(dt: number): StepInput {
    const k = this.keys;
    const inp: StepInput = {
      forward: (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0),
      strafe: this.strafe,
      yaw: this.yaw,
      sprint: k.has('ShiftLeft') || k.has('ShiftRight'),
      jumpHeld: k.has('Space'),
      jumpPressed: this.jumpQueued,
      crouchHeld: k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC'),
      vaultPressed: this.vaultBuffer > 0,
    };
    this.jumpQueued = false;
    this.vaultBuffer = Math.max(0, this.vaultBuffer - dt);
    return inp;
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (!this.enabled) return;
    // Keep the page from scrolling or triggering browser shortcuts while playing.
    if (e.code === 'Space' || e.code.startsWith('Arrow') || (e.ctrlKey && e.code !== 'KeyR' && e.code.startsWith('Key'))) {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'Space') this.jumpQueued = true;
    if (e.code === 'KeyE') this.vaultBuffer = 0.2;
    if (e.code === 'KeyR' && !e.ctrlKey) this.onRestartKey?.();
    if (e.code === 'KeyM') this.onMuteKey?.();
  }

  private onMouseMove(e: MouseEvent): void {
    if (!this.enabled || !this.locked) return;
    // Ignore the occasional huge spurious delta some browsers report after locking.
    if (Math.abs(e.movementX) > 600 || Math.abs(e.movementY) > 600) return;
    const s = 0.0022 * this.sensitivity;
    this.yaw -= e.movementX * s;
    this.pitch -= e.movementY * s;
    const lim = Math.PI / 2 - 0.02;
    if (this.pitch > lim) this.pitch = lim;
    if (this.pitch < -lim) this.pitch = -lim;
  }

  dispose(): void {
    for (const off of this.listeners) off();
  }
}
