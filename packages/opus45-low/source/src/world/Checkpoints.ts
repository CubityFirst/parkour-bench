import * as THREE from 'three';

export interface Checkpoint {
  position: THREE.Vector3;
  index: number;
  mesh: THREE.Mesh;
  activated: boolean;
}

export class CheckpointSystem {
  checkpoints: Checkpoint[] = [];
  finishZone: { min: THREE.Vector3; max: THREE.Vector3 } | null = null;
  private scene: THREE.Scene;
  private redMaterial: THREE.MeshStandardMaterial;
  private activatedMaterial: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.redMaterial = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0xe63946,
      emissiveIntensity: 0.3,
    });
    this.activatedMaterial = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x4ade80,
      emissiveIntensity: 0.3,
    });
  }

  addCheckpoint(x: number, y: number, z: number): void {
    const geometry = new THREE.BoxGeometry(0.3, 3, 0.3);
    const mesh = new THREE.Mesh(geometry, this.redMaterial.clone());
    mesh.position.set(x, y + 1.5, z);
    mesh.castShadow = true;
    this.scene.add(mesh);

    this.checkpoints.push({
      position: new THREE.Vector3(x, y + 1, z),
      index: this.checkpoints.length,
      mesh,
      activated: false,
    });
  }

  setFinishZone(x: number, y: number, z: number, width: number, depth: number): void {
    this.finishZone = {
      min: new THREE.Vector3(x - width / 2, y, z - depth / 2),
      max: new THREE.Vector3(x + width / 2, y + 3, z + depth / 2),
    };

    const geometry = new THREE.BoxGeometry(width, 0.1, depth);
    const material = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0xe63946,
      emissiveIntensity: 0.5,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y + 0.05, z);
    this.scene.add(mesh);

    const poleGeo = new THREE.BoxGeometry(0.2, 4, 0.2);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe63946 });

    const pole1 = new THREE.Mesh(poleGeo, poleMat);
    pole1.position.set(x - width / 2 + 0.1, y + 2, z);
    pole1.castShadow = true;
    this.scene.add(pole1);

    const pole2 = new THREE.Mesh(poleGeo, poleMat);
    pole2.position.set(x + width / 2 - 0.1, y + 2, z);
    pole2.castShadow = true;
    this.scene.add(pole2);

    const bannerGeo = new THREE.BoxGeometry(width - 0.4, 0.8, 0.1);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0xe63946,
      emissiveIntensity: 0.3,
    });
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(x, y + 3.5, z);
    this.scene.add(banner);
  }

  checkPlayerPosition(position: THREE.Vector3, currentCheckpoint: number): {
    newCheckpoint: number | null;
    finished: boolean;
  } {
    let newCheckpoint: number | null = null;

    for (const cp of this.checkpoints) {
      if (cp.index === currentCheckpoint + 1) {
        const dist = position.distanceTo(cp.position);
        if (dist < 2) {
          cp.activated = true;
          cp.mesh.material = this.activatedMaterial;
          newCheckpoint = cp.index;
        }
      }
    }

    let finished = false;
    if (this.finishZone) {
      if (
        position.x > this.finishZone.min.x && position.x < this.finishZone.max.x &&
        position.y > this.finishZone.min.y && position.y < this.finishZone.max.y &&
        position.z > this.finishZone.min.z && position.z < this.finishZone.max.z
      ) {
        finished = true;
      }
    }

    return { newCheckpoint, finished };
  }

  getSpawnPosition(checkpointIndex: number): THREE.Vector3 {
    if (checkpointIndex === 0) {
      return this.checkpoints[0]?.position.clone() || new THREE.Vector3(0, 5, 0);
    }

    const cp = this.checkpoints.find(c => c.index === checkpointIndex);
    return cp?.position.clone() || new THREE.Vector3(0, 5, 0);
  }

  reset(): void {
    for (const cp of this.checkpoints) {
      cp.activated = false;
      cp.mesh.material = this.redMaterial.clone();
    }
  }
}
