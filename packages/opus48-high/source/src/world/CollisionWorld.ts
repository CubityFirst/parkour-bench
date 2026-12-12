/**
 * CollisionWorld — axis-aligned box collision for the player capsule
 * (approximated as an AABB). Simple, robust, and fast: the whole level is a
 * list of boxes, and the player is swept against them axis-by-axis with
 * sub-stepping so high speeds never tunnel through thin walls.
 *
 * Tags let gameplay code ask questions like "is there a wall-runnable surface
 * to my right?" without a general raycaster.
 */

import * as THREE from 'three';

export type SurfaceTag =
  | 'roof'
  | 'wall'
  | 'wallrun'
  | 'obstacle'
  | 'vault'
  | 'glass'
  | 'rail'
  | 'prop';

export interface Collider {
  box: THREE.Box3;
  tag: SurfaceTag;
  /** Surfaces flagged solid participate in movement resolution (default true). */
  solid: boolean;
}

export interface MoveResult {
  onGround: boolean;
  hitCeiling: boolean;
  hitWallX: boolean;
  hitWallZ: boolean;
  groundTag: SurfaceTag | null;
}

export interface WallHit {
  /** Outward normal of the wall face the player is beside (points away from wall). */
  normal: THREE.Vector3;
  tag: SurfaceTag;
  /** Distance from the player's side to the wall face. */
  distance: number;
}

const EPS = 1e-3;
/** Max displacement resolved per sub-step; smaller than any thin wall. */
const MAX_STEP = 0.2;

export class CollisionWorld {
  readonly colliders: Collider[] = [];
  /** Broad-phase: colliders sorted later; for this level sizes, brute force is fine. */

  add(box: THREE.Box3, tag: SurfaceTag, solid = true): Collider {
    const c: Collider = { box, tag, solid };
    this.colliders.push(c);
    return c;
  }

  addMinMax(
    minx: number,
    miny: number,
    minz: number,
    maxx: number,
    maxy: number,
    maxz: number,
    tag: SurfaceTag,
    solid = true,
  ): Collider {
    return this.add(
      new THREE.Box3(
        new THREE.Vector3(minx, miny, minz),
        new THREE.Vector3(maxx, maxy, maxz),
      ),
      tag,
      solid,
    );
  }

  /**
   * Move an AABB (defined by its centre and half-extents) by `velocity * dt`,
   * resolving against all solid colliders. Mutates `center` and `velocity`.
   * Resolution order is X, Z (horizontal) then Y (vertical), each sub-stepped.
   */
  moveAABB(
    center: THREE.Vector3,
    half: THREE.Vector3,
    velocity: THREE.Vector3,
    dt: number,
  ): MoveResult {
    const result: MoveResult = {
      onGround: false,
      hitCeiling: false,
      hitWallX: false,
      hitWallZ: false,
      groundTag: null,
    };

    // Horizontal first so we can then detect & snap to ground cleanly.
    if (this.sweepAxis(center, half, 0, velocity.x * dt)) {
      velocity.x = 0;
      result.hitWallX = true;
    }
    if (this.sweepAxis(center, half, 2, velocity.z * dt)) {
      velocity.z = 0;
      result.hitWallZ = true;
    }

    const yHit = this.sweepAxisTagged(center, half, 1, velocity.y * dt);
    if (yHit.collided) {
      if (velocity.y <= 0) {
        result.onGround = true;
        result.groundTag = yHit.tag;
      } else {
        result.hitCeiling = true;
      }
      velocity.y = 0;
    }

    return result;
  }

  /** Sweep a single axis; returns true if a collision stopped the motion. */
  private sweepAxis(
    center: THREE.Vector3,
    half: THREE.Vector3,
    axis: 0 | 1 | 2,
    delta: number,
  ): boolean {
    return this.sweepAxisTagged(center, half, axis, delta).collided;
  }

  private sweepAxisTagged(
    center: THREE.Vector3,
    half: THREE.Vector3,
    axis: 0 | 1 | 2,
    delta: number,
  ): { collided: boolean; tag: SurfaceTag | null } {
    if (delta === 0) return { collided: false, tag: null };
    const comp: ('x' | 'y' | 'z')[] = ['x', 'y', 'z'];
    const a = comp[axis];
    const steps = Math.max(1, Math.ceil(Math.abs(delta) / MAX_STEP));
    const stepDelta = delta / steps;
    let collided = false;
    let tag: SurfaceTag | null = null;

    for (let s = 0; s < steps; s++) {
      center[a] += stepDelta;
      let correctedThisStep = false;

      for (const c of this.colliders) {
        if (!c.solid) continue;
        if (!this.overlaps(center, half, c.box)) continue;

        // Snap flush against the face we're moving toward.
        if (stepDelta > 0) {
          center[a] = c.box.min[a] - half[a] - EPS;
        } else {
          center[a] = c.box.max[a] + half[a] + EPS;
        }
        collided = true;
        correctedThisStep = true;
        tag = c.tag;
      }

      if (correctedThisStep) break; // flush now; further sub-steps would re-hit
    }

    return { collided, tag };
  }

  /** AABB overlap test with a tiny epsilon shrink to avoid sticking when flush. */
  private overlaps(center: THREE.Vector3, half: THREE.Vector3, box: THREE.Box3): boolean {
    return (
      center.x - half.x < box.max.x - EPS &&
      center.x + half.x > box.min.x + EPS &&
      center.y - half.y < box.max.y - EPS &&
      center.y + half.y > box.min.y + EPS &&
      center.z - half.z < box.max.z - EPS &&
      center.z + half.z > box.min.z + EPS
    );
  }

  /**
   * Ground probe: is there a solid surface within `reach` below the feet?
   * Uses a thin, slightly inset slab so standing on a ledge edge still counts.
   * Returns the ground top Y and tag if found.
   */
  sampleGround(
    center: THREE.Vector3,
    half: THREE.Vector3,
    reach = 0.18,
  ): { hit: boolean; y: number; tag: SurfaceTag | null } {
    const feetY = center.y - half.y;
    const inset = Math.min(half.x, half.z) * 0.9;
    const minX = center.x - inset;
    const maxX = center.x + inset;
    const minZ = center.z - inset;
    const maxZ = center.z + inset;
    const probeMinY = feetY - reach;
    const probeMaxY = feetY + EPS;

    let best = -Infinity;
    let tag: SurfaceTag | null = null;
    for (const c of this.colliders) {
      if (!c.solid) continue;
      const b = c.box;
      if (b.max.x <= minX || b.min.x >= maxX) continue;
      if (b.max.z <= minZ || b.min.z >= maxZ) continue;
      if (b.max.y < probeMinY || b.min.y > probeMaxY) continue;
      // Candidate top surface must be at/below feet and within reach.
      if (b.max.y <= probeMaxY && b.max.y >= probeMinY) {
        if (b.max.y > best) {
          best = b.max.y;
          tag = c.tag;
        }
      }
    }
    return best > -Infinity
      ? { hit: true, y: best, tag }
      : { hit: false, y: 0, tag: null };
  }

  /**
   * Probe for a wall to one side of the player. `side` is a unit horizontal
   * vector pointing away from the player toward the candidate wall. Returns the
   * nearest wall-runnable/solid face within `reach`.
   */
  probeWall(
    center: THREE.Vector3,
    half: THREE.Vector3,
    side: THREE.Vector3,
    reach = 0.55,
  ): WallHit | null {
    // Build a thin probe box extending from the player's side outward.
    const px = center.x + side.x * (half.x + reach * 0.5);
    const pz = center.z + side.z * (half.z + reach * 0.5);
    const hx = Math.abs(side.x) > 0.5 ? reach * 0.5 : half.x;
    const hz = Math.abs(side.z) > 0.5 ? reach * 0.5 : half.z;
    const hy = half.y * 0.7;

    const minX = px - hx;
    const maxX = px + hx;
    const minZ = pz - hz;
    const maxZ = pz + hz;
    const minY = center.y - hy;
    const maxY = center.y + hy;

    let bestDist = Infinity;
    let best: WallHit | null = null;

    for (const c of this.colliders) {
      if (!c.solid) continue;
      if (c.tag !== 'wallrun' && c.tag !== 'wall' && c.tag !== 'glass') continue;
      const b = c.box;
      if (b.max.x <= minX || b.min.x >= maxX) continue;
      if (b.max.z <= minZ || b.min.z >= maxZ) continue;
      if (b.max.y <= minY || b.min.y >= maxY) continue;

      // Wall must be tall enough to run on.
      if (b.max.y - b.min.y < 1.2) continue;

      // Determine the face normal (opposite of `side`) and distance.
      let dist: number;
      if (Math.abs(side.x) > 0.5) {
        dist =
          side.x > 0 ? b.min.x - (center.x + half.x) : center.x - half.x - b.max.x;
      } else {
        dist =
          side.z > 0 ? b.min.z - (center.z + half.z) : center.z - half.z - b.max.z;
      }
      if (dist < -0.05 || dist > reach) continue;
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          normal: new THREE.Vector3(-side.x, 0, -side.z),
          tag: c.tag,
          distance: Math.max(0, dist),
        };
      }
    }
    return best;
  }

  /**
   * Forward probe for vaultable obstacles / mantleable ledges directly ahead.
   * Returns the top Y of the obstacle in front if its top lies within the
   * given height window above the feet, else null.
   */
  probeLedge(
    center: THREE.Vector3,
    half: THREE.Vector3,
    forward: THREE.Vector3,
    reach: number,
    minTopAboveFeet: number,
    maxTopAboveFeet: number,
  ): { top: number; tag: SurfaceTag } | null {
    const feetY = center.y - half.y;
    const px = center.x + forward.x * (half.x + reach * 0.5);
    const pz = center.z + forward.z * (half.z + reach * 0.5);
    const hx = Math.abs(forward.x) > 0.5 ? reach * 0.5 : half.x * 0.8;
    const hz = Math.abs(forward.z) > 0.5 ? reach * 0.5 : half.z * 0.8;

    const minX = px - hx;
    const maxX = px + hx;
    const minZ = pz - hz;
    const maxZ = pz + hz;

    let bestTop = -Infinity;
    let bestTag: SurfaceTag | null = null;
    for (const c of this.colliders) {
      if (!c.solid) continue;
      const b = c.box;
      if (b.max.x <= minX || b.min.x >= maxX) continue;
      if (b.max.z <= minZ || b.min.z >= maxZ) continue;
      const topAbove = b.max.y - feetY;
      if (topAbove < minTopAboveFeet || topAbove > maxTopAboveFeet) continue;
      if (b.max.y > bestTop) {
        bestTop = b.max.y;
        bestTag = c.tag;
      }
    }
    return bestTop > -Infinity ? { top: bestTop, tag: bestTag! } : null;
  }

  /**
   * Is the space the player would occupy clear? Used to confirm there's room to
   * stand up from a slide, or room on top of a ledge during a mantle.
   */
  isClear(center: THREE.Vector3, half: THREE.Vector3): boolean {
    for (const c of this.colliders) {
      if (!c.solid) continue;
      if (this.overlaps(center, half, c.box)) return false;
    }
    return true;
  }
}
