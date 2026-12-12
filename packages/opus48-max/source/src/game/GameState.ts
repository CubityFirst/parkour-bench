export enum State {
  Menu = 'menu',
  Playing = 'playing',
  Paused = 'paused',
  Finished = 'finished',
}

const BEST_KEY = 'rooftop-flow-best';

/** High-level game state and run-timer bookkeeping, including the locally
 *  persisted best time. */
export class GameState {
  state: State = State.Menu;
  runTime = 0;
  bestTime: number | null = null;

  constructor() {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (raw) this.bestTime = parseFloat(raw);
    } catch {
      /* ignore */
    }
  }

  startRun(): void {
    this.state = State.Playing;
    this.runTime = 0;
  }

  tick(dt: number): void {
    if (this.state === State.Playing) this.runTime += dt;
  }

  /** Finish the run; returns whether it set a new best. */
  finishRun(): boolean {
    this.state = State.Finished;
    const isNew = this.bestTime === null || this.runTime < this.bestTime;
    if (isNew) {
      this.bestTime = this.runTime;
      try {
        localStorage.setItem(BEST_KEY, String(this.runTime));
      } catch {
        /* ignore */
      }
    }
    return isNew;
  }
}
