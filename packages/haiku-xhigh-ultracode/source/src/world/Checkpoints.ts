import type { Checkpoint } from './Level';
import { Aabb, overlaps3 } from './CollisionWorld';

/**
 * Tracks the furthest checkpoint reached. Checkpoints only move forward, so
 * walking back through an earlier zone never moves the respawn point backwards.
 */
export class CheckpointTracker {
  private activeIndex = 0;

  constructor(private readonly checkpoints: readonly Checkpoint[]) {}

  get current(): Checkpoint {
    return this.checkpoints[this.activeIndex];
  }

  get index(): number {
    return this.activeIndex;
  }

  get total(): number {
    return this.checkpoints.length;
  }

  /** Returns the newly activated checkpoint, or null if none was reached this step. */
  check(body: Aabb): Checkpoint | null {
    for (let i = this.activeIndex + 1; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (overlaps3(body, cp.zone)) {
        this.activeIndex = i;
        return cp;
      }
    }
    return null;
  }

  /** Back to the start of the level (used by "restart run"). */
  reset(): void {
    this.activeIndex = 0;
  }
}
