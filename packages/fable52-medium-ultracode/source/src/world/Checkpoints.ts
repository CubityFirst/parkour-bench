/**
 * Checkpoint / finish / hint-zone logic. Pure data in, pure data out - no Three.js.
 * (The gate and beacon visuals live in Level.ts.)
 */
import type { CheckpointDef, HintZone, LevelData, Vec3Tuple } from '../core/types';
import { pointInTrigger } from './LevelData';

export interface PointLike {
  x: number;
  y: number;
  z: number;
}

export interface RespawnPoint {
  position: Vec3Tuple;
  yaw: number;
}

/** Feet are sampled slightly above the surface so standing exactly on a trigger floor counts. */
const FEET_SAMPLE_OFFSET = 0.1;

export class Checkpoints {
  private readonly data: LevelData;
  private activeIndex = -1;

  constructor(data: LevelData) {
    this.data = data;
  }

  /** Total number of checkpoints (the spawn is not counted). */
  get count(): number {
    return this.data.checkpoints.length;
  }

  /** Index of the latest activated checkpoint, or -1 while still on the spawn. */
  get currentIndex(): number {
    return this.activeIndex;
  }

  /** The latest activated checkpoint, or null while still on the spawn. */
  get current(): CheckpointDef | null {
    return this.activeIndex >= 0 ? this.data.checkpoints[this.activeIndex] : null;
  }

  /** Where the player respawns: the latest checkpoint, or the spawn before the first activation. */
  get respawn(): RespawnPoint {
    const cp = this.current;
    const source = cp ?? this.data.spawn;
    return { position: [source.position[0], source.position[1], source.position[2]], yaw: source.yaw };
  }

  get killY(): number {
    return this.data.killY;
  }

  /**
   * Call every fixed step with the player's feet position.
   * Returns the checkpoint that was activated by this call, otherwise null.
   * Checkpoints only ever advance: re-entering an earlier one does nothing, and reaching a
   * later one activates it even if one in between was missed.
   */
  update(playerFeet: PointLike): CheckpointDef | null {
    const list = this.data.checkpoints;
    const y = playerFeet.y + FEET_SAMPLE_OFFSET;
    for (let i = list.length - 1; i > this.activeIndex; i--) {
      if (pointInTrigger(list[i].trigger, playerFeet.x, y, playerFeet.z)) {
        this.activeIndex = i;
        return list[i];
      }
    }
    return null;
  }

  /** Back to the spawn (full level restart). */
  reset(): void {
    this.activeIndex = -1;
  }

  isInFinish(playerFeet: PointLike): boolean {
    return pointInTrigger(
      this.data.finish,
      playerFeet.x,
      playerFeet.y + FEET_SAMPLE_OFFSET,
      playerFeet.z,
    );
  }

  /** True once the player has fallen below the level's kill plane. */
  isBelowKillPlane(playerFeet: PointLike): boolean {
    return playerFeet.y < this.data.killY;
  }

  /** The contextual hint to show at this position (first matching zone), or null. */
  activeHint(playerFeet: PointLike): HintZone | null {
    const y = playerFeet.y + FEET_SAMPLE_OFFSET;
    for (const hint of this.data.hints) {
      if (pointInTrigger(hint.trigger, playerFeet.x, y, playerFeet.z)) return hint;
    }
    return null;
  }
}
