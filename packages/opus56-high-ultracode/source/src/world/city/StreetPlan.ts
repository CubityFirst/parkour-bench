import type { Random } from './Random.ts';

/**
 * The street plan around the route. Avenues run along z, streets along x.
 * Some stop at a T-junction because a roof of the route stands in their way.
 */

export const STREET_LEVEL = -90;
export const ROAD_WIDTH = 14;
const HALF_ROAD = ROAD_WIDTH / 2;

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Road {
  axis: 'x' | 'z';
  /** Position of the centre line on the other axis. */
  at: number;
  from: number;
  to: number;
}

/** Outer edge of the modelled downtown; the skyline starts beyond it. */
export const DOWNTOWN: Rect = { minX: -375, maxX: 365, minZ: -480, maxZ: 195 };

const WEST_AVENUES = [-375, -290, -205, -121];
const EAST_AVENUES = [112, 195, 280, 365];
const OUTER_STREETS = [195, 110, 26, -56, -138, -200, -262, -312, -395, -480];

const { minX: WEST, maxX: EAST, minZ: NORTH, maxZ: SOUTH } = DOWNTOWN;

export const ROADS: readonly Road[] = [
  ...[...WEST_AVENUES, ...EAST_AVENUES].map((at): Road => ({ axis: 'z', at, from: NORTH, to: SOUTH })),
  ...[195, 110, 26, -262, -312, -395, -480].map((at): Road => ({ axis: 'x', at, from: WEST, to: EAST })),
  { axis: 'x', at: -56, from: WEST, to: -24 },
  { axis: 'x', at: -56, from: 59, to: EAST },
  { axis: 'x', at: -138, from: WEST, to: 59 },
  { axis: 'x', at: -138, from: 112, to: EAST },
  { axis: 'x', at: -200, from: WEST, to: -24 },
  { axis: 'x', at: -200, from: 112, to: EAST },
  { axis: 'z', at: -24, from: -262, to: SOUTH },
  { axis: 'z', at: -24, from: NORTH, to: -312 },
  { axis: 'z', at: 59, from: -138, to: SOUTH },
  { axis: 'z', at: 58, from: -262, to: -187 },
  { axis: 'z', at: 59, from: NORTH, to: -312 },
  { axis: 'z', at: 30, from: -312, to: -262 },
];

/** Blocks between two neighbouring lines of a regular grid. */
function gridBlocks(avenues: readonly number[], streets: readonly number[]): Rect[] {
  const blocks: Rect[] = [];
  for (let a = 0; a < avenues.length - 1; a++) {
    for (let s = 0; s < streets.length - 1; s++) {
      blocks.push({
        minX: avenues[a] + HALF_ROAD, maxX: avenues[a + 1] - HALF_ROAD,
        minZ: streets[s + 1] + HALF_ROAD, maxZ: streets[s] - HALF_ROAD,
      });
    }
  }
  return blocks;
}

export const BLOCKS: readonly Rect[] = [
  ...gridBlocks(WEST_AVENUES, OUTER_STREETS),
  ...gridBlocks(EAST_AVENUES, OUTER_STREETS),
  ...gridBlocks([-121, -24], [195, 110, 26, -56, -138, -200, -262]),
  ...gridBlocks([-24, 59], [195, 110, 26, -138]),
  ...gridBlocks([59, 112], [195, 110, 26, -56]),
  ...gridBlocks([-24, 58], [-138, -262]),
  ...gridBlocks([-121, 30, 112], [-262, -312]),
  ...gridBlocks([-121, -24, 59, 112], [-312, -395, -480]),
  // East of the T-junctions, where the route turns the corner.
  { minX: 66, maxX: 105, minZ: -255, maxZ: -63 },
  { minX: 51, maxX: 66, minZ: -187, maxZ: -145 },
];

export function gapBetween(a: Rect, b: Rect): number {
  const dx = Math.max(a.minX - b.maxX, b.minX - a.maxX, 0);
  const dz = Math.max(a.minZ - b.maxZ, b.minZ - a.maxZ, 0);
  return Math.hypot(dx, dz);
}

function grow(rect: Rect, by: number): Rect {
  return { minX: rect.minX - by, maxX: rect.maxX + by, minZ: rect.minZ - by, maxZ: rect.maxZ + by };
}

const overlaps = (a: Rect, b: Rect) =>
  a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

/** Cuts the obstacles out of a rectangle, leaving free rectangles. */
function carve(rect: Rect, obstacles: readonly Rect[]): Rect[] {
  const obstacle = obstacles.find((candidate) => overlaps(rect, candidate));
  if (!obstacle) return [rect];
  const minX = Math.max(rect.minX, obstacle.minX);
  const maxX = Math.min(rect.maxX, obstacle.maxX);
  const pieces: Rect[] = [
    { ...rect, maxX: minX },
    { ...rect, minX: maxX },
    { minX, maxX, minZ: rect.minZ, maxZ: obstacle.minZ },
    { minX, maxX, minZ: obstacle.maxZ, maxZ: rect.maxZ },
  ];
  return pieces
    .filter((piece) => piece.maxX - piece.minX > 0.01 && piece.maxZ - piece.minZ > 0.01)
    .flatMap((piece) => carve(piece, obstacles));
}

const MIN_LOT = 8.5;
const MAX_LOT = 40;

function split(rect: Rect, random: Random, lots: Rect[]): void {
  const width = rect.maxX - rect.minX;
  const depth = rect.maxZ - rect.minZ;
  const longest = Math.max(width, depth);
  if (longest <= MAX_LOT || (longest < MAX_LOT * 1.35 && random.chance(0.35))) {
    lots.push(rect);
    return;
  }
  const share = random.range(0.38, 0.62);
  // Most neighbours are separated by an alley, some share a firewall.
  const alley = random.pick([0.3, 3, 5]) / 2;
  if (width >= depth) {
    const cut = rect.minX + width * share;
    split({ ...rect, maxX: cut - alley }, random, lots);
    split({ ...rect, minX: cut + alley }, random, lots);
  } else {
    const cut = rect.minZ + depth * share;
    split({ ...rect, maxZ: cut - alley }, random, lots);
    split({ ...rect, minZ: cut + alley }, random, lots);
  }
}

/** Building footprints in a block, `clearance` metres away from every obstacle. */
export function divideBlock(block: Rect, obstacles: readonly Rect[], clearance: number, random: Random): Rect[] {
  const lots: Rect[] = [];
  const pavement = 3;
  for (const free of carve(grow(block, -pavement), obstacles.map((rect) => grow(rect, clearance)))) {
    if (free.maxX - free.minX < MIN_LOT || free.maxZ - free.minZ < MIN_LOT) continue;
    split(free, random, lots);
  }
  return lots;
}
