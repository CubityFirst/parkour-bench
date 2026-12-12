export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const BEST_KEY = 'rooftop-flow-best-ms';

/** Run-level state: phase, timer, checkpoint progress and the locally saved best time. */
export class GameState {
  phase: Phase = 'menu';
  /** Index of the latest checkpoint reached this run. */
  checkpoint = 0;
  /** Elapsed run time in ms (keeps running across checkpoint restarts). */
  runMs = 0;
  finalMs = 0;
  bestMs: number | null = loadBest();

  /** Starts a brand new run from the beginning. */
  newRun(): void {
    this.phase = 'playing';
    this.checkpoint = 0;
    this.runMs = 0;
    this.finalMs = 0;
  }

  /** Marks the run complete and records a new personal best if it is faster. */
  complete(): boolean {
    this.phase = 'finished';
    this.finalMs = this.runMs;
    if (this.bestMs === null || this.runMs < this.bestMs) {
      this.bestMs = this.runMs;
      localStorage.setItem(BEST_KEY, String(Math.round(this.runMs)));
      return true;
    }
    return false;
  }
}

function loadBest(): number | null {
  const raw = localStorage.getItem(BEST_KEY);
  const n = raw === null ? NaN : Number(raw);
  return isFinite(n) && n > 0 ? n : null;
}
