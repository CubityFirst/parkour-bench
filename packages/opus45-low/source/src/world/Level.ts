import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';

export class Level {
  private scene: THREE.Scene;
  private collision: CollisionWorld;
  private checkpoints: CheckpointSystem;

  private whiteMat: THREE.MeshStandardMaterial;
  private redMat: THREE.MeshStandardMaterial;
  private grayMat: THREE.MeshStandardMaterial;
  private darkMat: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene, collision: CollisionWorld, checkpoints: CheckpointSystem) {
    this.scene = scene;
    this.collision = collision;
    this.checkpoints = checkpoints;

    this.whiteMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.7 });
    this.redMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0xe63946,
      emissiveIntensity: 0.1,
    });
    this.grayMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.8 });
    this.darkMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9 });
  }

  build(): void {
    this.buildSection1Tutorial();
    this.buildSection2RooftopJumps();
    this.buildSection3SlidingChallenge();
    this.buildSection4WallRun();
    this.buildSection5Combination();
    this.buildSection6FinalSprint();
  }

  private addPlatform(
    x: number, y: number, z: number,
    width: number, height: number, depth: number,
    material: THREE.Material = this.whiteMat,
    options: { wallRunnable?: boolean; vaultable?: boolean } = {}
  ): void {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    this.collision.addBox(x, y, z, width, height, depth, options);
  }

  private addRailing(
    x: number, y: number, z: number,
    length: number,
    rotation: number = 0
  ): void {
    const postGeo = new THREE.BoxGeometry(0.1, 1, 0.1);
    const railGeo = new THREE.BoxGeometry(length, 0.08, 0.08);

    const post1 = new THREE.Mesh(postGeo, this.grayMat);
    const post2 = new THREE.Mesh(postGeo, this.grayMat);
    const rail = new THREE.Mesh(railGeo, this.grayMat);

    const group = new THREE.Group();
    post1.position.set(-length / 2 + 0.05, 0.5, 0);
    post2.position.set(length / 2 - 0.05, 0.5, 0);
    rail.position.set(0, 0.96, 0);

    group.add(post1, post2, rail);
    group.position.set(x, y, z);
    group.rotation.y = rotation;

    post1.castShadow = true;
    post2.castShadow = true;
    rail.castShadow = true;

    this.scene.add(group);
  }

  private addVent(x: number, y: number, z: number, width: number, depth: number): void {
    const baseGeo = new THREE.BoxGeometry(width, 0.3, depth);
    const base = new THREE.Mesh(baseGeo, this.darkMat);
    base.position.set(x, y + 0.15, z);
    base.castShadow = true;
    this.scene.add(base);

    const grillGeo = new THREE.BoxGeometry(width * 0.9, 0.05, depth * 0.9);
    const grill = new THREE.Mesh(grillGeo, this.grayMat);
    grill.position.set(x, y + 0.32, z);
    this.scene.add(grill);
  }

  private addAC(x: number, y: number, z: number): void {
    const boxGeo = new THREE.BoxGeometry(2, 1.5, 1.5);
    const box = new THREE.Mesh(boxGeo, this.grayMat);
    box.position.set(x, y + 0.75, z);
    box.castShadow = true;
    box.receiveShadow = true;
    this.scene.add(box);

    this.collision.addBox(x, y, z, 2, 1.5, 1.5, { vaultable: true });
  }

  private addPipe(
    x1: number, y1: number, z1: number,
    x2: number, y2: number, z2: number,
    radius: number = 0.15
  ): void {
    const start = new THREE.Vector3(x1, y1, z1);
    const end = new THREE.Vector3(x2, y2, z2);
    const length = start.distanceTo(end);

    const geometry = new THREE.CylinderGeometry(radius, radius, length, 8);
    const mesh = new THREE.Mesh(geometry, this.redMat);

    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.lookAt(end);
    mesh.rotateX(Math.PI / 2);
    mesh.castShadow = true;

    this.scene.add(mesh);
  }

  private buildSection1Tutorial(): void {
    this.addPlatform(0, 0, 0, 20, 1, 20);
    this.checkpoints.addCheckpoint(0, 1, 5);

    this.addVent(-5, 1, -3, 3, 2);
    this.addVent(5, 1, -5, 2, 3);

    this.addAC(6, 1, 3);

    this.addRailing(-10, 1, 0, 8, Math.PI / 2);
    this.addRailing(10, 1, 0, 8, Math.PI / 2);

    const rampGeo = new THREE.BoxGeometry(3, 0.1, 4);
    const ramp = new THREE.Mesh(rampGeo, this.redMat);
    ramp.position.set(0, 1.3, -8);
    ramp.rotation.x = -0.15;
    ramp.castShadow = true;
    this.scene.add(ramp);

    this.addPlatform(0, 0, -16, 8, 1, 6);
  }

  private buildSection2RooftopJumps(): void {
    this.addPlatform(0, 0, -28, 10, 1, 8);
    this.checkpoints.addCheckpoint(0, 1, -25);

    this.addPlatform(12, 2, -32, 8, 1, 8);
    this.addPipe(5, 2, -28, 8, 2, -32, 0.2);

    this.addPlatform(24, 4, -28, 8, 1, 8);
    this.addRailing(24, 5, -32, 8);

    this.addPlatform(32, 6, -38, 10, 1, 10);
    this.addAC(35, 7, -40);

    this.addPlatform(22, 6, -48, 8, 1, 8);
    this.addPipe(27, 7, -43, 27, 7, -48, 0.15);

    this.addPlatform(10, 4, -55, 10, 1, 10);
    this.addVent(7, 5, -58, 2, 2);
  }

  private buildSection3SlidingChallenge(): void {
    this.addPlatform(0, 2, -68, 15, 1, 12);
    this.checkpoints.addCheckpoint(0, 3, -63);

    for (let i = 0; i < 3; i++) {
      const lowCeilingGeo = new THREE.BoxGeometry(15, 0.3, 2);
      const lowCeiling = new THREE.Mesh(lowCeilingGeo, this.grayMat);
      lowCeiling.position.set(0, 4.2, -70 - i * 3);
      lowCeiling.castShadow = true;
      this.scene.add(lowCeiling);

      this.collision.addBox(0, 4, -70 - i * 3, 15, 0.5, 2);

      const supportGeo = new THREE.BoxGeometry(0.3, 1.2, 2);
      const support1 = new THREE.Mesh(supportGeo, this.grayMat);
      support1.position.set(-7, 3.6, -70 - i * 3);
      support1.castShadow = true;
      this.scene.add(support1);

      const support2 = new THREE.Mesh(supportGeo, this.grayMat);
      support2.position.set(7, 3.6, -70 - i * 3);
      support2.castShadow = true;
      this.scene.add(support2);
    }

    this.addPlatform(0, 0, -86, 12, 1, 8);
  }

  private buildSection4WallRun(): void {
    this.addPlatform(-8, -2, -98, 10, 1, 10);
    this.checkpoints.addCheckpoint(-8, -1, -95);

    const wallHeight = 8;
    const wallGeo = new THREE.BoxGeometry(1, wallHeight, 20);
    const wall = new THREE.Mesh(wallGeo, this.redMat);
    wall.position.set(0, wallHeight / 2 - 2, -105);
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.scene.add(wall);

    this.collision.addBox(0, -2, -105, 1, wallHeight, 20, { wallRunnable: true });

    this.addPlatform(10, -2, -115, 12, 1, 12);
    this.addRailing(10, -1, -121, 10);

    const wallGeo2 = new THREE.BoxGeometry(20, wallHeight, 1);
    const wall2 = new THREE.Mesh(wallGeo2, this.redMat);
    wall2.position.set(18, wallHeight / 2 - 2, -125);
    wall2.castShadow = true;
    this.scene.add(wall2);

    this.collision.addBox(18, -2, -125, 20, wallHeight, 1, { wallRunnable: true });

    this.addPlatform(28, 0, -135, 10, 1, 10);
  }

  private buildSection5Combination(): void {
    this.addPlatform(35, 2, -148, 12, 1, 10);
    this.checkpoints.addCheckpoint(35, 3, -145);

    this.addAC(32, 3, -150);
    this.addAC(38, 3, -152);

    this.addPlatform(50, 4, -155, 8, 1, 8);

    const wallGeo = new THREE.BoxGeometry(1, 6, 15);
    const wall = new THREE.Mesh(wallGeo, this.redMat);
    wall.position.set(55, 7, -162);
    wall.castShadow = true;
    this.scene.add(wall);
    this.collision.addBox(55, 4, -162, 1, 6, 15, { wallRunnable: true });

    this.addPlatform(60, 6, -172, 10, 1, 8);

    for (let i = 0; i < 2; i++) {
      const lowCeilingGeo = new THREE.BoxGeometry(10, 0.3, 2);
      const lowCeiling = new THREE.Mesh(lowCeilingGeo, this.grayMat);
      lowCeiling.position.set(60, 8.2, -175 - i * 2.5);
      lowCeiling.castShadow = true;
      this.scene.add(lowCeiling);
      this.collision.addBox(60, 8, -175 - i * 2.5, 10, 0.5, 2);
    }

    this.addPlatform(50, 4, -185, 10, 1, 10);
    this.addAC(47, 5, -188);
  }

  private buildSection6FinalSprint(): void {
    this.addPlatform(40, 2, -198, 12, 1, 8);
    this.checkpoints.addCheckpoint(40, 3, -195);

    this.addPlatform(28, 4, -205, 8, 1, 8);
    this.addPlatform(16, 6, -210, 8, 1, 8);
    this.addPlatform(4, 8, -215, 8, 1, 8);

    this.addPlatform(0, 8, -230, 15, 1, 15);

    const towerGeo = new THREE.BoxGeometry(3, 10, 3);
    const tower = new THREE.Mesh(towerGeo, this.redMat);
    tower.position.set(-5, 14, -235);
    tower.castShadow = true;
    this.scene.add(tower);

    const tower2 = new THREE.Mesh(towerGeo, this.redMat);
    tower2.position.set(5, 14, -235);
    tower2.castShadow = true;
    this.scene.add(tower2);

    this.checkpoints.setFinishZone(0, 9, -235, 8, 4);
  }

  getStartPosition(): THREE.Vector3 {
    return new THREE.Vector3(0, 2, 5);
  }
}
