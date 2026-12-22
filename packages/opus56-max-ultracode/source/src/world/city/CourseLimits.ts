import { SUN_DIRECTION } from '../../render/atmosphere';
import type { Level } from '../Level';
import type { Zipline } from '../Zipline';
import { gapBetween, overlaps, plot, type Plot } from './plot';

/** No building stands closer than this to one on the course. */
export const CLEARANCE = 7;
/** How far a runner can fly sideways off a roof before the fall fades out. */
const FALL_REACH = 17;
/** Within that reach, roofs stay this far below the course, so nobody drops through one. */
const FALL_DEPTH = 21;
/** The same two numbers for somebody letting go of the cable. */
const CABLE_REACH = 12;
const CABLE_FLOOR = -28.5;
/** Eye height used for sight lines: a little lower than a runner standing still. */
const EYE = 1.5;
/** Room left between the lowest sight line and the tallest thing under it. */
const SIGHT_MARGIN = 1.2;
/** Behind the mast, rooftops may rise this much per metre of distance. */
const BACKDROP_SLOPE = 0.012;

interface Roof {
  plot: Plot;
  top: number;
}

/** What the course asks of the city around it: room to run, fall and fly, sunlight, and a view of the finish. */
export class CourseLimits {
  /** Every building on the course, in running order. */
  readonly roofs: readonly Roof[];
  /** The ground the course covers. Nobody ever looks at the city from outside it. */
  readonly extent: Plot;
  private readonly cables: readonly Zipline[];
  private readonly lookouts: readonly Roof[];
  private readonly landmark: { x: number; y: number; z: number };

  constructor(level: Level) {
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.05;
    this.roofs = level.site.footprints.map(({ minX, maxX, minZ, maxZ }) => ({
      plot: plot(minX, maxX, minZ, maxZ),
      top: Math.max(...level.site.collision.solids
        .filter((s) => near(s.minX, minX) && near(s.maxX, maxX) && near(s.minZ, minZ) && near(s.maxZ, maxZ))
        .map((s) => s.top)),
    }));
    const plots = this.roofs.map((roof) => roof.plot);
    this.extent = plot(
      Math.min(...plots.map((p) => p.x0)), Math.max(...plots.map((p) => p.x1)),
      Math.min(...plots.map((p) => p.z0)), Math.max(...plots.map((p) => p.z1)),
    );
    this.cables = level.ziplines;
    this.landmark = level.landmark;
    // The mast is there to be seen from the first roof and from the vents.
    this.lookouts = [level.sections.start, level.sections.vents].map((section) => {
      const { x, z } = section.at(0, 10);
      return this.roofs.find(({ plot: p }) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)!;
    });
  }

  /** How far a plot is from the nearest building or cable on the course. */
  distance(p: Plot): number {
    let nearest = Infinity;
    for (const roof of this.roofs) nearest = Math.min(nearest, gapBetween(p, roof.plot));
    return Math.min(nearest, this.cableGap(p));
  }

  /** Height of the course at its nearest point. */
  levelNear(p: Plot): number {
    let nearest = Infinity;
    let top = 0;
    for (const roof of this.roofs) {
      const gap = gapBetween(p, roof.plot);
      if (gap >= nearest) continue;
      nearest = gap;
      top = roof.top;
    }
    return top;
  }

  isTooClose(p: Plot, margin = CLEARANCE): boolean {
    return this.roofs.some((roof) => overlaps(p, roof.plot, margin));
  }

  /** The tallest anything on this plot may stand, everything on its roof included. */
  ceiling(p: Plot): number {
    let limit = Infinity;
    for (const roof of this.roofs) {
      if (gapBetween(p, roof.plot) < FALL_REACH) limit = Math.min(limit, roof.top - FALL_DEPTH);
    }
    if (this.cableGap(p) < CABLE_REACH) limit = Math.min(limit, CABLE_FLOOR);
    return Math.min(limit, this.sightLimit(p), this.shadeLimit(p));
  }

  /** Distance on the ground to the nearest cable. */
  private cableGap(p: Plot): number {
    let nearest = Infinity;
    for (const { ax, az, bx, bz, length } of this.cables) {
      const steps = Math.ceil(length / 2);
      for (let i = 0; i <= steps; i++) {
        const x = ax + ((bx - ax) * i) / steps;
        const z = az + ((bz - az) * i) / steps;
        nearest = Math.min(nearest, gapBetween(p, plot(x, x, z, z)));
      }
    }
    return nearest;
  }

  /** Keeps the view from the lookout roofs to the mast open, and the sky behind it clear. */
  private sightLimit(p: Plot): number {
    const { landmark } = this;
    const bearings = (from: { x: number; z: number }, area: Plot): [number, number] => {
      const angles = [[area.x0, area.z0], [area.x1, area.z0], [area.x0, area.z1], [area.x1, area.z1]]
        .map(([x, z]) => Math.atan2(z! - from.z, from.x - x!));
      return [Math.min(...angles), Math.max(...angles)];
    };
    let limit = Infinity;
    for (const { plot: eyes } of this.lookouts) {
      const reach = Math.hypot(
        Math.max(landmark.x - eyes.x0, landmark.x - eyes.x1), Math.max(eyes.z1 - landmark.z, eyes.z0 - landmark.z),
      );
      const distance = gapBetween(p, plot(landmark.x, landmark.x, landmark.z, landmark.z));
      if (p.x0 < landmark.x && distance < reach) {
        const [from, to] = bearings(landmark, eyes);
        const [a, b] = bearings(landmark, plot(p.x0, Math.min(p.x1, landmark.x - 1), p.z0, p.z1));
        if (a < to + 0.012 && b > from - 0.012) {
          limit = Math.min(limit, EYE + (1 - distance / reach) * (landmark.y + 2 - EYE) - SIGHT_MARGIN);
        }
      }
      // Past the mast, the same wedge continues as its backdrop.
      const eye = { x: (eyes.x0 + eyes.x1) / 2, z: (eyes.z0 + eyes.z1) / 2 };
      const heading = Math.atan2(landmark.x - eye.x, eye.z - landmark.z);
      const middle = { x: (p.x0 + p.x1) / 2 - eye.x, z: eye.z - (p.z0 + p.z1) / 2 };
      const range = Math.hypot(middle.x, middle.z);
      const off = Math.abs(Math.atan2(middle.x, middle.z) - heading);
      if (off < 0.16 && range > Math.hypot(landmark.x - eye.x, landmark.z - eye.z)) {
        limit = Math.min(limit, EYE + range * BACKDROP_SLOPE);
      }
    }
    return limit;
  }

  /** Low enough that its shadow falls short of every roof the runner uses. */
  private shadeLimit(p: Plot): number {
    // Where the tip of a shadow lands, per metre of height.
    const sx = -SUN_DIRECTION.x / SUN_DIRECTION.y;
    const sz = -SUN_DIRECTION.z / SUN_DIRECTION.y;
    let limit = Infinity;
    for (const { plot: roof, top } of this.roofs) {
      // Slide the plot along the shadow until it meets the roof, one axis at a time.
      let from = 0;
      let to = Infinity;
      for (const [near, far, a, b, speed] of [
        [roof.x0, roof.x1, p.x0, p.x1, sx], [roof.z0, roof.z1, p.z0, p.z1, sz],
      ] as const) {
        const times = [(near - b) / speed, (far - a) / speed];
        from = Math.max(from, Math.min(...times));
        to = Math.min(to, Math.max(...times));
      }
      if (from < to) limit = Math.min(limit, top + from);
    }
    return limit;
  }
}
