import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MaterialKey, MaterialLibrary } from './Materials';
import type { Box, ColliderFlags, CollisionWorld } from './CollisionWorld';

/**
 * Helper that turns simple level-design calls ("a building here, a duct there")
 * into colliders + static geometry. Static geometry is batched per material and
 * merged into one mesh per material at the end, so the whole level costs ~12 draw calls.
 */
export class LevelBuilder {
  private readonly batches = new Map<MaterialKey, THREE.BufferGeometry[]>();
  private readonly noShadowBatches = new Map<MaterialKey, THREE.BufferGeometry[]>();
  readonly meshes: THREE.Mesh[] = [];

  constructor(
    readonly world: CollisionWorld,
    readonly materials: MaterialLibrary,
  ) {}

  /** Adds geometry (already in world space) to a material batch. */
  addGeometry(key: MaterialKey, geometry: THREE.BufferGeometry, castShadow = true): void {
    // Keep attribute sets identical for merging.
    if (!geometry.index) {
      // All our generators are indexed; ensure consistency anyway.
      const count = geometry.getAttribute('position').count;
      const idx: number[] = [];
      for (let i = 0; i < count; i++) idx.push(i);
      geometry.setIndex(idx);
    }
    for (const name of Object.keys(geometry.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') geometry.deleteAttribute(name);
    }
    if (!geometry.getAttribute('uv')) {
      const count = geometry.getAttribute('position').count;
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    const map = castShadow ? this.batches : this.noShadowBatches;
    let list = map.get(key);
    if (!list) {
      list = [];
      map.set(key, list);
    }
    list.push(geometry);
  }

  /** Visual box from min/max corners. */
  visualBox(key: MaterialKey, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, castShadow = true): void {
    const sx = Math.abs(x1 - x0);
    const sy = Math.abs(y1 - y0);
    const sz = Math.abs(z1 - z0);
    if (sx < 1e-4 || sy < 1e-4 || sz < 1e-4) return;
    const g = new THREE.BoxGeometry(sx, sy, sz);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.addGeometry(key, g, castShadow);
  }

  /** Solid box: collider + visual. */
  solid(key: MaterialKey, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, flags: ColliderFlags = {}): Box {
    this.visualBox(key, x0, y0, z0, x1, y1, z1);
    return this.world.addBox(x0, y0, z0, x1, y1, z1, flags);
  }

  /** Collider only (for shapes whose visual is built separately, e.g. round ducts). */
  collider(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, flags: ColliderFlags = {}): Box {
    return this.world.addBox(x0, y0, z0, x1, y1, z1, flags);
  }

  /** Cylinder between two points (any orientation). */
  cylinder(key: MaterialKey, from: THREE.Vector3, to: THREE.Vector3, radius: number, segments = 14, castShadow = true, radiusTop = radius): void {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(radiusTop, radius, len, segments, 1, false);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const m = new THREE.Matrix4().compose(new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    this.addGeometry(key, g, castShadow);
  }

  /** Arbitrary transformed box (rotations allowed, visual only). */
  orientedBox(key: MaterialKey, size: THREE.Vector3, position: THREE.Vector3, rotation: THREE.Euler, castShadow = true): void {
    const g = new THREE.BoxGeometry(size.x, size.y, size.z);
    const m = new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromEuler(rotation), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    this.addGeometry(key, g, castShadow);
  }

  /** Merges every batch into static meshes and adds them to the group. */
  build(group: THREE.Group): void {
    const make = (map: Map<MaterialKey, THREE.BufferGeometry[]>, castShadow: boolean) => {
      for (const [key, list] of map) {
        if (list.length === 0) continue;
        const merged = mergeGeometries(list, false);
        for (const g of list) g.dispose();
        if (!merged) continue;
        merged.computeBoundingSphere();
        merged.computeBoundingBox();
        const mesh = new THREE.Mesh(merged, this.materials[key]);
        mesh.castShadow = castShadow && key !== 'glass';
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        mesh.name = `level-${key}${castShadow ? '' : '-ns'}`;
        group.add(mesh);
        this.meshes.push(mesh);
      }
      map.clear();
    };
    make(this.batches, true);
    make(this.noShadowBatches, false);
  }

  dispose(): void {
    for (const m of this.meshes) {
      m.geometry.dispose();
      m.removeFromParent();
    }
    this.meshes.length = 0;
  }
}

/** Builds a triangular-prism (wedge) geometry for ramps. Indexed, with flat normals. */
export function wedgeGeometry(x0: number, x1: number, z0: number, z1: number, baseY: number, rise: number, axis: 'x' | 'z', dir: 1 | -1): THREE.BufferGeometry {
  // Height function at a corner.
  const h = (x: number, z: number): number => {
    let t = axis === 'x' ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0);
    if (dir < 0) t = 1 - t;
    return baseY + rise * t;
  };
  const corners = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  const positions: number[] = [];
  const indices: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    const i = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const tri = (a: number[], b: number[], c: number[]) => {
    const i = positions.length / 3;
    positions.push(...a, ...b, ...c);
    indices.push(i, i + 1, i + 2);
  };
  const top = corners.map(([x, z]) => [x, h(x, z), z]);
  const bot = corners.map(([x, z]) => [x, baseY, z]);
  // Top surface (counter-clockwise seen from above: x0z1 -> x1z1 -> x1z0 -> x0z0).
  quad(top[3], top[2], top[1], top[0]);
  // Bottom.
  quad(bot[0], bot[1], bot[2], bot[3]);
  // Sides: each side is a quad from bottom to top (degenerate edges collapse to triangles visually).
  const side = (i: number, j: number) => {
    const a = bot[i];
    const b = bot[j];
    const c = top[j];
    const d = top[i];
    const hb = c[1] - b[1];
    const ha = d[1] - a[1];
    if (ha < 1e-4 && hb < 1e-4) return;
    if (ha < 1e-4) tri(a, b, c);
    else if (hb < 1e-4) tri(a, b, d);
    else quad(a, b, c, d);
  };
  side(0, 3);
  side(3, 2);
  side(2, 1);
  side(1, 0);
  // The wedge is convex: orient every triangle so its normal points away from the centroid.
  let cx = 0;
  let cy = 0;
  let cz = 0;
  const n = positions.length / 3;
  for (let i = 0; i < n; i++) {
    cx += positions[i * 3];
    cy += positions[i * 3 + 1];
    cz += positions[i * 3 + 2];
  }
  cx /= n;
  cy /= n;
  cz /= n;
  const pa = new THREE.Vector3();
  const pb = new THREE.Vector3();
  const pc = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  for (let t = 0; t < indices.length; t += 3) {
    pa.fromArray(positions, indices[t] * 3);
    pb.fromArray(positions, indices[t + 1] * 3);
    pc.fromArray(positions, indices[t + 2] * 3);
    e1.subVectors(pb, pa);
    e2.subVectors(pc, pa);
    nrm.crossVectors(e1, e2);
    const mx = (pa.x + pb.x + pc.x) / 3 - cx;
    const my = (pa.y + pb.y + pc.y) / 3 - cy;
    const mz = (pa.z + pb.z + pc.z) / 3 - cz;
    if (nrm.x * mx + nrm.y * my + nrm.z * mz < 0) {
      const tmp = indices[t + 1];
      indices[t + 1] = indices[t + 2];
      indices[t + 2] = tmp;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  // Flat shading: un-index so every face gets its own normals.
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  g.dispose();
  return flat;
}
