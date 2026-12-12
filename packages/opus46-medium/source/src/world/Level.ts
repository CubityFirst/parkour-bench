import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';

const WHITE = 0xf0f0f0;
const LIGHT_GRAY = 0xd8d8d8;
const DARK_GRAY = 0x888888;
const RED = 0xe63946;
const GLASS = 0x88bbdd;

export class Level {
  collisionWorld = new CollisionWorld();
  checkpoints = new CheckpointSystem();
  startPosition = new THREE.Vector3(0, 22, 0);

  private whiteMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.85 });
  private grayMat = new THREE.MeshStandardMaterial({ color: LIGHT_GRAY, roughness: 0.9 });
  private darkMat = new THREE.MeshStandardMaterial({ color: DARK_GRAY, roughness: 0.7 });
  private redMat = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.6 });
  private glassMat = new THREE.MeshStandardMaterial({ color: GLASS, roughness: 0.1, metalness: 0.8, transparent: true, opacity: 0.7 });

  build(scene: THREE.Scene) {
    this.buildSection1_Tutorial(scene);
    this.buildSection2_RooftopJumps(scene);
    this.buildSection3_Sliding(scene);
    this.buildSection4_WallRun(scene);
    this.buildSection5_Combination(scene);
    this.buildSection6_FinalSprint(scene);
  }

  private addPlatform(
    scene: THREE.Scene,
    x: number, y: number, z: number,
    w: number, h: number, d: number,
    mat: THREE.MeshStandardMaterial,
    opts?: { wallRunnable?: boolean; vaultable?: boolean; slideUnder?: boolean; noCollision?: boolean }
  ): THREE.Mesh {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (!opts?.noCollision) {
      mesh.updateMatrixWorld(true);
      this.collisionWorld.addFromMesh(mesh, opts);
    }
    return mesh;
  }

  private addRailing(scene: THREE.Scene, x: number, y: number, z: number, length: number, axis: 'x' | 'z') {
    const railGeo = new THREE.CylinderGeometry(0.04, 0.04, length, 6);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.8, roughness: 0.3 });
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(x, y + 1, z);
    if (axis === 'x') rail.rotation.z = Math.PI / 2;
    else rail.rotation.x = Math.PI / 2;
    rail.castShadow = true;
    scene.add(rail);

    const postGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 6);
    const count = Math.floor(length / 2);
    for (let i = 0; i <= count; i++) {
      const post = new THREE.Mesh(postGeo, railMat);
      const t = (i / count - 0.5) * length;
      if (axis === 'x') post.position.set(x + t, y + 0.5, z);
      else post.position.set(x, y + 0.5, z + t);
      post.castShadow = true;
      scene.add(post);
    }
  }

  private addACUnit(scene: THREE.Scene, x: number, y: number, z: number) {
    this.addPlatform(scene, x, y, z, 1.5, 1.2, 1.5, this.darkMat);
    const fanGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16);
    const fanMat = new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.5 });
    const fan = new THREE.Mesh(fanGeo, fanMat);
    fan.position.set(x, y + 1.25, z);
    scene.add(fan);
  }

  private addVent(scene: THREE.Scene, x: number, y: number, z: number, w: number, d: number) {
    this.addPlatform(scene, x, y, z, w, 0.6, d, this.redMat);
  }

  private buildSection1_Tutorial(scene: THREE.Scene) {
    // Large starting rooftop
    this.addPlatform(scene, 0, 20, 0, 24, 2, 24, this.whiteMat);
    this.startPosition.set(0, 22.1, 8);

    // Checkpoint at start
    this.checkpoints.addCheckpoint(new THREE.Vector3(0, 22.1, 8), scene);

    // Decorative AC units
    this.addACUnit(scene, -8, 22, -6);
    this.addACUnit(scene, 7, 22, -8);

    // Railings on edges
    this.addRailing(scene, 0, 22, -12, 24, 'x');
    this.addRailing(scene, -12, 22, 0, 24, 'z');
    this.addRailing(scene, 12, 22, 0, 24, 'z');

    // Red arrow on ground (directional indicator)
    const arrowGeo = new THREE.BoxGeometry(1.5, 0.05, 3);
    const arrow = new THREE.Mesh(arrowGeo, this.redMat);
    arrow.position.set(0, 22.03, 2);
    scene.add(arrow);

    // Small vault obstacle
    this.addPlatform(scene, 0, 22, -2, 4, 0.8, 0.6, this.redMat, { vaultable: true });

    // Short gap to next platform (easy jump)
    this.addPlatform(scene, 0, 20, -16, 10, 2, 6, this.whiteMat);

    // Red edge markers
    this.addPlatform(scene, 0, 22, -13.5, 2, 0.1, 0.3, this.redMat, { noCollision: true });

    // Hint text position is at start
  }

  private buildSection2_RooftopJumps(scene: THREE.Scene) {
    const baseY = 20;

    // Checkpoint
    this.checkpoints.addCheckpoint(new THREE.Vector3(0, baseY + 2.1, -19), scene);

    // Platform 2a - medium
    this.addPlatform(scene, -4, baseY, -24, 8, 2, 6, this.whiteMat);
    this.addACUnit(scene, -7, baseY + 2, -25);

    // Platform 2b - higher, requires sprint jump
    this.addPlatform(scene, -4, baseY + 1, -34, 7, 2.5, 6, this.grayMat);
    // Red edge marker
    this.addPlatform(scene, -4, baseY + 2, -27.5, 1.5, 0.1, 0.3, this.redMat, { noCollision: true });

    // Platform 2c - same height, longer jump
    this.addPlatform(scene, 2, baseY + 1, -44, 8, 2.5, 6, this.whiteMat);
    this.addPlatform(scene, 2, baseY + 3.5, -37.5, 1.5, 0.1, 0.3, this.redMat, { noCollision: true });
    this.addRailing(scene, 6, baseY + 3.5, -44, 6, 'z');

    // Platform 2d - slight drop
    this.addPlatform(scene, 2, baseY - 1, -54, 10, 2, 8, this.whiteMat);
    this.addACUnit(scene, 6, baseY + 1, -52);

    // Glass building decoration next to route
    this.addPlatform(scene, 14, baseY - 10, -44, 10, 30, 10, this.glassMat, { noCollision: true });
  }

  private buildSection3_Sliding(scene: THREE.Scene) {
    const baseY = 18;

    // Main sliding platform (long)
    this.addPlatform(scene, 2, baseY, -64, 8, 2, 16, this.whiteMat);

    // Checkpoint
    this.checkpoints.addCheckpoint(new THREE.Vector3(2, baseY + 2.1, -59), scene);

    // Low obstacles to slide under (red ducts at ~1.0m height with clearance underneath)
    // Create overhead bars that the player must slide under
    const ductY = baseY + 2;

    // Duct 1
    this.addPlatform(scene, 2, ductY + 0.9, -63, 6, 0.8, 1.2, this.redMat);
    // Legs
    this.addPlatform(scene, -1.5, ductY, -63, 0.3, 0.9, 1.2, this.darkMat);
    this.addPlatform(scene, 5.5, ductY, -63, 0.3, 0.9, 1.2, this.darkMat);

    // Duct 2
    this.addPlatform(scene, 2, ductY + 0.9, -67, 6, 0.8, 1.2, this.redMat);
    this.addPlatform(scene, -1.5, ductY, -67, 0.3, 0.9, 1.2, this.darkMat);
    this.addPlatform(scene, 5.5, ductY, -67, 0.3, 0.9, 1.2, this.darkMat);

    // Duct 3
    this.addPlatform(scene, 2, ductY + 0.9, -71, 6, 0.8, 1.2, this.redMat);
    this.addPlatform(scene, -1.5, ductY, -71, 0.3, 0.9, 1.2, this.darkMat);
    this.addPlatform(scene, 5.5, ductY, -71, 0.3, 0.9, 1.2, this.darkMat);

    // Exit platform
    this.addPlatform(scene, 2, baseY, -78, 8, 2, 4, this.whiteMat);
  }

  private buildSection4_WallRun(scene: THREE.Scene) {
    const baseY = 18;

    // Starting platform for wall run
    this.addPlatform(scene, 2, baseY, -84, 8, 2, 4, this.whiteMat);

    // Checkpoint
    this.checkpoints.addCheckpoint(new THREE.Vector3(2, baseY + 2.1, -84), scene);

    // Big gap - too far to jump normally
    // Wall on the right side for wall running
    this.addPlatform(scene, 8, baseY - 2, -94, 1.5, 12, 18, this.whiteMat, { wallRunnable: true });

    // Red stripe on the wall to indicate wall-run surface
    this.addPlatform(scene, 7.2, baseY + 3, -94, 0.1, 1, 18, this.redMat, { noCollision: true });

    // Landing platform after wall run
    this.addPlatform(scene, 2, baseY, -106, 10, 2, 6, this.whiteMat);
    this.addRailing(scene, -3, baseY + 2, -106, 6, 'z');
  }

  private buildSection5_Combination(scene: THREE.Scene) {
    const baseY = 18;

    // Checkpoint
    this.checkpoints.addCheckpoint(new THREE.Vector3(2, baseY + 2.1, -109), scene);

    // Sprint and jump to next building
    this.addPlatform(scene, -4, baseY + 1, -116, 8, 2.5, 6, this.grayMat);

    // Vault obstacle
    this.addPlatform(scene, -4, baseY + 3.5, -118, 5, 0.9, 0.6, this.redMat, { vaultable: true });

    // Jump to wall-run section
    this.addPlatform(scene, -4, baseY + 1, -126, 6, 2.5, 4, this.whiteMat);

    // Wall on left for wall-run
    this.addPlatform(scene, -9, baseY - 1, -133, 1.5, 10, 14, this.whiteMat, { wallRunnable: true });
    this.addPlatform(scene, -8.2, baseY + 3, -133, 0.1, 1, 14, this.redMat, { noCollision: true });

    // Landing after wall-run
    this.addPlatform(scene, -4, baseY + 1, -142, 8, 2.5, 6, this.whiteMat);

    // Slide under obstacle then jump
    this.addPlatform(scene, -4, baseY + 4.4, -145, 6, 0.8, 1.2, this.redMat);
    this.addPlatform(scene, -7.5, baseY + 3.5, -145, 0.3, 0.9, 1.2, this.darkMat);
    this.addPlatform(scene, -0.5, baseY + 3.5, -145, 0.3, 0.9, 1.2, this.darkMat);

    // Final platform of combination
    this.addPlatform(scene, -4, baseY - 1, -154, 10, 2, 8, this.whiteMat);
    this.addACUnit(scene, -8, baseY + 1, -156);
  }

  private buildSection6_FinalSprint(scene: THREE.Scene) {
    const baseY = 16;

    // Checkpoint
    this.checkpoints.addCheckpoint(new THREE.Vector3(-4, baseY + 3.1, -158), scene);

    // Series of quick platforms
    this.addPlatform(scene, 0, baseY, -164, 6, 2, 5, this.whiteMat);
    this.addPlatform(scene, 0, baseY + 1, -162.5, 1, 0.1, 0.3, this.redMat, { noCollision: true });

    this.addPlatform(scene, -3, baseY - 1, -172, 6, 2, 5, this.grayMat);

    this.addPlatform(scene, 1, baseY - 1, -180, 6, 2, 5, this.whiteMat);

    // Final wide rooftop with finish line
    this.addPlatform(scene, 0, baseY - 2, -192, 16, 2, 14, this.whiteMat);
    this.addACUnit(scene, 6, baseY, -188);
    this.addACUnit(scene, -6, baseY, -196);
    this.addRailing(scene, 0, baseY, -199, 16, 'x');
    this.addRailing(scene, -8, baseY, -192, 14, 'z');
    this.addRailing(scene, 8, baseY, -192, 14, 'z');

    // Finish line
    this.checkpoints.setFinish(new THREE.Vector3(0, baseY, -194), scene);
  }
}
