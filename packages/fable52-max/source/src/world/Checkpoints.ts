/**
 * Checkpoint, kill-plane and finish-line logic. Pure data in, pure data out, so the
 * game and the headless tests share it.
 */
import type { Checkpoint, LevelData } from './LevelTypes.ts';

export class CheckpointTracker {
  private readonly level: LevelData;
  /** Index of the checkpoint the player will respawn at. */
  current = 0;

  constructor(level: LevelData) {
    this.level = level;
  }

  reset(): void {
    this.current = 0;
  }

  get active(): Checkpoint {
    return this.level.checkpoints[this.current];
  }

  get count(): number {
    return this.level.checkpoints.length;
  }

  /**
   * Activates the furthest checkpoint whose trigger volume contains the point.
   * Checkpoints only ever move forward. Returns the newly activated one, if any.
   */
  update(x: number, y: number, z: number): Checkpoint | null {
    const cps = this.level.checkpoints;
    for (let i = cps.length - 1; i > this.current; i--) {
      const c = cps[i];
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && y >= c.minY && y <= c.maxY) {
        this.current = i;
        return c;
      }
    }
    return null;
  }

  /** True when the player has fallen out of the playable space. */
  isOutOfBounds(y: number): boolean {
    return y < this.active.killY;
  }

  inFinish(x: number, y: number, z: number): boolean {
    const f = this.level.finish;
    return x >= f.minX && x <= f.maxX && y >= f.minY && y <= f.maxY && z >= f.minZ && z <= f.maxZ;
  }
}
