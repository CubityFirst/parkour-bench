/**
 * The game's phase machine and the run clock.
 *
 *   menu -> playing <-> paused
 *              |           |
 *              v           v
 *          finished      menu
 *              |
 *              +-> playing (restart) / menu
 *
 * The run clock counts FIXED SIMULATION STEPS, not wall-clock time: it is
 * exact, identical at every frame rate, and it stops by itself whenever the
 * simulation stops (pause, a hidden tab, a slow frame that drops steps).
 *
 * The clock of a run has three stages: `armed` (the run has started but the
 * runner has not moved yet - the display stays at 0:00.00), `running`, and
 * `stopped` (the finish line froze it).
 */
import { FIXED_DT } from '../core/constants';
import type { GamePhase } from '../core/types';
import { loadBestTime, saveBestTime } from './Settings';

export type ClockStage = 'armed' | 'running' | 'stopped';

/** What the finish screen shows about a completed run. */
export interface RunResult {
  timeMs: number;
  /** Best time before this run, or null when the level had never been finished. */
  previousBestMs: number | null;
  isNewBest: boolean;
}

const ALLOWED_TRANSITIONS: Readonly<Record<GamePhase, readonly GamePhase[]>> = {
  menu: ['playing'],
  playing: ['paused', 'finished', 'menu'],
  paused: ['playing', 'menu'],
  finished: ['playing', 'menu'],
};

export class GameState {
  private currentPhase: GamePhase = 'menu';
  private clockStage: ClockStage = 'armed';
  /** Fixed steps counted since the runner first moved. */
  private clockSteps = 0;
  /** Run time (ms) at which each checkpoint was reached, by checkpoint index. */
  private readonly splits = new Map<number, number>();
  private fallCount = 0;
  private result: RunResult | null = null;

  get phase(): GamePhase {
    return this.currentPhase;
  }

  /** Moves to another phase. Returns false (and changes nothing) when that transition does not exist. */
  setPhase(next: GamePhase): boolean {
    const previous = this.currentPhase;
    if (next === previous) return true;
    if (!ALLOWED_TRANSITIONS[previous].includes(next)) return false;
    this.currentPhase = next;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Run clock
  // ---------------------------------------------------------------------------

  get clock(): ClockStage {
    return this.clockStage;
  }

  /** Run time in milliseconds. Exact: a whole number of fixed steps. */
  get timeMs(): number {
    return this.clockSteps * FIXED_DT * 1000;
  }

  /** A run is "in progress" from the first movement until the finish line or the return to the menu. */
  get runInProgress(): boolean {
    return (this.currentPhase === 'playing' || this.currentPhase === 'paused') && this.clockStage === 'running';
  }

  /** Clears the clock, the splits and the result: a fresh run, waiting for the first movement. */
  resetRun(): void {
    this.clockStage = 'armed';
    this.clockSteps = 0;
    this.splits.clear();
    this.fallCount = 0;
    this.result = null;
  }

  /** The runner moved for the first time: the clock starts with this step. */
  startClock(): void {
    if (this.clockStage === 'armed') this.clockStage = 'running';
  }

  /** Call once per fixed simulation step. */
  tickStep(): void {
    if (this.clockStage === 'running') this.clockSteps++;
  }

  /** Remembers the split of a checkpoint and returns it (ms). */
  recordSplit(checkpointIndex: number): number {
    const time = this.timeMs;
    this.splits.set(checkpointIndex, time);
    return time;
  }

  getSplit(checkpointIndex: number): number | null {
    return this.splits.get(checkpointIndex) ?? null;
  }

  recordFall(): void {
    this.fallCount++;
  }

  /** Respawns of this run (falls and manual restarts from a checkpoint). */
  get falls(): number {
    return this.fallCount;
  }

  // ---------------------------------------------------------------------------
  // Finish and best time
  // ---------------------------------------------------------------------------

  /**
   * The finish line was crossed: freezes the clock, compares the time with the
   * stored best and saves it when it is faster. Safe to call once per run;
   * later calls return the same result.
   */
  completeRun(): RunResult {
    if (this.result !== null) return this.result;
    this.clockStage = 'stopped';
    // Stored as whole milliseconds, so compare what would actually be stored.
    const timeMs = Math.max(1, Math.round(this.timeMs));
    const previousBestMs = loadBestTime();
    const isNewBest = previousBestMs === null || timeMs < previousBestMs;
    if (isNewBest) saveBestTime(timeMs);
    this.result = { timeMs, previousBestMs, isNewBest };
    return this.result;
  }

  /** Result of the finished run, or null while it is still going. */
  get lastResult(): RunResult | null {
    return this.result;
  }
}
