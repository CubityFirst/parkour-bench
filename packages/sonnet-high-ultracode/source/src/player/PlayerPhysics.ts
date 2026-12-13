import { CollisionWorld, type Box, type Face } from '../world/CollisionWorld';
import type { PlayerState } from './PlayerState';

/**
 * Every movement number in one place. The level is designed against these
 * values (see world/LevelLayout.ts), so change them with care.
 */
export const TUNING = {
  /** Fixed simulation step. Rendering interpolates between steps. */
  fixedDt: 1 / 120,

  // Body
  radius: 0.35, // half width of the square footprint
  standHeight: 1.8,
  slideHeight: 0.9,
  standEye: 1.66,
  slideEye: 0.7,
  stepHeight: 0.36, // ground-level lips up to this height are walked over

  // Ground movement
  walkSpeed: 6.4,
  sprintSpeed: 10.5,
  crouchSpeed: 3.2,
  backwardFactor: 0.72,
  groundAccel: 44,
  groundFriction: 42, // deceleration with no input
  overspeedDecel: 6, // gentle decay when faster than the wish speed
  turnGrip: 20, // how fast sideways drift is killed while steering
  landGraceTime: 0.14, // reduced friction right after landing

  // Air movement
  gravity: 27,
  fallGravityMul: 1.12,
  jumpCutMul: 2.4, // extra gravity when jump is released while rising
  terminalVelocity: 52,
  airAccel: 12,
  jumpSpeed: 8.9,
  coyoteTime: 0.11,
  jumpBufferTime: 0.13,
  maxHorizontalSpeed: 15,

  // Landing
  softLandSpeed: 6,
  hardLandSpeed: 17.5,

  // Sliding
  slideMinStartSpeed: 3.5,
  slideBoost: 0.8,
  slideBoostCap: 11.6,
  slideFriction: 4.4,
  slideMinTime: 0.22,
  slideSteer: 1.6, // rad/s of steering while sliding

  // Wall running
  wallMinSpeed: 6.6,
  /** How far from the body a wall can be and still be grabbed (generous on purpose). */
  wallGrabReach: 1.15,
  /** Reach while already running; the player is pulled in to touch the wall. */
  wallStayReach: 1.35,
  wallMaxTime: 1.75,
  wallBudget: 2.6,
  wallSpeed: 9.6,
  /** Wall-running glides: vertical speed eases toward a slow sink. */
  wallSinkSpeed: -1.3,
  wallVyDamp: 3.2,
  wallStick: 1.4,
  wallJumpAway: 5.6,
  wallJumpUp: 8.4,
  wallJumpForward: 0.92,

  // Vault / mantle
  vaultMinHeight: 0.42,
  vaultMaxHeight: 1.5,
  vaultMaxDepth: 2.6,
  vaultClearHeight: 1.25,
  mantleMaxReach: 1.95,
  mantleMinReach: 0.12,
  vaultBuffer: 0.22,

  // Camera / feel
  killDepth: 26, // fall this far below the last checkpoint -> respawn
} as const;

/** Result of probing for a wall-runnable surface beside the player. */
export interface WallHit {
  box: Box;
  face: Face;
  /** Outward normal (points at the player). */
  nx: number;
  nz: number;
  dist: number;
}

/**
 * Collision-aware integration. The player is a vertical AABB; movement is
 * resolved one axis at a time (X, Z, then Y), which is simple and very robust
 * for axis-aligned level geometry.
 */
export class PlayerPhysics {
  private readonly hits: Box[] = [];
  private readonly probeHits: Box[] = [];

  constructor(readonly world: CollisionWorld) {}

  /** Does a player body of the given height fit with feet at (x, y, z)? */
  fits(x: number, y: number, z: number, height: number): boolean {
    const r = TUNING.radius;
    return !this.world.overlaps(x - r, y, z - r, x + r, y + height, z + r);
  }

  canStand(s: PlayerState): boolean {
    return this.fits(s.pos.x, s.pos.y, s.pos.z, TUNING.standHeight);
  }

  /**
   * Move the player by its velocity for `dt` seconds with collision, then
   * refresh ground contact. Large per-step distances are split so a fast
   * player can never skip across a thin wall.
   */
  move(s: PlayerState, dt: number): void {
    s.hitWallX = 0;
    s.hitWallZ = 0;
    s.hitWallBox = null;
    const canStep = s.grounded && s.vel.y <= 0.5;

    const maxDelta = Math.max(Math.abs(s.vel.x), Math.abs(s.vel.y), Math.abs(s.vel.z)) * dt;
    const steps = Math.max(1, Math.ceil(maxDelta / 0.25));
    const sd = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.moveAxis(s, 0, s.vel.x * sd, canStep);
      this.moveAxis(s, 2, s.vel.z * sd, canStep);
      this.moveAxis(s, 1, s.vel.y * sd, false);
    }
    this.updateGround(s);
  }

  private moveAxis(s: PlayerState, axis: 0 | 1 | 2, d: number, canStep: boolean): void {
    if (d === 0) return;
    const p = s.pos;
    const r = TUNING.radius;
    if (axis === 0) p.x += d;
    else if (axis === 1) p.y += d;
    else p.z += d;

    for (let iter = 0; iter < 6; iter++) {
      const hits = this.world.query(p.x - r, p.y, p.z - r, p.x + r, p.y + s.height, p.z + r, this.hits);
      if (hits.length === 0) return;
      const b = hits[0];

      if (axis === 1) {
        if (d < 0) {
          p.y = b.maxY;
          s.groundBox = b;
        } else {
          p.y = b.minY - s.height;
        }
        s.vel.y = 0;
        continue;
      }

      // Horizontal: try stepping up small lips while grounded.
      if (canStep) {
        const rise = b.maxY - p.y;
        if (rise > 0.001 && rise <= TUNING.stepHeight && this.fits(p.x, b.maxY, p.z, s.height)) {
          p.y = b.maxY;
          continue;
        }
      }

      if (axis === 0) {
        if (d > 0) {
          p.x = b.minX - r;
          s.hitWallX = -1;
        } else {
          p.x = b.maxX + r;
          s.hitWallX = 1;
        }
        s.vel.x = 0;
      } else {
        if (d > 0) {
          p.z = b.minZ - r;
          s.hitWallZ = -1;
        } else {
          p.z = b.maxZ + r;
          s.hitWallZ = 1;
        }
        s.vel.z = 0;
      }
      s.hitWallBox = b;
    }
  }

  /** Probe just below the feet to decide whether the player stands on something. */
  private updateGround(s: PlayerState): void {
    const p = s.pos;
    const r = TUNING.radius - 0.02;
    if (s.vel.y > 0.01) {
      s.grounded = false;
      s.groundBox = null;
      return;
    }
    const hits = this.world.query(p.x - r, p.y - 0.05, p.z - r, p.x + r, p.y + 0.0005, p.z + r, this.probeHits);
    if (hits.length > 0) {
      // Prefer the highest surface under the feet.
      let best = hits[0];
      for (let i = 1; i < hits.length; i++) if (hits[i].maxY > best.maxY) best = hits[i];
      s.grounded = true;
      s.groundBox = best;
      s.vel.y = 0;
      // Settle exactly on the surface to avoid hovering.
      if (p.y - best.maxY < 0.05 && p.y - best.maxY > 0) p.y = best.maxY;
    } else {
      s.grounded = false;
      s.groundBox = null;
    }
  }

  /**
   * Look for a wall-runnable face right beside the player (all four compass
   * directions). Returns the closest valid face or null.
   */
  findWall(s: PlayerState, reach: number): WallHit | null {
    const p = s.pos;
    const r = TUNING.radius;
    const y0 = p.y + 0.45;
    const y1 = p.y + s.height - 0.25;
    const inset = r - 0.05;
    let best: WallHit | null = null;

    const dirs: Array<{ axis: 'x' | 'z'; sign: 1 | -1; face: Face }> = [
      { axis: 'x', sign: 1, face: '-x' },
      { axis: 'x', sign: -1, face: '+x' },
      { axis: 'z', sign: 1, face: '-z' },
      { axis: 'z', sign: -1, face: '+z' },
    ];
    for (const d of dirs) {
      let hits: Box[];
      if (d.axis === 'x') {
        const x0 = d.sign > 0 ? p.x + r - 0.02 : p.x - r - reach;
        const x1 = d.sign > 0 ? p.x + r + reach : p.x - r + 0.02;
        hits = this.world.query(x0, y0, p.z - inset, x1, y1, p.z + inset, this.probeHits);
      } else {
        const z0 = d.sign > 0 ? p.z + r - 0.02 : p.z - r - reach;
        const z1 = d.sign > 0 ? p.z + r + reach : p.z - r + 0.02;
        hits = this.world.query(p.x - inset, y0, z0, p.x + inset, y1, z1, this.probeHits);
      }
      for (const b of hits) {
        if (!b.wallrun || !b.wallrun.includes(d.face)) continue;
        let dist: number;
        if (d.axis === 'x') dist = d.sign > 0 ? b.minX - (p.x + r) : p.x - r - b.maxX;
        else dist = d.sign > 0 ? b.minZ - (p.z + r) : p.z - r - b.maxZ;
        if (!best || dist < best.dist) {
          best = {
            box: b,
            face: d.face,
            nx: d.axis === 'x' ? -d.sign : 0,
            nz: d.axis === 'z' ? -d.sign : 0,
            dist: Math.max(0, dist),
          };
        }
      }
    }
    return best;
  }
}
