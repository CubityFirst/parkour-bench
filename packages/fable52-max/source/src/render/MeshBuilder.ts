/**
 * Turns level visuals (boxes, cylinders, decals) into a handful of merged meshes: one
 * per material, plus one for all decals. The whole world is a few dozen draw calls.
 *
 * UVs are generated from world positions so textures run continuously across boxes
 * that touch, and facade textures hang from each building's roof line.
 */
import * as THREE from 'three';
import type { BoxVisual, CylinderVisual, DecalVisual, MaterialId, Visual } from '../world/LevelTypes.ts';
import { decalKey } from './DecalAtlas.ts';
import type { DecalAtlas } from './DecalAtlas.ts';

/** Texture tile size in metres for each material (u, v). */
export type TileSizes = Record<MaterialId, [number, number]>;

class Buffer {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly uvs: number[] = [];
  readonly colors: number[] = [];
  readonly indices: number[] = [];
  readonly colorSize: 3 | 4;

  constructor(colorSize: 3 | 4) {
    this.colorSize = colorSize;
  }

  get vertexCount(): number {
    return this.positions.length / 3;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, r: number, g: number, b: number, a = 1): number {
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.uvs.push(u, v);
    if (this.colorSize === 4) this.colors.push(r, g, b, a);
    else this.colors.push(r, g, b);
    return this.vertexCount - 1;
  }

  /** Two triangles a-b-c, a-c-d; flipped if they face away from the given normal. */
  quadIndices(a: number, b: number, c: number, d: number, nx: number, ny: number, nz: number): void {
    const p = this.positions;
    const ux = p[b * 3] - p[a * 3];
    const uy = p[b * 3 + 1] - p[a * 3 + 1];
    const uz = p[b * 3 + 2] - p[a * 3 + 2];
    const vx = p[c * 3] - p[a * 3];
    const vy = p[c * 3 + 1] - p[a * 3 + 1];
    const vz = p[c * 3 + 2] - p[a * 3 + 2];
    const facing = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz;
    if (facing >= 0) this.indices.push(a, b, c, a, c, d);
    else this.indices.push(a, c, b, a, d, c);
  }

  toGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, this.colorSize));
    g.setIndex(this.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(this.indices, 1) : new THREE.Uint16BufferAttribute(this.indices, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/** Height of the fake ambient-occlusion gradient at the base of props. */
const AO_HEIGHT = 0.55;
const AO_DARK = 0.6;
const UNDERSIDE = 0.72;

export class MeshBuilder {
  private readonly buffers = new Map<MaterialId, Buffer>();
  private readonly tiles: TileSizes;
  private readonly decals: DecalVisual[] = [];

  constructor(tiles: TileSizes) {
    this.tiles = tiles;
  }

  private buffer(mat: MaterialId): Buffer {
    let b = this.buffers.get(mat);
    if (!b) {
      b = new Buffer(3);
      this.buffers.set(mat, b);
    }
    return b;
  }

  add(visuals: Iterable<Visual>): void {
    for (const v of visuals) {
      if (v.kind === 'box') this.addBox(v);
      else if (v.kind === 'cylinder') this.addCylinder(v);
      else this.decals.push(v);
    }
  }

  // --------------------------------------------------------------------------- boxes

  addBox(v: BoxVisual): void {
    const tint = v.tint ?? 1;
    const side = this.buffer(v.mat);
    const [tu, tv] = this.tiles[v.mat];
    const { minX, minY, minZ, maxX, maxY, maxZ } = v;

    // Top.
    {
      const mat = v.topMat ?? v.mat;
      const b = this.buffer(mat);
      const [su, sv] = this.tiles[mat];
      const i0 = b.vertex(minX, maxY, maxZ, 0, 1, 0, minX / su, -maxZ / sv, tint, tint, tint);
      const i1 = b.vertex(maxX, maxY, maxZ, 0, 1, 0, maxX / su, -maxZ / sv, tint, tint, tint);
      const i2 = b.vertex(maxX, maxY, minZ, 0, 1, 0, maxX / su, -minZ / sv, tint, tint, tint);
      const i3 = b.vertex(minX, maxY, minZ, 0, 1, 0, minX / su, -minZ / sv, tint, tint, tint);
      b.quadIndices(i0, i1, i2, i3, 0, 1, 0);
    }
    // Bottom.
    if (!v.noBottom) {
      const c = tint * UNDERSIDE;
      const i0 = side.vertex(minX, minY, minZ, 0, -1, 0, minX / tu, minZ / tv, c, c, c);
      const i1 = side.vertex(maxX, minY, minZ, 0, -1, 0, maxX / tu, minZ / tv, c, c, c);
      const i2 = side.vertex(maxX, minY, maxZ, 0, -1, 0, maxX / tu, maxZ / tv, c, c, c);
      const i3 = side.vertex(minX, minY, maxZ, 0, -1, 0, minX / tu, maxZ / tv, c, c, c);
      side.quadIndices(i0, i1, i2, i3, 0, -1, 0);
    }

    // Sides. (ax, az) -> (bx, bz) runs left to right as seen from outside.
    const vOf = (y: number): number => (v.facade ? (y - maxY) / tv : y / tv);
    const wallFace = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, ua: number, ub: number): void => {
      const strip = (y0: number, y1: number, c0: number, c1: number): void => {
        const i0 = side.vertex(ax, y0, az, nx, 0, nz, ua, vOf(y0), c0, c0, c0);
        const i1 = side.vertex(bx, y0, bz, nx, 0, nz, ub, vOf(y0), c0, c0, c0);
        const i2 = side.vertex(bx, y1, bz, nx, 0, nz, ub, vOf(y1), c1, c1, c1);
        const i3 = side.vertex(ax, y1, az, nx, 0, nz, ua, vOf(y1), c1, c1, c1);
        side.quadIndices(i0, i1, i2, i3, nx, 0, nz);
      };
      if (v.ao) {
        const h = Math.min(AO_HEIGHT, (maxY - minY) * 0.6);
        strip(minY, minY + h, tint * AO_DARK, tint);
        if (maxY - minY - h > 1e-4) strip(minY + h, maxY, tint, tint);
      } else {
        strip(minY, maxY, tint, tint);
      }
    };
    wallFace(minX, maxZ, maxX, maxZ, 0, 1, minX / tu, maxX / tu); // south (+Z)
    wallFace(maxX, minZ, minX, minZ, 0, -1, -maxX / tu, -minX / tu); // north (-Z)
    wallFace(maxX, maxZ, maxX, minZ, 1, 0, -maxZ / tu, -minZ / tu); // east (+X)
    wallFace(minX, minZ, minX, maxZ, -1, 0, minZ / tu, maxZ / tu); // west (-X)
  }

  // ----------------------------------------------------------------------- cylinders

  addCylinder(v: CylinderVisual): void {
    const b = this.buffer(v.mat);
    const [tu, tv] = this.tiles[v.mat];
    const seg = Math.max(5, v.segments ?? 14);
    const half = v.length / 2;
    const r = v.radius;
    // Local frame: `along` is the cylinder axis, (e1, e2) span the cross-section.
    const place = (c: number, s: number, along: number): [number, number, number] => {
      if (v.axis === 'y') return [v.x + c, v.y + along, v.z + s];
      if (v.axis === 'x') return [v.x + along, v.y + c, v.z + s];
      return [v.x + c, v.y + s, v.z + along];
    };
    const dir = (c: number, s: number, along: number): [number, number, number] => {
      if (v.axis === 'y') return [c, along, s];
      if (v.axis === 'x') return [along, c, s];
      return [c, s, along];
    };
    const circumference = Math.PI * 2 * r;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      const n0 = dir(c0, s0, 0);
      const n1 = dir(c1, s1, 0);
      const p00 = place(c0 * r, s0 * r, -half);
      const p10 = place(c1 * r, s1 * r, -half);
      const p11 = place(c1 * r, s1 * r, half);
      const p01 = place(c0 * r, s0 * r, half);
      const u0 = ((i / seg) * circumference) / tu;
      const u1 = (((i + 1) / seg) * circumference) / tu;
      const i0 = b.vertex(p00[0], p00[1], p00[2], n0[0], n0[1], n0[2], u0, 0, 1, 1, 1);
      const i1 = b.vertex(p10[0], p10[1], p10[2], n1[0], n1[1], n1[2], u1, 0, 1, 1, 1);
      const i2 = b.vertex(p11[0], p11[1], p11[2], n1[0], n1[1], n1[2], u1, v.length / tv, 1, 1, 1);
      const i3 = b.vertex(p01[0], p01[1], p01[2], n0[0], n0[1], n0[2], u0, v.length / tv, 1, 1, 1);
      b.quadIndices(i0, i1, i2, i3, n0[0] + n1[0], n0[1] + n1[1], n0[2] + n1[2]);
    }
    if (v.caps !== false) {
      for (const end of [-1, 1]) {
        const n = dir(0, 0, end);
        const centre = place(0, 0, half * end);
        const ic = b.vertex(centre[0], centre[1], centre[2], n[0], n[1], n[2], 0.5, 0.5, 1, 1, 1);
        const ring: number[] = [];
        for (let i = 0; i < seg; i++) {
          const a = (i / seg) * Math.PI * 2;
          const p = place(Math.cos(a) * r, Math.sin(a) * r, half * end);
          ring.push(b.vertex(p[0], p[1], p[2], n[0], n[1], n[2], 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5, 1, 1, 1));
        }
        for (let i = 0; i < seg; i++) {
          // A degenerate quad (centre twice) reuses the winding check.
          b.quadIndices(ic, ring[i], ring[(i + 1) % seg], ic, n[0], n[1], n[2]);
        }
      }
    }
  }

  // --------------------------------------------------------------------------- output

  /** One geometry per material that was used. */
  buildSurfaces(): Map<MaterialId, THREE.BufferGeometry> {
    const out = new Map<MaterialId, THREE.BufferGeometry>();
    for (const [mat, buffer] of this.buffers) {
      if (buffer.vertexCount > 0) out.set(mat, buffer.toGeometry());
    }
    return out;
  }

  /** Keys of every decal design that the atlas has to contain. */
  decalKeys(): string[] {
    return this.decals.map(decalKey);
  }

  /** All decals as one geometry (vertex colour carries tint and opacity). */
  buildDecals(atlas: DecalAtlas): THREE.BufferGeometry {
    const b = new Buffer(4);
    const color = new THREE.Color();
    // Soft shadows first, then pads, then markings, so overlaps blend in a sensible order.
    const layer = (d: DecalVisual): number => (d.decal === 'shadow' ? 0 : d.decal === 'pad' ? 1 : d.decal === 'text' ? 2 : 3);
    const sorted = [...this.decals].sort((p, q) => layer(p) - layer(q));

    for (const d of sorted) {
      const cell = atlas.cell(decalKey(d));
      const fullColour = d.decal === 'poster';
      color.set(fullColour ? '#ffffff' : d.color);
      const alpha = d.opacity ?? 1;

      // Quad frame: U to the viewer's right, V up (or north for floor quads), N outwards.
      let ux = 1, uy = 0, uz = 0, vx = 0, vy = 0, vz = -1, nx = 0, ny = 1, nz = 0;
      if (d.facing === 'south') [ux, uy, uz, vx, vy, vz, nx, ny, nz] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      else if (d.facing === 'north') [ux, uy, uz, vx, vy, vz, nx, ny, nz] = [-1, 0, 0, 0, 1, 0, 0, 0, -1];
      else if (d.facing === 'east') [ux, uy, uz, vx, vy, vz, nx, ny, nz] = [0, 0, -1, 0, 1, 0, 1, 0, 0];
      else if (d.facing === 'west') [ux, uy, uz, vx, vy, vz, nx, ny, nz] = [0, 0, 1, 0, 1, 0, -1, 0, 0];
      // Quarter turns, counter-clockwise as seen by the viewer.
      for (let t = (((d.turns ?? 0) % 4) + 4) % 4; t > 0; t--) {
        [ux, uy, uz, vx, vy, vz] = [vx, vy, vz, -ux, -uy, -uz];
      }

      const at = (s: number, t: number, u: number, v: number): number =>
        b.vertex(
          d.x + ux * s + vx * t,
          d.y + uy * s + vy * t,
          d.z + uz * s + vz * t,
          nx,
          ny,
          nz,
          cell.u0 + (cell.u1 - cell.u0) * u,
          cell.v0 + (cell.v1 - cell.v0) * v,
          color.r,
          color.g,
          color.b,
          alpha,
        );

      if (d.decal === 'shadow') {
        // Nine-patch: a fixed-width soft border around a solid middle.
        const border = Math.min(d.w, d.h) / 2 - 1e-3;
        const soft = Math.max(0.05, Math.min(border, (d.variant ?? 0) > 0 ? (d.variant as number) / 100 : Math.min(d.w, d.h) / 3));
        const xs = [-d.w / 2, -d.w / 2 + soft, d.w / 2 - soft, d.w / 2];
        const ys = [-d.h / 2, -d.h / 2 + soft, d.h / 2 - soft, d.h / 2];
        const ts = [0, 1 / 3, 2 / 3, 1];
        const grid: number[] = [];
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) grid.push(at(xs[i], ys[j], ts[i], ts[j]));
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 3; i++) {
            b.quadIndices(grid[j * 4 + i], grid[j * 4 + i + 1], grid[(j + 1) * 4 + i + 1], grid[(j + 1) * 4 + i], nx, ny, nz);
          }
        }
      } else {
        const i0 = at(-d.w / 2, -d.h / 2, 0, 0);
        const i1 = at(d.w / 2, -d.h / 2, 1, 0);
        const i2 = at(d.w / 2, d.h / 2, 1, 1);
        const i3 = at(-d.w / 2, d.h / 2, 0, 1);
        b.quadIndices(i0, i1, i2, i3, nx, ny, nz);
      }
    }
    return b.toGeometry();
  }
}
