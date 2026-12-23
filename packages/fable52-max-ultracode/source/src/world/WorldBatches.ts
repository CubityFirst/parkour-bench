/**
 * Where the course renderer's geometry is collected and turned into meshes.
 *
 * Everything is sorted three ways: by material, by shadow role, and by the stretch of the line it
 * belongs to (a chunk, about 70 m of route). Each combination becomes one mesh, so the frustum
 * drops what is behind the player. A draw call costs as much as a few thousand triangles do,
 * though, and most materials carry only a few hundred per chunk: chunks too light to be worth a
 * draw call of their own are joined to their neighbours along the line before the meshes are made.
 *
 * Lettering is the exception. Every text has a material of its own and so a draw call of its
 * own, which nothing can merge; instead each is drawn only from where it can be read.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AABB } from '../core/math';
import type { LevelData } from './LevelTypes';
import { createContactShadowGeometry, createFacadeBoxGeometry, type FacadeBoxOptions, type Materials } from './Materials';
import { BoundsProbe, MeshWriter } from './WorldGeometry';

/**
 * How a mesh takes part in the sun's shadow:
 *  cast     casts and receives: anything at least 0.12 m thick
 *  receive  receives only: paint, marks and thin linework
 *  decal    neither: contact shadows
 */
export type ShadowRole = 'cast' | 'receive' | 'decal';

/** Length of line one chunk covers, in metres. */
const CHUNK_LENGTH = 72;
/** A mesh lighter than this is joined to its neighbour along the line. */
const MIN_MESH_TRIANGLES = 6000;
/** Share of the reading distance the camera must come back inside before lettering returns, so it cannot flicker at the limit. */
const READING_HYSTERESIS = 0.05;

/** A rectangle on the ground plane. */
export interface GroundRect {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

/**
 * Sorts positions into stretches of the intended line: the chunk of a point is the stretch its
 * nearest point on the line lies in. A course without a line is cut along its longer side.
 */
class RouteChunks {
  private readonly xs: number[] = [];
  private readonly zs: number[] = [];
  /** Distance along the line at each node. */
  private readonly travelled: number[] = [];
  private readonly alongX: boolean;
  private readonly origin: number;

  constructor(level: LevelData) {
    let distance = 0;
    for (const node of level.route) {
      const last = this.xs.length - 1;
      if (last >= 0) {
        const step = Math.hypot(node.x - this.xs[last]!, node.z - this.zs[last]!);
        if (step < 1e-3) continue;
        distance += step;
      }
      this.xs.push(node.x);
      this.zs.push(node.z);
      this.travelled.push(distance);
    }
    const { bounds } = level;
    this.alongX = bounds.maxX - bounds.minX > bounds.maxZ - bounds.minZ;
    this.origin = this.alongX ? bounds.minX : bounds.minZ;
  }

  indexAt(x: number, z: number): number {
    const count = this.xs.length;
    if (count < 2) {
      const along = (this.alongX ? x : z) - this.origin;
      return Number.isFinite(along) ? Math.max(0, Math.floor(along / CHUNK_LENGTH)) : 0;
    }
    let nearest = Infinity;
    let distance = 0;
    for (let i = 1; i < count; i++) {
      const ax = this.xs[i - 1]!;
      const az = this.zs[i - 1]!;
      const dx = this.xs[i]! - ax;
      const dz = this.zs[i]! - az;
      const lengthSq = dx * dx + dz * dz;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / lengthSq));
      const offX = x - (ax + dx * t);
      const offZ = z - (az + dz * t);
      const gap = offX * offX + offZ * offZ;
      if (gap < nearest) {
        nearest = gap;
        distance = this.travelled[i - 1]! + Math.sqrt(lengthSq) * t;
      }
    }
    return Math.floor(distance / CHUNK_LENGTH);
  }
}

interface Batch {
  material: THREE.Material;
  role: ShadowRole;
  /** Lettering: never joined across chunks, and drawn only within reading distance. */
  lettering: boolean;
  writers: Map<number, MeshWriter>;
}

/**
 * Puts meshes of lettering that share one place under a node which is drawn while the camera is
 * within reading distance of them and skipped beyond it. three.js picks the level of such a node
 * as it walks the scene, so this costs the course renderer nothing per frame. The meshes are
 * moved to the node's own space; whether each of them is visible stays up to the caller.
 * `readingDistance` is how far away their lettering can be read from (see MeshWriter).
 */
export function readableWithin(meshes: readonly THREE.Mesh[], readingDistance: number): THREE.LOD {
  const bounds = new THREE.Box3();
  for (const mesh of meshes) {
    if (mesh.geometry.boundingBox) bounds.union(mesh.geometry.boundingBox);
  }
  const { center, radius } = bounds.getBoundingSphere(new THREE.Sphere());
  const near = new THREE.Group();
  near.matrixAutoUpdate = false;
  for (const mesh of meshes) {
    // Distance is measured to the node, so the node stands where the lettering is.
    mesh.geometry.translate(-center.x, -center.y, -center.z);
    near.add(mesh);
  }
  const node = new THREE.LOD();
  node.position.copy(center);
  node.matrixAutoUpdate = false;
  node.updateMatrix();
  node.addLevel(near, 0);
  node.addLevel(new THREE.Object3D(), radius + readingDistance, READING_HYSTERESIS);
  return node;
}

export class WorldBatches {
  /** Set while the contract check runs: measures everything written. */
  readonly probe: BoundsProbe | null;
  private readonly chunks: RouteChunks;
  private chunk = 0;
  private readonly batches = new Map<string, Batch>();
  /** Boxes for the facade material, which come from the library as whole geometries. */
  private readonly facadeParts = new Map<number, THREE.BufferGeometry[]>();
  private readonly decalParts: THREE.BufferGeometry[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  /** What `build` added to its parent: meshes, and the nodes that hold lettering. */
  private readonly roots: THREE.Object3D[] = [];

  constructor(readonly materials: Materials, level: LevelData, measure = false) {
    this.chunks = new RouteChunks(level);
    this.probe = measure ? new BoundsProbe() : null;
  }

  /** Everything written from now on belongs to the chunk of this position. */
  moveTo(x: number, z: number): void {
    this.chunk = this.chunks.indexAt(x, z);
  }

  /** The triangle list of a material and shadow role in the current chunk. */
  writer(material: THREE.Material, role: ShadowRole = 'cast'): MeshWriter {
    return this.chunkWriter(`${material.uuid}:${role}`, material, role, false);
  }

  /** The triangle list of a lettering material in the current chunk (see `readableWithin`). */
  lettering(material: THREE.Material): MeshWriter {
    return this.chunkWriter(`${material.uuid}:lettering`, material, 'receive', true);
  }

  private chunkWriter(key: string, material: THREE.Material, role: ShadowRole, lettering: boolean): MeshWriter {
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { material, role, lettering, writers: new Map() };
      this.batches.set(key, batch);
    }
    let writer = batch.writers.get(this.chunk);
    if (!writer) {
      writer = new MeshWriter(this.probe);
      batch.writers.set(this.chunk, writer);
    }
    return writer;
  }

  /** A box drawn with the facade material (buildings, walls, parapets). Casts and receives. */
  facade(box: AABB, options: FacadeBoxOptions): void {
    let parts = this.facadeParts.get(this.chunk);
    if (!parts) {
      parts = [];
      this.facadeParts.set(this.chunk, parts);
    }
    parts.push(createFacadeBoxGeometry(box, options));
    this.probe?.box(box);
  }

  /**
   * A soft contact shadow on the surface at height `y` around a footprint. It is cut off at the
   * edges of `within` (the top of whatever the prop stands on), because a decal hanging over a
   * roof edge would darken the air beside it.
   */
  contactShadow(foot: GroundRect, y: number, spread: number, within: GroundRect): void {
    const geometry = createContactShadowGeometry(foot.minX, foot.minZ, foot.maxX, foot.maxZ, y, spread);
    clipContactShadow(geometry, foot, spread, within);
    this.decalParts.push(geometry);
  }

  /** Makes the meshes and adds them to `parent`. Call once, after everything has been written. */
  build(parent: THREE.Object3D): void {
    for (const batch of this.batches.values()) {
      if (batch.lettering) {
        for (const writer of batch.writers.values()) {
          if (writer.triangleCount === 0) continue;
          const mesh = this.createMesh(writer.toGeometry(), batch.material, batch.role);
          this.add(parent, readableWithin([mesh], writer.readingDistance));
        }
        continue;
      }
      for (const writer of joinLightChunks(batch.writers, (w) => w.triangleCount, (into, from) => into.append(from))) {
        this.addMesh(parent, writer.toGeometry(), batch.material, batch.role);
      }
    }
    this.batches.clear();

    const triangleCount = (parts: THREE.BufferGeometry[]): number => parts.reduce((sum, part) => sum + (part.index?.count ?? 0) / 3, 0);
    for (const parts of joinLightChunks(this.facadeParts, triangleCount, (into, from) => into.push(...from))) {
      const merged = mergeGeometries(parts);
      if (merged) {
        for (const part of parts) part.dispose();
        this.addMesh(parent, merged, this.materials.facade, 'cast');
      } else {
        // Cannot happen with boxes from one helper; drawn one by one rather than not at all.
        for (const part of parts) this.addMesh(parent, part, this.materials.facade, 'cast');
      }
    }
    this.facadeParts.clear();

    if (this.decalParts.length > 0) {
      const merged = mergeGeometries(this.decalParts);
      if (merged) {
        for (const part of this.decalParts) part.dispose();
        this.addMesh(parent, merged, this.materials.contactShadow, 'decal');
      }
      this.decalParts.length = 0;
    }
  }

  /** Frees the geometries made by `build` and whatever was collected but never built. */
  dispose(): void {
    for (const root of this.roots) root.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    for (const parts of this.facadeParts.values()) for (const part of parts) part.dispose();
    for (const part of this.decalParts) part.dispose();
    this.roots.length = 0;
    this.geometries.length = 0;
    this.facadeParts.clear();
    this.decalParts.length = 0;
    this.batches.clear();
  }

  private addMesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, role: ShadowRole): void {
    this.add(parent, this.createMesh(geometry, material, role));
  }

  private createMesh(geometry: THREE.BufferGeometry, material: THREE.Material, role: ShadowRole): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = role === 'cast';
    mesh.receiveShadow = role !== 'decal';
    // Vertices are in world space and never move.
    mesh.matrixAutoUpdate = false;
    this.geometries.push(geometry);
    return mesh;
  }

  private add(parent: THREE.Object3D, root: THREE.Object3D): void {
    this.roots.push(root);
    parent.add(root);
  }
}

/**
 * Walks the chunks of one batch in route order and joins each one that is too light for a draw
 * call of its own to the next, so every result but possibly the only one is worth drawing.
 */
function joinLightChunks<T>(chunks: Map<number, T>, triangles: (item: T) => number, join: (into: T, from: T) => void): T[] {
  const order = [...chunks.keys()].sort((a, b) => a - b);
  const ready: T[] = [];
  let pending: T | null = null;
  for (const key of order) {
    const item = chunks.get(key)!;
    if (triangles(item) === 0) continue;
    if (pending) join(pending, item);
    else pending = item;
    if (triangles(pending) >= MIN_MESH_TRIANGLES) {
      ready.push(pending);
      pending = null;
    }
  }
  if (pending) {
    const last = ready[ready.length - 1];
    if (last) join(last, pending);
    else ready.push(pending);
  }
  return ready;
}

/**
 * Cuts a contact shadow from the library off at the edges of `within`. The decal is a grid of
 * 4 x 4 vertices whose outer ring lies `spread` outside the footprint with the texture running
 * from 0 at the rim to 0.5 at the foot; a vertex pulled in keeps the texture value of the place
 * it is pulled to.
 */
function clipContactShadow(geometry: THREE.BufferGeometry, foot: GroundRect, spread: number, within: GroundRect): void {
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const clip = (value: number, coordinate: number, footMin: number, footMax: number, min: number, max: number): [number, number] => {
    const clipped = Math.min(max, Math.max(min, value));
    if (clipped === value) return [value, coordinate];
    if (clipped <= footMin) return [clipped, Math.max(0, 0.5 - (0.5 * (footMin - clipped)) / spread)];
    if (clipped >= footMax) return [clipped, Math.min(1, 0.5 + (0.5 * (clipped - footMax)) / spread)];
    return [clipped, 0.5];
  };
  for (let i = 0; i < position.count; i++) {
    const [x, u] = clip(position.getX(i), uv.getX(i), foot.minX, foot.maxX, within.minX, within.maxX);
    const [z, v] = clip(position.getZ(i), uv.getY(i), foot.minZ, foot.maxZ, within.minZ, within.maxZ);
    position.setX(i, x);
    position.setZ(i, z);
    uv.setXY(i, u, v);
  }
}
