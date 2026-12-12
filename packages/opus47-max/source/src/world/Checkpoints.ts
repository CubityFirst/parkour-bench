import * as THREE from "three";

export interface Checkpoint {
  id: number;
  label: string;
  position: THREE.Vector3; // player spawn position (feet)
  yaw: number;             // facing
  triggerMin: THREE.Vector3;
  triggerMax: THREE.Vector3;
  isFinish: boolean;
}

export class CheckpointSystem {
  readonly checkpoints: Checkpoint[] = [];

  add(cp: Omit<Checkpoint, "id"> & { id?: number }): Checkpoint {
    const id = cp.id ?? this.checkpoints.length;
    const full: Checkpoint = {
      id,
      label: cp.label,
      position: cp.position.clone(),
      yaw: cp.yaw,
      triggerMin: cp.triggerMin.clone(),
      triggerMax: cp.triggerMax.clone(),
      isFinish: cp.isFinish,
    };
    this.checkpoints.push(full);
    return full;
  }

  /** Which, if any, new checkpoint trigger the player entered. */
  checkTrigger(playerMin: THREE.Vector3, playerMax: THREE.Vector3, activeIdx: number):
    Checkpoint | null {
    // Only accept forward progress (id strictly greater).
    for (const cp of this.checkpoints) {
      if (cp.id <= activeIdx) continue;
      if (
        playerMax.x > cp.triggerMin.x && playerMin.x < cp.triggerMax.x &&
        playerMax.y > cp.triggerMin.y && playerMin.y < cp.triggerMax.y &&
        playerMax.z > cp.triggerMin.z && playerMin.z < cp.triggerMax.z
      ) {
        return cp;
      }
    }
    return null;
  }

  getActive(idx: number): Checkpoint {
    return this.checkpoints[idx];
  }

  getFinish(): Checkpoint | null {
    for (const c of this.checkpoints) {
      if (c.isFinish) return c;
    }
    return null;
  }
}
