export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

const BEST_KEY = 'rooftop-flow-best-time';

/** Run-level state: which screen we are on, the clock, the best time. */
export class GameState {
  phase: Phase = 'menu';
  /** Seconds on the run clock (simulation time, so it is frame-rate independent). */
  runTime = 0;
  /** The clock starts at the first movement input. */
  clockRunning = false;
  /** Index into the checkpoint list; -1 means the start line. */
  checkpoint = -1;
  best: number | null = null;
  /** Set when the last finished run beat the stored best. */
  newBest = false;

  constructor() {
    this.best = GameState.loadBest();
  }

  resetRun(): void {
    this.runTime = 0;
    this.clockRunning = false;
    this.checkpoint = -1;
    this.newBest = false;
  }

  /** Records a finished run; returns true if it is a new best. */
  finishRun(): boolean {
    this.clockRunning = false;
    this.newBest = this.best === null || this.runTime < this.best;
    if (this.newBest) {
      this.best = this.runTime;
      try {
        localStorage.setItem(BEST_KEY, String(this.runTime));
      } catch {
        /* ignore */
      }
    }
    return this.newBest;
  }

  private static loadBest(): number | null {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (raw === null) return null;
      const v = Number(raw);
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  }
}

export function formatTime(t: number): string {
  const total = Math.max(0, t);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const cs = Math.floor((total * 100) % 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
