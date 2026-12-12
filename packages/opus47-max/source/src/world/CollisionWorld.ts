import * as THREE from "three";

export type BoxTag =
  | "solid"
  | "wallRun"
  | "vault"
  | "checkpoint"
  | "finish"
  | "hazard";

export interface CBox {
  // Axis-aligned bounding box in world space.
  min: THREE.Vector3;
  max: THREE.Vector3;
  solid: boolean;
  wallRun: boolean;
  vault: boolean;
  checkpoint: number | null;
  finish: boolean;
  // Optional metadata for debug/labels.
  tag?: string;
}

export interface SweepHit {
  axis: 0 | 1 | 2; // 0 = x, 1 = y, 2 = z
  normal: number;  // +1 or -1
  box: CBox;
}

export class CollisionWorld {
  readonly boxes: CBox[] = [];

  /** The playable y-level below which the player respawns. */
  killY = -20;

  addBox(partial: Partial<CBox> & { min: THREE.Vector3; max: THREE.Vector3 }): CBox {
    const box: CBox = {
      min: partial.min.clone(),
      max: partial.max.clone(),
      solid: partial.solid ?? true,
      wallRun: partial.wallRun ?? false,
      vault: partial.vault ?? false,
      checkpoint: partial.checkpoint ?? null,
      finish: partial.finish ?? false,
      tag: partial.tag,
    };
    this.boxes.push(box);
    return box;
  }

  /** AABB from center + half extents. */
  addFromCenter(
    cx: number, cy: number, cz: number,
    hx: number, hy: number, hz: number,
    opts: Partial<CBox> = {},
  ): CBox {
    return this.addBox({
      min: new THREE.Vector3(cx - hx, cy - hy, cz - hz),
      max: new THREE.Vector3(cx + hx, cy + hy, cz + hz),
      ...opts,
    });
  }

  /** AABB from corner + size (y is bottom). */
  addSlab(
    cx: number, bottomY: number, cz: number,
    sx: number, sy: number, sz: number,
    opts: Partial<CBox> = {},
  ): CBox {
    return this.addBox({
      min: new THREE.Vector3(cx - sx / 2, bottomY, cz - sz / 2),
      max: new THREE.Vector3(cx + sx / 2, bottomY + sy, cz + sz / 2),
      ...opts,
    });
  }

  /** True if two AABBs overlap (inclusive at zero overlap). */
  static aabbOverlap(aMin: THREE.Vector3, aMax: THREE.Vector3, b: CBox): boolean {
    return (
      aMax.x > b.min.x && aMin.x < b.max.x &&
      aMax.y > b.min.y && aMin.y < b.max.y &&
      aMax.z > b.min.z && aMin.z < b.max.z
    );
  }

  /** Any box of the given predicate type overlapping aabb. */
  anyOverlap(
    aMin: THREE.Vector3,
    aMax: THREE.Vector3,
    predicate: (b: CBox) => boolean,
  ): CBox | null {
    for (const b of this.boxes) {
      if (!predicate(b)) continue;
      if (CollisionWorld.aabbOverlap(aMin, aMax, b)) return b;
    }
    return null;
  }

  /** All boxes of the given predicate type overlapping aabb. */
  allOverlap(
    aMin: THREE.Vector3,
    aMax: THREE.Vector3,
    predicate: (b: CBox) => boolean,
  ): CBox[] {
    const out: CBox[] = [];
    for (const b of this.boxes) {
      if (!predicate(b)) continue;
      if (CollisionWorld.aabbOverlap(aMin, aMax, b)) out.push(b);
    }
    return out;
  }

  /**
   * Sweep an AABB along a single axis and return the first blocking solid.
   * Returns the maximum distance the player can safely travel along that axis.
   * Direction `d` is the signed distance to move.
   */
  sweepAxis(
    min: THREE.Vector3,
    max: THREE.Vector3,
    axis: 0 | 1 | 2,
    d: number,
  ): { distance: number; hit: CBox | null } {
    if (d === 0) return { distance: 0, hit: null };

    const minArr = [min.x, min.y, min.z];
    const maxArr = [max.x, max.y, max.z];

    // Other two axes
    const o1 = (axis + 1) % 3 as 0 | 1 | 2;
    const o2 = (axis + 2) % 3 as 0 | 1 | 2;

    const aMin1 = minArr[o1], aMax1 = maxArr[o1];
    const aMin2 = minArr[o2], aMax2 = maxArr[o2];
    const aMinA = minArr[axis], aMaxA = maxArr[axis];

    let best = d;
    let bestHit: CBox | null = null;

    for (const b of this.boxes) {
      if (!b.solid) continue;

      const bMin = [b.min.x, b.min.y, b.min.z];
      const bMax = [b.max.x, b.max.y, b.max.z];

      // Overlap on other axes required (with an epsilon) so edges don't false-catch.
      const eps = 1e-5;
      if (aMax1 <= bMin[o1] + eps || aMin1 >= bMax[o1] - eps) continue;
      if (aMax2 <= bMin[o2] + eps || aMin2 >= bMax[o2] - eps) continue;

      let allowed: number;
      if (d > 0) {
        const gap = bMin[axis] - aMaxA;
        if (gap < 0) continue; // already overlapping; skip (we treat as non-blocking this step)
        allowed = gap;
      } else {
        const gap = bMax[axis] - aMinA;
        if (gap > 0) continue;
        allowed = gap;
      }

      if (d > 0) {
        if (allowed < best) {
          best = allowed;
          bestHit = b;
        }
      } else {
        if (allowed > best) {
          best = allowed;
          bestHit = b;
        }
      }
    }

    return { distance: best, hit: bestHit };
  }

  /**
   * Move an AABB by dx,dy,dz while resolving collisions axis-by-axis.
   * Returns which axes collided (so callers can zero velocity on those axes).
   */
  moveAABB(
    min: THREE.Vector3,
    max: THREE.Vector3,
    dx: number,
    dy: number,
    dz: number,
  ): { x: CBox | null; y: CBox | null; z: CBox | null; delta: THREE.Vector3 } {
    const delta = new THREE.Vector3();
    const order: (0 | 1 | 2)[] = [1, 0, 2]; // y first so standing on top is stable
    const amounts = [dx, dy, dz];
    const hits: (CBox | null)[] = [null, null, null];

    for (const axis of order) {
      const d = amounts[axis];
      if (d === 0) continue;
      const res = this.sweepAxis(min, max, axis, d);
      // shift aabb
      if (axis === 0) {
        min.x += res.distance;
        max.x += res.distance;
        delta.x = res.distance;
      } else if (axis === 1) {
        min.y += res.distance;
        max.y += res.distance;
        delta.y = res.distance;
      } else {
        min.z += res.distance;
        max.z += res.distance;
        delta.z = res.distance;
      }
      hits[axis] = res.hit;
    }

    return { x: hits[0], y: hits[1], z: hits[2], delta };
  }

  /**
   * Detect a wall-runnable surface adjacent to the given AABB along a horizontal direction.
   * Returns the chosen surface's normal (pointing away from the wall) and the hit box.
   */
  findWallRun(
    min: THREE.Vector3,
    max: THREE.Vector3,
    facingX: number,
    facingZ: number,
    probeDist: number,
  ): { normal: THREE.Vector3; box: CBox } | null {
    // Probe in the 4 cardinal directions and pick a wallRun box adjacent to either side
    // perpendicular to facing direction.
    const dirs: [number, number][] = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
    ];
    let best: { normal: THREE.Vector3; box: CBox; dist: number } | null = null;
    for (const [dx, dz] of dirs) {
      // Must be roughly perpendicular to facing: dot with facing should be small.
      const dot = dx * facingX + dz * facingZ;
      if (Math.abs(dot) > 0.5) continue;

      const axis: 0 | 2 = dx !== 0 ? 0 : 2;
      const d = (axis === 0 ? dx : dz) * probeDist;
      const res = this.sweepAxis(min, max, axis, d);
      if (res.hit && res.hit.wallRun) {
        const dist = Math.abs(res.distance);
        if (!best || dist < best.dist) {
          best = {
            normal: new THREE.Vector3(-dx, 0, -dz),
            box: res.hit,
            dist,
          };
        }
      }
    }
    return best ? { normal: best.normal, box: best.box } : null;
  }

  /** Find the top-most box the AABB would land on if dropped. */
  groundBelow(
    min: THREE.Vector3,
    max: THREE.Vector3,
    maxDrop: number,
  ): { y: number; box: CBox } | null {
    const res = this.sweepAxis(min, max, 1, -maxDrop);
    if (res.hit) {
      return { y: res.hit.max.y, box: res.hit };
    }
    return null;
  }
}
