/**
 * Kinematic player body: an axis-aligned box (square footprint of half width
 * `radius`, variable `height`) whose `position` is the center of the feet.
 *
 * Movement is a swept box resolved one axis at a time against the collision
 * world. Because every solid is an axis-aligned box, a single-axis sweep is
 * exact: the box stops precisely at the first face in its way, however fast
 * it moves. Moves are still cut into short sub-moves so the X / Z / Y order
 * cannot cut corners around thin geometry.
 *
 * Pure TypeScript (no three.js, no DOM).
 */
import type { Vec3Like } from '../core/types';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';
import type { Tuning } from './Tuning';

/**
 * Contact tolerance (1 mm). The box is shrunk by this much on the axes it is
 * NOT moving along, so faces that only graze it (the floor it stands on, the
 * wall it slides along, a neighbouring roof tile that is a hair higher) never
 * block a move. This is what makes seams between adjacent boxes invisible.
 */
export const SKIN = 1e-3;

/**
 * A sweep ignores a collider only when the box is already deeper inside it
 * than this (so a box that somehow got stuck can always move back out).
 * It is deliberately larger than SKIN: every "does it fit here" check in the
 * game uses a box shrunk by SKIN, so a pose that passed such a check is
 * always still treated as resting AGAINST the surface, never as inside it.
 */
const INSIDE_TOLERANCE = SKIN * 2;

/** A wall closer than this to the box counts as "touching" for steering along walls. */
const WALL_TOUCH_DISTANCE = 0.01;

/**
 * Corner assist: a box-shaped body that clips the corner of an obstacle by a
 * few centimetres would stop dead. When the overlap is at most this much the
 * body slips sideways around the corner instead and keeps its speed.
 */
const CORNER_ASSIST_OVERLAP = 0.15;
/** The way ahead must be free for this distance after slipping around a corner. */
const CORNER_ASSIST_PROBE = 0.06;

/** No sub-move is longer than this fraction of the player's half width. */
const SUB_MOVE_RADIUS_FRACTION = 0.25;

export class PlayerPhysics {
  /** Center of the feet. */
  readonly position: Vec3Like = { x: 0, y: 0, z: 0 };
  readonly velocity: Vec3Like = { x: 0, y: 0, z: 0 };
  /** Current collision height (stand height or slide height). */
  height: number;
  readonly radius: number;

  // --- Results of the latest move() -----------------------------------------
  /** Direction (-1 / +1) in which the X movement was stopped by a solid, 0 if it was free. */
  blockedX: -1 | 0 | 1 = 0;
  blockedZ: -1 | 0 | 1 = 0;
  hitCeiling = false;
  hitFloor = false;
  /** Height gained (+) or lost (-) through step-ups and ground snapping, for camera smoothing. */
  stepDelta = 0;
  /**
   * Exact horizontal position at which the feet touched the floor during the
   * latest move() that set `hitFloor` (the move itself carries on sliding along
   * the floor for the rest of the step). Lets jump lengths be measured
   * independently of the step rate.
   */
  floorContactX = 0;
  floorContactZ = 0;

  /**
   * Corner assist (see CORNER_ASSIST_OVERLAP) is applied only to obstacles
   * whose top is more than this far above the feet. 0 = every obstacle,
   * Infinity = off. In the air it is set to the mantle reach, so a ledge that
   * can be grabbed is grabbed rather than slipped past.
   */
  cornerAssistMinHeight = 0;

  /** How often the safety net had to push the box out of geometry (should stay 0). */
  depenetrationCount = 0;

  private readonly world: CollisionWorld;
  private readonly tuning: Tuning;
  private readonly scratch: Collider[] = [];
  /** Collider that stopped the latest single-axis sweep, or null when it ran its full length. */
  private sweepHit: Collider | null = null;

  constructor(world: CollisionWorld, tuning: Tuning) {
    this.world = world;
    this.tuning = tuning;
    this.radius = tuning.radius;
    this.height = tuning.standHeight;
  }

  // ---------------------------------------------------------------------------
  // Movement
  // ---------------------------------------------------------------------------

  /**
   * Moves the box by the given displacement, sliding along whatever it hits.
   * The contact flags (blockedX / blockedZ / hitCeiling / hitFloor / stepDelta)
   * describe the outcome.
   *
   * With `allowStepUp`, a horizontal move that is blocked by something no
   * higher than `stepHeight` above the feet climbs onto it instead. On the
   * ground that is the stair step; with `airborne` it lets a jump that arrives
   * a hand's width too low still land on the ledge (it then sets `hitFloor`),
   * unless that ledge is flagged noClimb.
   */
  move(dx: number, dy: number, dz: number, allowStepUp: boolean, airborne: boolean): void {
    this.blockedX = 0;
    this.blockedZ = 0;
    this.hitCeiling = false;
    this.hitFloor = false;
    this.stepDelta = 0;

    const length = Math.hypot(dx, dy, dz);
    if (length === 0) return;
    const maxSubMove = this.radius * SUB_MOVE_RADIUS_FRACTION;
    const subMoves = Math.max(1, Math.ceil(length / maxSubMove));
    const stepX = dx / subMoves;
    const stepZ = dz / subMoves;
    let stepY = dy / subMoves;

    for (let i = 0; i < subMoves; i++) {
      const landedOnStep = this.moveHorizontal(stepX, stepZ, allowStepUp, airborne);
      if (landedOnStep) {
        // An airborne step-up put the feet on a surface: the fall is over.
        this.hitFloor = true;
        this.floorContactX = this.position.x;
        this.floorContactZ = this.position.z;
        stepY = 0;
      }
      if (stepY !== 0) {
        const beforeY = this.position.y;
        this.sweepY(stepY);
        if (this.sweepHit) {
          if (stepY < 0) {
            this.hitFloor = true;
            // The floor was reached part-way through this sub-move: back out the
            // horizontal travel that happened "after" the touch-down.
            const travelled = (this.position.y - beforeY) / stepY;
            const overshoot = 1 - Math.min(1, Math.max(0, travelled));
            this.floorContactX = this.position.x - (this.blockedX === 0 ? stepX * overshoot : 0);
            this.floorContactZ = this.position.z - (this.blockedZ === 0 ? stepZ * overshoot : 0);
          } else {
            this.hitCeiling = true;
          }
          // The rest of this move continues horizontally only.
          stepY = 0;
        }
      }
    }
  }

  /**
   * One horizontal sub-move (X then Z) with optional step-up.
   * Returns true when an airborne step-up landed the box on a surface.
   */
  private moveHorizontal(stepX: number, stepZ: number, allowStepUp: boolean, airborne: boolean): boolean {
    if (stepX === 0 && stepZ === 0) return false;
    const p = this.position;
    const startX = p.x;
    const startY = p.y;
    const startZ = p.z;

    // Attempt A: plain slide move.
    this.sweepX(stepX);
    const hitX = this.sweepHit;
    const afterSweepX = p.x;
    this.sweepZ(stepZ);
    const hitZ = this.sweepHit;
    const afterSweepZ = p.z;
    let blockedXA = hitX !== null;
    let blockedZA = hitZ !== null;

    if ((blockedXA || blockedZA) && allowStepUp) {
      // Attempt B: lift the box by up to stepHeight, repeat the move, put it
      // back down. It wins only if it got further AND ended on a surface.
      const slideX = p.x;
      const slideZ = p.z;
      const slideProgress = (slideX - startX) ** 2 + (slideZ - startZ) ** 2;
      p.x = startX;
      p.z = startZ;
      this.sweepY(this.tuning.stepHeight);
      const lift = p.y - startY;
      if (lift > SKIN) {
        this.sweepX(stepX);
        const blockedXB = this.sweepHit !== null;
        this.sweepZ(stepZ);
        const blockedZB = this.sweepHit !== null;
        this.sweepY(-lift);
        // In the air this step is the forgiveness for a jump that arrives a hand's width
        // too low. It never puts the body ON something that must not be climbed.
        const landed = this.sweepHit !== null && !(airborne && this.sweepHit.noClimb);
        const stepProgress = (p.x - startX) ** 2 + (p.z - startZ) ** 2;
        if (landed && stepProgress > slideProgress + 1e-10) {
          this.blockedX = blockedXB ? (stepX > 0 ? 1 : -1) : 0;
          this.blockedZ = blockedZB ? (stepZ > 0 ? 1 : -1) : 0;
          this.stepDelta += p.y - startY;
          return airborne;
        }
      }
      p.x = slideX;
      p.y = startY;
      p.z = slideZ;
    }

    // Corner assist: clipped an obstacle's corner by a hair? Slip around it
    // (sideways, by no more than the forward motion that was blocked).
    if (hitX && !hitZ) {
      const lost = Math.abs(stepX) - Math.abs(afterSweepX - startX);
      if (this.slipAroundCorner(true, hitX, stepX > 0 ? 1 : -1, lost)) blockedXA = false;
    } else if (hitZ && !hitX) {
      const lost = Math.abs(stepZ) - Math.abs(afterSweepZ - startZ);
      if (this.slipAroundCorner(false, hitZ, stepZ > 0 ? 1 : -1, lost)) blockedZA = false;
    }

    // Flags describe the latest sub-move that tried to move on that axis.
    if (stepX !== 0) this.blockedX = blockedXA ? (stepX > 0 ? 1 : -1) : 0;
    if (stepZ !== 0) this.blockedZ = blockedZA ? (stepZ > 0 ? 1 : -1) : 0;
    return false;
  }

  /**
   * The body moving along X (`alongX`) or Z in `direction` was stopped by
   * `hit`. If it only overlaps that obstacle by a little on one side, and the
   * way is free once it has moved over, slide it sideways by up to
   * `maxSlip`. Returns true when the body slipped (the move then counts as
   * not blocked, so no speed is taken away).
   */
  private slipAroundCorner(alongX: boolean, hit: Collider, direction: number, maxSlip: number): boolean {
    const p = this.position;
    const r = this.radius;
    if (maxSlip <= 1e-6 || hit.maxY - p.y <= this.cornerAssistMinHeight) return false;

    // How far the body would have to move sideways to clear the obstacle, each way.
    const center = alongX ? p.z : p.x;
    const obstacleLow = alongX ? hit.minZ : hit.minX;
    const obstacleHigh = alongX ? hit.maxZ : hit.maxX;
    const toLowSide = center + r - obstacleLow; // slip towards negative
    const toHighSide = obstacleHigh - (center - r); // slip towards positive
    const slipSign = toLowSide <= toHighSide ? -1 : 1;
    const needed = Math.min(toLowSide, toHighSide);
    if (needed > CORNER_ASSIST_OVERLAP || needed <= 0) return false;

    // Rehearsal: the whole slip must be possible and must really free the way ahead.
    const startX = p.x;
    const startZ = p.z;
    if (alongX) this.sweepZ(slipSign * needed);
    else this.sweepX(slipSign * needed);
    let free = this.sweepHit === null;
    if (free) {
      if (alongX) this.sweepX(direction * CORNER_ASSIST_PROBE);
      else this.sweepZ(direction * CORNER_ASSIST_PROBE);
      free = this.sweepHit === null;
    }
    p.x = startX;
    p.z = startZ;
    if (!free) return false;

    const slip = slipSign * Math.min(needed, maxSlip);
    if (alongX) this.sweepZ(slip);
    else this.sweepX(slip);
    return true;
  }

  /**
   * Keeps a grounded player glued to the floor: if there is a surface within
   * `maxDrop` below the feet the box is put on it (walking down a small step)
   * and true is returned. Otherwise nothing moves and the player is airborne.
   */
  snapToGround(maxDrop: number): boolean {
    const startY = this.position.y;
    this.sweepY(-maxDrop);
    if (this.sweepHit) {
      this.stepDelta += this.position.y - startY;
      return true;
    }
    this.position.y = startY;
    return false;
  }

  /** Distance from the feet down to the nearest surface, or Infinity if none within `maxDistance`. */
  distanceToGround(maxDistance: number): number {
    const startY = this.position.y;
    this.sweepY(-maxDistance);
    const distance = this.sweepHit ? startY - this.position.y : Infinity;
    this.position.y = startY;
    return distance;
  }

  /**
   * True when a wall is right against the box on the given side (`dirX` /
   * `dirZ`: exactly one of them is +-1). Anything low enough to be stepped
   * onto does not count as a wall, and neither does a corner that only
   * overlaps the edge of the body (the corner assist slips around those).
   */
  touchesWall(dirX: number, dirZ: number): boolean {
    const p = this.position;
    const r = this.radius;
    const side = r - CORNER_ASSIST_OVERLAP;
    const reach = WALL_TOUCH_DISTANCE;
    const minY = p.y + this.tuning.stepHeight + SKIN;
    const maxY = p.y + this.height - SKIN;
    if (minY >= maxY) return false;
    if (dirX !== 0) {
      const face = p.x + dirX * r;
      const minX = dirX > 0 ? face - SKIN : face - reach;
      const maxX = dirX > 0 ? face + reach : face + SKIN;
      return this.world.overlapsBox(minX, minY, p.z - side, maxX, maxY, p.z + side);
    }
    const face = p.z + dirZ * r;
    const minZ = dirZ > 0 ? face - SKIN : face - reach;
    const maxZ = dirZ > 0 ? face + reach : face + SKIN;
    return this.world.overlapsBox(p.x - side, minY, minZ, p.x + side, maxY, maxZ);
  }

  /** True when a box of the given height fits at the current feet position. */
  canFit(height: number): boolean {
    const p = this.position;
    const r = this.radius - SKIN;
    return !this.world.overlapsBox(p.x - r, p.y + SKIN, p.z - r, p.x + r, p.y + height - SKIN, p.z + r);
  }

  /**
   * Height above the feet of the lowest ceiling over the player's footprint,
   * looking up to `maxHeight`. Infinity when the space is open.
   */
  ceilingHeight(maxHeight: number): number {
    const p = this.position;
    const r = this.radius - SKIN;
    const list = this.world.queryBox(p.x - r, p.y + SKIN, p.z - r, p.x + r, p.y + maxHeight, p.z + r, this.scratch);
    let lowest = Infinity;
    for (let i = 0; i < list.length; i++) {
      const bottom = list[i]!.minY - p.y;
      if (bottom > SKIN && bottom < lowest) lowest = bottom;
    }
    return lowest;
  }

  /**
   * Integrates vertical velocity under gravity for `dt` and returns the
   * vertical displacement. Uses the exact parabola (not Euler) and switches
   * from `riseGravity` to `fallGravity` exactly at the apex, so jump arcs are
   * the same at any step rate.
   */
  integrateGravity(dt: number, riseGravity: number, fallGravity: number): number {
    const terminal = this.tuning.terminalSpeed;
    let vy = this.velocity.y;
    let dy = 0;
    let remaining = dt;

    if (vy > 0 && riseGravity > 0) {
      const timeToApex = vy / riseGravity;
      const t = Math.min(timeToApex, remaining);
      dy += vy * t - 0.5 * riseGravity * t * t;
      vy = timeToApex <= remaining ? 0 : vy - riseGravity * t;
      remaining -= t;
    }
    if (remaining > 0) {
      if (vy <= -terminal) {
        vy = -terminal;
        dy += vy * remaining;
      } else {
        const timeToTerminal = fallGravity > 0 ? (vy + terminal) / fallGravity : Infinity;
        const t = Math.min(timeToTerminal, remaining);
        dy += vy * t - 0.5 * fallGravity * t * t;
        vy -= fallGravity * t;
        if (timeToTerminal < remaining) {
          vy = -terminal;
          dy += vy * (remaining - t);
        }
      }
    }
    this.velocity.y = vy;
    return dy;
  }

  /**
   * Safety net: if the box somehow ended up inside a collider (more than the
   * contact tolerance on every axis), push it out along the shallowest axis.
   * Normal movement never needs this; `depenetrationCount` counts how often
   * it acted so the tests can prove that.
   */
  resolvePenetration(): boolean {
    const p = this.position;
    const margin = SKIN * 3;
    let acted = false;
    for (let iteration = 0; iteration < 4; iteration++) {
      const r = this.radius;
      const list = this.world.queryBox(
        p.x - r + margin,
        p.y + margin,
        p.z - r + margin,
        p.x + r - margin,
        p.y + this.height - margin,
        p.z + r - margin,
        this.scratch,
      );
      if (list.length === 0) break;
      const c = list[0]!;
      const pushLeft = p.x + r - c.minX; // move -X by this much
      const pushRight = c.maxX - (p.x - r);
      const pushDown = p.y + this.height - c.minY;
      const pushUp = c.maxY - p.y;
      const pushBack = p.z + r - c.minZ;
      const pushFront = c.maxZ - (p.z - r);
      const smallest = Math.min(pushLeft, pushRight, pushDown, pushUp, pushBack, pushFront);
      if (smallest === pushUp) p.y = c.maxY;
      else if (smallest === pushLeft) p.x = c.minX - r;
      else if (smallest === pushRight) p.x = c.maxX + r;
      else if (smallest === pushBack) p.z = c.minZ - r;
      else if (smallest === pushFront) p.z = c.maxZ + r;
      else p.y = c.minY - this.height;
      this.depenetrationCount++;
      acted = true;
    }
    return acted;
  }

  // ---------------------------------------------------------------------------
  // Single-axis sweeps
  // ---------------------------------------------------------------------------
  //
  // Each sweep moves the box along one axis by `delta` and stops it exactly at
  // the first face in the way. `sweepHit` tells whether (and by what) it was
  // stopped. A collider is only considered when its near face is in front of
  // (or within SKIN of) the box's leading face, so a box that is somehow
  // already inside something can always move back out.

  private sweepX(delta: number): void {
    this.sweepHit = null;
    if (delta === 0) return;
    const p = this.position;
    const r = this.radius;
    const minY = p.y + SKIN;
    const maxY = p.y + this.height - SKIN;
    const minZ = p.z - r + SKIN;
    const maxZ = p.z + r - SKIN;
    let allowed = Math.abs(delta);
    let hit: Collider | null = null;
    if (delta > 0) {
      const face = p.x + r;
      const list = this.world.queryBox(face - INSIDE_TOLERANCE, minY, minZ, face + delta, maxY, maxZ, this.scratch);
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!;
        const gap = c.minX - face;
        if (gap < -INSIDE_TOLERANCE) continue;
        const room = gap > 0 ? gap : 0;
        if (room < allowed) {
          allowed = room;
          hit = c;
        }
      }
      if (hit) p.x = hit.minX - r;
      else p.x += delta;
    } else {
      const face = p.x - r;
      const list = this.world.queryBox(face + delta, minY, minZ, face + INSIDE_TOLERANCE, maxY, maxZ, this.scratch);
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!;
        const gap = face - c.maxX;
        if (gap < -INSIDE_TOLERANCE) continue;
        const room = gap > 0 ? gap : 0;
        if (room < allowed) {
          allowed = room;
          hit = c;
        }
      }
      if (hit) p.x = hit.maxX + r;
      else p.x += delta;
    }
    this.sweepHit = hit;
  }

  private sweepZ(delta: number): void {
    this.sweepHit = null;
    if (delta === 0) return;
    const p = this.position;
    const r = this.radius;
    const minY = p.y + SKIN;
    const maxY = p.y + this.height - SKIN;
    const minX = p.x - r + SKIN;
    const maxX = p.x + r - SKIN;
    let allowed = Math.abs(delta);
    let hit: Collider | null = null;
    if (delta > 0) {
      const face = p.z + r;
      const list = this.world.queryBox(minX, minY, face - INSIDE_TOLERANCE, maxX, maxY, face + delta, this.scratch);
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!;
        const gap = c.minZ - face;
        if (gap < -INSIDE_TOLERANCE) continue;
        const room = gap > 0 ? gap : 0;
        if (room < allowed) {
          allowed = room;
          hit = c;
        }
      }
      if (hit) p.z = hit.minZ - r;
      else p.z += delta;
    } else {
      const face = p.z - r;
      const list = this.world.queryBox(minX, minY, face + delta, maxX, maxY, face + INSIDE_TOLERANCE, this.scratch);
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!;
        const gap = face - c.maxZ;
        if (gap < -INSIDE_TOLERANCE) continue;
        const room = gap > 0 ? gap : 0;
        if (room < allowed) {
          allowed = room;
          hit = c;
        }
      }
      if (hit) p.z = hit.maxZ + r;
      else p.z += delta;
    }
    this.sweepHit = hit;
  }

  private sweepY(delta: number): void {
    this.sweepHit = null;
    if (delta === 0) return;
    const p = this.position;
    const r = this.radius - SKIN;
    const minX = p.x - r;
    const maxX = p.x + r;
    const minZ = p.z - r;
    const maxZ = p.z + r;
    let allowed = Math.abs(delta);
    let hit: Collider | null = null;
    if (delta > 0) {
      const face = p.y + this.height;
      const list = this.world.queryBox(minX, face - INSIDE_TOLERANCE, minZ, maxX, face + delta, maxZ, this.scratch);
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!;
        const gap = c.minY - face;
        if (gap < -INSIDE_TOLERANCE) continue;
        const room = gap > 0 ? gap : 0;
        if (room < allowed) {
          allowed = room;
          hit = c;
        }
      }
      if (hit) p.y = hit.minY - this.height;
      else p.y += delta;
    } else {
      const face = p.y;
      const list = this.world.queryBox(minX, face + delta, minZ, maxX, face + INSIDE_TOLERANCE, maxZ, this.scratch);
      for (let i = 0; i < list.length; i++) {
        const c = list[i]!;
        const gap = face - c.maxY;
        if (gap < -INSIDE_TOLERANCE) continue;
        const room = gap > 0 ? gap : 0;
        if (room < allowed) {
          allowed = room;
          hit = c;
        }
      }
      if (hit) p.y = hit.maxY;
      else p.y += delta;
    }
    this.sweepHit = hit;
  }
}

// ---------------------------------------------------------------------------
// Velocity helpers (horizontal plane only; they never touch velocity.y)
// ---------------------------------------------------------------------------

/**
 * Ground acceleration towards a wish direction (unit vector) and target speed.
 *
 *  - Sideways drift relative to the wish direction is removed quickly and, when
 *    the player is already moving forwards, converted into forward speed: the
 *    velocity ROTATES towards where the player steers and no speed is lost in
 *    a turn.
 *  - Below the target speed the player accelerates (`accel` up to `walkSpeed`,
 *    `sprintAccel` above it). Total speed is what is capped, so running
 *    diagonally into a wall cannot build extra speed along it.
 *  - Above the target speed nothing is clamped: the excess bleeds off at
 *    `overspeedDecay` (momentum conservation after slides, wall jumps, drops).
 *  - Moving against the wish direction brakes at full `accel`.
 */
export function accelerateGround(
  velocity: Vec3Like,
  wishX: number,
  wishZ: number,
  targetSpeed: number,
  dt: number,
  accel: number,
  sprintAccel: number,
  walkSpeed: number,
  overspeedDecay: number,
): void {
  const speed = Math.hypot(velocity.x, velocity.z);
  let along = velocity.x * wishX + velocity.z * wishZ;
  const lateralX = velocity.x - along * wishX;
  const lateralZ = velocity.z - along * wishZ;
  const lateral = Math.hypot(lateralX, lateralZ);
  const newLateral = Math.max(0, lateral - accel * dt);

  if (along >= 0) {
    // Steering: turn the velocity towards the wish direction, keeping its length.
    along = Math.sqrt(Math.max(0, speed * speed - newLateral * newLateral));
  }

  const alongAtTarget = Math.sqrt(Math.max(0, targetSpeed * targetSpeed - newLateral * newLateral));
  let lateralScale = lateral > 1e-9 ? newLateral / lateral : 0;
  if (along < alongAtTarget) {
    const rate = along < walkSpeed ? accel : sprintAccel;
    along = Math.min(alongAtTarget, along + rate * dt);
  } else {
    const total = Math.hypot(along, newLateral);
    if (total > targetSpeed && total > 1e-9) {
      const reduced = Math.max(targetSpeed, total - overspeedDecay * dt);
      const scale = reduced / total;
      along *= scale;
      lateralScale *= scale;
    }
  }
  velocity.x = wishX * along + lateralX * lateralScale;
  velocity.z = wishZ * along + lateralZ * lateralScale;
}

/** Slows the horizontal velocity towards zero by `deceleration` (m/s^2). */
export function applyFriction(velocity: Vec3Like, deceleration: number, dt: number): void {
  const speed = Math.hypot(velocity.x, velocity.z);
  if (speed <= 0) return;
  const newSpeed = Math.max(0, speed - deceleration * dt);
  const scale = newSpeed / speed;
  velocity.x *= scale;
  velocity.z *= scale;
}

/**
 * Air control: accelerates towards the wish direction but never lets the
 * horizontal speed grow beyond `speedCap` (or beyond what it already was, if
 * the player is already faster). It can redirect and brake, not build speed.
 * The part of the push that works against the current velocity is multiplied
 * by `brakeScale` (1 = brake as hard as it steers).
 */
export function accelerateAir(
  velocity: Vec3Like,
  wishX: number,
  wishZ: number,
  accel: number,
  speedCap: number,
  dt: number,
  brakeScale = 1,
): void {
  const before = Math.hypot(velocity.x, velocity.z);
  if (brakeScale !== 1 && before > 1e-6) {
    const dirX = velocity.x / before;
    const dirZ = velocity.z / before;
    const against = wishX * dirX + wishZ * dirZ;
    if (against < 0) {
      // Keep the sideways part, weaken the backwards part.
      const remove = against * (1 - brakeScale);
      wishX -= dirX * remove;
      wishZ -= dirZ * remove;
    }
  }
  velocity.x += wishX * accel * dt;
  velocity.z += wishZ * accel * dt;
  const limit = Math.max(speedCap, before);
  const after = Math.hypot(velocity.x, velocity.z);
  if (after > limit && after > 0) {
    const scale = limit / after;
    velocity.x *= scale;
    velocity.z *= scale;
  }
}
