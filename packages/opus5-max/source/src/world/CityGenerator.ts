/**
 * Background skyline.
 *
 * Everything outside the playable block is drawn with three InstancedMeshes
 * (white towers, glass towers, low-rise blocks) — a few thousand buildings for
 * three draw calls, no shadows, no collision.
 */

import * as THREE from 'three';
import { MaterialLibrary } from './Materials';
import { mulberry32 } from '../core/MathUtils';

interface Bucket {
  matrices: THREE.Matrix4[];
  colors: THREE.Color[];
}

export class CityGenerator {
  readonly group = new THREE.Group();
  private readonly meshes: THREE.InstancedMesh[] = [];

  constructor(lib: MaterialLibrary, playArea: THREE.Box3) {
    this.group.name = 'skyline';

    const rnd = mulberry32(90210);
    const buckets: Record<'white' | 'glass' | 'low', Bucket> = {
      white: { matrices: [], colors: [] },
      glass: { matrices: [], colors: [] },
      low: { matrices: [], colors: [] },
    };

    // Keep clear of the level itself (plus a margin so nothing pokes through).
    const keepOut = playArea.clone().expandByVector(new THREE.Vector3(26, 0, 26));
    const centre = new THREE.Vector3();
    playArea.getCenter(centre);

    const CELL = 34;
    const RANGE = 1180;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();

    for (let gx = -RANGE; gx <= RANGE; gx += CELL) {
      for (let gz = -RANGE; gz <= RANGE; gz += CELL) {
        const x = centre.x + gx + (rnd() - 0.5) * CELL * 0.45;
        const z = centre.z + gz + (rnd() - 0.5) * CELL * 0.45;
        const dist = Math.hypot(gx, gz);
        if (dist > RANGE) continue;
        if (x > keepOut.min.x && x < keepOut.max.x && z > keepOut.min.z && z < keepOut.max.z) continue;
        if (rnd() > 0.88) continue;   // occasional empty lot

        const w = 13 + rnd() * 17;
        const d = 13 + rnd() * 17;
        // Heights rise with distance so the horizon reads as a real skyline.
        const near = Math.min(1, dist / RANGE);
        const tall = rnd();
        let h: number;
        let kind: 'white' | 'glass' | 'low';
        if (tall > 0.93) {
          h = 90 + rnd() * 110 * (0.4 + near);
          kind = rnd() > 0.45 ? 'glass' : 'white';
        } else if (tall > 0.55) {
          h = 34 + rnd() * 58 * (0.5 + near);
          kind = rnd() > 0.55 ? 'glass' : 'white';
        } else {
          h = 12 + rnd() * 26;
          kind = 'low';
        }

        pos.set(x, h / 2, z);
        scale.set(w, h, d);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.round(rnd() * 3) * Math.PI * 0.5);
        m.compose(pos, q, scale);
        buckets[kind].matrices.push(m.clone());

        // Per-building tint, drifting bluer with distance so the skyline reads
        // as aerial perspective rather than one flat white mass.
        const blue = 0.1 + near * 0.3;
        const t = 0.6 + rnd() * 0.38;
        const c = kind === 'glass'
          ? new THREE.Color(0.46 + rnd() * 0.26, 0.62 + rnd() * 0.24, 0.84 + rnd() * 0.14)
          : new THREE.Color(t * (1 - blue * 0.4), t * (1 - blue * 0.16), Math.min(1, t * (1 + blue * 0.1)));
        buckets[kind].colors.push(c);
      }
    }

    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mats: Record<string, THREE.Material> = {
      white: lib.get('facade'),
      glass: lib.get('facadeGlass'),
      low: lib.get('concrete'),
    };

    for (const key of ['white', 'glass', 'low'] as const) {
      const bucket = buckets[key];
      if (!bucket.matrices.length) continue;
      const mesh = new THREE.InstancedMesh(geo, mats[key], bucket.matrices.length);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      for (let i = 0; i < bucket.matrices.length; i++) {
        mesh.setMatrixAt(i, bucket.matrices[i]);
        mesh.setColorAt(i, bucket.colors[i]);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.name = `skyline-${key}`;
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
  }

  get instanceCount(): number {
    return this.meshes.reduce((n, m) => n + m.count, 0);
  }

  dispose(): void {
    for (const m of this.meshes) {
      m.geometry.dispose();
      m.dispose();
    }
    this.group.clear();
  }
}
