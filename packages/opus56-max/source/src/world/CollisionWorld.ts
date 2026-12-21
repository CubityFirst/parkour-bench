import { clamp } from '../core/math.ts';

export type Surface = 'concrete' | 'metal' | 'glass';

/**
 * A solid upright prism: a rectangle on the ground plane, optionally turned
 * around the vertical axis, extruded from `bottom` to `top`. A `rise` tilts
 * the top into a ramp that climbs towards the prism's local -Z.
 */
export interface ColliderSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  bottom: number;
  top: number;
  yaw?: number;
  rise?: number;
  surface?: Surface;
  /** Set false on surfaces that should never hold a wall run. */
  runnable?: boolean;
  /** Set false on edges the hands should not use, for climbing or vaulting. */
  climbable?: boolean;
}

/** Closest point on a footprint, with the outward direction to the query point. */
export interface FootprintHit {
  distance: number;
  nx: number;
  nz: number;
  /** True when the closest point lies on a face rather than a corner. */
  onFace: boolean;
}

export interface GroundHit {
  height: number;
  collider: Collider | null;
}

export interface RayHit {
  distance: number;
  /** Distance at which the ray leaves the same collider. */
  exit: number;
  nx: number;
  nz: number;
  collider: Collider | null;
}

export class Collider {
  readonly x: number;
  readonly z: number;
  readonly halfWidth: number;
  readonly halfDepth: number;
  readonly bottom: number;
  readonly top: number;
  readonly rise: number;
  readonly cos: number;
  readonly sin: number;
  readonly highest: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly surface: Surface;
  readonly runnable: boolean;
  readonly climbable: boolean;
  /** Last query that visited this collider; see CollisionWorld.query. */
  visited = 0;

  constructor(spec: ColliderSpec) {
    this.x = spec.x;
    this.z = spec.z;
    this.halfWidth = spec.width / 2;
    this.halfDepth = spec.depth / 2;
    this.bottom = spec.bottom;
    this.top = spec.top;
    this.rise = spec.rise ?? 0;
    this.cos = Math.cos(spec.yaw ?? 0);
    this.sin = Math.sin(spec.yaw ?? 0);
    this.highest = this.top + Math.max(0, this.rise);
    this.surface = spec.surface ?? 'concrete';
    this.runnable = spec.runnable ?? true;
    this.climbable = spec.climbable ?? true;

    const spanX = Math.abs(this.cos) * this.halfWidth + Math.abs(this.sin) * this.halfDepth;
    const spanZ = Math.abs(this.sin) * this.halfWidth + Math.abs(this.cos) * this.halfDepth;
    this.minX = this.x - spanX;
    this.maxX = this.x + spanX;
    this.minZ = this.z - spanZ;
    this.maxZ = this.z + spanZ;
  }

  /** Height of the top surface at the footprint point nearest to (x, z). */
  topAt(x: number, z: number): number {
    if (this.rise === 0) return this.top;
    const localZ = (x - this.x) * this.sin + (z - this.z) * this.cos;
    const climbed = 0.5 - clamp(localZ / (2 * this.halfDepth), -0.5, 0.5);
    return this.top + this.rise * climbed;
  }

  /** Finds the footprint point closest to (x, z). */
  project(x: number, z: number, out: FootprintHit): FootprintHit {
    const dx = x - this.x;
    const dz = z - this.z;
    const localX = dx * this.cos - dz * this.sin;
    const localZ = dx * this.sin + dz * this.cos;
    const nearX = clamp(localX, -this.halfWidth, this.halfWidth);
    const nearZ = clamp(localZ, -this.halfDepth, this.halfDepth);
    let normalX = localX - nearX;
    let normalZ = localZ - nearZ;
    let distance = Math.hypot(normalX, normalZ);

    if (distance > 1e-7) {
      out.onFace = normalX === 0 || normalZ === 0;
      normalX /= distance;
      normalZ /= distance;
    } else {
      // Inside the footprint: point out through the nearest face.
      const gapX = this.halfWidth - Math.abs(localX);
      const gapZ = this.halfDepth - Math.abs(localZ);
      out.onFace = true;
      if (gapX < gapZ) {
        normalX = localX < 0 ? -1 : 1;
        normalZ = 0;
        distance = -gapX;
      } else {
        normalX = 0;
        normalZ = localZ < 0 ? -1 : 1;
        distance = -gapZ;
      }
    }

    out.distance = distance;
    out.nx = normalX * this.cos + normalZ * this.sin;
    out.nz = -normalX * this.sin + normalZ * this.cos;
    return out;
  }
}

/** Colliders never touch by exactly zero; this keeps resting contact quiet. */
const SKIN = 0.001;
const CELL_SIZE = 8;

const cellKey = (cellX: number, cellZ: number): number => (cellX + 4096) * 8192 + (cellZ + 4096);

/**
 * All solid geometry in the level, stored in a flat grid so that queries only
 * look at what is nearby. Queries write into caller-owned objects and never
 * allocate, because they run several times per simulation tick.
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private readonly cells = new Map<number, Collider[]>();
  private queryId = 0;
  private readonly found: Collider[] = [];
  private readonly footprint: FootprintHit = { distance: 0, nx: 0, nz: 0, onFace: false };

  add(spec: ColliderSpec): Collider {
    const collider = new Collider(spec);
    this.colliders.push(collider);
    const lastX = Math.floor(collider.maxX / CELL_SIZE);
    const lastZ = Math.floor(collider.maxZ / CELL_SIZE);
    for (let cx = Math.floor(collider.minX / CELL_SIZE); cx <= lastX; cx++) {
      for (let cz = Math.floor(collider.minZ / CELL_SIZE); cz <= lastZ; cz++) {
        const key = cellKey(cx, cz);
        const cell = this.cells.get(key);
        if (cell) cell.push(collider);
        else this.cells.set(key, [collider]);
      }
    }
    return collider;
  }

  /** Collects every collider whose bounds touch the area into `out`. */
  query(minX: number, minZ: number, maxX: number, maxZ: number, out: Collider[]): Collider[] {
    out.length = 0;
    const id = ++this.queryId;
    const lastX = Math.floor(maxX / CELL_SIZE);
    const lastZ = Math.floor(maxZ / CELL_SIZE);
    for (let cx = Math.floor(minX / CELL_SIZE); cx <= lastX; cx++) {
      for (let cz = Math.floor(minZ / CELL_SIZE); cz <= lastZ; cz++) {
        const cell = this.cells.get(cellKey(cx, cz));
        if (!cell) continue;
        for (const collider of cell) {
          if (collider.visited === id) continue;
          collider.visited = id;
          if (collider.maxX < minX || collider.minX > maxX) continue;
          if (collider.maxZ < minZ || collider.minZ > maxZ) continue;
          out.push(collider);
        }
      }
    }
    return out;
  }

  private queryAround(x: number, z: number, radius: number): Collider[] {
    return this.query(x - radius, z - radius, x + radius, z + radius, this.found);
  }

  /** Highest top surface under a disc whose height lies in [lowest, highest]. */
  findGround(
    x: number,
    z: number,
    radius: number,
    highest: number,
    lowest: number,
    out: GroundHit,
  ): boolean {
    out.collider = null;
    out.height = -Infinity;
    for (const collider of this.queryAround(x, z, radius)) {
      if (collider.highest < lowest || collider.bottom > highest) continue;
      if (collider.project(x, z, this.footprint).distance >= radius) continue;
      const top = collider.topAt(x, z);
      if (top > highest || top < lowest || top <= out.height) continue;
      out.height = top;
      out.collider = collider;
    }
    return out.collider !== null;
  }

  /** Lowest underside above a disc whose height lies in [lowest, highest]. */
  findCeiling(x: number, z: number, radius: number, lowest: number, highest: number): number {
    let ceiling = Infinity;
    for (const collider of this.queryAround(x, z, radius)) {
      if (collider.bottom < lowest || collider.bottom > highest) continue;
      if (collider.project(x, z, this.footprint).distance >= radius) continue;
      ceiling = Math.min(ceiling, collider.bottom);
    }
    return ceiling;
  }

  /** True when an upright cylinder at (x, z) between two heights touches nothing. */
  isClear(x: number, z: number, radius: number, low: number, high: number): boolean {
    for (const collider of this.queryAround(x, z, radius)) {
      if (collider.bottom >= high - SKIN || collider.highest <= low + SKIN) continue;
      if (collider.project(x, z, this.footprint).distance >= radius - SKIN) continue;
      if (collider.topAt(x, z) > low + SKIN) return false;
    }
    return true;
  }

  /**
   * Casts a level ray against everything that crosses the height band
   * [low, high]. The direction must be normalised.
   */
  castLevel(
    x: number,
    z: number,
    dirX: number,
    dirZ: number,
    maxDistance: number,
    low: number,
    high: number,
    out: RayHit,
  ): boolean {
    out.collider = null;
    out.distance = maxDistance;
    const endX = x + dirX * maxDistance;
    const endZ = z + dirZ * maxDistance;
    this.query(
      Math.min(x, endX),
      Math.min(z, endZ),
      Math.max(x, endX),
      Math.max(z, endZ),
      this.found,
    );
    for (const collider of this.found) {
      if (collider.bottom >= high || collider.highest <= low) continue;
      const dx = x - collider.x;
      const dz = z - collider.z;
      const originX = dx * collider.cos - dz * collider.sin;
      const originZ = dx * collider.sin + dz * collider.cos;
      const localX = dirX * collider.cos - dirZ * collider.sin;
      const localZ = dirX * collider.sin + dirZ * collider.cos;

      // Slab test on both local axes, remembering which face was entered last.
      let enter = -Infinity;
      let leave = Infinity;
      let faceX = 0;
      let faceZ = 0;
      if (Math.abs(localX) < 1e-8) {
        if (Math.abs(originX) > collider.halfWidth) continue;
      } else {
        const sign = localX > 0 ? 1 : -1;
        const near = (-sign * collider.halfWidth - originX) / localX;
        const far = (sign * collider.halfWidth - originX) / localX;
        enter = near;
        leave = far;
        faceX = -sign;
      }
      if (Math.abs(localZ) < 1e-8) {
        if (Math.abs(originZ) > collider.halfDepth) continue;
      } else {
        const sign = localZ > 0 ? 1 : -1;
        const near = (-sign * collider.halfDepth - originZ) / localZ;
        const far = (sign * collider.halfDepth - originZ) / localZ;
        if (near > enter) {
          enter = near;
          faceX = 0;
          faceZ = -sign;
        }
        leave = Math.min(leave, far);
      }
      if (enter > leave || leave < 0 || enter < 0 || enter >= out.distance) continue;

      // A ramp only blocks the ray where its surface is above the band.
      if (collider.rise !== 0 && collider.topAt(x + dirX * enter, z + dirZ * enter) <= low) continue;

      out.distance = enter;
      out.exit = leave;
      out.nx = faceX * collider.cos + faceZ * collider.sin;
      out.nz = -faceX * collider.sin + faceZ * collider.cos;
      out.collider = collider;
    }
    return out.collider !== null;
  }
}
