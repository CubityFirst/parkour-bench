/**
 * Static collision for the course.
 *
 * Every solid is an upright prism: a rectangle on the ground plane (free to
 * turn about the vertical axis) with a flat bottom and a flat or sloping top.
 * The runner is an upright cylinder. That pairing keeps each query down to
 * "circle against rectangle" plus an interval test, which is cheap and has no
 * awkward edge cases on the course's flat roofs, walls and ramps.
 */

export type Surface = 'roof' | 'metal' | 'panel';

export interface SolidSpec {
  /** Centre on the ground plane. */
  x: number;
  z: number;
  /** Full size along the solid's own axes. */
  sx: number;
  sz: number;
  yaw?: number;
  bottom: number;
  top: number;
  /** For ramps: top height at the local -Z end. `top` is the +Z end. */
  topStart?: number;
  surface?: Surface;
  wallRun?: boolean;
  mantle?: boolean;
  vault?: boolean;
  tag?: string;
}

export interface Solid {
  readonly x: number;
  readonly z: number;
  readonly hx: number;
  readonly hz: number;
  readonly cos: number;
  readonly sin: number;
  readonly bottom: number;
  readonly top: number;
  /** Top height at local z = -hz and +hz. */
  readonly topA: number;
  readonly topB: number;
  readonly surface: Surface;
  readonly wallRun: boolean;
  readonly mantle: boolean;
  readonly vault: boolean;
  readonly tag: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** Marks solids already visited by the current query. */
  stamp: number;
}

export interface RayHit {
  distance: number;
  nx: number;
  ny: number;
  nz: number;
  solid: Solid;
}

export interface Support {
  y: number;
  solid: Solid;
}

export interface PushResult {
  x: number;
  z: number;
  /** Outward directions of everything that was pushed against. */
  normals: { x: number; z: number; solid: Solid }[];
}

const CELL = 8;
const cellKey = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export class CollisionWorld {
  readonly solids: Solid[] = [];
  private readonly cells = new Map<number, Solid[]>();
  private readonly found: Solid[] = [];
  private stamp = 0;

  add(spec: SolidSpec): Solid {
    const yaw = spec.yaw ?? 0;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const hx = spec.sx / 2;
    const hz = spec.sz / 2;
    const ex = Math.abs(cos) * hx + Math.abs(sin) * hz;
    const ez = Math.abs(sin) * hx + Math.abs(cos) * hz;
    const topA = spec.topStart ?? spec.top;
    const sloped = topA !== spec.top;
    const solid: Solid = {
      x: spec.x,
      z: spec.z,
      hx,
      hz,
      cos,
      sin,
      bottom: spec.bottom,
      top: Math.max(topA, spec.top),
      topA,
      topB: spec.top,
      surface: spec.surface ?? 'roof',
      wallRun: spec.wallRun ?? !sloped,
      mantle: spec.mantle ?? !sloped,
      vault: spec.vault ?? !sloped,
      tag: spec.tag ?? '',
      minX: spec.x - ex,
      maxX: spec.x + ex,
      minZ: spec.z - ez,
      maxZ: spec.z + ez,
      stamp: 0,
    };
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

  /** Solids whose bounds touch the rectangle. The array is reused by the next query. */
  private near(minX: number, maxX: number, minZ: number, maxZ: number): Solid[] {
    const out = this.found;
    out.length = 0;
    const stamp = ++this.stamp;
    const x1 = Math.floor(maxX / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let cx = Math.floor(minX / CELL); cx <= x1; cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= z1; cz++) {
        const list = this.cells.get(cellKey(cx, cz));
        if (!list) continue;
        for (const solid of list) {
          if (solid.stamp === stamp) continue;
          solid.stamp = stamp;
          if (solid.maxX < minX || solid.minX > maxX || solid.maxZ < minZ || solid.minZ > maxZ) continue;
          out.push(solid);
        }
      }
    }
    return out;
  }

  /**
   * Moves a circle out of every solid that crosses the height band `low..high`.
   * Solids that end below `low` are steps; solids that start above `high` are
   * overhead.
   */
  push(x: number, z: number, radius: number, low: number, high: number, result: PushResult): void {
    result.normals.length = 0;
    const solids = this.near(x - radius - 0.5, x + radius + 0.5, z - radius - 0.5, z + radius + 0.5);
    // A few passes settle inside corners, where one push can cause another.
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const s of solids) {
        if (s.bottom >= high || s.top <= low) continue;
        const dx = x - s.x;
        const dz = z - s.z;
        const lx = dx * s.cos - dz * s.sin;
        const lz = dx * s.sin + dz * s.cos;
        const px = clamp(lx, -s.hx, s.hx);
        const pz = clamp(lz, -s.hz, s.hz);
        if (topAt(s, pz) <= low) continue;
        let ox = lx - px;
        let oz = lz - pz;
        const d2 = ox * ox + oz * oz;
        if (d2 >= radius * radius) continue;
        let depth: number;
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2);
          ox /= d;
          oz /= d;
          depth = radius - d;
        } else {
          // Centre is inside the rectangle: leave through the nearest side.
          const gapX = s.hx - Math.abs(lx);
          const gapZ = s.hz - Math.abs(lz);
          if (gapX < gapZ) {
            ox = lx < 0 ? -1 : 1;
            oz = 0;
            depth = gapX + radius;
          } else {
            ox = 0;
            oz = lz < 0 ? -1 : 1;
            depth = gapZ + radius;
          }
        }
        const nx = ox * s.cos + oz * s.sin;
        const nz = -ox * s.sin + oz * s.cos;
        x += nx * (depth + 1e-5);
        z += nz * (depth + 1e-5);
        result.normals.push({ x: nx, z: nz, solid: s });
        moved = true;
      }
      if (!moved) break;
    }
    result.x = x;
    result.z = z;
  }

  /** Highest top under the circle that is not above `maxY`. */
  support(x: number, z: number, radius: number, maxY: number): Support | null {
    let best: Solid | null = null;
    let bestY = -Infinity;
    for (const s of this.near(x - radius, x + radius, z - radius, z + radius)) {
      const y = touchHeight(s, x, z, radius);
      if (y === null || y > maxY || y <= bestY) continue;
      best = s;
      bestY = y;
    }
    return best ? { y: bestY, solid: best } : null;
  }

  /** Lowest underside above `minY` over the circle, or Infinity in the open. */
  ceiling(x: number, z: number, radius: number, minY: number): number {
    let best = Infinity;
    for (const s of this.near(x - radius, x + radius, z - radius, z + radius)) {
      if (s.bottom < minY || s.bottom >= best) continue;
      if (touchHeight(s, x, z, radius) !== null) best = s.bottom;
    }
    return best;
  }

  /** True when a cylinder from `low` to `high` would touch nothing. */
  isFree(x: number, z: number, radius: number, low: number, high: number): boolean {
    for (const s of this.near(x - radius, x + radius, z - radius, z + radius)) {
      if (s.bottom >= high || s.top <= low) continue;
      const y = touchHeight(s, x, z, radius);
      if (y !== null && y > low) return false;
    }
    return true;
  }

  /** Nearest hit along a ray. The direction must be normalised. Slopes count as boxes. */
  raycast(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    maxDistance: number,
    accept?: (solid: Solid) => boolean,
  ): RayHit | null {
    const ex = ox + dx * maxDistance;
    const ez = oz + dz * maxDistance;
    let hit: RayHit | null = null;
    let nearest = maxDistance;
    for (const s of this.near(Math.min(ox, ex), Math.max(ox, ex), Math.min(oz, ez), Math.max(oz, ez))) {
      if (accept && !accept(s)) continue;
      const rx = ox - s.x;
      const rz = oz - s.z;
      const lx = rx * s.cos - rz * s.sin;
      const lz = rx * s.sin + rz * s.cos;
      const ldx = dx * s.cos - dz * s.sin;
      const ldz = dx * s.sin + dz * s.cos;

      let t0 = 0;
      let t1 = nearest;
      let axis = -1;
      let sign = 0;
      let miss = false;
      for (let a = 0; a < 3 && !miss; a++) {
        const o = a === 0 ? lx : a === 1 ? oy : lz;
        const d = a === 0 ? ldx : a === 1 ? dy : ldz;
        const lo = a === 0 ? -s.hx : a === 1 ? s.bottom : -s.hz;
        const hi = a === 0 ? s.hx : a === 1 ? s.top : s.hz;
        if (Math.abs(d) < 1e-9) {
          if (o < lo || o > hi) miss = true;
          continue;
        }
        let tn = (lo - o) / d;
        let tf = (hi - o) / d;
        let side = -1;
        if (tn > tf) {
          const swap = tn;
          tn = tf;
          tf = swap;
          side = 1;
        }
        if (tn > t0) {
          t0 = tn;
          axis = a;
          sign = side;
        }
        if (tf < t1) t1 = tf;
        if (t0 > t1) miss = true;
      }
      // axis stays -1 when the ray starts inside: that is not a usable surface.
      if (miss || axis < 0 || t0 >= nearest) continue;
      nearest = t0;
      const nlx = axis === 0 ? sign : 0;
      const nlz = axis === 2 ? sign : 0;
      hit = {
        distance: t0,
        nx: nlx * s.cos + nlz * s.sin,
        ny: axis === 1 ? sign : 0,
        nz: -nlx * s.sin + nlz * s.cos,
        solid: s,
      };
    }
    return hit;
  }
}

/** Top height of a solid at a local z coordinate. */
function topAt(s: Solid, localZ: number): number {
  if (s.topA === s.topB) return s.topA;
  return s.topA + (s.topB - s.topA) * ((localZ + s.hz) / (2 * s.hz));
}

/** Top height at the point of the solid closest to a circle, or null if they do not touch. */
function touchHeight(s: Solid, x: number, z: number, radius: number): number | null {
  const dx = x - s.x;
  const dz = z - s.z;
  const lx = dx * s.cos - dz * s.sin;
  const lz = dx * s.sin + dz * s.cos;
  const px = clamp(lx, -s.hx, s.hx);
  const pz = clamp(lz, -s.hz, s.hz);
  const ox = lx - px;
  const oz = lz - pz;
  if (ox * ox + oz * oz >= radius * radius) return null;
  return topAt(s, pz);
}

/** Uphill slope of a ramp (rise over run) as a ground-plane vector. */
export function slopeOf(s: Solid): { x: number; z: number } {
  const rise = (s.topB - s.topA) / (2 * s.hz);
  return { x: rise * s.sin, z: rise * s.cos };
}
