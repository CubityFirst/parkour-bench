/** Static world made of axis-aligned boxes, ramps and cables. No rendering code in here. */

export interface Box {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
}

/** A sloped surface rising along +/-x or +/-z. The solid body below it is a set of ordinary boxes. */
export interface Ramp extends Box {
  axis: 'x' | 'z';
  /** +1 when the high end is at the max side of the axis. */
  sign: 1 | -1;
}

export interface Cable {
  ax: number; ay: number; az: number;
  bx: number; by: number; bz: number;
}

export function overlaps(a: Box, b: Box): boolean {
  return a.minX < b.maxX && a.maxX > b.minX &&
    a.minY < b.maxY && a.maxY > b.minY &&
    a.minZ < b.maxZ && a.maxZ > b.minZ;
}

export function rampSlope(r: Ramp): number {
  const run = r.axis === 'x' ? r.maxX - r.minX : r.maxZ - r.minZ;
  return (r.maxY - r.minY) / run;
}

export class CollisionWorld {
  readonly ramps: Ramp[] = [];
  readonly cables: Cable[] = [];
  private readonly cells = new Map<string, Box[]>();
  private readonly cellSize = 16;
  private readonly found = new Set<Box>();

  addBox(box: Box): void {
    const c = this.cellSize;
    for (let x = Math.floor(box.minX / c); x <= Math.floor(box.maxX / c); x++) {
      for (let z = Math.floor(box.minZ / c); z <= Math.floor(box.maxZ / c); z++) {
        const key = `${x},${z}`;
        const cell = this.cells.get(key);
        if (cell) cell.push(box);
        else this.cells.set(key, [box]);
      }
    }
  }

  /** Broad phase: fills `out` with every box within `radius` horizontally. */
  gather(x: number, z: number, radius: number, out: Box[]): Box[] {
    const c = this.cellSize;
    out.length = 0;
    this.found.clear();
    for (let cx = Math.floor((x - radius) / c); cx <= Math.floor((x + radius) / c); cx++) {
      for (let cz = Math.floor((z - radius) / c); cz <= Math.floor((z + radius) / c); cz++) {
        for (const box of this.cells.get(`${cx},${cz}`) ?? []) {
          if (this.found.has(box)) continue;
          this.found.add(box);
          out.push(box);
        }
      }
    }
    return out;
  }

  /**
   * Highest ramp surface under a square footprint, or null. The leading (uphill) edge of the
   * footprint is used, so the body never sinks into the solid steps hidden below the surface.
   */
  rampAt(x: number, z: number, half: number): { ramp: Ramp; y: number } | null {
    let best: { ramp: Ramp; y: number } | null = null;
    for (const ramp of this.ramps) {
      if (x + half <= ramp.minX || x - half >= ramp.maxX || z + half <= ramp.minZ || z - half >= ramp.maxZ) continue;
      const centre = ramp.axis === 'x' ? x : z;
      const lo = ramp.axis === 'x' ? ramp.minX : ramp.minZ;
      const hi = ramp.axis === 'x' ? ramp.maxX : ramp.maxZ;
      const lead = Math.min(hi, Math.max(lo, centre + half * ramp.sign));
      const k = ramp.sign > 0 ? (lead - lo) / (hi - lo) : (hi - lead) / (hi - lo);
      const y = ramp.minY + k * (ramp.maxY - ramp.minY);
      if (!best || y > best.y) best = { ramp, y };
    }
    return best;
  }
}
