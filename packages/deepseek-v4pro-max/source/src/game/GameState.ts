/**
 * High-level game state machine: phases, run timer and best-time storage.
 */

export type Phase = "boot" | "menu" | "playing" | "paused" | "finished";

const BEST_KEY = "rooftop-flow-best";

export class GameState {
  phase: Phase = "boot";
  runTime = 0;
  bestTime: number | null = null;
  /** -1 = at the spawn point; otherwise index into level.checkpoints. */
  checkpointIndex = -1;
  checkpointCount = 0;

  constructor() {
    this.bestTime = this.loadBest();
  }

  private loadBest(): number | null {
    try {
      const raw = window.localStorage.getItem(BEST_KEY);
      if (!raw) return null;
      const v = Number(raw);
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  }

  /** Saves a completed run; returns true when it is a new personal best. */
  saveRun(time: number): boolean {
    const isNewBest = this.bestTime === null || time < this.bestTime;
    if (isNewBest) {
      this.bestTime = time;
      try {
        window.localStorage.setItem(BEST_KEY, String(time));
      } catch {
        /* storage unavailable — best time is session-only */
      }
    }
    return isNewBest;
  }

  resetRun(): void {
    this.runTime = 0;
    this.checkpointIndex = -1;
  }

  start(): void {
    this.phase = "playing";
  }
}
