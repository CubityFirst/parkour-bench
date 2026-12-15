import { clamp } from '../utils/math';
import { Collider, CollisionWorld } from '../world/CollisionWorld';
import { BodyState, PlayerPhysics, STAND_HEIGHT } from './PlayerPhysics';

export interface VaultPlan {
  kind: 'vault';
  collider: Collider;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  dirX: number;
  dirZ: number;
  duration: number;
  clearanceY: number;
  /** Fractions of the trajectory where the feet must be at/above clearance height. */
  t1: number;
  t2: number;
  entrySpeed: number;
  exitSpeed: number;
}

export interface MantlePlan {
  kind: 'mantle';
  collider: Collider;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  dirX: number;
  dirZ: number;
  duration: number;
  entrySpeed: number;
  exitSpeed: number;
  exitYaw: number;
}

/**
 * Geometric queries for the two scripted parkour moves: vaulting low obstacles
 * and catching/recovering onto rooftop ledges.
 */
export class ParkourSystem {
  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
  ) {}

  /**
   * Finds a low obstacle in front of the player that can be cleared with E.
   * Returns the nearest valid plan, or null when the way is blocked by something too tall/deep.
   */
  findVault(body: BodyState, yaw: number): VaultPlan | null {
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const r = body.radius;
    const speed = Math.hypot(body.vx, body.vz);
    let best: VaultPlan | null = null;
    let bestDistance = Infinity;

    for (const c of this.world.boxes) {
      if (!c.vaultable) continue;
      // Only low obstacles rooted near the player's current floor.
      if (c.maxY <= body.y + 0.22 || c.maxY > body.y + 1.36) continue;
      if (c.minY > body.y + 0.3) continue;

      const hit = CollisionWorld.rayAabb2D(body.x, body.z, fx, fz, c.minX, c.maxX, c.minZ, c.maxZ, r + 0.03, 1.9);
      if (!hit) continue;
      // If the ray starts inside the padded obstacle the player is already overlapping it.
      if (hit.tEnter <= 0.001) continue;
      const depth = hit.tExit - hit.tEnter;
      if (depth > 2.75) continue; // large walls / blocks cannot be vaulted

      // Try a few landing spots just beyond the obstacle, nearest first.
      for (const beyond of [0.55, 0.85, 1.15]) {
        const tDest = hit.tExit + beyond;
        const ex = body.x + fx * tDest;
        const ez = body.z + fz * tDest;
        const floor = this.world.highestFloorAt(ex, ez, r * 1.02, body.y + 1.4, body.y - 2.6);
        if (!floor) continue;
        if (floor.collider.id === c.id) continue; // landing on top of a thin barrier is not a vault
        if (this.physics.blockedAt(ex, floor.top, ez, r * 0.94, STAND_HEIGHT)) continue;

        const entrySpeed = speed;
        const distance = tDest;
        const duration = clamp(distance / Math.max(entrySpeed, 6.5), 0.32, 0.58);
        const tEnterFrac = hit.tEnter / distance;
        const tExitFrac = hit.tExit / distance;
        const t1 = clamp(tEnterFrac * 0.95, 0.1, 0.5);
        const t2 = clamp(Math.max(tExitFrac + 0.045, t1 + 0.16), t1 + 0.16, 0.93);
        const clearanceY = Math.max(body.y, c.maxY, floor.top) + 0.16;

        const plan: VaultPlan = {
          kind: 'vault',
          collider: c,
          startX: body.x,
          startY: body.y,
          startZ: body.z,
          endX: ex,
          endY: floor.top,
          endZ: ez,
          dirX: fx,
          dirZ: fz,
          duration,
          clearanceY,
          t1,
          t2,
          entrySpeed,
          exitSpeed: clamp(Math.max(entrySpeed * 0.95, 5.2), 0, 12.5),
        };
        if (hit.tEnter < bestDistance) {
          best = plan;
          bestDistance = hit.tEnter;
        }
        break;
      }
    }

    return best;
  }

  /**
   * Finds a roof edge the player can catch while airborne and just below the lip.
   * `dirX/dirZ` is the horizontal direction the player is trying to move.
   */
  findMantle(body: BodyState, dirX: number, dirZ: number): MantlePlan | null {
    const len = Math.hypot(dirX, dirZ);
    if (len < 0.01) return null;
    const dx = dirX / len;
    const dz = dirZ / len;
    const r = body.radius;
    const reach = r + 0.66;
    const speed = Math.hypot(body.vx, body.vz);
    let best: MantlePlan | null = null;
    let bestT = Infinity;

    for (const c of this.world.boxes) {
      if (!c.mantle) continue;
      const heightDiff = c.maxY - body.y;
      if (heightDiff < 0.28 || heightDiff > 1.75) continue;

      const hit = CollisionWorld.rayAabb2D(body.x, body.z, dx, dz, c.minX, c.maxX, c.minZ, c.maxZ, 0, reach);
      if (!hit) continue;
      if (hit.tEnter <= 0.015) continue;
      // Must be moving into the face, not scraping along it.
      if (hit.nx * dx + hit.nz * dz > -0.3) continue;

      const push = r + 0.3;
      let ex = body.x + dx * (hit.tEnter + push);
      let ez = body.z + dz * (hit.tEnter + push);
      // Clamp slightly inside the roof footprint so the landing is never balanced on a corner.
      const inset = 0.06;
      ex = clamp(ex, c.minX + inset, c.maxX - inset);
      ez = clamp(ez, c.minZ + inset, c.maxZ - inset);
      if (ex <= c.minX + 0.02 || ex >= c.maxX - 0.02 || ez <= c.minZ + 0.02 || ez >= c.maxZ - 0.02) continue;
      if (hit.tEnter < 0.02) continue;

      const endY = c.maxY;
      if (this.physics.blockedAt(ex, endY, ez, r * 0.94, STAND_HEIGHT)) continue;

      const distance = Math.hypot(ex - body.x, ez - body.z);
      const plan: MantlePlan = {
        kind: 'mantle',
        collider: c,
        startX: body.x,
        startY: body.y,
        startZ: body.z,
        endX: ex,
        endY,
        endZ: ez,
        dirX: dx,
        dirZ: dz,
        duration: clamp(0.27 + heightDiff * 0.09, 0.29, 0.43),
        entrySpeed: speed,
        exitSpeed: clamp(Math.max(speed * 0.62, 3.2), 2.8, 6.8),
        exitYaw: Math.atan2(-dx, -dz),
      };
      if (hit.tEnter < bestT) {
        best = plan;
        bestT = hit.tEnter;
      }
    }

    return best;
  }
}
