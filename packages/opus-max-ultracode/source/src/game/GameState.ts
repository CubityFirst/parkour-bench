/**
 * Run state: game phase, run timer, checkpoint splits, respawn count and the best
 * run persisted in localStorage.
 */

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface BestRecord {
  time: number;
  splits: number[];
}

/**
 * Storage key of the best run. Bump the version whenever the checkpoints change, so a stored
 * best is never compared split by split with a different checkpoint layout (v2: six checkpoints).
 */
const BEST_KEY = 'rooftop-flow.best.v2';

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadBest(): BestRecord | null {
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(BEST_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<BestRecord>;
    if (typeof v.time !== 'number' || !Number.isFinite(v.time) || v.time <= 0) return null;
    const splits = Array.isArray(v.splits) ? v.splits.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)) : [];
    return { time: v.time, splits };
  } catch {
    return null;
  }
}

export function saveBest(record: BestRecord): void {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(BEST_KEY, JSON.stringify(record));
  } catch {
    /* storage unavailable: the best time just won't persist */
  }
}

export class RunState {
  phase: GamePhase = 'menu';
  /** Run time in seconds, advanced by fixed physics steps (frame-rate independent). */
  time = 0;
  /** The timer starts on the player's first input, not when the menu closes. */
  timerStarted = false;
  /** Run time at each checkpoint, indexed by checkpoint number - 1. */
  splits: number[] = [];
  respawns = 0;
  /** True between starting a run and finishing / quitting it. */
  active = false;

  reset(): void {
    this.time = 0;
    this.timerStarted = false;
    this.splits = [];
    this.respawns = 0;
    this.active = true;
  }
}
