/**
 * GameState - pure (render independent) run bookkeeping.
 *
 * `RunTracker` owns the clock, the checkpoint progress and the finish detection. It has no
 * dependency on Three.js or the DOM so the exact same code runs in the browser game and in the
 * headless route simulation used to prove that the level can be completed.
 */
import type { AABB, CheckpointDef, LevelData, SpawnPoint } from '../types';

/** High level application phase. */
export type GamePhase = 'boot' | 'menu' | 'playing' | 'paused' | 'finished';

export interface RunUpdateResult {
  /** Checkpoint reached during this update (index into level.checkpoints), or -1. */
  checkpointReached: number;
  /** True during the update in which the finish line was crossed. */
  finished: boolean;
}

const NONE: RunUpdateResult = { checkpointReached: -1, finished: false };

function overlaps(a: AABB, b: AABB): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

export class RunTracker {
  /** Seconds on the clock (only advances after `start()` and before the finish). */
  time = 0;
  /** True once the first input started the clock. */
  started = false;
  finished = false;
  /** Number of checkpoints reached so far (0 = none, the start spawn is used). */
  reached = 0;
  /** Times the player was put back on a checkpoint (fall or manual restart). */
  respawns = 0;

  private readonly result: RunUpdateResult = { checkpointReached: -1, finished: false };

  constructor(readonly level: LevelData) {}

  /** Start a fresh run (clock stopped until `start()`). */
  reset(): void {
    this.time = 0;
    this.started = false;
    this.finished = false;
    this.reached = 0;
    this.respawns = 0;
  }

  /** Starts the clock (idempotent). */
  start(): void {
    if (!this.finished) this.started = true;
  }

  /** Spawn point of the latest checkpoint (or the level start). */
  get spawn(): SpawnPoint {
    return this.reached > 0 ? this.level.checkpoints[this.reached - 1].spawn : this.level.start;
  }

  get checkpoint(): CheckpointDef | null {
    return this.reached > 0 ? this.level.checkpoints[this.reached - 1] : null;
  }

  get label(): string {
    return this.checkpoint ? this.checkpoint.label : 'START';
  }

  noteRespawn(): void {
    this.respawns++;
  }

  /**
   * Advance the clock and test the trigger volumes against the player's AABB.
   * Checkpoints must be reached in order (a later one also counts earlier ones as done);
   * the finish only counts once every checkpoint has been reached.
   */
  update(dt: number, playerBounds: AABB): RunUpdateResult {
    if (this.finished) return NONE;
    if (this.started) this.time += dt;

    const cps = this.level.checkpoints;
    const out = this.result;
    out.checkpointReached = -1;
    out.finished = false;

    for (let i = cps.length - 1; i >= this.reached; i--) {
      if (overlaps(playerBounds, cps[i].trigger)) {
        this.reached = i + 1;
        out.checkpointReached = i;
        break;
      }
    }
    if (this.reached >= cps.length && overlaps(playerBounds, this.level.finish.trigger)) {
      this.finished = true;
      out.finished = true;
    }
    return out;
  }
}
