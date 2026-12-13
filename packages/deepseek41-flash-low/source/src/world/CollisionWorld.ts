import * as THREE from 'three';

export interface BoxCollider {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Wall-run surfaces are marked so the parkour system can find them. */
  wallRun?: boolean;
  /** Metadata for gameplay triggers / respawn logic. */
  id?: string;
}

export interface RayHit {
  box: BoxCollider;
  t: number;
  nx: number;
  ny: number;
  nz: number;
}

const EPS = 1e-4;

/**
 * Axis aligned collision world. Everything in the level is an AABB which keeps
 * sweeps cheap and predictable: fast movement is resolved axis by axis in small
 * substeps so we never tunnel through a roof at 11 m/s.
 */
export class CollisionWorld {
  boxes: BoxCollider[] = [];

  add(box: BoxCollider): BoxCollider {
    this.boxes.push(box);
    return box;
  }

  addBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    extra: Partial<BoxCollider> = {},
  ): BoxCollider {
    return this.add({ minX, minY, minZ, maxX, maxY, maxZ, ...extra });
  }

  /** Removes every collider whose id matches (used by dynamic props if needed). */
  removeById(id: string): void {
    this.boxes = this.boxes.filter((b) => b.id !== id);
  }

  /**
   * Returns the boxes that overlap the given AABB. Cheap brute force over a
   * modest collider count (~150 boxes) which is more than fast enough here.
   */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): BoxCollider[] {
    const out: BoxCollider[] = [];
    const boxes = this.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (
        maxX > b.minX + EPS &&
        minX < b.maxX - EPS &&
        maxY > b.minY + EPS &&
        minY < b.maxY - EPS &&
        maxZ > b.minZ + EPS &&
        minZ < b.maxZ - EPS
      ) {
        out.push(b);
      }
    }
    return out;
  }

  /** True if any solid box occupies the AABB (used for headroom checks). */
  overlaps(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean {
    const boxes = this.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (
        maxX > b.minX + EPS &&
        minX < b.maxX - EPS &&
        maxY > b.minY + EPS &&
        minY < b.maxY - EPS &&
        maxZ > b.minZ + EPS &&
        minZ < b.maxZ - EPS
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Ray cast against the world (used for ledge probes and vault checks).
   * Returns the nearest hit or null.
   */
  raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number): RayHit | null {
    let best: RayHit | null = null;
    const boxes = this.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const hit = rayBox(origin, dir, maxDist, boxes[i]);
      if (hit && (!best || hit.t < best.t)) best = hit;
    }
    return best;
  }

  /** Highest walkable surface below `y` under the given XZ footprint. */
  groundHeight(minX: number, minZ: number, maxX: number, maxZ: number, y: number): number | null {
    let best: number | null = null;
    const boxes = this.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (maxX <= b.minX || minX >= b.maxX || maxZ <= b.minZ || minZ >= b.maxZ) continue;
      if (b.maxY <= y + 0.05 && (best === null || b.maxY > best)) best = b.maxY;
    }
    return best;
  }

  /** Nearest runnable wall beside the player. Used by the wall-run system. */
  findWallRunSurface(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
  ): BoxCollider | null {
    const boxes = this.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!b.wallRun) continue;
      if (
        maxX > b.minX &&
        minX < b.maxX &&
        maxY > b.minY &&
        minY < b.maxY &&
        maxZ > b.minZ &&
        minZ < b.maxZ
      ) {
        return b;
      }
    }
    return null;
  }
}

function rayBox(o: THREE.Vector3, d: THREE.Vector3, maxDist: number, b: BoxCollider): RayHit | null {
  let tmin = 0;
  let tmax = maxDist;
  let nx = 0;
  let ny = 0;
  let nz = 0;

  // X slab
  if (Math.abs(d.x) < 1e-8) {
    if (o.x < b.minX || o.x > b.maxX) return null;
  } else {
    const inv = 1 / d.x;
    let t1 = (b.minX - o.x) * inv;
    let t2 = (b.maxX - o.x) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = sign;
      ny = 0;
      nz = 0;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  // Y slab
  if (Math.abs(d.y) < 1e-8) {
    if (o.y < b.minY || o.y > b.maxY) return null;
  } else {
    const inv = 1 / d.y;
    let t1 = (b.minY - o.y) * inv;
    let t2 = (b.maxY - o.y) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = 0;
      ny = sign;
      nz = 0;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  // Z slab
  if (Math.abs(d.z) < 1e-8) {
    if (o.z < b.minZ || o.z > b.maxZ) return null;
  } else {
    const inv = 1 / d.z;
    let t1 = (b.minZ - o.z) * inv;
    let t2 = (b.maxZ - o.z) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = 0;
      ny = 0;
      nz = sign;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  return { box: b, t: tmin, nx, ny, nz };
}
