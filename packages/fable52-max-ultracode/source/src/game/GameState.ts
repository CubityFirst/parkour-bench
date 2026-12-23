/**
 * Game phase, the state of the current run (timer, checkpoint progress, splits) and the locally
 * saved best time. Plain data and small helpers: no rendering, no input.
 */

/**
 * menu     - main menu over an idle view of the course
 * playing  - the run is live and the mouse is captured
 * paused   - pause menu; the simulation is frozen
 * finished - finish screen
 */
export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

/** Progress of one attempt at the course. */
export class RunState {
  /** Seconds on the clock. Advances only in fixed ticks while the run is live. */
  elapsed = 0;
  /** The clock starts on the player's first move, not when the menu closes. */
  started = false;
  finished = false;
  /** Index of the active checkpoint (0 = start). */
  checkpointIndex = 0;
  /** Clock time at which each checkpoint was first reached; index 0 is always 0. */
  splits: number[] = [0];
  /** Times the player was put back at a checkpoint, by falling or by pressing R. */
  respawns = 0;

  reset(): void {
    this.elapsed = 0;
    this.started = false;
    this.finished = false;
    this.checkpointIndex = 0;
    this.splits = [0];
    this.respawns = 0;
  }

  /** Advance the clock by one fixed tick. */
  tick(dt: number): void {
    if (this.started && !this.finished) this.elapsed += dt;
  }

  /** Record that checkpoint `index` was reached. Returns false if it was already passed. */
  reachCheckpoint(index: number): boolean {
    if (index <= this.checkpointIndex) return false;
    this.checkpointIndex = index;
    this.splits[index] = this.elapsed;
    return true;
  }
}

export interface BestRecord {
  /** Best finish time in seconds. */
  time: number;
  /** Checkpoint splits of that run (index = checkpoint id). */
  splits: number[];
}

export interface FinishResult {
  time: number;
  isNewBest: boolean;
  /** Best time before this run, or null if this was the first finish. */
  previousBest: number | null;
  /** Best time after this run. */
  best: number;
  respawns: number;
}

/** A stored best time outside this range was not set by a run: the course cannot be covered in ten seconds. */
const MIN_PLAUSIBLE_TIME = 10;
const MAX_PLAUSIBLE_TIME = 24 * 3600;
/** More splits than any course has stops are not read back. */
const MAX_STORED_SPLITS = 64;
/** The longest time the clock can show (99 hours); anything longer is shown as this. */
const MAX_CLOCK_SECONDS = 99 * 3600 + 59 * 60 + 59.99;

/** Best time for the course, kept in localStorage. Works (for the session) when storage is blocked. */
export class BestTimes {
  private record: BestRecord | null;

  constructor(private readonly storageKey: string) {
    this.record = this.read();
  }

  get best(): BestRecord | null {
    return this.record;
  }

  /** Submit a finished run. Saves it if it beats the stored best. */
  submit(time: number, splits: readonly number[], respawns: number): FinishResult {
    const previousBest = this.record ? this.record.time : null;
    const isNewBest = previousBest === null || time < previousBest;
    if (isNewBest) {
      this.record = { time, splits: [...splits] };
      this.write();
    }
    return { time, isNewBest, previousBest, best: this.record ? this.record.time : time, respawns };
  }

  clear(): void {
    this.record = null;
    try {
      globalThis.localStorage?.removeItem(this.storageKey);
    } catch {
      // storage unavailable: nothing to clear
    }
  }

  private read(): BestRecord | null {
    try {
      const text = globalThis.localStorage?.getItem(this.storageKey);
      if (!text) return null;
      const parsed = JSON.parse(text) as { time?: unknown; splits?: unknown } | null;
      if (!parsed || typeof parsed.time !== 'number') return null;
      // A time no run can have (edited or foreign data) is no record: it would never be beaten, or not fit the clock.
      if (!(parsed.time >= MIN_PLAUSIBLE_TIME && parsed.time <= MAX_PLAUSIBLE_TIME)) return null;
      // Every split stays at the index of its stop. A stop the run missed is a hole here (null in storage) and
      // must stay one, or every later stop would be compared with the time of the stop after it.
      const splits: number[] = [];
      if (Array.isArray(parsed.splits)) {
        parsed.splits.slice(0, MAX_STORED_SPLITS).forEach((split: unknown, index: number) => {
          if (typeof split === 'number' && Number.isFinite(split) && split >= 0) splits[index] = split;
        });
      }
      return { time: parsed.time, splits };
    } catch {
      return null; // blocked or corrupted storage: behave as if there is no record yet
    }
  }

  private write(): void {
    try {
      globalThis.localStorage?.setItem(this.storageKey, JSON.stringify(this.record));
    } catch {
      // storage unavailable (private mode, sandboxed frame): the record lasts for this session only
    }
  }
}

/** Format seconds as m:ss.cc (for example 1:07.42). */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  if (seconds > MAX_CLOCK_SECONDS) seconds = MAX_CLOCK_SECONDS;
  const totalCentis = Math.floor(seconds * 100 + 1e-6);
  const centis = totalCentis % 100;
  const totalSeconds = Math.floor(totalCentis / 100);
  const secs = totalSeconds % 60;
  const mins = Math.floor(totalSeconds / 60);
  return `${mins}:${secs.toString().padStart(2, '0')}.${centis.toString().padStart(2, '0')}`;
}

/** Format a time difference with an explicit sign, for example -0.84 or +2.10. */
export function formatDelta(seconds: number): string {
  const sign = seconds < 0 ? '-' : '+';
  const abs = Math.abs(seconds);
  return abs >= 60 ? `${sign}${formatTime(abs)}` : `${sign}${abs.toFixed(2)}`;
}
