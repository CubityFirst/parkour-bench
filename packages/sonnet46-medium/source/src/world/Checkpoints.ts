import * as THREE from 'three';

export interface Checkpoint {
  position: THREE.Vector3;
  index: number;
}

export class CheckpointSystem {
  checkpoints: Checkpoint[] = [];
  private meshes: THREE.Mesh[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  add(x: number, y: number, z: number) {
    const idx = this.checkpoints.length;
    const pos = new THREE.Vector3(x, y, z);
    this.checkpoints.push({ position: pos, index: idx });

    const geo = new THREE.CylinderGeometry(0.5, 0.5, 2.5, 8);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe02020,
      emissive: 0x880000,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.7
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + 1.25, z);
    this.scene.add(mesh);
    this.meshes.push(mesh);
    return idx;
  }

  check(pos: THREE.Vector3, currentIdx: number): number {
    for (let i = currentIdx; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (pos.distanceTo(cp.position) < 2.5) return i;
    }
    return currentIdx;
  }

  update(t: number) {
    for (let i = 0; i < this.meshes.length; i++) {
      this.meshes[i].rotation.y = t * 1.5;
      (this.meshes[i].material as THREE.MeshStandardMaterial).opacity =
        0.5 + 0.3 * Math.sin(t * 3 + i);
    }
  }

  activateCheckpoint(idx: number) {
    if (this.meshes[idx]) {
      (this.meshes[idx].material as THREE.MeshStandardMaterial).color.set(0x20e020);
      (this.meshes[idx].material as THREE.MeshStandardMaterial).emissive.set(0x008800);
    }
  }
}
