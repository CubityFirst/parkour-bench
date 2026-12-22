import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  BoxGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from 'three';
import type { Material, Texture } from 'three';
import {
  FACE_NX,
  FACE_NY,
  FACE_NZ,
  FACE_PX,
  FACE_PY,
  FACE_PZ,
} from './LevelTypes';
import type { Cylinder, Decal, LevelDefinition, MatKey, Piece } from './LevelTypes';
import { chevronTexture, contactTexture, labelAtlas, ringTexture } from './Materials';
import type { MaterialSet, TileSize } from './Materials';
import { Palette } from './Palette';

/** Growable vertex buffers for one merged mesh. */
class Batch {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly uvs: number[] = [];
  readonly colors: number[] = [];
  readonly indices: number[] = [];
  private count = 0;

  constructor(private readonly colorSize: 3 | 4 = 3) {}

  get empty(): boolean {
    return this.count === 0;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, r: number, g: number, b: number, a = 1): number {
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.uvs.push(u, v);
    if (this.colorSize === 4) this.colors.push(r, g, b, a);
    else this.colors.push(r, g, b);
    return this.count++;
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, a, c, d);
  }

  tri(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uvs), 2));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), this.colorSize));
    const Index = this.count > 65535 ? Uint32Array : Uint16Array;
    g.setIndex(new BufferAttribute(new Index(this.indices), 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/**
 * Adds one box. UVs come from world position, so a texture keeps the same
 * scale on every building and lines up across neighbouring pieces. Side
 * faces can darken towards their base for cheap contact shading.
 */
function addBox(batch: Batch, p: Piece, tile: TileSize): void {
  const { x0, y0, z0, x1, y1, z1 } = p;
  const su = 1 / tile[0];
  const sv = 1 / tile[1];
  const lo = 1 - p.ao;
  const f = p.faces;

  if (f & FACE_PX) {
    const a = batch.vertex(x1, y0, z1, 1, 0, 0, -z1 * su, y0 * sv, lo, lo, lo);
    const b = batch.vertex(x1, y0, z0, 1, 0, 0, -z0 * su, y0 * sv, lo, lo, lo);
    const c = batch.vertex(x1, y1, z0, 1, 0, 0, -z0 * su, y1 * sv, 1, 1, 1);
    const d = batch.vertex(x1, y1, z1, 1, 0, 0, -z1 * su, y1 * sv, 1, 1, 1);
    batch.quad(a, b, c, d);
  }
  if (f & FACE_NX) {
    const a = batch.vertex(x0, y0, z0, -1, 0, 0, z0 * su, y0 * sv, lo, lo, lo);
    const b = batch.vertex(x0, y0, z1, -1, 0, 0, z1 * su, y0 * sv, lo, lo, lo);
    const c = batch.vertex(x0, y1, z1, -1, 0, 0, z1 * su, y1 * sv, 1, 1, 1);
    const d = batch.vertex(x0, y1, z0, -1, 0, 0, z0 * su, y1 * sv, 1, 1, 1);
    batch.quad(a, b, c, d);
  }
  if (f & FACE_PY) {
    const a = batch.vertex(x0, y1, z1, 0, 1, 0, x0 * su, -z1 * su, 1, 1, 1);
    const b = batch.vertex(x1, y1, z1, 0, 1, 0, x1 * su, -z1 * su, 1, 1, 1);
    const c = batch.vertex(x1, y1, z0, 0, 1, 0, x1 * su, -z0 * su, 1, 1, 1);
    const d = batch.vertex(x0, y1, z0, 0, 1, 0, x0 * su, -z0 * su, 1, 1, 1);
    batch.quad(a, b, c, d);
  }
  if (f & FACE_NY) {
    const k = lo * 0.9;
    const a = batch.vertex(x0, y0, z0, 0, -1, 0, x0 * su, z0 * su, k, k, k);
    const b = batch.vertex(x1, y0, z0, 0, -1, 0, x1 * su, z0 * su, k, k, k);
    const c = batch.vertex(x1, y0, z1, 0, -1, 0, x1 * su, z1 * su, k, k, k);
    const d = batch.vertex(x0, y0, z1, 0, -1, 0, x0 * su, z1 * su, k, k, k);
    batch.quad(a, b, c, d);
  }
  if (f & FACE_PZ) {
    const a = batch.vertex(x0, y0, z1, 0, 0, 1, x0 * su, y0 * sv, lo, lo, lo);
    const b = batch.vertex(x1, y0, z1, 0, 0, 1, x1 * su, y0 * sv, lo, lo, lo);
    const c = batch.vertex(x1, y1, z1, 0, 0, 1, x1 * su, y1 * sv, 1, 1, 1);
    const d = batch.vertex(x0, y1, z1, 0, 0, 1, x0 * su, y1 * sv, 1, 1, 1);
    batch.quad(a, b, c, d);
  }
  if (f & FACE_NZ) {
    const a = batch.vertex(x1, y0, z0, 0, 0, -1, -x1 * su, y0 * sv, lo, lo, lo);
    const b = batch.vertex(x0, y0, z0, 0, 0, -1, -x0 * su, y0 * sv, lo, lo, lo);
    const c = batch.vertex(x0, y1, z0, 0, 0, -1, -x0 * su, y1 * sv, 1, 1, 1);
    const d = batch.vertex(x1, y1, z0, 0, 0, -1, -x1 * su, y1 * sv, 1, 1, 1);
    batch.quad(a, b, c, d);
  }
}

function addCylinder(batch: Batch, c: Cylinder): void {
  const segments = c.radius > 0.6 ? 20 : 10;
  const half = c.length / 2;
  // Local frame: `axis` is the long direction, u and v span the circle.
  const place = (along: number, cu: number, cv: number): [number, number, number] => {
    if (c.axis === 'y') return [c.x + cu, c.y + along, c.z + cv];
    if (c.axis === 'x') return [c.x + along, c.y + cu, c.z + cv];
    return [c.x + cv, c.y + cu, c.z + along];
  };
  const normal = (cu: number, cv: number): [number, number, number] => {
    if (c.axis === 'y') return [cu, 0, cv];
    if (c.axis === 'x') return [0, cu, cv];
    return [cv, cu, 0];
  };
  const ring: number[][] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const cu = Math.cos(a);
    const cv = Math.sin(a);
    const n = normal(cu, cv);
    const p0 = place(-half, cu * c.radius, cv * c.radius);
    const p1 = place(half, cu * c.radius, cv * c.radius);
    const u = (i / segments) * 4;
    const v0 = batch.vertex(p0[0], p0[1], p0[2], n[0], n[1], n[2], u, 0, 0.86, 0.86, 0.86);
    const v1 = batch.vertex(p1[0], p1[1], p1[2], n[0], n[1], n[2], u, c.length, 1, 1, 1);
    ring.push([v0, v1]);
  }
  for (let i = 0; i < segments; i++) {
    const [a0, a1] = ring[i];
    const [b0, b1] = ring[i + 1];
    // Winding depends on the handedness of the local frame.
    if (c.axis === 'x') batch.quad(a0, b0, b1, a1);
    else batch.quad(a0, a1, b1, b0);
  }
  // End caps.
  for (const end of [-1, 1]) {
    const nAxis: [number, number, number] = c.axis === 'y' ? [0, end, 0] : c.axis === 'x' ? [end, 0, 0] : [0, 0, end];
    const centre = place(end * half, 0, 0);
    const ci = batch.vertex(centre[0], centre[1], centre[2], nAxis[0], nAxis[1], nAxis[2], 0.5, 0.5, 1, 1, 1);
    const rim: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const p = place(end * half, Math.cos(a) * c.radius, Math.sin(a) * c.radius);
      rim.push(batch.vertex(p[0], p[1], p[2], nAxis[0], nAxis[1], nAxis[2], 0.5, 0.5, 1, 1, 1));
    }
    for (let i = 0; i < segments; i++) {
      const flip = c.axis === 'x' ? end < 0 : end > 0;
      if (flip) batch.tri(ci, rim[i + 1], rim[i]);
      else batch.tri(ci, rim[i], rim[i + 1]);
    }
  }
}

function addDecal(batch: Batch, d: Decal, rect: [number, number, number, number]): void {
  const c = new Color(d.color);
  // Normal is U x V.
  let nx = d.uy * d.vz - d.uz * d.vy;
  let ny = d.uz * d.vx - d.ux * d.vz;
  let nz = d.ux * d.vy - d.uy * d.vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  const [u0, v0, u1, v1] = rect;
  const a = batch.vertex(d.cx - d.ux - d.vx, d.cy - d.uy - d.vy, d.cz - d.uz - d.vz, nx, ny, nz, u0, v0, c.r, c.g, c.b, d.opacity);
  const b = batch.vertex(d.cx + d.ux - d.vx, d.cy + d.uy - d.vy, d.cz + d.uz - d.vz, nx, ny, nz, u1, v0, c.r, c.g, c.b, d.opacity);
  const e = batch.vertex(d.cx + d.ux + d.vx, d.cy + d.uy + d.vy, d.cz + d.uz + d.vz, nx, ny, nz, u1, v1, c.r, c.g, c.b, d.opacity);
  const f = batch.vertex(d.cx - d.ux + d.vx, d.cy - d.uy + d.vy, d.cz - d.uz + d.vz, nx, ny, nz, u0, v1, c.r, c.g, c.b, d.opacity);
  batch.quad(a, b, e, f);
}

export interface LevelMeshes {
  group: Group;
  dispose(): void;
}

/**
 * Turns the level description into a handful of merged meshes: one per
 * material (split by whether it casts shadows), one per decal texture, and a
 * single instanced mesh for the far skyline. That keeps the whole city to a
 * couple of dozen draw calls.
 */
export function buildLevelMeshes(
  def: LevelDefinition,
  set: MaterialSet,
  patchFog: (material: Material) => void,
): LevelMeshes {
  const group = new Group();
  group.name = 'level';
  const disposables: Array<{ dispose(): void }> = [];

  for (const m of Object.values(set.materials) as Material[]) patchFog(m);

  // --- Boxes and cylinders -----------------------------------------------------
  const batches = new Map<string, { mat: MatKey; shadow: boolean; batch: Batch }>();
  const batchFor = (mat: MatKey, shadow: boolean): Batch => {
    const key = `${mat}|${shadow ? 1 : 0}`;
    let entry = batches.get(key);
    if (!entry) {
      entry = { mat, shadow, batch: new Batch() };
      batches.set(key, entry);
    }
    return entry.batch;
  };
  for (const p of def.pieces) addBox(batchFor(p.mat, p.shadow), p, set.tiles[p.mat]);
  for (const c of def.cylinders) addCylinder(batchFor(c.mat, true), c);

  for (const { mat, shadow, batch } of batches.values()) {
    if (batch.empty) continue;
    const geometry = batch.build();
    disposables.push(geometry);
    const mesh = new Mesh(geometry, set.materials[mat]);
    mesh.name = `${mat}${shadow ? '' : '-far'}`;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }

  // --- Decals ------------------------------------------------------------------
  const texts = Array.from(new Set(def.decals.filter((d) => d.kind === 'text' && d.text).map((d) => d.text as string)));
  const atlas = labelAtlas(texts);
  const textures: Record<string, Texture> = {
    chevron: chevronTexture(),
    ring: ringTexture(),
    ao: contactTexture(),
    text: atlas.texture,
  };
  const full: [number, number, number, number] = [0, 0, 1, 1];
  const decalBatches = new Map<string, Batch>();
  for (const d of def.decals) {
    const kind = d.kind === 'dash' ? 'chevron' : d.kind;
    let batch = decalBatches.get(kind);
    if (!batch) {
      batch = new Batch(4);
      decalBatches.set(kind, batch);
    }
    const rect = d.kind === 'text' && d.text ? (atlas.rects.get(d.text) ?? full) : full;
    addDecal(batch, d, rect);
  }
  for (const [kind, batch] of decalBatches) {
    if (batch.empty) continue;
    const geometry = batch.build();
    const common = {
      map: textures[kind],
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      side: DoubleSide,
    };
    const material = kind === 'ao' ? new MeshBasicMaterial(common) : new MeshLambertMaterial(common);
    patchFog(material);
    const mesh = new Mesh(geometry, material);
    mesh.name = `decal-${kind}`;
    mesh.receiveShadow = kind !== 'ao';
    mesh.renderOrder = kind === 'ao' ? 1 : 2;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    disposables.push(geometry, material);
  }
  for (const t of Object.values(textures)) disposables.push(t);

  // --- Far skyline: one instanced box ---------------------------------------------
  if (def.skyline.length > 0) {
    const geometry = new BoxGeometry(1, 1, 1);
    geometry.translate(0, 0.5, 0);
    const material = new MeshLambertMaterial({ color: 0xffffff });
    patchFog(material);
    const mesh = new InstancedMesh(geometry, material, def.skyline.length);
    mesh.name = 'skyline';
    const m = new Matrix4();
    const tones = [new Color(0xe9eef0), new Color(Palette.teal).lerp(new Color(0xbfe0e2), 0.45), new Color(0x7d8b9a)];
    const tint = new Color();
    def.skyline.forEach((s, i) => {
      const height = s.top - def.baseY;
      m.makeScale(s.width, height, s.depth);
      m.setPosition(s.x, def.baseY, s.z);
      mesh.setMatrixAt(i, m);
      tint.copy(tones[s.tone]).multiplyScalar(0.9 + ((i * 37) % 17) / 110);
      mesh.setColorAt(i, tint);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    disposables.push(geometry, material);
  }

  return {
    group,
    dispose(): void {
      for (const d of disposables) d.dispose();
    },
  };
}
