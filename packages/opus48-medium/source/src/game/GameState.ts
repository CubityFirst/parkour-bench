export enum State {
  Loading = "loading",
  Menu = "menu",
  Playing = "playing",
  Paused = "paused",
  Finished = "finished",
}

const BEST_KEY = "rooftopflow.bestTime";

/** Owns the high-level game flow, the run timer and the locally-saved best time. */
export class GameState {
  state = State.Loading;
  runTime = 0; // seconds
  bestTime: number | null = null;

  constructor() {
    const stored = localStorage.getItem(BEST_KEY);
    this.bestTime = stored ? parseFloat(stored) : null;
  }

  startRun() {
    this.runTime = 0;
    this.state = State.Playing;
  }

  tick(dt: number) {
    if (this.state === State.Playing) this.runTime += dt;
  }

  /** Returns true if this run set a new best. */
  finish(): boolean {
    this.state = State.Finished;
    let isBest = false;
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime;
      isBest = true;
      localStorage.setItem(BEST_KEY, String(this.runTime));
    }
    return isBest;
  }

  static format(seconds: number | null): string {
    if (seconds === null) return "--:--.--";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const cs = Math.floor((seconds * 100) % 100);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(
      cs
    ).padStart(2, "0")}`;
  }
}
