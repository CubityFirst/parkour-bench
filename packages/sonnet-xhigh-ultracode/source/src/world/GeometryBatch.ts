/**
 * GeometryBatch - accumulates the level's boxes / cylinders into one merged BufferGeometry
 * per material kind, so the whole level renders in a handful of draw calls.
 *
 * UVs are anchored to WORLD coordinates (1 UV unit = UV_METERS metres) so tiled textures run
 * seamlessly across adjacent boxes and never stretch with box size.
 */
import * as THREE from 'three';
import { UV_METERS } from '../config';
import type { MaterialKind, Materials } from '../types';

/** Which material each face of a box uses. Faces left undefined are not generated at all. */
export interface FaceKinds {
  top?: MaterialKind;
  bottom?: MaterialKind;
  /** Shorthand for the four vertical faces (overridden by px/nx/pz/nz). */
  side?: MaterialKind;
  px?: MaterialKind;
  nx?: MaterialKind;
  pz?: MaterialKind;
  nz?: MaterialKind;
}

interface Bucket {
  pos: number[];
  nrm: number[];
  uv: number[];
  idx: number[];
}

const INV = 1 / UV_METERS;

export class GeometryBatch {
  private readonly buckets = new Map<MaterialKind, Bucket>();
  triangleCount = 0;

  private bucket(kind: MaterialKind): Bucket {
    let b = this.buckets.get(kind);
    if (!b) {
      b = { pos: [], nrm: [], uv: [], idx: [] };
      this.buckets.set(kind, b);
    }
    return b;
  }

  /** Adds one quad (4 vertices, counter-clockwise seen from outside) with world-anchored UVs. */
  private quad(
    kind: MaterialKind,
    n: readonly [number, number, number],
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    c: readonly [number, number, number],
    d: readonly [number, number, number],
    uvAxes: 'zy' | 'xy' | 'xz',
  ): void {
    const bk = this.bucket(kind);
    const base = bk.pos.length / 3;
    for (const p of [a, b, c, d]) {
      bk.pos.push(p[0], p[1], p[2]);
      bk.nrm.push(n[0], n[1], n[2]);
      if (uvAxes === 'zy') bk.uv.push(p[2] * INV, p[1] * INV);
      else if (uvAxes === 'xy') bk.uv.push(p[0] * INV, p[1] * INV);
      else bk.uv.push(p[0] * INV, p[2] * INV);
    }
    bk.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.triangleCount += 2;
  }

  addBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    faces: FaceKinds | MaterialKind,
  ): void {
    const f: FaceKinds = typeof faces === 'string' ? { top: faces, bottom: faces, side: faces } : faces;
    const px = f.px ?? f.side;
    const nx = f.nx ?? f.side;
    const pz = f.pz ?? f.side;
    const nz = f.nz ?? f.side;

    if (px) this.quad(px, [1, 0, 0], [maxX, minY, maxZ], [maxX, minY, minZ], [maxX, maxY, minZ], [maxX, maxY, maxZ], 'zy');
    if (nx) this.quad(nx, [-1, 0, 0], [minX, minY, minZ], [minX, minY, maxZ], [minX, maxY, maxZ], [minX, maxY, minZ], 'zy');
    if (pz) this.quad(pz, [0, 0, 1], [minX, minY, maxZ], [maxX, minY, maxZ], [maxX, maxY, maxZ], [minX, maxY, maxZ], 'xy');
    if (nz) this.quad(nz, [0, 0, -1], [maxX, minY, minZ], [minX, minY, minZ], [minX, maxY, minZ], [maxX, maxY, minZ], 'xy');
    if (f.top) this.quad(f.top, [0, 1, 0], [minX, maxY, maxZ], [maxX, maxY, maxZ], [maxX, maxY, minZ], [minX, maxY, minZ], 'xz');
    if (f.bottom) this.quad(f.bottom, [0, -1, 0], [minX, minY, minZ], [maxX, minY, minZ], [maxX, minY, maxZ], [minX, minY, maxZ], 'xz');
  }

  /**
   * Axis-aligned cylinder (pipes, tanks, fans, antenna masts). `axis` is the cylinder's length
   * axis. Centre (cx,cy,cz), full `length`, with flat caps.
   */
  addCylinder(
    axis: 'x' | 'y' | 'z',
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    length: number,
    kind: MaterialKind,
    segments = 12,
  ): void {
    const bk = this.bucket(kind);
    const half = length / 2;
    // Build in a local frame where the cylinder runs along +Y, then remap to the requested axis.
    const map = (lx: number, ly: number, lz: number): [number, number, number] => {
      if (axis === 'y') return [cx + lx, cy + ly, cz + lz];
      if (axis === 'x') return [cx + ly, cy + lx, cz + lz];
      return [cx + lx, cy + lz, cz + ly];
    };
    const mapN = (lx: number, ly: number, lz: number): [number, number, number] => {
      if (axis === 'y') return [lx, ly, lz];
      if (axis === 'x') return [ly, lx, lz];
      return [lx, lz, ly];
    };

    // side wall
    const baseIdx = bk.pos.length / 3;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const ux = Math.cos(a);
      const uz = Math.sin(a);
      for (const ly of [-half, half]) {
        const p = map(ux * radius, ly, uz * radius);
        const n = mapN(ux, 0, uz);
        bk.pos.push(p[0], p[1], p[2]);
        bk.nrm.push(n[0], n[1], n[2]);
        bk.uv.push(i / segments, (ly + half) * INV);
      }
    }
    // Remapping the local Y axis onto X or Z mirrors the shape, which flips triangle winding.
    const flip = axis !== 'y';
    const tri = (a: number, b: number, c: number) => (flip ? bk.idx.push(a, c, b) : bk.idx.push(a, b, c));
    for (let i = 0; i < segments; i++) {
      const a = baseIdx + i * 2;
      tri(a, a + 1, a + 2);
      tri(a + 1, a + 3, a + 2);
      this.triangleCount += 2;
    }
    // caps
    for (const sign of [-1, 1]) {
      const centre = bk.pos.length / 3;
      const cp = map(0, sign * half, 0);
      const cn = mapN(0, sign, 0);
      bk.pos.push(cp[0], cp[1], cp[2]);
      bk.nrm.push(cn[0], cn[1], cn[2]);
      bk.uv.push(0.5, 0.5);
      for (let i = 0; i <= segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        const p = map(Math.cos(a) * radius, sign * half, Math.sin(a) * radius);
        bk.pos.push(p[0], p[1], p[2]);
        bk.nrm.push(cn[0], cn[1], cn[2]);
        bk.uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
      }
      for (let i = 0; i < segments; i++) {
        if (sign > 0) tri(centre, centre + 2 + i, centre + 1 + i);
        else tri(centre, centre + 1 + i, centre + 2 + i);
        this.triangleCount += 1;
      }
    }
  }

  /** Creates one mesh per material kind (static, shadow casting + receiving). */
  build(materials: Materials): THREE.Group {
    const group = new THREE.Group();
    group.name = 'level-geometry';
    for (const [kind, bk] of this.buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(bk.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
      const vertexCount = bk.pos.length / 3;
      g.setIndex(
        vertexCount > 65535 ? new THREE.Uint32BufferAttribute(bk.idx, 1) : new THREE.Uint16BufferAttribute(bk.idx, 1),
      );
      g.computeBoundingSphere();
      g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, materials.get(kind));
      mesh.name = `level-${kind}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      group.add(mesh);
    }
    return group;
  }

  clear(): void {
    this.buckets.clear();
    this.triangleCount = 0;
  }
}
