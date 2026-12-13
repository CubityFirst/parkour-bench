import type { Vec3 } from '../types';

/** Axis-aligned box used for both collision and gameplay triggers. */
export interface SolidBox {
  readonly id: number;
  readonly min: Vec3;
  readonly max: Vec3;
  /** Solid boxes block movement. Visual-only boxes are never added to the world. */
  readonly tag: BoxTag;
}

export type BoxTag = 'solid' | 'wallrun';

export interface Aabb {
  min: Vec3;
  max: Vec3;
}

export interface MoveResult {
  /** Distance actually travelled along the axis. */
  moved: number;
  /** True when the movement was stopped by a solid box. */
  blocked: boolean;
  /** The box that stopped the movement, if any. */
  hit: SolidBox | null;
}

const EPS = 1e-4;

/**
 * Static collision world. Movement is resolved one axis at a time with an exact
 * swept test against every box, so fast movement cannot tunnel through geometry.
 */
export class CollisionWorld {
  private boxes: SolidBox[] = [];
  private nextId = 1;

  add(min: Vec3, max: Vec3, tag: BoxTag = 'solid'): SolidBox {
    const box: SolidBox = { id: this.nextId++, min, max, tag };
    this.boxes.push(box);
    return box;
  }

  getBoxes(): readonly SolidBox[] {
    return this.boxes;
  }

  /** Moves an AABB along one axis (0=x, 1=y, 2=z), stopping at the first solid box. */
  moveAxis(box: Aabb, axis: 0 | 1 | 2, delta: number): MoveResult {
    if (delta === 0) return { moved: 0, blocked: false, hit: null };
    const a1 = (axis + 1) % 3;
    const a2 = (axis + 2) % 3;
    let allowed = delta;
    let hit: SolidBox | null = null;

    for (const solid of this.boxes) {
      // Must overlap the mover on the two other axes to be in the sweep path.
      if (!overlapsOn(box, solid, a1) || !overlapsOn(box, solid, a2)) continue;

      if (delta > 0) {
        const gap = solid.min[axisKey(axis)] - box.max[axisKey(axis)];
        if (gap >= -EPS && gap < allowed) {
          allowed = Math.max(0, gap);
          hit = solid;
        }
      } else {
        const gap = box.min[axisKey(axis)] - solid.max[axisKey(axis)];
        if (gap >= -EPS && gap < -allowed) {
          allowed = -Math.max(0, gap);
          hit = solid;
        }
      }
    }

    const k = axisKey(axis);
    box.min[k] += allowed;
    box.max[k] += allowed;
    return { moved: allowed, blocked: hit !== null, hit };
  }

  /** True if the box overlaps any solid box (used for headroom and landing checks). */
  overlapsAny(box: Aabb, ignore?: SolidBox): boolean {
    for (const solid of this.boxes) {
      if (solid === ignore) continue;
      if (overlaps3(box, solid)) return true;
    }
    return false;
  }

  /** Returns the first solid box overlapping the box, or null. */
  findOverlap(box: Aabb): SolidBox | null {
    for (const solid of this.boxes) {
      if (overlaps3(box, solid)) return solid;
    }
    return null;
  }

  /** Solid boxes overlapping the given region, optionally filtered by tag. */
  boxesOverlapping(box: Aabb, tag?: BoxTag): SolidBox[] {
    return this.boxes.filter((b) => (tag === undefined || b.tag === tag) && overlaps3(box, b));
  }
}

const AXES = ['x', 'y', 'z'] as const;
type AxisKey = (typeof AXES)[number];
function axisKey(axis: number): AxisKey {
  return AXES[axis];
}

function overlapsOn(a: Aabb, b: SolidBox, axis: number): boolean {
  const k = axisKey(axis);
  return a.min[k] < b.max[k] - EPS && a.max[k] > b.min[k] + EPS;
}

export function overlaps3(a: Aabb, b: { min: Vec3; max: Vec3 }): boolean {
  return (
    a.min.x < b.max.x - EPS && a.max.x > b.min.x + EPS &&
    a.min.y < b.max.y - EPS && a.max.y > b.min.y + EPS &&
    a.min.z < b.max.z - EPS && a.max.z > b.min.z + EPS
  );
}
