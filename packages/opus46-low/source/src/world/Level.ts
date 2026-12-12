import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';

export interface Checkpoint {
  position: THREE.Vector3;
  hint?: string;
}

export class Level {
  scene: THREE.Scene;
  collision: CollisionWorld;
  checkpoints: Checkpoint[] = [];
  finishZone = { min: new THREE.Vector3(), max: new THREE.Vector3() };
  spawnPos = new THREE.Vector3(0, 22, 0);

  private whiteMat: THREE.MeshStandardMaterial;
  private redMat: THREE.MeshStandardMaterial;
  private grayMat: THREE.MeshStandardMaterial;
  private glassMat: THREE.MeshStandardMaterial;
  private darkMat: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene, collision: CollisionWorld) {
    this.scene = scene;
    this.collision = collision;
    this.whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.6 });
    this.redMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.4 });
    this.grayMat = new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.7 });
    this.darkMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.8 });
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x88bbdd, roughness: 0.1, metalness: 0.8, transparent: true, opacity: 0.6 });
  }

  build() {
    this.buildSection1();
    this.buildSection2();
    this.buildSection3();
    this.buildSection4();
    this.buildSection5();
    this.buildSection6();
  }

  private addPlatform(x: number, y: number, z: number, w: number, h: number, d: number, mat?: THREE.MeshStandardMaterial, opts?: { wallRunnable?: boolean; vaultable?: boolean }) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat || this.whiteMat);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.collision.addBox(
      new THREE.Vector3(x - w / 2, y, z - d / 2),
      new THREE.Vector3(x + w / 2, y + h, z + d / 2),
      opts
    );
    return mesh;
  }

  private addRailing(x: number, y: number, z: number, length: number, axis: 'x' | 'z') {
    const postGeo = new THREE.BoxGeometry(0.1, 1.0, 0.1);
    const barGeo = axis === 'x'
      ? new THREE.BoxGeometry(length, 0.08, 0.08)
      : new THREE.BoxGeometry(0.08, 0.08, length);

    const bar = new THREE.Mesh(barGeo, this.grayMat);
    bar.position.set(x, y + 1.0, z);
    bar.castShadow = true;
    this.scene.add(bar);

    const count = Math.max(2, Math.floor(length / 2));
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) - 0.5;
      const post = new THREE.Mesh(postGeo, this.grayMat);
      if (axis === 'x') post.position.set(x + t * length, y + 0.5, z);
      else post.position.set(x, y + 0.5, z + t * length);
      post.castShadow = true;
      this.scene.add(post);
    }
  }

  private addACUnit(x: number, y: number, z: number) {
    this.addPlatform(x, y, z, 1.5, 1.2, 1.5, this.grayMat);
    const fanGeo = new THREE.CircleGeometry(0.4, 12);
    const fan = new THREE.Mesh(fanGeo, this.darkMat);
    fan.position.set(x, y + 1.21, z);
    fan.rotation.x = -Math.PI / 2;
    this.scene.add(fan);
  }

  private addVentDuct(x: number, y: number, z: number, w: number, d: number) {
    this.addPlatform(x, y, z, w, 0.8, d, this.redMat, { vaultable: true });
  }

  private buildSection1() {
    // Starting rooftop
    this.addPlatform(0, 20, 0, 30, 2, 25, this.whiteMat);
    this.spawnPos.set(0, 22.1, 8);

    this.checkpoints.push({ position: new THREE.Vector3(0, 22.1, 8), hint: 'WASD to move · SHIFT to sprint · SPACE to jump' });

    // Decorative AC units
    this.addACUnit(-10, 22, -6);
    this.addACUnit(10, 22, -8);

    // Railing on sides
    this.addRailing(-15, 22, 0, 25, 'z');
    this.addRailing(15, 22, 0, 25, 'z');

    // Small vault obstacle
    this.addVentDuct(0, 22, -2, 6, 1.2);

    // Red arrow on the ground pointing forward
    const arrowGeo = new THREE.BoxGeometry(1.5, 0.05, 3);
    const arrow = new THREE.Mesh(arrowGeo, this.redMat);
    arrow.position.set(0, 22.02, -8);
    arrow.receiveShadow = true;
    this.scene.add(arrow);

    // Gap to section 2 — small practice jump
    this.addPlatform(0, 20, -18, 12, 2, 6, this.whiteMat);
    this.addRailing(6, 22, -18, 6, 'z');
    this.addRailing(-6, 22, -18, 6, 'z');
  }

  private buildSection2() {
    // Rooftop jumps
    const platforms = [
      { x: 0, z: -30, w: 10, d: 8, h: 20 },
      { x: 8, z: -42, w: 8, d: 7, h: 19 },
      { x: 2, z: -55, w: 9, d: 8, h: 21 },
      { x: -6, z: -67, w: 10, d: 7, h: 20.5 },
    ];

    this.checkpoints.push({ position: new THREE.Vector3(0, 22.1, -30) });

    for (const p of platforms) {
      this.addPlatform(p.x, 0, p.z, p.w, p.h, p.d, this.whiteMat);

      // Red edge markers
      const edgeGeo = new THREE.BoxGeometry(p.w, 0.1, 0.3);
      const edge = new THREE.Mesh(edgeGeo, this.redMat);
      edge.position.set(p.x, p.h + 0.05, p.z - p.d / 2 + 0.15);
      edge.receiveShadow = true;
      this.scene.add(edge);
    }

    // Red pipe between rooftops for visual guide
    const pipeGeo = new THREE.CylinderGeometry(0.08, 0.08, 4, 8);
    const pipe = new THREE.Mesh(pipeGeo, this.redMat);
    pipe.position.set(8, 20.5, -38);
    pipe.rotation.z = Math.PI / 2;
    this.scene.add(pipe);
  }

  private buildSection3() {
    // Sliding challenge
    this.addPlatform(-6, 0, -82, 25, 20.5, 20, this.whiteMat);

    this.checkpoints.push({ position: new THREE.Vector3(-6, 20.6, -75), hint: 'CTRL to slide under obstacles' });

    // Low obstacles to slide under (height gap = 1m from floor)
    const slideBarGeo = new THREE.BoxGeometry(8, 0.5, 1.5);
    const supportGeo = new THREE.BoxGeometry(0.3, 2.5, 0.3);

    for (let i = 0; i < 3; i++) {
      const sz = -78 - i * 4;

      // Ceiling bar
      const bar = new THREE.Mesh(slideBarGeo, this.redMat);
      bar.position.set(-6, 21.8, sz);
      bar.castShadow = true;
      this.scene.add(bar);
      this.collision.addBox(
        new THREE.Vector3(-10, 21.55, sz - 0.75),
        new THREE.Vector3(-2, 22.05, sz + 0.75),
        { slideUnder: true }
      );

      // Support posts
      for (const sx of [-9.5, -2.5]) {
        const support = new THREE.Mesh(supportGeo, this.grayMat);
        support.position.set(sx, 21.75, sz);
        support.castShadow = true;
        this.scene.add(support);
      }
    }
  }

  private buildSection4() {
    // Wall run section
    // Platform before the gap
    this.addPlatform(-6, 0, -100, 12, 20.5, 8, this.whiteMat);

    this.checkpoints.push({ position: new THREE.Vector3(-6, 20.6, -98), hint: 'Sprint + jump near the wall to wall-run' });

    // Long wall to run along (right side)
    this.addPlatform(-13, 0, -112, 2, 25, 20, this.redMat, { wallRunnable: true });

    // Landing platform after gap
    this.addPlatform(-6, 0, -122, 12, 20.5, 8, this.whiteMat);

    // Red arrow on wall
    const wallArrowGeo = new THREE.BoxGeometry(0.1, 1, 6);
    const wallArrow = new THREE.Mesh(wallArrowGeo, new THREE.MeshStandardMaterial({ color: 0xff2222, roughness: 0.3, emissive: 0x661111 }));
    wallArrow.position.set(-12, 22, -112);
    this.scene.add(wallArrow);
  }

  private buildSection5() {
    // Parkour combination
    this.addPlatform(-6, 0, -136, 14, 21, 10, this.whiteMat);
    this.checkpoints.push({ position: new THREE.Vector3(-6, 21.1, -133) });

    // Vault obstacle
    this.addVentDuct(-6, 21, -139, 5, 1);

    // Jump to smaller platform
    this.addPlatform(4, 0, -146, 7, 20, 7, this.whiteMat);

    // Red edge marker
    const edgeGeo = new THREE.BoxGeometry(7, 0.1, 0.3);
    const edge = new THREE.Mesh(edgeGeo, this.redMat);
    edge.position.set(4, 20.05, -142.5);
    this.scene.add(edge);

    // Wall for wall-running
    this.addPlatform(10, 0, -156, 2, 25, 16, this.redMat, { wallRunnable: true });

    // Landing
    this.addPlatform(4, 0, -164, 10, 19.5, 8, this.whiteMat);

    // Slide section
    const barGeo = new THREE.BoxGeometry(6, 0.5, 1.2);
    const bar = new THREE.Mesh(barGeo, this.redMat);
    bar.position.set(4, 20.8, -166);
    bar.castShadow = true;
    this.scene.add(bar);
    this.collision.addBox(
      new THREE.Vector3(1, 20.55, -166.6),
      new THREE.Vector3(7, 21.05, -165.4)
    );
  }

  private buildSection6() {
    // Final sprint
    this.addPlatform(4, 0, -178, 10, 19.5, 10, this.whiteMat);
    this.addPlatform(4, 0, -192, 8, 20, 8, this.whiteMat);
    this.addPlatform(4, 0, -206, 12, 19.5, 10, this.whiteMat);

    this.checkpoints.push({ position: new THREE.Vector3(4, 19.6, -175) });

    // Red edges
    for (const z of [-183, -196]) {
      const edgeGeo = new THREE.BoxGeometry(8, 0.1, 0.3);
      const edge = new THREE.Mesh(edgeGeo, this.redMat);
      edge.position.set(4, 20.05, z);
      this.scene.add(edge);
    }

    // Finish platform with red marker
    this.addPlatform(4, 0, -218, 14, 20, 8, this.whiteMat);

    // Red finish gate
    const gatePostGeo = new THREE.BoxGeometry(0.4, 4, 0.4);
    const gateBarGeo = new THREE.BoxGeometry(8, 0.5, 0.4);
    const finishMat = new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0x661111, roughness: 0.3 });

    for (const x of [0, 8]) {
      const post = new THREE.Mesh(gatePostGeo, finishMat);
      post.position.set(x, 22, -218);
      post.castShadow = true;
      this.scene.add(post);
    }

    const gateBar = new THREE.Mesh(gateBarGeo, finishMat);
    gateBar.position.set(4, 24, -218);
    gateBar.castShadow = true;
    this.scene.add(gateBar);

    // Red floor at finish
    const finishFloorGeo = new THREE.BoxGeometry(8, 0.05, 4);
    const finishFloor = new THREE.Mesh(finishFloorGeo, this.redMat);
    finishFloor.position.set(4, 20.03, -218);
    finishFloor.receiveShadow = true;
    this.scene.add(finishFloor);

    this.finishZone.min.set(0, 19, -220);
    this.finishZone.max.set(8, 25, -216);
  }

  isInFinishZone(pos: THREE.Vector3): boolean {
    return pos.x >= this.finishZone.min.x && pos.x <= this.finishZone.max.x &&
           pos.y >= this.finishZone.min.y && pos.y <= this.finishZone.max.y &&
           pos.z >= this.finishZone.min.z && pos.z <= this.finishZone.max.z;
  }

  getCheckpointPos(index: number): THREE.Vector3 {
    return this.checkpoints[Math.min(index, this.checkpoints.length - 1)].position.clone();
  }
}
