/**
 * GeometryBatch - turns many axis-aligned boxes into one BufferGeometry per material.
 *
 * Boxes are emitted with world-space UVs so textures keep a constant texel density no matter how big
 * a building is (no stretched windows). The bottom face is never emitted. A whole level therefore
 * renders in a handful of draw calls.
 */
import * as THREE from 'three';
import type { MatKey, V3 } from './LevelLayout';

interface Bucket { pos: number[]; nor: number[]; uv: number[]; idx: number[] }

/** Texture tile sizes in metres per material (UV = world metres / tile). */
export const TILE: Record<MatKey, number> = {
  roof: 6, facade: 8, glass: 8, red: 4, trim: 4, dark: 2, redDark: 4,
};

export class GeometryBatch {
  private buckets = new Map<MatKey, Bucket>();

  private bucket(key: MatKey): Bucket {
    let b = this.buckets.get(key);
    if (!b) { b = { pos: [], nor: [], uv: [], idx: [] }; this.buckets.set(key, b); }
    return b;
  }

  addBox(min: V3, max: V3, top: MatKey, side: MatKey): void {
    const [x0, y0, z0] = min, [x1, y1, z1] = max;
    // top (+y): uv = (x, z)
    this.quad(top, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], 'xz');
    // +z face: uv = (x, y)
    this.quad(side, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], 'xy');
    // -z face
    this.quad(side, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], 'xy');
    // +x face: uv = (z, y)
    this.quad(side, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], 'zy');
    // -x face
    this.quad(side, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], 'zy');
  }

  private quad(key: MatKey, a: V3, b: V3, c: V3, d: V3, n: V3, plane: 'xz' | 'xy' | 'zy'): void {
    const bk = this.bucket(key);
    const t = 1 / TILE[key];
    const base = bk.pos.length / 3;
    for (const p of [a, b, c, d]) {
      bk.pos.push(p[0], p[1], p[2]);
      bk.nor.push(n[0], n[1], n[2]);
      if (plane === 'xz') bk.uv.push(p[0] * t, p[2] * t);
      else if (plane === 'xy') bk.uv.push(p[0] * t, p[1] * t);
      else bk.uv.push(p[2] * t, p[1] * t);
    }
    bk.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  /** Build one mesh per material key used. */
  build(
    materials: Record<MatKey, THREE.Material>,
    cast: boolean, receive: boolean,
  ): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const [key, b] of this.buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setIndex(b.idx.length > 65000 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
      g.computeBoundingSphere();
      g.computeBoundingBox();
      const m = new THREE.Mesh(g, materials[key]);
      m.castShadow = cast;
      m.receiveShadow = receive;
      m.matrixAutoUpdate = false;
      meshes.push(m);
    }
    return meshes;
  }
}
