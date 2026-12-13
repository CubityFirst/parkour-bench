import { AABB, V3, copy, v3 } from "../util/vec";

/**
 * Lightweight AABB collision world.
 * No three.js: pure numbers, so the whole physics stack runs in Node tests.
 */

export const EPS = 0.001;

export interface Collider {
  min: V3;
  max: V3;
  /** Tall vertical surfaces the player may wall-run on. */
  wallRun?: boolean;
}

export interface MoveHit {
  axis: "x" | "y" | "z";
  collider: Collider;
  /** Contact normal pointing from the wall toward the player. */
  normal: V3;
}

export interface MoveResult {
  pos: V3;
  vel: V3;
  hits: MoveHit[];
  /** Landed on top of a surface this move (hit was below, moving down). */
  ground: boolean;
  /** Hit head on something while moving up. */
  ceiling: boolean;
}

export interface CastHit {
  collider: Collider;
  normal: V3;
}

const overlaps = (bMin: V3, bMax: V3, c: Collider): boolean =>
  bMin.x < c.max.x &&
  bMax.x > c.min.x &&
  bMin.y < c.max.y &&
  bMax.y > c.min.y &&
  bMin.z < c.max.z &&
  bMax.z > c.min.z;

/** Minimal-translation normal: direction from collider surface toward the box. */
export function contactNormal(boxMin: V3, boxMax: V3, c: Collider): V3 {
  const dMinX = boxMax.x - c.min.x;
  const dMaxX = c.max.x - boxMin.x;
  const dMinY = boxMax.y - c.min.y;
  const dMaxY = c.max.y - boxMin.y;
  const dMinZ = boxMax.z - c.min.z;
  const dMaxZ = c.max.z - boxMin.z;

  const dx = Math.min(dMinX, dMaxX);
  const dy = Math.min(dMinY, dMaxY);
  const dz = Math.min(dMinZ, dMaxZ);

  if (dx <= dy && dx <= dz) return v3(dMinX < dMaxX ? -1 : 1, 0, 0);
  if (dy < dx && dy <= dz) return v3(0, dMinY < dMaxY ? -1 : 1, 0);
  return v3(0, 0, dMinZ < dMaxZ ? -1 : 1);
}

export class CollisionWorld {
  colliders: Collider[] = [];

  constructor(colliders: Collider[] = []) {
    this.colliders = colliders;
  }

  addBox(min: V3, max: V3, opts: { wallRun?: boolean } = {}): Collider {
    const c: Collider = { min: copy(min), max: copy(max), ...opts };
    this.colliders.push(c);
    return c;
  }

  /** Cheap overlap query, optional exclude. */
  overlapsBox(bMin: V3, bMax: V3, except?: Collider): boolean {
    for (const c of this.colliders) {
      if (c === except) continue;
      if (overlaps(bMin, bMax, c)) return true;
    }
    return false;
  }

  /** First collider overlapping a box. */
  probeBox(bMin: V3, bMax: V3, except?: Collider): Collider | null {
    for (const c of this.colliders) {
      if (c === except) continue;
      if (overlaps(bMin, bMax, c)) return c;
    }
    return null;
  }

  /** First collider containing a point (tiny epsilon inflate). */
  probePoint(p: V3, pad = 0.01): Collider | null {
    for (const c of this.colliders) {
      if (
        p.x > c.min.x - pad &&
        p.x < c.max.x + pad &&
        p.y > c.min.y - pad &&
        p.y < c.max.y + pad &&
        p.z > c.min.z - pad &&
        p.z < c.max.z + pad
      ) {
        return c;
      }
    }
    return null;
  }

  /** Derived AABB helper. */
  boxFromPoint(p: V3, half: { hw: number; h: number }): AABB {
    return {
      min: v3(p.x - half.hw, p.y, p.z - half.hw),
      max: v3(p.x + half.hw, p.y + half.h, p.z + half.hw),
    };
  }

  /**
   * Sweep a box along a delta, returning the first hit with a contact normal.
   * Used for wall-run detection.
   */
  boxCast(bMin: V3, bMax: V3, delta: V3): CastHit | null {
    const dist = Math.hypot(delta.x, delta.y, delta.z);
    if (dist < 1e-6) return null;
    const steps = Math.min(24, Math.max(1, Math.ceil(dist / 0.08)));
    let prevMin = copy(bMin);
    let prevMax = copy(bMax);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const curMin = v3(bMin.x + delta.x * t, bMin.y + delta.y * t, bMin.z + delta.z * t);
      const curMax = v3(bMax.x + delta.x * t, bMax.y + delta.y * t, bMax.z + delta.z * t);
      for (const c of this.colliders) {
        if (overlaps(curMin, curMax, c)) {
          // Normal from the *previous* (non-overlapping) pose for stability.
          return { collider: c, normal: contactNormal(prevMin, prevMax, c) };
        }
      }
      prevMin = curMin;
      prevMax = curMax;
    }
    return null;
  }

  /**
   * Axis-separated movement of a box through the world.
   * `pos` is the box base point (feet center); `half` = { hw: half width, h: height }.
   * Resolves each axis independently: X, then Z, then Y (Y last so ground
   * support is correct after horizontal resolution).
   */
  moveBox(pos: V3, half: { hw: number; h: number }, vel: V3, dt: number, result?: MoveResult): MoveResult {
    const out: MoveResult = result ?? { pos: copy(pos), vel: copy(vel), hits: [], ground: false, ceiling: false };

    const pass = (axis: "x" | "y" | "z") => {
      const v = out.vel[axis];
      const d = v * dt;
      if (Math.abs(d) < 1e-9) return;

      // Remember where the box was before this axis move: face-crossing is
      // resolved by the face we actually crossed, which keeps edge landings
      // and diagonal approaches from snapping the wrong way.
      const prev = out.pos[axis];
      out.pos[axis] += d;

      for (let guard = 0; guard < 4; guard++) {
        if (guard > 0 && Math.abs(out.vel[axis]) < 1e-9) break;

        const bMin = v3(out.pos.x - half.hw, out.pos.y, out.pos.z - half.hw);
        const bMax = v3(out.pos.x + half.hw, out.pos.y + half.h, out.pos.z + half.hw);

        let hit: Collider | null = null;
        for (const c of this.colliders) {
          if (overlaps(bMin, bMax, c)) {
            hit = c;
            break;
          }
        }
        if (!hit) break;

        // Horizontal passes: if the box is fully above the collider's top
        // (drops in from above) or fully below its bottom (passes underneath),
        // don't resolve horizontally — the vertical pass takes care of it.
        if (axis !== "y") {
          const aboveTop = bMin.y >= hit.max.y - EPS;
          const belowBottom = bMax.y <= hit.min.y + EPS;
          if (aboveTop || belowBottom) break;
        }

        const lowEdge = axis === "y" ? prev : prev - half.hw;
        const highEdge = axis === "y" ? prev + half.h : prev + half.hw;

        let normal: V3;
        let crossedFace: "min" | "max" | null = null;
        if (d > 0 && lowEdge <= hit.min[axis] + EPS) {
          crossedFace = "min"; // entered through the -axis face
        } else if (d < 0 && highEdge >= hit.max[axis] - EPS) {
          crossedFace = "max"; // entered through the +axis face
        }

        if (crossedFace === "min") {
          out.pos[axis] = hit.min[axis] - (axis === "y" ? half.h : half.hw) - EPS;
          out.vel[axis] = Math.min(0, out.vel[axis]);
          normal = axis === "x" ? v3(-1, 0, 0) : axis === "z" ? v3(0, 0, -1) : v3(0, -1, 0);
        } else if (crossedFace === "max") {
          out.pos[axis] = hit.max[axis] + (axis === "y" ? 0 : half.hw) + EPS;
          out.vel[axis] = Math.max(0, out.vel[axis]);
          normal = axis === "x" ? v3(1, 0, 0) : axis === "z" ? v3(0, 0, 1) : v3(0, 1, 0);
        } else {
          // Residual overlap from another axis' move — leave it for that axis.
          break;
        }

        out.hits.push({ axis, collider: hit, normal });
        if (axis === "y" && d <= 0) out.ground = true;
        if (axis === "y" && d > 0) out.ceiling = true;
      }
    };

    pass("x");
    pass("z");
    pass("y");

    return out;
  }
}
