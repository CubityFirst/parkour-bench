import * as THREE from 'three';

export interface Checkpoint {
  position: THREE.Vector3;
  yaw: number;
}

export class CheckpointSystem {
  private checkpoints: Checkpoint[] = [];
  private activeIndex = -1;

  add(x: number, y: number, z: number, yaw: number): void {
    this.checkpoints.push({ position: new THREE.Vector3(x, y, z), yaw });
  }

  check(playerPos: THREE.Vector3): boolean {
    const nextIndex = this.activeIndex + 1;
    if (nextIndex >= this.checkpoints.length) return false;

    const cp = this.checkpoints[nextIndex];
    const dx = playerPos.x - cp.position.x;
    const dz = playerPos.z - cp.position.z;
    if (dx * dx + dz * dz < 16) {
      this.activeIndex = nextIndex;
      return true;
    }
    return false;
  }

  getCurrent(): Checkpoint {
    if (this.activeIndex >= 0) return this.checkpoints[this.activeIndex];
    return this.checkpoints[0];
  }

  reset(): void {
    this.activeIndex = -1;
  }

  getCount(): number {
    return this.checkpoints.length;
  }
}
