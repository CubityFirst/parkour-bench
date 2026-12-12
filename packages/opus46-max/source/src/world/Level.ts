import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointData } from '../game/GameState';

export class Level {
  private scene!: THREE.Scene;
  private col!: CollisionWorld;
  private whiteMat!: THREE.MeshStandardMaterial;
  private redMat!: THREE.MeshStandardMaterial;
  private grayMat!: THREE.MeshStandardMaterial;
  private darkMat!: THREE.MeshStandardMaterial;
  private sideMats!: THREE.Material[];

  build(scene: THREE.Scene, col: CollisionWorld): CheckpointData[] {
    this.scene = scene;
    this.col = col;

    this.whiteMat = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.75 });
    this.redMat = new THREE.MeshStandardMaterial({ color: 0xe8341c, roughness: 0.4 });
    this.grayMat = new THREE.MeshStandardMaterial({ color: 0xb8b8b8, roughness: 0.85 });
    this.darkMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.6, roughness: 0.4 });

    this.sideMats = [
      this.grayMat, this.grayMat,
      this.whiteMat, this.grayMat,
      this.grayMat, this.grayMat,
    ];

    const cp: CheckpointData[] = [];

    // ═══ SECTION 1 — TUTORIAL ═══
    cp.push({ position: new THREE.Vector3(0, 0, 5), yaw: Math.PI });

    this.addPlatform(0, 0, 18, 30, 40);
    this.addDeco(10, 0, -1, 2, 1.8, 2, this.grayMat);
    this.addDeco(-11, 0, 10, 1.5, 2.2, 1.5, this.grayMat);
    this.addDeco(12, 0, 25, 2.5, 1.4, 3, this.grayMat);
    this.addDarkStrip(0, 0, 8, 6, 8);
    this.addDarkStrip(-5, 0, 25, 4, 4);
    this.addRedPipe(8, 0, 20, 12, 'z');

    this.addJumpMarker(0, 0, 37.5, 10);

    this.addPlatform(0, 0, 49.5, 20, 15);
    this.addOverhang(0, 1.1, 50, 16, 1.5, 1.5);
    this.addDeco(-7, 0, 44, 1.5, 1.6, 1.5, this.grayMat);

    cp.push({ position: new THREE.Vector3(0, 0, 54), yaw: Math.PI });
    this.addCheckpointMarker(0, 0, 54);
    col.addCheckpoint(-5, 0, 52, 5, 4, 56, 1);

    col.addHint(-4, 0, 3, 4, 3, 10, 'WASD TO MOVE');
    col.addHint(-4, 0, 14, 4, 3, 20, 'HOLD SHIFT TO SPRINT');
    col.addHint(-4, 0, 32, 4, 3, 38, 'SPACE TO JUMP');
    col.addHint(-4, 0, 46, 4, 3, 50, 'CTRL TO SLIDE');

    // ═══ SECTION 2 — ROOFTOP JUMPS ═══
    // Platform A
    this.addPlatform(0, 0, 67, 14, 14);
    this.addJumpMarker(0, 0, 73.5, 8);
    this.addDeco(5, 0, 62, 1.5, 1.4, 1.5, this.grayMat);
    this.addDarkStrip(-3, 0, 67, 3, 5);

    // Platform B (1m higher)
    this.addPlatform(3, 1, 85.5, 12, 11);
    this.addJumpMarker(3, 1, 90.5, 8);
    this.addDeco(-1, 1, 82, 1.2, 1.6, 1.2, this.grayMat);

    // Platform C (0.5m surface)
    this.addPlatform(-1, 0.5, 104, 12, 14);
    this.addJumpMarker(-1, 0.5, 110.5, 8);
    this.addDarkStrip(-4, 0.5, 100, 4, 4);
    this.addRedPipe(-5, 0.5, 104, 10, 'z');

    // Platform D (1.5m surface)
    this.addPlatform(1, 1.5, 124, 14, 14);
    this.addDeco(-4, 1.5, 119, 2, 1.8, 2, this.grayMat);
    this.addDeco(5, 1.5, 128, 1.5, 2.2, 1.5, this.grayMat);

    cp.push({ position: new THREE.Vector3(1, 1.5, 128), yaw: Math.PI });
    this.addCheckpointMarker(1, 1.5, 128);
    col.addCheckpoint(-2, 1.5, 126, 4, 4, 130, 2);

    // ═══ SECTION 3 — SLIDING CHALLENGE ═══
    // Bridge from D
    this.addPlatform(1, 1.5, 134, 8, 6);

    // Long sliding platform
    this.addPlatform(0, 1.5, 165, 14, 56);
    this.addDarkStrip(0, 1.5, 145, 10, 4);
    this.addDarkStrip(0, 1.5, 175, 8, 5);

    col.addHint(-4, 1.5, 148, 4, 3, 153, 'SLIDE UNDER OBSTACLES');

    // Three slide barriers
    this.addOverhang(0, 2.6, 155, 12, 1.4, 1.5);
    this.addOverhang(0, 2.6, 168, 12, 1.4, 1.5);
    this.addOverhang(0, 2.6, 180, 12, 1.4, 1.5);

    // Red strips before each barrier
    this.addJumpMarker(0, 1.5, 153.5, 8);
    this.addJumpMarker(0, 1.5, 166.5, 8);
    this.addJumpMarker(0, 1.5, 178.5, 8);

    cp.push({ position: new THREE.Vector3(0, 1.5, 190), yaw: Math.PI });
    this.addCheckpointMarker(0, 1.5, 190);
    col.addCheckpoint(-3, 1.5, 188, 3, 4, 192, 3);

    // ═══ SECTION 4 — WALL RUN ═══
    // Pre-gap platform
    this.addPlatform(0, 1.5, 201, 14, 10);
    this.addDeco(5, 1.5, 198, 1.5, 1.6, 1.5, this.grayMat);

    col.addHint(-7, 1.5, 199, 7, 4, 205, 'JUMP TOWARD THE RED WALL');

    // Red arrow pointing left on the platform
    this.addBox(-3, 1.5 + 0.025, 204, 3, 0.05, 0.4, this.redMat, false);

    // Wall-run wall (left side)
    this.addWallRunSurface(-6, -1, 203, -5, 12, 223, new THREE.Vector3(1, 0, 0));

    // Landing platform
    this.addPlatform(0, 1.5, 227, 14, 14);
    this.addDeco(5, 1.5, 222, 2, 1.4, 2, this.grayMat);
    this.addDarkStrip(-2, 1.5, 230, 5, 4);

    cp.push({ position: new THREE.Vector3(0, 1.5, 231), yaw: Math.PI });
    this.addCheckpointMarker(0, 1.5, 231);
    col.addCheckpoint(-3, 1.5, 229, 3, 4, 233, 4);

    // ═══ SECTION 5 — PARKOUR COMBINATION ═══
    // Platform E
    this.addPlatform(0, 1.5, 242, 14, 12);
    this.addJumpMarker(0, 1.5, 247.5, 10);
    this.addDarkStrip(3, 1.5, 238, 4, 4);

    // Platform F (1m higher)
    this.addPlatform(0, 2.5, 258, 10, 10);

    col.addHint(-3, 2.5, 254, 3, 4, 257, 'PRESS E TO VAULT');

    // Vault obstacle
    this.addBox(0, 2.5 + 0.55, 258, 8, 1.1, 1, this.redMat, true);

    // Red strip before wall-run
    this.addJumpMarker(0, 2.5, 262.5, 8);

    col.addHint(-3, 2.5, 260, 5, 4, 263, 'WALL RUN ALONG THE RED WALL');

    // Right wall-run wall
    this.addWallRunSurface(5, 0, 261, 6, 12, 276, new THREE.Vector3(-1, 0, 0));

    // Platform G
    this.addPlatform(0, 2, 281, 14, 14);

    // Slide barrier on G
    this.addOverhang(0, 3.1, 285, 12, 1.4, 1.5);
    this.addJumpMarker(0, 2, 283.5, 8);

    cp.push({ position: new THREE.Vector3(0, 2, 289), yaw: Math.PI });
    this.addCheckpointMarker(0, 2, 289);
    col.addCheckpoint(-3, 2, 287, 3, 4, 291, 5);

    // ═══ SECTION 6 — FINAL SPRINT ═══
    // Platform H
    this.addPlatform(0, 2, 296, 12, 8);
    this.addJumpMarker(0, 2, 299.5, 8);

    // Platform I (0.5m lower)
    this.addPlatform(0, 1.5, 308, 10, 8);
    this.addJumpMarker(0, 1.5, 311.5, 8);

    // Platform J (1m higher)
    this.addPlatform(0, 2.5, 322, 10, 10);
    this.addJumpMarker(0, 2.5, 326.5, 8);
    this.addDeco(3, 2.5, 319, 1.2, 1.4, 1.2, this.grayMat);

    // Platform K (finish)
    this.addPlatform(0, 2, 340, 14, 18);
    this.addDarkStrip(0, 2, 335, 8, 6);
    this.addDarkStrip(-3, 2, 345, 4, 4);

    // Finish gate (red arch)
    this.addFinishGate(0, 2, 346);
    col.addFinish(-6, 2, 345, 6, 6, 347);

    return cp;
  }

  private addPlatform(cx: number, surfY: number, cz: number, w: number, d: number) {
    const h = 2;
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, this.sideMats);
    mesh.position.set(cx, surfY - h / 2, cz);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.scene.add(mesh);

    this.col.addSolid(cx - w / 2, surfY - h, cz - d / 2, cx + w / 2, surfY, cz + d / 2);

    // Thin edge lip on two long sides
    const lipH = 0.12;
    const lipW = 0.25;
    const lipGeo = new THREE.BoxGeometry(lipW, lipH, d);
    for (const side of [-1, 1]) {
      const lip = new THREE.Mesh(lipGeo, this.grayMat);
      lip.position.set(cx + side * (w / 2 - lipW / 2), surfY + lipH / 2, cz);
      lip.receiveShadow = true;
      this.scene.add(lip);
    }
  }

  private addBox(cx: number, cy: number, cz: number, w: number, h: number, d: number, mat: THREE.Material, solid: boolean) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    if (solid) {
      this.col.addSolid(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2);
    }
  }

  private addDeco(cx: number, surfY: number, cz: number, w: number, h: number, d: number, mat: THREE.Material) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, surfY + h / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    this.col.addSolid(cx - w / 2, surfY, cz - d / 2, cx + w / 2, surfY + h, cz + d / 2);
  }

  private addJumpMarker(cx: number, surfY: number, cz: number, w: number) {
    const geo = new THREE.BoxGeometry(w, 0.05, 0.6);
    const mesh = new THREE.Mesh(geo, this.redMat);
    mesh.position.set(cx, surfY + 0.025, cz);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private addOverhang(cx: number, bottomY: number, cz: number, w: number, h: number, d: number) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, this.redMat);
    mesh.position.set(cx, bottomY + h / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    this.col.addSolid(cx - w / 2, bottomY, cz - d / 2, cx + w / 2, bottomY + h, cz + d / 2);

    // Support pillars on each side
    const pillarGeo = new THREE.BoxGeometry(0.3, bottomY + h, 0.3);
    for (const sx of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, this.darkMat);
      pillar.position.set(cx + sx * (w / 2 - 0.15), (bottomY + h) / 2, cz);
      pillar.castShadow = true;
      this.scene.add(pillar);
    }
  }

  private addWallRunSurface(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, normal: THREE.Vector3) {
    const w = Math.abs(x2 - x1);
    const h = Math.abs(y2 - y1);
    const d = Math.abs(z2 - z1);
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const cz = (z1 + z2) / 2;

    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, this.redMat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    this.col.addWallRun(
      Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2),
      Math.max(x1, x2), Math.max(y1, y2), Math.max(z1, z2),
      normal,
    );
  }

  private addCheckpointMarker(cx: number, surfY: number, cz: number) {
    // Small red post
    const geo = new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8);
    const mesh = new THREE.Mesh(geo, this.redMat);
    mesh.position.set(cx + 3, surfY + 0.6, cz);
    mesh.castShadow = true;
    this.scene.add(mesh);

    // Light on top
    const lightGeo = new THREE.SphereGeometry(0.15, 8, 6);
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xff4444, emissive: 0xff2222, emissiveIntensity: 0.5 });
    const light = new THREE.Mesh(lightGeo, lightMat);
    light.position.set(cx + 3, surfY + 1.3, cz);
    this.scene.add(light);
  }

  private addDarkStrip(cx: number, surfY: number, cz: number, w: number, d: number) {
    const geo = new THREE.BoxGeometry(w, 0.03, d);
    const mesh = new THREE.Mesh(geo, this.darkMat);
    mesh.position.set(cx, surfY + 0.015, cz);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private addRedPipe(cx: number, surfY: number, cz: number, length: number, axis: 'x' | 'z') {
    const geo = new THREE.CylinderGeometry(0.08, 0.08, length, 8);
    const mesh = new THREE.Mesh(geo, this.redMat);
    mesh.position.set(cx, surfY + 0.5, cz);
    if (axis === 'x') mesh.rotation.z = Math.PI / 2;
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
    mesh.castShadow = true;
    this.scene.add(mesh);
  }

  private addFinishGate(cx: number, surfY: number, cz: number) {
    const pillarW = 0.5;
    const pillarH = 4;
    const gateW = 10;

    const pillarGeo = new THREE.BoxGeometry(pillarW, pillarH, pillarW);
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, this.redMat);
      pillar.position.set(cx + side * (gateW / 2), surfY + pillarH / 2, cz);
      pillar.castShadow = true;
      this.scene.add(pillar);
    }

    const beamGeo = new THREE.BoxGeometry(gateW + pillarW, 0.6, pillarW);
    const beam = new THREE.Mesh(beamGeo, this.redMat);
    beam.position.set(cx, surfY + pillarH, cz);
    beam.castShadow = true;
    this.scene.add(beam);

    // "FINISH" banner (simple plane)
    const bannerGeo = new THREE.PlaneGeometry(gateW - 1, 1.2);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xe8341c,
      emissive: 0xcc2200,
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    });
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(cx, surfY + pillarH - 1.2, cz + 0.3);
    this.scene.add(banner);
  }
}
