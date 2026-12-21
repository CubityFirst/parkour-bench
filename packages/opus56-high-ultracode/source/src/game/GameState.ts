/** Where the game is in its overall flow. */
export type Phase = 'menu' | 'playing' | 'paused' | 'finished';

export interface Split {
  name: string;
  time: number;
  /** Seconds compared with the best run, or null when there is none. */
  delta: number | null;
}

export interface RunSummary {
  time: number;
  best: number | null;
  isNewBest: boolean;
  falls: number;
  topSpeed: number;
  splits: Split[];
}

interface Record {
  time: number;
  /** Time at each checkpoint by index, the finish last; null where one was skipped. */
  splits: (number | null)[];
}

const STORAGE_KEY = 'parapet.best.v1';

/** Timer, checkpoint progress and the saved best time for one attempt at the course. */
export class RunState {
  time = 0;
  /** The clock waits for the player's first move. */
  started = false;
  checkpoint = 0;
  falls = 0;
  topSpeed = 0;
  splits: Split[] = [];
  private times: (number | null)[] = [];
  private record: Record | null = loadRecord();

  get best(): number | null {
    return this.record?.time ?? null;
  }

  reset(): void {
    this.time = 0;
    this.started = false;
    this.checkpoint = 0;
    this.falls = 0;
    this.topSpeed = 0;
    this.splits = [];
    this.times = [];
  }

  tick(dt: number, speed: number): void {
    if (!this.started) return;
    this.time += dt;
    this.topSpeed = Math.max(this.topSpeed, speed);
  }

  reachCheckpoint(index: number, name: string): Split {
    this.checkpoint = index;
    return this.addSplit(index - 1, name);
  }

  finish(checkpointCount: number): RunSummary {
    this.addSplit(checkpointCount - 1, 'Finish');
    const previousBest = this.best;
    const isNewBest = previousBest === null || this.time < previousBest;
    if (isNewBest) {
      this.record = { time: this.time, splits: this.times };
      saveRecord(this.record);
    }
    return {
      time: this.time,
      best: this.best,
      isNewBest,
      falls: this.falls,
      topSpeed: this.topSpeed,
      splits: this.splits,
    };
  }

  private addSplit(slot: number, name: string): Split {
    while (this.times.length < slot) this.times.push(null);
    this.times[slot] = this.time;
    const reference = this.record?.splits[slot] ?? null;
    const split = { name, time: this.time, delta: reference === null ? null : this.time - reference };
    this.splits.push(split);
    return split;
  }
}

function loadRecord(): Record | null {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Record> | null;
    if (!data || typeof data.time !== 'number' || !(data.time > 0) || !Array.isArray(data.splits)) return null;
    return { time: data.time, splits: data.splits.map((split) => (typeof split === 'number' ? split : null)) };
  } catch {
    return null;
  }
}

function saveRecord(record: Record): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage is blocked: the best time lasts until the page closes.
  }
}
