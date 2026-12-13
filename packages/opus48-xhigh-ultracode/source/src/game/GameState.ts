/* ============================================================================
   GameState — tiny state machine: menu / playing / paused / finished, plus the
   run timer that only advances while playing.
   ========================================================================== */

export type Mode = 'menu' | 'playing' | 'paused' | 'finished';

export class GameState {
  mode: Mode = 'menu';
  runTime = 0;

  startRun(): void {
    this.mode = 'playing';
    this.runTime = 0;
  }

  resume(): void {
    if (this.mode === 'paused') this.mode = 'playing';
  }

  pause(): void {
    if (this.mode === 'playing') this.mode = 'paused';
  }

  finish(): void {
    this.mode = 'finished';
  }

  toMenu(): void {
    this.mode = 'menu';
    this.runTime = 0;
  }

  tick(dt: number): void {
    if (this.mode === 'playing') this.runTime += dt;
  }

  get isPlaying(): boolean { return this.mode === 'playing'; }
}
