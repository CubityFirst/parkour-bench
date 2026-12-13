/**
 * Helpers for building the level out of axis-aligned boxes.
 *
 * Every box is appended to a per-material batch, so the whole static level
 * renders in a handful of draw calls. `solid` registers the matching collider
 * at the same time, which keeps visuals and collision in lock-step.
 */
import * as THREE from 'three';
import type { ICollisionWorld } from '../types';
import { MATERIAL_TILE, type LevelMaterials, type MatKey } from './Materials';

/** Street level. Roof tops sit around y = 0, so the city is ~95 m below. */
export const GROUND_Y = -96;

export interface Footprint {
  x0: number; x1: number; z0: number; z1: number;
}

/** Accumulates boxes into one indexed geometry with world-space tiling UVs. */
export class BoxBatch {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];
  private readonly indices: number[] = [];
  private readonly tile: number;

  constructor(tileMetres: number) {
    this.tile = tileMetres;
  }

  get isEmpty(): boolean {
    return this.indices.length === 0;
  }

  private quad(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
    nx: number, ny: number, nz: number,
    shade: number,
  ): void {
    const base = this.positions.length / 3;
    this.positions.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
    const t = 1 / this.tile;
    for (let i = 0; i < 4; i++) {
      const px = this.positions[(base + i) * 3];
      const py = this.positions[(base + i) * 3 + 1];
      const pz = this.positions[(base + i) * 3 + 2];
      this.normals.push(nx, ny, nz);
      this.colors.push(shade, shade, shade);
      // UVs come straight from world coordinates so textures tile at a constant density.
      if (nx !== 0) this.uvs.push(pz * t, py * t);
      else if (ny !== 0) this.uvs.push(px * t, pz * t);
      else this.uvs.push(px * t, py * t);
    }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  add(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, shade = 1): void {
    this.quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0, shade);
    this.quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0, shade);
    this.quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0, shade);
    this.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0, shade);
    this.quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1, shade);
    this.quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1, shade);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.indices), 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

export type Side = '+x' | '-x' | '+z' | '-z';

export class LevelBuilder {
  /** XZ footprints of every building, used to keep filler blocks from overlapping. */
  readonly footprints: Footprint[] = [];
  private readonly world: ICollisionWorld;
  private readonly mats: LevelMaterials;
  private readonly batches = new Map<MatKey, BoxBatch>();

  constructor(world: ICollisionWorld, mats: LevelMaterials) {
    this.world = world;
    this.mats = mats;
  }

  private batch(mat: MatKey): BoxBatch {
    let b = this.batches.get(mat);
    if (!b) {
      b = new BoxBatch(MATERIAL_TILE[mat]);
      this.batches.set(mat, b);
    }
    return b;
  }

  /** Visual-only box (min/max in any order). */
  deco(mat: MatKey, xa: number, ya: number, za: number, xb: number, yb: number, zb: number, shade = 1): void {
    this.batch(mat).add(
      Math.min(xa, xb), Math.min(ya, yb), Math.min(za, zb),
      Math.max(xa, xb), Math.max(ya, yb), Math.max(za, zb), shade,
    );
  }

  /** Collider-only box, for when one collider backs several visual boxes. */
  collider(xa: number, ya: number, za: number, xb: number, yb: number, zb: number, tag: string, wallRun = false): void {
    const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
    const y0 = Math.min(ya, yb), y1 = Math.max(ya, yb);
    const z0 = Math.min(za, zb), z1 = Math.max(za, zb);
    this.world.addBox((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, { tag, wallRun });
  }

  /** Visual box plus an identical collider. */
  solid(
    mat: MatKey, xa: number, ya: number, za: number, xb: number, yb: number, zb: number,
    tag = 'prop', wallRun = false, shade = 1,
  ): void {
    this.deco(mat, xa, ya, za, xb, yb, zb, shade);
    this.collider(xa, ya, za, xb, yb, zb, tag, wallRun);
  }

  /**
   * A whole building from street level up to `top`: facade (or curtain glass)
   * body with a white roof slab, backed by a single collider.
   */
  building(
    x0: number, x1: number, z0: number, z1: number, top: number,
    kind: 'white' | 'glass', tag: string, shade = 1,
  ): void {
    const zMin = Math.min(z0, z1), zMax = Math.max(z0, z1);
    const slab = kind === 'glass' ? 0.5 : 0.6;
    this.deco(kind === 'glass' ? 'glass' : 'facade', x0, GROUND_Y, zMin, x1, top - slab, zMax, shade);
    this.deco(kind === 'glass' ? 'white' : 'roof', x0, top - slab, zMin, x1, top, zMax);
    this.collider(x0, GROUND_Y, zMin, x1, top, zMax, tag);
    this.footprints.push({ x0, x1, z0: zMin, z1: zMax });
  }

  overlapsFootprint(x0: number, x1: number, z0: number, z1: number, margin: number): boolean {
    for (const f of this.footprints) {
      if (x0 < f.x1 + margin && x1 > f.x0 - margin && z0 < f.z1 + margin && z1 > f.z0 - margin) return true;
    }
    return false;
  }

  /** Low parapet lip along a roof's side edge (walkable: below step height). */
  lip(x: number, side: 1 | -1, zA: number, zB: number, top: number): void {
    const xi = x - side * 0.3;
    this.solid('white', x, top, zA, xi, top + 0.25, zB, 'parapet');
  }

  /** Red take-off marking painted on the roof (3 cm thick, not solid). */
  strip(x0: number, x1: number, zEdge: number, top: number, depth = 0.8): void {
    this.deco('red', x0, top, zEdge, x1, top + 0.03, zEdge + depth);
  }

  /** Railing running along X at a fixed z. One thin collider for the whole run. */
  railingX(x0: number, x1: number, z: number, top: number): void {
    this.collider(x0, top, z - 0.05, x1, top + 1.0, z + 0.05, 'railing');
    this.deco('metal', x0, top + 0.94, z - 0.035, x1, top + 1.0, z + 0.035);
    this.deco('metal', x0, top + 0.48, z - 0.02, x1, top + 0.52, z + 0.02);
    const n = Math.max(1, Math.round((x1 - x0) / 1.8));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      this.deco('metal', x - 0.03, top, z - 0.03, x + 0.03, top + 0.94, z + 0.03);
    }
  }

  /** Railing running along Z at a fixed x. */
  railingZ(x: number, z0: number, z1: number, top: number): void {
    const a = Math.min(z0, z1), b = Math.max(z0, z1);
    this.collider(x - 0.05, top, a, x + 0.05, top + 1.0, b, 'railing');
    this.deco('metal', x - 0.035, top + 0.94, a, x + 0.035, top + 1.0, b);
    this.deco('metal', x - 0.02, top + 0.48, a, x + 0.02, top + 0.52, b);
    const n = Math.max(1, Math.round((b - a) / 1.8));
    for (let i = 0; i <= n; i++) {
      const z = a + ((b - a) * i) / n;
      this.deco('metal', x - 0.03, top, z - 0.03, x + 0.03, top + 0.94, z + 0.03);
    }
  }

  /** Air-conditioning unit: metal casing, dark fan grille, small feet. */
  ac(cx: number, cz: number, top: number, w = 2.0, d = 1.5, h = 1.15): void {
    this.solid('metal', cx - w / 2, top + 0.1, cz - d / 2, cx + w / 2, top + h, cz + d / 2, 'ac');
    this.deco('dark', cx - w / 2 + 0.1, top, cz - d / 2 + 0.1, cx + w / 2 - 0.1, top + 0.1, cz + d / 2 - 0.1);
    this.deco('dark', cx - w * 0.3, top + h, cz - d * 0.3, cx + w * 0.3, top + h + 0.05, cz + d * 0.3);
    this.deco('white', cx - w / 2 - 0.02, top + h - 0.18, cz - d / 2 - 0.02, cx + w / 2 + 0.02, top + h - 0.1, cz + d / 2 + 0.02);
  }

  /** Mushroom vent: square shaft with a wider cap. */
  vent(cx: number, cz: number, top: number): void {
    this.solid('metal', cx - 0.3, top, cz - 0.3, cx + 0.3, top + 0.85, cz + 0.3, 'vent');
    this.solid('white', cx - 0.45, top + 0.85, cz - 0.45, cx + 0.45, top + 1.0, cz + 0.45, 'vent');
  }

  /** Flush skylight: low white kerb (walkable) with dark glazing. */
  skylight(cx: number, cz: number, top: number, w: number, d: number): void {
    this.solid('white', cx - w / 2, top, cz - d / 2, cx + w / 2, top + 0.3, cz + d / 2, 'skylight');
    this.deco('dark', cx - w / 2 + 0.18, top + 0.3, cz - d / 2 + 0.18, cx + w / 2 - 0.18, top + 0.33, cz + d / 2 - 0.18);
  }

  /** Thin mast, visual only: always placed on top of huts / plant, out of reach. */
  antenna(cx: number, cz: number, base: number, height: number): void {
    this.deco('metal', cx - 0.04, base, cz - 0.04, cx + 0.04, base + height, cz + 0.04);
    this.deco('metal', cx - 0.35, base + height * 0.72, cz - 0.025, cx + 0.35, base + height * 0.72 + 0.05, cz + 0.025);
    this.deco('red', cx - 0.07, base + height, cz - 0.07, cx + 0.07, base + height + 0.14, cz + 0.07);
  }

  /** Stair-access hut with an overhanging cap, a red door and an antenna. */
  hut(x0: number, x1: number, z0: number, z1: number, top: number, door: Side, h = 2.7): void {
    const zMin = Math.min(z0, z1), zMax = Math.max(z0, z1);
    this.solid('white', x0, top, zMin, x1, top + h, zMax, 'hut');
    this.solid('panel', x0 - 0.15, top + h, zMin - 0.15, x1 + 0.15, top + h + 0.16, zMax + 0.15, 'hut');
    const cx = (x0 + x1) / 2, cz = (zMin + zMax) / 2;
    const p = 0.04; // door stands 4 cm proud of the wall
    if (door === '-x') {
      this.deco('red', x0 - p, top, cz - 0.5, x0, top + 2.05, cz + 0.5);
      this.deco('metal', x0 - p - 0.03, top + 0.95, cz + 0.3, x0 - p, top + 1.05, cz + 0.38);
    } else if (door === '+x') {
      this.deco('red', x1, top, cz - 0.5, x1 + p, top + 2.05, cz + 0.5);
      this.deco('metal', x1 + p, top + 0.95, cz - 0.38, x1 + p + 0.03, top + 1.05, cz - 0.3);
    } else if (door === '-z') {
      this.deco('red', cx - 0.5, top, zMin - p, cx + 0.5, top + 2.05, zMin);
      this.deco('metal', cx + 0.3, top + 0.95, zMin - p - 0.03, cx + 0.38, top + 1.05, zMin - p);
    } else {
      this.deco('red', cx - 0.5, top, zMax, cx + 0.5, top + 2.05, zMax + p);
      this.deco('metal', cx - 0.38, top + 0.95, zMax + p, cx - 0.3, top + 1.05, zMax + p + 0.03);
    }
    this.antenna(x0 + 0.6, zMin + 0.6, top + h + 0.16, 3.6);
  }

  /**
   * A duct that must be slid under: red duct with its underside 1.15 m above
   * the roof, and a grey plant housing stacked on top so it cannot be climbed.
   */
  slideDuct(x0: number, x1: number, z0: number, z1: number, top: number, totalHeight = 3.0): void {
    const zMin = Math.min(z0, z1), zMax = Math.max(z0, z1);
    this.solid('red', x0, top + 1.15, zMin, x1, top + 2.0, zMax, 'duct');
    this.solid('metal', x0, top + 2.0, zMin + 0.1, x1, top + totalHeight, zMax - 0.1, 'ductHousing');
    // flange rings along the duct
    const n = Math.max(1, Math.round((x1 - x0) / 2));
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      this.deco('red', x - 0.06, top + 1.13, zMin - 0.03, x + 0.06, top + 2.02, zMax + 0.03, 0.82);
    }
  }

  /** Turn every batch into one shadow-casting mesh. */
  buildMeshes(): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const [key, batch] of this.batches) {
      if (batch.isEmpty) continue;
      const mesh = new THREE.Mesh(batch.build(), this.mats.batch[key]);
      mesh.name = `level-${key}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      meshes.push(mesh);
    }
    return meshes;
  }
}
