import * as THREE from 'three';

export interface Checkpoint {
  position: THREE.Vector3;
  index: number;
}

export class CheckpointSystem {
  checkpoints: Checkpoint[] = [];
  finishPosition: THREE.Vector3 = new THREE.Vector3();
  finishRadius = 3;
  private meshes: THREE.Mesh[] = [];

  addCheckpoint(pos: THREE.Vector3, scene: THREE.Scene) {
    const idx = this.checkpoints.length;
    this.checkpoints.push({ position: pos.clone(), index: idx });

    const geo = new THREE.CylinderGeometry(0.15, 0.15, 3, 8);
    const mat = new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0xe63946, emissiveIntensity: 0.3 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mesh.position.y += 1.5;
    mesh.castShadow = true;
    scene.add(mesh);
    this.meshes.push(mesh);
  }

  setFinish(pos: THREE.Vector3, scene: THREE.Scene) {
    this.finishPosition.copy(pos);

    const archGeo = new THREE.TorusGeometry(3, 0.15, 8, 32, Math.PI);
    const archMat = new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0xe63946, emissiveIntensity: 0.5 });
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.copy(pos);
    arch.position.y += 0.1;
    arch.rotation.z = Math.PI;
    arch.castShadow = true;
    scene.add(arch);

    const poleGeo = new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe63946 });
    const poleL = new THREE.Mesh(poleGeo, poleMat);
    poleL.position.set(pos.x - 3, pos.y + 1.6, pos.z);
    poleL.castShadow = true;
    scene.add(poleL);
    const poleR = new THREE.Mesh(poleGeo, poleMat);
    poleR.position.set(pos.x + 3, pos.y + 1.6, pos.z);
    poleR.castShadow = true;
    scene.add(poleR);

    const bannerGeo = new THREE.PlaneGeometry(5, 0.8);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xe63946, emissive: 0xe63946, emissiveIntensity: 0.2, side: THREE.DoubleSide
    });
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(pos.x, pos.y + 2.8, pos.z);
    scene.add(banner);
  }

  checkReached(playerPos: THREE.Vector3, currentCheckpoint: number): number | null {
    for (const cp of this.checkpoints) {
      if (cp.index <= currentCheckpoint) continue;
      if (cp.index > currentCheckpoint + 1) continue;
      const dx = playerPos.x - cp.position.x;
      const dz = playerPos.z - cp.position.z;
      if (dx * dx + dz * dz < 9) return cp.index;
    }
    return null;
  }

  checkFinish(playerPos: THREE.Vector3): boolean {
    const dx = playerPos.x - this.finishPosition.x;
    const dz = playerPos.z - this.finishPosition.z;
    return dx * dx + dz * dz < this.finishRadius * this.finishRadius;
  }

  getSpawnPosition(checkpointIndex: number): THREE.Vector3 {
    if (checkpointIndex === 0 || this.checkpoints.length === 0) {
      return this.checkpoints.length > 0 ? this.checkpoints[0].position.clone() : new THREE.Vector3(0, 2, 0);
    }
    const cp = this.checkpoints.find(c => c.index === checkpointIndex);
    return cp ? cp.position.clone() : this.checkpoints[0].position.clone();
  }

  update(time: number) {
    for (const mesh of this.meshes) {
      mesh.rotation.y = time * 2;
    }
  }
}
