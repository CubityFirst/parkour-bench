/**
 * PlayerPhysics - the player's collision body.
 *
 * `PhysicsBody` owns position/velocity and knows how to move through the CollisionWorld:
 *   X sweep -> Z sweep (-> step-up when walking into a low ledge) -> Y sweep.
 * Sweeps are exact (no tunnelling at any speed) and blocked axes lose their velocity, which
 * produces natural wall sliding. It deliberately contains NO gameplay rules (sprint, slide,
 * wall run...): those live in PlayerController / ParkourSystem and only drive velocity.
 *
 * The collider is an upright box: `pos` is the centre of the feet, `halfW` the half width on
 * X and Z and `height` the full height (it shrinks while sliding).
 */
import { Vector3 } from 'three';
import type { AABB, SolidBox } from '../types';
import { PLAYER } from '../config';
import { CollisionWorld, SKIN } from '../world/CollisionWorld';

/** How far below the feet we still count as "standing" and snap to the floor. */
export const GROUND_SNAP = 0.06;

export class PhysicsBody {
  readonly pos = new Vector3();
  readonly vel = new Vector3();
  halfW: number = PLAYER.HALF_WIDTH;
  height: number = PLAYER.STAND_HEIGHT;
  grounded = false;
  /** Surface the body is standing on (valid when grounded). */
  readonly support: { y: number; box: SolidBox | null } = { y: 0, box: null };

  // Results of the most recent move() call.
  blockedX = false;
  blockedZ = false;
  hitCeiling = false;
  hitFloor = false;
  /** Net height gained by stepping up a ledge during the last move() (0 if none). */
  stepUp = 0;
  /** Vertical velocity before collision response of the last move() (for landing impact). */
  preMoveVy = 0;

  private readonly bounds: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(readonly world: CollisionWorld) {}

  /** Current AABB (shared object - copy it if you keep it). */
  getBounds(): AABB {
    const b = this.bounds;
    b.minX = this.pos.x - this.halfW;
    b.maxX = this.pos.x + this.halfW;
    b.minY = this.pos.y;
    b.maxY = this.pos.y + this.height;
    b.minZ = this.pos.z - this.halfW;
    b.maxZ = this.pos.z + this.halfW;
    return b;
  }

  /** AABB for a hypothetical body of `height` standing at (x, y, z). Writes into `out`. */
  static boundsAt(out: AABB, x: number, y: number, z: number, halfW: number, height: number): AABB {
    out.minX = x - halfW;
    out.maxX = x + halfW;
    out.minY = y;
    out.maxY = y + height;
    out.minZ = z - halfW;
    out.maxZ = z + halfW;
    return out;
  }

  /** Integrate velocity over `dt` with collision. `allowStep` lets a grounded body climb low ledges. */
  move(dt: number, allowStep: boolean): void {
    this.blockedX = false;
    this.blockedZ = false;
    this.hitCeiling = false;
    this.hitFloor = false;
    this.stepUp = 0;
    this.preMoveVy = this.vel.y;

    const dx = this.vel.x * dt;
    const dz = this.vel.z * dt;
    const dy = this.vel.y * dt;

    const sy = this.pos.y;

    // --- horizontal: X then Z -------------------------------------------------
    const ax = this.world.sweep(0, this.getBounds(), dx);
    this.pos.x += ax;
    const az = this.world.sweep(2, this.getBounds(), dz);
    this.pos.z += az;
    this.blockedX = Math.abs(ax - dx) > 1e-6;
    this.blockedZ = Math.abs(az - dz) > 1e-6;

    if ((this.blockedX || this.blockedZ) && allowStep) {
      this.tryStepUp(dx - ax, dz - az, sy);
    }
    if (this.blockedX) this.vel.x = 0;
    if (this.blockedZ) this.vel.z = 0;

    // --- vertical ---------------------------------------------------------------
    if (dy !== 0) {
      const ay = this.world.sweep(1, this.getBounds(), dy);
      this.pos.y += ay;
      if (Math.abs(ay - dy) > 1e-7) {
        if (dy < 0) this.hitFloor = true;
        else this.hitCeiling = true;
        this.vel.y = 0;
      }
    }
  }

  /**
   * After a blocked horizontal move: lift up to STEP_HEIGHT, retry the remaining distance and
   * settle back down. Accepted only if it makes real progress and ends on solid ground.
   */
  private tryStepUp(remX: number, remZ: number, startY: number): void {
    const px = this.pos.x;
    const py = this.pos.y;
    const pz = this.pos.z;

    const up = this.world.sweep(1, this.getBounds(), PLAYER.STEP_HEIGHT);
    if (up < 0.01) return; // ceiling right above us
    this.pos.y += up;

    const bx = this.world.sweep(0, this.getBounds(), remX);
    this.pos.x += bx;
    const bz = this.world.sweep(2, this.getBounds(), remZ);
    this.pos.z += bz;

    const progress = Math.abs(bx) + Math.abs(bz);
    if (progress < 1e-4) {
      this.pos.set(px, py, pz);
      return;
    }

    // Settle onto whatever is below (at most the amount we lifted + a little).
    const down = this.world.sweep(1, this.getBounds(), -(up + GROUND_SNAP));
    this.pos.y += down;

    const net = this.pos.y - startY;
    // Must land on something solid (not hover above a drop) and have gained height to count as a step.
    const support = this.world.supportBelow(this.getBounds(), GROUND_SNAP);
    if (!support || net < -0.0005) {
      this.pos.set(px, py, pz);
      return;
    }
    if (net > 0.001) this.stepUp = net;
    // The blocked axes were (partially) freed by climbing.
    this.blockedX = this.blockedX && Math.abs(bx) < 1e-6;
    this.blockedZ = this.blockedZ && Math.abs(bz) < 1e-6;
  }

  /**
   * Update `grounded` from the floor under the feet; snaps to the surface when within GROUND_SNAP
   * (only while not rising). Returns the new grounded state.
   */
  probeGround(): boolean {
    const hit = this.world.supportBelow(this.getBounds(), GROUND_SNAP, 0.01, this.support);
    if (hit && this.vel.y <= 0.01) {
      this.pos.y = hit.y + SKIN;
      this.vel.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }
    return this.grounded;
  }

  /**
   * Walking off a low ledge: if the floor is within `maxDist` below, drop onto it instead of becoming
   * airborne (no hopping down stair-like geometry). Returns true if snapped.
   */
  stickToGround(maxDist: number): boolean {
    const d = this.world.sweep(1, this.getBounds(), -maxDist);
    if (d <= -maxDist + 1e-6) return false; // nothing found within reach
    if (d >= 0) return false;
    this.pos.y += d;
    return this.probeGround();
  }

  /** Distance from the feet down to the nearest floor (Infinity if none within `max`). */
  heightAboveGround(max: number): number {
    const hit = this.world.supportBelow(this.getBounds(), max, 0.01);
    return hit ? Math.max(0, this.pos.y - hit.y) : Infinity;
  }

  /** Is there room to stand up to full height here? */
  canStandUp(): boolean {
    if (this.height >= PLAYER.STAND_HEIGHT - 1e-6) return true;
    const b = this.getBounds();
    b.minY = this.pos.y + this.height - 0.001;
    b.maxY = this.pos.y + PLAYER.STAND_HEIGHT;
    return this.world.isFree(b);
  }

  /** Change collider height (feet stay put). The caller is responsible for headroom when growing. */
  setHeight(h: number): void {
    this.height = h;
  }

  /** Push out of any overlapping solids (safety net after teleports / kinematic moves). */
  depenetrate(): boolean {
    return this.world.resolvePenetration(this.pos, this.halfW, this.height);
  }
}
