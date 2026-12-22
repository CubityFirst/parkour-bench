import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Mat, VisualBox, VisualCylinder } from './LevelData';
import { TILE, type MaterialSet } from './Materials';

interface Bucket {
  positions: number[];
  normals: number[];
  uvs: number[];
  indices: number[];
  extra: THREE.BufferGeometry[];
}

/**
 * Merges many boxes and cylinders into one mesh per material. UVs are generated in
 * world space, so every surface tiles its texture at the same real-world scale and
 * the whole static level costs a handful of draw calls.
 */
export class GeometryBatcher {
  private readonly buckets = new Map<string, Bucket>();

  private bucket(key: string): Bucket {
    let b = this.buckets.get(key);
    if (!b) {
      b = { positions: [], normals: [], uvs: [], indices: [], extra: [] };
      this.buckets.set(key, b);
    }
    return b;
  }

  addBox(box: VisualBox): void {
    const { x0, y0, z0, x1, y1, z1 } = box;
    const suffix = box.decal ? ':decal' : '';
    const side = box.mat;
    const top = box.topMat ?? box.mat;
    // Each face: 4 corners counter-clockwise seen from outside, plus its normal.
    this.face(side + suffix, side, [x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1], 1, 0, 0);
    this.face(side + suffix, side, [x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0], -1, 0, 0);
    this.face(side + suffix, side, [x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1], 0, 0, 1);
    this.face(side + suffix, side, [x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0], 0, 0, -1);
    this.face(top + suffix, top, [x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0], 0, 1, 0);
    if (!box.decal && y0 > 0.01) {
      this.face(side + suffix, side, [x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1], 0, -1, 0);
    }
  }

  private face(key: string, mat: Mat, p: number[], nx: number, ny: number, nz: number): void {
    const b = this.bucket(key);
    const base = b.positions.length / 3;
    const [tu, tv] = TILE[mat];
    for (let i = 0; i < 4; i++) {
      const x = p[i * 3];
      const y = p[i * 3 + 1];
      const z = p[i * 3 + 2];
      b.positions.push(x, y, z);
      b.normals.push(nx, ny, nz);
      if (ny !== 0) b.uvs.push(x / tu, z / tu);
      else if (nx !== 0) b.uvs.push(z / tu, y / tv);
      else b.uvs.push(x / tu, y / tv);
    }
    b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  addCylinder(c: VisualCylinder): void {
    const geo = new THREE.CylinderGeometry(c.radius, c.radius, c.length, c.radius > 0.6 ? 22 : 12, 1);
    if (c.axis === 'x') geo.rotateZ(Math.PI / 2);
    else if (c.axis === 'z') geo.rotateX(Math.PI / 2);
    geo.translate(c.x, c.y, c.z);
    this.bucket(c.mat).extra.push(geo);
  }

  /** Builds one mesh per material bucket. */
  build(materials: MaterialSet, castShadow: boolean): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const [key, b] of this.buckets) {
      const isDecal = key.endsWith(':decal');
      const mat = (isDecal ? key.slice(0, -6) : key) as Mat;
      const parts: THREE.BufferGeometry[] = [];
      if (b.positions.length > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
        geo.setIndex(b.indices);
        parts.push(geo);
      }
      parts.push(...b.extra);
      if (parts.length === 0) continue;
      const merged = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
      if (!merged) continue;
      if (parts.length > 1) for (const p of parts) p.dispose();
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, isDecal ? materials.decal[mat] : materials.byName[mat]);
      mesh.castShadow = castShadow && !isDecal;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.name = `batch:${key}`;
      meshes.push(mesh);
    }
    return meshes;
  }
}
