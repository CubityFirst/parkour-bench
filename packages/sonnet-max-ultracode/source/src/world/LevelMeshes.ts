/**
 * Turns LevelData into render meshes.
 *
 *  - level.boxes     -> one merged BufferGeometry per (group, material, castShadow, receiveShadow);
 *                       each face goes to the bucket of its own material (top / side / bottom),
 *                       UVs are world metres / tile (see gfxGeometry.ts), skipFaces honoured.
 *  - level.cylinders -> merged per (group, material, castShadow).
 *  - level.props     -> Props.ts (merged per spatial cell and material).
 *
 * All meshes are static (matrixAutoUpdate off), frustum culled with exact bounding spheres, and
 * share the MaterialLibrary materials (the library owns / disposes them, this module only
 * disposes geometries). No vertex-colour ambient occlusion: the shared materials do not use
 * vertex colours and the sun / sky / IBL balance already gives soft contact shading.
 */
import * as THREE from 'three';
import type { LevelData, MaterialId, VisualBox } from '../types';
import { Bucket, radialSegments } from './gfxGeometry';
import type { BoxFace } from './gfxGeometry';
import { DEFAULT_TILE } from './Materials';
import type { MaterialLibrary } from './Materials';
import { buildPropMeshes } from './Props';

export interface BuiltLevel {
  readonly root: THREE.Group;
  /** Animates flags; `time` is seconds since start. */
  update(dt: number, time: number): void;
  dispose(): void;
  /** Informational: number of meshes (draw calls, shadow pass excluded) and triangles. */
  readonly stats: { meshes: number; triangles: number };
}

interface Batch {
  bucket: Bucket;
  group: string;
  material: MaterialId;
  cast: boolean;
  receive: boolean;
}

const FACES: readonly BoxFace[] = ['PX', 'NX', 'PY', 'NY', 'PZ', 'NZ'];
const FACE_MASK: Readonly<Record<BoxFace, number>> = { PX: 1, NX: 2, PY: 4, NY: 8, PZ: 16, NZ: 32 };

export function buildLevelMeshes(level: LevelData, materials: MaterialLibrary): BuiltLevel {
  const root = new THREE.Group();
  root.name = 'level';
  const batches = new Map<string, Batch>();

  const batch = (group: string, material: MaterialId, cast: boolean, receive: boolean): Bucket => {
    const key = `${group}|${material}|${cast ? 1 : 0}${receive ? 1 : 0}`;
    let b = batches.get(key);
    if (!b) {
      b = { bucket: new Bucket(), group, material, cast, receive };
      batches.set(key, b);
    }
    return b.bucket;
  };

  for (const box of level.boxes as readonly VisualBox[]) {
    const x0 = Math.min(box.minX, box.maxX);
    const x1 = Math.max(box.minX, box.maxX);
    const y0 = Math.min(box.minY, box.maxY);
    const y1 = Math.max(box.minY, box.maxY);
    const z0 = Math.min(box.minZ, box.maxZ);
    const z1 = Math.max(box.minZ, box.maxZ);
    if (x1 - x0 < 1e-6 || y1 - y0 < 1e-6 || z1 - z0 < 1e-6) continue;
    const cast = box.castShadow !== false;
    const receive = box.receiveShadow !== false;
    const skip = box.skipFaces ?? 0;
    for (const face of FACES) {
      if ((skip & FACE_MASK[face]) !== 0) continue;
      const mat: MaterialId = face === 'PY' ? box.top : face === 'NY' ? (box.bottom ?? box.side) : box.side;
      const tile = box.tile && box.tile > 0 ? box.tile : DEFAULT_TILE[mat];
      batch(box.group, mat, cast, receive).boxFace(face, x0, y0, z0, x1, y1, z1, tile);
    }
  }

  for (const cyl of level.cylinders) {
    if (cyl.radius <= 0 || cyl.length <= 0) continue;
    batch(cyl.group, cyl.material, cyl.castShadow !== false, true).frustum(
      cyl.axis,
      cyl.cx,
      cyl.cy,
      cyl.cz,
      cyl.radius,
      cyl.radius,
      cyl.length,
      radialSegments(cyl.radius),
      DEFAULT_TILE[cyl.material],
      true,
      true,
    );
  }

  const geometries: THREE.BufferGeometry[] = [];
  let meshes = 0;
  let triangles = 0;
  for (const b of batches.values()) {
    const g = b.bucket.toGeometry();
    if (!g) continue;
    geometries.push(g);
    const mesh = new THREE.Mesh(g, materials.get(b.material));
    mesh.name = `${b.group}:${b.material}`;
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    mesh.matrixAutoUpdate = false; // static: identity matrix, never recomputed
    root.add(mesh);
    meshes++;
    triangles += b.bucket.triangleCount;
  }

  const props = buildPropMeshes(level.props, materials);
  root.add(props.root);
  meshes += props.stats.meshes;
  triangles += props.stats.triangles;

  return {
    root,
    stats: { meshes, triangles },
    update(dt: number, time: number): void {
      props.update(dt, time);
    },
    dispose(): void {
      props.dispose();
      root.removeFromParent();
      for (const g of geometries) g.dispose();
    },
  };
}
