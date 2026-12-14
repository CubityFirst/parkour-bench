import * as THREE from 'three';
import type { Box, CollisionWorld } from '../world/CollisionWorld';
import { KinematicBody, PHYS } from './PlayerPhysics';

/**
 * Geometry queries for parkour moves. All level geometry is axis-aligned boxes,
 * so walls are box faces with normals along +-X / +-Z.
 *
 * These functions never move the player; they only answer "is a move possible
 * from here, and along which path?". PlayerController executes the moves.
 */

export interface WallContact {
  /** Unit normal of the wall face, pointing from the wall toward the player. */
  normal: THREE.Vector3;
  /** Coordinate of the face plane along the normal's axis. */
  plane: number;
  /** -1 wall on the player's left, +1 on the right (relative to the given direction). */
  side: -1 | 1;
  /** Unit horizontal direction along the wall, in the direction of travel. */
  tangent: THREE.Vector3;
  /** Gap between the body side and the face. */
  gap: number;
  box: Box;
}

/** A keyframed traversal move (vault over / climb onto / mantle). */
export interface TraversalPlan {
  kind: 'vault' | 'climb' | 'mantle';
  /** Key positions of the feet (start, ..., end). */
  points: THREE.Vector3[];
  /** Duration of each segment (points.length - 1 entries). */
  durations: number[];
  /** Velocity to continue with when the move ends. */
  exitVelocity: THREE.Vector3;
  /** Whether the move ends standing on ground. */
  exitGrounded: boolean;
  /** Top of the obstacle / ledge. */
  topY: number;
}

const tmpA = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

export class ParkourSystem {
  private readonly world: CollisionWorld;
  private readonly body: KinematicBody;
  private readonly hits: Box[] = [];

  constructor(world: CollisionWorld, body: KinematicBody) {
    this.world = world;
    this.body = body;
  }

  // ---------------------------------------------------------------------------
  // Wall running
  // ---------------------------------------------------------------------------

  /**
   * Finds a runnable wall beside the player for travel direction (dirX, dirZ).
   * A face qualifies when it is close to the body side, covers the body vertically,
   * runs roughly parallel to the travel direction and continues ahead of the player.
   */
  findRunnableWall(dirX: number, dirZ: number, maxGap: number = PHYS.WALLRUN_PROBE): WallContact | null {
    const p = this.body.pos;
    const R = PHYS.RADIUS;
    const reach = R + maxGap;
    const feet = p.y;
    const hits = this.world.query(p.x - reach, feet + 0.2, p.z - reach, p.x + reach, feet + 1.7, p.z + reach, this.hits);
    let best: WallContact | null = null;
    for (const b of hits) {
      if (b.flags.noWallRun) continue;
      // Must cover the body from the knees to above the head-ish.
      if (b.minY > feet + 0.45 || b.maxY < feet + 1.55) continue;
      // Unflagged walls must be real walls (not crates): tall above the feet.
      if (!b.flags.wallRun && b.maxY < feet + 2.2) continue;
      for (let face = 0; face < 4; face++) {
        let nx = 0;
        let nz = 0;
        let gap: number;
        let plane: number;
        let along: number;
        let alongMin: number;
        let alongMax: number;
        if (face === 0) {
          nx = 1;
          plane = b.maxX;
          gap = p.x - R - b.maxX;
          along = p.z;
          alongMin = b.minZ;
          alongMax = b.maxZ;
        } else if (face === 1) {
          nx = -1;
          plane = b.minX;
          gap = b.minX - (p.x + R);
          along = p.z;
          alongMin = b.minZ;
          alongMax = b.maxZ;
        } else if (face === 2) {
          nz = 1;
          plane = b.maxZ;
          gap = p.z - R - b.maxZ;
          along = p.x;
          alongMin = b.minX;
          alongMax = b.maxX;
        } else {
          nz = -1;
          plane = b.minZ;
          gap = b.minZ - (p.z + R);
          along = p.x;
          alongMin = b.minX;
          alongMax = b.maxX;
        }
        if (gap < -0.06 || gap > maxGap) continue;
        if (along < alongMin + 0.05 || along > alongMax - 0.05) continue;
        const dn = dirX * nx + dirZ * nz;
        // Not head-on, and not moving away from the wall quickly.
        if (Math.abs(dn) > 0.8 || dn > 0.45) continue;
        // Tangent = direction projected onto the wall plane.
        let tx = dirX - nx * dn;
        let tz = dirZ - nz * dn;
        const tl = Math.hypot(tx, tz);
        if (tl < 1e-4) continue;
        tx /= tl;
        tz /= tl;
        // The wall must continue at least a little ahead of us.
        const aheadAlong = nx !== 0 ? tz : tx;
        const remaining = aheadAlong > 0 ? alongMax - along : along - alongMin;
        if (remaining < 0.6) continue;
        if (!best || gap < best.gap) {
          // Right vector of the travel direction is (-dirZ, dirX); the wall lies at -normal.
          const side: -1 | 1 = -nx * -dirZ + -nz * dirX > 0 ? 1 : -1;
          best = {
            normal: new THREE.Vector3(nx, 0, nz),
            plane,
            side,
            tangent: new THREE.Vector3(tx, 0, tz),
            gap,
            box: b,
          };
        }
      }
    }
    return best;
  }

  /** Checks that the same wall plane still exists beside the player (walls may be made of several boxes). */
  wallContinues(contact: WallContact): WallContact | null {
    // The player is pulled onto the wall over a few frames, so allow the current gap (+ a margin).
    const next = this.findRunnableWall(contact.tangent.x, contact.tangent.z, Math.max(0.3, contact.gap + 0.08));
    if (!next) return null;
    if (next.normal.x !== contact.normal.x || next.normal.z !== contact.normal.z) return null;
    if (Math.abs(next.plane - contact.plane) > 0.3) return null;
    return next;
  }

  // ---------------------------------------------------------------------------
  // Vaulting
  // ---------------------------------------------------------------------------

  /**
   * Plans a vault over (or a climb onto) a low obstacle ahead along (dirX, dirZ).
   * Returns null when nothing vaultable is within reach, the obstacle is too tall
   * (prevents vaulting through big walls), or the path over it is obstructed.
   */
  planVault(dirX: number, dirZ: number, speed: number, maxReach?: number): TraversalPlan | null {
    const body = this.body;
    const p = body.pos;
    const feet = p.y;
    const reach = maxReach ?? 0.45 + Math.min(Math.max(speed, 0), 12) * 0.11;

    // 1) First distance along the direction where the body (above step height) is blocked.
    let s0 = -1;
    for (let s = 0.04; s <= reach + 1e-6; s += 0.04) {
      const x = p.x + dirX * s;
      const z = p.z + dirZ * s;
      if (this.world.overlapsAny(body.aabb(tmpA, x, feet + PHYS.STEP_HEIGHT + 0.02, z, body.height - PHYS.STEP_HEIGHT - 0.02))) {
        s0 = s;
        break;
      }
    }
    if (s0 < 0) return null;

    // 2) Obstacle top: highest box top within a thin column just past the body's front face.
    //    (The body front is RADIUS ahead of the center; s0 is the extra distance to contact.)
    const reachIn = s0 + PHYS.RADIUS + 0.1;
    const cx = p.x + dirX * reachIn;
    const cz = p.z + dirZ * reachIn;
    const col = this.world.query(cx - 0.1, feet + 0.05, cz - 0.1, cx + 0.1, feet + PHYS.VAULT_MAX_HEIGHT + 1.2, cz + 0.1, this.hits);
    let top = -Infinity;
    for (const b of col) top = Math.max(top, b.maxY);
    if (top === -Infinity) return null;
    const height = top - feet;
    if (height < PHYS.VAULT_MIN_HEIGHT || height > PHYS.VAULT_MAX_HEIGHT) return null;

    // 3) Walk across the obstacle at "vault height" until the body fits at the original level again.
    const overY = top + 0.06;
    const vaultBodyHeight = 1.1;
    let s1 = -1;
    for (let s = s0; s <= s0 + PHYS.VAULT_MAX_DEPTH + PHYS.RADIUS * 2 + 0.05; s += 0.05) {
      const x = p.x + dirX * s;
      const z = p.z + dirZ * s;
      if (!body.fits(x, overY, z, vaultBodyHeight)) {
        s1 = -2; // something blocks the path over the obstacle (a wall behind it, a low ceiling)
        break;
      }
      if (s > s0 + 0.1 && body.fits(x, feet + 0.02, z, body.height)) {
        s1 = s;
        break;
      }
    }
    if (s1 === -2) return null;

    const exitSpeed = Math.max(speed * 0.97, 6.5);
    const plan: TraversalPlan = {
      kind: 'vault',
      points: [],
      durations: [],
      exitVelocity: new THREE.Vector3(dirX * exitSpeed, 0, dirZ * exitSpeed),
      exitGrounded: false,
      topY: top,
    };
    const v = Math.max(speed, 6.5);
    // Approach point (rise while closing in on the obstacle).
    const sA = Math.max(0, s0 - 0.1);
    const riseTime = Math.max(0.11 + height * 0.06, sA / v);

    if (s1 > 0) {
      // Vault over: rise, glide over the top, then come down on the far side.
      const far = this.world.groundHeight(
        p.x + dirX * s1 - PHYS.RADIUS,
        p.x + dirX * s1 + PHYS.RADIUS,
        p.z + dirZ * s1 - PHYS.RADIUS,
        p.z + dirZ * s1 + PHYS.RADIUS,
        feet + 0.05,
        0.6,
        0.05,
      );
      plan.points.push(
        p.clone(),
        new THREE.Vector3(p.x + dirX * sA, overY, p.z + dirZ * sA),
        new THREE.Vector3(p.x + dirX * s1, overY + 0.02, p.z + dirZ * s1),
      );
      plan.durations.push(riseTime, Math.max(0.12, (s1 - sA) / v));
      if (far.height > -Infinity) {
        const sEnd = s1 + Math.min(0.9, v * 0.11);
        const ex = p.x + dirX * sEnd;
        const ez = p.z + dirZ * sEnd;
        if (body.fits(ex, far.height + 0.002, ez, body.height)) {
          plan.points.push(new THREE.Vector3(ex, far.height + 0.002, ez));
          plan.durations.push(0.12);
          plan.exitGrounded = true;
        }
      }
      if (!plan.exitGrounded) plan.exitVelocity.y = 1.2; // small hop off into the air (e.g. over a roof edge)
      return plan;
    }

    // Obstacle deeper than a vault: climb on top of it instead.
    return this.planClimbOnto(dirX, dirZ, s0, top, speed, 'climb');
  }

  // ---------------------------------------------------------------------------
  // Ledge grab / mantle
  // ---------------------------------------------------------------------------

  /**
   * Looks for a ledge in front of the player (along dirX, dirZ) whose top is within arm's reach,
   * with room to stand on it. Used for ledge recovery after short jumps and for climbing walls.
   */
  planMantle(dirX: number, dirZ: number, speed: number): TraversalPlan | null {
    const body = this.body;
    const p = body.pos;
    const feet = p.y;

    // Find the wall in front at chest/hand height.
    let s0 = -1;
    for (let s = 0.02; s <= PHYS.MANTLE_REACH + 1e-6; s += 0.04) {
      const x = p.x + dirX * s;
      const z = p.z + dirZ * s;
      if (this.world.overlapsAny(body.aabb(tmpA, x, feet + 0.35, z, Math.max(0.3, Math.min(body.height, PHYS.MANTLE_MAX_HEIGHT) - 0.35)))) {
        s0 = s;
        break;
      }
    }
    if (s0 < 0) return null;

    // Ledge top in a thin column just beyond the face (the face is RADIUS + s0 ahead of the center).
    const reachIn = s0 + PHYS.RADIUS + 0.12;
    const cx = p.x + dirX * reachIn;
    const cz = p.z + dirZ * reachIn;
    const col = this.world.query(cx - 0.12, feet + 0.05, cz - 0.12, cx + 0.12, feet + PHYS.MANTLE_MAX_HEIGHT + 1.85, cz + 0.12, this.hits);
    let top = -Infinity;
    let grabbable = true;
    for (const b of col) {
      if (b.maxY > top) {
        top = b.maxY;
        grabbable = !b.flags.noMantle;
      }
    }
    if (top === -Infinity || !grabbable) return null;
    const height = top - feet;
    if (height < PHYS.MANTLE_MIN_HEIGHT || height > PHYS.MANTLE_MAX_HEIGHT) return null;
    return this.planClimbOnto(dirX, dirZ, s0, top, speed, 'mantle');
  }

  /** Shared path for mantles and climbs: pull up at the wall, then step forward onto the top. */
  private planClimbOnto(dirX: number, dirZ: number, s0: number, top: number, speed: number, kind: 'climb' | 'mantle'): TraversalPlan | null {
    const body = this.body;
    const p = body.pos;
    const feet = p.y;
    const height = top - feet;

    // Room to pull up in place (nothing above our head up to standing-on-the-ledge height).
    const contact = Math.max(0, s0 - 0.04);
    const ax = p.x + dirX * contact;
    const az = p.z + dirZ * contact;
    if (!body.fits(ax, feet + 0.05, az, Math.max(body.height, top + 1.0 - feet))) {
      // Allow a lower pull-up envelope when crouched under something.
      if (!body.fits(ax, top + 0.05, az, 1.0)) return null;
    }

    // Standing spot on top of the ledge.
    let target: THREE.Vector3 | null = null;
    for (let d = s0 + PHYS.RADIUS * 2 + 0.05; d <= s0 + PHYS.RADIUS * 2 + 0.75; d += 0.1) {
      const tx = p.x + dirX * d;
      const tz = p.z + dirZ * d;
      if (body.fits(tx, top + 0.002, tz, PHYS.STAND_HEIGHT)) {
        // Something to stand on (the ledge must actually be under the target).
        const g = this.world.groundHeight(tx - PHYS.RADIUS + 0.05, tx + PHYS.RADIUS - 0.05, tz - PHYS.RADIUS + 0.05, tz + PHYS.RADIUS - 0.05, top + 0.01, 0.05, 0.05);
        if (g.height > -Infinity) {
          target = new THREE.Vector3(tx, top + 0.002, tz);
          break;
        }
      }
    }
    if (!target) return null;
    // The forward motion at ledge height must be clear too.
    const mid = new THREE.Vector3(p.x + dirX * (s0 + 0.15), top + 0.03, p.z + dirZ * (s0 + 0.15));
    if (!body.fits(mid.x, mid.y, mid.z, 1.1)) return null;

    const up = new THREE.Vector3(ax, top + 0.03, az);
    const climbTime = kind === 'climb' ? 0.16 + height * 0.1 : 0.18 + height * 0.11;
    const exitSpeed = kind === 'climb' ? Math.max(Math.min(speed * 0.85, 9), 4) : Math.max(Math.min(speed * 0.5, 6), 3.2);
    return {
      kind,
      points: [p.clone(), up, target],
      durations: [climbTime, 0.16],
      exitVelocity: new THREE.Vector3(dirX * exitSpeed, 0, dirZ * exitSpeed),
      exitGrounded: true,
      topY: top,
    };
  }
}
