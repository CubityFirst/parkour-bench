import * as THREE from 'three';
import { CheckpointDef } from './Level';

/**
 * Sequential checkpoint triggers. Only the next checkpoint in the route can
 * activate, so respawns always return to the furthest reached section.
 */
export class Checkpoints {
  /** -1 means the run is still at the start spawn. */
  index = -1;

  constructor(
    private defs: CheckpointDef[],
    private spawn: { pos: THREE.Vector3; yaw: number },
  ) {}

  get total(): number {
    return this.defs.length;
  }

  reset(): void {
    this.index = -1;
  }

  /** Returns the newly activated checkpoint index, or null. */
  update(pos: THREE.Vector3): number | null {
    const next = this.index + 1;
    if (next >= this.defs.length) return null;
    const cp = this.defs[next];
    const dx = pos.x - cp.pos.x;
    const dz = pos.z - cp.pos.z;
    if (dx * dx + dz * dz < 2.6 * 2.6 && Math.abs(pos.y - cp.pos.y) < 3.5) {
      this.index = next;
      return next;
    }
    return null;
  }

  get respawn(): { pos: THREE.Vector3; yaw: number } {
    if (this.index < 0) return this.spawn;
    return this.defs[this.index];
  }
}
