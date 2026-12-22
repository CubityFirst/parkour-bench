/**
 * The intended route against the level geometry: every leg is walkable, every jump respects
 * the design margins, every slide passage and wall-run wall is really there.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { buildLevel } from '../../src/world/Level';
import { ColliderFlags } from '../../src/world/types';
import { ROUTE_LEGS, legLength, routeLength } from '../support/RouteGuide';
import type { RouteLeg } from '../support/RouteGuide';
import {
  BODY_RADIUS,
  EPS,
  SLIDE_HEIGHT,
  STAND_HEIGHT,
  STEP_HEIGHT,
  bodyBox,
  canStandAt,
  collectSolids,
  firstOverlap,
  floorAtPoint,
  floorUnder,
  isRunnable,
  jumpReach,
  legDirection,
  overlaps,
  partBox,
  sampleLeg,
} from './levelGeometry';
import type { Solid } from './levelGeometry';

const level = buildLevel();
const solids = collectSolids(level);

// --- design margins (fairness for human players) ---
const JUMP_SHARE_OF_REACH = 0.8;
const MAX_FLAT_JUMP = 4.6;
const LANDING_ZONE_LENGTH = 6;
const LANDING_ZONE_WIDTH = 4;
const WALL_RUN_GAP_MAX = 13.5;
/**
 * The longest jump the movement allows (full flow, the last moment of coyote time, a mantle at
 * the far edge) crosses about 11.3 m, and 12.4 m with a slide boost carried into it:
 * tests/route/fairness.test.ts measures both on the real controller.
 */
const UNJUMPABLE_GAP = 12.6;
/** The wall run alone (leaving out the leap onto the wall and the fall off it) spans the gap with this much to spare. */
const WALL_RUN_SPARE = 1;
const SLIDE_CLEARANCE_MIN = 1.1;
const SLIDE_CLEARANCE_MAX = 1.25;
const SLIDE_PASSAGE_MAX_DEPTH = 5;
const SLIDE_RUN_UP = 8;
const MAX_CLIMB = 2.6;

const legsOf = (...moves: RouteLeg['move'][]): RouteLeg[] => ROUTE_LEGS.filter((leg) => moves.includes(leg.move));
const previousLeg = (leg: RouteLeg): RouteLeg => ROUTE_LEGS[ROUTE_LEGS.indexOf(leg) - 1];
const nextLeg = (leg: RouteLeg): RouteLeg => ROUTE_LEGS[ROUTE_LEGS.indexOf(leg) + 1];

/** Length of the stretch of a leg that has no floor within reach below it (the gap it crosses). */
function gapLength(leg: RouteLeg): number {
  const lowest = Math.min(leg.from[1], leg.to[1]);
  const highest = Math.max(leg.from[1], leg.to[1]);
  const samples = sampleLeg(leg, 0.05);
  let open = 0;
  for (let i = 1; i < samples.length; i++) {
    const [x, , z] = samples[i];
    const floor = floorAtPoint(solids, x, z, highest + 0.5);
    if (floor === null || floor < lowest - 3) open += Math.hypot(x - samples[i - 1][0], z - samples[i - 1][2]);
  }
  return open;
}

/** Lowest collider underside above the floor at (x, z), within standing height. Null when the head is free. */
function ceilingAbove(x: number, z: number, floorY: number): number | null {
  let ceiling: number | null = null;
  for (const solid of solids) {
    if (solid.minY < floorY + 0.05 || solid.minY >= floorY + STAND_HEIGHT) continue;
    if (x + BODY_RADIUS <= solid.minX || x - BODY_RADIUS >= solid.maxX || z + BODY_RADIUS <= solid.minZ || z - BODY_RADIUS >= solid.maxZ) continue;
    if (ceiling === null || solid.minY < ceiling) ceiling = solid.minY;
  }
  return ceiling;
}

/** The wall a wall-run leg uses at one point of its path: a runnable face on the given side, close enough to touch. */
function wallBeside(x: number, y: number, z: number, sideX: number, sideZ: number): { solid: Solid; plane: number } | null {
  const reach = BODY_RADIUS + PLAYER.wallRunProbe + 0.25;
  for (const solid of solids) {
    if (!isRunnable(solid)) continue;
    // The wall has to cover the body from just above the feet up to well above the head (the run arcs upward).
    if (solid.minY > y + 0.3 || solid.maxY < y + PLAYER.wallRunMinHeight + 2.2) continue;
    if (sideX !== 0) {
      if (z < solid.minZ || z > solid.maxZ) continue;
      const plane = sideX > 0 ? solid.minX : solid.maxX;
      const distance = (plane - x) * sideX;
      if (distance >= BODY_RADIUS - 1e-6 && distance <= reach) return { solid, plane };
    } else {
      if (x < solid.minX || x > solid.maxX) continue;
      const plane = sideZ > 0 ? solid.minZ : solid.maxZ;
      const distance = (plane - z) * sideZ;
      if (distance >= BODY_RADIUS - 1e-6 && distance <= reach) return { solid, plane };
    }
  }
  return null;
}

describe('route guide: shape of the route', () => {
  it('is one continuous line through sections 1 to 7', () => {
    expect(ROUTE_LEGS.length).toBeGreaterThan(30);
    expect(new Set(ROUTE_LEGS.map((leg) => leg.name)).size).toBe(ROUTE_LEGS.length);
    for (let i = 1; i < ROUTE_LEGS.length; i++) {
      expect(ROUTE_LEGS[i].from, ROUTE_LEGS[i].name).toEqual(ROUTE_LEGS[i - 1].to);
      expect(ROUTE_LEGS[i].section, ROUTE_LEGS[i].name).toBeGreaterThanOrEqual(ROUTE_LEGS[i - 1].section);
      expect(ROUTE_LEGS[i].section - ROUTE_LEGS[i - 1].section, ROUTE_LEGS[i].name).toBeLessThanOrEqual(1);
    }
    expect(ROUTE_LEGS[0].section).toBe(1);
    expect(ROUTE_LEGS[ROUTE_LEGS.length - 1].section).toBe(7);
    for (const leg of ROUTE_LEGS) {
      expect(legLength(leg), leg.name).toBeGreaterThan(0.5);
      expect(leg.notes.length, leg.name).toBeGreaterThan(10);
    }
  });

  it('starts at the spawn point', () => {
    expect(ROUTE_LEGS[0].from).toEqual([level.spawn.x, level.spawn.y, level.spawn.z]);
  });

  it('is 600..660 m long', () => {
    // Long enough that a flawless run takes more than a minute (tests/route/route.test.ts).
    expect(routeLength()).toBeGreaterThanOrEqual(600);
    expect(routeLength()).toBeLessThanOrEqual(660);
  });

  it('changes direction at least three times', () => {
    // Count turns of 60 degrees or more between the long straights of the route.
    const headings = ROUTE_LEGS.filter((leg) => legLength(leg) >= 6).map((leg) => {
      const direction = legDirection(leg);
      return Math.atan2(direction.z, direction.x);
    });
    let turns = 0;
    let reference = headings[0];
    for (const heading of headings) {
      const delta = Math.abs(Math.atan2(Math.sin(heading - reference), Math.cos(heading - reference)));
      if (delta >= Math.PI / 3) {
        turns++;
        reference = heading;
      }
    }
    expect(turns).toBeGreaterThanOrEqual(3);
  });

  it('uses every move the level is meant to teach, in every section it is meant for', () => {
    const movesIn = (section: number): Set<string> => new Set(ROUTE_LEGS.filter((leg) => leg.section === section).map((leg) => leg.move));
    expect([...movesIn(1)]).toEqual(expect.arrayContaining(['run', 'sprint', 'vault', 'slide', 'jump']));
    expect(ROUTE_LEGS.filter((leg) => leg.section === 2 && leg.move === 'jump').length).toBeGreaterThanOrEqual(3);
    expect([...movesIn(2)]).toContain('climb');
    expect(ROUTE_LEGS.filter((leg) => leg.section === 3 && leg.move === 'slide').length).toBeGreaterThanOrEqual(4);
    expect([...movesIn(4)]).toContain('wallrun-left');
    expect([...movesIn(5)]).toEqual(expect.arrayContaining(['sprint', 'jump', 'vault', 'wallrun-right', 'slide']));
    expect([...movesIn(6)]).toEqual(expect.arrayContaining(['sprint', 'vault', 'jump', 'climb']));
    expect(ROUTE_LEGS.filter((leg) => leg.section === 7 && leg.move === 'jump').length).toBeGreaterThanOrEqual(5);
  });

  it('crosses two narrow bridges, the second the longer one', () => {
    // A bridge leg: a straight sprint with nothing to stand on a body's width to either side of the deck.
    const bridges = legsOf('sprint').filter((leg) => {
      const direction = legDirection(leg);
      return sampleLeg(leg, 0.5)
        .slice(1, -1)
        .every(([x, y, z]) => [-1.5, 1.5].every((side) => floorAtPoint(solids, x - direction.z * side, z + direction.x * side, y + 0.5) === null));
    });
    expect(bridges.map((leg) => leg.name)).toEqual(['bridge', 'long-bridge']);
    const [first, second] = bridges;
    expect(legLength(first)).toBeGreaterThanOrEqual(8);
    expect(legLength(second)).toBeGreaterThanOrEqual(1.5 * legLength(first));
    expect(second.section).toBeGreaterThan(first.section);
    for (const leg of bridges) {
      // Narrow, but never a tightrope: between 1.8 and 2.4 m of deck under the line.
      const direction = legDirection(leg);
      const [x, y, z] = sampleLeg(leg, 0.5)[2];
      let width = 0;
      for (let side = -3; side <= 3; side += 0.05) {
        if (floorAtPoint(solids, x - direction.z * side, z + direction.x * side, y + 0.5) !== null) width += 0.05;
      }
      expect(width, leg.name).toBeGreaterThanOrEqual(1.8);
      expect(width, leg.name).toBeLessThanOrEqual(2.4);
      // Entered and left in a straight line: the legs before and after run the same way.
      for (const neighbour of [previousLeg(leg), nextLeg(leg)]) {
        expect(neighbour.move, `${leg.name} / ${neighbour.name}`).toBe('sprint');
        const other = legDirection(neighbour);
        expect(other.x * direction.x + other.z * direction.z, `${leg.name} / ${neighbour.name}`).toBeGreaterThan(0.999);
      }
    }
  });
});

describe('route guide: the line is walkable', () => {
  it('puts every leg end on a collider top with standing room', () => {
    for (const leg of ROUTE_LEGS) {
      for (const point of [leg.from, leg.to]) {
        expect(canStandAt(solids, point[0], point[1], point[2]), `${leg.name} at ${point.join(', ')}`).toBe(true);
      }
    }
  });

  it('keeps the ground legs on continuous floor, free of obstacles, with no step above the step-up height', () => {
    for (const leg of legsOf('run', 'sprint')) {
      // Walk the leg the way the controller does: each sample may step up by at most the step height.
      let floor = leg.from[1];
      for (const [x, , z] of sampleLeg(leg, 0.05)) {
        const next = floorUnder(solids, x, z, floor + STEP_HEIGHT);
        expect(next, `${leg.name}: no floor at (${x.toFixed(2)}, ${z.toFixed(2)})`).not.toBeNull();
        if (next === null) break;
        expect(floor - next, `${leg.name}: drop at (${x.toFixed(2)}, ${z.toFixed(2)})`).toBeLessThanOrEqual(STEP_HEIGHT);
        floor = next;
        const hit = firstOverlap(solids, bodyBox(x, floor, z));
        expect(hit, `${leg.name}: blocked at (${x.toFixed(2)}, ${z.toFixed(2)}) by ${JSON.stringify(hit)}`).toBeNull();
      }
      expect(floor, `${leg.name}: ends at the wrong height`).toBeCloseTo(leg.to[1], 6);
    }
  });

  it('keeps half a metre of spare width either side of the racing line on flat ground', () => {
    for (const leg of legsOf('run', 'sprint')) {
      if (Math.abs(leg.to[1] - leg.from[1]) > 1e-6) continue;
      const direction = legDirection(leg);
      for (const [x, y, z] of sampleLeg(leg, 0.25)) {
        for (const side of [-0.5, 0.5]) {
          const sx = x - direction.z * side;
          const sz = z + direction.x * side;
          const hit = firstOverlap(solids, bodyBox(sx, y, sz));
          // The one thing the line is meant to hug is a wall-run wall.
          if (hit !== null && isRunnable(hit) && hit.maxY > y + 10) continue;
          expect(hit, `${leg.name}: tight at (${sx.toFixed(2)}, ${sz.toFixed(2)})`).toBeNull();
        }
      }
    }
  });
});

describe('route guide: jumps', () => {
  const jumps = legsOf('jump');

  it('has jumps to test', () => {
    expect(jumps.length).toBeGreaterThanOrEqual(10);
  });

  it('crosses a real gap on every jump leg', () => {
    for (const leg of jumps) {
      expect(gapLength(leg), leg.name).toBeGreaterThanOrEqual(2.5);
      // The leg starts on the very edge and ends just inside the landing edge.
      expect(legLength(leg) - gapLength(leg), leg.name).toBeLessThanOrEqual(0.45);
    }
  });

  it('never asks for more than 80 percent of the sprint-jump reach', () => {
    for (const leg of jumps) {
      const rise = leg.to[1] - leg.from[1];
      const required = legLength(leg);
      expect(required, `${leg.name}: ${required.toFixed(2)} m with a rise of ${rise} m`).toBeLessThanOrEqual(JUMP_SHARE_OF_REACH * jumpReach(rise) + 1e-9);
      if (rise >= 0) expect(gapLength(leg), leg.name).toBeLessThanOrEqual(MAX_FLAT_JUMP);
      // Never a blind climb: required jumps land level or lower.
      expect(rise, leg.name).toBeLessThanOrEqual(0);
    }
  });

  it('gives every take-off a flat, clean edge with no parapet or lip in the way', () => {
    for (const leg of jumps) {
      const direction = legDirection(leg);
      const [x, y, z] = leg.from;
      for (const lateral of [-2.4, -1.2, 0, 1.2, 2.4]) {
        for (let back = 0; back <= 3; back += 0.25) {
          const px = x - direction.x * back - direction.z * lateral;
          const pz = z - direction.z * back + direction.x * lateral;
          // Flat: the floor under the whole footprint is exactly the take-off height.
          expect(floorUnder(solids, px - direction.x * BODY_RADIUS, pz - direction.z * BODY_RADIUS, y + STEP_HEIGHT), `${leg.name}: lip near the take-off`).toBeCloseTo(y, 6);
          expect(firstOverlap(solids, bodyBox(px, y, pz)), `${leg.name}: take-off blocked at (${px.toFixed(2)}, ${pz.toFixed(2)})`).toBeNull();
        }
        // Nothing stands in the flight path just beyond the edge either.
        const ahead = bodyBox(x + direction.x * 0.9 - direction.z * lateral, y, z + direction.z * 0.9 + direction.x * lateral, STAND_HEIGHT + 1.4);
        expect(firstOverlap(solids, ahead), `${leg.name}: something beyond the edge`).toBeNull();
      }
    }
  });

  it('lands every jump and wall run on a zone at least 6 m long and 4 m wide', () => {
    for (const leg of legsOf('jump', 'wallrun-left', 'wallrun-right')) {
      const direction = legDirection(leg);
      const [x, y, z] = leg.to;
      // A positive lateral moves to the right of travel. A wall run lands against its wall, so its
      // zone extends away from the wall instead of to both sides of the touchdown point.
      const halfWidth = LANDING_ZONE_WIDTH / 2 - BODY_RADIUS;
      const fullWidth = LANDING_ZONE_WIDTH - 2 * BODY_RADIUS;
      const laterals =
        leg.move === 'jump'
          ? [-halfWidth, -halfWidth / 2, 0, halfWidth / 2, halfWidth]
          : [0, fullWidth / 3, (2 * fullWidth) / 3, fullWidth].map((offset) => (leg.move === 'wallrun-left' ? offset : -offset));
      for (let along = 0; along <= LANDING_ZONE_LENGTH - 2 * BODY_RADIUS + 1e-9; along += 0.2) {
        for (const lateral of laterals) {
          const px = x + direction.x * along - direction.z * lateral;
          const pz = z + direction.z * along + direction.x * lateral;
          expect(canStandAt(solids, px, y, pz), `${leg.name}: landing zone blocked at (${px.toFixed(2)}, ${pz.toFixed(2)})`).toBe(true);
        }
      }
    }
  });
});

describe('route guide: vaults and climbs', () => {
  it('puts a vaultable obstacle on every vault leg', () => {
    const vaults = legsOf('vault');
    expect(vaults.length).toBeGreaterThanOrEqual(3);
    for (const leg of vaults) {
      const floorY = leg.from[1];
      expect(leg.to[1], leg.name).toBe(floorY);
      let depth = 0;
      let top = -Infinity;
      const samples = sampleLeg(leg, 0.02);
      for (let i = 1; i < samples.length; i++) {
        const [x, , z] = samples[i];
        const surface = floorAtPoint(solids, x, z, floorY + PLAYER.vaultMaxHeight + 1);
        if (surface !== null && surface > floorY + 1e-6) {
          depth += Math.hypot(x - samples[i - 1][0], z - samples[i - 1][2]);
          top = Math.max(top, surface);
        }
      }
      expect(top - floorY, `${leg.name}: obstacle height`).toBeGreaterThanOrEqual(PLAYER.vaultMinHeight);
      expect(top - floorY, `${leg.name}: obstacle height`).toBeLessThanOrEqual(PLAYER.vaultMaxHeight);
      expect(depth, `${leg.name}: obstacle depth`).toBeGreaterThan(0.2);
      expect(depth, `${leg.name}: obstacle depth`).toBeLessThanOrEqual(PLAYER.vaultMaxDepth);
      // The obstacle cannot be walked around: it is part of a wall across the whole roof.
      const direction = legDirection(leg);
      const middleX = (leg.from[0] + leg.to[0]) / 2;
      const middleZ = (leg.from[2] + leg.to[2]) / 2;
      for (let lateral = -12; lateral <= 12; lateral += 0.2) {
        const px = middleX - direction.z * lateral;
        const pz = middleZ + direction.x * lateral;
        const floor = floorAtPoint(solids, px, pz, floorY + 1e-3);
        if (floor === null || Math.abs(floor - floorY) > 1e-3) continue;
        expect(firstOverlap(solids, bodyBox(px, floorY, pz)), `${leg.name}: way around at (${px.toFixed(2)}, ${pz.toFixed(2)})`).not.toBeNull();
      }
      // It starts within vault reach and the far side is free to land on.
      expect(canStandAt(solids, leg.to[0], leg.to[1], leg.to[2]), leg.name).toBe(true);
      // The vault is taken at speed: straight sprint before it.
      const before = previousLeg(leg);
      expect(before.move, leg.name).toBe('sprint');
      const beforeDirection = legDirection(before);
      expect(beforeDirection.x * direction.x + beforeDirection.z * direction.z, leg.name).toBeGreaterThan(0.999);
    }
  });

  it('dresses every vault block as a length of flanged duct: all of it teal, none of it solid', () => {
    // A vault block used to be one bare teal box. Standing at the 7 m one, the lower fifth of the
    // screen was a flat field of teal that looked unfinished. The box is still the solid, untouched;
    // over it lie sleeves of sheet between flanges, a few millimetres outside its faces.
    for (const leg of legsOf('vault')) {
      const floorY = leg.from[1];
      const middleX = (leg.from[0] + leg.to[0]) / 2;
      const middleZ = (leg.from[2] + leg.to[2]) / 2;
      const blocks = level.parts.filter((part) => part.collide && part.mat === 'accent' && Math.abs(part.x - middleX) < part.sx / 2 && Math.abs(part.z - middleZ) < part.sz / 2);
      expect(blocks, leg.name).toHaveLength(1);
      const block = partBox(blocks[0]);
      expect(block.minY, leg.name).toBeCloseTo(floorY, 6);
      // The block lies across the way: its length runs across the direction of travel.
      const lengthAlongX = legDirection(leg).x === 0;
      const start = lengthAlongX ? block.minX : block.minZ;
      const end = lengthAlongX ? block.maxX : block.maxZ;
      const grown = { minX: block.minX - 0.05, maxX: block.maxX + 0.05, minY: block.minY, maxY: block.maxY + 0.05, minZ: block.minZ - 0.05, maxZ: block.maxZ + 0.05 };
      const dress = level.parts
        .filter((part) => part !== blocks[0] && part.shape === 'box' && overlaps(partBox(part), grown))
        .filter((part) => Math.abs(part.x - blocks[0].x) < blocks[0].sx / 2 + 0.05 && Math.abs(part.z - blocks[0].z) < blocks[0].sz / 2 + 0.05 && part.y > floorY + 0.1)
        .map((part) => {
          const box = partBox(part);
          return { part, box, from: lengthAlongX ? box.minX : box.minZ, to: lengthAlongX ? box.maxX : box.maxZ, proud: box.maxY - block.maxY };
        });
      for (const piece of dress) {
        // Teal, visual only, and hugging the solid: to a body the block is as high and as deep as it was.
        expect(piece.part.mat, leg.name).toBe('accent');
        expect(piece.part.collide, leg.name).toBeUndefined();
        expect(piece.proud, leg.name).toBeGreaterThan(0.001);
        expect(piece.proud, leg.name).toBeLessThanOrEqual(0.03);
        for (const [inner, outer] of [
          [piece.box.minX, block.minX],
          [piece.box.minZ, block.minZ],
        ]) {
          expect(inner, leg.name).toBeGreaterThanOrEqual(outer - 0.03);
        }
        expect(piece.box.maxX, leg.name).toBeLessThanOrEqual(block.maxX + 0.03);
        expect(piece.box.maxZ, leg.name).toBeLessThanOrEqual(block.maxZ + 0.03);
      }
      const flanges = dress.filter((piece) => piece.proud > 0.015).sort((a, b) => a.from - b.from);
      const sleeves = dress.filter((piece) => piece.proud <= 0.015).sort((a, b) => a.from - b.from);
      expect(flanges.length, leg.name).toBeGreaterThanOrEqual(3);
      expect(sleeves, leg.name).toHaveLength(flanges.length - 1);
      // A flange at either end and one at least every metre and a half between.
      expect(flanges[0].from, leg.name).toBeCloseTo(start, 6);
      expect(flanges[flanges.length - 1].to, leg.name).toBeCloseTo(end, 6);
      for (let i = 0; i < sleeves.length; i++) {
        expect(flanges[i + 1].from - flanges[i].to, leg.name).toBeLessThanOrEqual(1.5);
        // Each sleeve fills the stretch between two flanges exactly: the bare box shows nowhere.
        expect(sleeves[i].from, leg.name).toBeCloseTo(flanges[i].to, 6);
        expect(sleeves[i].to, leg.name).toBeCloseTo(flanges[i + 1].from, 6);
        // And is a shade apart from the next one, but only a shade: it is one colour, the Wayline's.
        if (i > 0) {
          const step = (sleeves[i].part.tint?.[0] ?? 1) / (sleeves[i - 1].part.tint?.[0] ?? 1);
          expect(Math.abs(step - 1), leg.name).toBeGreaterThanOrEqual(0.05);
          expect(Math.abs(step - 1), leg.name).toBeLessThanOrEqual(0.35);
        }
      }
    }
  });

  it('keeps every required climb within mantle reach of a jump', () => {
    const climbs = legsOf('climb');
    expect(climbs.length).toBeGreaterThanOrEqual(1);
    for (const leg of climbs) {
      const rise = leg.to[1] - leg.from[1];
      expect(rise, leg.name).toBeGreaterThan(PLAYER.vaultMaxHeight);
      expect(rise, leg.name).toBeLessThanOrEqual(MAX_CLIMB);
      // The ledge is a plain wall face between the two points, with standing room on top.
      const direction = legDirection(leg);
      let wallAt: number | null = null;
      const samples = sampleLeg(leg, 0.02);
      for (let i = 0; i < samples.length && wallAt === null; i++) {
        const [x, , z] = samples[i];
        if (firstOverlap(solids, bodyBox(x + direction.x * BODY_RADIUS, leg.from[1], z + direction.z * BODY_RADIUS, 0.5)) !== null) wallAt = i;
      }
      expect(wallAt, `${leg.name}: no wall to climb`).not.toBeNull();
      for (const lateral of [-1.5, 0, 1.5]) {
        const px = leg.to[0] - direction.z * lateral;
        const pz = leg.to[2] + direction.x * lateral;
        expect(canStandAt(solids, px, leg.to[1], pz), `${leg.name}: no room on the ledge`).toBe(true);
      }
    }
  });
});

describe('route guide: slide passages', () => {
  const slides = legsOf('slide');

  it('has the six slide passages of the design', () => {
    expect(slides).toHaveLength(6);
  });

  it('gives every passage 1.1..1.25 m of clearance over at most 5 m, on flat floor', () => {
    for (const leg of slides) {
      const floorY = leg.from[1];
      expect(leg.to[1], leg.name).toBe(floorY);
      let depth = 0;
      let lowest = Infinity;
      const samples = sampleLeg(leg, 0.02);
      for (let i = 1; i < samples.length; i++) {
        const [x, , z] = samples[i];
        expect(floorUnder(solids, x, z, floorY + STEP_HEIGHT), leg.name).toBeCloseTo(floorY, 6);
        // A sliding body fits everywhere along the leg.
        expect(firstOverlap(solids, bodyBox(x, floorY, z, SLIDE_HEIGHT)), `${leg.name}: slide blocked at (${x.toFixed(2)}, ${z.toFixed(2)})`).toBeNull();
        const ceiling = ceilingAbove(x, z, floorY);
        if (ceiling !== null) {
          depth += Math.hypot(x - samples[i - 1][0], z - samples[i - 1][2]);
          lowest = Math.min(lowest, ceiling - floorY);
        }
      }
      expect(lowest, `${leg.name}: clearance`).toBeGreaterThanOrEqual(SLIDE_CLEARANCE_MIN);
      expect(lowest, `${leg.name}: clearance`).toBeLessThanOrEqual(SLIDE_CLEARANCE_MAX);
      // The body is 0.6 m long, so the measured stretch is the trunk depth plus 0.6 m.
      expect(depth - 2 * BODY_RADIUS, `${leg.name}: depth`).toBeGreaterThanOrEqual(1);
      expect(depth - 2 * BODY_RADIUS, `${leg.name}: depth`).toBeLessThanOrEqual(SLIDE_PASSAGE_MAX_DEPTH);
      // Both ends of the leg are in the open: the slide starts and ends with standing room.
      expect(ceilingAbove(leg.from[0], leg.from[2], floorY), leg.name).toBeNull();
      expect(ceilingAbove(leg.to[0], leg.to[2], floorY), leg.name).toBeNull();
    }
  });

  it('blocks a standing body across the whole roof: the only way through is the slide', () => {
    for (const leg of slides) {
      const floorY = leg.from[1];
      const direction = legDirection(leg);
      const middleX = (leg.from[0] + leg.to[0]) / 2;
      const middleZ = (leg.from[2] + leg.to[2]) / 2;
      let slideWidth = 0;
      for (let lateral = -30; lateral <= 30; lateral += 0.1) {
        const px = middleX - direction.z * lateral;
        const pz = middleZ + direction.x * lateral;
        const floor = floorAtPoint(solids, px, pz, floorY + 1e-3);
        if (floor === null || Math.abs(floor - floorY) > 1e-3) continue;
        expect(firstOverlap(solids, bodyBox(px, floorY, pz)), `${leg.name}: a standing body passes at (${px.toFixed(2)}, ${pz.toFixed(2)})`).not.toBeNull();
        if (firstOverlap(solids, bodyBox(px, floorY, pz, SLIDE_HEIGHT)) === null) slideWidth += 0.1;
      }
      // The opening is comfortably wide, and there is exactly one of it.
      expect(slideWidth, leg.name).toBeGreaterThanOrEqual(3);
      expect(slideWidth, leg.name).toBeLessThanOrEqual(5.2);
    }
  });

  it('leaves no nook beside the opening: wherever a crouched body fits against a trunk, a standing one fits too', () => {
    // The housings used to stand 0.18 m inside the trunk's long faces. A slide into a housing ended
    // under that lip: crouched, with no room to stand up, facing a dark wall, and with forward, jump,
    // slide and E all dead. Outside the opening nothing beside a trunk may hold a body down.
    let probed = 0;
    for (const leg of slides) {
      const floorY = leg.from[1];
      const alongX = legDirection(leg).x !== 0;
      const middleX = (leg.from[0] + leg.to[0]) / 2;
      const middleZ = (leg.from[2] + leg.to[2]) / 2;
      const trunk = solids.find(
        (solid) => solid.minY > floorY + 1 && solid.minY < floorY + STAND_HEIGHT && middleX > solid.minX && middleX < solid.maxX && middleZ > solid.minZ && middleZ < solid.maxZ,
      )!;
      const low = alongX ? trunk.minX : trunk.minZ;
      const high = alongX ? trunk.maxX : trunk.maxZ;
      const acrossMin = alongX ? trunk.minZ : trunk.minX;
      const acrossMax = alongX ? trunk.maxZ : trunk.maxX;
      /** Whether a body of the given height fits with its feet on the roof at a point given along and across the travel axis. */
      const fits = (along: number, across: number, height: number): boolean =>
        firstOverlap(solids, alongX ? bodyBox(along, floorY, across, height) : bodyBox(across, floorY, along, height)) === null;
      for (let across = acrossMin; across <= acrossMax + EPS; across += 0.1) {
        // Where a sliding body passes under the middle of the trunk is the opening itself.
        if (fits((low + high) / 2, across, SLIDE_HEIGHT)) continue;
        for (const [face, outward] of [
          [low, -1],
          [high, 1],
        ]) {
          // From the middle of the trunk out to a body's width in front of the face.
          for (let off = -(high - low) / 2; off <= 2 * BODY_RADIUS + EPS; off += 0.02) {
            const along = face + outward * off;
            probed++;
            if (!fits(along, across, SLIDE_HEIGHT)) continue;
            const where = alongX ? `(${along.toFixed(2)}, ${across.toFixed(2)})` : `(${across.toFixed(2)}, ${along.toFixed(2)})`;
            expect(fits(along, across, STAND_HEIGHT), `${leg.name}: a crouched body fits at ${where} and a standing one does not`).toBe(true);
          }
        }
      }
    }
    // Both faces of all six trunks, across the whole roof.
    expect(probed).toBeGreaterThan(50000);
  });

  it('keeps the teal at the mouth: the underside of a trunk is sheet metal, not a ceiling of teal', () => {
    // The whole underside of every opening used to be one teal plate. Looking up in a slide, 75 to
    // 95 % of the screen was a flat teal field. Teal marks where to go in: the leading edge and a lip
    // behind it, and a slim lip at the far edge for the way back.
    for (const leg of slides) {
      const floorY = leg.from[1];
      const direction = legDirection(leg);
      const alongX = direction.x !== 0;
      const heading = alongX ? direction.x : direction.z;
      const middleX = (leg.from[0] + leg.to[0]) / 2;
      const middleZ = (leg.from[2] + leg.to[2]) / 2;
      const trunk = solids.find(
        (solid) => solid.minY > floorY + 1 && solid.minY < floorY + STAND_HEIGHT && middleX > solid.minX && middleX < solid.maxX && middleZ > solid.minZ && middleZ < solid.maxZ,
      )!;
      const low = alongX ? trunk.minX : trunk.minZ;
      const high = alongX ? trunk.maxX : trunk.maxZ;
      const mouth = heading > 0 ? low : high;
      const farEdge = heading > 0 ? high : low;
      // The opening: where a sliding body passes under the middle of the trunk, plus the body's own width.
      let openMin = Infinity;
      let openMax = -Infinity;
      for (let across = alongX ? trunk.minZ : trunk.minX; across <= (alongX ? trunk.maxZ : trunk.maxX); across += 0.05) {
        const body = alongX ? bodyBox((low + high) / 2, floorY, across, SLIDE_HEIGHT) : bodyBox(across, floorY, (low + high) / 2, SLIDE_HEIGHT);
        if (firstOverlap(solids, body) !== null) continue;
        openMin = Math.min(openMin, across - BODY_RADIUS);
        openMax = Math.max(openMax, across + BODY_RADIUS);
      }
      const openWidth = openMax - openMin;
      expect(openWidth, leg.name).toBeGreaterThan(3);
      const teal = level.parts
        .filter((part) => part.mat === 'accent' && part.shape === 'box')
        .map((part) => {
          const box = partBox(part);
          return { box, from: alongX ? box.minX : box.minZ, to: alongX ? box.maxX : box.maxZ, acrossFrom: alongX ? box.minZ : box.minX, acrossTo: alongX ? box.maxZ : box.maxX };
        })
        .filter((piece) => piece.acrossFrom > openMin - 0.2 && piece.acrossTo < openMax + 0.2 && piece.to > low - 0.1 && piece.from < high + 0.1);
      // Hanging from the underside: what a slide passes under.
      const under = teal.filter((piece) => Math.abs(piece.box.maxY - trunk.minY) < 1e-6);
      const tealUnder = under.reduce((sum, piece) => sum + (Math.min(piece.to, high) - Math.max(piece.from, low)) * (piece.acrossTo - piece.acrossFrom), 0);
      expect(tealUnder / (openWidth * (high - low)), `${leg.name}: share of the underside that is teal`).toBeLessThan(0.25);
      // The mouth: a strip on the leading face, a lip under the leading edge, both as wide as the opening.
      const wide = (piece: { acrossFrom: number; acrossTo: number }): boolean => piece.acrossTo - piece.acrossFrom > 0.9 * openWidth;
      const strip = teal.filter((piece) => wide(piece) && piece.box.minY >= trunk.minY - 1e-6 && piece.box.maxY - piece.box.minY >= 0.1 && (heading > 0 ? piece.to <= mouth + 1e-6 : piece.from >= mouth - 1e-6));
      expect(strip, `${leg.name}: teal strip on the leading face`).toHaveLength(1);
      const lips = under.filter((piece) => wide(piece) && Math.min(Math.abs(piece.from - mouth), Math.abs(piece.to - mouth)) < 0.05 && piece.to - piece.from >= 0.2);
      expect(lips, `${leg.name}: teal lip behind the leading edge`).toHaveLength(1);
      const farLips = under.filter((piece) => wide(piece) && Math.min(Math.abs(piece.from - farEdge), Math.abs(piece.to - farEdge)) < 0.05 && piece.to - piece.from >= 0.05);
      expect(farLips, `${leg.name}: teal lip at the far edge`).toHaveLength(1);
      // Nothing under the trunk hangs lower than the old plate did: the slide clearance to the eye is unchanged.
      for (const part of level.parts) {
        const box = partBox(part);
        const insideOpening = (alongX ? box.minZ : box.minX) > openMin - 0.01 && (alongX ? box.maxZ : box.maxX) < openMax + 0.01 && (alongX ? box.maxX : box.maxZ) > low && (alongX ? box.minX : box.minZ) < high;
        if (insideOpening && box.maxY > floorY + 0.5 && box.minY < trunk.minY) expect(box.minY, leg.name).toBeGreaterThanOrEqual(trunk.minY - 0.02 - 1e-9);
      }
    }
  });

  it('cannot be climbed over: the trunk tops are out of reach or not ledges', () => {
    for (const leg of slides) {
      const floorY = leg.from[1];
      const middleX = (leg.from[0] + leg.to[0]) / 2;
      const middleZ = (leg.from[2] + leg.to[2]) / 2;
      const overhead = solids.filter(
        (solid) => solid.minY > floorY + 1 && solid.minY < floorY + STAND_HEIGHT && middleX > solid.minX && middleX < solid.maxX && middleZ > solid.minZ && middleZ < solid.maxZ,
      );
      expect(overhead.length, leg.name).toBeGreaterThan(0);
      for (const trunk of overhead) {
        const jumpAndGrab = PLAYER.jumpSpeed ** 2 / (2 * PLAYER.gravity) + PLAYER.mantleReach;
        const reachable = trunk.maxY - floorY <= jumpAndGrab;
        const noLedge = (trunk.flags & 2) !== 0;
        expect(!reachable || noLedge, leg.name).toBe(true);
      }
    }
  });

  it('has nothing before the trunk that lends the height to get on top of it', () => {
    // A jump peaks 1.36 m up and the body steps another 0.35 m onto what it meets. Whatever a
    // player can stand on within a jump of a trunk has to leave the trunk's top out of that
    // reach: the cap of an exhaust stack at 1.31 m was a way onto three trunks, and the stair
    // head on the vents roof (a ledge then, 3.06 m) a way onto a fourth.
    const jump = PLAYER.jumpSpeed ** 2 / (2 * PLAYER.gravity);
    /** Further than a jump carries from any top a climb can reach, at the fastest the movement allows. */
    const reach = 12;
    let checked = 0;
    for (const leg of slides) {
      const floorY = leg.from[1];
      const direction = legDirection(leg);
      const middleX = (leg.from[0] + leg.to[0]) / 2;
      const middleZ = (leg.from[2] + leg.to[2]) / 2;
      const trunk = solids.find(
        (solid) => solid.minY > floorY + 1 && solid.minY < floorY + STAND_HEIGHT && middleX > solid.minX && middleX < solid.maxX && middleZ > solid.minZ && middleZ < solid.maxZ,
      )!;
      /** Lower than this, a top lends too little: the floor's own 1.71 m and its height stay under the trunk top. */
      const lends = trunk.maxY - jump - STEP_HEIGHT;
      // The stretch of roof before the trunk, as wide as the trunk itself (it spans the roof).
      const alongX = direction.x !== 0;
      const near = alongX ? (direction.x > 0 ? trunk.minX : trunk.maxX) : direction.z > 0 ? trunk.minZ : trunk.maxZ;
      const sign = alongX ? direction.x : direction.z;
      for (const solid of solids) {
        if (solid === trunk || solid.maxY <= floorY + EPS) continue;
        const from = alongX ? solid.minX : solid.minZ;
        const to = alongX ? solid.maxX : solid.maxZ;
        const before = sign > 0 ? near - to : from - near;
        const beyond = sign > 0 ? near - from : to - near;
        if (beyond <= EPS || before > reach) continue;
        const acrossMin = alongX ? solid.minZ : solid.minX;
        const acrossMax = alongX ? solid.maxZ : solid.maxX;
        if (acrossMax <= (alongX ? trunk.minZ : trunk.minX) || acrossMin >= (alongX ? trunk.maxZ : trunk.maxX)) continue;
        checked++;
        if (solid.maxY < lends) continue;
        // Something else sits right on top of it (a casing under its trunk): nobody stands there.
        const covered = solids.some(
          (other) =>
            other !== solid &&
            other.minY >= solid.maxY - EPS &&
            other.minY < solid.maxY + STAND_HEIGHT &&
            other.minX <= solid.minX + EPS &&
            other.maxX >= solid.maxX - EPS &&
            other.minZ <= solid.minZ + EPS &&
            other.maxZ >= solid.maxZ - EPS,
        );
        if (covered) continue;
        const where = `${leg.name}: the solid at x ${solid.minX.toFixed(2)}..${solid.maxX.toFixed(2)}, z ${solid.minZ.toFixed(2)}..${solid.maxZ.toFixed(2)}, top ${(solid.maxY - floorY).toFixed(2)} m above the roof`;
        // Tall enough to lend the height: then it must be out of reach itself, from the floor and
        // from everything lower than `lends`. No ledge and as high as the trunk: no jump gets onto it.
        // A ledge has to be out of reach of a jump and a climb from there as well.
        const noLedge = (solid.flags & ColliderFlags.NoLedge) !== 0;
        if (noLedge) expect(solid.maxY, where).toBeGreaterThanOrEqual(trunk.maxY);
        else expect(solid.maxY, where).toBeGreaterThan(lends + jump + PLAYER.mantleReach);
      }
    }
    // Parapets, casings, pads, machines and stacks: the stretches are not empty.
    expect(checked).toBeGreaterThan(40);
  });

  it('leads into every passage with a straight sprint of at least 8 m', () => {
    for (const leg of slides) {
      const before = previousLeg(leg);
      const direction = legDirection(leg);
      const beforeDirection = legDirection(before);
      expect(before.move, leg.name).toBe('sprint');
      expect(beforeDirection.x * direction.x + beforeDirection.z * direction.z, leg.name).toBeGreaterThan(0.9999);
      expect(legLength(before), leg.name).toBeGreaterThanOrEqual(SLIDE_RUN_UP);
    }
  });
});

describe('route guide: wall runs', () => {
  const wallRuns = legsOf('wallrun-left', 'wallrun-right');

  it('has one wall run on each side', () => {
    expect(wallRuns.map((leg) => leg.move).sort()).toEqual(['wallrun-left', 'wallrun-right']);
  });

  it('crosses a gap of 12.6..13.5 m that no jump can clear', () => {
    for (const leg of wallRuns) {
      const gap = gapLength(leg);
      expect(gap, leg.name).toBeLessThanOrEqual(WALL_RUN_GAP_MAX);
      expect(gap, leg.name).toBeGreaterThanOrEqual(UNJUMPABLE_GAP);
      // Not even at full flow, and not with a ledge grab at the far side.
      const rise = leg.to[1] - leg.from[1];
      const flowSpeed = PLAYER.sprintSpeed + PLAYER.flowBonusSpeed;
      expect(jumpReach(rise, flowSpeed), leg.name).toBeLessThan(gap - 1.5);
      expect(jumpReach(rise - PLAYER.mantleReach, flowSpeed), `${leg.name}: reachable with a mantle`).toBeLessThan(gap);
      // The landing is level with or slightly below the take-off, never above it.
      expect(rise, leg.name).toBeLessThanOrEqual(0);
      expect(rise, leg.name).toBeGreaterThanOrEqual(-1);
      // The whole run fits inside one wall-run's duration, with room to spare.
      expect(PLAYER.wallRunSpeed * PLAYER.wallRunMaxTime - legLength(leg), leg.name).toBeGreaterThanOrEqual(WALL_RUN_SPARE);
    }
  });

  it('has one continuous runnable face beside the run-up, the gap and the landing', () => {
    for (const leg of wallRuns) {
      const direction = legDirection(leg);
      // Left of travel is (dz, -dx).
      const side = leg.move === 'wallrun-left' ? 1 : -1;
      const sideX = Math.round(direction.z * side);
      const sideZ = Math.round(-direction.x * side);
      expect(Math.abs(sideX) + Math.abs(sideZ), `${leg.name}: wall runs follow an axis`).toBe(1);

      const runUp = previousLeg(leg);
      const runOut = nextLeg(leg);
      expect(runUp.move, leg.name).toBe('sprint');
      // The run-up is parallel to the wall and long enough to settle beside it.
      const runUpDirection = legDirection(runUp);
      expect(runUpDirection.x * direction.x + runUpDirection.z * direction.z, leg.name).toBeGreaterThan(0.999);
      expect(legLength(runUp), leg.name).toBeGreaterThanOrEqual(6);

      let plane: number | null = null;
      for (const part of [runUp, leg, runOut]) {
        for (const [x, y, z] of sampleLeg(part, 0.1)) {
          const wall = wallBeside(x, y, z, sideX, sideZ);
          expect(wall, `${leg.name}: no runnable wall beside (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}) on ${part.name}`).not.toBeNull();
          if (wall === null) continue;
          if (plane === null) plane = wall.plane;
          expect(wall.plane, `${leg.name}: the wall face jumps`).toBeCloseTo(plane, 6);
        }
      }
      // The wall carries on past the first touchdown for the rest of a full-length run.
      const fullRun = PLAYER.wallRunMaxTime * (PLAYER.sprintSpeed + PLAYER.flowBonusSpeed);
      for (let along = 0; along <= fullRun; along += 0.25) {
        const x = leg.from[0] + direction.x * along;
        const z = leg.from[2] + direction.z * along;
        expect(wallBeside(x, leg.to[1], z, sideX, sideZ), `${leg.name}: wall ends ${along} m into the run`).not.toBeNull();
      }
    }
  });

  it('marks the wall with a teal band along the whole run', () => {
    for (const leg of wallRuns) {
      const bands = level.parts.filter((part) => part.mat === 'accent' && part.sy >= 0.4 && Math.max(part.sx, part.sz) > 15);
      const beside = bands.some((band) => {
        const along = band.sx > band.sz ? 0 : 2;
        const low = (along === 0 ? band.x - band.sx / 2 : band.z - band.sz / 2) - 1e-6;
        const high = (along === 0 ? band.x + band.sx / 2 : band.z + band.sz / 2) + 1e-6;
        const across = along === 0 ? 2 : 0;
        const bandAcross = across === 0 ? band.x : band.z;
        return (
          Math.min(leg.from[along], leg.to[along]) >= low &&
          Math.max(leg.from[along], leg.to[along]) <= high &&
          Math.abs(bandAcross - leg.from[across]) < 1 &&
          band.y - band.sy / 2 >= leg.from[1] + 0.2 &&
          band.y + band.sy / 2 <= leg.from[1] + 2.2
        );
      });
      expect(beside, leg.name).toBe(true);
    }
  });
});
