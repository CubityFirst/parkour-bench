/** Checkpoint progress and trigger volumes. */
import type { Vec3 } from '../core/math.ts';
import type { Checkpoint, Volume } from './types.ts';

/** The body counts as inside when the feet position is within the box. */
export const insideVolume = (volume: Volume, p: Vec3): boolean =>
  p.x >= volume.min.x &&
  p.x <= volume.max.x &&
  p.y >= volume.min.y &&
  p.y <= volume.max.y &&
  p.z >= volume.min.z &&
  p.z <= volume.max.z;

export class Checkpoints {
  readonly list: readonly Checkpoint[];
  private currentIndex = 0;

  constructor(list: readonly Checkpoint[]) {
    this.list = list;
  }

  get current(): Checkpoint {
    return this.list[this.currentIndex];
  }

  get index(): number {
    return this.currentIndex;
  }

  reset(): void {
    this.currentIndex = 0;
  }

  /** Returns the checkpoint just activated, if any. Progress only moves forward. */
  update(position: Vec3): Checkpoint | null {
    for (let i = this.list.length - 1; i > this.currentIndex; i--) {
      if (insideVolume(this.list[i].trigger, position)) {
        this.currentIndex = i;
        return this.list[i];
      }
    }
    return null;
  }
}
