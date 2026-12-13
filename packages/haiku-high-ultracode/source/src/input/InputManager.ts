import { type Command } from '../player/PlayerController';

const PREVENT_DEFAULT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * Keyboard and mouse state. Held keys are polled each frame. Presses (jump, vault, restart) are
 * latched until the simulation consumes them, so a tap is never lost between fixed steps.
 */
export class InputManager {
  private readonly keys = new Set<string>();
  private jumpLatch = false;
  private vaultLatch = false;
  private restartLatch = false;
  private mouseX = 0;
  private mouseY = 0;

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (PREVENT_DEFAULT.has(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') this.jumpLatch = true;
      if (e.code === 'KeyE') this.vaultLatch = true;
      if (e.code === 'KeyR') this.restartLatch = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement) {
        this.mouseX += e.movementX;
        this.mouseY += e.movementY;
      }
    });
  }

  snapshot(): Command {
    const k = this.keys;
    const forward = k.has('KeyW') || k.has('ArrowUp');
    const back = k.has('KeyS') || k.has('ArrowDown');
    const right = k.has('KeyD') || k.has('ArrowRight');
    const left = k.has('KeyA') || k.has('ArrowLeft');
    return {
      moveX: (right ? 1 : 0) - (left ? 1 : 0),
      moveZ: (forward ? 1 : 0) - (back ? 1 : 0),
      sprint: k.has('ShiftLeft') || k.has('ShiftRight'),
      slideHeld: k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC'),
      jumpHeld: k.has('Space'),
      jumpPressed: this.jumpLatch,
      vaultPressed: this.vaultLatch,
    };
  }

  /** Clears the jump and vault latches once a simulation step has used them. */
  consumeEdges(): void {
    this.jumpLatch = false;
    this.vaultLatch = false;
  }

  consumeRestart(): boolean {
    const was = this.restartLatch;
    this.restartLatch = false;
    return was;
  }

  consumeMouse(): { x: number; y: number } {
    const out = { x: this.mouseX, y: this.mouseY };
    this.mouseX = 0;
    this.mouseY = 0;
    return out;
  }
}
