/**
 * ROOFTOP FLOW - run phase, run timer and the persisted best time.
 *
 * The clock is the only thing in the game that must never drift: `tick()` is fed
 * the same fixed delta the simulation uses and only advances during the
 * `playing` phase, so time spent in the menu, paused, or after the finish gate
 * never counts. `finish()` is idempotent - the integrator may call it from both
 * the trigger check and the finish screen, and the second call must return the
 * identical result without re-writing the record.
 */

import { STORAGE_BEST_TIME } from '../core/Constants.ts';
import type { GamePhase } from '../core/Types.ts';

interface RunResult {
  time: number;
  best: number;
  isNewBest: boolean;
}

/** localStorage access throws outright in some privacy modes. */
function getStore(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function readStored(key: string): string | null {
  const store = getStore();
  if (store === null) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string): void {
  const store = getStore();
  if (store === null) return;
  try {
    store.setItem(key, value);
  } catch {
    /* Quota exceeded or storage blocked: the run still counts, it just is not saved. */
  }
}

export class GameState {
  phase: GamePhase = 'menu';
  /** Elapsed run time in seconds; only advances while playing. */
  time: number = 0;
  checkpoint: number = 0;
  finished: boolean = false;
  bestTime: number | null = null;

  /** Cached so finish() is idempotent. */
  private result: RunResult | null = null;

  constructor() {
    this.loadBest();
  }

  /** Back to a fresh pre-run state on the menu. Keeps the loaded best time. */
  reset(): void {
    this.phase = 'menu';
    this.time = 0;
    this.checkpoint = 0;
    this.finished = false;
    this.result = null;
  }

  startRun(): void {
    this.time = 0;
    this.checkpoint = 0;
    this.finished = false;
    this.result = null;
    this.phase = 'playing';
  }

  tick(dt: number): void {
    if (this.phase !== 'playing' || this.finished) return;
    if (!Number.isFinite(dt) || dt <= 0) return;
    this.time += dt;
  }

  finish(): { time: number; best: number; isNewBest: boolean } {
    const cached = this.result;
    if (this.finished && cached !== null) {
      // Hand out a copy so a caller cannot mutate the cached result.
      return { time: cached.time, best: cached.best, isNewBest: cached.isNewBest };
    }

    const time = Number.isFinite(this.time) ? this.time : 0;
    const previous = this.bestTime;
    const isNewBest = previous === null || !Number.isFinite(previous) || time < previous;

    if (isNewBest) {
      this.bestTime = time;
      writeStored(STORAGE_BEST_TIME, String(time));
    }

    const best = this.bestTime === null ? time : this.bestTime;
    this.finished = true;
    this.phase = 'finished';
    this.result = { time, best, isNewBest };
    return { time, best, isNewBest };
  }

  loadBest(): void {
    const raw = readStored(STORAGE_BEST_TIME);
    if (raw === null || raw.trim() === '') {
      this.bestTime = null;
      return;
    }
    const value = Number(raw);
    this.bestTime = Number.isFinite(value) && value >= 0 ? value : null;
  }
}
