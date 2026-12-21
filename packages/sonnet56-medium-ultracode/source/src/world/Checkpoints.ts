/** Tracks the furthest checkpoint reached during a run. */
import type { Checkpoint, LevelData, Vec3 } from '../types';

export const inside = (p: { x: number; y: number; z: number }, min: Vec3, max: Vec3): boolean =>
  p.x >= min[0] && p.x <= max[0] && p.y >= min[1] && p.y <= max[1] && p.z >= min[2] && p.z <= max[2];

export class Checkpoints {
  private current = -1;

  constructor(private readonly level: LevelData) {}

  get total(): number {
    return this.level.checkpoints.length;
  }

  get reached(): number {
    return this.current + 1;
  }

  /** Where to respawn: the last checkpoint, or the level start. */
  get spawn(): { pos: Vec3; yaw: number } {
    const c = this.level.checkpoints[this.current];
    return c ? { pos: c.spawn, yaw: c.yaw } : this.level.start;
  }

  reset(): void {
    this.current = -1;
  }

  /** Returns a checkpoint the first time the player enters it. */
  update(pos: { x: number; y: number; z: number }): Checkpoint | null {
    for (let i = this.level.checkpoints.length - 1; i > this.current; i--) {
      const c = this.level.checkpoints[i];
      if (inside(pos, c.min, c.max)) {
        this.current = i;
        return c;
      }
    }
    return null;
  }
}
