import * as THREE from 'three';

export interface Checkpoint {
  position: THREE.Vector3;
  radius: number;
  index: number;
}

export class CheckpointSystem {
  checkpoints: Checkpoint[] = [];
  finishZone: { position: THREE.Vector3; radius: number } | null = null;

  add(x: number, y: number, z: number, radius = 3) {
    this.checkpoints.push({
      position: new THREE.Vector3(x, y, z),
      radius,
      index: this.checkpoints.length,
    });
  }

  setFinish(x: number, y: number, z: number, radius = 4) {
    this.finishZone = { position: new THREE.Vector3(x, y, z), radius };
  }

  checkPlayer(
    pos: THREE.Vector3,
    currentCheckpoint: number
  ): { reachedCheckpoint: number | null; reachedFinish: boolean } {
    let reachedCheckpoint: number | null = null;

    for (const cp of this.checkpoints) {
      if (cp.index <= currentCheckpoint) continue;
      if (cp.index !== currentCheckpoint + 1) continue;
      const dx = pos.x - cp.position.x;
      const dz = pos.z - cp.position.z;
      if (Math.sqrt(dx * dx + dz * dz) < cp.radius) {
        reachedCheckpoint = cp.index;
      }
    }

    let reachedFinish = false;
    if (this.finishZone) {
      const dx = pos.x - this.finishZone.position.x;
      const dz = pos.z - this.finishZone.position.z;
      if (Math.sqrt(dx * dx + dz * dz) < this.finishZone.radius) {
        reachedFinish = true;
      }
    }

    return { reachedCheckpoint, reachedFinish };
  }

  getSpawn(checkpointIndex: number): THREE.Vector3 {
    if (checkpointIndex === 0) {
      return this.checkpoints[0]?.position.clone() ?? new THREE.Vector3(0, 2, 0);
    }
    const cp = this.checkpoints.find(c => c.index === checkpointIndex);
    return cp?.position.clone() ?? new THREE.Vector3(0, 2, 0);
  }
}
