import * as THREE from 'three';
import { CollisionWorld, rampSurface, type Box, type Ramp, type AABB } from '../world/CollisionWorld';

/**
 * Movement tuning. Every jump in the level was laid out with these numbers:
 *  - Jump apex: JUMP_VELOCITY^2 / (2 * GRAVITY_UP) = 8.2^2 / 50 = 1.34 m
 *  - Flat airtime: 0.33 s up + 0.30 s down = 0.63 s
 *  - Flat sprint jump: 10.5 m/s * 0.63 s = 6.6 m (+ ~1 m of coyote/edge forgiveness)
 *  - Flat run jump: 7 m/s * 0.63 s = 4.4 m
 */
export const PHYS = {
  /** Half width of the player's collision box (the box is 0.6 m x 0.6 m). */
  RADIUS: 0.3,
  STAND_HEIGHT: 1.8,
  CROUCH_HEIGHT: 0.95,
  EYE_STAND: 1.62,
  EYE_SLIDE: 0.8,
  EYE_CROUCH: 0.86,

  /** Small ledges are climbed automatically when walking or landing. */
  STEP_HEIGHT: 0.45,
  /** Distance the player sticks to the ground when walking down small steps / ramps. */
  SNAP_DOWN: 0.3,

  GRAVITY_UP: 25,
  GRAVITY_DOWN: 30,
  /** Extra gravity multiplier while rising without holding jump (variable jump height). */
  JUMP_CUT_GRAVITY: 1.9,
  /** The jump cut only applies after this long, so a quick tap still gives a useful hop (~5 m at sprint). */
  JUMP_CUT_MIN_TIME: 0.1,
  TERMINAL_VELOCITY: 45,
  JUMP_VELOCITY: 8.2,

  RUN_SPEED: 7.0,
  SPRINT_SPEED: 10.5,
  BACK_SPEED: 4.6,
  STRAFE_SPEED: 6.2,
  CROUCH_SPEED: 3.0,
  /** Hard cap on horizontal speed (slide boosts / ramps can briefly exceed sprint speed). */
  MAX_SPEED: 13,

  /** Acceleration up to run speed (snappy). */
  GROUND_ACCEL: 42,
  /** Acceleration from run speed up to sprint speed (builds momentum). */
  SPRINT_ACCEL: 7,
  /** Deceleration with no input. */
  GROUND_FRICTION: 24,
  /** Deceleration when above the target speed (e.g. after releasing sprint). */
  OVERSPEED_DECEL: 5.5,
  /** How fast the velocity direction follows the wish direction on the ground (rad/s). */
  TURN_RATE: 11,
  /** Braking when reversing direction. */
  REVERSE_DECEL: 45,

  AIR_ACCEL: 9,
  /** Air steering can always reach at least this speed (so a standing jump can still move). */
  AIR_MIN_SPEED: 5.5,

  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.15,

  SLIDE_MIN_SPEED: 5.0,
  SLIDE_BOOST: 1.3,
  SLIDE_BOOST_COOLDOWN: 0.9,
  SLIDE_MAX_SPEED: 12.5,
  SLIDE_FRICTION: 3.6,
  SLIDE_END_SPEED: 3.8,
  SLIDE_MIN_TIME: 0.35,
  SLIDE_MAX_TIME: 1.35,
  SLIDE_STEER: 1.2,

  WALLRUN_MIN_SPEED: 6.0,
  WALLRUN_MIN_ALONG_SPEED: 7.5,
  WALLRUN_START_VY: 3.6,
  WALLRUN_GRAVITY: 5.5,
  /** After this long the wall run starts sliding down faster. */
  WALLRUN_FADE_TIME: 1.1,
  WALLRUN_FADE_GRAVITY: 14,
  WALLRUN_MAX_TIME: 1.55,
  /** How far (beyond the body) a wall can be to start a wall run. */
  WALLRUN_PROBE: 1.0,
  /** Airborne players are gently pulled toward red (flagged) run walls within this distance. */
  WALLRUN_ASSIST_RANGE: 3.2,
  WALLRUN_ASSIST_ACCEL: 14,
  WALLRUN_JUMP_OUT: 6.5,
  WALLRUN_JUMP_UP: 7.8,
  /** Maximum wall runs before touching the ground again. */
  WALLRUN_MAX_CHAIN: 3,

  VAULT_MIN_HEIGHT: 0.3,
  VAULT_MAX_HEIGHT: 1.35,
  VAULT_MAX_DEPTH: 2.2,
  VAULT_BUFFER: 0.3,

  /** Ledges are grabbed when their top is between these heights above the feet. */
  MANTLE_MIN_HEIGHT: 0.45,
  MANTLE_MAX_HEIGHT: 2.25,
  MANTLE_REACH: 0.55,

  /** Landing impacts (downward speed, m/s). */
  LAND_SOFT: 6,
  LAND_HARD: 19.5,
  ROLL_WINDOW: 0.3,
} as const;

const SKIN = 0.001;
const MAX_SUBSTEP = 0.12;

export interface MoveResult {
  /** Horizontal collision this step. */
  hitWall: boolean;
  wallNormal: THREE.Vector3;
  wallBox: Box | null;
  hitCeiling: boolean;
  /** Became grounded this step (was airborne). */
  landed: boolean;
  /** Vertical velocity right before landing (negative). */
  impactVy: number;
  /** Total height climbed by automatic step-ups this step. */
  stepped: number;
}

/**
 * Kinematic player body: an axis-aligned box positioned by its feet center.
 * Movement is resolved one axis at a time with sub-stepping, which is exact
 * for axis-aligned geometry and cannot tunnel through thin walls.
 */
export class KinematicBody {
  /** Feet center. */
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  height: number = PHYS.STAND_HEIGHT;
  grounded = false;
  groundBox: Box | null = null;
  groundRamp: Ramp | null = null;
  /** Vertical speed the ground moved the player with during the last step (ramps). */
  groundLiftVelocity = 0;

  private readonly world: CollisionWorld;
  private readonly hits: Box[] = [];
  private readonly result: MoveResult = {
    hitWall: false,
    wallNormal: new THREE.Vector3(),
    wallBox: null,
    hitCeiling: false,
    landed: false,
    impactVy: 0,
    stepped: 0,
  };

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  aabb(out: AABB, x = this.pos.x, y = this.pos.y, z = this.pos.z, height = this.height): AABB {
    out.minX = x - PHYS.RADIUS;
    out.maxX = x + PHYS.RADIUS;
    out.minY = y;
    out.maxY = y + height;
    out.minZ = z - PHYS.RADIUS;
    out.maxZ = z + PHYS.RADIUS;
    return out;
  }

  private readonly tmpBox: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  /** True if the body would fit at the given feet position with the given height. */
  fits(x: number, y: number, z: number, height: number): boolean {
    return !this.world.overlapsAny(this.aabb(this.tmpBox, x, y, z, height));
  }

  /**
   * Moves the body by vel * dt, resolving collisions.
   * @param allowStep allow automatic step-ups (ground and descending air).
   * @param snapDown keep contact with the ground when walking down small steps.
   */
  move(dt: number, allowStep: boolean, snapDown: boolean): MoveResult {
    const r = this.result;
    r.hitWall = false;
    r.wallBox = null;
    r.wallNormal.set(0, 0, 0);
    r.hitCeiling = false;
    r.landed = false;
    r.impactVy = 0;
    r.stepped = 0;

    const wasGrounded = this.grounded;
    const startY = this.pos.y;
    const maxDelta = Math.max(Math.abs(this.vel.x), Math.abs(this.vel.y), Math.abs(this.vel.z)) * dt;
    const steps = Math.max(1, Math.ceil(maxDelta / MAX_SUBSTEP));
    const h = dt / steps;

    for (let i = 0; i < steps; i++) {
      const canStep = allowStep && (this.grounded || this.vel.y <= 2);
      if (this.vel.x !== 0) this.moveHorizontal('x', this.vel.x * h, canStep);
      if (this.vel.z !== 0) this.moveHorizontal('z', this.vel.z * h, canStep);
      this.moveVertical(this.vel.y * h);
    }

    // Ground detection: probe a little below the feet (more when we were grounded, to follow steps / ramps).
    if (this.vel.y <= 0.01) {
      const drop = wasGrounded && snapDown ? PHYS.SNAP_DOWN : 0.03;
      const g = this.world.groundHeight(
        this.pos.x - PHYS.RADIUS + 0.02,
        this.pos.x + PHYS.RADIUS - 0.02,
        this.pos.z - PHYS.RADIUS + 0.02,
        this.pos.z + PHYS.RADIUS - 0.02,
        this.pos.y,
        drop,
        0.02,
      );
      if (g.height > -Infinity && this.fits(this.pos.x, g.height + SKIN, this.pos.z, this.height)) {
        if (!wasGrounded) {
          r.landed = true;
          r.impactVy = this.vel.y;
        }
        this.pos.y = g.height + SKIN;
        this.grounded = true;
        this.groundBox = g.box;
        this.groundRamp = g.ramp;
        this.vel.y = 0;
      } else {
        this.grounded = false;
        this.groundBox = null;
        this.groundRamp = null;
      }
    } else {
      this.grounded = false;
      this.groundBox = null;
      this.groundRamp = null;
    }

    this.groundLiftVelocity = this.grounded ? (this.pos.y - startY) / dt : 0;
    return r;
  }

  private moveHorizontal(axis: 'x' | 'z', delta: number, canStep: boolean): void {
    const p = this.pos;
    const newX = axis === 'x' ? p.x + delta : p.x;
    const newZ = axis === 'z' ? p.z + delta : p.z;
    const a = this.aabb(this.tmpBox, newX, p.y + SKIN, newZ, this.height - SKIN * 2);
    const hits = this.world.query(a.minX, a.minY, a.minZ, a.maxX, a.maxY, a.maxZ, this.hits);

    // Ramps: walking into the high side of a ramp behaves like a wall.
    const ramp = this.world.rampHeightAt(newX, newZ);
    // (ramps are wedges resting on a roof: only block when we are at about their level).
    const rampBlocks = ramp.ramp !== null && ramp.height - p.y > 0.6 && p.y > ramp.ramp.baseY - 1;

    if (hits.length === 0 && !rampBlocks) {
      p.x = newX;
      p.z = newZ;
      return;
    }

    // Try an automatic step-up onto low obstacles.
    if (canStep && hits.length > 0 && !rampBlocks) {
      let top = -Infinity;
      for (const b of hits) top = Math.max(top, b.maxY);
      const rise = top - p.y;
      if (rise > 0 && rise <= PHYS.STEP_HEIGHT && this.fits(newX, top + SKIN, newZ, this.height)) {
        p.x = newX;
        p.z = newZ;
        p.y = top + SKIN;
        this.result.stepped += rise;
        if (this.vel.y < 0) this.vel.y = 0;
        return;
      }
    }

    if (rampBlocks && hits.length === 0) {
      this.result.hitWall = true;
      this.result.wallNormal.set(axis === 'x' ? -Math.sign(delta) : 0, 0, axis === 'z' ? -Math.sign(delta) : 0);
      this.clipVelocity(axis, delta);
      return;
    }

    // Block: clamp to the nearest face of the boxes that we were not already overlapping on this axis.
    let limit = axis === 'x' ? newX : newZ;
    let blockedBy: Box | null = null;
    const cur = axis === 'x' ? p.x : p.z;
    for (const b of hits) {
      const bMin = axis === 'x' ? b.minX : b.minZ;
      const bMax = axis === 'x' ? b.maxX : b.maxZ;
      const alreadyOverlapping = cur + PHYS.RADIUS > bMin + SKIN && cur - PHYS.RADIUS < bMax - SKIN;
      if (alreadyOverlapping) continue; // stuck inside: let the player move out
      if (delta > 0) {
        const c = bMin - PHYS.RADIUS - SKIN;
        if (c < limit) {
          limit = c;
          blockedBy = b;
        }
      } else {
        const c = bMax + PHYS.RADIUS + SKIN;
        if (c > limit) {
          limit = c;
          blockedBy = b;
        }
      }
    }
    if (blockedBy) {
      // Never move backwards because of a clamp (numerical safety).
      limit = delta > 0 ? Math.max(cur, limit) : Math.min(cur, limit);
      this.result.hitWall = true;
      this.result.wallBox = blockedBy;
      this.result.wallNormal.set(axis === 'x' ? -Math.sign(delta) : 0, 0, axis === 'z' ? -Math.sign(delta) : 0);
      this.clipVelocity(axis, delta);
    }
    if (rampBlocks) {
      limit = cur;
      this.result.hitWall = true;
      this.clipVelocity(axis, delta);
    }
    if (axis === 'x') p.x = limit;
    else p.z = limit;
  }

  /**
   * A wall stops the motion, so it also removes the velocity going into it. Otherwise speed
   * "stored" against a wall keeps driving FOV / HUD / audio and launches the player (or a slide)
   * at full speed the moment they turn away.
   */
  private clipVelocity(axis: 'x' | 'z', delta: number): void {
    if (axis === 'x') {
      if (this.vel.x * delta > 0) this.vel.x = 0;
    } else if (this.vel.z * delta > 0) this.vel.z = 0;
  }

  private moveVertical(delta: number): void {
    const p = this.pos;
    if (delta === 0) {
      // Still follow ramp surfaces while walking with zero vertical speed.
      if (this.world.ramps.length > 0) {
        const ramp = this.world.rampHeightAt(p.x, p.z);
        if (ramp.ramp && ramp.height > p.y && p.y >= ramp.height - 0.6) p.y = ramp.height + SKIN;
      }
      return;
    }
    const newY = p.y + delta;
    const a = this.aabb(this.tmpBox, p.x, newY, p.z, this.height);
    const hits = this.world.query(a.minX + SKIN, a.minY, a.minZ + SKIN, a.maxX - SKIN, a.maxY, a.maxZ - SKIN, this.hits);
    let y = newY;
    if (delta < 0) {
      for (const b of hits) {
        // Only floors we were above before this move (boxes we already overlap are ignored).
        if (b.maxY <= p.y + 0.01 && b.maxY > y) y = b.maxY + SKIN;
      }
    } else {
      for (const b of hits) {
        // Only ceilings that were above our head before this move.
        if (b.minY >= p.y + this.height - 0.01) y = Math.min(y, b.minY - this.height - SKIN);
      }
      if (y < newY) {
        this.result.hitCeiling = true;
        this.vel.y = Math.min(this.vel.y, 0);
      }
      y = Math.max(p.y, y);
    }
    // Ramps act as floors: never sink below a ramp surface we are standing on / walking up.
    const ramp = this.world.rampHeightAt(p.x, p.z);
    if (ramp.ramp && ramp.height > y && p.y >= ramp.height - 0.6) y = ramp.height + SKIN;
    p.y = y;
  }
}

/** Helper for the ramp launch: how fast the surface rises along a horizontal velocity. */
export function rampRiseRate(r: Ramp, vx: number, vz: number): number {
  const length = r.axis === 'x' ? r.maxX - r.minX : r.maxZ - r.minZ;
  const along = r.axis === 'x' ? vx : vz;
  return (r.rise / length) * along * r.dir;
}

export { rampSurface };
