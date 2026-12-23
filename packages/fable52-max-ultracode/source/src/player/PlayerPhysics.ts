/**
 * Hull movement against the collision world, plus the basic ground / air velocity model.
 *
 * The hull is an axis-aligned box standing on `pos` (the feet centre). It never moves by
 * "teleport, then push out of whatever it overlaps": every displacement is a sweep along one axis
 * that stops at the first solid in the way. That makes tunnelling impossible at any speed and
 * makes seams between flush boxes invisible, because a sweep parallel to a surface only sees
 * solids that strictly overlap the hull's cross-section.
 *
 * Conventions that keep the sweeps exact:
 *  - feet rest exactly on a floor top (pos.y === solid.maxY), so floors never block sideways moves;
 *  - walls and ceilings are approached to within WALL_SKIN, so later sweeps along them never see a
 *    false overlap caused by rounding.
 */
import type { Vec3 } from '../core/math';
import { vec3 } from '../core/math';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { Solid } from '../world/LevelTypes';
import type { PlayerState } from './PlayerTypes';
import type { Tuning } from './Tuning';

export type Axis = 0 | 1 | 2;
export const AXIS_X: Axis = 0;
export const AXIS_Y: Axis = 1;
export const AXIS_Z: Axis = 2;

/** Gap kept between the hull and walls / ceilings. */
export const WALL_SKIN = 5e-4;
/** A hull this close to a wall counts as touching it. */
const WALL_CONTACT_DISTANCE = 4 * WALL_SKIN;
/**
 * A solid whose near face is at most this far behind the hull's leading face still blocks. In a
 * consistent state the value is irrelevant (solids are either in front or fully behind); it only
 * decides that a hull which somehow starts slightly inside a solid cannot sink in any deeper.
 */
const PENETRATION_TOLERANCE = 0.02;
/** Extra lift on top of the step heights so a step of exactly the nominal height is cleared. */
export const STEP_MARGIN = 1e-3;
/** A stepped move must get at least this much further than the plain move to be preferred. */
const STEP_MIN_GAIN = 1e-5;
/**
 * A clipped corner is slipped around only if at least this much open way lies behind it. The end
 * of one box in a flat face built from several is no corner: its flush neighbour is right there.
 */
const SLIP_MIN_WAY = 0.01;
/**
 * A corner is slipped around only if the blocked axis carries at least this share of the motion.
 * A hull that barely moves toward the corner loses next to nothing by being stopped there, while
 * the slip would throw it forward along its real direction of travel.
 */
const SLIP_MIN_SHARE = 0.1;
/**
 * Rounding slack when a sweep is compared with the skin: one that would end on the face itself,
 * give or take the last bits, has not gone past it.
 */
const SKIN_SLACK = 1e-9;

/** What happened to the hull during one `move`. Reused between calls: read it, do not keep it. */
export interface MoveReport {
  /** Solid the feet rest on after the move, or null when airborne. */
  ground: Solid | null;
  /** Downward speed at the moment the feet touched `ground` (m/s, positive). */
  landingSpeed: number;
  hitCeiling: boolean;
  /** Direction (-1 / +1) in which a wall stopped the hull on each horizontal axis, 0 if none. */
  wallX: number;
  wallZ: number;
  /** Horizontal speed taken away by walls during this move (m/s). */
  removedSpeed: number;
  /** The hull was popped onto an edge it would otherwise have bumped into while airborne. */
  airStepped: boolean;
}

export class PlayerPhysics {
  readonly world: CollisionWorld;
  /** Solid that stopped the most recent sweep or probe, or null if it ran its full distance. */
  blocker: Solid | null = null;
  /** Result of the most recent `clipWishToWalls`. */
  clippedWishX = 0;
  clippedWishZ = 0;

  /** Contacts of the most recent move. Reused: valid until the next move starts. */
  readonly report: MoveReport = {
    ground: null,
    landingSpeed: 0,
    hitCeiling: false,
    wallX: 0,
    wallZ: 0,
    removedSpeed: 0,
    airStepped: false,
  };

  private readonly tuning: Tuning;
  private readonly halfWidth: number;
  private readonly candidates: Solid[] = [];
  private readonly moveStart: Vec3 = vec3();
  private readonly trial: Vec3 = vec3();
  private readonly probePos: Vec3 = vec3();
  private readonly stepProbe: Vec3 = vec3();
  /** Which horizontal axes were blocked by the most recent slide move. */
  private blockedX = false;
  private blockedZ = false;
  /** How far the most recent failed `isOpenAhead` got before it was blocked. */
  private headway = 0;
  /**
   * While a walking slide move is tried: the height up to which the feet can step. A corner whose
   * top is no higher is left to the step up instead of being slipped around. -Infinity otherwise.
   */
  private stepTop = -Infinity;
  /** The slide move in progress has left a corner alone for that reason. */
  private slipDeclined = false;
  /**
   * Horizontal velocity withheld from a rising hull by a face its jump is about to clear. It is
   * not lost: `restoreCarried` gives it back at the start of the next tick, so the jump carries on
   * at full speed once the feet are over the edge.
   */
  private carriedX = 0;
  private carriedZ = 0;

  constructor(world: CollisionWorld, tuning: Tuning) {
    this.world = world;
    this.tuning = tuning;
    this.halfWidth = tuning.HULL_HALF_WIDTH;
  }

  // ------------------------------------------------------------------ sweeps and overlap tests

  /** True if a hull of the given height standing on (x, y, z) overlaps no solid. */
  isHullFree(x: number, y: number, z: number, hullHeight: number): boolean {
    const hw = this.halfWidth;
    return this.world.isBoundsFree(x - hw, y, z - hw, x + hw, y + hullHeight, z + hw);
  }

  /**
   * Puts back the velocity a face withheld from a rising hull on the previous tick (see
   * `carriedX`). To be called at the start of a tick, before anything reads or steers the velocity.
   */
  restoreCarried(vel: Vec3): void {
    vel.x += this.carriedX;
    vel.z += this.carriedZ;
    this.carriedX = 0;
    this.carriedZ = 0;
  }

  /** Forgets any withheld velocity (respawn). */
  dropCarried(): void {
    this.carriedX = 0;
    this.carriedZ = 0;
  }

  /**
   * Makes room for the standing hull where a low hull is: true if it fits as it stands, or after
   * `pos` has been moved up to CORNER_SLIP to one side. A standing player is slipped around
   * cladding a few centimetres proud of a wall, but a low hull passes underneath it untouched and
   * would then be refused when it wants to stand up or jump, for the sake of those centimetres.
   */
  makeStandingRoom(pos: Vec3, hullHeight: number): boolean {
    const t = this.tuning;
    const hw = this.halfWidth;
    const standing = t.HULL_HEIGHT;
    if (this.isHullFree(pos.x, pos.y, pos.z, standing)) return true;

    // How far the standing hull would have to move in each direction to be clear of what it hits.
    const found = this.candidates;
    const count = this.world.collectBounds(pos.x - hw, pos.y, pos.z - hw, pos.x + hw, pos.y + standing, pos.z + hw, found);
    let toLowX = 0;
    let toHighX = 0;
    let toLowZ = 0;
    let toHighZ = 0;
    for (let i = 0; i < count; i++) {
      const s = found[i];
      toLowX = Math.max(toLowX, pos.x + hw - s.minX);
      toHighX = Math.max(toHighX, s.maxX - (pos.x - hw));
      toLowZ = Math.max(toLowZ, pos.z + hw - s.minZ);
      toHighZ = Math.max(toHighZ, s.maxZ - (pos.z - hw));
    }

    // The shortest of the four that the low hull can make and that leaves the standing hull free.
    let bestAxis: Axis = AXIS_X;
    let bestShift = 0;
    let bestSize = t.CORNER_SLIP + WALL_SKIN;
    for (let i = 0; i < 4; i++) {
      const axis: Axis = i < 2 ? AXIS_X : AXIS_Z;
      const size = (i === 0 ? toLowX : i === 1 ? toHighX : i === 2 ? toLowZ : toHighZ) + WALL_SKIN;
      if (size > bestSize) continue;
      const shift = i % 2 === 0 ? -size : size;
      this.probe(pos, hullHeight, axis, shift);
      if (this.blocker) continue;
      const x = axis === AXIS_X ? pos.x + shift : pos.x;
      const z = axis === AXIS_Z ? pos.z + shift : pos.z;
      if (!this.isHullFree(x, pos.y, z, standing)) continue;
      bestAxis = axis;
      bestShift = shift;
      bestSize = size;
    }
    if (bestShift === 0) return false;
    if (bestAxis === AXIS_X) pos.x += bestShift;
    else pos.z += bestShift;
    return true;
  }

  /**
   * Moves `pos` along one axis by up to `distance` (signed), stopping at the first solid in the
   * way. Returns the distance actually travelled; `blocker` is the solid that cut it short.
   */
  sweep(pos: Vec3, hullHeight: number, axis: Axis, distance: number): number {
    const travel = this.probe(pos, hullHeight, axis, distance);
    if (axis === AXIS_X) pos.x += travel;
    else if (axis === AXIS_Z) pos.z += travel;
    else if (this.blocker && distance < 0) pos.y = this.blocker.maxY; // rest exactly on the floor top
    else pos.y += travel;
    return travel;
  }

  /** Like `sweep`, but only reports how far the hull could travel; `pos` is left untouched. */
  probe(pos: Vec3, hullHeight: number, axis: Axis, distance: number): number {
    return this.sweepSpan(pos, pos.y, pos.y + hullHeight, axis, distance);
  }

  /**
   * Largest travel along `axis` (same sign as `distance`, never beyond it) that keeps a box with
   * the hull's footprint around `pos`, spanning the heights minY .. maxY, clear of every solid.
   * All solids overlapping the swept volume are considered, so thin walls cannot be skipped
   * however long the sweep is.
   */
  private sweepSpan(pos: Vec3, minY: number, maxY: number, axis: Axis, distance: number): number {
    this.blocker = null;
    if (distance === 0) return 0;
    const hw = this.halfWidth;
    const minX = pos.x - hw;
    const minZ = pos.z - hw;
    const maxX = pos.x + hw;
    const maxZ = pos.z + hw;
    const forward = distance > 0;
    const length = forward ? distance : -distance;
    const reach = length + WALL_SKIN;

    let qMinX = minX;
    let qMinY = minY;
    let qMinZ = minZ;
    let qMaxX = maxX;
    let qMaxY = maxY;
    let qMaxZ = maxZ;
    if (axis === AXIS_X) {
      if (forward) qMaxX += reach;
      else qMinX -= reach;
    } else if (axis === AXIS_Y) {
      if (forward) qMaxY += reach;
      else qMinY -= reach;
    } else if (forward) qMaxZ += reach;
    else qMinZ -= reach;

    const candidates = this.candidates;
    const count = this.world.collectBounds(qMinX, qMinY, qMinZ, qMaxX, qMaxY, qMaxZ, candidates);
    // Floors are met exactly; walls and ceilings keep the skin.
    const skin = axis === AXIS_Y && !forward ? 0 : WALL_SKIN;
    const centreX = (minX + maxX) * 0.5;
    const centreZ = (minZ + maxZ) * 0.5;
    let allowed = length;
    let blocker: Solid | null = null;

    for (let i = 0; i < count; i++) {
      const s = candidates[i];
      let gap: number;
      if (axis === AXIS_X) gap = forward ? s.minX - maxX : minX - s.maxX;
      else if (axis === AXIS_Y) gap = forward ? s.minY - maxY : minY - s.maxY;
      else gap = forward ? s.minZ - maxZ : minZ - s.maxZ;
      if (gap < -PENETRATION_TOLERANCE) continue; // behind the leading face: not in the way
      const room = gap > skin ? gap - skin : 0;
      if (room < allowed) {
        allowed = room;
        blocker = s;
      } else if (room === allowed && blocker && axis === AXIS_Y) {
        // Standing on several flush solids: report the one under the hull centre (surface sounds).
        if (centreX >= s.minX && centreX <= s.maxX && centreZ >= s.minZ && centreZ <= s.maxZ) blocker = s;
      }
    }
    this.blocker = blocker;
    return forward ? allowed : -allowed;
  }

  /** Floor within `maxDrop` below the feet, or null. Does not move anything. */
  groundBelow(pos: Vec3, hullHeight: number, maxDrop: number): Solid | null {
    this.probe(pos, hullHeight, AXIS_Y, -maxDrop);
    return this.blocker;
  }

  /**
   * Height up to which an airborne hull still steps up as if it walked: the reach of a step from
   * the floor it is leaving or about to land on, for as long as that floor is no further below
   * the feet than a step. -Infinity when there is no such floor.
   */
  walkableTop(pos: Vec3, hullHeight: number): number {
    const reach = this.tuning.STEP_HEIGHT + STEP_MARGIN;
    const floor = this.groundBelow(pos, hullHeight, reach);
    return floor ? floor.maxY + reach : -Infinity;
  }

  // ------------------------------------------------------------------ the per-tick hull move

  /**
   * Moves the hull by its velocity for one tick: horizontally (see `moveHorizontal`), then
   * vertically under gravity, then the snap to lower ground. Updates `state.pos`, `state.vel` and
   * `state.stepOffset`; everything else is described by the returned report.
   *
   * @param wasGrounded   the feet were on a floor at the start of the tick
   * @param allowSnapDown false on the tick of a jump or launch, so the hull can leave the floor
   */
  move(state: PlayerState, dt: number, jumpHeld: boolean, wasGrounded: boolean, allowSnapDown: boolean): MoveReport {
    const t = this.tuning;
    const report = this.moveHorizontal(state, dt, wasGrounded, jumpHeld ? t.GRAVITY_RISE : t.GRAVITY_FALL);
    const pos = state.pos;
    const vel = state.vel;

    const vyBefore = vel.y;
    const dy = this.integrateGravity(vel, jumpHeld, dt);
    const travelled = this.moveVertical(state, dy);
    if (report.ground && vyBefore <= 0) {
      // Exact contact speed: the hull fell `travelled` under gravity before touching down.
      report.landingSpeed = Math.min(t.TERMINAL_SPEED, Math.sqrt(vyBefore * vyBefore - 2 * t.GRAVITY_FALL * travelled));
    }

    // Snap down: walking over a small drop keeps the feet on the lower floor.
    if (!report.ground && wasGrounded && allowSnapDown && vel.y <= 0) {
      const before = pos.y;
      const floor = this.groundBelow(pos, state.hullHeight, t.STEP_HEIGHT + STEP_MARGIN);
      if (floor) {
        pos.y = floor.maxY;
        state.stepOffset += before - pos.y;
        vel.y = 0;
        report.ground = floor;
      }
    }
    return report;
  }

  /**
   * Horizontal part of a tick: moves by the horizontal velocity with wall sliding, step up
   * (grounded) or air step (airborne). Starts a fresh report.
   *
   * @param riseGravity the gravity that slows the hull while it rises, when the vertical motion of
   *   this tick is free flight; 0 when it is not (a wall run). In free flight a rising hull that
   *   is blocked by something its jump is about to clear keeps its momentum (see `riseWillClear`),
   *   and a hull just above a floor still steps up from it (see `walkableTop`).
   */
  moveHorizontal(state: PlayerState, dt: number, wasGrounded: boolean, riseGravity = 0): MoveReport {
    const t = this.tuning;
    const report = this.report;
    report.ground = null;
    report.landingSpeed = 0;
    report.hitCeiling = false;
    report.wallX = 0;
    report.wallZ = 0;
    report.removedSpeed = 0;
    report.airStepped = false;

    const pos = state.pos;
    const vel = state.vel;
    const dx = vel.x * dt;
    const dz = vel.z * dt;
    if (dx === 0 && dz === 0) return report;

    const speedBefore = Math.hypot(vel.x, vel.z);
    const startY = pos.y;
    // On the ground a blocked move may step up, and so may a body in free flight for as long as a
    // floor is within a step below the feet: just off the floor in a jump, or just short of it in
    // a landing, a kerb or a stair costs no more than it costs a stride. Otherwise the hull may
    // pop onto an edge it just missed (the air step), but not while still rising fast: that jump
    // is about to clear the edge by itself.
    const airLift = vel.y <= t.AIR_STEP_MAX_RISE_SPEED ? t.AIR_STEP_HEIGHT + STEP_MARGIN : 0;
    let walkLift = 0;
    if (wasGrounded) walkLift = t.STEP_HEIGHT + STEP_MARGIN;
    else if (riseGravity > 0) walkLift = this.walkableTop(pos, state.hullHeight) - pos.y;
    const walking = wasGrounded || walkLift > airLift;
    this.steppedSlideMove(pos, state.hullHeight, dx, dz, walking ? walkLift : airLift, !walking);
    if (this.blockedX || this.blockedZ) {
      const towardX = this.blockedX ? (dx > 0 ? 1 : -1) : 0;
      const towardZ = this.blockedZ ? (dz > 0 ? 1 : -1) : 0;
      // A hull whose jump is about to clear what stopped it waits at the face, and what the face
      // withholds is carried over to the next tick instead of being lost: no dead stop in front
      // of a kerb, a stair, a rail or a ledge for jumping a moment late.
      const carried =
        riseGravity > 0 && vel.y > 0 && this.riseWillClear(pos, state.hullHeight, vel.y, riseGravity, towardX, towardZ);
      if (towardX !== 0) {
        report.wallX = towardX;
        if (carried) this.carriedX = vel.x;
        vel.x = 0;
      }
      if (towardZ !== 0) {
        report.wallZ = towardZ;
        if (carried) this.carriedZ = vel.z;
        vel.z = 0;
      }
      if (!carried) report.removedSpeed = speedBefore - Math.hypot(vel.x, vel.z);
    }

    const rise = pos.y - startY;
    if (rise !== 0) {
      state.stepOffset -= rise; // the camera stays where it was and catches up smoothly
      if (!walking) report.airStepped = true;
    }
    return report;
  }

  /**
   * Vertical part of a tick: moves by `dy` and records floor / ceiling contact in the current
   * report. A blocked move zeroes the vertical velocity (a ceiling never bounces or holds the
   * hull). Returns the distance travelled.
   */
  moveVertical(state: PlayerState, dy: number): number {
    const report = this.report;
    const vyBefore = state.vel.y;
    const travelled = this.sweep(state.pos, state.hullHeight, AXIS_Y, dy);
    if (this.blocker) {
      if (dy < 0) {
        report.ground = this.blocker;
        report.landingSpeed = Math.max(0, -vyBefore);
      } else {
        report.hitCeiling = true;
      }
      state.vel.y = 0;
    }
    return travelled;
  }

  /**
   * Slide move with a second chance. When the plain move is blocked, another attempt lifts the
   * hull by `lift`, moves, and settles back down; it wins if it gets further along the intended
   * direction. On the ground that is the step up. In the air (`needsLedge`) the hull must end up
   * resting on something higher than where it started, with room to carry on: the air step.
   */
  private steppedSlideMove(pos: Vec3, hullHeight: number, dx: number, dz: number, lift: number, needsLedge: boolean): void {
    const start = this.moveStart;
    start.x = pos.x;
    start.y = pos.y;
    start.z = pos.z;

    // What the feet can step onto is stepped onto, not slipped around: at the corner of a kerb the
    // step is smooth (the camera hides it), a shove to the side clear of that corner is a jolt.
    this.stepTop = needsLedge ? -Infinity : start.y + lift;
    this.slipDeclined = false;
    this.slideMove(pos, hullHeight, dx, dz);
    this.stepTop = -Infinity;
    if (lift <= 0 || (!this.blockedX && !this.blockedZ)) return;
    const slipDeclined = this.slipDeclined;
    const plainBlockedX = this.blockedX;
    const plainBlockedZ = this.blockedZ;
    const towardX = plainBlockedX ? (dx > 0 ? 1 : -1) : 0;
    const towardZ = plainBlockedZ ? (dz > 0 ? 1 : -1) : 0;

    const trial = this.trial;
    trial.x = start.x;
    trial.y = start.y;
    trial.z = start.z;
    // Any lift will do, however little headroom there is: under a duct that clears the hull by a
    // millimetre the smallest floor seam still has to be crossed. The progress decides.
    const raised = this.sweep(trial, hullHeight, AXIS_Y, lift);
    let accept = raised > 0;
    if (accept) {
      this.slideMove(trial, hullHeight, dx, dz);
      const length = Math.hypot(dx, dz);
      const plainProgress = ((pos.x - start.x) * dx + (pos.z - start.z) * dz) / length;
      const trialProgress = ((trial.x - start.x) * dx + (trial.z - start.z) * dz) / length;
      accept = trialProgress > plainProgress + STEP_MIN_GAIN;
    }
    if (accept) {
      const steppedBlockedX = this.blockedX;
      const steppedBlockedZ = this.blockedZ;
      // "Room on top": the hull must be able to carry on past the edge, otherwise a window sill
      // or a panel a few centimetres proud of a wall would act as a foothold.
      const openAhead = !needsLedge || this.isOpenAhead(trial, hullHeight, towardX, towardZ);
      this.sweep(trial, hullHeight, AXIS_Y, -raised);
      if (!this.blocker) trial.y = start.y; // back down the full lift: the height it started from
      if (needsLedge) {
        // Carrying on may also mean the next step: on stairs every tread leads to another riser.
        accept = trial.y > start.y && (openAhead || this.canCarryOn(trial, hullHeight, towardX, towardZ, true));
      }
      if (accept) {
        pos.x = trial.x;
        pos.y = trial.y;
        pos.z = trial.z;
        this.blockedX = steppedBlockedX;
        this.blockedZ = steppedBlockedZ;
        return;
      }
    }
    if (slipDeclined) {
      // No step after all (no headroom, or nothing gained by it): the corner that was left to the
      // step is slipped around like any other.
      pos.x = start.x;
      pos.z = start.z;
      this.slideMove(pos, hullHeight, dx, dz);
      return;
    }
    this.blockedX = plainBlockedX;
    this.blockedZ = plainBlockedZ;
  }

  /**
   * True if the hull can travel half a hull width further along each blocked axis (`toward` is
   * -1, 0 or +1 per axis). When it cannot, `headway` is how far it got.
   */
  private isOpenAhead(pos: Vec3, hullHeight: number, towardX: number, towardZ: number): boolean {
    const depth = this.halfWidth;
    if (towardX !== 0) {
      this.headway = Math.abs(this.probe(pos, hullHeight, AXIS_X, towardX * depth));
      if (this.blocker) return false;
    }
    if (towardZ !== 0) {
      this.headway = Math.abs(this.probe(pos, hullHeight, AXIS_Z, towardZ * depth));
      if (this.blocker) return false;
    }
    return true;
  }

  /**
   * True if a hull at `pos` can carry on along the blocked axes: straight ahead, or over one more
   * edge of air-step height. The second chance is what makes a flight of stairs a row of
   * footholds (each tread leads to the next riser) while a sill on a wall stays a dead end.
   *
   * @param onFoothold the hull stands on the edge in question. Otherwise it only hangs in front of
   *   a face, and the second chance needs some headway first: the face must end below the hull
   *   for there to be a tread at all.
   */
  private canCarryOn(pos: Vec3, hullHeight: number, towardX: number, towardZ: number, onFoothold: boolean): boolean {
    if (this.isOpenAhead(pos, hullHeight, towardX, towardZ)) return true;
    if (!onFoothold && this.headway <= WALL_CONTACT_DISTANCE) return false;
    const higher = this.stepProbe;
    higher.x = pos.x;
    higher.y = pos.y;
    higher.z = pos.z;
    const raised = this.sweep(higher, hullHeight, AXIS_Y, this.tuning.AIR_STEP_HEIGHT + STEP_MARGIN);
    return raised > 0 && this.isOpenAhead(higher, hullHeight, towardX, towardZ);
  }

  /**
   * Will the jump in progress carry the hull over what has just blocked it? True if, at the top
   * of the remaining rise plus one air step (a ceiling may cut that short), the way ahead is open.
   * That is every edge the jump clears outright, and every edge it reaches closely enough for the
   * air step to finish the job once the rise has slowed down.
   */
  private riseWillClear(pos: Vec3, hullHeight: number, riseSpeed: number, gravity: number, towardX: number, towardZ: number): boolean {
    const top = this.trial;
    top.x = pos.x;
    top.y = pos.y;
    top.z = pos.z;
    const reach = (riseSpeed * riseSpeed) / (2 * gravity) + this.tuning.AIR_STEP_HEIGHT + STEP_MARGIN;
    return this.sweep(top, hullHeight, AXIS_Y, reach) > 0 && this.canCarryOn(top, hullHeight, towardX, towardZ, false);
  }

  /**
   * Moves on the XZ plane one axis at a time; a blocked axis simply stops, which is what makes
   * the hull slide along walls. X-then-Z and Z-then-X differ only when a corner is involved, so
   * the second order is tried only after a block and the one that gets further along the intended
   * direction is kept. That removes the axis bias: a hull that would clear a corner with either
   * order always clears it.
   */
  private slideMove(pos: Vec3, hullHeight: number, dx: number, dz: number): void {
    const startX = pos.x;
    const startZ = pos.z;

    const xFirstBlockedX = this.sweepPastCorner(pos, hullHeight, AXIS_X, dx, dz, null);
    const xFirstBlockedZ = this.sweepPastCorner(pos, hullHeight, AXIS_Z, dz, dx, pos.x - startX);
    this.blockedX = xFirstBlockedX;
    this.blockedZ = xFirstBlockedZ;
    if (!xFirstBlockedX && !xFirstBlockedZ) return;

    const alt = this.probePos;
    alt.x = startX;
    alt.y = pos.y;
    alt.z = startZ;
    const zFirstBlockedZ = this.sweepPastCorner(alt, hullHeight, AXIS_Z, dz, dx, null);
    const zFirstBlockedX = this.sweepPastCorner(alt, hullHeight, AXIS_X, dx, dz, alt.z - startZ);

    const xFirstProgress = (pos.x - startX) * dx + (pos.z - startZ) * dz;
    const zFirstProgress = (alt.x - startX) * dx + (alt.z - startZ) * dz;
    if (zFirstProgress > xFirstProgress + 1e-12) {
      pos.x = alt.x;
      pos.z = alt.z;
      this.blockedX = zFirstBlockedX;
      this.blockedZ = zFirstBlockedZ;
    }
  }

  /**
   * A horizontal sweep that forgives a clipped corner. When the solid in the way overlaps the
   * hull's width by no more than CORNER_SLIP, and there is open way behind it, the hull is shifted
   * sideways just clear of it and the sweep carries on. Returns true if the hull was stopped short
   * of `distance` all the same. A sweep that merely ends inside the skin of a wall was not stopped.
   *
   * @param sideDistance what this move intends on the other horizontal axis. The shift may go
   *   against that intent only where little is lost by it: when it is the smaller part of the
   *   motion (a player clipping the end of a wall gives up a little drift and keeps running), or
   *   when it is blocked anyway (leaning on a wall as cladding starts ahead). Otherwise a hull
   *   sliding along a wall face it leans on would be pushed back around the end of that wall.
   * @param sideDone how far the hull has already travelled on the other axis during this move, or
   *   null while that axis is still to be swept. The axes are swept one after the other, but the
   *   hull really meets the obstacle part-way through both, and it is the overlap at that moment
   *   that is forgiven or not. Measured where the hull happens to stand, the forgiveness would
   *   depend on the sweep order and change by the sideways drift per tick: down to nothing for a
   *   steep approach at a low tick rate.
   */
  private sweepPastCorner(
    pos: Vec3,
    hullHeight: number,
    axis: Axis,
    distance: number,
    sideDistance: number,
    sideDone: number | null,
  ): boolean {
    const travelled = this.sweep(pos, hullHeight, axis, distance);
    const obstacle = this.blocker;
    if (!obstacle) return false;
    const rest = distance - travelled;
    // Kept out of the skin is not stopped. A sweep that falls short by no more than the skin has
    // not met the obstacle yet; the next tick does, with a whole tick of travel to judge a step
    // up, an air step or a corner by. Calling this a block would stop the hull dead in front of an
    // edge it is about to step onto, whenever a tick happens to end inside the skin.
    if (Math.abs(rest) <= WALL_SKIN + SKIN_SLACK && Math.abs(travelled) >= 0.5 * Math.abs(distance)) return false;
    // What the feet can step onto is left to the step up (see `steppedSlideMove`).
    if (obstacle.maxY <= this.stepTop) {
      this.slipDeclined = true;
      return true;
    }
    // Brushing past the end of something while moving almost parallel to it: being stopped on this
    // axis costs next to nothing, and the travel along the other axis clears the corner within a
    // tick or two. A slip would jump the hull that distance ahead in one go.
    if (Math.abs(distance) < SLIP_MIN_SHARE * Math.abs(sideDistance)) return true;

    const hw = this.halfWidth;
    const alongX = axis === AXIS_X;
    const sideAxis = alongX ? AXIS_Z : AXIS_X;
    const centre = alongX ? pos.z : pos.x;
    // How far the hull would have to move down / up the side axis to be clear of the obstacle.
    const clearDown = centre + hw - (alongX ? obstacle.minZ : obstacle.minX);
    const clearUp = (alongX ? obstacle.maxZ : obstacle.maxX) - (centre - hw);
    const shift = clearDown <= clearUp ? -(clearDown + WALL_SKIN) : clearUp + WALL_SKIN;
    // The overlap at the moment of contact (see `sideDone`). `drift` is where the hull stands on
    // the side axis relative to that moment: ahead of it if that axis was swept first, behind it
    // if its travel is still to come.
    const met = travelled / distance;
    const drift = sideDone === null ? -met * sideDistance : (1 - met) * sideDone;
    const clipped = Math.abs(shift) + (shift < 0 ? -drift : drift);
    if (clipped <= this.tuning.CORNER_SLIP + WALL_SKIN) {
      const mayShift =
        shift * sideDistance >= 0 ||
        Math.abs(sideDistance) <= Math.abs(distance) ||
        Math.abs(this.probe(pos, hullHeight, sideAxis, sideDistance)) < WALL_CONTACT_DISTANCE;
      if (mayShift) {
        this.sweep(pos, hullHeight, sideAxis, shift);
        if (!this.blocker) {
          // The slip has to lead somewhere. Where the obstacle is one box of a flat face built
          // from several, its flush neighbour is right behind the shift: that is a seam, not a
          // corner, and "slipping past" it would only shove the hull along the face.
          const way = Math.max(Math.abs(rest), SLIP_MIN_WAY);
          if (Math.abs(this.probe(pos, hullHeight, axis, rest > 0 ? way : -way)) >= SLIP_MIN_WAY) {
            const advanced = this.sweep(pos, hullHeight, axis, rest);
            return this.blocker !== null && Math.abs(rest - advanced) > WALL_SKIN;
          }
        }
        // No way past after all: back to where the obstacle stopped the hull.
        if (alongX) pos.z = centre;
        else pos.x = centre;
      }
    }
    this.blocker = obstacle;
    return true;
  }

  /**
   * Advances the vertical velocity by one tick of gravity and returns the vertical displacement.
   * Integrated exactly for piecewise-constant gravity (including the switch from rise to fall
   * gravity at the apex), so jump height and length do not depend on the tick rate.
   */
  private integrateGravity(vel: Vec3, jumpHeld: boolean, dt: number): number {
    const t = this.tuning;
    let fallTime = dt;
    let dy = 0;
    if (vel.y > 0) {
      const riseGravity = jumpHeld ? t.GRAVITY_RISE : t.GRAVITY_FALL;
      const timeToApex = vel.y / riseGravity;
      if (timeToApex >= dt) {
        dy = vel.y * dt - 0.5 * riseGravity * dt * dt;
        vel.y -= riseGravity * dt;
        return dy;
      }
      dy = 0.5 * vel.y * timeToApex;
      vel.y = 0;
      fallTime = dt - timeToApex;
    }
    dy += vel.y * fallTime - 0.5 * t.GRAVITY_FALL * fallTime * fallTime;
    vel.y -= t.GRAVITY_FALL * fallTime;
    if (vel.y < -t.TERMINAL_SPEED) {
      vel.y = -t.TERMINAL_SPEED;
      dy = Math.max(dy, -t.TERMINAL_SPEED * dt);
    }
    return dy;
  }

  // ------------------------------------------------------------------ velocity model

  /**
   * Ground control. The velocity is split into the part along the wish direction and the sideways
   * rest. The rest is removed quickly (grip), so direction changes are crisp; the along part is
   * accelerated toward the target with a rate that tapers near top speed. Speed above the target
   * is never clamped, only bled off slowly, which is what lets a slide boost or a wall run carry
   * over into the following run.
   *
   * @param wishX,wishZ unit wish direction
   * @param overspeedDecay how fast speed above the target bleeds off (m/s^2)
   */
  applyGroundControl(
    vel: Vec3,
    wishX: number,
    wishZ: number,
    targetSpeed: number,
    dt: number,
    overspeedDecay: number = this.tuning.OVERSPEED_DECAY,
  ): void {
    const t = this.tuning;
    let along = vel.x * wishX + vel.z * wishZ;
    let sideX = vel.x - along * wishX;
    let sideZ = vel.z - along * wishZ;
    const side = Math.hypot(sideX, sideZ);
    if (side > 0) {
      const keep = Math.max(0, side - t.GROUND_GRIP * dt) / side;
      sideX *= keep;
      sideZ *= keep;
    }

    if (along < 0) {
      along = Math.min(along + t.GROUND_BRAKE * dt, targetSpeed);
    } else if (along < targetSpeed) {
      const taper = 1 - (1 - t.GROUND_ACCEL_TOP_FACTOR) * (along / targetSpeed);
      along = Math.min(along + t.GROUND_ACCEL * taper * dt, targetSpeed);
    } else {
      along = Math.max(along - overspeedDecay * dt, targetSpeed);
    }
    vel.x = along * wishX + sideX;
    vel.z = along * wishZ + sideZ;
  }

  /** Slows the horizontal velocity by `deceleration` (m/s^2) without changing its direction. */
  applyFriction(vel: Vec3, deceleration: number, dt: number): void {
    const speed = Math.hypot(vel.x, vel.z);
    if (speed <= 0) return;
    const keep = Math.max(0, speed - deceleration * dt) / speed;
    vel.x *= keep;
    vel.z *= keep;
  }

  /**
   * Air control: accelerate toward the wish direction, but never above the speed the tick started
   * with (or AIR_BASE_SPEED for a standing jump). Momentum is therefore conserved exactly, the
   * velocity can be steered a little or braked, and there is no way to gain speed in the air.
   *
   * @param wishX,wishZ unit wish direction
   * @param strength    how far the stick is pushed, 0..1 (1 for keys)
   */
  applyAirControl(vel: Vec3, wishX: number, wishZ: number, strength: number, dt: number): void {
    const t = this.tuning;
    const limit = Math.max(Math.hypot(vel.x, vel.z), t.AIR_BASE_SPEED);
    const gain = t.AIR_ACCEL * strength * dt;
    vel.x += wishX * gain;
    vel.z += wishZ * gain;
    const speed = Math.hypot(vel.x, vel.z);
    if (speed > limit) {
      const scale = limit / speed;
      vel.x *= scale;
      vel.z *= scale;
    }
  }

  /**
   * Removes from a ground wish vector the part that pushes straight into a wall the hull is
   * touching; the result is in `clippedWishX / clippedWishZ` (shorter than the input, not
   * renormalised). Without this the grip term would treat motion along the wall as sideways
   * drift and eat it, and running diagonally into a wall would feel like glue. Obstacles low
   * enough to be stepped onto are ignored, so the hull still walks up a kerb it faces.
   */
  clipWishToWalls(state: PlayerState, wishX: number, wishZ: number): void {
    const t = this.tuning;
    const pos = state.pos;
    const minY = pos.y + t.STEP_HEIGHT + STEP_MARGIN;
    const maxY = pos.y + state.hullHeight;
    this.clippedWishX = wishX;
    this.clippedWishZ = wishZ;
    if (maxY <= minY) return;
    if (wishX !== 0) {
      const reach = wishX > 0 ? WALL_CONTACT_DISTANCE : -WALL_CONTACT_DISTANCE;
      this.sweepSpan(pos, minY, maxY, AXIS_X, reach);
      if (this.blocker) this.clippedWishX = 0;
    }
    if (wishZ !== 0) {
      const reach = wishZ > 0 ? WALL_CONTACT_DISTANCE : -WALL_CONTACT_DISTANCE;
      this.sweepSpan(pos, minY, maxY, AXIS_Z, reach);
      if (this.blocker) this.clippedWishZ = 0;
    }
  }
}
