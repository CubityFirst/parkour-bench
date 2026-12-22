import { SUN_DIRECTION } from '../../render/palette';
import { DEG } from '../../util/math';
import type { LevelDefinition } from '../types';
import { distanceToSegment, overlaps, Polyline, rayIntoRect, rectToSegment, type Point, type Rect } from './geometry2d';

/** Everything that stands on a decorative roof (plant rooms, tanks, masts) stays below this. */
const ROOF_CLUTTER = 5;
/** No decorative building comes closer than this to a building of the course. */
const ALLEY = 9;
/** Closer than this to a walkable roof, a decorative roof has to be clearly out of reach below it. */
const REACHABLE = 13;
const OUT_OF_REACH = 14;
/** Around the running line nothing may rise above the runner's feet. */
const FLIGHT_CORRIDOR = 16;
/** The tallest neighbours can shade the route from this far away. */
const SHADOW_REACH = 130;
/** Half width of the open view from the start roof to the clock tower. */
const AXIS_HALF_WIDTH = 24;
const AXIS_CEILING = 72;
/** Buildings behind the clock tower stay below its waist, so that it stands against the sky. */
const BACKDROP_CEILING = 52;

const SUN_FLAT = Math.hypot(SUN_DIRECTION.x, SUN_DIRECTION.z);
const TO_SUN: Point = { x: SUN_DIRECTION.x / SUN_FLAT, z: SUN_DIRECTION.z / SUN_FLAT };
const SUN_SLOPE = SUN_DIRECTION.y / SUN_FLAT;

/** Horizontal shift of a shadow per metre of height. */
export const SHADOW_SHIFT: Point = { x: -TO_SUN.x / SUN_SLOPE, z: -TO_SUN.z / SUN_SLOPE };

interface Sightline {
  from: Point;
  /** Half opening angle of the sector behind the clock tower that is kept low. */
  spread: number;
}

/** Answers one question for the city plan: how high may a building on this footprint be? */
export class Clearance {
  readonly route: Polyline;
  private readonly roofs: (Rect & { height: number })[];
  private readonly sunSamples: (Point & { y: number })[] = [];
  private readonly tower: Point;
  private readonly start: Point;
  private readonly sightlines: Sightline[];

  constructor(private readonly level: LevelDefinition) {
    const { path } = level;
    this.route = new Polyline(path);
    this.tower = level.clockTower;
    this.start = path[0];
    this.roofs = level.pieces.filter((p) => p.kind === 'building').map((p) => ({ ...p, height: p.h }));
    const finalStraight = this.route.at(this.route.length - 90);
    this.sightlines = [
      { from: this.start, spread: 7 * DEG },
      { from: finalStraight, spread: 15 * DEG },
    ];
    for (let s = 0; s <= this.route.length; s += 6) {
      const y = this.routeHeight(this.route.at(s));
      for (const side of [-7, 0, 7]) this.sunSamples.push({ ...this.route.at(s, side), y });
    }
  }

  /** Height of the running line at the point of the route that is closest to `p`. */
  routeHeight(p: Point): number {
    const { path } = this.level;
    let best = Infinity;
    let height = path[0].y;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      const distance = distanceToSegment(p, a, b);
      if (distance >= best) continue;
      best = distance;
      const da = Math.hypot(p.x - a.x, p.z - a.z);
      const db = Math.hypot(p.x - b.x, p.z - b.z);
      height = a.y + (b.y - a.y) * (da / (da + db || 1));
    }
    return height;
  }

  /** Highest allowed roof for a footprint. 0 means that nothing may stand there. */
  ceiling(rect: Rect): number {
    let limit = Infinity;
    if (this.isBackdrop(rect)) limit = BACKDROP_CEILING;
    if (rectToSegment(rect, this.start, this.level.clockTower) < AXIS_HALF_WIDTH) limit = Math.min(limit, AXIS_CEILING);
    // Everything below only concerns the surroundings of the course.
    if (this.route.distanceTo(rect) > SHADOW_REACH + Math.hypot(rect.w, rect.d) / 2) return limit;
    for (const roof of this.roofs) {
      if (overlaps(rect, roof, ALLEY)) return 0;
      if (overlaps(rect, roof, REACHABLE)) limit = Math.min(limit, roof.height - OUT_OF_REACH);
    }
    const { path } = this.level;
    for (let i = 1; i < path.length; i++) {
      if (rectToSegment(rect, path[i - 1], path[i]) < FLIGHT_CORRIDOR) {
        limit = Math.min(limit, Math.min(path[i - 1].y, path[i].y) - OUT_OF_REACH);
      }
    }
    // The course is a sunny place: no neighbour throws its shadow on the running line.
    for (const sample of this.sunSamples) {
      const distance = rayIntoRect(rect, sample, TO_SUN, SHADOW_REACH);
      if (distance !== null) limit = Math.min(limit, sample.y + distance * SUN_SLOPE - ROOF_CLUTTER);
    }
    return limit;
  }

  private isBackdrop(p: Point): boolean {
    return this.sightlines.some(({ from, spread }) => {
      const toTower = Math.hypot(this.tower.x - from.x, this.tower.z - from.z);
      const distance = Math.hypot(p.x - from.x, p.z - from.z);
      if (distance < toTower) return false;
      const dot = (p.x - from.x) * (this.tower.x - from.x) + (p.z - from.z) * (this.tower.z - from.z);
      return Math.acos(Math.min(1, dot / (toTower * distance))) < spread;
    });
  }
}
