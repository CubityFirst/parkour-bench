import type { CourseLimits } from './CourseLimits';
import { highlightOf, type Highlight } from './highlights';
import { depthOf, inset, middleX, middleZ, plot, widthOf, type Plot } from './plot';
import { Random } from './random';

/** How closely a building will be looked at, which decides how much of it is worth drawing. */
export type Tier = 'near' | 'mid' | 'low';

/** A piece of land with one building on it. */
export interface Lot extends Plot {
  roof: number;
  /** Nothing on this lot, roof clutter included, may rise above this. */
  ceiling: number;
  tier: Tier;
  /** Metres to the nearest course building or cable. */
  distance: number;
  /** Set for the few buildings that carry adverts and flags. */
  highlight?: Highlight | undefined;
  /** Height of a tower standing on top of this building, if it has one. */
  tower?: number | undefined;
}

const NEAR = 130;
const MID = 380;
/** Roofs stay this far below a lot's ceiling, to leave room for what stands on them. */
const ROOFTOP_ROOM = 5.6;

/** Towers keep this far from the course, or they would crowd it. */
const TOWER_DISTANCE = 210;

/** Building land on the blocks that the course itself stands on, hand-picked to fit around it. */
const COURSE_PARCELS: readonly Plot[] = [
  plot(23, 54.5, -30, 22), plot(23, 54.5, -74, -33.5), plot(24, 54.5, -113.5, -78),
  plot(23.5, 53, -166, -132), plot(57, 82.5, -160, -132), plot(87, 112, -166, -132),
  plot(42, 67, -238, -204.5), plot(42, 66, -286, -243), plot(42, 70, -320, -291), plot(42, 82, -350, -327.5),
  plot(138, 152, -402, -374), plot(138, 175, -449, -417), plot(180.5, 221, -449, -416.5), plot(226, 273, -449, -416.5),
  plot(278, 330, -449, -419),
];

/** Shares out the blocks between the streets into building lots and decides how tall each may grow. */
export function planLots(blocks: readonly Plot[], limits: CourseLimits): Lot[] {
  const free = blocks.filter((block) => !limits.isTooClose(block, 0));
  const lots: Lot[] = [];
  for (const block of [...COURSE_PARCELS, ...free]) {
    const random = Random.at(middleX(block), middleZ(block), 1);
    const distance = limits.distance(block);
    const largest = distance < NEAR ? 42 : distance < MID ? 48 : 62;
    const setBack = COURSE_PARCELS.includes(block) ? 0 : random.range(0.6, 2.2);
    for (const piece of divide(inset(block, setBack), random, largest)) lots.push(assess(piece, limits));
  }
  return lots;
}

/** Cuts a block in two, and the halves again, until the pieces are the size of buildings. */
function divide(p: Plot, random: Random, largest: number): Plot[] {
  const alongX = widthOf(p) >= depthOf(p);
  const length = alongX ? widthOf(p) : depthOf(p);
  if (length <= largest) return [p];
  // Some neighbours share a wall, others leave an alley.
  const alley = random.chance(0.35) ? 0 : random.range(2.4, 5.5);
  const first = (length - alley) * random.range(0.38, 0.62);
  const [a, b] = alongX
    ? [{ ...p, x1: p.x0 + first }, { ...p, x0: p.x0 + first + alley }]
    : [{ ...p, z1: p.z0 + first }, { ...p, z0: p.z0 + first + alley }];
  return [...divide(a, random, largest), ...divide(b, random, largest)];
}

function assess(p: Plot, limits: CourseLimits): Lot {
  const random = Random.at(middleX(p), middleZ(p), 2);
  const distance = limits.distance(p);
  const ceiling = limits.ceiling(p);
  const highlight = highlightOf(p);
  const wanted = highlight?.roof
    ?? (distance < NEAR ? neighbourRoof(limits.levelNear(p), random) : districtRoof(p, distance, random));
  const roof = Math.max(-86, Math.min(wanted, ceiling - ROOFTOP_ROOM));
  const height = random.range(26, 74) + distance * 0.055;
  const isTower = !highlight && distance > TOWER_DISTANCE && random.chance(0.05) && height < ceiling;
  return {
    ...p, distance, ceiling, highlight,
    // The building below a tower is a plain, low base.
    roof: isTower ? Math.min(roof, -44) : roof,
    tower: isTower ? height : undefined,
    tier: distance < NEAR || highlight ? 'near' : distance < MID ? 'mid' : 'low',
  };
}

/** Beside the course most roofs lie below it, so the runner looks out over them. */
function neighbourRoof(level: number, random: Random): number {
  const kind = random.weighted({ below: 0.6, level: 0.26, above: 0.14 });
  if (kind === 'below') return level - random.range(6, 30);
  return level + (kind === 'level' ? random.range(-5, 3) : random.range(6, 24));
}

/** Further out, whole districts are taller or lower, with the odd building breaking ranks. */
function districtRoof(p: Plot, distance: number, random: Random): number {
  const x = middleX(p);
  const z = middleZ(p);
  const swell = Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.013 - 0.4) + 0.5 * Math.sin(x * 0.027 - z * 0.019);
  const roof = -30 + swell * 15 + random.range(-15, 15);
  return random.chance(0.13) && distance > 170 ? roof + random.range(20, 52) : roof;
}
