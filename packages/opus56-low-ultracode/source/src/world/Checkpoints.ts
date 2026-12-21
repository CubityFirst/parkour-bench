import type { Vector3 } from 'three';
import type { Aabb } from './CollisionWorld.ts';
import type { Checkpoint, LevelData } from './Level.ts';

export const contains = (b: Aabb, p: Vector3): boolean =>
  p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY && p.z >= b.minZ && p.z <= b.maxZ;

/** Tracks progress along the course. */
export class Checkpoints {
  index = 0;
  private readonly level: LevelData;

  constructor(level: LevelData) {
    this.level = level;
  }

  get current(): Checkpoint {
    return this.level.checkpoints[this.index];
  }

  get isLast(): boolean {
    return this.index === this.level.checkpoints.length - 1;
  }

  reset(): void {
    this.index = 0;
  }

  /** Returns the checkpoint reached this step, if a new one was. */
  update(pos: Vector3): Checkpoint | null {
    const list = this.level.checkpoints;
    for (let i = list.length - 1; i > this.index; i--) {
      if (contains(list[i].trigger, pos)) {
        this.index = i;
        return list[i];
      }
    }
    return null;
  }

  finished(pos: Vector3): boolean {
    return this.isLast && contains(this.level.finish, pos);
  }
}
