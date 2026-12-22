/**
 * Static collision geometry.
 *
 * Everything solid is one of three upright shapes: a box (optionally rotated
 * about Y), a cylinder, or a ramp (a box whose top slopes). The runner is an
 * upright cylinder. That keeps each test down to a 2D circle-against-footprint
 * check plus a height comparison, which is fast and has no awkward corner cases.
 */

export type SurfaceKind = 'concrete' | 'metal' | 'glass';
export type SolidShape = 'box' | 'cylinder' | 'ramp';

export interface SolidOptions {
  /** Rotation about Y in radians, same sense as three.js `rotation.y`. */
  yaw?: number;
  /** What it sounds like underfoot. */
  surface?: SurfaceKind;
  /** Can be wall-run. Defaults to true for boxes at least 2 m tall. */
  wallRun?: boolean;
  /** Can be vaulted with E. */
  vault?: boolean;
  /** Its top edge can be grabbed and climbed. */
  mantle?: boolean;
  /** Springboard: jumping from this surface launches at these speeds. */
  launch?: { up: number; forward: number };
}

export class Solid {
  readonly cos: number;
  readonly sin: number;
  readonly surface: SurfaceKind;
  readonly wallRun: boolean;
  readonly vault: boolean;
  readonly mantle: boolean;
  readonly launch: { up: number; forward: number } | null;
  /** World-space bounds on the ground plane. */
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** Used by queries to visit each solid once even when it spans several cells. */
  visit = 0;

  constructor(
    readonly id: number,
    readonly shape: SolidShape,
    readonly x: number,
    readonly z: number,
    /** Half extents on the ground plane. For cylinders both are the radius. */
    readonly hx: number,
    readonly hz: number,
    readonly bottom: number,
    readonly top: number,
    /** Height of the low end of a ramp (its local +Z edge). Equals `top` otherwise. */
    readonly topLow: number,
    options: SolidOptions,
  ) {
    const yaw = options.yaw ?? 0;
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
    this.surface = options.surface ?? 'concrete';
    this.wallRun = options.wallRun ?? (shape === 'box' && top - bottom >= 2);
    this.vault = options.vault ?? shape === 'box';
    this.mantle = options.mantle ?? shape === 'box';
    this.launch = options.launch ?? null;

    const ex = shape === 'cylinder' ? hx : Math.abs(this.cos) * hx + Math.abs(this.sin) * hz;
    const ez = shape === 'cylinder' ? hx : Math.abs(this.sin) * hx + Math.abs(this.cos) * hz;
    this.minX = x - ex;
    this.maxX = x + ex;
    this.minZ = z - ez;
    this.maxZ = z + ez;
  }

  localX(px: number, pz: number): number {
    return (px - this.x) * this.cos - (pz - this.z) * this.sin;
  }

  localZ(px: number, pz: number): number {
    return (px - this.x) * this.sin + (pz - this.z) * this.cos;
  }

  /** Top surface height at a world position (clamped to the footprint). */
  topAt(px: number, pz: number): number {
    if (this.shape !== 'ramp') return this.top;
    const t = (this.hz - this.localZ(px, pz)) / (2 * this.hz);
    return this.topLow + (this.top - this.topLow) * Math.min(1, Math.max(0, t));
  }

  /** Squared distance on the ground plane from a point to the footprint (0 inside). */
  footprintDistanceSq(px: number, pz: number): number {
    if (this.shape === 'cylinder') {
      const d = Math.max(0, Math.hypot(px - this.x, pz - this.z) - this.hx);
      return d * d;
    }
    const dx = Math.max(0, Math.abs(this.localX(px, pz)) - this.hx);
    const dz = Math.max(0, Math.abs(this.localZ(px, pz)) - this.hz);
    return dx * dx + dz * dz;
  }
}

/** A vertical face found next to the runner. */
export interface WallFace {
  solid: Solid;
  /** Outward normal on the ground plane. */
  nx: number;
  nz: number;
  /** Distance from the query point to the face. */
  distance: number;
  /** Identifies the face, so the same wall cannot be used twice in a row. */
  key: number;
}

export interface GroundHit {
  solid: Solid;
  height: number;
}

const CELL = 8;
const EPS = 1e-5;

export class CollisionWorld {
  readonly solids: Solid[] = [];
  private readonly cells = new Map<number, Solid[]>();
  private readonly scratch: Solid[] = [];
  private visitStamp = 0;

  addBox(
    x: number, z: number, width: number, depth: number, bottom: number, top: number,
    options: SolidOptions = {},
  ): Solid {
    return this.add(new Solid(this.solids.length, 'box', x, z, width / 2, depth / 2, bottom, top, top, options));
  }

  addCylinder(
    x: number, z: number, radius: number, bottom: number, top: number,
    options: SolidOptions = {},
  ): Solid {
    return this.add(new Solid(this.solids.length, 'cylinder', x, z, radius, radius, bottom, top, top, options));
  }

  /** A ramp rises towards its local -Z, the direction a runner faces at yaw 0. */
  addRamp(
    x: number, z: number, width: number, depth: number, bottom: number, lowTop: number, highTop: number,
    options: SolidOptions = {},
  ): Solid {
    return this.add(
      new Solid(this.solids.length, 'ramp', x, z, width / 2, depth / 2, bottom, highTop, lowTop, options),
    );
  }

  private add(solid: Solid): Solid {
    this.solids.push(solid);
    const x1 = Math.floor(solid.maxX / CELL);
    const z1 = Math.floor(solid.maxZ / CELL);
    for (let cx = Math.floor(solid.minX / CELL); cx <= x1; cx++) {
      for (let cz = Math.floor(solid.minZ / CELL); cz <= z1; cz++) {
        const key = cellKey(cx, cz);
        const list = this.cells.get(key);
        if (list) list.push(solid);
        else this.cells.set(key, [solid]);
      }
    }
    return solid;
  }

  /**
   * Solids whose bounds touch a circle on the ground plane. The returned array
   * is reused by the next call, so finish with it before querying again.
   */
  near(x: number, z: number, radius: number, out: Solid[] = this.scratch): Solid[] {
    out.length = 0;
    const stamp = ++this.visitStamp;
    const x1 = Math.floor((x + radius) / CELL);
    const z1 = Math.floor((z + radius) / CELL);
    for (let cx = Math.floor((x - radius) / CELL); cx <= x1; cx++) {
      for (let cz = Math.floor((z - radius) / CELL); cz <= z1; cz++) {
        const list = this.cells.get(cellKey(cx, cz));
        if (!list) continue;
        for (const solid of list) {
          if (solid.visit === stamp) continue;
          solid.visit = stamp;
          if (solid.maxX < x - radius || solid.minX > x + radius) continue;
          if (solid.maxZ < z - radius || solid.minZ > z + radius) continue;
          out.push(solid);
        }
      }
    }
    return out;
  }

  /** Highest surface under a circular footprint with its top inside [minY, maxY], optionally of one shape only. */
  ground(x: number, z: number, radius: number, minY: number, maxY: number, only?: SolidShape): GroundHit | null {
    let best: Solid | null = null;
    let height = minY - EPS;
    const r2 = radius * radius;
    for (const solid of this.near(x, z, radius)) {
      if (only && solid.shape !== only) continue;
      if (solid.footprintDistanceSq(x, z) >= r2) continue;
      const top = solid.topAt(x, z);
      if (top <= maxY + EPS && top > height) {
        height = top;
        best = solid;
      }
    }
    return best ? { solid: best, height } : null;
  }

  /** Lowest underside over a circular footprint at or above minY (Infinity if open). */
  ceiling(x: number, z: number, radius: number, minY: number): number {
    let lowest = Infinity;
    const r2 = radius * radius;
    for (const solid of this.near(x, z, radius)) {
      if (solid.bottom < minY - EPS || solid.bottom >= lowest) continue;
      if (solid.footprintDistanceSq(x, z) < r2) lowest = solid.bottom;
    }
    return lowest;
  }

  /** True when an upright cylinder standing at (x, y, z) touches nothing. */
  isFree(x: number, y: number, z: number, radius: number, height: number): boolean {
    const r2 = radius * radius;
    for (const solid of this.near(x, z, radius)) {
      if (solid.bottom >= y + height - EPS) continue;
      if (solid.footprintDistanceSq(x, z) >= r2) continue;
      if (solid.topAt(x, z) > y + EPS) return false;
    }
    return true;
  }

  /**
   * Vertical faces within `reach` of a point that cover the whole height range
   * [lowY, highY]. Results are written to `out`, nearest first.
   */
  walls(x: number, z: number, reach: number, lowY: number, highY: number, out: WallFace[]): WallFace[] {
    out.length = 0;
    for (const solid of this.near(x, z, reach)) {
      if (solid.shape !== 'box' || solid.bottom > lowY || solid.top < highY) continue;
      const lx = solid.localX(x, z);
      const lz = solid.localZ(x, z);
      const gapX = Math.abs(lx) - solid.hx;
      const gapZ = Math.abs(lz) - solid.hz;
      // The point has to be squarely in front of one face, not off a corner.
      let localNx = 0;
      let localNz = 0;
      let distance: number;
      let side: number;
      if (gapX >= gapZ && gapX > -0.05 && gapZ <= 0) {
        localNx = Math.sign(lx) || 1;
        distance = gapX;
        side = localNx > 0 ? 0 : 1;
      } else if (gapZ > -0.05 && gapX <= 0) {
        localNz = Math.sign(lz) || 1;
        distance = gapZ;
        side = localNz > 0 ? 2 : 3;
      } else {
        continue;
      }
      if (distance > reach) continue;
      out.push({
        solid,
        nx: localNx * solid.cos + localNz * solid.sin,
        nz: -localNx * solid.sin + localNz * solid.cos,
        distance,
        key: solid.id * 4 + side,
      });
    }
    return out.sort((a, b) => a.distance - b.distance);
  }
}

function cellKey(cx: number, cz: number): number {
  return (cx + 4096) * 8192 + (cz + 4096);
}
