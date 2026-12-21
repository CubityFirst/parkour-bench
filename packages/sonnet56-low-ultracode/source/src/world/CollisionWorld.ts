import type { Vec3 } from '../core/math.ts';

/** Visual + behavioural category of a solid. The renderer picks meshes from this. */
export type SolidKind =
  | 'roof'     // a building: walkable top, facade sides
  | 'ledge'    // raised concrete block on a roof
  | 'wall'     // tall panel meant for wall running (red)
  | 'vault'    // low obstacle meant to be vaulted (red)
  | 'duct'     // overhead duct to slide under (red)
  | 'post'     // support leg
  | 'unit'     // air-conditioning unit / rooftop clutter
  | 'parapet'  // low roof edge
  | 'bridge'   // narrow walkway
  | 'spring';  // springboard pad

export interface Solid {
  id: number;
  kind: SolidKind;
  min: Vec3;
  max: Vec3;
  /** accent colour requested by the level author */
  red: boolean;
}

export interface Box { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number; }

const EPS = 1e-4;

export class CollisionWorld {
  readonly solids: readonly Solid[];
  constructor(solids: readonly Solid[]) { this.solids = solids; }

  /** First solid strictly overlapping the box (touching faces do not count). */
  overlap(b: Box): Solid | null {
    for (const s of this.solids) {
      if (
        b.minX < s.max.x - EPS && b.maxX > s.min.x + EPS &&
        b.minY < s.max.y - EPS && b.maxY > s.min.y + EPS &&
        b.minZ < s.max.z - EPS && b.maxZ > s.min.z + EPS
      ) return s;
    }
    return null;
  }

  overlapAll(b: Box): Solid[] {
    return this.solids.filter((s) =>
      b.minX < s.max.x - EPS && b.maxX > s.min.x + EPS &&
      b.minY < s.max.y - EPS && b.maxY > s.min.y + EPS &&
      b.minZ < s.max.z - EPS && b.maxZ > s.min.z + EPS);
  }

  /** Player-shaped box with its feet at p. */
  static body(p: Vec3, radius: number, height: number): Box {
    return {
      minX: p.x - radius, maxX: p.x + radius,
      minY: p.y, maxY: p.y + height,
      minZ: p.z - radius, maxZ: p.z + radius,
    };
  }

  free(p: Vec3, radius: number, height: number): boolean {
    return this.overlap(CollisionWorld.body(p, radius, height)) === null;
  }

  /**
   * Move a body along one axis, stopping flush against the first solid. Long moves are
   * swept in small increments so that fast bodies cannot tunnel through thin geometry.
   * Returns the solid that blocked the move, if any. Mutates p.
   */
  moveAxis(p: Vec3, axis: 'x' | 'y' | 'z', delta: number, radius: number, height: number): Solid | null {
    const steps = Math.max(1, Math.ceil(Math.abs(delta) / 0.2));
    const inc = delta / steps;
    for (let i = 0; i < steps; i++) {
      p[axis] += inc;
      const hits = this.overlapAll(CollisionWorld.body(p, radius, height));
      if (hits.length === 0) continue;
      let blocker = hits[0]!;
      if (inc > 0) {
        for (const h of hits) if (h.min[axis] < blocker.min[axis]) blocker = h;
        p[axis] = blocker.min[axis] - (axis === 'y' ? height : radius);
      } else {
        for (const h of hits) if (h.max[axis] > blocker.max[axis]) blocker = h;
        p[axis] = blocker.max[axis] + (axis === 'y' ? 0 : radius);
      }
      return blocker;
    }
    return null;
  }
}
