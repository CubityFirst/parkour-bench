/* ============================================================================
   Input — keyboard state for movement, plus one-shot press flags for jump,
   slide and vault that are consumed once per fixed physics step so they buffer
   correctly regardless of frame rate. Mouse look is routed to the camera.
   ========================================================================== */

import type { InputFrame } from './PlayerState';

export class Input {
  private held = new Set<string>();
  private jumpPress = false;
  private slidePress = false;
  private vaultPress = false;
  private enabled = false;

  /** Fired on R and Escape (handled at the game level). */
  onRestart: (() => void) | null = null;
  onPause: (() => void) | null = null;

  attach(target: Window): void {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  detach(target: Window): void {
    target.removeEventListener('keydown', this.onKeyDown);
    target.removeEventListener('keyup', this.onKeyUp);
    target.removeEventListener('blur', this.onBlur);
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) { this.held.clear(); this.jumpPress = this.slidePress = this.vaultPress = false; }
  }

  private onBlur = (): void => { this.held.clear(); };

  private onKeyDown = (e: KeyboardEvent): void => {
    // R and Esc always work (so a paused game can restart / the game can pause)
    if (e.code === 'KeyR') this.onRestart?.();
    if (e.code === 'Escape') this.onPause?.();
    if (!this.enabled) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.held.add(e.code);
    if (e.code === 'Space') this.jumpPress = true;
    if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') this.slidePress = true;
    if (e.code === 'KeyE') this.vaultPress = true;
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private any(...codes: string[]): boolean {
    for (const c of codes) if (this.held.has(c)) return true;
    return false;
  }

  frame(yaw: number): InputFrame {
    return {
      forward: this.any('KeyW', 'ArrowUp'),
      back: this.any('KeyS', 'ArrowDown'),
      left: this.any('KeyA', 'ArrowLeft'),
      right: this.any('KeyD', 'ArrowRight'),
      sprint: this.any('ShiftLeft', 'ShiftRight'),
      jumpHeld: this.held.has('Space'),
      jumpPressed: this.jumpPress,
      slideHeld: this.any('ControlLeft', 'ControlRight', 'KeyC'),
      slidePressed: this.slidePress,
      vaultPressed: this.vaultPress,
      yaw,
    };
  }

  /** Clear one-shot presses after a fixed step has consumed them. */
  endStep(): void {
    this.jumpPress = false;
    this.slidePress = false;
    this.vaultPress = false;
  }
}
