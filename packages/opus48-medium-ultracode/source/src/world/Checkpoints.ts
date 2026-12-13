import * as THREE from 'three';

export interface Checkpoint {
  index: number;
  /** Respawn feet position. */
  position: THREE.Vector3;
  /** Respawn yaw. */
  yaw: number;
  /** AABB trigger (feet entering this activates the checkpoint). */
  min: THREE.Vector3;
  max: THREE.Vector3;
  activated: boolean;
  name: string;
}

/**
 * Ordered checkpoints. The player respawns at the most recently activated one.
 * Checkpoints only activate in order so you can't skip the route backwards.
 */
export class Checkpoints {
  readonly list: Checkpoint[] = [];
  current = 0;

  add(cp: Omit<Checkpoint, 'activated'>): void {
    this.list.push({ ...cp, activated: cp.index === 0 });
  }

  /** Returns the index if a NEW checkpoint was reached this test, else -1. */
  test(point: THREE.Vector3): number {
    for (const cp of this.list) {
      if (cp.activated) continue;
      if (cp.index !== this.current + 1) continue;
      if (
        point.x >= cp.min.x && point.x <= cp.max.x &&
        point.y >= cp.min.y && point.y <= cp.max.y &&
        point.z >= cp.min.z && point.z <= cp.max.z
      ) {
        cp.activated = true;
        this.current = cp.index;
        return cp.index;
      }
    }
    return -1;
  }

  respawnTarget(): Checkpoint {
    return this.list[this.current] ?? this.list[0];
  }

  reset(): void {
    this.current = 0;
    for (const cp of this.list) cp.activated = cp.index === 0;
  }
}
