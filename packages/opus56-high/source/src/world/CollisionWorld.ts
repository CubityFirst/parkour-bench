import { TUNING } from '../player/Tuning';

/**
 * A static, axis-aligned solid. An optional ramp makes the top surface slope
 * linearly along one axis from `low` (at the min side) to `high` (at the max side).
 */
export interface Solid {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  ramp?: { axis: 'x' | 'z'; atMin: number; atMax: number };
}

export interface BodyPosition {
  x: number;
  y: number;
  z: number;
}

export interface WallContact {
  solid: Solid;
  /** Outward wall normal; exactly one of these is ±1. */
  nx: number;
  nz: number;
  /** World coordinate of the wall plane along its normal axis. */
  plane: number;
  gap: number;
}

export interface MoveResult {
  hitX: boolean;
  hitZ: boolean;
  /** Height the body was lifted by stepping onto something low. */
  stepped: number;
}

const CELL = 10;
const SKIN = 1e-4;
const EPS = 1e-3;

export class CollisionWorld {
  readonly solids: Solid[] = [];
  private readonly grid = new Map<number, Solid[]>();
  private readonly found: Solid[] = [];
  private readonly stamps = new Map<Solid, number>();
  private stamp = 0;

  add(solid: Solid): void {
    this.solids.push(solid);
    this.stamps.set(solid, 0);
    for (let cx = Math.floor(solid.minX / CELL); cx <= Math.floor(solid.maxX / CELL); cx++) {
      for (let cz = Math.floor(solid.minZ / CELL); cz <= Math.floor(solid.maxZ / CELL); cz++) {
        const key = cellKey(cx, cz);
        const bucket = this.grid.get(key);
        if (bucket) bucket.push(solid);
        else this.grid.set(key, [solid]);
      }
    }
  }

  /** Solids whose footprint touches the rectangle. The array is reused between calls. */
  query(minX: number, maxX: number, minZ: number, maxZ: number): readonly Solid[] {
    this.found.length = 0;
    this.stamp++;
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const bucket = this.grid.get(cellKey(cx, cz));
        if (!bucket) continue;
        for (const s of bucket) {
          if (this.stamps.get(s) === this.stamp) continue;
          this.stamps.set(s, this.stamp);
          if (s.maxX > minX && s.minX < maxX && s.maxZ > minZ && s.minZ < maxZ) this.found.push(s);
        }
      }
    }
    return this.found;
  }

  /** Height of a solid's top surface below or above a point (clamped to its footprint). */
  static topAt(s: Solid, x: number, z: number): number {
    if (!s.ramp) return s.maxY;
    const { axis, atMin, atMax } = s.ramp;
    const t = axis === 'x' ? (x - s.minX) / (s.maxX - s.minX) : (z - s.minZ) / (s.maxZ - s.minZ);
    return atMin + (atMax - atMin) * Math.min(1, Math.max(0, t));
  }

  /** True when a body of the given height fits with its feet at `y`. */
  fits(x: number, y: number, z: number, height: number, radius: number = TUNING.radius): boolean {
    for (const s of this.query(x - radius, x + radius, z - radius, z + radius)) {
      if (CollisionWorld.topAt(s, x, z) > y + EPS && s.minY < y + height - EPS) return false;
    }
    return true;
  }

  /** Highest surface within `[y - depth, y + EPS]` that would carry the body, or null. */
  supportBelow(x: number, y: number, z: number, depth: number): { height: number; solid: Solid } | null {
    const r = TUNING.radius;
    let best: { height: number; solid: Solid } | null = null;
    for (const s of this.query(x - r, x + r, z - r, z + r)) {
      const top = CollisionWorld.topAt(s, x, z);
      if (top <= y + EPS && top >= y - depth && (!best || top > best.height)) best = { height: top, solid: s };
    }
    return best;
  }

  /**
   * Moves the body horizontally, one axis at a time and in short increments so
   * fast movement cannot tunnel. Low edges are stepped onto instead of blocking.
   */
  moveHorizontal(p: BodyPosition, dx: number, dz: number, height: number, stepHeight: number): MoveResult {
    const result: MoveResult = { hitX: false, hitZ: false, stepped: 0 };
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.15));
    for (let i = 0; i < steps; i++) {
      if (dx !== 0 && !result.hitX) {
        p.x += dx / steps;
        result.hitX = this.resolveAxis(p, 'x', Math.sign(dx), height, stepHeight, result);
      }
      if (dz !== 0 && !result.hitZ) {
        p.z += dz / steps;
        result.hitZ = this.resolveAxis(p, 'z', Math.sign(dz), height, stepHeight, result);
      }
    }
    return result;
  }

  private resolveAxis(
    p: BodyPosition,
    axis: 'x' | 'z',
    direction: number,
    height: number,
    stepHeight: number,
    result: MoveResult,
  ): boolean {
    const r = TUNING.radius;
    const overlaps = (s: Solid) =>
      s.maxX > p.x - r && s.minX < p.x + r && s.maxZ > p.z - r && s.minZ < p.z + r && s.minY < p.y + height - EPS;
    // Copy: `fits` below reuses the shared query buffer.
    const candidates = this.query(p.x - r, p.x + r, p.z - r, p.z + r).filter(overlaps);
    if (candidates.length === 0) return false;

    // Step onto the highest low edge first; anything still above the feet is a wall.
    let stepTo = p.y;
    for (const s of candidates) {
      const top = CollisionWorld.topAt(s, p.x, p.z);
      // A slope underfoot always carries the body, even mid-jump.
      const allowed = s.ramp ? Math.max(stepHeight, 0.3) : stepHeight;
      if (top - p.y <= allowed && top > stepTo) stepTo = top;
    }
    if (stepTo > p.y + EPS && this.fits(p.x, stepTo, p.z, height)) {
      result.stepped += stepTo - p.y;
      p.y = stepTo;
    }

    let blocked = false;
    for (const s of candidates) {
      if (!overlaps(s) || CollisionWorld.topAt(s, p.x, p.z) <= p.y + EPS) continue;
      if (axis === 'x') p.x = direction > 0 ? s.minX - r - SKIN : s.maxX + r + SKIN;
      else p.z = direction > 0 ? s.minZ - r - SKIN : s.maxZ + r + SKIN;
      blocked = true;
    }
    return blocked;
  }

  /** Swept vertical move. Returns the solid landed on, `'ceiling'`, or null. */
  moveVertical(p: BodyPosition, dy: number, height: number): Solid | 'ceiling' | null {
    const r = TUNING.radius;
    const near = this.query(p.x - r, p.x + r, p.z - r, p.z + r);
    if (dy <= 0) {
      let landed: Solid | null = null;
      let floor = p.y + dy;
      for (const s of near) {
        const top = CollisionWorld.topAt(s, p.x, p.z);
        // The small allowance lets a falling body catch a ramp it has just moved into.
        const slack = s.ramp ? 0.3 : EPS;
        if (top <= p.y + slack && top >= floor) {
          floor = top;
          landed = s;
        }
      }
      p.y = floor;
      return landed;
    }
    let ceiling = p.y + height + dy;
    let hit = false;
    for (const s of near) {
      if (s.minY >= p.y + height - EPS && s.minY < ceiling) {
        ceiling = s.minY;
        hit = true;
      }
    }
    p.y = ceiling - height - (hit ? SKIN : 0);
    return hit ? 'ceiling' : null;
  }

  /**
   * Nearest vertical face beside the body that is tall enough to run along or grab.
   * `clearanceUp` is how far above the feet the wall must extend.
   */
  findWall(p: BodyPosition, reach: number, clearanceUp: number): WallContact | null {
    const r = TUNING.radius;
    const e = r + reach;
    let best: WallContact | null = null;
    const consider = (solid: Solid, nx: number, nz: number, plane: number, gap: number) => {
      if (gap < -0.05 || gap > reach) return;
      if (!best || gap < best.gap) best = { solid, nx, nz, plane, gap };
    };
    for (const s of this.query(p.x - e, p.x + e, p.z - e, p.z + e)) {
      if (s.ramp || s.minY > p.y + 0.4 || s.maxY < p.y + clearanceUp) continue;
      if (p.z > s.minZ - 0.1 && p.z < s.maxZ + 0.1) {
        consider(s, 1, 0, s.maxX, p.x - r - s.maxX);
        consider(s, -1, 0, s.minX, s.minX - (p.x + r));
      }
      if (p.x > s.minX - 0.1 && p.x < s.maxX + 0.1) {
        consider(s, 0, 1, s.maxZ, p.z - r - s.maxZ);
        consider(s, 0, -1, s.minZ, s.minZ - (p.z + r));
      }
    }
    return best;
  }
}

function cellKey(cx: number, cz: number): number {
  return (cx + 4096) * 8192 + (cz + 4096);
}
