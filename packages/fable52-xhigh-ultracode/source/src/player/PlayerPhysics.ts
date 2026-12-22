/**
 * Moves the player's axis-aligned box through the static collision world.
 *
 * A move is split into sub-steps no longer than `config.maxSubstepDistance`, and every
 * sub-step resolves one axis at a time with an exact sweep, so the box can neither tunnel
 * through thin geometry nor end up inside a collider, whatever the speed or tick rate.
 *
 * On top of the plain sweeps it handles the things that make walking feel right:
 * stepping up small ledges without losing speed, slipping past a corner that was only
 * clipped, staying glued to the ground when running down steps, clean edges and seams, and
 * a de-penetration safety net.
 *
 * No DOM / WebGL: runs unchanged in Node.
 */
import type { Vector3 } from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';
import type { PlayerConfig } from './PlayerConfig';

/**
 * The box is shrunk by this much on the axes it is NOT moving along before looking for
 * blockers. A face the box merely rests against (floor under the feet, wall it slides
 * along, the next box of a seamless wall) can then never be mistaken for an obstacle,
 * even when rounding leaves the box a few ulps inside it.
 */
export const SKIN = 1e-5;

/** A face this far behind the leading side of the box still counts as "in front of it". */
const CONTACT_TOLERANCE = 1e-4;
/** After stepping onto a ledge the box advances at least this far so it really stands on it. */
const MIN_STEP_ADVANCE = 0.01;
/** Overlaps shallower than this are left alone by the de-penetration pass. */
const PENETRATION_SLOP = 1e-3;
const MAX_STEP_UPS_PER_MOVE = 3;
/**
 * A corner that catches no more than this much of the body's width is slipped past instead
 * of stopping the player dead: the box behaves as if its vertical edges were chamfered.
 * Half the body, so anything that lies wholly to one side of the centre line deflects the
 * player the way a round body would, and anything met squarely still stops them.
 */
const CORNER_SLIP = 0.3;
/**
 * A ledge narrower than the body with a fall deeper than this behind it is a rim, not a step:
 * the parapet at the edge of a roof, met from the roof side. Deeper than the drop from one
 * roof of the course to the next, so only the way down to the street counts as a fall.
 */
export const RIM_DROP = 3;
const MAX_DEPENETRATION_PASSES = 6;

type Axis = 0 | 1 | 2;

/** What happened during one `PlayerPhysics.move`. */
export interface MoveResult {
  /** The move along X / Z was stopped by something that could not be stepped onto. */
  blockedX: boolean;
  blockedZ: boolean;
  /** Upward motion was stopped by a ceiling. */
  hitCeiling: boolean;
  /** Downward motion was stopped by a floor during this move. */
  landed: boolean;
  /** The box rests on a floor at the end of the move. */
  grounded: boolean;
  /** Net instant height change from stepping up (+) or being snapped down a step (-). */
  stepOffset: number;
  /** The box started inside geometry and was pushed out. */
  depenetrated: boolean;
}

export function createMoveResult(): MoveResult {
  return {
    blockedX: false,
    blockedZ: false,
    hitCeiling: false,
    landed: false,
    grounded: false,
    stepOffset: 0,
    depenetrated: false,
  };
}

function lowFace(collider: Collider, axis: Axis): number {
  return axis === 0 ? collider.minX : axis === 1 ? collider.minY : collider.minZ;
}

function highFace(collider: Collider, axis: Axis): number {
  return axis === 0 ? collider.maxX : axis === 1 ? collider.maxY : collider.maxZ;
}

export class PlayerPhysics {
  private readonly candidates: Collider[] = [];

  // The box being moved (feet centre + height), kept in fields so the hot path allocates nothing.
  private px = 0;
  private py = 0;
  private pz = 0;
  private height = 0;

  // Outputs of the latest `sweepAxis`.
  private sweepHit = false;
  private contactFace = 0;
  /** Highest top among the colliders that stopped a horizontal sweep. */
  private contactTop = 0;
  /** Extent of those colliders across the sweep (on the other horizontal axis). */
  private contactSideMin = 0;
  private contactSideMax = 0;

  private stepOffset = 0;
  /** A corner slip took the place of the box's own move along the other axis in this sub-step. */
  private sideSpent = false;
  /** A rim stops the move being made like a wall (see `isRim`). */
  private rimsHold = false;

  constructor(
    private readonly world: CollisionWorld,
    private readonly config: PlayerConfig,
  ) {}

  /**
   * Moves the box by a displacement and resolves every collision on the way.
   *
   * @param position feet position, updated in place
   * @param height   current height of the box
   * @param walking  true when the tick starts on the ground and is not a jump: vertical
   *                 displacement is ignored and the box follows the ground instead
   *                 (down steps up to `stepHeight`), until it walks off an edge.
   * @param rimsHold true when a rim (see `isRim`) stops the box like a wall instead of being
   *                 stepped onto like any other low ledge: for a body that walks, and for one
   *                 that has merely run off something. False for a jump, which is lifted over
   *                 a rim it clips as over any ledge, on the way up and on the way down.
   */
  move(
    position: Vector3,
    dx: number,
    dy: number,
    dz: number,
    height: number,
    walking: boolean,
    out: MoveResult,
    rimsHold: boolean,
  ): void {
    this.px = position.x;
    this.py = position.y;
    this.pz = position.z;
    this.height = height;
    this.stepOffset = 0;
    this.rimsHold = rimsHold;

    out.blockedX = false;
    out.blockedZ = false;
    out.hitCeiling = false;
    out.landed = false;
    out.depenetrated = this.resolvePenetration();

    if (walking) dy = 0;
    let grounded = walking;
    let verticalStopped = false;

    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const steps = Math.max(1, Math.ceil(distance / this.config.maxSubstepDistance));
    const stepX = dx / steps;
    const stepY = dy / steps;
    const stepZ = dz / steps;
    // Resolving the dominant axis first keeps the box sliding along a wall it meets at a shallow angle.
    const xFirst = Math.abs(dx) >= Math.abs(dz);

    // On the ground a clipped corner the box is itself walking into is settled one way or the
    // other (see `moveHorizontal`); in the air a corner deflects it as it always did.
    const sideX = walking ? stepX : 0;
    const sideZ = walking ? stepZ : 0;

    for (let i = 0; i < steps; i++) {
      this.sideSpent = false;
      if (xFirst) {
        if (stepX !== 0 && !out.blockedX) out.blockedX = this.moveHorizontal(0, stepX, sideZ, false);
        if (stepZ !== 0 && !out.blockedZ && !this.sideSpent) out.blockedZ = this.moveHorizontal(2, stepZ, sideX, true);
      } else {
        if (stepZ !== 0 && !out.blockedZ) out.blockedZ = this.moveHorizontal(2, stepZ, sideX, false);
        if (stepX !== 0 && !out.blockedX && !this.sideSpent) out.blockedX = this.moveHorizontal(0, stepX, sideZ, true);
      }

      if (grounded) {
        // Follow the ground down small steps; anything deeper is an edge the box walks off.
        const ground = this.findGround(this.config.stepHeight + CONTACT_TOLERANCE);
        if (ground === -Infinity) {
          grounded = false;
        } else {
          this.stepOffset += ground - this.py;
          this.py = ground;
        }
      } else if (stepY !== 0 && !verticalStopped) {
        if (this.moveVertical(stepY)) {
          verticalStopped = true;
          if (stepY < 0) {
            out.landed = true;
            grounded = true;
          } else {
            out.hitCeiling = true;
          }
        }
      }
    }

    position.x = this.px;
    position.y = this.py;
    position.z = this.pz;
    out.grounded = grounded;
    out.stepOffset = this.stepOffset;
  }

  /**
   * Height of the highest floor under the box within `maxDrop` below the feet,
   * or -Infinity when there is none.
   */
  groundBelow(position: Vector3, maxDrop: number): number {
    this.px = position.x;
    this.py = position.y;
    this.pz = position.z;
    return this.findGround(maxDrop);
  }

  /** True when a box of the given height with its feet at (x, y, z) touches no collider. */
  isBoxFree(x: number, y: number, z: number, height: number): boolean {
    const r = this.config.radius;
    return !this.world.overlapsBounds(
      x - r + SKIN,
      y + SKIN,
      z - r + SKIN,
      x + r - SKIN,
      y + height - SKIN,
      z + r - SKIN,
    );
  }

  /** True when the box can grow from `fromHeight` to `toHeight` without hitting a ceiling. */
  canGrow(position: Vector3, fromHeight: number, toHeight: number): boolean {
    if (toHeight <= fromHeight) return true;
    const r = this.config.radius;
    return !this.world.overlapsBounds(
      position.x - r + SKIN,
      position.y + fromHeight - SKIN,
      position.z - r + SKIN,
      position.x + r - SKIN,
      position.y + toHeight - SKIN,
      position.z + r - SKIN,
    );
  }

  /**
   * Moves along X (axis 0) or Z (axis 2). Low ledges in the way are stepped onto and clipped
   * corners are slipped past without stopping; returns true when the move ended against
   * something that allowed neither.
   *
   * `sideMotion` is the box's own move along the other axis in this sub-step and `sideMoved`
   * says whether it has been made already. It matters when the box moves across a clipped
   * corner INTO what it clipped: the slip and the box's own motion then pull opposite ways, and
   * at 45 degrees they used to cancel to the millimetre, so a slide that crossed the jamb of an
   * opening on the diagonal hung there with its speed intact and its position frozen. Now the
   * larger of the two wins outright: moving mostly at the face, the box is carried round the
   * corner and its own sideways move is left out; moving mostly along it, the face is a wall.
   */
  private moveHorizontal(axis: 0 | 2, distance: number, sideMotion: number, sideMoved: boolean): boolean {
    const forward = distance > 0;
    let remaining = distance;
    for (let detours = 0; ; detours++) {
      const travel = this.sweepAxis(axis, remaining);
      if (!this.sweepHit) {
        if (axis === 0) this.px += remaining;
        else this.pz += remaining;
        return false;
      }
      // Snap exactly onto the face so no rounding error is carried along.
      const centre = forward ? this.contactFace - this.config.radius : this.contactFace + this.config.radius;
      if (axis === 0) this.px = centre;
      else this.pz = centre;
      remaining -= travel;

      if (detours === MAX_STEP_UPS_PER_MOVE) return true;
      // The sweeps below overwrite the contact, so the corner test reads it first.
      const sideStep = this.cornerSideStep(axis);
      if (this.tryStepUp(axis, forward)) {
        // Now level with the ledge: make sure the feet actually get onto it this move.
        if (Math.abs(remaining) < MIN_STEP_ADVANCE) remaining = forward ? MIN_STEP_ADVANCE : -MIN_STEP_ADVANCE;
        continue;
      }
      if (sideStep === 0) return true;
      const opposed = sideStep * sideMotion < 0;
      if (opposed && Math.abs(sideMotion) >= Math.abs(distance)) return true;

      // Slide along the chamfer: as far sideways as the move still had to go forward, and
      // first back over the box's own move the other way where that has been made already.
      const reach = Math.abs(remaining);
      const undone = opposed && sideMoved ? Math.min(Math.abs(sideMotion), Math.abs(sideStep)) : 0;
      const along = Math.min(Math.abs(sideStep) - undone, reach);
      const slide = undone + along;
      const side: 0 | 2 = axis === 0 ? 2 : 0;
      const sideDistance = sideStep > 0 ? slide : -slide;
      this.sweepAxis(side, sideDistance);
      if (this.sweepHit) return true;
      if (side === 0) this.px += sideDistance;
      else this.pz += sideDistance;
      if (opposed && !sideMoved) this.sideSpent = true;
      // Still caught on the corner: no further this tick, but no speed is lost either.
      if (slide < Math.abs(sideStep)) return false;
      remaining = forward ? reach - along : along - reach;
      if (remaining === 0) return false;
    }
  }

  /**
   * Called when a horizontal sweep was stopped. When what stopped it only catches a sliver
   * of the box on one side (at most `CORNER_SLIP`), returns the signed sideways distance
   * that takes the box clear of it; otherwise 0.
   */
  private cornerSideStep(axis: 0 | 2): number {
    const r = this.config.radius;
    const centre = axis === 0 ? this.pz : this.px;
    const low = centre - r;
    const high = centre + r;
    if (this.contactSideMin >= high - CORNER_SLIP) return this.contactSideMin - high;
    if (this.contactSideMax <= low + CORNER_SLIP) return this.contactSideMax - low;
    return 0;
  }

  /**
   * Called when a horizontal sweep was stopped. If everything in the way is at most
   * `stepHeight` above the feet, there is headroom for the raised box and the space on
   * top is open, lifts the box onto the ledge. No speed is lost: the caller simply
   * continues the move from the new height.
   */
  private tryStepUp(axis: 0 | 2, forward: boolean): boolean {
    const rise = this.contactTop - this.py;
    if (rise <= 0 || rise > this.config.stepHeight + SKIN) return false;

    const r = this.config.radius;
    const top = this.py + this.height;
    const blockedAbove = this.world.overlapsBounds(
      this.px - r + SKIN,
      top - SKIN,
      this.pz - r + SKIN,
      this.px + r - SKIN,
      top + rise,
      this.pz + r - SKIN,
    );
    if (blockedAbove) return false;

    const previousY = this.py;
    this.py = this.contactTop;
    this.sweepAxis(axis, forward ? MIN_STEP_ADVANCE : -MIN_STEP_ADVANCE);
    if (this.sweepHit || (this.rimsHold && this.isRim(axis, forward))) {
      // Something taller stands right behind the edge, or nothing at all: a wall, not a step.
      this.py = previousY;
      return false;
    }
    this.stepOffset += rise;
    return true;
  }

  /**
   * True when the ledge the lifted box stands in front of is a rim: one body width past its
   * face there is nothing to stand on and nothing in the way for `RIM_DROP` below. Walking on
   * would carry the box over it and down, so it stops the box like the wall it is part of.
   * Roof furniture beside a parapet is therefore no ramp over it, at any speed and from any
   * side, while the same parapet met from the street has the roof behind it and is stepped
   * onto as ever.
   */
  private isRim(axis: 0 | 2, forward: boolean): boolean {
    const r = this.config.radius;
    const beyond = forward ? 4 * r : -4 * r;
    const x = axis === 0 ? this.px + beyond : this.px;
    const z = axis === 2 ? this.pz + beyond : this.pz;
    return !this.world.overlapsBounds(
      x - r + SKIN,
      this.py - RIM_DROP,
      z - r + SKIN,
      x + r - SKIN,
      this.py + this.height - SKIN,
      z + r - SKIN,
    );
  }

  /** Moves along Y. Returns true when a floor or a ceiling stopped the move. */
  private moveVertical(distance: number): boolean {
    this.sweepAxis(1, distance);
    if (!this.sweepHit) {
      this.py += distance;
      return false;
    }
    this.py = distance < 0 ? this.contactFace : this.contactFace - this.height;
    return true;
  }

  /**
   * Exact sweep of the box along one axis. Returns the signed distance it can travel and
   * sets `sweepHit`, `contactFace` and (for horizontal sweeps) `contactTop`.
   */
  private sweepAxis(axis: Axis, distance: number): number {
    const r = this.config.radius;
    const forward = distance > 0;
    let minX = this.px - r + SKIN;
    let maxX = this.px + r - SKIN;
    let minY = this.py + SKIN;
    let maxY = this.py + this.height - SKIN;
    let minZ = this.pz - r + SKIN;
    let maxZ = this.pz + r - SKIN;

    // Leading face of the box, and the range it sweeps (reaching slightly backwards so a
    // face the box already touches is found).
    let lead: number;
    if (axis === 0) {
      lead = forward ? this.px + r : this.px - r;
      minX = forward ? lead - CONTACT_TOLERANCE : lead + distance;
      maxX = forward ? lead + distance : lead + CONTACT_TOLERANCE;
    } else if (axis === 1) {
      lead = forward ? this.py + this.height : this.py;
      minY = forward ? lead - CONTACT_TOLERANCE : lead + distance;
      maxY = forward ? lead + distance : lead + CONTACT_TOLERANCE;
    } else {
      lead = forward ? this.pz + r : this.pz - r;
      minZ = forward ? lead - CONTACT_TOLERANCE : lead + distance;
      maxZ = forward ? lead + distance : lead + CONTACT_TOLERANCE;
    }

    const candidates = this.candidates;
    const count = this.world.collect(minX, minY, minZ, maxX, maxY, maxZ, candidates);

    let travel = Math.abs(distance);
    let hit = false;
    let face = 0;
    for (let i = 0; i < count; i++) {
      const collider = candidates[i];
      const colliderFace = forward ? lowFace(collider, axis) : highFace(collider, axis);
      const gap = forward ? colliderFace - lead : lead - colliderFace;
      // A clearly negative gap means the box is beside or inside the collider, not in front of it.
      if (gap < -CONTACT_TOLERANCE || gap >= travel) continue;
      travel = gap > 0 ? gap : 0;
      face = colliderFace;
      hit = true;
    }

    this.sweepHit = hit;
    if (hit) {
      this.contactFace = face;
      if (axis !== 1) {
        // Everything touched at the contact plane decides together whether this is a step
        // or a clipped corner.
        const side: Axis = axis === 0 ? 2 : 0;
        let top = -Infinity;
        let sideMin = Infinity;
        let sideMax = -Infinity;
        for (let i = 0; i < count; i++) {
          const collider = candidates[i];
          const colliderFace = forward ? lowFace(collider, axis) : highFace(collider, axis);
          const gap = forward ? colliderFace - lead : lead - colliderFace;
          if (gap < -CONTACT_TOLERANCE || gap > travel + CONTACT_TOLERANCE) continue;
          if (collider.maxY > top) top = collider.maxY;
          sideMin = Math.min(sideMin, lowFace(collider, side));
          sideMax = Math.max(sideMax, highFace(collider, side));
        }
        this.contactTop = top;
        this.contactSideMin = sideMin;
        this.contactSideMax = sideMax;
      }
    }
    return forward ? travel : -travel;
  }

  private findGround(maxDrop: number): number {
    const r = this.config.radius;
    const candidates = this.candidates;
    const feet = this.py + CONTACT_TOLERANCE;
    const count = this.world.collect(
      this.px - r + SKIN,
      this.py - maxDrop,
      this.pz - r + SKIN,
      this.px + r - SKIN,
      feet,
      this.pz + r - SKIN,
      candidates,
    );
    let top = -Infinity;
    for (let i = 0; i < count; i++) {
      const colliderTop = candidates[i].maxY;
      if (colliderTop <= feet && colliderTop > top) top = colliderTop;
    }
    return top;
  }

  /**
   * Safety net: if the box starts inside a collider (bad spawn point, geometry edited under
   * the player), push it out along the shallowest overlap. Never triggers in normal play.
   */
  private resolvePenetration(): boolean {
    const r = this.config.radius;
    const candidates = this.candidates;
    let moved = false;
    for (let pass = 0; pass < MAX_DEPENETRATION_PASSES; pass++) {
      const count = this.world.collect(
        this.px - r + PENETRATION_SLOP,
        this.py + PENETRATION_SLOP,
        this.pz - r + PENETRATION_SLOP,
        this.px + r - PENETRATION_SLOP,
        this.py + this.height - PENETRATION_SLOP,
        this.pz + r - PENETRATION_SLOP,
        candidates,
      );
      if (count === 0) break;

      const collider = candidates[0];
      const up = collider.maxY - this.py;
      const down = this.py + this.height - collider.minY;
      const plusX = collider.maxX - (this.px - r);
      const minusX = this.px + r - collider.minX;
      const plusZ = collider.maxZ - (this.pz - r);
      const minusZ = this.pz + r - collider.minZ;
      const smallest = Math.min(up, down, plusX, minusX, plusZ, minusZ);

      // Ties prefer "up": standing on top of something is the safest place to end.
      if (smallest === up) this.py = collider.maxY;
      else if (smallest === plusX) this.px = collider.maxX + r;
      else if (smallest === minusX) this.px = collider.minX - r;
      else if (smallest === plusZ) this.pz = collider.maxZ + r;
      else if (smallest === minusZ) this.pz = collider.minZ - r;
      else this.py = collider.minY - this.height;
      moved = true;
    }
    return moved;
  }
}
