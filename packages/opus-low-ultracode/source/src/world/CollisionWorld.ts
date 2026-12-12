/**
 * Axis-aligned box collision world.
 * Every solid in the level is an AABB; the player is an AABB too (a "box capsule").
 * This keeps collision simple, deterministic and robust at high speed when combined
 * with small sub-steps in the physics update.
 */
export interface Solid {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
  /** Surface can be wall-run on. */
  wallRun?: boolean;
  /** Small obstacle meant for vaulting (visual hint only; vault logic checks height). */
  vault?: boolean;
}

export interface AABB {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
}

export class CollisionWorld {
  readonly solids: Solid[] = [];

  add(s: Solid): Solid {
    this.solids.push(s);
    return s;
  }

  /** Returns all solids overlapping the given box (strict overlap with tiny epsilon). */
  overlapping(b: AABB, out: Solid[] = [], eps = 1e-4): Solid[] {
    out.length = 0;
    for (const s of this.solids) {
      if (
        b.maxX > s.minX + eps && b.minX < s.maxX - eps &&
        b.maxY > s.minY + eps && b.minY < s.maxY - eps &&
        b.maxZ > s.minZ + eps && b.minZ < s.maxZ - eps
      ) out.push(s);
    }
    return out;
  }

  anyOverlap(b: AABB, eps = 1e-4): boolean {
    for (const s of this.solids) {
      if (
        b.maxX > s.minX + eps && b.minX < s.maxX - eps &&
        b.maxY > s.minY + eps && b.minY < s.maxY - eps &&
        b.maxZ > s.minZ + eps && b.minZ < s.maxZ - eps
      ) return true;
    }
    return false;
  }

  /** Highest solid top below `y` inside the XZ footprint, or -Infinity. */
  groundHeight(minX: number, maxX: number, minZ: number, maxZ: number, y: number): number {
    let best = -Infinity;
    for (const s of this.solids) {
      if (maxX > s.minX && minX < s.maxX && maxZ > s.minZ && minZ < s.maxZ) {
        if (s.maxY <= y + 1e-3 && s.maxY > best) best = s.maxY;
      }
    }
    return best;
  }
}
