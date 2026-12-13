import type { Vec3 } from '../types';
import { Aabb, CollisionWorld, SolidBox } from '../world/CollisionWorld';
import {
  AUTO_GRAB_MAX_BELOW,
  CLIMB_REACH,
  MANTLE_MAX_HEIGHT,
  PLAYER_HALF_WIDTH,
  PLAYER_STAND_HEIGHT,
  VAULT_MAX_DEPTH,
  VAULT_MAX_HEIGHT,
  VAULT_MIN_HEIGHT,
  WALL_DETECT_DIST,
} from '../config';

/** A runnable wall touching the player. `normal` points from the wall towards the player. */
export interface WallContact {
  box: SolidBox;
  normal: Vec3;
}

export type ClimbKind = 'vault' | 'mantle';

/** A ledge the player can climb over. `topY` is the walkable surface height. */
export interface ClimbCandidate {
  box: SolidBox;
  kind: ClimbKind;
  topY: number;
}

/**
 * Detection queries for the parkour moves. Everything here is read-only: the
 * PlayerController decides when to act on the results.
 */
export class ParkourSystem {
  constructor(private readonly world: CollisionWorld) {}

  /** Finds a wall-run surface touching the player's sides (not above or below). */
  findWall(body: Aabb): WallContact | null {
    const d = WALL_DETECT_DIST;
    const lo = body.min;
    const hi = body.max;
    const yLo = lo.y + 0.12;
    const yHi = hi.y - 0.12;

    const probes: Array<{ slab: Aabb; normal: Vec3 }> = [
      // Wall on the +X side: slab just outside max.x
      {
        slab: { min: { x: hi.x - 0.02, y: yLo, z: lo.z + 0.05 }, max: { x: hi.x + d, y: yHi, z: hi.z - 0.05 } },
        normal: { x: -1, y: 0, z: 0 },
      },
      // Wall on the -X side
      {
        slab: { min: { x: lo.x - d, y: yLo, z: lo.z + 0.05 }, max: { x: lo.x + 0.02, y: yHi, z: hi.z - 0.05 } },
        normal: { x: 1, y: 0, z: 0 },
      },
      // Wall on the +Z side
      {
        slab: { min: { x: lo.x + 0.05, y: yLo, z: hi.z - 0.02 }, max: { x: hi.x - 0.05, y: yHi, z: hi.z + d } },
        normal: { x: 0, y: 0, z: -1 },
      },
      // Wall on the -Z side
      {
        slab: { min: { x: lo.x + 0.05, y: yLo, z: lo.z - d }, max: { x: hi.x - 0.05, y: yHi, z: lo.z + 0.02 } },
        normal: { x: 0, y: 0, z: 1 },
      },
    ];

    for (const probe of probes) {
      const boxes = this.world.boxesOverlapping(probe.slab, 'wallrun');
      if (boxes.length > 0) return { box: boxes[0], normal: probe.normal };
    }
    return null;
  }

  /**
   * Finds a ledge in front of the player that can be vaulted (thin, low) or
   * mantled (taller ledge). `pressed` is true for the E key; otherwise only
   * auto-grabs are considered, which happen when airborne and the ledge top is
   * just above the player's feet ("just below the rooftop edge").
   */
  findClimb(body: Aabb, dir: Vec3, airborne: boolean, verticalSpeed: number, pressed: boolean): ClimbCandidate | null {
    const axis: 0 | 2 = Math.abs(dir.x) >= Math.abs(dir.z) ? 0 : 2;
    const sign = (axis === 0 ? dir.x : dir.z) >= 0 ? 1 : -1;
    const feet = body.min.y;
    const key = axis === 0 ? 'x' : 'z';

    // Probe slab in front of the leading face, spanning the body's height.
    const slab: Aabb = {
      min: { x: body.min.x, y: feet - 0.1, z: body.min.z },
      max: { x: body.max.x, y: feet + MANTLE_MAX_HEIGHT, z: body.max.z },
    };
    if (sign > 0) {
      slab.min[key] = body.max[key] - 0.03;
      slab.max[key] = body.max[key] + CLIMB_REACH;
    } else {
      slab.min[key] = body.min[key] - CLIMB_REACH;
      slab.max[key] = body.min[key] + 0.03;
    }

    let best: ClimbCandidate | null = null;
    for (const box of this.world.boxesOverlapping(slab, 'solid')) {
      const top = box.max.y;
      const rel = top - feet;
      if (rel < 0.02 || rel > MANTLE_MAX_HEIGHT) continue;

      if (pressed) {
        if (rel < VAULT_MIN_HEIGHT) continue;
      } else {
        // Auto-grab only while rising slowly or falling, with the ledge just above the feet.
        if (!airborne || verticalSpeed > 2 || rel > AUTO_GRAB_MAX_BELOW) continue;
      }

      // The landing spot must be on this surface and free above it.
      const thickness = box.max[key] - box.min[key];
      const kind: ClimbKind = thickness <= VAULT_MAX_DEPTH && rel <= VAULT_MAX_HEIGHT ? 'vault' : 'mantle';
      const landCenter = sign > 0 ? box.min[key] + PLAYER_HALF_WIDTH + 0.15 : box.max[key] - PLAYER_HALF_WIDTH - 0.15;
      const landing: Aabb = {
        min: { x: body.min.x, y: top + 0.02, z: body.min.z },
        max: { x: body.max.x, y: top + PLAYER_STAND_HEIGHT, z: body.max.z },
      };
      landing.min[key] = landCenter - PLAYER_HALF_WIDTH;
      landing.max[key] = landCenter + PLAYER_HALF_WIDTH;
      if (this.world.overlapsAny(landing, box)) continue;

      if (!best || rel > best.topY - feet) {
        best = { box, kind, topY: top };
      }
    }
    return best;
  }
}
