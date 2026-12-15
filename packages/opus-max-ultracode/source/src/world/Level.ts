/**
 * Builds the playable level from LevelData: one collision world and a handful of
 * merged meshes (one per material + shadow mode), so the whole route costs only
 * ~15 draw calls. Box faces get UVs in world metres (see Materials.ts) so facade
 * windows line up across buildings and textures never stretch.
 */
import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import type { Block, LevelDef } from './LevelData';
import type { MaterialKey, Materials } from './Materials';

class Bucket {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly uvs: number[] = [];
  readonly indices: number[] = [];
  vertexCount = 0;

  constructor(
    readonly material: MaterialKey,
    readonly castShadow: boolean,
  ) {}

  quad(
    p: ReadonlyArray<readonly [number, number, number]>,
    n: readonly [number, number, number],
    uv: ReadonlyArray<readonly [number, number]>,
  ): void {
    const base = this.vertexCount;
    for (let i = 0; i < 4; i++) {
      this.positions.push(p[i][0], p[i][1], p[i][2]);
      this.normals.push(n[0], n[1], n[2]);
      this.uvs.push(uv[i][0], uv[i][1]);
    }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.vertexCount += 4;
  }

  appendGeometry(g: THREE.BufferGeometry): void {
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const base = this.vertexCount;
    for (let i = 0; i < pos.count; i++) {
      this.positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.normals.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      this.uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    const index = g.getIndex();
    if (index) for (let i = 0; i < index.count; i++) this.indices.push(base + index.getX(i));
    else for (let i = 0; i < pos.count; i++) this.indices.push(base + i);
    this.vertexCount += pos.count;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setIndex(this.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(this.indices, 1) : new THREE.Uint16BufferAttribute(this.indices, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/** Emits the faces of an axis-aligned box with world-metre UVs. */
function emitBox(b: Block, side: Bucket, top: Bucket): void {
  const [x0, y0, z0] = b.min;
  const [x1, y1, z1] = b.max;
  // +X face (seen from +X, "right" is -Z).
  side.quad(
    [
      [x1, y0, z1],
      [x1, y0, z0],
      [x1, y1, z0],
      [x1, y1, z1],
    ],
    [1, 0, 0],
    [
      [-z1, y0],
      [-z0, y0],
      [-z0, y1],
      [-z1, y1],
    ],
  );
  // -X face ("right" is +Z).
  side.quad(
    [
      [x0, y0, z0],
      [x0, y0, z1],
      [x0, y1, z1],
      [x0, y1, z0],
    ],
    [-1, 0, 0],
    [
      [z0, y0],
      [z1, y0],
      [z1, y1],
      [z0, y1],
    ],
  );
  // +Z face ("right" is +X).
  side.quad(
    [
      [x0, y0, z1],
      [x1, y0, z1],
      [x1, y1, z1],
      [x0, y1, z1],
    ],
    [0, 0, 1],
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
  );
  // -Z face ("right" is -X).
  side.quad(
    [
      [x1, y0, z0],
      [x0, y0, z0],
      [x0, y1, z0],
      [x1, y1, z0],
    ],
    [0, 0, -1],
    [
      [-x1, y0],
      [-x0, y0],
      [-x0, y1],
      [-x1, y1],
    ],
  );
  // Top.
  top.quad(
    [
      [x0, y1, z1],
      [x1, y1, z1],
      [x1, y1, z0],
      [x0, y1, z0],
    ],
    [0, 1, 0],
    [
      [x0, -z1],
      [x1, -z1],
      [x1, -z0],
      [x0, -z0],
    ],
  );
  // Bottom face, only for blocks built with open: false (floating ducts and beams, overhanging caps).
  if (!b.open) {
    side.quad(
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
      [0, -1, 0],
      [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ],
    );
  }
}

const tmpMatrix = new THREE.Matrix4();
const tmpQuat = new THREE.Quaternion();
const tmpScale = new THREE.Vector3();
const tmpPos = new THREE.Vector3();
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

/** Radial segments of the shared unit cylinder (its side has (n + 1) * 2 vertices, caps follow). */
const CYL_SEGMENTS = 18;

/**
 * Rescales a unit-cylinder clone's 0..1 UVs to world metres (the convention of every
 * material): side u = metres around, v = metres along; caps = metres across.
 */
function cylinderUVsToMetres(g: THREE.BufferGeometry, diameter: number, length: number): void {
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const sideVerts = (CYL_SEGMENTS + 1) * 2;
  const around = Math.PI * diameter;
  for (let i = 0; i < uv.count; i++) {
    if (i < sideVerts) uv.setXY(i, uv.getX(i) * around, uv.getY(i) * length);
    else uv.setXY(i, uv.getX(i) * diameter, uv.getY(i) * diameter);
  }
  uv.needsUpdate = true;
}

/** Emits a capped cylinder filling the block's bounds along the given axis. */
function emitCylinder(b: Block, bucket: Bucket, unitCylinder: THREE.BufferGeometry): void {
  const sx = b.max[0] - b.min[0];
  const sy = b.max[1] - b.min[1];
  const sz = b.max[2] - b.min[2];
  let diameter: number;
  let length: number;
  tmpPos.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
  // The unit cylinder has radius 0.5 and height 1 along Y.
  if (b.shape === 'cylY') {
    tmpQuat.identity();
    tmpScale.set(sx, sy, sz);
    diameter = (sx + sz) / 2;
    length = sy;
  } else if (b.shape === 'cylX') {
    tmpQuat.setFromAxisAngle(AXIS_Z, -Math.PI / 2);
    tmpScale.set(sy, sx, sz);
    diameter = (sy + sz) / 2;
    length = sx;
  } else {
    tmpQuat.setFromAxisAngle(AXIS_X, Math.PI / 2);
    tmpScale.set(sx, sz, sy);
    diameter = (sx + sy) / 2;
    length = sz;
  }
  tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
  const g = unitCylinder.clone().applyMatrix4(tmpMatrix);
  cylinderUVsToMetres(g, diameter, length);
  bucket.appendGeometry(g);
  g.dispose();
}

/** Collision-only build of a level (used by the Level itself and by headless route tests). */
export function buildCollisionWorld(def: LevelDef, world: CollisionWorld = new CollisionWorld()): CollisionWorld {
  for (const b of def.blocks) {
    if (b.collide) world.add({ min: b.min, max: b.max }, b.flags, b.tag);
  }
  return world;
}

const AXIS_Y = new THREE.Vector3(0, 1, 0);
const tmpDir = new THREE.Vector3();

/** A cable of radius r from a to b (any direction), added to a bucket. */
function emitCable(a: readonly number[], b: readonly number[], r: number, bucket: Bucket, unitCylinder: THREE.BufferGeometry): void {
  tmpDir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = tmpDir.length();
  tmpDir.divideScalar(len);
  tmpPos.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  tmpQuat.setFromUnitVectors(AXIS_Y, tmpDir);
  tmpScale.set(r * 2, len, r * 2);
  tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
  const g = unitCylinder.clone().applyMatrix4(tmpMatrix);
  cylinderUVsToMetres(g, r * 2, len);
  bucket.appendGeometry(g);
  g.dispose();
}

export class Level {
  readonly group = new THREE.Group();
  readonly world = new CollisionWorld();
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly meshes: THREE.Mesh[] = [];

  constructor(
    readonly def: LevelDef,
    materials: Materials,
  ) {
    this.group.name = 'level';
    const buckets = new Map<string, Bucket>();
    const bucketFor = (mat: MaterialKey, castShadow: boolean): Bucket => {
      const key = `${mat}|${castShadow ? 1 : 0}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = new Bucket(mat, castShadow);
        buckets.set(key, bucket);
      }
      return bucket;
    };
    const unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, CYL_SEGMENTS, 1, false);

    buildCollisionWorld(def, this.world);
    for (const b of def.blocks) {
      if (!b.visible) continue;
      const side = bucketFor(b.mat, b.castShadow);
      if (b.shape === 'box') emitBox(b, side, bucketFor(b.topMat ?? b.mat, b.castShadow));
      else emitCylinder(b, side, unitCylinder);
    }
    // Zipline cables hang just under their anchors' beams.
    for (const z of def.ziplines) {
      const lower = (p: readonly number[]): number[] => [p[0], p[1] - 0.06, p[2]];
      emitCable(lower(z.start), lower(z.end), 0.03, bucketFor('red', true), unitCylinder);
    }
    unitCylinder.dispose();

    for (const bucket of buckets.values()) {
      const geometry = bucket.build();
      this.geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, materials.get(bucket.material));
      mesh.name = `level:${bucket.material}`;
      mesh.userData.materialKey = bucket.material;
      this.meshes.push(mesh);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      this.group.add(mesh);
    }
  }

  /** Swaps every mesh to the same keys of another Materials instance (quality change). */
  setMaterials(materials: Materials): void {
    for (const mesh of this.meshes) mesh.material = materials.get(mesh.userData.materialKey as MaterialKey);
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    this.meshes.length = 0;
    this.geometries.length = 0;
    this.group.clear();
  }
}
