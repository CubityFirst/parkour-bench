/** Run state: phase machine, timer and per-run statistics. */

export type Phase = 'loading' | 'menu' | 'playing' | 'paused' | 'finished';

export class GameState {
  phase: Phase = 'loading';
  time = 0;
  falls = 0;
  started = false;

  reset(): void {
    this.time = 0;
    this.falls = 0;
    this.started = false;
  }

  tick(dt: number): void {
    if (this.phase === 'playing' && this.started) this.time += dt;
  }

  get isPlaying(): boolean {
    return this.phase === 'playing';
  }
}
