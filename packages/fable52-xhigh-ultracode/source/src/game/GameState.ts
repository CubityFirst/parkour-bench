/**
 * Game flow and run bookkeeping: the explicit state machine behind the menus, the
 * statistics of the run in progress and the locally saved splits of the best run.
 * No rendering and no DOM beyond a guarded localStorage access, so it runs in Node.
 */

export type GameStateName = 'menu' | 'playing' | 'paused' | 'finished';

/**
 * Every legal transition; anything else is refused.
 * 'finished' -> 'paused' exists for a restart from the finish screen that could not
 * capture the mouse: the fresh run then waits behind the pause menu.
 */
const TRANSITIONS: Readonly<Record<GameStateName, readonly GameStateName[]>> = {
  menu: ['playing'],
  playing: ['paused', 'finished'],
  paused: ['playing', 'menu'],
  finished: ['playing', 'paused', 'menu'],
};

export type GameStateListener = (next: GameStateName, previous: GameStateName) => void;

export class GameStateMachine {
  private state: GameStateName = 'menu';
  private readonly listeners = new Set<GameStateListener>();

  get current(): GameStateName {
    return this.state;
  }

  is(name: GameStateName): boolean {
    return this.state === name;
  }

  canTransition(next: GameStateName): boolean {
    return TRANSITIONS[this.state].includes(next);
  }

  /**
   * Moves to `next` and notifies the listeners. An illegal transition (including one to
   * the current state) changes nothing and returns false.
   */
  transition(next: GameStateName): boolean {
    if (!this.canTransition(next)) return false;
    const previous = this.state;
    this.state = next;
    for (const listener of this.listeners) listener(next, previous);
    return true;
  }

  /** Subscribes to state changes. Returns an unsubscribe function. */
  onChange(listener: GameStateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

/** The moment a checkpoint was reached during a run. */
export interface Split {
  checkpointId: string;
  label: string;
  /** Run time in seconds. */
  time: number;
}

/**
 * Statistics of the current run. The timer counts fixed simulation ticks instead of
 * adding up frame times, so a run time is exact and independent of the frame rate.
 */
export class RunStats {
  private ticks = 0;
  /** The run has begun but the clock is still waiting for the player's first input. */
  private armed = false;
  private running = false;
  private respawnCount = 0;
  private readonly reached: Split[] = [];

  /** @param tickSeconds duration of one fixed simulation tick */
  constructor(private readonly tickSeconds: number) {}

  /** Run time in seconds. */
  get time(): number {
    return this.ticks * this.tickSeconds;
  }

  get timerRunning(): boolean {
    return this.running;
  }

  get respawns(): number {
    return this.respawnCount;
  }

  /** Checkpoints reached so far, in route order. */
  get splits(): readonly Split[] {
    return this.reached;
  }

  /** Clears everything and arms the timer for a new run. */
  reset(): void {
    this.ticks = 0;
    this.armed = true;
    this.running = false;
    this.respawnCount = 0;
    this.reached.length = 0;
  }

  /**
   * Call once per fixed tick. The clock starts on the first tick that carries player
   * input (that tick already counts), so standing at the start costs nothing.
   */
  tick(hasPlayerInput: boolean): void {
    if (this.armed && hasPlayerInput) {
      this.armed = false;
      this.running = true;
    }
    if (this.running) this.ticks++;
  }

  /** Freezes the clock at the finish. */
  stop(): void {
    this.armed = false;
    this.running = false;
  }

  addRespawn(): void {
    this.respawnCount++;
  }

  addSplit(checkpointId: string, label: string): Split {
    const split: Split = { checkpointId, label, time: this.time };
    this.reached.push(split);
    return split;
  }
}

const BEST_SPLITS_KEY = 'updraft.bestSplits.v1';

/**
 * Split times of the best run, keyed by checkpoint id. Returns an empty map when nothing
 * usable is stored or storage is unavailable (private windows, file:// pages, tests).
 */
export function loadBestSplits(): Map<string, number> {
  const splits = new Map<string, number>();
  try {
    const raw = globalThis.localStorage?.getItem(BEST_SPLITS_KEY);
    if (!raw) return splits;
    const stored: unknown = JSON.parse(raw);
    if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return splits;
    for (const [checkpointId, time] of Object.entries(stored)) {
      if (typeof time === 'number' && Number.isFinite(time) && time >= 0) splits.set(checkpointId, time);
    }
  } catch {
    splits.clear();
  }
  return splits;
}

export function saveBestSplits(splits: ReadonlyMap<string, number>): void {
  try {
    globalThis.localStorage?.setItem(BEST_SPLITS_KEY, JSON.stringify(Object.fromEntries(splits)));
  } catch {
    /* storage unavailable: the split comparison simply does not persist */
  }
}

/** A time in whole hundredths of a second, cut off exactly the way `formatTime` prints it. */
function shownHundredths(seconds: number): number {
  return Math.floor(Math.max(0, seconds) * 100 + 1e-6);
}

/**
 * How a split compares with the same split of the best run, with an explicit sign:
 * "-0.82" when ahead, "+1.37" when behind. The difference is taken between the two times
 * as they are displayed, so it always agrees with the figures the player can see.
 */
export function formatSplitDelta(time: number, bestTime: number): string {
  const hundredths = shownHundredths(time) - shownHundredths(bestTime);
  return `${hundredths < 0 ? '-' : '+'}${(Math.abs(hundredths) / 100).toFixed(2)}`;
}
