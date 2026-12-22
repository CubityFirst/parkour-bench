import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';

export class Level {
  private scene: THREE.Scene;
  private collisionWorld: CollisionWorld;
  private checkpoints: THREE.Vector3[] = [];
  private spawnPoint = new THREE.Vector3(0, 2, 0);
  private finishZone = { min: new THREE.Vector3(), max: new THREE.Vector3() };

  private whiteMaterial: THREE.MeshStandardMaterial;
  private redMaterial: THREE.MeshStandardMaterial;
  private grayMaterial: THREE.MeshStandardMaterial;
  private darkMaterial: THREE.MeshStandardMaterial;
  private _glassMaterial: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene, collisionWorld: CollisionWorld) {
    this.scene = scene;
    this.collisionWorld = collisionWorld;

    this.whiteMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f5f5,
      roughness: 0.8
    });

    this.redMaterial = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      roughness: 0.5,
      metalness: 0.1
    });

    this.grayMaterial = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.9
    });

    this.darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x374151,
      roughness: 0.7
    });

    this._glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.1,
      metalness: 0.9,
      transparent: true,
      opacity: 0.6
    });

    this.collisionWorld.setGroundY(-100);
  }

  build() {
    this.buildSection1Tutorial();
    this.buildSection2RooftopJumps();
    this.buildSection3SlidingChallenge();
    this.buildSection4WallRun();
    this.buildSection5Combination();
    this.buildSection6FinalSprint();
  }

  private buildSection1Tutorial() {
    this.createRooftop(0, 0, 0, 25, 1, 25);
    this.spawnPoint.set(0, 1.5, 8);

    this.createVentUnit(-6, 1, 0, 2, 1, 2, true);
    this.createRailing(8, 1, 0, 0.1, 1, 15, true);
    this.createACUnit(5, 1, 5, 2, 0.8, 1.5);

    this.createArrow(0, 1.01, -6, 0);

    this.createRooftop(0, -2, -30, 20, 1, 15);
    this.createArrow(0, -1, -32, 0);

    this.checkpoints.push(new THREE.Vector3(0, 0, -30));
  }

  private buildSection2RooftopJumps() {
    const baseY = -2;
    const baseZ = -50;

    this.createRooftop(0, baseY, baseZ, 12, 1, 12);
    this.createArrow(0, baseY + 1.01, baseZ - 3, 0);

    this.createRooftop(0, baseY + 2, baseZ - 22, 10, 1, 10);
    this.createRedPlatform(0, baseY + 3, baseZ - 17, 3, 0.2, 2);

    this.createRooftop(-12, baseY + 4, baseZ - 35, 10, 1, 12);
    this.createArrow(-12, baseY + 5.01, baseZ - 38, -Math.PI / 4);

    this.createRooftop(0, baseY + 3, baseZ - 50, 14, 1, 14);
    this.createVentUnit(4, baseY + 4, baseZ - 52, 2, 1.2, 2, false);
    this.createACUnit(-3, baseY + 4, baseZ - 48, 2, 0.6, 1.5);

    this.checkpoints.push(new THREE.Vector3(0, baseY + 4.5, baseZ - 50));
  }

  private buildSection3SlidingChallenge() {
    const baseY = 1;
    const baseZ = -120;

    this.createRooftop(0, baseY, baseZ, 30, 1, 40);

    this.createSlideObstacle(-8, baseY + 1, baseZ + 12, 16, 1.2, 1);
    this.createArrow(0, baseY + 1.01, baseZ + 16, 0);

    this.createSlideObstacle(0, baseY + 1, baseZ + 2, 20, 1.3, 1);

    this.createSlideObstacle(6, baseY + 1, baseZ - 8, 12, 1.1, 1);

    this.createVentUnit(-10, baseY + 1, baseZ - 5, 3, 2, 3, false);
    this.createACUnit(10, baseY + 1, baseZ + 5, 2.5, 1, 2);

    this.createArrow(0, baseY + 1.01, baseZ - 15, 0);

    this.checkpoints.push(new THREE.Vector3(0, baseY + 2, baseZ - 15));
  }

  private buildSection4WallRun() {
    const baseY = 1;
    const baseZ = -170;

    this.createRooftop(0, baseY, baseZ, 15, 1, 15);
    this.createArrow(0, baseY + 1.01, baseZ - 4, 0);

    this.createWallRunSurface(-8, baseY + 1, baseZ - 30, 1, 8, 25, new THREE.Vector3(1, 0, 0));

    this.createRooftop(8, baseY + 3, baseZ - 45, 12, 1, 12);
    this.createRedPlatform(2, baseY + 4, baseZ - 42, 2, 0.3, 2);

    this.createWallRunSurface(16, baseY + 4, baseZ - 55, 1, 8, 20, new THREE.Vector3(-1, 0, 0));

    this.createRooftop(-5, baseY + 5, baseZ - 68, 15, 1, 12);

    this.checkpoints.push(new THREE.Vector3(-5, baseY + 7, baseZ - 68));
  }

  private buildSection5Combination() {
    const baseY = 6;
    const baseZ = -210;

    this.createRooftop(0, baseY, baseZ, 20, 1, 15);
    this.createArrow(0, baseY + 1.01, baseZ - 3, 0);

    this.createVentUnit(-5, baseY + 1, baseZ + 2, 2, 1, 2, true);
    this.createVentUnit(5, baseY + 1, baseZ - 2, 2, 1, 2, true);

    this.createRooftop(15, baseY + 2, baseZ - 20, 10, 1, 10);
    this.createSlideObstacle(15, baseY + 3, baseZ - 18, 8, 1.2, 1);

    this.createWallRunSurface(22, baseY + 3, baseZ - 32, 1, 8, 15, new THREE.Vector3(-1, 0, 0));

    this.createRooftop(5, baseY + 5, baseZ - 42, 12, 1, 10);
    this.createVentUnit(2, baseY + 6, baseZ - 40, 2, 1, 2, true);

    this.createRooftop(-10, baseY + 4, baseZ - 55, 14, 1, 10);
    this.createSlideObstacle(-10, baseY + 5, baseZ - 53, 10, 1.3, 1);

    this.createArrow(-10, baseY + 5.01, baseZ - 58, 0);

    this.checkpoints.push(new THREE.Vector3(-10, baseY + 6, baseZ - 55));
  }

  private buildSection6FinalSprint() {
    const baseY = 10;
    const baseZ = -270;

    this.createRooftop(-10, baseY, baseZ, 12, 1, 12);
    this.createArrow(-10, baseY + 1.01, baseZ - 3, Math.PI / 6);

    this.createRooftop(5, baseY + 1, baseZ - 15, 10, 1, 8);

    this.createRooftop(20, baseY + 2, baseZ - 25, 10, 1, 10);

    this.createRooftop(35, baseY + 1, baseZ - 20, 12, 1, 12);
    this.createVentUnit(32, baseY + 2, baseZ - 18, 2, 0.8, 2, true);

    this.createRooftop(50, baseY + 3, baseZ - 30, 15, 1, 15);
    this.createFinishPlatform(50, baseY + 4, baseZ - 32, 6, 0.3, 6);

    this.createFinishArch(50, baseY + 4, baseZ - 32);

    this.finishZone = {
      min: new THREE.Vector3(47, baseY + 3, baseZ - 35),
      max: new THREE.Vector3(53, baseY + 10, baseZ - 29)
    };
  }

  private createRooftop(x: number, y: number, z: number, width: number, height: number, depth: number) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, this.whiteMaterial);
    mesh.position.set(x, y + height / 2, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.scene.add(mesh);

    this.collisionWorld.addPlatform(x, y, z, width, height, depth);

    const edgeGeo = new THREE.BoxGeometry(width + 0.4, 0.15, depth + 0.4);
    const edge = new THREE.Mesh(edgeGeo, this.grayMaterial);
    edge.position.set(x, y + height + 0.075, z);
    edge.receiveShadow = true;
    this.scene.add(edge);
  }

  private createVentUnit(x: number, y: number, z: number, width: number, height: number, depth: number, vaultable: boolean) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, vaultable ? this.redMaterial : this.grayMaterial);
    mesh.position.set(x, y + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    this.collisionWorld.addPlatform(x, y, z, width, height, depth, { isVaultable: vaultable });
  }

  private createACUnit(x: number, y: number, z: number, width: number, height: number, depth: number) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, this.darkMaterial);
    mesh.position.set(x, y + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    this.collisionWorld.addPlatform(x, y, z, width, height, depth);
  }

  private createRailing(x: number, y: number, z: number, _width: number, height: number, length: number, alongZ: boolean) {
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, height, 8);
    const railGeo = alongZ
      ? new THREE.BoxGeometry(0.08, 0.08, length)
      : new THREE.BoxGeometry(length, 0.08, 0.08);

    const numPosts = Math.floor(length / 2);
    for (let i = 0; i <= numPosts; i++) {
      const post = new THREE.Mesh(postGeo, this.grayMaterial);
      if (alongZ) {
        post.position.set(x, y + height / 2, z - length / 2 + i * (length / numPosts));
      } else {
        post.position.set(x - length / 2 + i * (length / numPosts), y + height / 2, z);
      }
      post.castShadow = true;
      this.scene.add(post);
    }

    const rail = new THREE.Mesh(railGeo, this.grayMaterial);
    rail.position.set(x, y + height - 0.04, z);
    rail.castShadow = true;
    this.scene.add(rail);
  }

  private createSlideObstacle(x: number, y: number, z: number, width: number, height: number, depth: number) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, this.redMaterial);
    mesh.position.set(x, y + height / 2 + 0.5, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    this.collisionWorld.addBox({
      min: new THREE.Vector3(x - width / 2, y + 0.5, z - depth / 2),
      max: new THREE.Vector3(x + width / 2, y + height + 0.5, z + depth / 2),
      isSlideUnder: true
    });

    const supportGeo = new THREE.BoxGeometry(0.3, 0.5, 0.3);
    const leftSupport = new THREE.Mesh(supportGeo, this.grayMaterial);
    leftSupport.position.set(x - width / 2 + 0.2, y + 0.25, z);
    leftSupport.castShadow = true;
    this.scene.add(leftSupport);

    const rightSupport = new THREE.Mesh(supportGeo, this.grayMaterial);
    rightSupport.position.set(x + width / 2 - 0.2, y + 0.25, z);
    rightSupport.castShadow = true;
    this.scene.add(rightSupport);
  }

  private createWallRunSurface(x: number, y: number, z: number, width: number, height: number, depth: number, normal: THREE.Vector3) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, this.redMaterial);
    mesh.position.set(x, y + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    this.collisionWorld.addWall(x, y, z, width, height, depth, normal, true);
  }

  private createRedPlatform(x: number, y: number, z: number, width: number, height: number, depth: number) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, this.redMaterial);
    mesh.position.set(x, y + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private createFinishPlatform(x: number, y: number, z: number, width: number, height: number, depth: number) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, this.redMaterial);
    mesh.position.set(x, y + height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private createFinishArch(x: number, y: number, z: number) {
    const poleGeo = new THREE.CylinderGeometry(0.15, 0.15, 5, 8);
    const leftPole = new THREE.Mesh(poleGeo, this.redMaterial);
    leftPole.position.set(x - 3, y + 2.5, z);
    leftPole.castShadow = true;
    this.scene.add(leftPole);

    const rightPole = new THREE.Mesh(poleGeo, this.redMaterial);
    rightPole.position.set(x + 3, y + 2.5, z);
    rightPole.castShadow = true;
    this.scene.add(rightPole);

    const topGeo = new THREE.BoxGeometry(6.3, 0.4, 0.4);
    const top = new THREE.Mesh(topGeo, this.redMaterial);
    top.position.set(x, y + 5.2, z);
    top.castShadow = true;
    this.scene.add(top);

    const bannerGeo = new THREE.PlaneGeometry(5, 1.5);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      side: THREE.DoubleSide,
      emissive: 0xe63946,
      emissiveIntensity: 0.3
    });
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(x, y + 4, z + 0.3);
    this.scene.add(banner);
  }

  private createArrow(x: number, y: number, z: number, rotation: number) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.8);
    shape.lineTo(0.5, 0);
    shape.lineTo(0.2, 0);
    shape.lineTo(0.2, -0.6);
    shape.lineTo(-0.2, -0.6);
    shape.lineTo(-0.2, 0);
    shape.lineTo(-0.5, 0);
    shape.lineTo(0, 0.8);

    const geo = new THREE.ShapeGeometry(shape);
    const mesh = new THREE.Mesh(geo, this.redMaterial);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rotation;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
  }

  getSpawnPoint(): THREE.Vector3 {
    return this.spawnPoint.clone();
  }

  getCheckpoints(): THREE.Vector3[] {
    return this.checkpoints.map(c => c.clone());
  }

  getFinishZone(): { min: THREE.Vector3; max: THREE.Vector3 } {
    return this.finishZone;
  }
}
