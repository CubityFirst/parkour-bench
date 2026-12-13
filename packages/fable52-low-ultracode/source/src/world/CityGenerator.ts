/**
 * Backdrop city: hundreds of instanced buildings on a street grid around and
 * below the route, a hazy skyscraper skyline further out, and the ground.
 * Purely visual (no colliders); nothing is placed inside the route corridor.
 * Fully deterministic: all randomness comes from a seeded generator.
 */
import * as THREE from 'three';
import { mulberry32, type LevelMaterials } from './Materials';

export interface CityOptions {
  seed: number;
  groundY: number;
  /** Rectangle (XZ) reserved for the playable route and its hand-placed towers. */
  corridor: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Centre of the city ring. */
  centerX: number;
  centerZ: number;
}

interface Lot {
  x: number; z: number; w: number; d: number; h: number;
  glass: boolean;
  r: number; g: number; b: number;
}

const BLOCK = 40; // street grid pitch, matches the ground texture
const NEAR_RADIUS = 500;
const SKYLINE_INNER = 560;
const SKYLINE_OUTER = 1050;

export class CityGenerator {
  readonly group = new THREE.Group();
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor(mats: LevelMaterials, opts: CityOptions) {
    const rng = mulberry32(opts.seed);
    const lots: Lot[] = [];
    const details: { x: number; y: number; z: number; w: number; h: number; d: number; shade: number }[] = [];
    const c = opts.corridor;

    const pushLot = (x: number, z: number, w: number, d: number, h: number, glass: boolean): void => {
      let r: number, g: number, b: number;
      if (glass) {
        const v = 0.78 + rng() * 0.22;
        r = v * (0.86 + rng() * 0.1);
        g = v * (0.93 + rng() * 0.07);
        b = v;
      } else {
        const v = 0.84 + rng() * 0.16;
        const cool = rng() < 0.3 ? 0.05 + rng() * 0.05 : 0;
        r = v - cool;
        g = v - cool * 0.4;
        b = v;
      }
      lots.push({ x, z, w, d, h, glass, r, g, b });
    };

    // ---- near field: one building per city block, lower than the route
    const cols = Math.ceil(NEAR_RADIUS / BLOCK);
    for (let i = -cols; i < cols; i++) {
      for (let k = -cols; k < cols; k++) {
        const bx = opts.centerX + BLOCK * (i + 0.5);
        const bz = opts.centerZ + BLOCK * (k + 0.5);
        // consume the same number of random values per block whatever happens
        const r1 = rng(), r2 = rng(), r3 = rng(), r4 = rng(), r5 = rng(), r6 = rng();
        const dist = Math.hypot(bx - opts.centerX, bz - opts.centerZ);
        if (dist > NEAR_RADIUS) continue;
        if (r1 < 0.1) continue; // open plaza
        const w = 19 + r2 * 8;
        const d = 19 + r3 * 8;
        const x0 = bx - w / 2, x1 = bx + w / 2, z0 = bz - d / 2, z1 = bz + d / 2;
        if (x0 < c.maxX && x1 > c.minX && z0 < c.maxZ && z1 > c.minZ) continue;
        // distance from the corridor decides how tall a block may be
        const dx = Math.max(c.minX - bx, 0, bx - c.maxX);
        const dz = Math.max(c.minZ - bz, 0, bz - c.maxZ);
        const away = Math.hypot(dx, dz);
        let h = 34 + r4 * 46; // roof 62..16 m below the route
        let glass = r5 < 0.2;
        if (away > 70 && r6 < 0.16) {
          h = 105 + r4 * 80; // a tower rising above the route
          glass = r5 < 0.6;
        } else if (away > 160 && r6 < 0.3) {
          h = 90 + r4 * 50;
        }
        pushLot(bx, bz, w, d, h, glass);
        // roof-top plant so the blocks do not read as bare cubes
        const top = opts.groundY + h;
        const shade = 0.8 + r5 * 0.2;
        details.push({ x: bx + (r2 - 0.5) * w * 0.4, y: top, z: bz + (r3 - 0.5) * d * 0.4, w: w * 0.34, h: 2.2 + r6 * 2.5, d: d * 0.3, shade });
        if (r6 > 0.35) {
          details.push({ x: bx - (r3 - 0.5) * w * 0.5, y: top, z: bz - (r2 - 0.5) * d * 0.5, w: 3 + r4 * 3, h: 1.2 + r1 * 1.5, d: 3 + r5 * 3, shade: shade * 0.92 });
        }
        // parapet rim reads as a crisp white edge from above
        details.push({ x: bx, y: top, z: bz, w: w + 0.6, h: 0.5, d: d + 0.6, shade: 1 });
      }
    }

    // ---- far field: tall skyline dissolving into the haze
    const skylineCount = 120;
    for (let i = 0; i < skylineCount; i++) {
      const ang = (i / skylineCount) * Math.PI * 2 + rng() * 0.05;
      const rad = SKYLINE_INNER + rng() * (SKYLINE_OUTER - SKYLINE_INNER);
      const x = opts.centerX + Math.cos(ang) * rad;
      const z = opts.centerZ + Math.sin(ang) * rad;
      const w = 30 + rng() * 34;
      const d = 30 + rng() * 34;
      const h = 150 + rng() * rng() * 260;
      pushLot(x, z, w, d, h, rng() < 0.55);
      if (rng() < 0.5) {
        // stepped crown
        details.push({ x, y: opts.groundY + h, z, w: w * 0.55, h: 14 + rng() * 30, d: d * 0.55, shade: 0.95 });
      }
    }

    // ---- instanced meshes
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0); // base at y = 0 so instances scale upwards
    this.geometries.push(box);

    const white = lots.filter((l) => !l.glass);
    const glass = lots.filter((l) => l.glass);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const col = new THREE.Color();

    const fill = (list: Lot[], material: THREE.Material, name: string): void => {
      if (list.length === 0) return;
      const mesh = new THREE.InstancedMesh(box, material, list.length);
      for (let i = 0; i < list.length; i++) {
        const l = list[i];
        m.compose(p.set(l.x, opts.groundY, l.z), q, s.set(l.w, l.h, l.d));
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, col.setRGB(l.r, l.g, l.b));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.name = name;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    };
    fill(white, mats.cityFacade, 'city-white');
    fill(glass, mats.cityGlass, 'city-glass');

    const detailMesh = new THREE.InstancedMesh(box, mats.cityDetail, details.length);
    for (let i = 0; i < details.length; i++) {
      const dt = details[i];
      m.compose(p.set(dt.x, dt.y, dt.z), q, s.set(dt.w, dt.h, dt.d));
      detailMesh.setMatrixAt(i, m);
      detailMesh.setColorAt(i, col.setRGB(dt.shade, dt.shade, dt.shade * 1.02));
    }
    detailMesh.instanceMatrix.needsUpdate = true;
    if (detailMesh.instanceColor) detailMesh.instanceColor.needsUpdate = true;
    detailMesh.name = 'city-detail';
    detailMesh.castShadow = false;
    detailMesh.receiveShadow = false;
    detailMesh.frustumCulled = false;
    detailMesh.matrixAutoUpdate = false;
    this.group.add(detailMesh);

    // ---- ground with the street grid (texture repeats once per block)
    const groundSize = BLOCK * 100;
    const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize);
    groundGeo.rotateX(-Math.PI / 2);
    this.geometries.push(groundGeo);
    const ground = new THREE.Mesh(groundGeo, mats.ground);
    ground.position.set(opts.centerX, opts.groundY, opts.centerZ);
    ground.name = 'city-ground';
    ground.receiveShadow = false;
    ground.updateMatrix();
    ground.matrixAutoUpdate = false;
    this.group.add(ground);

    this.group.name = 'city';
  }

  dispose(): void {
    for (const child of this.group.children) {
      if (child instanceof THREE.InstancedMesh) child.dispose();
    }
    for (const g of this.geometries) g.dispose();
    this.group.clear();
  }
}
