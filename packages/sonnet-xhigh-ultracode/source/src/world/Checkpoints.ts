/**
 * Checkpoints - tracks which checkpoint the player has reached, where they respawn, and
 * which contextual hint zone (if any) they are standing in.
 *
 * Triggers are plain AABBs tested against the player's feet position, once per fixed step.
 * Checkpoints only ever advance (touching an older one again does nothing), so retreating
 * across a trigger can never move the respawn point backwards.
 */
import type { AABB, CheckpointSpec, HintSpec, SpawnPoint } from '../types';

function contains(box: AABB, x: number, y: number, z: number): boolean {
  return x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY && z >= box.minZ && z <= box.maxZ;
}

export class Checkpoints {
  private reachedCount = 0;

  constructor(
    private readonly start: SpawnPoint,
    private readonly specs: readonly CheckpointSpec[],
    private readonly hints: readonly HintSpec[],
  ) {}

  get total(): number {
    return this.specs.length;
  }

  /** 0 = nothing reached yet (respawn at the start), otherwise the 1-based id of the last checkpoint. */
  get reached(): number {
    return this.reachedCount;
  }

  /** Where the player respawns right now. */
  get spawn(): SpawnPoint {
    return this.reachedCount === 0 ? this.start : this.specs[this.reachedCount - 1].spawn;
  }

  reset(): void {
    this.reachedCount = 0;
  }

  /**
   * Tests the feet position against the next checkpoint trigger(s). Returns the checkpoint that
   * was newly activated, or null. (If several triggers are crossed in one step the latest wins.)
   */
  update(x: number, y: number, z: number): CheckpointSpec | null {
    let hit: CheckpointSpec | null = null;
    for (let i = this.reachedCount; i < this.specs.length; i++) {
      if (contains(this.specs[i].trigger, x, y, z)) {
        this.reachedCount = i + 1;
        hit = this.specs[i];
      }
    }
    return hit;
  }

  /** Text of the hint zone containing the point, or null. The first matching zone wins. */
  hintAt(x: number, y: number, z: number): string | null {
    for (const h of this.hints) {
      if (contains(h.trigger, x, y, z)) return h.text;
    }
    return null;
  }
}
