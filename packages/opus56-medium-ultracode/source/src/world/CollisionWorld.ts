/** Axis-aligned box in world space. */
export interface Box {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
}

/** A solid wedge. It climbs from minY to maxY along +/- X or Z. */
export interface RampShape extends Box {
  axis: 'x' | 'z';
  /** 1 climbs towards the positive end of the axis, -1 towards the negative. */
  dir: 1 | -1;
}

export type Axis = 'x' | 'y' | 'z';

export interface SweepResult<T extends Box> {
  moved: number;
  hit: T | null;
}

const CELL = 8;
const SKIN = 0.0005;
/** Overlaps thinner than this are rounding error and count as touching. */
const CONTACT = 1e-4;

export function boxesOverlap(a: Box, b: Box): boolean {
  return a.minX < b.maxX && a.maxX > b.minX
    && a.minY < b.maxY && a.maxY > b.minY
    && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/**
 * Static world made of boxes and ramps, bucketed in a flat grid.
 *
 * Movement is resolved one axis at a time with exact sweeps: the mover travels
 * to the nearest face in its path however far it moves in a step, so speed can
 * never carry it through a thin wall.
 */
export class CollisionWorld<T extends Box = Box> {
  private readonly cells = new Map<number, number[]>();
  private readonly stamps: Uint32Array;
  private stamp = 0;
  private readonly found: T[] = [];
  private readonly region: Box = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(readonly solids: readonly T[], readonly ramps: readonly RampShape[] = []) {
    this.stamps = new Uint32Array(solids.length);
    solids.forEach((solid, index) => {
      this.forEachCell(solid, (key) => {
        const bucket = this.cells.get(key);
        if (bucket) bucket.push(index);
        else this.cells.set(key, [index]);
      });
    });
  }

  /** Solids overlapping the region. The array is reused by the next call. */
  query(region: Box): readonly T[] {
    this.found.length = 0;
    const stamp = ++this.stamp;
    this.forEachCell(region, (key) => {
      const bucket = this.cells.get(key);
      if (!bucket) return;
      for (const index of bucket) {
        if (this.stamps[index] === stamp) continue;
        this.stamps[index] = stamp;
        if (boxesOverlap(region, this.solids[index])) this.found.push(this.solids[index]);
      }
    });
    return this.found;
  }

  isFree(region: Box): boolean {
    return this.query(region).length === 0;
  }

  /** How far `box` can travel along one axis before touching a solid. */
  sweep(box: Box, axis: Axis, delta: number): SweepResult<T> {
    const r = Object.assign(this.region, box);
    const lo = axis === 'x' ? 'minX' : axis === 'y' ? 'minY' : 'minZ';
    const hi = axis === 'x' ? 'maxX' : axis === 'y' ? 'maxY' : 'maxZ';
    // Look one skin further than the move, so a slow creep cannot use it up.
    if (delta > 0) r[hi] += delta + SKIN;
    else r[lo] += delta - SKIN;

    let moved = delta;
    let hit: T | null = null;
    for (const solid of this.query(r)) {
      // Something already overlapped cannot block: this is what lets a mover
      // walk out of an unexpected overlap instead of being welded in place.
      if (boxesOverlap(box, solid) && Math.min(box[hi] - solid[lo], solid[hi] - box[lo]) > CONTACT) continue;
      if (delta > 0) {
        const room = solid[lo] - box[hi] - SKIN;
        if (room < moved) { moved = Math.max(0, room); hit = solid; }
      } else {
        const room = solid[hi] - box[lo] + SKIN;
        if (room > moved) { moved = Math.min(0, room); hit = solid; }
      }
    }
    return { moved, hit };
  }

  /** Highest ramp surface at a point, or null when no ramp covers it. */
  rampAt(x: number, z: number): { ramp: RampShape; height: number } | null {
    let best: { ramp: RampShape; height: number } | null = null;
    for (const ramp of this.ramps) {
      if (x < ramp.minX || x > ramp.maxX || z < ramp.minZ || z > ramp.maxZ) continue;
      const height = rampHeight(ramp, x, z);
      if (!best || height > best.height) best = { ramp, height };
    }
    return best;
  }

  private forEachCell(box: Box, visit: (key: number) => void): void {
    const x1 = Math.floor(box.maxX / CELL);
    const z1 = Math.floor(box.maxZ / CELL);
    for (let x = Math.floor(box.minX / CELL); x <= x1; x++) {
      for (let z = Math.floor(box.minZ / CELL); z <= z1; z++) visit((x + 2048) * 4096 + (z + 2048));
    }
  }
}

export function rampHeight(ramp: RampShape, x: number, z: number): number {
  const along = ramp.axis === 'x'
    ? (x - ramp.minX) / (ramp.maxX - ramp.minX)
    : (z - ramp.minZ) / (ramp.maxZ - ramp.minZ);
  const t = Math.min(1, Math.max(0, ramp.dir > 0 ? along : 1 - along));
  return ramp.minY + (ramp.maxY - ramp.minY) * t;
}

/** Signed rise per metre for travel along (dx, dz). */
export function rampSlope(ramp: RampShape, dx: number, dz: number): number {
  const run = ramp.axis === 'x' ? ramp.maxX - ramp.minX : ramp.maxZ - ramp.minZ;
  return ((ramp.maxY - ramp.minY) / run) * ramp.dir * (ramp.axis === 'x' ? dx : dz);
}
