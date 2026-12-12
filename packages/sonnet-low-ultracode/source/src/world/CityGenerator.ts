/**
 * CityGenerator - the background metropolis. Buildings are generated on a street grid around the
 * route (never overlapping it), merged into a few meshes, with rooftop AC units as instanced meshes.
 * The route stays on the "high ground": nearby buildings are lower than the roof they border, tall
 * towers only appear further out, which gives the skyline depth and keeps the route readable.
 */
import * as THREE from 'three';
import { GeometryBatch } from './GeometryBatch';
import { groundTexture, mulberry32 } from './Materials';
import type { Footprint, MatKey } from './LevelLayout';

const CELL = 36;

export class CityGenerator {
  readonly group = new THREE.Group();
  private disposables: { dispose(): void }[] = [];

  constructor(footprints: Footprint[], mats: Record<MatKey, THREE.Material>, renderer: THREE.WebGLRenderer) {
    this.buildGround(renderer);
    this.buildBuildings(footprints, mats);
  }

  private buildGround(renderer: THREE.WebGLRenderer): void {
    const N = 81; // odd so building centres (multiples of CELL) land mid-block
    const size = N * CELL;
    const tex = groundTexture(renderer);
    tex.repeat.set(N, N);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 });
    const geo = new THREE.PlaneGeometry(size, size);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.disposables.push(tex, mat, geo);
  }

  private distanceToRoute(x0: number, x1: number, z0: number, z1: number, fp: Footprint[]): { d: number; top: number } {
    let best = Infinity, top = 0;
    for (const f of fp) {
      const dx = Math.max(f.minX - x1, x0 - f.maxX, 0);
      const dz = Math.max(f.minZ - z1, z0 - f.maxZ, 0);
      const d = Math.hypot(dx, dz);
      if (d < best) { best = d; top = f.top; }
    }
    return { d: best, top };
  }

  private buildBuildings(fp: Footprint[], mats: Record<MatKey, THREE.Material>): void {
    const rnd = mulberry32(2024);
    const batch = new GeometryBatch();
    const acs: { x: number; y: number; z: number; w: number; d: number; h: number }[] = [];

    // grid centres sit on multiples of CELL (ground texture is aligned to that)
    for (let gx = -9; gx <= 9; gx++) {
      for (let gz = -22; gz <= 6; gz++) {
        if (rnd() < 0.08) continue; // an occasional empty plot / plaza
        const w = 20 + rnd() * 10;
        const d = 20 + rnd() * 10;
        const cx = gx * CELL + (rnd() - 0.5) * 3;
        const cz = gz * CELL + (rnd() - 0.5) * 3;
        const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
        const { d: dist, top } = this.distanceToRoute(x0, x1, z0, z1, fp);
        if (dist < 9) continue;
        let h: number;
        if (dist < 55) {
          // close to the route: stay below the roof next to it
          h = 10 + rnd() * Math.max(2, top - 5 - 10);
        } else {
          // beyond: skyline, taller the further out we go
          const far = Math.min(1, (dist - 55) / 220);
          h = 18 + rnd() * (40 + far * 120) + (rnd() < 0.12 ? 40 + far * 80 : 0);
        }
        const glass = rnd() < 0.5;
        batch.addBox([x0, 0, z0], [x1, h, z1], 'roof', glass ? 'glass' : 'facade');
        // stepped crown on taller buildings
        if (h > 60 && rnd() < 0.7) {
          const inset = 3 + rnd() * 3;
          const h2 = h + 8 + rnd() * 24;
          batch.addBox([x0 + inset, h, z0 + inset], [x1 - inset, h2, z1 - inset], 'roof', glass ? 'facade' : 'glass');
        } else if (h < 60) {
          // rooftop clutter on low roofs
          const n = Math.floor(rnd() * 4);
          for (let i = 0; i < n; i++) {
            const aw = 1.6 + rnd() * 1.4, ad = 1.4 + rnd() * 1.2;
            acs.push({
              x: x0 + 2.5 + rnd() * (w - 5), z: z0 + 2.5 + rnd() * (d - 5), y: h,
              w: aw, d: ad, h: 1 + rnd() * 0.9,
            });
          }
        }
      }
    }
    for (const m of batch.build(mats, false, true)) {
      this.group.add(m);
      this.disposables.push(m.geometry);
    }

    if (acs.length) {
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const mat = new THREE.MeshStandardMaterial({ color: 0xe3e8ec, roughness: 0.7 });
      const mesh = new THREE.InstancedMesh(geo, mat, acs.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      acs.forEach((a, i) => {
        m4.compose(new THREE.Vector3(a.x, a.y + a.h / 2, a.z), q, new THREE.Vector3(a.w, a.h, a.d));
        mesh.setMatrixAt(i, m4);
      });
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.disposables.push(geo, mat, mesh);
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.group.removeFromParent();
  }
}
