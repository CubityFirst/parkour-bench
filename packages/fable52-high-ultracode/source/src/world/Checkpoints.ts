/**
 * Checkpoints, the finish trigger, the fall ("kill") height and the hint
 * zones: everything about WHERE the runner is on the route.
 *
 * Pure logic (no three.js, no DOM). The game calls `update` once per fixed
 * step with the player's collision box and reacts to what it reports:
 *   - `reached`  a new checkpoint (show the notification, play the sound),
 *   - `finished` the finish trigger was entered (stop the clock),
 *   - `fell`     the runner is below the kill height: respawn at `respawnPoint`,
 *   - `hint`     text of the hint zone the runner is standing in.
 */
import type { CheckpointDef, LevelLayout, SpawnPoint, TriggerBox, Vec3Like } from '../core/types';
import { TUNING } from '../player/Tuning';

export interface CheckpointUpdate {
  /** Set only on the step a NEW, later checkpoint is first entered. */
  reached: CheckpointDef | null;
  /** True only on the step the finish trigger is first entered. */
  finished: boolean;
  /** True while the feet are below the kill height of the active checkpoint. */
  fell: boolean;
  /** Text of the hint zone the player is in, or null. */
  hint: string | null;
}

/** Does the player's box (feet centre + height, square footprint) touch the trigger volume? */
function boxTouchesTrigger(feet: Vec3Like, height: number, halfWidth: number, trigger: TriggerBox): boolean {
  return (
    feet.x + halfWidth >= trigger.min[0] &&
    feet.x - halfWidth <= trigger.max[0] &&
    feet.y + height >= trigger.min[1] &&
    feet.y <= trigger.max[1] &&
    feet.z + halfWidth >= trigger.min[2] &&
    feet.z - halfWidth <= trigger.max[2]
  );
}

/**
 * Kill height per checkpoint. A layout may carry `sectionKillY` (see
 * RouteLevelLayout in LevelLayout.ts): a height a few metres under the lowest
 * roof of each section, so a missed jump respawns quickly. Without it, or
 * for entries that make no sense, the global `killY` is used.
 */
function resolveKillHeights(layout: LevelLayout): number[] {
  const perSection = (layout as { sectionKillY?: unknown }).sectionKillY;
  return layout.checkpoints.map((_, index) => {
    const value: unknown = Array.isArray(perSection) ? perSection[index] : undefined;
    if (typeof value === 'number' && Number.isFinite(value)) return Math.max(layout.killY, value);
    return layout.killY;
  });
}

export class CheckpointSystem {
  private readonly layout: LevelLayout;
  /** Checkpoints sorted by route order. */
  private readonly checkpoints: CheckpointDef[];
  private readonly killHeights: number[];
  private readonly halfWidth = TUNING.radius;
  /** Position in `checkpoints` of the latest checkpoint reached. */
  private active = 0;
  private finishReached = false;
  /** One result object reused every step (the game calls this 120 times a second). */
  private readonly result: CheckpointUpdate = { reached: null, finished: false, fell: false, hint: null };

  constructor(layout: LevelLayout) {
    if (layout.checkpoints.length === 0) throw new Error('A level needs at least one checkpoint (the start).');
    this.layout = layout;
    this.checkpoints = [...layout.checkpoints].sort((a, b) => a.index - b.index);
    const heights = resolveKillHeights(layout);
    // `heights` follows the order of layout.checkpoints; re-key it to the sorted order.
    this.killHeights = this.checkpoints.map((checkpoint) => heights[layout.checkpoints.indexOf(checkpoint)] ?? layout.killY);
  }

  /** Index (CheckpointDef.index) of the latest checkpoint reached; the start checkpoint at the beginning. */
  get activeIndex(): number {
    return this.checkpoints[this.active]!.index;
  }

  /** The latest checkpoint reached. */
  get activeCheckpoint(): CheckpointDef {
    return this.checkpoints[this.active]!;
  }

  /** Where to respawn: the spawn of the active checkpoint. */
  get respawnPoint(): SpawnPoint {
    return this.checkpoints[this.active]!.spawn;
  }

  /** Falling below this height (with the current checkpoint) counts as a fall. */
  get killHeight(): number {
    return this.killHeights[this.active]!;
  }

  /** True once the finish trigger has been entered (until `reset`). */
  get finished(): boolean {
    return this.finishReached;
  }

  /** Back to the start checkpoint, finish not reached. */
  reset(): void {
    this.active = 0;
    this.finishReached = false;
  }

  /**
   * Call once per fixed step with the player's feet position and current
   * collision height. The returned object is reused: read it before the next call.
   */
  update(feet: Vec3Like, height: number): CheckpointUpdate {
    const result = this.result;
    result.reached = null;
    result.finished = false;
    result.fell = feet.y < this.killHeights[this.active]!;
    result.hint = null;

    // A falling runner triggers nothing: they are about to be put back.
    if (result.fell) return result;

    // Checkpoints only ever move forward. When several later ones are touched
    // at once (overlapping triggers), the furthest along the route wins.
    for (let i = this.checkpoints.length - 1; i > this.active; i--) {
      const checkpoint = this.checkpoints[i]!;
      if (boxTouchesTrigger(feet, height, this.halfWidth, checkpoint.trigger)) {
        this.active = i;
        result.reached = checkpoint;
        break;
      }
    }

    if (!this.finishReached && boxTouchesTrigger(feet, height, this.halfWidth, this.layout.finish)) {
      this.finishReached = true;
      result.finished = true;
    }

    for (const hint of this.layout.hints) {
      if (boxTouchesTrigger(feet, height, this.halfWidth, hint.trigger)) {
        result.hint = hint.text;
        break;
      }
    }
    return result;
  }
}
