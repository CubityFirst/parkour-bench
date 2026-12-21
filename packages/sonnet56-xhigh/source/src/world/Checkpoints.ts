import { inZone, type Checkpoint } from './Level.ts';
import type { Vector3 } from 'three';

/** Tracks progress through the course. Checkpoints only ever move forward. */
export class Checkpoints {
  index = 0;
  private readonly list: Checkpoint[];

  constructor(list: Checkpoint[]) {
    this.list = list;
  }

  get current(): Checkpoint {
    return this.list[this.index];
  }

  get total(): number {
    return this.list.length;
  }

  /** Returns the checkpoint just reached, if any. */
  update(position: Vector3, grounded: boolean): Checkpoint | null {
    if (!grounded) return null;
    for (let i = this.list.length - 1; i > this.index; i--) {
      if (inZone(this.list[i].zone, position)) {
        this.index = i;
        return this.list[i];
      }
    }
    return null;
  }

  reset(): void {
    this.index = 0;
  }
}
