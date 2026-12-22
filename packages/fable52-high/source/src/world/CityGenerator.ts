import * as THREE from 'three';
import { GeometryBatcher } from './GeometryBatcher';
import type { Footprint, Mat } from './LevelData';
import { mulberry, type MaterialSet } from './Materials';

const CELL = 46; // one city block including its street
const BOUNDS = { x0: -470, x1: 680, z0: -820, z1: 470 };

function distanceToFootprints(x0: number, z0: number, x1: number, z1: number, footprints: readonly Footprint[]): number {
  let best = Infinity;
  for (const f of footprints) {
    const dx = Math.max(f.x0 - x1, x0 - f.x1, 0);
    const dz = Math.max(f.z0 - z1, z0 - f.z1, 0);
    best = Math.min(best, Math.hypot(dx, dz));
  }
  return best;
}

/**
 * Procedural backdrop: a street grid of textured mid-distance buildings, a ring of hazy
 * instanced skyline towers and instanced rooftop plant. None of it is collidable; the
 * playable course is kept clear of it.
 */
export class CityGenerator {
  readonly group = new THREE.Group();
  private readonly disposables: { dispose(): void }[] = [];

  constructor(materials: MaterialSet, footprints: readonly Footprint[]) {
    const rand = mulberry(20260);
    const batcher = new GeometryBatcher();
    const clutter: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    let cx = 0;
    let cz = 0;
    for (const f of footprints) {
      cx += (f.x0 + f.x1) / 2;
      cz += (f.z0 + f.z1) / 2;
    }
    cx /= footprints.length;
    cz /= footprints.length;

    for (let gx = BOUNDS.x0; gx < BOUNDS.x1; gx += CELL) {
      for (let gz = BOUNDS.z0; gz < BOUNDS.z1; gz += CELL) {
        // Blocks sit inside the street grid drawn on the ground texture.
        const lot = CELL - 12;
        const w = lot * (0.68 + rand() * 0.32);
        const d = lot * (0.68 + rand() * 0.32);
        const x0 = gx + 12 + (lot - w) * rand();
        const z0 = gz + 12 + (lot - d) * rand();
        const x1 = x0 + w;
        const z1 = z0 + d;
        const style = rand();
        const tall = rand();
        const tier = rand();
        const extras = rand();

        const gap = distanceToFootprints(x0, z0, x1, z1, footprints);
        if (gap < 9) continue;
        const centreDist = Math.hypot((x0 + x1) / 2 - cx, (z0 + z1) / 2 - cz);
        if (centreDist > 640) continue;

        // Close to the course everything stays below the runner's feet; towers rise further out.
        let height = 20 + rand() * 24;
        if (gap > 70 && tall < 0.2) height = 72 + rand() * 96;
        else if (gap > 34 && tall < 0.45) height = 44 + rand() * 20;
        if (gap < 34) height = Math.min(height, 40);

        const mat: Mat = style < 0.58 ? 'facade' : style < 0.9 ? 'glass' : 'concrete';
        batcher.addBox({ x0, x1, z0, z1, y0: 0, y1: height - 0.8, mat });
        batcher.addBox({ x0: x0 - 0.3, x1: x1 + 0.3, z0: z0 - 0.3, z1: z1 + 0.3, y0: height - 0.8, y1: height, mat: 'concrete', topMat: 'roof' });

        let roofY = height;
        let rx0 = x0;
        let rx1 = x1;
        let rz0 = z0;
        let rz1 = z1;
        if (tier < 0.36 && height > 30) {
          // Stepped-back upper tier
          const inset = 3 + rand() * 4;
          const extra = 6 + rand() * (height > 70 ? 34 : 12);
          rx0 = x0 + inset;
          rx1 = x1 - inset;
          rz0 = z0 + inset;
          rz1 = z1 - inset;
          batcher.addBox({ x0: rx0, x1: rx1, z0: rz0, z1: rz1, y0: height, y1: height + extra - 0.6, mat });
          batcher.addBox({ x0: rx0 - 0.2, x1: rx1 + 0.2, z0: rz0 - 0.2, z1: rz1 + 0.2, y0: height + extra - 0.6, y1: height + extra, mat: 'concrete', topMat: 'roof' });
          roofY = height + extra;
        }

        // Rooftop plant (instanced)
        const count = 1 + Math.floor(rand() * 4);
        for (let i = 0; i < count; i++) {
          const sx = 2 + rand() * 4;
          const sz = 2 + rand() * 4;
          const sy = 1 + rand() * 1.8;
          const px = rx0 + 1.5 + rand() * Math.max(1, rx1 - rx0 - 3 - sx) + sx / 2;
          const pz = rz0 + 1.5 + rand() * Math.max(1, rz1 - rz0 - 3 - sz) + sz / 2;
          clutter.push({ x: px, y: roofY + sy / 2, z: pz, sx, sy, sz });
        }
        if (extras < 0.09 && gap > 20) {
          // The occasional red roof structure echoes the course in the distance.
          const px = (rx0 + rx1) / 2;
          const pz = (rz0 + rz1) / 2;
          batcher.addBox({ x0: px - 1.6, x1: px + 1.6, z0: pz - 1.6, z1: pz + 1.6, y0: roofY, y1: roofY + 3.2, mat: 'red' });
        } else if (extras > 0.9) {
          const px = rx0 + (rx1 - rx0) * 0.3;
          const pz = rz0 + (rz1 - rz0) * 0.6;
          batcher.addCylinder({ x: px, y: roofY + 5, z: pz, radius: 0.12, length: 10, axis: 'y', mat: 'metal' });
        }
      }
    }

    for (const mesh of batcher.build(materials, true)) {
      this.group.add(mesh);
      this.disposables.push(mesh.geometry);
    }

    // ---- Rooftop plant: one instanced draw call
    const unit = new THREE.BoxGeometry(1, 1, 1);
    this.disposables.push(unit);
    const clutterMat = new THREE.MeshLambertMaterial({ color: 0xdfe3e8 });
    this.disposables.push(clutterMat);
    const clutterMesh = new THREE.InstancedMesh(unit, clutterMat, clutter.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    clutter.forEach((c, i) => {
      m.compose(p.set(c.x, c.y, c.z), q, s.set(c.sx, c.sy, c.sz));
      clutterMesh.setMatrixAt(i, m);
    });
    clutterMesh.instanceMatrix.needsUpdate = true;
    clutterMesh.castShadow = false;
    clutterMesh.receiveShadow = false;
    clutterMesh.matrixAutoUpdate = false;
    this.group.add(clutterMesh);

    // ---- Far skyline: instanced towers that dissolve into the haze
    const towerMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.disposables.push(towerMat);
    const towerCount = 190;
    const towers = new THREE.InstancedMesh(unit, towerMat, towerCount);
    const color = new THREE.Color();
    const pale = new THREE.Color(0xf3f6f9);
    const blue = new THREE.Color(0x8fb9e2);
    for (let i = 0; i < towerCount; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 660 + rand() * 520;
      const w = 30 + rand() * 46;
      const d = 30 + rand() * 46;
      const h = 70 + Math.pow(rand(), 1.7) * 250;
      m.compose(p.set(cx + Math.cos(angle) * radius, h / 2, cz + Math.sin(angle) * radius), q, s.set(w, h, d));
      towers.setMatrixAt(i, m);
      color.copy(pale).lerp(blue, rand() * 0.75);
      towers.setColorAt(i, color);
    }
    towers.instanceMatrix.needsUpdate = true;
    if (towers.instanceColor) towers.instanceColor.needsUpdate = true;
    towers.matrixAutoUpdate = false;
    towers.frustumCulled = false;
    this.group.add(towers);

    // ---- Streets far below
    const groundGeo = new THREE.PlaneGeometry(4200, 4200);
    groundGeo.rotateX(-Math.PI / 2);
    // World-space UVs so the texture's street grid lines up with the generated blocks.
    const uv = groundGeo.attributes.uv;
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (pos.getX(i) - BOUNDS.x0) / CELL, -(pos.getZ(i) - BOUNDS.z0) / CELL);
    }
    const ground = new THREE.Mesh(groundGeo, materials.streets);
    ground.receiveShadow = false;
    ground.matrixAutoUpdate = false;
    ground.updateMatrix();
    this.group.add(ground);
    this.disposables.push(groundGeo);
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
