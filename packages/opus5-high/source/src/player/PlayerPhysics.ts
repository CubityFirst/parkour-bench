/**
 * Player physics: integration, swept AABB collision and the world probes the
 * parkour system needs (ground, headroom, walls, vault targets, ledges).
 *
 * The player is a single axis-aligned box. Movement is resolved one axis at a
 * time (Y, then X, then Z) against the collision world; because the game runs
 * a fixed 120 Hz timestep the per-step displacement stays far below the
 * thinnest geometry in the level, so high speed never tunnels.
 */

import * as THREE from 'three';
import { CollisionWorld, CollisionBox, SOLID, WALLRUN, VAULT, NOMANTLE, faceNormal } from '../world/CollisionWorld';
import { PlayerState, TUNE } from './PlayerState';

const EPS = 0.0015;

export interface WallHit {
  box: CollisionBox;
  normal: THREE.Vector3; // points away from the wall, toward the player
  distance: number;
}

export interface LedgeHit {
  box: CollisionBox;
  top: number;
  x: number;
  z: number;
}

export interface VaultHit {
  box: CollisionBox;
  top: number;
  /** Distance from the player to the near face of the obstacle. */
  gap: number;
  /** Total distance the vault travels, measured along the facing direction. */
  travel: number;
  landX: number;
  landZ: number;
}

export class PlayerPhysics {
  private hits: CollisionBox[] = [];
  private tmp2 = new THREE.Vector2();
  private fwd = new THREE.Vector3();

  constructor(public world: CollisionWorld) {}

  // ---------------------------------------------------------------- movement

  /** Integrate velocity and resolve collisions for one fixed step. */
  move(s: PlayerState, dt: number): void {
    const p = s.position;
    const v = s.velocity;
    const r = s.radius;

    s.wasGrounded = s.grounded;
    s.grounded = false;

    // ---- vertical
    p.y += v.y * dt;
    this.world.query(p.x - r, p.y, p.z - r, p.x + r, p.y + s.height, p.z + r, SOLID, this.hits);
    for (const b of this.hits) {
      if (p.y >= b.maxY || p.y + s.height <= b.minY) continue;
      const penDown = b.maxY - p.y; // how far we sank into the top face
      const penUp = p.y + s.height - b.minY; // how far our head went through
      if (v.y <= 0 && penDown <= penUp) {
        p.y = b.maxY + EPS;
        v.y = 0;
        s.grounded = true;
      } else if (v.y > 0 && penUp < penDown) {
        p.y = b.minY - s.height - EPS;
        v.y = Math.min(v.y, 0);
      }
    }

    // ---- horizontal, one axis at a time so sliding along walls stays smooth
    this.axisMove(s, 'x', v.x * dt);
    this.axisMove(s, 'z', v.z * dt);

    // ---- ground probe (keeps `grounded` stable while walking over seams)
    if (!s.grounded && v.y <= 0.01) {
      if (this.world.overlaps(p.x - r, p.y - 0.09, p.z - r, p.x + r, p.y + 0.02, p.z + r)) {
        const top = this.world.groundUnder(p.x, p.z, r, p.y + 0.02, 0.2);
        if (top > -Infinity && p.y - top < 0.12) {
          p.y = top + EPS;
          if (v.y < 0) v.y = 0;
          s.grounded = true;
        }
      }
    }
  }

  /** Move along one horizontal axis, with automatic step-up over small lips. */
  private axisMove(s: PlayerState, axis: 'x' | 'z', delta: number): void {
    if (delta === 0) return;
    const p = s.position;
    const v = s.velocity;
    const r = s.radius;
    p[axis] += delta;

    // Start the sweep a hair above the feet: a box whose top is exactly level
    // with them is something we are standing on, not something to bump into.
    this.world.query(p.x - r, p.y + 0.015, p.z - r, p.x + r, p.y + s.height, p.z + r, SOLID, this.hits);
    if (this.hits.length === 0) return;

    // Can we simply step on top of what we hit? (kerbs, low lips, roof seams)
    let highest = -Infinity;
    for (const b of this.hits) highest = Math.max(highest, b.maxY);
    // Step-up also runs while rising out of a jump. A roof lip sits exactly
    // where players take off, and being blocked by it mid-jump would stop the
    // jump dead; here they are simply lifted onto it and keep climbing.
    const rise = highest - p.y;
    if (rise > 0 && rise <= TUNE.stepHeight) {
      const steppedY = highest + EPS;
      const headFree = !this.world.overlaps(
        p.x - r, steppedY + 0.02, p.z - r,
        p.x + r, steppedY + s.height, p.z + r,
      );
      if (headFree) {
        p.y = steppedY;
        if (v.y < 0) v.y = 0;
        if (v.y <= 0) s.grounded = true;
        return;
      }
    }

    // Otherwise push back out along the axis of travel.
    const dir = Math.sign(delta);
    for (const b of this.hits) {
      const bMin = axis === 'x' ? b.minX : b.minZ;
      const bMax = axis === 'x' ? b.maxX : b.maxZ;
      if (p[axis] + r <= bMin || p[axis] - r >= bMax) continue;
      p[axis] = dir > 0 ? bMin - r - EPS : bMax + r + EPS;
      v[axis] = 0;
    }
  }

  // ------------------------------------------------------------------ probes

  /** True when the player can stand up (or stay standing) at their position. */
  hasHeadroom(s: PlayerState, height: number): boolean {
    const p = s.position;
    const r = s.radius - 0.02;
    return !this.world.overlaps(
      p.x - r, p.y + s.height - 0.05, p.z - r,
      p.x + r, p.y + height, p.z + r,
    );
  }

  /** Distance from the feet down to the nearest surface (Infinity if none). */
  heightAboveGround(s: PlayerState): number {
    const top = this.world.groundUnder(s.position.x, s.position.z, s.radius, s.position.y + 0.05, 30);
    return top === -Infinity ? Infinity : s.position.y - top;
  }

  /**
   * Look for a wall-runnable surface to one side of the player.
   * `side` is -1 for the left, +1 for the right.
   */
  findWall(s: PlayerState, side: -1 | 1, out: WallHit): WallHit | null {
    const p = s.position;
    const r = s.radius;
    const right = s.right(tmpA);
    const reach = TUNE.wallDetect;
    const ox = right.x * side;
    const oz = right.z * side;
    // A thin slab swept from the player's shoulder out to `reach`.
    const cx = p.x + ox * (reach * 0.5 + r);
    const cz = p.z + oz * (reach * 0.5 + r);
    const halfX = Math.abs(ox) * (reach * 0.5 + r) + Math.abs(oz) * r + 0.05;
    const halfZ = Math.abs(oz) * (reach * 0.5 + r) + Math.abs(ox) * r + 0.05;
    const y0 = p.y + 0.6;
    const y1 = p.y + s.height - 0.1;

    this.world.query(cx - halfX, y0, cz - halfZ, cx + halfX, y1, cz + halfZ, WALLRUN, this.hits);
    let best: CollisionBox | null = null;
    let bestDist = Infinity;
    for (const b of this.hits) {
      // The surface must be tall enough to actually run along.
      if (b.maxY < p.y + 1.3) continue;
      const n = faceNormal(b, p.x, p.z, this.tmp2);
      // Normal must oppose the probe direction (we hit the face, not the back).
      const dot = n.x * ox + n.y * oz;
      if (dot > -0.5) continue;
      const dist = n.x !== 0
        ? Math.abs((n.x > 0 ? b.maxX : b.minX) - p.x) - r
        : Math.abs((n.y > 0 ? b.maxZ : b.minZ) - p.z) - r;
      if (dist < bestDist) {
        bestDist = dist;
        best = b;
        out.normal.set(n.x, 0, n.y);
      }
    }
    if (!best) return null;
    out.box = best;
    out.distance = Math.max(0, bestDist);
    return out;
  }

  /** Find a low obstacle directly ahead that can be vaulted. */
  findVault(s: PlayerState, out: VaultHit): VaultHit | null {
    const p = s.position;
    const r = s.radius;
    const f = s.forward(this.fwd);
    const reach = TUNE.vaultReach;
    const cx = p.x + f.x * (reach * 0.5 + r);
    const cz = p.z + f.z * (reach * 0.5 + r);
    const halfX = Math.abs(f.x) * (reach * 0.5) + r + 0.1;
    const halfZ = Math.abs(f.z) * (reach * 0.5) + r + 0.1;

    this.world.query(
      cx - halfX, p.y + TUNE.vaultMinHeight * 0.4, cz - halfZ,
      cx + halfX, p.y + TUNE.vaultMaxHeight + 0.2, cz + halfZ,
      VAULT, this.hits,
    );

    let best: CollisionBox | null = null;
    let bestGap = Infinity;
    let bestDepth = 0;
    for (const b of this.hits) {
      const h = b.maxY - p.y;
      if (h < TUNE.vaultMinHeight || h > TUNE.vaultMaxHeight) continue;
      const n = faceNormal(b, p.x, p.z, this.tmp2);
      if (n.x * f.x + n.y * f.z > -0.4) continue; // the face must point at us
      // depth of the obstacle along the axis we are crossing it
      const depth = n.x !== 0 ? b.maxX - b.minX : b.maxZ - b.minZ;
      if (depth > 2.6) continue; // that is a wall, not an obstacle
      // signed distance from the player to the near face, along the facing dir
      const nearFace = n.x !== 0
        ? (n.x > 0 ? b.maxX : b.minX)
        : (n.y > 0 ? b.maxZ : b.minZ);
      const gap = n.x !== 0 ? (nearFace - p.x) * f.x : (nearFace - p.z) * f.z;
      if (gap < -0.6 || gap > reach) continue;
      if (gap < bestGap) {
        bestGap = gap;
        bestDepth = depth;
        best = b;
      }
    }
    if (!best) return null;

    // Land clear of the far side of the obstacle, not on top of it.
    const travel = bestGap + bestDepth + r + 0.5;
    const landX = p.x + f.x * travel;
    const landZ = p.z + f.z * travel;
    const r2 = r - 0.04;
    if (this.world.overlaps(
      landX - r2, best.maxY + 0.05, landZ - r2,
      landX + r2, best.maxY + TUNE.standHeight * 0.8, landZ + r2,
    )) return null;

    out.box = best;
    out.top = best.maxY;
    out.gap = bestGap;
    out.travel = travel;
    out.landX = landX;
    out.landZ = landZ;
    return out;
  }

  /** Find a ledge just ahead/above that the player can pull themselves onto. */
  findLedge(s: PlayerState, out: LedgeHit): LedgeHit | null {
    const p = s.position;
    const r = s.radius;
    const f = s.forward(this.fwd);
    const reach = TUNE.mantleReach;
    const cx = p.x + f.x * (reach * 0.5 + r);
    const cz = p.z + f.z * (reach * 0.5 + r);
    const halfX = Math.abs(f.x) * (reach * 0.5) + r + 0.06;
    const halfZ = Math.abs(f.z) * (reach * 0.5) + r + 0.06;

    this.world.query(
      cx - halfX, p.y - 0.35, cz - halfZ,
      cx + halfX, p.y + TUNE.mantleMaxRise, cz + halfZ,
      SOLID, this.hits,
    );
    let best: CollisionBox | null = null;
    for (const b of this.hits) {
      if (b.flags & NOMANTLE) continue;
      const rise = b.maxY - p.y;
      // Anything the auto step-up already handles must not become a mantle,
      // otherwise every roof lip triggers a climb animation and kills the run.
      if (rise < TUNE.stepHeight - 0.02 || rise > TUNE.mantleMaxRise) continue;
      if (b.maxY > p.y + s.height) continue; // head is below the ledge: can't grab
      if (!best || b.maxY > best.maxY) best = b;
    }
    if (!best) return null;

    // Target spot on top of the ledge, a bit past the edge.
    const n = faceNormal(best, p.x, p.z, this.tmp2);
    const lx = n.x !== 0 ? (n.x > 0 ? best.maxX : best.minX) + f.x * (r + 0.32) : p.x + f.x * 0.3;
    const lz = n.y !== 0 ? (n.y > 0 ? best.maxZ : best.minZ) + f.z * (r + 0.32) : p.z + f.z * 0.3;
    const r2 = r - 0.04;
    if (this.world.overlaps(
      lx - r2, best.maxY + 0.06, lz - r2,
      lx + r2, best.maxY + TUNE.standHeight - 0.08, lz + r2,
    )) return null;
    // There must actually be floor where we land.
    const floor = this.world.groundUnder(lx, lz, r2, best.maxY + 0.05, 0.4);
    if (floor === -Infinity) return null;

    out.box = best;
    out.top = floor;
    out.x = lx;
    out.z = lz;
    return out;
  }
}

const tmpA = new THREE.Vector3();
