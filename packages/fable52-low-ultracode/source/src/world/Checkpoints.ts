import type * as THREE from 'three';
import type { CheckpointDef, ICheckpoints, ILevel } from '../types';

function inside(p: THREE.Vector3, min: THREE.Vector3, max: THREE.Vector3): boolean {
  return p.x >= min.x && p.x <= max.x && p.y >= min.y && p.y <= max.y && p.z >= min.z && p.z <= max.z;
}

/**
 * Tracks the latest activated checkpoint. Activation only ever moves forward
 * along the route, so running back through an earlier trigger changes nothing.
 */
export class Checkpoints implements ICheckpoints {
  private readonly level: ILevel;
  private index = 0;

  constructor(level: ILevel) {
    this.level = level;
  }

  get currentId(): number {
    return this.level.checkpoints[this.index].id;
  }

  get current(): CheckpointDef {
    return this.level.checkpoints[this.index];
  }

  update(playerPosition: THREE.Vector3): CheckpointDef | null {
    const list = this.level.checkpoints;
    // Check the furthest checkpoints first so a skipped one cannot hold the player back.
    for (let i = list.length - 1; i > this.index; i--) {
      const cp = list[i];
      if (inside(playerPosition, cp.min, cp.max)) {
        this.index = i;
        return cp;
      }
    }
    return null;
  }

  isInFinish(playerPosition: THREE.Vector3): boolean {
    return inside(playerPosition, this.level.finishMin, this.level.finishMax);
  }

  reset(): void {
    this.index = 0;
  }
}
