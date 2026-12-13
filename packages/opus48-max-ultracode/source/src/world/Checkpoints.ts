import type * as THREE from 'three';
import type { Level } from './Level';
import type { Checkpoint } from './levelTypes';

/**
 * Tracks progress along the linear course. A checkpoint activates when the
 * player passes its Z; crossing the finish AABB fires the finish callback.
 */
export class Checkpoints {
  current = 0; // 0-based index into level.checkpoints
  finished = false;
  onActivate: ((cp: Checkpoint, index: number) => void) | null = null;
  onFinish: (() => void) | null = null;

  constructor(private readonly level: Level) {}

  reset(): void {
    this.current = 0;
    this.finished = false;
  }

  update(pos: THREE.Vector3): void {
    if (this.finished) return;
    const cps = this.level.checkpoints;
    while (this.current + 1 < cps.length && pos.z >= cps[this.current + 1].z) {
      this.current++;
      this.onActivate?.(cps[this.current], this.current);
    }
    const f = this.level.finish;
    if (
      pos.x >= f.min.x &&
      pos.x <= f.max.x &&
      pos.y >= f.min.y &&
      pos.y <= f.max.y &&
      pos.z >= f.min.z &&
      pos.z <= f.max.z
    ) {
      this.finished = true;
      this.onFinish?.();
    }
  }

  get respawn(): Checkpoint {
    return this.level.checkpoints[this.current];
  }
}
