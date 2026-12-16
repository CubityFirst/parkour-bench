/**
 * ParkourSystem - geometric queries that make parkour moves possible.
 *
 * Everything here is a pure query against the static AABB world; the
 * PlayerController decides *when* to use the results. Each planner validates
 * the whole path of a move before it is allowed, which is what prevents
 * vaulting through tall walls or mantling into obstacles.
 */

import { CROUCH_HEIGHT, STAND_HEIGHT } from './PlayerPhysics.ts';
import type { PlayerPhysics, Vec3, WallHit } from './PlayerPhysics.ts';
import type { BoxCollider } from '../world/CollisionWorld.ts';

export interface WallInfo {
  box: BoxCollider;
  /** Face normal pointing toward the player. */
  nx: number;
  nz: number;
  /** Distance between the player box and the wall face. */
  gap: number;
}

export interface VaultPlan {
  start: Vec3;
  /** Position above the obstacle's near edge where the feet are at their highest. */
  mid: Vec3;
  end: Vec3;
  top: number;
  dirX: number;
  dirZ: number;
  duration: number;
}

export interface MantlePlan {
  start: Vec3;
  end: Vec3;
  top: number;
  nx: number;
  nz: number;
  duration: number;
}

export const WALLRUN_REACH = 0.75;
export const VAULT_MIN_RISE = 0.3;
export const VAULT_MAX_RISE = 1.25;
export const MANTLE_MIN_RISE = 0.3;
export const MANTLE_MAX_RISE = 2.0;

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export class ParkourSystem {
  private readonly physics: PlayerPhysics;

  constructor(physics: PlayerPhysics) {
    this.physics = physics;
  }

  /**
   * Finds the nearest runnable wall on the left (-1) or right (+1) side of the
   * look direction. A runnable wall is tall (well above the player's head) and
   * extends down past the feet.
   */
  findWall(side: -1 | 1, yaw: number): WallInfo | null {
    const p = this.physics.pos;
    const r = this.physics.radius;
    const rx = Math.cos(yaw) * side;
    const rz = -Math.sin(yaw) * side;
    const y0 = p.y + 0.3;
    const y1 = p.y + 1.5;

    let best: WallInfo | null = null;
    for (const [dx, dz] of DIRS) {
      // The wall's face normal points toward the player, i.e. opposite to the probe direction.
      const nx = -dx;
      const nz = -dz;
      if (nx * rx + nz * rz < -0.45) {
        const region = {
          minX: dx > 0 ? p.x + r : p.x - r - WALLRUN_REACH,
          maxX: dx > 0 ? p.x + r + WALLRUN_REACH : p.x + r,
          minY: y0,
          maxY: y1,
          minZ: dz > 0 ? p.z + r : p.z - r - WALLRUN_REACH,
          maxZ: dz > 0 ? p.z + r + WALLRUN_REACH : p.z + r,
        };
        if (dx !== 0) {
          region.minZ = p.z - r * 0.8;
          region.maxZ = p.z + r * 0.8;
        } else {
          region.minX = p.x - r * 0.8;
          region.maxX = p.x + r * 0.8;
        }
        const hits = this.physics.world.queryToList(region);
        for (const b of hits) {
          if (b.maxY < p.y + 1.6 || b.minY > p.y + 0.6) continue;
          const gap = dx !== 0 ? (dx > 0 ? b.minX - (p.x + r) : p.x - r - b.maxX) : dz > 0 ? b.minZ - (p.z + r) : p.z - r - b.maxZ;
          if (gap > WALLRUN_REACH || gap < -0.05) continue;
          if (!best || gap < best.gap) best = { box: b, nx, nz, gap };
        }
      }
    }
    return best;
  }

  /**
   * Plans a vault over a waist-high obstacle directly ahead.
   * Fails (returns null) unless the obstacle is low enough, nothing taller
   * blocks the path behind it and there is room to stand at every point of the arc.
   */
  planVault(dirX: number, dirZ: number): VaultPlan | null {
    const ph = this.physics;
    const p = ph.pos;
    const start = { x: p.x, y: p.y, z: p.z };

    // Sweep forward between knee and chest height to locate the obstacle.
    let obstacle: BoxCollider | null = null;
    let hitDist = 0;
    for (let d = 0.4; d <= 1.35; d += 0.1) {
      const hits = ph.overlapsAt(p.x + dirX * d, p.y + 0.35, p.z + dirZ * d, VAULT_MAX_RISE - 0.35 + 0.05);
      if (hits.length) {
        obstacle = hits.reduce((a, b) => (b.maxY > a.maxY ? b : a));
        hitDist = d;
        break;
      }
    }
    if (!obstacle) return null;

    const top = obstacle.maxY;
    const rise = top - p.y;
    if (rise < VAULT_MIN_RISE || rise > VAULT_MAX_RISE) return null;

    // Walk forward on top of the obstacle until the player's footprint has fully
    // cleared it (a thin slab just under the top is used to detect the obstacle)
    // while checking that there is room to stand at every point of the arc.
    let exit = -1;
    for (let d = hitDist; d <= hitDist + 2.6; d += 0.1) {
      const x = p.x + dirX * d;
      const z = p.z + dirZ * d;
      const above = ph.overlapsAt(x, top + 0.05, z, STAND_HEIGHT);
      // A taller wall right behind the obstacle makes the vault impossible.
      if (above.length > 0) return null;
      if (ph.overlapsAt(x, top - 0.03, z, 0.02).length === 0) {
        exit = d;
        break;
      }
    }
    if (exit < 0) return null;

    const endDist = exit + 0.4;
    const ex = p.x + dirX * endDist;
    const ez = p.z + dirZ * endDist;
    const ground = ph.world.groundBelow(ph.writeBox({ minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 }, ex, top + 0.02, ez, 0.01), top + 0.02, 3.5);
    const endY = ground ? ground.y : top;

    return {
      start,
      mid: { x: p.x + dirX * (hitDist + 0.05), y: top + 0.1, z: p.z + dirZ * (hitDist + 0.05) },
      end: { x: ex, y: endY, z: ez },
      top,
      dirX,
      dirZ,
      duration: Math.min(0.5, Math.max(0.34, 0.3 + endDist * 0.04)),
    };
  }

  /**
   * Plans a ledge mantle from a wall the player is touching while airborne.
   * The roof edge must be within arm's reach and the space on top must be free.
   */
  planMantle(hit: WallHit): MantlePlan | null {
    const ph = this.physics;
    const p = ph.pos;
    const b = hit.box;
    const top = b.maxY;
    const rise = top - p.y;
    if (rise < MANTLE_MIN_RISE || rise > MANTLE_MAX_RISE) return null;

    const inset = ph.radius + 0.5;
    const tx = p.x - hit.nx * inset;
    const tz = p.z - hit.nz * inset;
    // The landing spot must actually be on top of the box we hit (not past a corner).
    if (tx < b.minX + 0.05 || tx > b.maxX - 0.05 || tz < b.minZ + 0.05 || tz > b.maxZ - 0.05) return null;

    // Rising at the wall face, then moving in: the standing box must be free at every sample.
    for (let d = 0; d <= inset + 1e-6; d += 0.15) {
      const x = p.x - hit.nx * d;
      const z = p.z - hit.nz * d;
      if (ph.overlapAt(x, top + 0.01, z, STAND_HEIGHT)) return null;
    }
    return {
      start: { x: p.x, y: p.y, z: p.z },
      end: { x: tx, y: top, z: tz },
      top,
      nx: hit.nx,
      nz: hit.nz,
      duration: 0.5,
    };
  }

  /** True when a crouched player fits at the given spot. */
  crouchFits(x: number, y: number, z: number): boolean {
    return this.physics.overlapAt(x, y, z, CROUCH_HEIGHT) === null;
  }
}
