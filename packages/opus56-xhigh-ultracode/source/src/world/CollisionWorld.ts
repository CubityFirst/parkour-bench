import type { Collider } from './types';

/** Result of a ray cast. The world re-uses one instance, so copy values you need to keep. */
export interface RayHit {
  distance: number;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  collider: Collider;
}

/** Highest walkable surface found below a point. Also re-used between calls. */
export interface Support {
  y: number;
  collider: Collider;
  /** Gradient of the surface height (0 for flat tops). */
  slopeX: number;
  slopeZ: number;
}

const CELL_SIZE = 8;
const CELL_OFFSET = 4096;

/** Walkable height of a collider above a point given in the collider's local space. */
export function surfaceHeight(c: Collider, localZ: number): number {
  if (c.shape === 'box') return c.y1;
  const t = (c.hd - localZ) / (2 * c.hd);
  return c.yLow + (c.y1 - c.yLow) * (t < 0 ? 0 : t > 1 ? 1 : t);
}

/**
 * Static collision geometry: upright boxes that may be rotated about the vertical axis, plus ramps.
 * The player is an upright cylinder, which keeps every test exact in 2D (circle against rectangle)
 * plus a height interval. A uniform grid keeps queries down to a handful of colliders.
 */
export class CollisionWorld {
  readonly colliders: readonly Collider[];

  private readonly cells = new Map<number, Collider[]>();
  private readonly stamps: Int32Array;
  private stamp = 0;
  private readonly found: Collider[] = [];
  private readonly rayHit = {} as RayHit;
  private readonly supportHit = {} as Support;

  constructor(colliders: readonly Collider[]) {
    this.colliders = colliders;
    this.stamps = new Int32Array(colliders.length);
    colliders.forEach((c, index) => {
      if (c.id !== index) throw new Error(`Collider id ${c.id} does not match its index ${index}`);
      const ex = Math.abs(c.cos) * c.hw + Math.abs(c.sin) * c.hd;
      const ez = Math.abs(c.sin) * c.hw + Math.abs(c.cos) * c.hd;
      this.forEachCell(c.x - ex, c.x + ex, c.z - ez, c.z + ez, (key) => {
        const cell = this.cells.get(key);
        if (cell) cell.push(c);
        else this.cells.set(key, [c]);
      });
    });
  }

  private forEachCell(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    visit: (key: number) => void,
  ): void {
    const x0 = Math.floor(minX / CELL_SIZE);
    const x1 = Math.floor(maxX / CELL_SIZE);
    const z0 = Math.floor(minZ / CELL_SIZE);
    const z1 = Math.floor(maxZ / CELL_SIZE);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        visit((ix + CELL_OFFSET) * CELL_OFFSET * 2 + (iz + CELL_OFFSET));
      }
    }
  }

  /** Colliders whose grid cells touch the given area. The returned array is re-used. */
  private gather(minX: number, maxX: number, minZ: number, maxZ: number): Collider[] {
    const out = this.found;
    out.length = 0;
    const stamp = ++this.stamp;
    const x0 = Math.floor(minX / CELL_SIZE);
    const x1 = Math.floor(maxX / CELL_SIZE);
    const z0 = Math.floor(minZ / CELL_SIZE);
    const z1 = Math.floor(maxZ / CELL_SIZE);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const cell = this.cells.get((ix + CELL_OFFSET) * CELL_OFFSET * 2 + (iz + CELL_OFFSET));
        if (!cell) continue;
        for (const c of cell) {
          if (this.stamps[c.id] === stamp) continue;
          this.stamps[c.id] = stamp;
          out.push(c);
        }
      }
    }
    return out;
  }

  /** Colliders within `radius` of a point, for callers that do their own narrow phase. */
  near(x: number, z: number, radius: number): Collider[] {
    return this.gather(x - radius, x + radius, z - radius, z + radius);
  }

  /** True if an upright cylinder standing at (x, y, z) would intersect anything. */
  overlaps(x: number, y: number, z: number, radius: number, height: number): boolean {
    const skin = 0.01;
    const r = radius - skin;
    for (const c of this.near(x, z, radius)) {
      if (y + height - skin <= c.y0 || y + skin >= c.y1) continue;
      const dx = x - c.x;
      const dz = z - c.z;
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      const px = lx < -c.hw ? -c.hw : lx > c.hw ? c.hw : lx;
      const pz = lz < -c.hd ? -c.hd : lz > c.hd ? c.hd : lz;
      const ox = lx - px;
      const oz = lz - pz;
      if (ox * ox + oz * oz >= r * r) continue;
      if (c.shape === 'ramp' && y + skin >= surfaceHeight(c, pz)) continue;
      return true;
    }
    return false;
  }

  /**
   * Highest surface between `fromY` and `toY` (fromY >= toY) under a disc, or null.
   * Ramps are accepted up to `rampTolerance` higher, so running uphill never loses the ground.
   */
  supportBelow(
    x: number,
    z: number,
    radius: number,
    fromY: number,
    toY: number,
    rampTolerance = 0,
  ): Support | null {
    let best: Collider | null = null;
    let bestY = -Infinity;
    for (const c of this.near(x, z, radius)) {
      const dx = x - c.x;
      const dz = z - c.z;
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      const px = lx < -c.hw ? -c.hw : lx > c.hw ? c.hw : lx;
      const pz = lz < -c.hd ? -c.hd : lz > c.hd ? c.hd : lz;
      const ox = lx - px;
      const oz = lz - pz;
      if (ox * ox + oz * oz >= radius * radius) continue;
      const top = surfaceHeight(c, pz);
      const limit = c.shape === 'ramp' ? fromY + rampTolerance : fromY;
      if (top > limit || top < toY || top <= bestY) continue;
      best = c;
      bestY = top;
    }
    if (!best) return null;
    const hit = this.supportHit;
    hit.y = bestY;
    hit.collider = best;
    hit.slopeX = 0;
    hit.slopeZ = 0;
    if (best.shape === 'ramp') {
      // Height rises towards local -Z; express that gradient in world space.
      const slope = (best.y1 - best.yLow) / (2 * best.hd);
      hit.slopeX = -best.sin * slope;
      hit.slopeZ = -best.cos * slope;
    }
    return hit;
  }

  /** Lowest underside between `fromY` and `toY` (fromY <= toY) above a disc, or Infinity. */
  ceilingAbove(x: number, z: number, radius: number, fromY: number, toY: number): number {
    let best = Infinity;
    for (const c of this.near(x, z, radius)) {
      if (c.y0 < fromY || c.y0 > toY || c.y0 >= best) continue;
      const dx = x - c.x;
      const dz = z - c.z;
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      const ox = lx < -c.hw ? lx + c.hw : lx > c.hw ? lx - c.hw : 0;
      const oz = lz < -c.hd ? lz + c.hd : lz > c.hd ? lz - c.hd : 0;
      if (ox * ox + oz * oz >= radius * radius) continue;
      best = c.y0;
    }
    return best;
  }

  /** Nearest horizontal-ish ray hit against the box volumes. Ramps are treated as their full box. */
  raycast(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDistance: number,
  ): RayHit | null {
    const ex = ox + dx * maxDistance;
    const ez = oz + dz * maxDistance;
    const list = this.gather(Math.min(ox, ex), Math.max(ox, ex), Math.min(oz, ez), Math.max(oz, ez));
    let bestT = maxDistance;
    let bestAxis = -1;
    let bestSign = 0;
    let best: Collider | null = null;
    for (const c of list) {
      const rx = ox - c.x;
      const rz = oz - c.z;
      const lx = rx * c.cos - rz * c.sin;
      const lz = rx * c.sin + rz * c.cos;
      const ldx = dx * c.cos - dz * c.sin;
      const ldz = dx * c.sin + dz * c.cos;
      let tNear = 0;
      let tFar = bestT;
      let axis = -1;
      let sign = 0;
      // Slab test on the three local axes.
      for (let a = 0; a < 3; a++) {
        const o = a === 0 ? lx : a === 1 ? oy : lz;
        const d = a === 0 ? ldx : a === 1 ? dy : ldz;
        const lo = a === 0 ? -c.hw : a === 1 ? c.y0 : -c.hd;
        const hi = a === 0 ? c.hw : a === 1 ? c.y1 : c.hd;
        if (Math.abs(d) < 1e-9) {
          if (o < lo || o > hi) {
            tNear = Infinity;
            break;
          }
          continue;
        }
        const inv = 1 / d;
        const t0 = ((d > 0 ? lo : hi) - o) * inv;
        const t1 = ((d > 0 ? hi : lo) - o) * inv;
        if (t0 > tNear) {
          tNear = t0;
          axis = a;
          sign = d > 0 ? -1 : 1;
        }
        if (t1 < tFar) tFar = t1;
        if (tNear > tFar) break;
      }
      if (axis === -1 || tNear > tFar || tNear >= bestT) continue;
      bestT = tNear;
      bestAxis = axis;
      bestSign = sign;
      best = c;
    }
    if (!best) return null;
    const hit = this.rayHit;
    hit.distance = bestT;
    hit.x = ox + dx * bestT;
    hit.y = oy + dy * bestT;
    hit.z = oz + dz * bestT;
    hit.nx = bestAxis === 0 ? best.cos * bestSign : bestAxis === 2 ? best.sin * bestSign : 0;
    hit.ny = bestAxis === 1 ? bestSign : 0;
    hit.nz = bestAxis === 0 ? -best.sin * bestSign : bestAxis === 2 ? best.cos * bestSign : 0;
    hit.collider = best;
    return hit;
  }
}
