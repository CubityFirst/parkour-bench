/**
 * Level geometry batcher.
 *
 * The level is authored as hundreds of small boxes/cylinders. Instead of giving
 * each one its own mesh (hundreds of draw calls) they are merged per
 * (section, material) into a single BufferGeometry, which keeps the whole level
 * at a few dozen draw calls while still allowing per-section frustum culling.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MaterialLibrary, type MaterialKey } from './Materials';
import { CollisionWorld, ColliderFlags } from './CollisionWorld';

export interface SolidOptions {
  /** Register an AABB collider for this box (default true). */
  collide?: boolean;
  /** Extra collider behaviour flags. */
  flags?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Visual-only rotation about Y, in radians (collision keeps the AABB). */
  rotY?: number;
  /** Visual-only rotation about Z or X, used for ramps and tilted panels. */
  rotX?: number;
  rotZ?: number;
  /** Override the world-space texture tiling (metres per repeat). 0 = none. */
  tile?: number;
  /** Separate vertical tiling, for facades whose floors are taller than they are wide. */
  tileY?: number;
}

interface Batch {
  geometries: THREE.BufferGeometry[];
  castShadow: boolean;
  receiveShadow: boolean;
}

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

/** Scales the per-face UVs of a unit box so the map tiles at a fixed world size. */
function tileBoxUVs(geo: THREE.BufferGeometry, sx: number, sy: number, sz: number, tile: number, tileY: number): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z — four vertices each.
  // Each entry is [u span, v span, u divisor, v divisor].
  const spans: [number, number, number, number][] = [
    [sz, sy, tile, tileY], [sz, sy, tile, tileY],
    [sx, sz, tile, tile], [sx, sz, tile, tile],
    [sx, sy, tile, tileY], [sx, sy, tile, tileY],
  ];
  for (let face = 0; face < 6; face++) {
    const [u, v, du, dv] = spans[face];
    const su = Math.max(0.08, u / du);
    const sv = Math.max(0.08, v / dv);
    for (let i = 0; i < 4; i++) {
      const idx = face * 4 + i;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
}

export class LevelBuilder {
  private batches = new Map<string, Batch>();
  private groupName = 'main';
  readonly root = new THREE.Group();
  /** Meshes produced by flush(), kept for disposal. */
  private meshes: THREE.Mesh[] = [];

  private readonly tmpMin = new THREE.Vector3();
  private readonly tmpMax = new THREE.Vector3();
  private readonly matrix = new THREE.Matrix4();
  private readonly quat = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly scaleV = new THREE.Vector3();
  private readonly posV = new THREE.Vector3();

  constructor(
    private readonly lib: MaterialLibrary,
    private readonly collision: CollisionWorld,
  ) {
    this.root.name = 'level';
  }

  /** Start a new batch group — one mesh per material is emitted per group. */
  group(name: string): void {
    this.groupName = name;
  }

  private batch(mat: MaterialKey, opts: SolidOptions): Batch {
    const cast = opts.castShadow !== false;
    const receive = opts.receiveShadow !== false;
    const key = `${this.groupName}|${mat}|${cast ? 1 : 0}${receive ? 1 : 0}`;
    let b = this.batches.get(key);
    if (!b) {
      b = { geometries: [], castShadow: cast, receiveShadow: receive };
      this.batches.set(key, b);
    }
    return b;
  }

  private push(geo: THREE.BufferGeometry, mat: MaterialKey, opts: SolidOptions): void {
    this.batch(mat, opts).geometries.push(geo);
  }

  /** Axis-aligned box given its centre and size. */
  box(
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    mat: MaterialKey,
    opts: SolidOptions = {},
  ): void {
    const geo = UNIT_BOX.clone();
    const tile = opts.tile ?? this.lib.tiles(mat);
    if (tile > 0) tileBoxUVs(geo, sx, sy, sz, tile, opts.tileY ?? tile);

    this.euler.set(opts.rotX ?? 0, opts.rotY ?? 0, opts.rotZ ?? 0);
    this.quat.setFromEuler(this.euler);
    this.matrix.compose(this.posV.set(cx, cy, cz), this.quat, this.scaleV.set(sx, sy, sz));
    geo.applyMatrix4(this.matrix);
    this.push(geo, mat, opts);

    if (opts.collide !== false) {
      this.tmpMin.set(cx - sx / 2, cy - sy / 2, cz - sz / 2);
      this.tmpMax.set(cx + sx / 2, cy + sy / 2, cz + sz / 2);
      this.collision.add(this.tmpMin, this.tmpMax, opts.flags ?? ColliderFlags.None);
    }
  }

  /** Box given its min/max corners — handy for rooftop slabs. */
  boxBetween(
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    mat: MaterialKey,
    opts: SolidOptions = {},
  ): void {
    this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), mat, opts);
  }

  cylinder(
    cx: number, cy: number, cz: number,
    radius: number, height: number,
    mat: MaterialKey,
    opts: SolidOptions & { segments?: number; radiusTop?: number } = {},
  ): void {
    const geo = new THREE.CylinderGeometry(
      opts.radiusTop ?? radius, radius, height, opts.segments ?? 10, 1, false,
    );
    this.euler.set(opts.rotX ?? 0, opts.rotY ?? 0, opts.rotZ ?? 0);
    this.quat.setFromEuler(this.euler);
    this.matrix.compose(this.posV.set(cx, cy, cz), this.quat, this.scaleV.set(1, 1, 1));
    geo.applyMatrix4(this.matrix);
    this.push(geo, mat, opts);

    if (opts.collide === true) {
      // Cylinders only collide when explicitly asked, using their AABB.
      const halfH = Math.abs(Math.cos(opts.rotX ?? 0) * Math.cos(opts.rotZ ?? 0)) * height / 2 + radius * 0.4;
      this.tmpMin.set(cx - radius, cy - halfH, cz - radius);
      this.tmpMax.set(cx + radius, cy + halfH, cz + radius);
      this.collision.add(this.tmpMin, this.tmpMax, opts.flags ?? ColliderFlags.None);
    }
  }

  /** Invisible collision volume (used to block gaps between visual pieces). */
  collider(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, flags = ColliderFlags.None): void {
    this.tmpMin.set(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1));
    this.tmpMax.set(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));
    this.collision.add(this.tmpMin, this.tmpMax, flags);
  }

  /** Merge every batch into meshes and attach them to the builder root. */
  flush(): THREE.Group {
    for (const [key, b] of this.batches) {
      if (b.geometries.length === 0) continue;
      const matKey = key.split('|')[1] as MaterialKey;
      const merged = b.geometries.length === 1
        ? b.geometries[0]
        : mergeGeometries(b.geometries, false);
      if (!merged) continue;
      if (b.geometries.length > 1) for (const g of b.geometries) g.dispose();
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, this.lib.get(matKey));
      mesh.castShadow = b.castShadow;
      mesh.receiveShadow = b.receiveShadow;
      mesh.matrixAutoUpdate = false;
      mesh.name = key;
      this.root.add(mesh);
      this.meshes.push(mesh);
    }
    this.batches.clear();
    return this.root;
  }

  dispose(): void {
    for (const m of this.meshes) m.geometry.dispose();
    this.meshes.length = 0;
    this.root.clear();
  }
}
