/**
 * Checkpoint progression. Pure logic (no rendering): tracks which checkpoint the player
 * reached last and where a respawn should put them.
 */
import type { AABB, CheckpointSpec, SpawnPoint } from './types';

export function pointInBox(x: number, y: number, z: number, box: AABB): boolean {
  return (
    x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY && z >= box.minZ && z <= box.maxZ
  );
}

export class CheckpointTracker {
  private reached = -1;

  constructor(
    private readonly checkpoints: readonly CheckpointSpec[],
    private readonly spawn: SpawnPoint,
  ) {}

  /** Index of the latest checkpoint reached, or -1 before the first one. */
  get index(): number {
    return this.reached;
  }

  get count(): number {
    return this.checkpoints.length;
  }

  /** Where the player restarts after a fall or a manual reset. */
  get respawnPoint(): SpawnPoint {
    return this.reached >= 0 ? this.checkpoints[this.reached].respawn : this.spawn;
  }

  reset(): void {
    this.reached = -1;
  }

  /**
   * Call every tick with the player's feet position. Returns the checkpoint that was just
   * activated, or null. Checkpoints only ever advance: touching an earlier one again does
   * nothing, and skipping ahead activates the furthest one touched.
   */
  update(x: number, y: number, z: number): CheckpointSpec | null {
    for (let i = this.checkpoints.length - 1; i > this.reached; i--) {
      if (pointInBox(x, y, z, this.checkpoints[i].trigger)) {
        this.reached = i;
        return this.checkpoints[i];
      }
    }
    return null;
  }
}
