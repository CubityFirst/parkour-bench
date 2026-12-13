/**
 * InputManager - keyboard and mouse.
 *
 * - Keys are read by `KeyboardEvent.code`, so the layout does not matter (WASD stays WASD on AZERTY etc.).
 * - Edge presses (jump / slide / vault) are latched until the simulation consumes them, so a key tapped
 *   between two fixed steps is never lost, and a frame with several steps only sees the edge once.
 * - Mouse look is accumulated in pixels and consumed once per rendered frame (no added latency).
 *   It works while the pointer is locked, or - when pointer lock is unavailable - while the left mouse
 *   button is held (`dragLook`).
 * - While `active`, the keys the game uses are `preventDefault`ed (Space scrolling, Ctrl+R reload,
 *   Ctrl+D bookmark ...). Escape is never prevented.
 */
import type { PlayerInput } from '../types';

const MOVE_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'Space', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyE', 'KeyR',
]);

/** A single mouse event bigger than this is a browser glitch (seen after pointer lock changes), not a flick. */
const MAX_MOUSE_STEP = 300;

export interface InputHandlers {
  /** R was pressed. */
  onRestart(): void;
  /** Escape reached the page (pointer lock normally swallows it). */
  onEscape(): void;
  /** The window lost focus or the tab was hidden. */
  onFocusLost(): void;
}

export class InputManager {
  /** True while the game is being played: game keys are captured. */
  active = false;
  /** Mouse look by dragging with the left button (pointer lock unavailable). */
  dragLook = false;

  private readonly down = new Set<string>();
  private jumpLatched = false;
  private slideLatched = false;
  private vaultLatched = false;
  private lookX = 0;
  private lookY = 0;
  private dragging = false;
  private readonly out: PlayerInput = {
    moveX: 0, moveY: 0, sprint: false, jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, vaultPressed: false,
  };

  constructor(
    private readonly canvas: HTMLElement,
    private readonly handlers: InputHandlers,
  ) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibility);
    document.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  get pointerLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  /** Forget held keys, latched presses and accumulated mouse movement (pause, focus loss, respawn). */
  clear(): void {
    this.down.clear();
    this.jumpLatched = this.slideLatched = this.vaultLatched = false;
    this.lookX = this.lookY = 0;
    this.dragging = false;
  }

  /** Drop latched presses and mouse movement but keep held keys (respawns). */
  clearEdges(): void {
    this.jumpLatched = this.slideLatched = this.vaultLatched = false;
    this.lookX = this.lookY = 0;
  }

  /** Mouse movement (pixels) since the last call. */
  takeLook(out: { x: number; y: number }): void {
    out.x = this.lookX;
    out.y = this.lookY;
    this.lookX = 0;
    this.lookY = 0;
  }

  /** Whether anything that should start the run clock is held or pressed. */
  hasMoveIntent(): boolean {
    const d = this.down;
    return (
      this.jumpLatched || this.slideLatched ||
      d.has('KeyW') || d.has('KeyA') || d.has('KeyS') || d.has('KeyD') ||
      d.has('ArrowUp') || d.has('ArrowDown') || d.has('ArrowLeft') || d.has('ArrowRight') ||
      d.has('Space')
    );
  }

  /** Build the input for the next simulation step. Edge flags are true once, then cleared. */
  sample(): PlayerInput {
    const d = this.down;
    const o = this.out;
    const right = (d.has('KeyD') || d.has('ArrowRight') ? 1 : 0) - (d.has('KeyA') || d.has('ArrowLeft') ? 1 : 0);
    const fwd = (d.has('KeyW') || d.has('ArrowUp') ? 1 : 0) - (d.has('KeyS') || d.has('ArrowDown') ? 1 : 0);
    o.moveX = right;
    o.moveY = fwd;
    o.sprint = d.has('ShiftLeft') || d.has('ShiftRight');
    o.jumpHeld = d.has('Space');
    o.jumpPressed = this.jumpLatched;
    o.slideHeld = d.has('ControlLeft') || d.has('ControlRight') || d.has('KeyC');
    o.slidePressed = this.slideLatched;
    o.vaultPressed = this.vaultLatched;
    this.jumpLatched = false;
    this.slideLatched = false;
    this.vaultLatched = false;
    return o;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibility);
    document.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
  }

  /* ----------------------------------------- DOM events ----------------------------------------- */

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      if (!e.repeat) this.handlers.onEscape();
      return;
    }
    const fresh = !e.repeat;
    // Held keys are tracked even in menus (so a key held while resuming still counts); edges only while playing.
    // Auto-repeat events count too: after a pause or a focus change `down` was cleared, and a key that is still
    // physically held announces itself again through its repeats.
    this.down.add(e.code);
    if (!this.active) return;
    if (MOVE_KEYS.has(e.code)) e.preventDefault();
    if (!fresh) return;
    switch (e.code) {
      case 'Space':
        this.jumpLatched = true;
        break;
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
        this.slideLatched = true;
        break;
      case 'KeyE':
        this.vaultLatched = true;
        break;
      case 'KeyR':
        this.handlers.onRestart();
        break;
      default:
        break;
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    if (this.active && MOVE_KEYS.has(e.code)) e.preventDefault();
    this.down.delete(e.code);
  };

  private readonly onBlur = (): void => {
    this.clear();
    this.handlers.onFocusLost();
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) {
      this.clear();
      this.handlers.onFocusLost();
    }
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.active) return;
    if (!this.pointerLocked && !(this.dragLook && this.dragging)) return;
    const dx = e.movementX;
    const dy = e.movementY;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    if (Math.abs(dx) > MAX_MOUSE_STEP || Math.abs(dy) > MAX_MOUSE_STEP) return;
    this.lookX += dx;
    this.lookY += dy;
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (e.button === 0 && this.dragLook) {
      this.dragging = true;
      e.preventDefault();
    }
  };

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.dragging = false;
  };

  private readonly onContextMenu = (e: Event): void => {
    if (this.active) e.preventDefault();
  };
}
