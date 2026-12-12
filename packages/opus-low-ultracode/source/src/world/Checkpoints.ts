import * as THREE from 'three';
import { AABB } from './CollisionWorld';

export interface Checkpoint {
  name: string;
  spawn: THREE.Vector3;
  yaw: number;
  trigger: AABB;
  marker?: THREE.Object3D;
}

export function inside(p: THREE.Vector3, b: AABB, h = 1.8): boolean {
  return p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ && p.y + h > b.minY && p.y < b.maxY;
}

/** Tracks progress through ordered checkpoints. */
export class Checkpoints {
  index = 0;
  constructor(readonly list: Checkpoint[]) {}

  get current(): Checkpoint { return this.list[this.index]; }

  reset(): void {
    this.index = 0;
    this.list.forEach((c, i) => this.setActive(c, i === 0));
  }

  /** Returns the newly reached checkpoint, if any. */
  update(p: THREE.Vector3): Checkpoint | null {
    for (let i = this.index + 1; i < this.list.length; i++) {
      if (inside(p, this.list[i].trigger)) {
        this.index = i;
        this.setActive(this.list[i], true);
        return this.list[i];
      }
    }
    return null;
  }

  private setActive(c: Checkpoint, on: boolean): void {
    if (!c.marker) return;
    c.marker.userData.active = on;
  }
}
