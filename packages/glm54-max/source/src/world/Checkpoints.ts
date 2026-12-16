/**
 * Checkpoints - ordered respawn points along the route.
 *
 * Checkpoints must be reached in order; the tracker only reports the *next*
 * checkpoint so a player cannot skip a section by landing somewhere unusual.
 */

import type { AABB } from './CollisionWorld.ts';
import type { SpawnPoint } from '../player/PlayerController.ts';

export interface Checkpoint {
  readonly id: number;
  readonly label: string;
  readonly spawn: SpawnPoint;
  readonly trigger: AABB;
}

export class CheckpointTracker {
  readonly checkpoints: readonly Checkpoint[];
  current = -1;

  constructor(checkpoints: readonly Checkpoint[]) {
    this.checkpoints = checkpoints;
  }

  reset(): void {
    this.current = -1;
  }

  /** Feed the player position each step; returns a checkpoint when it is newly reached. */
  update(x: number, y: number, z: number): Checkpoint | null {
    const next = this.checkpoints[this.current + 1];
    if (!next) return null;
    const t = next.trigger;
    if (x > t.minX && x < t.maxX && y > t.minY && y < t.maxY && z > t.minZ && z < t.maxZ) {
      this.current = next.id;
      return next;
    }
    return null;
  }

  /** Where the player should reappear: the last checkpoint, or the level start. */
  spawn(fallback: SpawnPoint): SpawnPoint {
    const c = this.checkpoints[this.current];
    return c ? c.spawn : fallback;
  }
}
