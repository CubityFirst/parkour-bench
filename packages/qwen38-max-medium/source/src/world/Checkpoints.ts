import * as THREE from 'three';

export interface Checkpoint {
  index: number;
  /** Respawn position (feet). */
  pos: THREE.Vector3;
  yaw: number;
  zone: { min: THREE.Vector3; max: THREE.Vector3 };
}

/**
 * Sequential checkpoint track. Checkpoints activate in order when the player
 * enters their trigger zone; falling off the level respawns at the latest one.
 */
export class CheckpointSystem {
  readonly list: Checkpoint[] = [];
  current = 0;

  add(pos: THREE.Vector3, yaw: number, half = 3): Checkpoint {
    const cp: Checkpoint = {
      index: this.list.length,
      pos: pos.clone(),
      yaw,
      zone: {
        min: new THREE.Vector3(pos.x - half, pos.y - 2.5, pos.z - half),
        max: new THREE.Vector3(pos.x + half, pos.y + 3, pos.z + half)
      }
    };
    this.list.push(cp);
    return cp;
  }

  get respawn(): Checkpoint {
    return this.list[this.current];
  }

  /** Returns the checkpoint just activated, if any. */
  test(pos: THREE.Vector3): Checkpoint | null {
    const next = this.list[this.current + 1];
    if (!next) return null;
    const z = next.zone;
    if (pos.x > z.min.x && pos.x < z.max.x && pos.y > z.min.y && pos.y < z.max.y && pos.z > z.min.z && pos.z < z.max.z) {
      this.current = next.index;
      return next;
    }
    return null;
  }

  reset(): void {
    this.current = 0;
  }
}

export function inZone(pos: THREE.Vector3, zone: { min: THREE.Vector3; max: THREE.Vector3 }): boolean {
  return (
    pos.x > zone.min.x && pos.x < zone.max.x && pos.y > zone.min.y && pos.y < zone.max.y && pos.z > zone.min.z && pos.z < zone.max.z
  );
}
