import type { Vec3 } from '../core/math.ts';
import type { Checkpoint, LevelData } from './Level.ts';

export const inside = (p: Vec3, min: Vec3, max: Vec3): boolean =>
  p.x >= min.x && p.x <= max.x && p.y >= min.y && p.y <= max.y && p.z >= min.z && p.z <= max.z;

export class Checkpoints {
  current!: Checkpoint;
  private readonly level: LevelData;

  constructor(level: LevelData) { this.level = level; this.reset(); }

  reset(): void { this.current = this.level.checkpoints[0]!; }

  /** Returns the newly reached checkpoint. Checkpoints only ever move forward. */
  update(pos: Vec3): Checkpoint | null {
    for (const c of this.level.checkpoints) {
      if (c.id > this.current.id && inside(pos, c.min, c.max)) {
        this.current = c;
        return c;
      }
    }
    return null;
  }

  fellOff(pos: Vec3): boolean { return pos.y < this.current.spawn.y - this.level.fallDepth; }
}
