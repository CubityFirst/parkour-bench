import { type Checkpoint } from './Level';

/**
 * Tracks which checkpoint the player has reached. Checkpoints only ever advance during a run,
 * and falling or pressing R returns the player to the most recent one.
 */
export class CheckpointTracker {
  private activeIndex = -1;

  constructor(
    private readonly defs: Checkpoint[],
    private readonly start: { x: number; y: number; z: number },
  ) {}

  get total(): number {
    return this.defs.length;
  }

  reset(): void {
    this.activeIndex = -1;
  }

  /** Returns the checkpoint activated by this position, if the player just crossed one. */
  check(pos: { x: number; y: number; z: number }): Checkpoint | null {
    for (let i = this.activeIndex + 1; i < this.defs.length; i++) {
      const cp = this.defs[i];
      const inside = pos.z <= cp.triggerZ && pos.z >= cp.triggerZ - 2;
      if (inside && Math.abs(pos.x) < 5.5 && pos.y < 4) {
        this.activeIndex = i;
        return cp;
      }
    }
    return null;
  }

  respawnPoint(): { x: number; y: number; z: number } {
    return this.activeIndex >= 0 ? this.defs[this.activeIndex].spawn : this.start;
  }
}
