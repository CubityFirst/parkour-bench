import * as THREE from 'three';
import { CONFIG } from '../config';
import type { CollisionBox, CollisionResult, WallProbe, WallSide } from '../types';

/**
 * A lightweight AABB collision world.
 *
 * The player is modelled as a vertical cylinder (radius r, height h) whose
 * base is at `position`. For resolution we treat it as an AABB with the same
 * footprint — this is simple and robust for a rooftop level where all geometry
 * is axis-aligned boxes.
 *
 * Collision resolution runs per-axis with sub-stepping to prevent tunneling at
 * high speed, plus a small auto-step so the player walks over tiny lips without
 * catching.
 */
export class CollisionWorld {
  private boxes: CollisionBox[] = [];
  // Spatial buckets along X for broad-phase; the level is long in X.
  private readonly bucketSize = 12;
  private buckets = new Map<number, CollisionBox[]>();

  addBox(box: CollisionBox): void {
    this.boxes.push(box);
    const minB = Math.floor(box.min.x / this.bucketSize);
    const maxB = Math.floor(box.max.x / this.bucketSize);
    for (let b = minB; b <= maxB; b++) {
      let arr = this.buckets.get(b);
      if (!arr) {
        arr = [];
        this.buckets.set(b, arr);
      }
      arr.push(box);
    }
  }

  get all(): readonly CollisionBox[] {
    return this.boxes;
  }

  /** Broad-phase: candidate boxes overlapping an X range. */
  private candidates(minX: number, maxX: number): CollisionBox[] {
    const minB = Math.floor(minX / this.bucketSize);
    const maxB = Math.floor(maxX / this.bucketSize);
    if (maxB - minB > 8) {
      // Range too wide (shouldn't happen for a player); fall back to all.
      return this.boxes;
    }
    const seen = new Set<CollisionBox>();
    const out: CollisionBox[] = [];
    for (let b = minB; b <= maxB; b++) {
      const arr = this.buckets.get(b);
      if (!arr) continue;
      for (const box of arr) {
        if (!seen.has(box)) {
          seen.add(box);
          out.push(box);
        }
      }
    }
    return out;
  }

  /**
   * Move the player cylinder from `position` by `displacement`, resolving
   * collisions. Returns the corrected position and contact flags.
   *
   * @param position cylinder base (feet) centre
   * @param displacement intended movement this tick
   * @param radius cylinder radius
   * @param height cylinder height
   * @param allowStep whether to auto-step over small ledges (disabled in air)
   */
  move(
    position: THREE.Vector3,
    displacement: THREE.Vector3,
    radius: number,
    height: number,
    allowStep: boolean,
  ): CollisionResult {
    const pos = position.clone();
    const result: CollisionResult = {
      position: pos,
      onGround: false,
      hitCeiling: false,
      wallNormal: null,
    };

    // Sub-step so no single step moves more than ~half the radius: prevents
    // tunneling through thin walls at high speed.
    const maxStep = radius * 0.5;
    const dist = displacement.length();
    const steps = Math.max(1, Math.ceil(dist / maxStep));
    const stepDisp = displacement.clone().divideScalar(steps);

    for (let s = 0; s < steps; s++) {
      // --- Horizontal (X then Z) with auto-step ---
      this.resolveHorizontal(pos, stepDisp.x, 0, radius, height, allowStep, result);
      this.resolveHorizontal(pos, 0, stepDisp.z, radius, height, allowStep, result);
      // --- Vertical ---
      this.resolveVertical(pos, stepDisp.y, radius, height, result);
    }

    return result;
  }

  /** Resolve a horizontal move along a single axis; optionally auto-step up. */
  private resolveHorizontal(
    pos: THREE.Vector3,
    dx: number,
    dz: number,
    radius: number,
    height: number,
    allowStep: boolean,
    result: CollisionResult,
  ): void {
    if (dx === 0 && dz === 0) return;
    pos.x += dx;
    pos.z += dz;

    const boxes = this.candidates(pos.x - radius, pos.x + radius);
    for (const box of boxes) {
      if (!this.overlaps(pos, radius, height, box)) continue;

      // Try an auto-step: if the box top is only a little above our feet and
      // there's headroom, step up onto it instead of blocking.
      if (allowStep) {
        const stepTop = box.max.y;
        const rise = stepTop - pos.y;
        if (rise > 0.001 && rise <= CONFIG.STEP_HEIGHT) {
          const probe = pos.clone();
          probe.y = stepTop + 0.001;
          if (!this.overlapsAny(probe, radius, height)) {
            pos.y = stepTop + 0.001;
            result.onGround = true;
            continue;
          }
        }
      }

      // Otherwise push out along the axis of motion (minimum translation on X/Z).
      const penX = dx > 0 ? box.min.x - (pos.x + radius) : dx < 0 ? box.max.x - (pos.x - radius) : 0;
      const penZ = dz > 0 ? box.min.z - (pos.z + radius) : dz < 0 ? box.max.z - (pos.z - radius) : 0;
      if (dx !== 0) {
        pos.x += penX;
        const n = new THREE.Vector3(dx > 0 ? -1 : 1, 0, 0);
        result.wallNormal = n;
      }
      if (dz !== 0) {
        pos.z += penZ;
        const n = new THREE.Vector3(0, 0, dz > 0 ? -1 : 1);
        result.wallNormal = n;
      }
    }
  }

  /** Resolve the vertical axis; sets onGround / hitCeiling. */
  private resolveVertical(
    pos: THREE.Vector3,
    dy: number,
    radius: number,
    height: number,
    result: CollisionResult,
  ): void {
    if (dy === 0) return;
    pos.y += dy;

    const boxes = this.candidates(pos.x - radius, pos.x + radius);
    for (const box of boxes) {
      if (!this.overlaps(pos, radius, height, box)) continue;

      if (dy < 0) {
        // Moving down -> land on top of the box.
        pos.y = box.max.y;
        result.onGround = true;
      } else {
        // Moving up -> bonk the ceiling.
        pos.y = box.min.y - height;
        result.hitCeiling = true;
      }
    }
  }

  /** Cylinder-as-AABB overlap test against a box. */
  private overlaps(pos: THREE.Vector3, radius: number, height: number, box: CollisionBox): boolean {
    return (
      pos.x + radius > box.min.x &&
      pos.x - radius < box.max.x &&
      pos.z + radius > box.min.z &&
      pos.z - radius < box.max.z &&
      pos.y + height > box.min.y &&
      pos.y < box.max.y
    );
  }

  private overlapsAny(pos: THREE.Vector3, radius: number, height: number): boolean {
    const boxes = this.candidates(pos.x - radius, pos.x + radius);
    for (const box of boxes) {
      if (this.overlaps(pos, radius, height, box)) return true;
    }
    return false;
  }

  /**
   * Is the player standing on solid ground right now? Tests a thin slab just
   * below the feet. Used for coyote time and state transitions.
   */
  isGrounded(pos: THREE.Vector3, radius: number): boolean {
    const probe = pos.clone();
    probe.y -= 0.08;
    const boxes = this.candidates(pos.x - radius, pos.x + radius);
    for (const box of boxes) {
      const overlapXZ =
        probe.x + radius > box.min.x &&
        probe.x - radius < box.max.x &&
        probe.z + radius > box.min.z &&
        probe.z - radius < box.max.z;
      if (overlapXZ && pos.y <= box.max.y + 0.09 && pos.y >= box.max.y - 0.3) {
        return true;
      }
    }
    return false;
  }

  /**
   * Is there headroom to stand to `height` at this position? Used to decide
   * whether a slide can end (stand back up) without clipping a ceiling.
   */
  hasHeadroom(pos: THREE.Vector3, radius: number, height: number): boolean {
    const probe = pos.clone();
    const boxes = this.candidates(pos.x - radius, pos.x + radius);
    for (const box of boxes) {
      const overlapXZ =
        probe.x + radius > box.min.x &&
        probe.x - radius < box.max.x &&
        probe.z + radius > box.min.z &&
        probe.z - radius < box.max.z;
      // Something occupying the space between current feet and feet+height?
      if (overlapXZ && box.min.y < pos.y + height && box.max.y > pos.y + 0.1) {
        return false;
      }
    }
    return true;
  }

  /**
   * Probe to the player's left and right (relative to a facing direction) for a
   * near, mostly-vertical wall suitable for wall-running. Returns the closer
   * eligible wall or a null-side probe.
   */
  probeWalls(
    pos: THREE.Vector3,
    forward: THREE.Vector3,
    radius: number,
    height: number,
  ): WallProbe {
    // Player's right vector = forward × up (up = +Y).
    const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
    const mid = pos.clone();
    mid.y += height * 0.5;

    const check = (side: WallSide, dir: THREE.Vector3): WallProbe | null => {
      const reach = radius + CONFIG.WALL_PROBE_DIST;
      const sample = mid.clone().addScaledVector(dir, reach);
      const boxes = this.candidates(
        Math.min(mid.x, sample.x) - 0.2,
        Math.max(mid.x, sample.x) + 0.2,
      );
      let best: WallProbe | null = null;
      for (const box of boxes) {
        // Wall must be tall enough around the player's mid height.
        if (box.max.y < mid.y + 0.2 || box.min.y > mid.y - 0.2) continue;
        // Closest point on box to the sample line (approx via point sample).
        const insideX = sample.x > box.min.x && sample.x < box.max.x;
        const insideZ = sample.z > box.min.z && sample.z < box.max.z;
        // Distance from the player centre to the box face along `dir`.
        const closeX = THREE.MathUtils.clamp(mid.x, box.min.x, box.max.x);
        const closeZ = THREE.MathUtils.clamp(mid.z, box.min.z, box.max.z);
        const dxp = closeX - mid.x;
        const dzp = closeZ - mid.z;
        const d = Math.hypot(dxp, dzp);
        if (d > reach || d < 0.01) continue;
        // Must be roughly in the probed side direction.
        const alongSide = (dxp * dir.x + dzp * dir.z) / d;
        if (alongSide < 0.6) continue;
        if ((insideX || insideZ) && (best === null || d < best.distance)) {
          // Outward normal points from wall toward player (opposite dir).
          const normal = new THREE.Vector3(-dir.x, 0, -dir.z).normalize();
          best = { side, normal, distance: d };
        }
      }
      return best;
    };

    const rightProbe = check('right', right);
    const leftProbe = check('left', right.clone().multiplyScalar(-1));
    if (rightProbe && leftProbe) {
      return rightProbe.distance <= leftProbe.distance ? rightProbe : leftProbe;
    }
    return rightProbe ?? leftProbe ?? { side: null, normal: new THREE.Vector3(), distance: Infinity };
  }

  /**
   * Detect a vaultable obstacle directly ahead: a low box whose top is within
   * vault height and that has clear landing space beyond it.
   * Returns the target feet position on the far side, or null.
   */
  detectVault(
    pos: THREE.Vector3,
    forward: THREE.Vector3,
    radius: number,
    height: number,
  ): THREE.Vector3 | null {
    const ahead = pos.clone().addScaledVector(forward, radius + CONFIG.VAULT_REACH * 0.5);
    const boxes = this.candidates(ahead.x - 1.5, ahead.x + 1.5);
    for (const box of boxes) {
      const topRel = box.max.y - pos.y;
      if (topRel < 0.2 || topRel > CONFIG.VAULT_MAX_HEIGHT) continue;
      // Is the obstacle in front within reach?
      const closeX = THREE.MathUtils.clamp(ahead.x, box.min.x, box.max.x);
      const closeZ = THREE.MathUtils.clamp(ahead.z, box.min.z, box.max.z);
      const d = Math.hypot(closeX - pos.x, closeZ - pos.z);
      if (d > radius + CONFIG.VAULT_REACH) continue;
      // Landing spot: just past the obstacle in the forward direction.
      const depth = this.boxDepthAlong(box, pos, forward);
      const landing = pos.clone().addScaledVector(forward, depth + radius * 2 + 0.3);
      // Land on the walkable surface BEYOND the obstacle (e.g. the roof), not on
      // top of the obstacle itself. Accept support anywhere from the obstacle
      // top down to roughly the player's current feet level.
      const support = this.supportHeightAt(landing.x, landing.z, radius, box.max.y + 0.05, pos.y - 1.0);
      if (support === null) continue;
      landing.y = support + 0.02;
      if (this.hasHeadroom(landing, radius, height)) {
        return landing;
      }
    }
    return null;
  }

  /**
   * Highest box top under the given footprint within [minY, maxY], or null if
   * nothing supports a standing position there. Used to place a vault landing
   * on the ground beyond the obstacle.
   */
  private supportHeightAt(
    x: number,
    z: number,
    radius: number,
    maxY: number,
    minY: number,
  ): number | null {
    const boxes = this.candidates(x - radius, x + radius);
    let best: number | null = null;
    for (const box of boxes) {
      const overlapXZ =
        x + radius > box.min.x &&
        x - radius < box.max.x &&
        z + radius > box.min.z &&
        z - radius < box.max.z;
      if (!overlapXZ) continue;
      if (box.max.y <= maxY && box.max.y >= minY && (best === null || box.max.y > best)) {
        best = box.max.y;
      }
    }
    return best;
  }

  /** Approximate how deep a box is along a forward direction from pos. */
  private boxDepthAlong(box: CollisionBox, pos: THREE.Vector3, forward: THREE.Vector3): number {
    const sizeX = box.max.x - box.min.x;
    const sizeZ = box.max.z - box.min.z;
    void pos;
    return Math.abs(forward.x) * sizeX + Math.abs(forward.z) * sizeZ;
  }

  /** Is there a surface to stand on at/just below this position? */
  private isSupportedNear(pos: THREE.Vector3, radius: number): boolean {
    const boxes = this.candidates(pos.x - radius, pos.x + radius);
    for (const box of boxes) {
      const overlapXZ =
        pos.x + radius > box.min.x &&
        pos.x - radius < box.max.x &&
        pos.z + radius > box.min.z &&
        pos.z - radius < box.max.z;
      if (overlapXZ && Math.abs(box.max.y - pos.y) < 0.2) return true;
    }
    return false;
  }

  /**
   * Detect a mantle-able ledge: when the player is airborne just below a roof
   * edge ahead, return the feet position on top of that ledge, or null.
   */
  detectMantle(
    pos: THREE.Vector3,
    forward: THREE.Vector3,
    radius: number,
    height: number,
  ): THREE.Vector3 | null {
    const ahead = pos.clone().addScaledVector(forward, radius + CONFIG.MANTLE_REACH);
    const boxes = this.candidates(ahead.x - 1.0, ahead.x + 1.0);
    for (const box of boxes) {
      const topRel = box.max.y - pos.y;
      if (topRel < 0.3 || topRel > CONFIG.MANTLE_MAX_HEIGHT) continue;
      const closeX = THREE.MathUtils.clamp(ahead.x, box.min.x, box.max.x);
      const closeZ = THREE.MathUtils.clamp(ahead.z, box.min.z, box.max.z);
      const insideX = ahead.x > box.min.x && ahead.x < box.max.x;
      const insideZ = ahead.z > box.min.z && ahead.z < box.max.z;
      if (!insideX && !insideZ) continue;
      const d = Math.hypot(closeX - pos.x, closeZ - pos.z);
      if (d > radius + CONFIG.MANTLE_REACH) continue;
      const landing = ahead.clone();
      landing.y = box.max.y + 0.02;
      if (this.hasHeadroom(landing, radius, height) && this.isSupportedNear(landing, radius)) {
        return landing;
      }
    }
    return null;
  }
}
