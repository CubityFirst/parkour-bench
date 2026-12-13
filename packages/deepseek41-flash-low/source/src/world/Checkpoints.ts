import type { CheckpointDef } from '../world/Level';

/**
 * Tracks which checkpoint the runner has reached. Checkpoints are only ever
 * advanced forward, and any fall respawns the player on the last one.
 */
export class CheckpointTracker {
  current = 0;
  reachedAt: number[] = [];

  constructor(private readonly defs: CheckpointDef[]) {
    this.reachedAt = defs.map(() => 0);
  }

  reset(): void {
    this.current = 0;
    this.reachedAt = this.defs.map(() => 0);
  }

  get spawn(): CheckpointDef {
    return this.defs[this.current];
  }

  get count(): number {
    return this.defs.length;
  }

  /**
   * Returns the checkpoint that was just reached, or null. `elapsed` lets the
   * HUD show split times if wanted.
   */
  update(x: number, y: number, z: number, elapsed: number): CheckpointDef | null {
    for (let i = this.current + 1; i < this.defs.length; i++) {
      const c = this.defs[i];
      if (Math.abs(y - c.top) > 3.2) continue;
      const dx = x - c.x;
      const dz = z - c.z;
      if (dx * dx + dz * dz < 3.6 * 3.6) {
        this.current = i;
        this.reachedAt[i] = elapsed;
        return c;
      }
    }
    return null;
  }
}
