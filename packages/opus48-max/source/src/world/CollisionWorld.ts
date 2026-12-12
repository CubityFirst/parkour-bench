import * as THREE from 'three';

/**
 * A single axis-aligned box collider. The whole world is made of these, which
 * keeps collision simple, robust and fast. `wallRun` marks a surface the
 * parkour system is allowed to wall-run on.
 */
export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  wallRun: boolean;
}

export interface RayHit {
  distance: number;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  collider: Collider;
}

const _tmpMin = new THREE.Vector3();
const _tmpMax = new THREE.Vector3();

/**
 * Axis-aligned bounding box collision world.
 *
 * Provides the three primitives the rest of the game needs:
 *  - overlap / collect queries (used by the move-and-slide physics),
 *  - a ground probe,
 *  - a raycast (used by the parkour system for walls, vaults and ledges).
 */
export class CollisionWorld {
  readonly boxes: Collider[] = [];

  /** Add a box from a centre point and full size. */
  addBox(center: THREE.Vector3, size: THREE.Vector3, wallRun = false): Collider {
    const half = size.clone().multiplyScalar(0.5);
    const collider: Collider = {
      min: center.clone().sub(half),
      max: center.clone().add(half),
      wallRun,
    };
    this.boxes.push(collider);
    return collider;
  }

  /** Add a box from explicit min/max corners. */
  addBounds(min: THREE.Vector3, max: THREE.Vector3, wallRun = false): Collider {
    const collider: Collider = { min: min.clone(), max: max.clone(), wallRun };
    this.boxes.push(collider);
    return collider;
  }

  clear(): void {
    this.boxes.length = 0;
  }

  /** True if the given AABB overlaps any collider. */
  overlaps(min: THREE.Vector3, max: THREE.Vector3): boolean {
    for (const b of this.boxes) {
      if (
        min.x < b.max.x && max.x > b.min.x &&
        min.y < b.max.y && max.y > b.min.y &&
        min.z < b.max.z && max.z > b.min.z
      ) {
        return true;
      }
    }
    return false;
  }

  /** Collect every collider overlapping the given AABB into `out`. */
  collect(min: THREE.Vector3, max: THREE.Vector3, out: Collider[]): Collider[] {
    out.length = 0;
    for (const b of this.boxes) {
      if (
        min.x < b.max.x && max.x > b.min.x &&
        min.y < b.max.y && max.y > b.min.y &&
        min.z < b.max.z && max.z > b.min.z
      ) {
        out.push(b);
      }
    }
    return out;
  }

  /**
   * Probe downward from a player box to find the ground height within
   * `maxDrop` of the feet. Returns the top Y of the supporting surface, or
   * null if there is nothing to stand on. Used for stable ground detection
   * and gentle step-down snapping.
   */
  groundProbe(
    feetX: number,
    feetY: number,
    feetZ: number,
    radius: number,
    maxDrop: number,
  ): number | null {
    _tmpMin.set(feetX - radius, feetY - maxDrop, feetZ - radius);
    _tmpMax.set(feetX + radius, feetY + 0.02, feetZ + radius);
    let best: number | null = null;
    for (const b of this.boxes) {
      // horizontal overlap with the player's footprint
      if (
        _tmpMin.x < b.max.x && _tmpMax.x > b.min.x &&
        _tmpMin.z < b.max.z && _tmpMax.z > b.min.z
      ) {
        const top = b.max.y;
        // surface must be at or below the feet (within the probe range)
        if (top <= feetY + 0.02 && top >= feetY - maxDrop) {
          if (best === null || top > best) best = top;
        }
      }
    }
    return best;
  }

  /**
   * Raycast against all boxes using the slab method. `filter` can reject
   * colliders (e.g. to only hit wall-run surfaces). Returns the nearest hit.
   */
  raycast(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number,
    filter?: (c: Collider) => boolean,
  ): RayHit | null {
    let best: RayHit | null = null;
    const invX = 1 / dir.x;
    const invY = 1 / dir.y;
    const invZ = 1 / dir.z;

    for (const b of this.boxes) {
      if (filter && !filter(b)) continue;

      let tmin = 0;
      let tmax = maxDist;
      let nx = 0, ny = 0, nz = 0;

      // X slab
      {
        let t1 = (b.min.x - origin.x) * invX;
        let t2 = (b.max.x - origin.x) * invX;
        let n = -1;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; n = 1; }
        if (t1 > tmin) { tmin = t1; nx = n; ny = 0; nz = 0; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) continue;
      }
      // Y slab
      {
        let t1 = (b.min.y - origin.y) * invY;
        let t2 = (b.max.y - origin.y) * invY;
        let n = -1;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; n = 1; }
        if (t1 > tmin) { tmin = t1; nx = 0; ny = n; nz = 0; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) continue;
      }
      // Z slab
      {
        let t1 = (b.min.z - origin.z) * invZ;
        let t2 = (b.max.z - origin.z) * invZ;
        let n = -1;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; n = 1; }
        if (t1 > tmin) { tmin = t1; nx = 0; ny = 0; nz = n; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) continue;
      }

      if (tmin >= 0 && tmin < (best?.distance ?? maxDist)) {
        best = {
          distance: tmin,
          point: origin.clone().addScaledVector(dir, tmin),
          normal: new THREE.Vector3(nx, ny, nz),
          collider: b,
        };
      }
    }
    return best;
  }
}
