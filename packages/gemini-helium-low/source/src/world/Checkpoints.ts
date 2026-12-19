import * as THREE from 'three';

export interface CheckpointData {
  id: number;
  name: string;
  position: THREE.Vector3;
  yaw: number;
  triggerRadius: number;
  reached: boolean;
  beacon?: THREE.Mesh;
}

export class CheckpointManager {
  public readonly checkpoints: CheckpointData[] = [];
  public currentIndex = 0;

  public clear(): void {
    this.checkpoints.length = 0;
    this.currentIndex = 0;
  }

  public add(
    id: number,
    name: string,
    x: number,
    y: number,
    z: number,
    yaw = 0,
    triggerRadius = 4.2,
    beacon?: THREE.Mesh
  ): void {
    this.checkpoints.push({
      id,
      name,
      position: new THREE.Vector3(x, y, z),
      yaw,
      triggerRadius,
      reached: id === 0,
      beacon,
    });
  }

  public reset(): void {
    this.currentIndex = 0;
    for (const cp of this.checkpoints) {
      cp.reached = cp.id === 0;
      if (cp.beacon) {
        const mat = cp.beacon.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = cp.reached ? 0.15 : 0.65;
      }
    }
  }

  public getSpawn(): { position: THREE.Vector3; yaw: number } {
    const cp = this.checkpoints[this.currentIndex] ?? this.checkpoints[0];
    return {
      position: cp.position.clone(),
      yaw: cp.yaw,
    };
  }

  public check(playerPos: THREE.Vector3): CheckpointData | null {
    for (let i = this.currentIndex + 1; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (cp.reached) continue;
      const dx = playerPos.x - cp.position.x;
      const dz = playerPos.z - cp.position.z;
      const dy = Math.abs(playerPos.y - cp.position.y);
      if (dx * dx + dz * dz <= cp.triggerRadius * cp.triggerRadius && dy < 4.5) {
        cp.reached = true;
        this.currentIndex = i;
        if (cp.beacon) {
          const mat = cp.beacon.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 0.12;
        }
        return cp;
      }
    }
    return null;
  }
}
