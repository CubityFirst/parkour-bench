/**
 * What the course demands of the city around it. The city is scenery and the line is the
 * subject, so every box the planner wants to draw is first measured against the course it was
 * given:
 *
 *   1. CLEARANCE  Nothing stands nearer than 30 m (in plan) to anything of the course, except
 *                 roofs so far below the lowest kill height that nobody can ever land on them:
 *                 those may come within 4 m, and are what the player sees over a roof edge.
 *   2. SIGHT      From the eye of every stop, the upper two thirds of the Terminus are visible.
 *   3. BACKDROP   Behind and around the Terminus, as the stops see it, the sky stays open:
 *                 nothing there rises above half its height.
 *   4. SUNLIGHT   No box throws its shadow on the line or on the roofs the line runs over.
 *   5. THE LINE   From anywhere on the line, the line ahead is not hidden behind a tower. (The
 *                 specification does not ask for this one; a course that turns round a corner
 *                 would be hard to read without it.)
 *
 * Rules 2 to 5 all come out as one number per footprint: the greatest height a roof standing
 * there may have (`roofLimit`). Everything here is plain arithmetic on the level data: no
 * rendering, no fixed coordinates.
 */
import { smoothstep, type AABB } from '../core/math';
import { LOOK } from '../core/Palette';
import type { LevelData, Solid } from './LevelTypes';

/** A footprint on the ground plane. Every AABB is one. */
export interface PlanRect {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

/** Rule 1: the nearest a tower may stand to anything of the course, in plan. */
export const HIGH_CLEARANCE = 30;
/** Rule 1: the nearest a roof that can never be reached may stand. */
export const LOW_CLEARANCE = 4;
/** Rule 1: a roof this far below the lowest kill height of the course can never be reached. */
export const UNREACHABLE_DROP = 12;
/** Height of the player's eye above a respawn point. */
export const EYE_HEIGHT = 1.62;
/** Rule 2 protects the Terminus from this fraction of its height upward. */
export const TERMINUS_VISIBLE_FROM = 1 / 3;
/** Rule 3: nothing in the backdrop of the Terminus rises above this fraction of its height. */
export const BACKDROP_HEIGHT_SHARE = 0.5;
/**
 * Rules 2 and 3 keep this much sky open on either side of the Terminus as a stop sees it, in
 * radians: enough that the landmark stands alone in a view 100 degrees wide.
 */
export const TERMINUS_AIR = (12 * Math.PI) / 180;
/**
 * Beyond that open sky the skyline may only rise gradually: `openness` goes from 0 at the edge
 * of the protected wedge to 1 this many radians outside it.
 */
const TERMINUS_SHOULDER = (20 * Math.PI) / 180;
/** No wedge is wider than this either side, however near the Terminus a stop stands. */
const WIDEST_WEDGE = (80 * Math.PI) / 180;

/** Signal-tone solids at least this tall, standing near the finish, are the Terminus. */
const TERMINUS_MIN_HEIGHT = 15;
const TERMINUS_SEARCH_RADIUS = 40;
/** The landmark the art direction asks for, assumed while a course does not have one yet. */
const TERMINUS_NOMINAL_HEIGHT = 72;
const TERMINUS_NOMINAL_WIDTH = 9.6;

/** Roofs stay this far under the lowest protected sightline, and under the lowest sun ray. */
const SIGHT_MARGIN = 1.5;
const SUN_MARGIN = 2;
/** A stop this close to the Terminus has nothing between itself and it. */
const NEAREST_USEFUL_EYE = 1;
/**
 * Besides the stops, the Terminus is kept in view from points along the line this far apart,
 * except where the line comes so close to the Terminus that it fills the view anyway.
 */
const LINE_EYE_SPACING = 24;
const LINE_EYE_NEAREST = 60;

/** Rule 5: the line is kept in view this far ahead, and roofs stay this far under those sightlines. */
const LINE_REACH = 260;
const LINE_MARGIN = 3;

/** The line is protected from shadow as a chain of boxes no longer than this. */
const ROUTE_PIECE = 2.4;
/** Half the width of the strip of air protected along the line where it leaves the roofs. */
const ROUTE_HALF_WIDTH = 0.6;
/** A roof counts as the one under the line if its top is within this range of the line's height. */
const ROOF_ABOVE_LINE = 0.6;
const ROOF_BELOW_LINE = 4;

/** Something the background may not shade: a level rectangle at a height. */
interface SunlitPatch extends PlanRect {
  y: number;
}

/** An eye on the course and how it sees the Terminus. */
interface Viewpoint {
  x: number;
  y: number;
  z: number;
  /** Unit vector in plan toward the middle of the Terminus. */
  towardX: number;
  towardZ: number;
  /** Half the angle of the wedge kept open round the Terminus, and its tangent. */
  wedge: number;
  wedgeTan: number;
  /** Tangent of the same wedge with the shoulder added. */
  shoulderTan: number;
  /** Plan distance to the nearest and to the farthest point of the Terminus. */
  near: number;
  far: number;
}

function planDistance(a: PlanRect, b: PlanRect): number {
  const dx = Math.max(a.minX - b.maxX, b.minX - a.maxX, 0);
  const dz = Math.max(a.minZ - b.maxZ, b.minZ - a.maxZ, 0);
  return Math.hypot(dx, dz);
}

function distanceToPoint(rect: PlanRect, x: number, z: number): number {
  const dx = Math.max(rect.minX - x, x - rect.maxX, 0);
  const dz = Math.max(rect.minZ - z, z - rect.maxZ, 0);
  return Math.hypot(dx, dz);
}

function contains(outer: PlanRect, inner: PlanRect): boolean {
  return inner.minX >= outer.minX && inner.maxX <= outer.maxX && inner.minZ >= outer.minZ && inner.maxZ <= outer.maxZ;
}

/** The nearest grid line at or below `value`, and at or above it: never on the wrong side by rounding. */
function gridAtMost(value: number, grid: number): number {
  const line = Math.floor(value / grid) * grid;
  return line > value ? line - grid : line;
}

function gridAtLeast(value: number, grid: number): number {
  const line = Math.ceil(value / grid) * grid;
  return line < value ? line + grid : line;
}

/**
 * The Terminus: the bounding box of the tall signal-tone solids near the finish. A course that
 * has none yet (one still being built) is given the landmark the art direction describes,
 * standing on the finish mark, so the city already keeps its place free.
 */
export function findTerminus(level: LevelData): AABB {
  const finish = level.finish.pos;
  let box: AABB | null = null;
  for (const solid of level.solids) {
    if (solid.tone !== 'signal' || solid.maxY - solid.minY < TERMINUS_MIN_HEIGHT) continue;
    if (distanceToPoint(solid, finish.x, finish.z) > TERMINUS_SEARCH_RADIUS) continue;
    if (!box) {
      box = { minX: solid.minX, minY: solid.minY, minZ: solid.minZ, maxX: solid.maxX, maxY: solid.maxY, maxZ: solid.maxZ };
    } else {
      box.minX = Math.min(box.minX, solid.minX);
      box.minY = Math.min(box.minY, solid.minY);
      box.minZ = Math.min(box.minZ, solid.minZ);
      box.maxX = Math.max(box.maxX, solid.maxX);
      box.maxY = Math.max(box.maxY, solid.maxY);
      box.maxZ = Math.max(box.maxZ, solid.maxZ);
    }
  }
  if (box) return box;
  const half = TERMINUS_NOMINAL_WIDTH / 2;
  return {
    minX: finish.x - half,
    minY: finish.y,
    minZ: finish.z - half,
    maxX: finish.x + half,
    maxY: finish.y + TERMINUS_NOMINAL_HEIGHT,
    maxZ: finish.z + half,
  };
}

/** The lowest height at which falling sends the player back to a stop. */
export function lowestKillHeight(level: LevelData): number {
  let lowest = Infinity;
  for (const checkpoint of level.checkpoints) lowest = Math.min(lowest, checkpoint.killY);
  return lowest;
}

export class CityRules {
  /** The Terminus (see `findTerminus`). */
  readonly terminus: AABB;
  /** Rule 1: a roof at or below this height can never be reached. */
  readonly unreachableBelow: number;
  /** Rule 3: the height nothing in the backdrop of the Terminus may exceed. */
  readonly backdropLimit: number;
  /** Everything of the course in plan. */
  readonly courseBounds: PlanRect;
  /** Mean height of the stops: the level the city is composed around. */
  readonly courseLevel: number;
  /** The highest eye of any stop. */
  readonly highestEye: number;

  /** Footprints of the course's solids, without those that lie inside a larger one. */
  private readonly footprints: PlanRect[] = [];
  private readonly viewpoints: Viewpoint[] = [];
  /** Rule 5: sightlines along the line, six numbers each: both ends as x, y, z. */
  private readonly sightlines: number[] = [];
  private readonly sightlineBounds: PlanRect = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
  private readonly sunlit: SunlitPatch[] = [];
  /** Everything `sunlit` holds, in plan. */
  private readonly sunlitBounds: PlanRect = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
  /** Unit vector in plan along which shadows fall, and the height the sun gains per metre of it. */
  private readonly shadowX: number;
  private readonly shadowZ: number;
  private readonly sunSlope: number;
  /** Lowest point of the Terminus that rule 2 protects. */
  private readonly sightFloor: number;
  /** Scratch for the four corners of a footprint as a viewpoint sees them. */
  private readonly cornerAlong = [0, 0, 0, 0];
  private readonly cornerAcross = [0, 0, 0, 0];

  constructor(level: LevelData) {
    this.terminus = findTerminus(level);
    this.unreachableBelow = lowestKillHeight(level) - UNREACHABLE_DROP;
    const terminusHeight = this.terminus.maxY - this.terminus.minY;
    this.backdropLimit = this.terminus.minY + BACKDROP_HEIGHT_SHARE * terminusHeight;
    this.sightFloor = this.terminus.minY + TERMINUS_VISIBLE_FROM * terminusHeight;
    this.courseBounds = { minX: level.bounds.minX, minZ: level.bounds.minZ, maxX: level.bounds.maxX, maxZ: level.bounds.maxZ };

    const sun = LOOK.sunDirection;
    const level2d = Math.hypot(sun.x, sun.z);
    this.shadowX = -sun.x / level2d;
    this.shadowZ = -sun.z / level2d;
    this.sunSlope = sun.y / level2d;

    this.collectFootprints(level.solids);
    let heightSum = 0;
    let highestEye = -Infinity;
    for (const checkpoint of level.checkpoints) {
      const spawn = checkpoint.spawn.pos;
      heightSum += spawn.y;
      highestEye = Math.max(highestEye, spawn.y + EYE_HEIGHT);
      this.addViewpoint(spawn.x, spawn.y + EYE_HEIGHT, spawn.z, NEAREST_USEFUL_EYE);
    }
    this.courseLevel = heightSum / level.checkpoints.length;
    this.highestEye = highestEye;

    const lineEyes = this.eyesAlongLine(level);
    for (const eye of lineEyes) this.addViewpoint(eye.x, eye.y, eye.z, LINE_EYE_NEAREST);
    this.collectSightlines(lineEyes);
    this.collectSunlit(level);
  }

  /** Plan distance from a footprint to the nearest solid of the course; 0 where they overlap. */
  distanceToCourse(rect: PlanRect): number {
    let nearest = Infinity;
    for (const footprint of this.footprints) {
      const distance = planDistance(rect, footprint);
      if (distance < nearest) nearest = distance;
    }
    return nearest;
  }

  /**
   * The largest part of `rect` that keeps `clearance` metres from every solid of the course,
   * with its edges on the `grid`, or null if no part at least `smallest` metres wide and deep
   * is left. Used to fit lots into the ground the course leaves free.
   */
  fit(rect: PlanRect, clearance: number, smallest: number, grid: number): PlanRect | null {
    return this.carve(rect, clearance, smallest, grid, 0);
  }

  /**
   * Rules 2 to 5: the greatest height a roof on this footprint may have. Infinity where the
   * course asks for nothing. Anything standing on the roof counts as part of it.
   */
  roofLimit(rect: PlanRect): number {
    return Math.min(this.sightLimit(rect), this.lineLimit(rect), this.sunLimit(rect));
  }

  /**
   * How freely the skyline may rise on this footprint, 0 to 1: 0 inside the wedge of sky that
   * is kept open round the Terminus, 1 well outside it, and in between a shoulder, so that the
   * city steps up away from the landmark instead of walling it in.
   */
  openness(rect: PlanRect): number {
    let open = 1;
    for (const eye of this.viewpoints) {
      this.seeCorners(rect, eye);
      if (this.missesWedge(eye.shoulderTan)) continue;
      if (!this.missesWedge(eye.wedgeTan)) return 0;
      // Outside the wedge and inside its shoulder: the corner nearest the wedge decides.
      let gap = Infinity;
      for (let i = 0; i < 4; i++) {
        gap = Math.min(gap, Math.abs(Math.atan2(this.cornerAcross[i], this.cornerAlong[i])) - eye.wedge);
      }
      open = Math.min(open, smoothstep(0, TERMINUS_SHOULDER, gap));
    }
    return open;
  }

  // ------------------------------------------------------------------ rule 1

  private collectFootprints(solids: readonly Solid[]): void {
    const byArea = [...solids].sort((a, b) => (b.maxX - b.minX) * (b.maxZ - b.minZ) - (a.maxX - a.minX) * (a.maxZ - a.minZ) || a.id - b.id);
    for (const solid of byArea) {
      // Parapets, props and marks stand on a roof whose footprint already covers them.
      if (this.footprints.some((kept) => contains(kept, solid))) continue;
      this.footprints.push({ minX: solid.minX, minZ: solid.minZ, maxX: solid.maxX, maxZ: solid.maxZ });
    }
  }

  private carve(rect: PlanRect, clearance: number, smallest: number, grid: number, depth: number): PlanRect | null {
    if (rect.maxX - rect.minX < smallest - 1e-6 || rect.maxZ - rect.minZ < smallest - 1e-6) return null;
    const blocker = this.footprints.find(
      (f) => rect.minX < f.maxX + clearance && rect.maxX > f.minX - clearance && rect.minZ < f.maxZ + clearance && rect.maxZ > f.minZ - clearance,
    );
    if (!blocker) return rect;
    // Several solids in the way are cut round one after the other; a lot crossed by more of them
    // than this has no useful part left.
    if (depth >= 6) return null;
    // Four ways round the solid in the way; each keeps one whole side of the lot.
    const west = gridAtMost(blocker.minX - clearance, grid);
    const east = gridAtLeast(blocker.maxX + clearance, grid);
    const north = gridAtMost(blocker.minZ - clearance, grid);
    const south = gridAtLeast(blocker.maxZ + clearance, grid);
    const parts: PlanRect[] = [
      { minX: rect.minX, minZ: rect.minZ, maxX: Math.min(rect.maxX, west), maxZ: rect.maxZ },
      { minX: Math.max(rect.minX, east), minZ: rect.minZ, maxX: rect.maxX, maxZ: rect.maxZ },
      { minX: rect.minX, minZ: rect.minZ, maxX: rect.maxX, maxZ: Math.min(rect.maxZ, north) },
      { minX: rect.minX, minZ: Math.max(rect.minZ, south), maxX: rect.maxX, maxZ: rect.maxZ },
    ];
    let best: PlanRect | null = null;
    let bestArea = 0;
    for (const part of parts) {
      const fitted = this.carve(part, clearance, smallest, grid, depth + 1);
      if (!fitted) continue;
      const area = (fitted.maxX - fitted.minX) * (fitted.maxZ - fitted.minZ);
      if (area > bestArea) {
        best = fitted;
        bestArea = area;
      }
    }
    return best;
  }

  // ------------------------------------------------------------------ rules 2 and 3

  /** Eyes of someone on the line, `LINE_EYE_SPACING` apart. */
  private eyesAlongLine(level: LevelData): Array<{ x: number; y: number; z: number }> {
    const eyes: Array<{ x: number; y: number; z: number }> = [];
    const route = level.route;
    let untilNext = 0;
    for (let i = 0; i + 1 < route.length; i++) {
      const from = route[i];
      const to = route[i + 1];
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      let at = untilNext;
      while (at < length) {
        const t = at / length;
        eyes.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t + EYE_HEIGHT, z: from.z + (to.z - from.z) * t });
        at += LINE_EYE_SPACING;
      }
      untilNext = at - length;
    }
    return eyes;
  }

  private addViewpoint(x: number, y: number, z: number, nearest: number): void {
    const t = this.terminus;
    const near = distanceToPoint(t, x, z);
    if (near < nearest) return;
    const dx = (t.minX + t.maxX) / 2 - x;
    const dz = (t.minZ + t.maxZ) / 2 - z;
    const length = Math.hypot(dx, dz);
    const towardX = dx / length;
    const towardZ = dz / length;
    let halfAngle = 0;
    let far = 0;
    for (const cornerX of [t.minX, t.maxX]) {
      for (const cornerZ of [t.minZ, t.maxZ]) {
        const along = (cornerX - x) * towardX + (cornerZ - z) * towardZ;
        const across = (cornerZ - z) * towardX - (cornerX - x) * towardZ;
        halfAngle = Math.max(halfAngle, Math.abs(Math.atan2(across, along)));
        far = Math.max(far, Math.hypot(cornerX - x, cornerZ - z));
      }
    }
    const wedge = Math.min(halfAngle + TERMINUS_AIR, WIDEST_WEDGE);
    const shoulder = Math.min(wedge + TERMINUS_SHOULDER, WIDEST_WEDGE);
    this.viewpoints.push({ x, y, z, towardX, towardZ, wedge, wedgeTan: Math.tan(wedge), shoulderTan: Math.tan(shoulder), near, far });
  }

  /** The corners of a footprint as a viewpoint sees them: how far along its line to the Terminus, and how far across. */
  private seeCorners(rect: PlanRect, eye: Viewpoint): void {
    for (let i = 0; i < 4; i++) {
      const dx = (i & 1 ? rect.maxX : rect.minX) - eye.x;
      const dz = (i & 2 ? rect.maxZ : rect.minZ) - eye.z;
      this.cornerAlong[i] = dx * eye.towardX + dz * eye.towardZ;
      this.cornerAcross[i] = dz * eye.towardX - dx * eye.towardZ;
    }
  }

  /**
   * True if the footprint last given to `seeCorners` lies wholly outside the wedge whose half
   * angle has this tangent: behind the eye, or beyond one of the wedge's two edges. (A footprint
   * that passes this test without touching the wedge can only be one that wraps round the eye,
   * and is then treated as inside: the safe side.)
   */
  private missesWedge(tangent: number): boolean {
    const along = this.cornerAlong;
    const across = this.cornerAcross;
    if (along[0] <= 0 && along[1] <= 0 && along[2] <= 0 && along[3] <= 0) return true;
    let beyondLeft = true;
    let beyondRight = true;
    for (let i = 0; i < 4; i++) {
      if (across[i] <= along[i] * tangent) beyondRight = false;
      if (across[i] >= -along[i] * tangent) beyondLeft = false;
    }
    return beyondLeft || beyondRight;
  }

  /**
   * Every viewpoint sees the Terminus inside a wedge: its own width in plan and `TERMINUS_AIR`
   * of sky on either side. A footprint inside that wedge is either on the near side, where a
   * roof has to stay under the lowest protected line of sight, or on the far side, where it is
   * backdrop.
   */
  private sightLimit(rect: PlanRect): number {
    let limit = Infinity;
    for (const eye of this.viewpoints) {
      this.seeCorners(rect, eye);
      if (this.missesWedge(eye.wedgeTan)) continue;

      let farthest = 0;
      for (let i = 0; i < 4; i++) farthest = Math.max(farthest, Math.hypot(this.cornerAlong[i], this.cornerAcross[i]));
      const nearest = distanceToPoint(rect, eye.x, eye.z);
      if (nearest < eye.far) {
        // A sightline to a point of the Terminus at height h and distance s passes the distance
        // d at eye + (h - eye) d / s. The lowest of them over this footprint:
        const rise = this.sightFloor - eye.y;
        const along = rise >= 0 ? nearest / eye.far : Math.min(farthest / eye.near, 1);
        limit = Math.min(limit, eye.y + rise * along - SIGHT_MARGIN);
      }
      if (farthest > eye.near) limit = Math.min(limit, this.backdropLimit);
    }
    return limit;
  }

  // ------------------------------------------------------------------ rule 5

  /** Sightlines from every eye on the line to the eyes farther along it, within `LINE_REACH`. */
  private collectSightlines(eyes: ReadonlyArray<{ x: number; y: number; z: number }>): void {
    const bounds = this.sightlineBounds;
    for (let i = 0; i < eyes.length; i++) {
      const from = eyes[i];
      bounds.minX = Math.min(bounds.minX, from.x);
      bounds.minZ = Math.min(bounds.minZ, from.z);
      bounds.maxX = Math.max(bounds.maxX, from.x);
      bounds.maxZ = Math.max(bounds.maxZ, from.z);
      for (let j = i + 1; j < eyes.length; j++) {
        const to = eyes[j];
        if (Math.hypot(to.x - from.x, to.z - from.z) > LINE_REACH) continue;
        this.sightlines.push(from.x, from.y, from.z, to.x, to.y, to.z);
      }
    }
  }

  /** The lowest of the line's own sightlines over this footprint, less a margin. */
  private lineLimit(rect: PlanRect): number {
    const bounds = this.sightlineBounds;
    if (rect.minX >= bounds.maxX || rect.maxX <= bounds.minX || rect.minZ >= bounds.maxZ || rect.maxZ <= bounds.minZ) return Infinity;
    const lines = this.sightlines;
    let limit = Infinity;
    for (let i = 0; i < lines.length; i += 6) {
      const x0 = lines[i];
      const z0 = lines[i + 2];
      const dx = lines[i + 3] - x0;
      const dz = lines[i + 5] - z0;
      // The part of the sightline that lies over the footprint, as a range of t in 0..1.
      let enter = 0;
      let exit = 1;
      if (dx !== 0) {
        const a = (rect.minX - x0) / dx;
        const b = (rect.maxX - x0) / dx;
        enter = Math.max(enter, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
      } else if (x0 <= rect.minX || x0 >= rect.maxX) {
        continue;
      }
      if (dz !== 0) {
        const a = (rect.minZ - z0) / dz;
        const b = (rect.maxZ - z0) / dz;
        enter = Math.max(enter, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
      } else if (z0 <= rect.minZ || z0 >= rect.maxZ) {
        continue;
      }
      if (enter >= exit) continue;
      const y0 = lines[i + 1];
      const dy = lines[i + 4] - y0;
      limit = Math.min(limit, y0 + dy * enter - LINE_MARGIN, y0 + dy * exit - LINE_MARGIN);
    }
    return limit;
  }

  // ------------------------------------------------------------------ rule 4

  /**
   * What must stay in the sun: the line itself, as a chain of small level patches at its own
   * height (it crosses gaps in mid-air and runs over bridges), and the whole top of every roof
   * it runs over. A point above a sunlit point is sunlit too, so walls, boards and the player
   * standing on those roofs are covered with them.
   */
  private collectSunlit(level: LevelData): void {
    const roofs = new Set<Solid>();
    const route = level.route;
    for (let i = 0; i < route.length; i++) {
      const from = route[i];
      const to = route[Math.min(i + 1, route.length - 1)];
      const pieces = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / ROUTE_PIECE));
      for (let k = 0; k < pieces; k++) {
        const x0 = from.x + ((to.x - from.x) * k) / pieces;
        const z0 = from.z + ((to.z - from.z) * k) / pieces;
        const y0 = from.y + ((to.y - from.y) * k) / pieces;
        const x1 = from.x + ((to.x - from.x) * (k + 1)) / pieces;
        const z1 = from.z + ((to.z - from.z) * (k + 1)) / pieces;
        const y1 = from.y + ((to.y - from.y) * (k + 1)) / pieces;
        this.addSunlit({
          minX: Math.min(x0, x1) - ROUTE_HALF_WIDTH,
          minZ: Math.min(z0, z1) - ROUTE_HALF_WIDTH,
          maxX: Math.max(x0, x1) + ROUTE_HALF_WIDTH,
          maxZ: Math.max(z0, z1) + ROUTE_HALF_WIDTH,
          y: Math.min(y0, y1),
        });
        const roof = this.roofUnder(level.solids, x0, y0, z0);
        if (roof) roofs.add(roof);
      }
    }
    for (const roof of roofs) this.addSunlit({ minX: roof.minX, minZ: roof.minZ, maxX: roof.maxX, maxZ: roof.maxZ, y: roof.maxY });
  }

  /** The highest solid whose top is the surface the line runs on at this point, if any. */
  private roofUnder(solids: readonly Solid[], x: number, y: number, z: number): Solid | null {
    let best: Solid | null = null;
    for (const solid of solids) {
      if (x < solid.minX || x > solid.maxX || z < solid.minZ || z > solid.maxZ) continue;
      if (solid.maxY > y + ROOF_ABOVE_LINE || solid.maxY < y - ROOF_BELOW_LINE) continue;
      if (!best || solid.maxY > best.maxY) best = solid;
    }
    return best;
  }

  private addSunlit(patch: SunlitPatch): void {
    this.sunlit.push(patch);
    const bounds = this.sunlitBounds;
    bounds.minX = Math.min(bounds.minX, patch.minX);
    bounds.minZ = Math.min(bounds.minZ, patch.minZ);
    bounds.maxX = Math.max(bounds.maxX, patch.maxX);
    bounds.maxZ = Math.max(bounds.maxZ, patch.maxZ);
  }

  /**
   * A box of height h shades, on a level patch at height y, its own footprint slid along the
   * shadow direction by up to (h - y) / slope. So the roof may rise by the sun's slope for
   * every metre the footprint has to slide before it first touches the patch.
   */
  private sunLimit(rect: PlanRect): number {
    // Only footprints up-sun of the protected patches can reach them at all.
    const bounds = this.sunlitBounds;
    if (this.slide(rect, bounds) === null) return Infinity;
    let limit = Infinity;
    for (const patch of this.sunlit) {
      const reach = this.slide(rect, patch);
      if (reach !== null) limit = Math.min(limit, patch.y + reach * this.sunSlope - SUN_MARGIN);
    }
    return limit;
  }

  /** How far `rect` slides along the shadow direction before it touches `target`; null if it never does. */
  private slide(rect: PlanRect, target: PlanRect): number | null {
    let enter = -Infinity;
    let exit = Infinity;
    if (this.shadowX !== 0) {
      const a = (target.minX - rect.maxX) / this.shadowX;
      const b = (target.maxX - rect.minX) / this.shadowX;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
    } else if (rect.maxX <= target.minX || rect.minX >= target.maxX) {
      return null;
    }
    if (this.shadowZ !== 0) {
      const a = (target.minZ - rect.maxZ) / this.shadowZ;
      const b = (target.maxZ - rect.minZ) / this.shadowZ;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
    } else if (rect.maxZ <= target.minZ || rect.minZ >= target.maxZ) {
      return null;
    }
    if (enter >= exit || exit <= 0) return null;
    return Math.max(enter, 0);
  }
}
