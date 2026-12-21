import type { Checkpoint, Volume } from './Level';
import type { Vec3 } from './CollisionWorld';

export const inside = (v: Volume, p: Vec3): boolean =>
  p.x >= v.minX && p.x <= v.maxX && p.z >= v.minZ && p.z <= v.maxZ;

/** Tracks the furthest checkpoint reached during a run. */
export class Checkpoints {
  index = 0;

  constructor(readonly list: Checkpoint[]) {}

  get current(): Checkpoint {
    return this.list[this.index];
  }

  reset(): void {
    this.index = 0;
  }

  /** Returns the newly reached checkpoint, if any. Only standing on it counts. */
  update(pos: Vec3, grounded: boolean): Checkpoint | null {
    if (!grounded) return null;
    for (let i = this.list.length - 1; i > this.index; i--) {
      const c = this.list[i];
      if (inside(c, pos) && Math.abs(pos.y - c.spawn.y) < 0.5) {
        this.index = i;
        return c;
      }
    }
    return null;
  }
}
