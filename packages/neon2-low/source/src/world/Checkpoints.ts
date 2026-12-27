import * as THREE from 'three';

export interface CheckpointData {
  id: string;
  index: number;
  position: THREE.Vector3;
  yaw: number;
  sectionName: string;
  mesh?: THREE.Mesh;
}

export class CheckpointManager {
  public readonly checkpoints: CheckpointData[] = [];
  public currentIndex = 0;

  public register(cp: CheckpointData): void {
    this.checkpoints.push(cp);
    this.checkpoints.sort((a, b) => a.index - b.index);
  }

  public activate(index: number, activeMat: THREE.Material): boolean {
    if (index <= this.currentIndex) return false;
    this.currentIndex = index;
    const cp = this.checkpoints.find((c) => c.index === index);
    if (cp && cp.mesh) {
      cp.mesh.material = activeMat;
    }
    return true;
  }

  public getCurrent(): CheckpointData {
    const cp = this.checkpoints.find((c) => c.index === this.currentIndex);
    if (cp) return cp;
    return (
      this.checkpoints[0] ?? {
        id: 'start',
        index: 0,
        position: new THREE.Vector3(0, 0.2, 0),
        yaw: 0,
        sectionName: 'SECTION 1 — ROOFTOP START',
      }
    );
  }

  public reset(idleMat: THREE.Material): void {
    this.currentIndex = 0;
    for (const cp of this.checkpoints) {
      if (cp.index > 0 && cp.mesh) {
        cp.mesh.material = idleMat;
      }
    }
  }
}
