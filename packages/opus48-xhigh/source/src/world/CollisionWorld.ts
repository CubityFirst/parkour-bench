import { Box3, Vector3 } from 'three';

/**
 * A single axis-aligned box collider. The whole world is built out of these,
 * which keeps collision cheap and 100% reliable (no clipping through walls,
 * no tunnelling with sub-stepping).
 *
 * Tags drive parkour affordances:
 *  - wallRun: this surface can be wall-run along (the long red walls)
 *  - vault:   this is a low obstacle that can be vaulted with E
 *  - noMantle: tops of this box should not trigger a ledge-mantle
 */
export interface ColliderTags {
  wallRun?: boolean;
  vault?: boolean;
  noMantle?: boolean;
}

export class Collider {
  box: Box3;
  wallRun: boolean;
  vault: boolean;
  noMantle: boolean;

  constructor(center: Vector3, size: Vector3, tags: ColliderTags = {}) {
    const half = size.clone().multiplyScalar(0.5);
    this.box = new Box3(center.clone().sub(half), center.clone().add(half));
    this.wallRun = tags.wallRun ?? false;
    this.vault = tags.vault ?? false;
    this.noMantle = tags.noMantle ?? false;
  }
}

export interface RaycastHit {
  collider: Collider;
  distance: number;
  point: Vector3;
  normal: Vector3;
}

/** Result of finding a wall beside the player for wall-running. */
export interface WallHit {
  collider: Collider;
  normal: Vector3; // points away from the wall, toward the player
  distance: number;
}

/**
 * CollisionWorld - stores colliders and answers the spatial queries the player
 * physics needs. A trivial uniform grid broadphase keeps queries fast even with
 * a few hundred boxes.
 */
export class CollisionWorld {
  colliders: Collider[] = [];

  add(c: Collider): Collider {
    this.colliders.push(c);
    return c;
  }

  addBox(center: Vector3, size: Vector3, tags: ColliderTags = {}): Collider {
    return this.add(new Collider(center, size, tags));
  }

  clear() {
    this.colliders.length = 0;
  }

  /**
   * Collect colliders whose box overlaps the given AABB (expanded by `pad`).
   * Simple linear scan — fine for this scale and avoids broadphase bugs.
   */
  query(min: Vector3, max: Vector3, out: Collider[], pad = 0): Collider[] {
    out.length = 0;
    for (const c of this.colliders) {
      const b = c.box;
      if (
        max.x + pad > b.min.x &&
        min.x - pad < b.max.x &&
        max.y + pad > b.min.y &&
        min.y - pad < b.max.y &&
        max.z + pad > b.min.z &&
        min.z - pad < b.max.z
      ) {
        out.push(c);
      }
    }
    return out;
  }

  /**
   * Ray vs. all boxes (slab method). Returns the closest hit within maxDist,
   * or null. `filter` can restrict which colliders are considered.
   */
  raycast(origin: Vector3, dir: Vector3, maxDist: number, filter?: (c: Collider) => boolean): RaycastHit | null {
    let best: RaycastHit | null = null;
    const invDx = 1 / dir.x;
    const invDy = 1 / dir.y;
    const invDz = 1 / dir.z;

    for (const c of this.colliders) {
      if (filter && !filter(c)) continue;
      const b = c.box;

      let tmin: number;
      let tmax: number;
      let nx = 0;
      let ny = 0;
      let nz = 0;

      let tx1 = (b.min.x - origin.x) * invDx;
      let tx2 = (b.max.x - origin.x) * invDx;
      let nxs = -1;
      if (tx1 > tx2) {
        [tx1, tx2] = [tx2, tx1];
        nxs = 1;
      }
      tmin = tx1;
      tmax = tx2;
      nx = nxs;
      ny = 0;
      nz = 0;

      let ty1 = (b.min.y - origin.y) * invDy;
      let ty2 = (b.max.y - origin.y) * invDy;
      let nys = -1;
      if (ty1 > ty2) {
        [ty1, ty2] = [ty2, ty1];
        nys = 1;
      }
      if (ty1 > tmin) {
        tmin = ty1;
        nx = 0;
        ny = nys;
        nz = 0;
      }
      if (ty2 < tmax) tmax = ty2;

      let tz1 = (b.min.z - origin.z) * invDz;
      let tz2 = (b.max.z - origin.z) * invDz;
      let nzs = -1;
      if (tz1 > tz2) {
        [tz1, tz2] = [tz2, tz1];
        nzs = 1;
      }
      if (tz1 > tmin) {
        tmin = tz1;
        nx = 0;
        ny = 0;
        nz = nzs;
      }
      if (tz2 < tmax) tmax = tz2;

      if (tmax < 0 || tmin > tmax) continue; // no intersection
      const t = tmin >= 0 ? tmin : tmax; // if origin inside box, use exit
      if (t < 0 || t > maxDist) continue;

      if (!best || t < best.distance) {
        best = {
          collider: c,
          distance: t,
          point: new Vector3(origin.x + dir.x * t, origin.y + dir.y * t, origin.z + dir.z * t),
          normal: new Vector3(nx, ny, nz),
        };
      }
    }
    return best;
  }

  /**
   * Find a wall-runnable surface to one side of the player.
   * `sideDir` is a (roughly ±X or ±Z) unit vector pointing to the side being
   * tested. Returns the nearest wall-run collider within `reach`, with the true
   * axis-aligned surface normal pointing back toward the player.
   */
  findWall(center: Vector3, sideDir: Vector3, reach: number, halfHeight: number): WallHit | null {
    let best: WallHit | null = null;

    for (const c of this.colliders) {
      if (!c.wallRun) continue;
      const b = c.box;
      // Must span the player's vertical extent.
      if (b.max.y < center.y - halfHeight + 0.1 || b.min.y > center.y + halfHeight - 0.1) continue;

      // Closest point on the box (in XZ) to the player centre.
      const cx = Math.max(b.min.x, Math.min(center.x, b.max.x));
      const cz = Math.max(b.min.z, Math.min(center.z, b.max.z));
      const dx = center.x - cx;
      const dz = center.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist > reach || dist < 1e-4) continue;

      // Axis-aligned surface normal: dominant component of (player - closest).
      const normal = new Vector3();
      if (Math.abs(dx) >= Math.abs(dz)) normal.set(Math.sign(dx) || 1, 0, 0);
      else normal.set(0, 0, Math.sign(dz) || 1);

      // The wall must be on the side we're testing: sideDir points toward the
      // wall, the normal points back toward the player, so they oppose.
      if (normal.x * sideDir.x + normal.z * sideDir.z > -0.5) continue;

      if (!best || dist < best.distance) {
        best = { collider: c, normal, distance: dist };
      }
    }
    return best;
  }
}
