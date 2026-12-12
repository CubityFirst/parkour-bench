/**
 * GameState - the high-level game state machine plus run timer / best-time
 * persistence. Kept intentionally small: the Game object owns the transitions,
 * this just stores the state and the stopwatch.
 */

export enum State {
  Menu = 'menu',
  Playing = 'playing',
  Paused = 'paused',
  Finished = 'finished',
}

const BEST_TIME_KEY = 'rooftop-flow.best-time';

export class GameState {
  state: State = State.Menu;

  /** Elapsed run time in seconds (only advances while Playing). */
  runTime = 0;
  private running = false;

  constructor() {}

  get bestTime(): number | null {
    const raw = localStorage.getItem(BEST_TIME_KEY);
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  /** Save a new best time if it beats the stored one. Returns true if it's a new record. */
  trySaveBest(time: number): boolean {
    const best = this.bestTime;
    if (best === null || time < best) {
      try {
        localStorage.setItem(BEST_TIME_KEY, String(time));
      } catch {
        /* ignore storage failures (private mode etc.) */
      }
      return true;
    }
    return false;
  }

  startRun() {
    this.runTime = 0;
    this.running = true;
  }

  pauseTimer() {
    this.running = false;
  }

  resumeTimer() {
    this.running = true;
  }

  stopTimer() {
    this.running = false;
  }

  /** Advance the stopwatch; call once per rendered frame with real delta seconds. */
  tick(dt: number) {
    if (this.running) this.runTime += dt;
  }

  is(s: State) {
    return this.state === s;
  }
}

/** Format seconds as M:SS.mmm for the timer / finish screen. */
export function formatTime(seconds: number): { main: string; ms: string } {
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total * 1000) % 1000);
  const main = `${m}:${s.toString().padStart(2, '0')}`;
  return { main, ms: ms.toString().padStart(3, '0') };
}
