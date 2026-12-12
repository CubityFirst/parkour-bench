import * as THREE from "three";

export interface Checkpoint {
  index: number;
  name: string;
  spawnPos: THREE.Vector3;
  yaw: number;
  min: THREE.Vector3;
  max: THREE.Vector3;
}

/**
 * Tracks checkpoint trigger volumes and the active respawn point.
 * Crossing a later checkpoint's volume activates it.
 */
export class Checkpoints {
  readonly list: Checkpoint[] = [];
  current = 0;

  add(cp: Omit<Checkpoint, "index">): Checkpoint {
    const full: Checkpoint = { ...cp, index: this.list.length };
    this.list.push(full);
    return full;
  }

  reset() {
    this.current = 0;
  }

  get spawn(): Checkpoint {
    return this.list[this.current];
  }

  /** Returns the newly-activated checkpoint, or null. */
  test(p: THREE.Vector3): Checkpoint | null {
    for (let i = this.current + 1; i < this.list.length; i++) {
      const cp = this.list[i];
      if (
        p.x >= cp.min.x &&
        p.x <= cp.max.x &&
        p.y >= cp.min.y &&
        p.y <= cp.max.y &&
        p.z >= cp.min.z &&
        p.z <= cp.max.z
      ) {
        this.current = i;
        return cp;
      }
    }
    return null;
  }
}
