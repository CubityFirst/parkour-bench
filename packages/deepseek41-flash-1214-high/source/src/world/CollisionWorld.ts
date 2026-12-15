export type ColliderKind =
  | 'roof'
  | 'obstacle'
  | 'overhead'
  | 'rail'
  | 'wallrun'
  | 'solid';

export interface Collider {
  id: string;
  kind: ColliderKind;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Low barriers that can be cleared with the vault action (E). */
  vaultable?: boolean;
  /** The top edge of this collider can catch the player and trigger a mantle. */
  mantle?: boolean;
  /** Vertical face is eligible for wall-running. */
  wallRun?: boolean;
  /** Optional gameplay tag for hints, debugging and edge cases. */
  tag?: string;
}

export interface ColliderInit {
  id: string;
  kind?: ColliderKind;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  vaultable?: boolean;
  mantle?: boolean;
  wallRun?: boolean;
  tag?: string;
}

export interface RayAabb2DHit {
  tEnter: number;
  tExit: number;
  nx: number;
  nz: number;
}

/**
 * Lightweight axis-aligned collision world. Every solid in ROOFTOP FLOW is a box,
 * which lets the character controller resolve movement exactly and cheaply.
 */
export class CollisionWorld {
  readonly boxes: Collider[] = [];

  add(init: ColliderInit): Collider {
    const c: Collider = {
      id: init.id,
      kind: init.kind ?? 'solid',
      minX: Math.min(init.minX, init.maxX),
      minY: Math.min(init.minY, init.maxY),
      minZ: Math.min(init.minZ, init.maxZ),
      maxX: Math.max(init.minX, init.maxX),
      maxY: Math.max(init.minY, init.maxY),
      maxZ: Math.max(init.minZ, init.maxZ),
      vaultable: init.vaultable,
      mantle: init.mantle,
      wallRun: init.wallRun,
      tag: init.tag,
    };
    this.boxes.push(c);
    return c;
  }

  /** True if an AABB with radius r and height h at feet position (x,y,z) intersects any collider. */
  collidesAt(x: number, y: number, z: number, radius: number, height: number, ignore?: (c: Collider) => boolean): boolean {
    const eps = 0.025;
    for (const c of this.boxes) {
      if (ignore && ignore(c)) continue;
      if (
        x + radius > c.minX + eps &&
        x - radius < c.maxX - eps &&
        z + radius > c.minZ + eps &&
        z - radius < c.maxZ - eps &&
        y + height > c.minY + eps &&
        y < c.maxY - eps
      ) {
        return true;
      }
    }
    return false;
  }

  /** Returns the collider overlapping the given AABB, or null. */
  findOverlap(x: number, y: number, z: number, radius: number, height: number, ignore?: (c: Collider) => boolean): Collider | null {
    const eps = 0.02;
    for (const c of this.boxes) {
      if (ignore && ignore(c)) continue;
      if (
        x + radius > c.minX + eps &&
        x - radius < c.maxX - eps &&
        z + radius > c.minZ + eps &&
        z - radius < c.maxZ - eps &&
        y + height > c.minY + eps &&
        y < c.maxY - eps
      ) {
        return c;
      }
    }
    return null;
  }

  /** Highest walkable floor top under the given footprint at or below maxTop. */
  highestFloorAt(x: number, z: number, radius: number, maxTop: number, minTop = -Infinity): { top: number; collider: Collider } | null {
    let best: { top: number; collider: Collider } | null = null;
    const rr = radius * 0.85;
    for (const c of this.boxes) {
      if (c.kind === 'overhead') continue;
      if (x + rr <= c.minX || x - rr >= c.maxX || z + rr <= c.minZ || z - rr >= c.maxZ) continue;
      if (c.maxY > maxTop || c.maxY < minTop) continue;
      if (!best || c.maxY > best.top) best = { top: c.maxY, collider: c };
    }
    return best;
  }

  /**
   * 2D ray vs AABB in the XZ plane. The box can be inflated by `pad` on X and Z.
   * Returns entry/exit distances and the face normal of the entry point.
   */
  static rayAabb2D(
    ox: number,
    oz: number,
    dx: number,
    dz: number,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    pad = 0,
    maxDist = Infinity,
  ): RayAabb2DHit | null {
    const bMinX = minX - pad;
    const bMaxX = maxX + pad;
    const bMinZ = minZ - pad;
    const bMaxZ = maxZ + pad;

    let tMin = 0;
    let tMax = Infinity;
    let nx = 0;
    let nz = 0;

    // X slab
    if (Math.abs(dx) < 1e-8) {
      if (ox <= bMinX || ox >= bMaxX) return null;
    } else {
      let t1 = (bMinX - ox) / dx;
      let t2 = (bMaxX - ox) / dx;
      let normal = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        normal = 1;
      }
      if (t1 > tMin) {
        tMin = t1;
        nx = normal;
        nz = 0;
      }
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) return null;
    }

    // Z slab
    if (Math.abs(dz) < 1e-8) {
      if (oz <= bMinZ || oz >= bMaxZ) return null;
    } else {
      let t1 = (bMinZ - oz) / dz;
      let t2 = (bMaxZ - oz) / dz;
      let normal = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        normal = 1;
      }
      if (t1 > tMin) {
        tMin = t1;
        nx = 0;
        nz = normal;
      }
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) return null;
    }

    // tExit stays the true exit distance (callers need obstacle depth); only
    // the entry distance is limited by maxDist.
    if (tMin > maxDist) return null;
    return { tEnter: tMin, tExit: tMax, nx, nz };
  }
}
