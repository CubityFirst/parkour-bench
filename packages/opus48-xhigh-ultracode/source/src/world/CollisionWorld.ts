/* ============================================================================
   CollisionWorld — the authoritative, render-free physics world.

   The world is a set of axis-aligned boxes (AABBs). The player is modelled as a
   vertical box (feet at `pos`, extending up by `height`, half-width `radius`).

   Movement uses axis-separated "collide and slide":
     1. integrate + resolve along Y (floors / ceilings)
     2. integrate + resolve along X (walls)
     3. integrate + resolve along Z (walls)
   The whole displacement is split into substeps no larger than the player
   radius so fast movement cannot tunnel through thin geometry.

   This module has ZERO dependency on the DOM or the renderer, so it can be
   exercised directly from Node by the headless tests.
   ========================================================================== */

import { Vector3 } from 'three';

export interface WorldBox {
  min: Vector3;
  max: Vector3;
  /** Collidable. Non-solid boxes are pure decoration / triggers. */
  solid: boolean;
  /** Can be wall-run along. */
  wallRun: boolean;
  /** Can be vaulted over. */
  vault: boolean;
  /** Optional tag for debugging / level authoring. */
  tag?: string;
}

export interface MoveResult {
  hitCeiling: boolean;
  /** True if a side (X/Z) collision stopped horizontal motion this move. */
  hitWall: boolean;
  /** Horizontal normal of the last wall hit (points away from the wall). */
  wallNormal: Vector3;
}

export interface WallHit {
  /** Unit normal pointing away from the wall, toward the player. Horizontal. */
  normal: Vector3;
  box: WorldBox;
}

const SKIN = 1e-3;

/** Options accepted by {@link CollisionWorld.addBoxExtents}. */
interface BoxOptions {
  solid?: boolean;
  wallRun?: boolean;
  vault?: boolean;
  tag?: string;
}

export class CollisionWorld {
  readonly boxes: WorldBox[] = [];
  /** Cached subset of solid boxes — the only ones movement collides against. */
  private solids: WorldBox[] = [];

  /** Add a box from its min/max corners. */
  addBox(min: Vector3, max: Vector3, opts: BoxOptions = {}): WorldBox {
    const box: WorldBox = {
      min: min.clone(),
      max: max.clone(),
      solid: opts.solid ?? true,
      wallRun: opts.wallRun ?? false,
      vault: opts.vault ?? false,
      tag: opts.tag,
    };
    this.boxes.push(box);
    if (box.solid) this.solids.push(box);
    return box;
  }

  /** Add a box from a centre point and full extents (sx, sy, sz). */
  addBoxExtents(
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    opts: BoxOptions = {},
  ): WorldBox {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    return this.addBox(
      new Vector3(cx - hx, cy - hy, cz - hz),
      new Vector3(cx + hx, cy + hy, cz + hz),
      opts,
    );
  }

  clear(): void {
    this.boxes.length = 0;
    this.solids.length = 0;
  }

  /* -------------------------- Overlap primitives ------------------------- */

  private overlapXZ(pos: Vector3, r: number, b: WorldBox): boolean {
    return (
      pos.x + r > b.min.x + SKIN &&
      pos.x - r < b.max.x - SKIN &&
      pos.z + r > b.min.z + SKIN &&
      pos.z - r < b.max.z - SKIN
    );
  }

  /* -------------------------------- Move --------------------------------- */

  /**
   * Integrate `vel` over `dt` and resolve against the world. Mutates `pos`
   * (feet) and `vel` in place. Returns ceiling/wall contact info.
   */
  moveAndCollide(
    pos: Vector3, radius: number, height: number, vel: Vector3, dt: number,
    result: MoveResult,
  ): MoveResult {
    result.hitCeiling = false;
    result.hitWall = false;
    result.wallNormal.set(0, 0, 0);

    const disp = Math.max(Math.abs(vel.x), Math.abs(vel.y), Math.abs(vel.z)) * dt;
    const steps = Math.max(1, Math.ceil(disp / (radius * 0.8)));
    const sdt = dt / steps;

    for (let s = 0; s < steps; s++) {
      // --- Y axis ---------------------------------------------------------
      pos.y += vel.y * sdt;
      if (vel.y !== 0) {
        if (vel.y < 0) {
          // Moving down: land on the highest penetrated box top.
          let top = -Infinity;
          for (const b of this.solids) {
            if (!this.overlapXZ(pos, radius, b)) continue;
            if (pos.y < b.max.y && pos.y + height > b.min.y) {
              if (b.max.y > top) top = b.max.y;
            }
          }
          if (top > -Infinity) { pos.y = top; vel.y = 0; }
        } else {
          // Moving up: stop under the lowest penetrated box bottom (ceiling).
          let bottom = Infinity;
          for (const b of this.solids) {
            if (!this.overlapXZ(pos, radius, b)) continue;
            if (pos.y < b.max.y && pos.y + height > b.min.y) {
              if (b.min.y < bottom) bottom = b.min.y;
            }
          }
          if (bottom < Infinity) { pos.y = bottom - height; vel.y = 0; result.hitCeiling = true; }
        }
      }

      // --- X axis ---------------------------------------------------------
      if (vel.x !== 0) {
        pos.x += vel.x * sdt;
        let clamp = vel.x > 0 ? Infinity : -Infinity;
        let hit = false;
        for (const b of this.solids) {
          if (pos.y + height <= b.min.y + SKIN || pos.y >= b.max.y - SKIN) continue;
          if (pos.z + radius <= b.min.z + SKIN || pos.z - radius >= b.max.z - SKIN) continue;
          if (pos.x + radius > b.min.x + SKIN && pos.x - radius < b.max.x - SKIN) {
            if (vel.x > 0) clamp = Math.min(clamp, b.min.x - radius);
            else clamp = Math.max(clamp, b.max.x + radius);
            hit = true;
          }
        }
        if (hit) {
          result.wallNormal.set(vel.x > 0 ? -1 : 1, 0, 0);
          pos.x = clamp;
          vel.x = 0;
          result.hitWall = true;
        }
      }

      // --- Z axis ---------------------------------------------------------
      if (vel.z !== 0) {
        pos.z += vel.z * sdt;
        let clamp = vel.z > 0 ? Infinity : -Infinity;
        let hit = false;
        for (const b of this.solids) {
          if (pos.y + height <= b.min.y + SKIN || pos.y >= b.max.y - SKIN) continue;
          if (pos.x + radius <= b.min.x + SKIN || pos.x - radius >= b.max.x - SKIN) continue;
          if (pos.z + radius > b.min.z + SKIN && pos.z - radius < b.max.z - SKIN) {
            if (vel.z > 0) clamp = Math.min(clamp, b.min.z - radius);
            else clamp = Math.max(clamp, b.max.z + radius);
            hit = true;
          }
        }
        if (hit) {
          result.wallNormal.set(0, 0, vel.z > 0 ? -1 : 1);
          pos.z = clamp;
          vel.z = 0;
          result.hitWall = true;
        }
      }
    }

    return result;
  }

  /* ------------------------------ Queries -------------------------------- */

  /**
   * Find a supporting surface within `down` metres below the feet. Returns the
   * top Y of the highest such box, or `null` if the player is airborne.
   */
  sampleGround(pos: Vector3, radius: number, down: number): number | null {
    let best: number | null = null;
    for (const b of this.solids) {
      if (!this.overlapXZ(pos, radius, b)) continue;
      if (b.max.y <= pos.y + 0.04 && b.max.y >= pos.y - down) {
        if (best === null || b.max.y > best) best = b.max.y;
      }
    }
    return best;
  }

  /** Is there solid geometry occupying the column above the feet (no headroom)? */
  hasCeilingAbove(pos: Vector3, radius: number, feetY: number, neededHeight: number): boolean {
    for (const b of this.solids) {
      if (!this.overlapXZ(pos, radius, b)) continue;
      // Box overlaps the column somewhere between feet and feet+neededHeight.
      if (b.min.y < feetY + neededHeight - SKIN && b.max.y > feetY + SKIN) return true;
    }
    return false;
  }

  /**
   * Probe for a wall-runnable surface on the given horizontal side. `side` is a
   * unit vector pointing to the player's left or right. Returns the wall hit
   * (with outward normal) or `null`.
   */
  sampleWall(
    pos: Vector3, side: Vector3, reach: number, minHeight: number, atHeight: number,
  ): WallHit | null {
    const px = pos.x + side.x * reach;
    const pz = pos.z + side.z * reach;
    const py = pos.y + atHeight;
    let bestDist = Infinity;
    let bestBox: WorldBox | null = null;
    for (const b of this.boxes) {
      // Only designated wall-run surfaces are runnable (keeps it readable and
      // prevents accidental sticking to ordinary building faces).
      if (!b.wallRun) continue;
      // Tall enough to run on?
      if (b.max.y - b.min.y < minHeight) continue;
      // Covers the probe height band?
      if (py < b.min.y - 0.1 || py > b.max.y + 0.1) continue;
      // Probe point inside footprint?
      if (px < b.min.x - SKIN || px > b.max.x + SKIN) continue;
      if (pz < b.min.z - SKIN || pz > b.max.z + SKIN) continue;
      const d = Math.hypot(side.x * reach, side.z * reach);
      if (d < bestDist) { bestDist = d; bestBox = b; }
    }
    if (!bestBox) return null;

    // Outward normal: the box face the player is nearest to, on the axis with
    // the larger outside distance.
    const b = bestBox;
    const outX = pos.x < b.min.x ? b.min.x - pos.x : pos.x > b.max.x ? pos.x - b.max.x : -1;
    const outZ = pos.z < b.min.z ? b.min.z - pos.z : pos.z > b.max.z ? pos.z - b.max.z : -1;
    const normal = new Vector3();
    if (outX >= outZ) normal.set(pos.x >= b.max.x ? 1 : -1, 0, 0);
    else normal.set(0, 0, pos.z >= b.max.z ? 1 : -1);
    return { normal, box: b };
  }

  /**
   * Look for a vaultable obstacle directly in front. Returns the obstacle box
   * and a feet landing spot just past its FAR face (so the player clears it),
   * provided its top sits within the vault height window and the landing column
   * is unobstructed. Otherwise `null`.
   */
  sampleVault(
    pos: Vector3, forward: Vector3, radius: number, reach: number,
    minTop: number, maxTop: number, clearance: number,
  ): { box: WorldBox; landing: Vector3 } | null {
    const fx = pos.x + forward.x * (radius + reach);
    const fz = pos.z + forward.z * (radius + reach);
    for (const b of this.solids) {
      const topRel = b.max.y - pos.y;
      if (topRel < minTop || topRel > maxTop) continue;
      // Front probe point within the obstacle footprint (XZ)?
      if (fx < b.min.x - SKIN || fx > b.max.x + SKIN) continue;
      if (fz < b.min.z - SKIN || fz > b.max.z + SKIN) continue;
      // Distance along travel from the player to the obstacle's far face.
      const farX = forward.x >= 0 ? b.max.x : b.min.x;
      const farZ = forward.z >= 0 ? b.max.z : b.min.z;
      const toFar = (farX - pos.x) * forward.x + (farZ - pos.z) * forward.z;
      const dist = toFar + radius + 0.5;
      const landing = new Vector3(pos.x + forward.x * dist, pos.y, pos.z + forward.z * dist);
      // Clearance above the landing: nothing solid in that column.
      if (this.columnBlocked(landing.x, landing.z, radius * 0.8, b.max.y + 0.05, clearance, b)) continue;
      return { box: b, landing };
    }
    return null;
  }

  /**
   * Detect a mantleable ledge in front: a box top between the feet and
   * `reachUp` above them, within `reachFwd` ahead, with headroom to stand.
   * Returns the target feet position on top of the ledge, or `null`.
   */
  sampleLedge(
    pos: Vector3, forward: Vector3, radius: number,
    reachFwd: number, reachUp: number, standHeight: number,
  ): Vector3 | null {
    const fx = pos.x + forward.x * (radius + reachFwd);
    const fz = pos.z + forward.z * (radius + reachFwd);
    let best: WorldBox | null = null;
    for (const b of this.solids) {
      const topRel = b.max.y - pos.y;
      if (topRel < 0.25 || topRel > reachUp) continue;
      if (fx < b.min.x - SKIN || fx > b.max.x + SKIN) continue;
      if (fz < b.min.z - SKIN || fz > b.max.z + SKIN) continue;
      if (!best || b.max.y > best.max.y) best = b;
    }
    if (!best) return null;
    const target = new Vector3(fx, best.max.y, fz);
    // Require headroom above the landing spot.
    if (this.columnBlocked(target.x, target.z, radius, best.max.y + 0.05, standHeight * 0.85, best)) {
      return null;
    }
    return target;
  }

  /** True if a solid box (other than `ignore`) occupies the column. */
  private columnBlocked(
    x: number, z: number, radius: number, fromY: number, span: number, ignore: WorldBox | null,
  ): boolean {
    for (const b of this.solids) {
      if (b === ignore) continue;
      if (x + radius <= b.min.x + SKIN || x - radius >= b.max.x - SKIN) continue;
      if (z + radius <= b.min.z + SKIN || z - radius >= b.max.z - SKIN) continue;
      if (b.min.y < fromY + span - SKIN && b.max.y > fromY + SKIN) return true;
    }
    return false;
  }
}
