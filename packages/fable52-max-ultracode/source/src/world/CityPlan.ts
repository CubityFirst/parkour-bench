/**
 * The plan of Calder around a course: which boxes stand where, how high, and with what face.
 * Pure data and arithmetic, so the same course always gives the same city and the plan can be
 * checked without drawing it. `CityGenerator` draws what `planCity` returns.
 *
 * HOW THE CITY IS LAID OUT
 *   - THE OLD QUARTER. The ground the line was built across: a fine grid of small lots that
 *     fills everything within reach of the course. Its roofs lie far below the decks, at several
 *     depths, and are what the player sees over every roof edge.
 *   - DISTRICTS. The rest of the city is cut into districts by boulevards, and every district
 *     into a regular grid of lots by its own streets: one lot size and one mix of facades per
 *     district. The aligned gaps are the streets; nothing else of them is ever seen.
 *   - HIGH GROUND AND LOW GROUND. Roof heights follow a slow relief with hard edges: whole
 *     neighbourhoods stand above the course and whole neighbourhoods lie far below it, so the
 *     skyline comes in masses with the haze showing between them. Nothing rises more than 18
 *     degrees above the course as its nearest point sees it: the sky over the line stays open.
 *   - THE CLEARING. Behind and beside the Terminus, as the line sees it, the ground stays low,
 *     so the landmark stands against sky and haze.
 *   - LANDMARKS. A few tall buildings of their own shape, spread round the compass, far out.
 *
 * Every box is fitted to the course first (see CityRules) and lowered or left out where the
 * course needs the room, the view or the sun.
 *
 * Dimensions are in planning modules (1.2 m) for footprints and storeys (3.6 m) for heights.
 */
import { clamp, createRng, lerp, smoothstep, type AABB } from '../core/math';
import { LOOK, PALETTE } from '../core/Palette';
import { CityRules, HIGH_CLEARANCE, LOW_CLEARANCE, type PlanRect } from './CityRules';
import type { LevelData } from './LevelTypes';
import type { FacadeCoping, FacadePattern, FacadeRoof } from './Materials';

// ------------------------------------------------------------------ what a plan is

/** One box of the city: `maxY` is its roof and `minY` its foot, in the haze or on another roof. */
export interface CityBox extends AABB {
  pattern: FacadePattern;
  /** Multiplied into the wall colour (an sRGB colour number). */
  tint: number;
  /** Height of the blank band under the coping. */
  crown: number;
  coping: FacadeCoping;
  roof: FacadeRoof;
}

/**
 * Plant standing on a roof near the course.
 *  unit  a louvred air-handling unit        tank  an upright drum
 *  duct  a duct run lying on the roof       mast  an antenna pole
 */
export type CityFurnitureKind = 'unit' | 'tank' | 'duct' | 'mast';

export interface CityFurniture extends AABB {
  kind: CityFurnitureKind;
}

export interface CityPlan {
  /** Nearest to the course first, so that drawn in this order near boxes hide far ones early. */
  boxes: CityBox[];
  furniture: CityFurniture[];
}

// ------------------------------------------------------------------ dimensions

const MODULE = LOOK.module;
const STOREY = LOOK.storey;

/** Same course, same city. */
const CITY_SEED = 0x5c1b;

/** The city is laid out to this distance from the course; the air has taken everything by then. */
const CITY_REACH = 2000;
/** The most boxes a plan may hold: one instanced draw call. */
export const CITY_CAPACITY = 1000;
/** Of those, how many may be structures standing on roofs. */
const ROOF_STRUCTURE_BUDGET = 90;

/** Every box ends this far below the depth at which the haze is complete. */
const FOOT_BELOW_HAZE = 2 * STOREY;

/** The old quarter reaches this far beyond the course on every side, in modules. */
const QUARTER_MARGIN = 54;
/** Lots of the old quarter: width and depth in modules, and the alley between them. */
const QUARTER_LOT: readonly [number, number] = [20, 26];
const QUARTER_ALLEY = 5;
/** The street between the old quarter and the districts round it. */
const QUARTER_RING = 12;
/** No box is narrower than this, in metres. */
const SMALLEST_BOX = 8 * MODULE;
/** A lot too close to the course to stand tall becomes a low roof unless this much of it is far enough away. */
const TALL_SHARE = 0.7;

/** Districts are cut until no side is longer than this, in modules. */
const DISTRICT_LARGEST = 520;
/** Gaps left by the cuts: a boulevard between large parts of the city, an avenue between districts. */
const BOULEVARD = 40;
const AVENUE = 26;
const BOULEVARD_ABOVE = 1400;

/**
 * Depths of the roofs nearest the course, in storeys below the height nobody can reach: five
 * steps, each paler than the one above it, the shallow ones most common.
 */
const LOW_ROOF_STEPS: ReadonlyArray<readonly [number, number, number]> = [
  // [shallowest, deepest, weight]
  [0, 3, 3],
  [5, 9, 3],
  [12, 17, 2],
  [20, 26, 2],
  [30, 35, 1],
];

/**
 * The ceiling of the city: a roof at distance d from the course stays below
 * course level + SKYLINE_START + SKYLINE_RISE (d - 30 m), which is 18 degrees above the course
 * as its nearest point sees it. Landmarks are given a steeper one.
 */
const SKYLINE_START = 6;
const SKYLINE_RISE = 0.32;
const LANDMARK_RISE = 0.42;

/**
 * Bottle glass is the darkest thing in the city, and a glass front beside the line would outweigh
 * the line: nearer the course than this, what would be glass is built with a comb front instead.
 */
const GLASS_NEAREST = 150;

/** Beyond these distances the city is thinned to what can still be told apart. */
const NEAR_FIELD = 260;
const MID_FIELD = 760;
/**
 * In the middle distance a building whose crest lies `MID_SEA_LEVEL` below the course is drawn
 * `MID_LEAST_SHARE` of the time, and one `MID_FADE` higher always.
 */
const MID_SEA_LEVEL = 130;
const MID_FADE = 90;
const MID_LEAST_SHARE = 0.25;
/** In the far field only what stands above this depth below the course is drawn at all. */
const FAR_SEA_LEVEL = 60;

// ------------------------------------------------------------------ the kit of districts

/** Relative frequency of comb, grid, sheet and blank facades. */
type PatternMix = readonly [comb: number, grid: number, sheet: number, blank: number];
const PATTERNS: readonly FacadePattern[] = ['comb', 'grid', 'sheet', 'blank'];

/** The grain of a district: every lot in it is cut to the same measure. */
interface Grain {
  /** Lot width (east-west) and depth (north-south): smallest and largest, in modules. */
  width: readonly [number, number];
  depth: readonly [number, number];
  /** Street between neighbouring lots across X and across Z, in modules. */
  streetX: number;
  streetZ: number;
  /** Chance that a lot is built together with its neighbour as one broad block. */
  merge: number;
  /** Share of lots left open. */
  open: number;
  /** Added to the height the city would have here anyway, in metres. */
  lift: number;
  /** Chance that a lot carries a tower on a podium. */
  tower: number;
  patterns: PatternMix;
  /** How often this grain is chosen. */
  weight: number;
}

const GRAINS: readonly Grain[] = [
  // Civic blocks: the ordinary fabric.
  { width: [26, 36], depth: [30, 44], streetX: 12, streetZ: 12, merge: 0.16, open: 0.05, lift: 0, tower: 0.1, patterns: [74, 14, 6, 6], weight: 34 },
  // Terraces: long slabs lying east-west, and the same turned north-south.
  { width: [48, 70], depth: [16, 22], streetX: 14, streetZ: 10, merge: 0.06, open: 0.04, lift: -6, tower: 0.04, patterns: [70, 22, 4, 4], weight: 17 },
  { width: [16, 22], depth: [48, 70], streetX: 10, streetZ: 14, merge: 0.06, open: 0.04, lift: -6, tower: 0.04, patterns: [70, 22, 4, 4], weight: 17 },
  // Exchanges: point towers on wide streets, much of it glass.
  { width: [24, 30], depth: [24, 30], streetX: 18, streetZ: 18, merge: 0.04, open: 0.08, lift: 28, tower: 0.38, patterns: [42, 28, 26, 4], weight: 13 },
  // Depots: broad low blocks.
  { width: [50, 78], depth: [44, 66], streetX: 14, streetZ: 14, merge: 0.1, open: 0.06, lift: -22, tower: 0.03, patterns: [50, 30, 4, 16], weight: 19 },
];

/** The old quarter: small buildings, mostly pinstriped. Plain fronts are rare everywhere: in shade they are only grey boxes. */
const QUARTER_PATTERNS: PatternMix = [68, 18, 6, 8];

// ------------------------------------------------------------------ tints

/** One channel of a colour number, moved `share` of the way from full strength (no tint) toward the channel of `color`. */
function mixChannel(color: number, share: number, shift: number): number {
  const FULL = 255;
  const channel = (color >> shift) & FULL;
  return Math.round(FULL + (channel - FULL) * share) << shift;
}

/** `share` of the way from white to a palette colour: a wall tint that stays inside the palette. */
function toward(color: number, share: number): number {
  return mixChannel(color, share, 16) | mixChannel(color, share, 8) | mixChannel(color, share, 0);
}

/** Glass and plain bone take no tint: none of the way toward anything. */
const NO_TINT = toward(PALETTE.bone, 0);

/**
 * Wall tints, in families: bone as it is, warmer bone, greener bone, sage. A district has one
 * family; its buildings vary a little within it and now and then borrow from another.
 */
const TINT_FAMILIES: ReadonlyArray<readonly number[]> = [
  [NO_TINT, toward(PALETTE.wallMark, 0.22)],
  [toward(PALETTE.bone, 0.5), toward(PALETTE.bone, 0.9)],
  [toward(PALETTE.deck, 0.2), toward(PALETTE.deck, 0.36)],
  [toward(PALETTE.plant, 0.24), toward(PALETTE.plant, 0.42)],
];

// ------------------------------------------------------------------ small tools

/** A rectangle on the module grid, in whole modules. */
interface Lot {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

function lotRect(lot: Lot): PlanRect {
  return { minX: lot.x0 * MODULE, minZ: lot.z0 * MODULE, maxX: lot.x1 * MODULE, maxZ: lot.z1 * MODULE };
}

function rectLot(rect: PlanRect): Lot {
  return { x0: Math.round(rect.minX / MODULE), z0: Math.round(rect.minZ / MODULE), x1: Math.round(rect.maxX / MODULE), z1: Math.round(rect.maxZ / MODULE) };
}

function area(rect: PlanRect): number {
  return (rect.maxX - rect.minX) * (rect.maxZ - rect.minZ);
}

/** The highest storey line at or below `y`. */
function storeyAtMost(y: number): number {
  return Math.floor(y / STOREY + 1e-9) * STOREY;
}

/** A whole number from `range`, both ends included. */
function pick(range: readonly [number, number], rng: () => number): number {
  return range[0] + Math.floor(rng() * (range[1] - range[0] + 1));
}

function pickWeighted(weights: readonly number[], rng: () => number): number {
  let total = 0;
  for (const weight of weights) total += weight;
  let roll = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll < 0) return i;
  }
  return weights.length - 1;
}

/** A stable value in 0..1 for a point of an integer lattice. */
function latticeValue(ix: number, iz: number): number {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ CITY_SEED;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth noise in 0..1 with one feature per unit: the rise and fall of the city's roofs. */
function relief(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const north = lerp(latticeValue(ix, iz), latticeValue(ix + 1, iz), sx);
  const south = lerp(latticeValue(ix, iz + 1), latticeValue(ix + 1, iz + 1), sx);
  return lerp(north, south, sz);
}

/** A value read off a line drawn through `points` ([at, value] pairs, in rising order of `at`). */
function along(points: ReadonlyArray<readonly [number, number]>, at: number): number {
  if (at <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (at <= points[i][0]) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      return lerp(y0, y1, (at - x0) / (x1 - x0));
    }
  }
  return points[points.length - 1][1];
}

/** Cuts `length` modules into runs of about `size` with `gap` between them; returns [start, end] pairs. */
function runs(start: number, length: number, size: number, gap: number): Array<[number, number]> {
  const count = Math.max(1, Math.floor((length + gap) / (size + gap)));
  // What is left over is shared out, so the runs fill the length from end to end.
  const spare = length - count * size - (count - 1) * gap;
  const each = Math.max(0, Math.floor(spare / count));
  const out: Array<[number, number]> = [];
  let at = start + Math.floor((spare - each * count) / 2);
  for (let i = 0; i < count; i++) {
    out.push([at, at + size + each]);
    at += size + each + gap;
  }
  return out;
}

// ------------------------------------------------------------------ the height of the city

/** Mean roof height relative to the course, by distance from it. */
const CITY_FLOOR: ReadonlyArray<readonly [number, number]> = [
  [30, -44],
  [120, -30],
  [300, -16],
  [700, -2],
  [1600, 14],
];
/** How far high ground stands above that mean, and low ground lies below it. */
const CITY_RELIEF: ReadonlyArray<readonly [number, number]> = [
  [30, 26],
  [120, 46],
  [400, 58],
  [1600, 66],
];
/**
 * The relief has hard edges: noise below the first value is low ground, above the second high
 * ground, and only the narrow band between them slopes. (Smooth noise on its own bunches round
 * its middle value and gives a city of one height.)
 */
const RELIEF_EDGES: readonly [number, number] = [0.34, 0.66];
/** In the clearing round the Terminus, high ground keeps only this share of its rise. */
const CLEARING_SHARE = 0.35;
/** Size of a neighbourhood that rises or falls together, in metres, and of the ripples on it. */
const RELIEF_SCALE = 300;
const RIPPLE_SCALE = 110;
/** Each roof differs from its neighbourhood by up to this many storeys either way. */
const ROOF_JITTER = 5;
/** A tower on a podium rises this many storeys above it. */
const TOWER_RISE: readonly [number, number] = [9, 24];
/** A shaft stands in from the edge of its podium by this many modules. */
const TOWER_INSET: readonly [number, number] = [3, 5];
/** A tower worth drawing rises at least this many storeys above its podium. */
const TOWER_LEAST_RISE = 5;

// ------------------------------------------------------------------ landmarks

/** Landmarks are sought between these distances from the course, no two nearer each other than `LANDMARK_APART`. */
const LANDMARK_NEAREST = 340;
const LANDMARK_FARTHEST = 1000;
const LANDMARK_APART = 320;
/** Roof heights of the landmarks above the course, one per compass sector. */
const LANDMARK_HEIGHTS: readonly number[] = [118, 162, 132, 176, 124, 150];
/** A landmark may be this much lower than intended and still be built. */
const LANDMARK_LEAST_SHARE = 0.7;
/** Level of the podiums landmarks stand on, relative to the course. */
const LANDMARK_PODIUM = -43.2;
/** A lot has to be this large both ways, in metres, to carry a landmark. */
const LANDMARK_SITE = 30 * MODULE;
/** Boxes set aside for the landmarks. */
const LANDMARK_BOX_BUDGET = 24;

/**
 * The shapes landmarks come in: as many as there are sectors, so no two landmarks are alike,
 * and the two that carry a mast stand on opposite sides of the course. None is a cross in plan
 * and none carries a disc: those belong to the Terminus.
 */
type LandmarkKind = 'tiers' | 'slab' | 'twin' | 'needle' | 'wing' | 'stair';
const LANDMARK_KINDS: readonly LandmarkKind[] = ['tiers', 'slab', 'twin', 'needle', 'wing', 'stair'];

/** A rectangle `width` by `depth` modules (or as much of that as fits) in the middle of `site`. */
function centred(site: PlanRect, width: number, depth: number): PlanRect {
  const lot = rectLot(site);
  const w = Math.min(width, lot.x1 - lot.x0);
  const d = Math.min(depth, lot.z1 - lot.z0);
  const x0 = lot.x0 + Math.floor((lot.x1 - lot.x0 - w) / 2);
  const z0 = lot.z0 + Math.floor((lot.z1 - lot.z0 - d) / 2);
  return lotRect({ x0, z0, x1: x0 + w, z1: z0 + d });
}

/** `rect` with every side moved in by a number of modules. */
function shrunk(rect: PlanRect, modules: number): PlanRect {
  const inset = modules * MODULE;
  return { minX: rect.minX + inset, minZ: rect.minZ + inset, maxX: rect.maxX - inset, maxZ: rect.maxZ - inset };
}

// ------------------------------------------------------------------ plant on roofs

/** Roofs this near the course, and low enough to be looked down on, are furnished. */
const FURNISHED_WITHIN = 210;
/** A roof needs this much room, in metres, to carry a stair head as well as plant. */
const STAIR_HEAD_ROOF = 16 * MODULE;
const FURNITURE_ROOF = 11 * MODULE;
/** Nothing stands nearer the edge of its roof than this. */
const ROOF_MARGIN = 2 * MODULE;
const STAIR_HEAD: readonly [number, number] = [4 * MODULE, 5 * MODULE];
/** An air-handling unit: length, height and width, and the gap between two in a row. */
const UNIT_SIZE: readonly [number, number, number] = [2 * MODULE, 1.65, 1.5 * MODULE];
const UNIT_GAP = MODULE;
const TANK_HEIGHT: readonly [number, number] = [2.4, 3.3];
const DUCT_SECTION = 0.6;
const DUCT_LIFT = 0.3;
/** Roof masts: a plain pole wide enough to hold a pixel at the distances it is seen from. */
const MAST_WIDTH = 0.3;
/** Plant is set out on half modules; boxes of the tower field (stair heads) on whole ones. */
const HALF_MODULE = MODULE / 2;
const MAST_HEIGHT: readonly [number, number] = [9.6, 14.4];
/**
 * The mast of a landmark, which is seen from half a kilometre and more: a stout lower stage with
 * a slimmer pole on it. It has no cross-arms: on a stepped tower they would read as a cross.
 */
const SPIRE_WIDTH = 1.2;
const SPIRE_HEIGHT = 28.8;
const SPIRE_BASE_WIDTH = 2.4;
const SPIRE_BASE_SHARE = 0.3;

// ------------------------------------------------------------------ the planner

/** A building as it is planned: a base box, perhaps with a tower standing on it. */
interface Building {
  rect: PlanRect;
  /** Roof height of the base box. */
  top: number;
  /** The shaft on the podium, if this lot carries a tower. */
  tower: { rect: PlanRect; top: number } | null;
  pattern: FacadePattern;
  tint: number;
  /** Plan distance to the course. */
  distance: number;
  /** Rules 2 to 4: the greatest height anything on this footprint may reach. */
  limit: number;
  /** One of the unreachable roofs that stand inside the clearance of the course. */
  low: boolean;
  /** How much this building shows from the course; decides which far buildings are kept. */
  presence: number;
}

/** Where a lot is, as far as its buildings are concerned. */
interface Setting {
  patterns: PatternMix;
  tints: readonly number[];
  lift: number;
  tower: number;
}

class Planner {
  private readonly rules: CityRules;
  private readonly rng = createRng(CITY_SEED);
  private readonly buildings: Building[] = [];
  private readonly boxes: Array<{ box: CityBox; distance: number }> = [];
  private readonly furniture: CityFurniture[] = [];
  /** Where every box ends: below the depth at which the haze has taken everything. */
  private readonly foot: number;
  /** The course in whole modules, and the middle of it in metres. */
  private readonly course: Lot;
  private readonly centreX: number;
  private readonly centreZ: number;
  /** The step of `LOW_ROOF_STEPS` the last low roof was given. */
  private lastLowStep = -1;

  constructor(level: LevelData) {
    this.rules = new CityRules(level);
    this.foot = storeyAtMost(level.lowestDeckY - LOOK.hazeDepth) - FOOT_BELOW_HAZE;
    const bounds = this.rules.courseBounds;
    this.course = {
      x0: Math.floor(bounds.minX / MODULE),
      z0: Math.floor(bounds.minZ / MODULE),
      x1: Math.ceil(bounds.maxX / MODULE),
      z1: Math.ceil(bounds.maxZ / MODULE),
    };
    this.centreX = (bounds.minX + bounds.maxX) / 2;
    this.centreZ = (bounds.minZ + bounds.maxZ) / 2;
  }

  plan(): CityPlan {
    const quarter: Lot = {
      x0: this.course.x0 - QUARTER_MARGIN,
      z0: this.course.z0 - QUARTER_MARGIN,
      x1: this.course.x1 + QUARTER_MARGIN,
      z1: this.course.z1 + QUARTER_MARGIN,
    };
    this.layOutQuarter(quarter);
    this.layOutDistricts(quarter);
    const kept = this.thin();
    const landmarks = this.raiseLandmarks(kept);
    for (const building of kept) this.compile(building);
    this.furnish(kept);
    for (const box of landmarks) this.boxes.push(box);

    // Stable: equal distances keep the order they were planned in.
    const ordered = this.boxes.map((entry, index) => ({ ...entry, index }));
    ordered.sort((a, b) => a.distance - b.distance || a.index - b.index);
    return { boxes: ordered.map((entry) => entry.box), furniture: this.furniture };
  }

  // ---------------------------------------------------------------- laying out lots

  /** The old quarter: columns and rows of their own widths, so the alleys line up but no two lots need match. */
  private layOutQuarter(quarter: Lot): void {
    const columns = this.irregularRuns(quarter.x0, quarter.x1);
    const rows = this.irregularRuns(quarter.z0, quarter.z1);
    const setting: Setting = { patterns: QUARTER_PATTERNS, tints: TINT_FAMILIES[0], lift: 0, tower: 0 };
    for (const [z0, z1] of rows) {
      for (const [x0, x1] of columns) this.build({ x0, z0, x1, z1 }, setting);
    }
  }

  private irregularRuns(from: number, to: number): Array<[number, number]> {
    const out: Array<[number, number]> = [];
    let at = from;
    while (to - at >= QUARTER_LOT[0]) {
      // The last run takes whatever is left rather than leave a sliver.
      const size = to - at < QUARTER_LOT[1] + QUARTER_ALLEY + QUARTER_LOT[0] ? Math.min(to - at, QUARTER_LOT[1] + QUARTER_ALLEY) : pick(QUARTER_LOT, this.rng);
      out.push([at, at + size]);
      at += size + QUARTER_ALLEY;
    }
    return out;
  }

  /** Everything outside the old quarter: four parts of the city round it, each cut into districts. */
  private layOutDistricts(quarter: Lot): void {
    const reach = Math.ceil(CITY_REACH / MODULE);
    const city: Lot = { x0: this.course.x0 - reach, z0: this.course.z0 - reach, x1: this.course.x1 + reach, z1: this.course.z1 + reach };
    const west = quarter.x0 - QUARTER_RING;
    const east = quarter.x1 + QUARTER_RING;
    const parts: Lot[] = [
      { x0: city.x0, z0: city.z0, x1: west, z1: city.z1 },
      { x0: east, z0: city.z0, x1: city.x1, z1: city.z1 },
      { x0: quarter.x0, z0: city.z0, x1: quarter.x1, z1: quarter.z0 - QUARTER_RING },
      { x0: quarter.x0, z0: quarter.z1 + QUARTER_RING, x1: quarter.x1, z1: city.z1 },
    ];
    const districts: Lot[] = [];
    for (const part of parts) this.cutDistricts(part, districts);
    const grainWeights = GRAINS.map((grain) => grain.weight);
    for (const district of districts) {
      const grain = GRAINS[pickWeighted(grainWeights, this.rng)];
      const tints = TINT_FAMILIES[Math.floor(this.rng() * TINT_FAMILIES.length)];
      this.layOutDistrict(district, grain, tints);
    }
  }

  private cutDistricts(part: Lot, out: Lot[]): void {
    const width = part.x1 - part.x0;
    const depth = part.z1 - part.z0;
    const longest = Math.max(width, depth);
    if (longest <= DISTRICT_LARGEST) {
      out.push(part);
      return;
    }
    const acrossX = width >= depth;
    const gap = longest > BOULEVARD_ABOVE ? BOULEVARD : AVENUE;
    const cut = Math.round(longest * (0.38 + 0.24 * this.rng()));
    if (acrossX) {
      this.cutDistricts({ ...part, x1: part.x0 + cut - gap / 2 }, out);
      this.cutDistricts({ ...part, x0: part.x0 + cut + gap / 2 }, out);
    } else {
      this.cutDistricts({ ...part, z1: part.z0 + cut - gap / 2 }, out);
      this.cutDistricts({ ...part, z0: part.z0 + cut + gap / 2 }, out);
    }
  }

  /** One district: a regular grid of lots, coarser the farther out it lies. */
  private layOutDistrict(district: Lot, grain: Grain, tints: readonly number[]): void {
    const distance = this.rules.distanceToCourse(lotRect(district));
    if (distance > CITY_REACH) return;
    // Far districts are drawn with a broader brush: fewer, larger blocks on wider streets.
    const scale = distance < NEAR_FIELD ? 1 : distance < MID_FIELD ? 1.45 : 2;
    const size = (range: readonly [number, number]): number => Math.round(pick(range, this.rng) * scale);
    const columns = runs(district.x0, district.x1 - district.x0, size(grain.width), Math.round(grain.streetX * scale));
    const rows = runs(district.z0, district.z1 - district.z0, size(grain.depth), Math.round(grain.streetZ * scale));
    const setting: Setting = { patterns: grain.patterns, tints, lift: grain.lift, tower: grain.tower };
    // Terraces join end to end along their length; every other grain joins either way.
    const joinAlongX = grain.width[0] > grain.depth[1] ? true : grain.depth[0] > grain.width[1] ? false : null;

    const taken = new Set<number>();
    for (let row = 0; row < rows.length; row++) {
      for (let column = 0; column < columns.length; column++) {
        if (taken.has(row * columns.length + column)) continue;
        const lot: Lot = { x0: columns[column][0], z0: rows[row][0], x1: columns[column][1], z1: rows[row][1] };
        const roll = this.rng();
        if (roll < grain.open) continue;
        if (roll < grain.open + grain.merge) {
          const east = joinAlongX ?? this.rng() < 0.5;
          // A lot to the east may already belong to a block joined from the row above.
          if (east && column + 1 < columns.length && !taken.has(row * columns.length + column + 1)) {
            lot.x1 = columns[column + 1][1];
            taken.add(row * columns.length + column + 1);
          } else if (!east && row + 1 < rows.length) {
            lot.z1 = rows[row + 1][1];
            taken.add((row + 1) * columns.length + column);
          }
        }
        this.build(lot, setting);
      }
    }
  }

  // ---------------------------------------------------------------- planning a building

  /** Fits a lot into the ground the course leaves free and plans what stands on it. */
  private build(lot: Lot, setting: Setting): void {
    const whole = lotRect(lot);
    let rect: PlanRect | null = whole;
    let low = false;
    if (this.rules.distanceToCourse(whole) < HIGH_CLEARANCE) {
      // Rule 1. A lot this close either gives up the part that is too near, or stays whole (but
      // for a narrow gap) as one of the low roofs nobody can reach.
      const tall = this.rules.fit(whole, HIGH_CLEARANCE, SMALLEST_BOX, MODULE);
      if (tall && area(tall) >= TALL_SHARE * area(whole)) {
        rect = tall;
      } else {
        rect = this.rules.fit(whole, LOW_CLEARANCE, SMALLEST_BOX, MODULE);
        low = true;
      }
    }
    if (!rect) return;

    const rng = this.rng;
    const level = this.rules.courseLevel;
    const distance = this.rules.distanceToCourse(rect);
    const limit = this.rules.roofLimit(rect);
    const sky = level + SKYLINE_START + SKYLINE_RISE * Math.max(0, distance - HIGH_CLEARANCE);
    const open = this.rules.openness(rect);

    let top: number;
    if (low) {
      top = Math.min(this.lowRoofHeight(), limit);
    } else {
      const x = (rect.minX + rect.maxX) / 2;
      const z = (rect.minZ + rect.maxZ) / 2;
      const noise = 0.7 * relief(x / RELIEF_SCALE, z / RELIEF_SCALE) + 0.3 * relief(x / RIPPLE_SCALE + 31.7, z / RIPPLE_SCALE + 17.3);
      const ground = smoothstep(RELIEF_EDGES[0], RELIEF_EDGES[1], noise) * lerp(CLEARING_SHARE, 1, open);
      top = level + along(CITY_FLOOR, distance) + along(CITY_RELIEF, distance) * (2 * ground - 1) + setting.lift + (2 * rng() - 1) * ROOF_JITTER * STOREY;
      const ceiling = Math.min(limit, sky);
      // Roofs cut down by the course do not all stop at the same line.
      if (top > ceiling) top = ceiling - Math.floor(rng() * 3) * STOREY;
    }
    top = storeyAtMost(top);
    // Lower than this, the haze has taken it.
    if (top < this.foot + 6 * STOREY) return;

    let tower: Building['tower'] = null;
    // No shafts in the clearing round the Terminus.
    if (!low && rng() < setting.tower * open) {
      const inset = pick(TOWER_INSET, rng) * MODULE;
      const shaft: PlanRect = { minX: rect.minX + inset, minZ: rect.minZ + inset, maxX: rect.maxX - inset, maxZ: rect.maxZ - inset };
      const rise = pick(TOWER_RISE, rng) * STOREY;
      if (shaft.maxX - shaft.minX >= SMALLEST_BOX && shaft.maxZ - shaft.minZ >= SMALLEST_BOX) {
        const shaftTop = storeyAtMost(Math.min(top + rise, this.rules.roofLimit(shaft), sky));
        if (shaftTop - top >= TOWER_LEAST_RISE * STOREY) tower = { rect: shaft, top: shaftTop };
      }
    }

    const picked = PATTERNS[pickWeighted(setting.patterns, rng)];
    const pattern = picked === 'sheet' && distance < GLASS_NEAREST ? 'comb' : picked;
    // Most buildings wear their district's tint; a few borrow another, and glass takes none.
    const family = rng() < 0.75 ? setting.tints : TINT_FAMILIES[Math.floor(rng() * TINT_FAMILIES.length)];
    const tint = pattern === 'sheet' ? NO_TINT : family[Math.floor(rng() * family.length)];

    // What shows of it from the course: its breadth and the part of it that stands out of the
    // haze, by distance and by how much the air has left of it. The random share keeps the far
    // city from ending at a line.
    const crest = (tower ? tower.top : top) - level;
    const breadth = Math.max(rect.maxX - rect.minX, rect.maxZ - rect.minZ);
    const air = Math.exp(-((distance * LOOK.fogDensity) ** 2));
    const presence = ((breadth * Math.max(0, crest + FAR_SEA_LEVEL)) / (distance * distance + 1)) * air * (0.6 + 0.8 * rng());

    this.buildings.push({ rect, top, tower, pattern, tint, distance, limit, low, presence });
  }

  /** Height of the next unreachable roof: a step of the stair of depths, never the same step twice running. */
  private lowRoofHeight(): number {
    const weights = LOW_ROOF_STEPS.map(([, , weight], index) => (index === this.lastLowStep ? 0 : weight));
    const step = pickWeighted(weights, this.rng);
    this.lastLowStep = step;
    const [shallowest, deepest] = LOW_ROOF_STEPS[step];
    return storeyAtMost(this.rules.unreachableBelow) - pick([shallowest, deepest], this.rng) * STOREY;
  }

  // ---------------------------------------------------------------- choosing what is drawn

  /**
   * Near the course everything planned is drawn. Farther out the lower a building is the more
   * often it is left out, and in the far field only what rises out of the haze is drawn at all,
   * the most present first, until the budget is spent.
   */
  private thin(): Building[] {
    const level = this.rules.courseLevel;
    const near: Building[] = [];
    const mid: Building[] = [];
    const far: Building[] = [];
    for (const building of this.buildings) {
      const crest = (building.tower ? building.tower.top : building.top) - level;
      if (building.distance < NEAR_FIELD) {
        near.push(building);
      } else if (building.distance < MID_FIELD) {
        if (this.rng() < clamp((crest + MID_SEA_LEVEL) / MID_FADE, MID_LEAST_SHARE, 1)) mid.push(building);
      } else if (crest >= -FAR_SEA_LEVEL) {
        far.push(building);
      }
    }
    // Array.prototype.sort is stable, so equal keys keep their planning order.
    near.sort((a, b) => a.distance - b.distance);
    mid.sort((a, b) => b.presence - a.presence);
    far.sort((a, b) => b.presence - a.presence);

    const budget = CITY_CAPACITY - ROOF_STRUCTURE_BUDGET - LANDMARK_BOX_BUDGET;
    const kept: Building[] = [];
    let used = 0;
    for (const building of [...near, ...mid, ...far]) {
      const cost = building.tower ? 2 : 1;
      if (used + cost > budget) continue;
      kept.push(building);
      used += cost;
    }
    return kept;
  }

  private compile(building: Building): void {
    const { rect, top, tower, pattern, tint, distance } = building;
    this.addBox(rect, this.foot, top, pattern, tint, distance);
    if (tower) this.addBox(tower.rect, top, tower.top, pattern, tint, distance);
  }

  private addBox(rect: PlanRect, foot: number, top: number, pattern: FacadePattern, tint: number, distance: number): void {
    this.boxes.push({
      box: { minX: rect.minX, minY: foot, minZ: rect.minZ, maxX: rect.maxX, maxY: top, maxZ: rect.maxZ, pattern, tint, crown: STOREY, coping: 'full', roof: 'rimmed' },
      distance,
    });
  }

  // ---------------------------------------------------------------- landmarks

  /**
   * One landmark to a compass sector round the course, each on the nearest lot that lets it
   * stand at its full height (the ceiling of the city and the rules decide where), or failing that on
   * the lot that lets it stand tallest. A sector in which the course needs the sky gets none.
   * The building that stood on the lot is taken out of `kept`.
   */
  private raiseLandmarks(kept: Building[]): Array<{ box: CityBox; distance: number }> {
    const level = this.rules.courseLevel;
    const sectors = LANDMARK_HEIGHTS.length;
    const firstSector = this.rng();
    const firstKind = Math.floor(this.rng() * LANDMARK_KINDS.length);
    const sites: Building[] = [];
    const out: Array<{ box: CityBox; distance: number }> = [];

    for (let sector = 0; sector < sectors; sector++) {
      const intended = LANDMARK_HEIGHTS[sector];
      let site: Building | null = null;
      let siteHeight = 0;
      for (const building of this.buildings) {
        const { rect, distance } = building;
        if (distance < LANDMARK_NEAREST || distance > LANDMARK_FARTHEST) continue;
        if (rect.maxX - rect.minX < LANDMARK_SITE || rect.maxZ - rect.minZ < LANDMARK_SITE) continue;
        const bearing = Math.atan2((rect.minZ + rect.maxZ) / 2 - this.centreZ, (rect.minX + rect.maxX) / 2 - this.centreX);
        const turns = bearing / (2 * Math.PI) - firstSector;
        if (Math.floor((turns - Math.floor(turns)) * sectors) !== sector) continue;
        if (sites.some((other) => Math.hypot(other.rect.minX - rect.minX, other.rect.minZ - rect.minZ) < LANDMARK_APART)) continue;
        // The tallest things in the city keep out of the part of the sky that belongs to the Terminus.
        if (this.rules.openness(rect) < 1) continue;
        const allowed = Math.min(building.limit, level + SKYLINE_START + LANDMARK_RISE * (distance - HIGH_CLEARANCE)) - level;
        const height = Math.min(intended, allowed);
        if (height < LANDMARK_LEAST_SHARE * intended) continue;
        if (!site || height > siteHeight || (height === siteHeight && distance < site.distance)) {
          site = building;
          siteHeight = height;
        }
      }
      if (!site) continue;
      sites.push(site);
      const index = kept.indexOf(site);
      if (index >= 0) kept.splice(index, 1);
      const kind = LANDMARK_KINDS[(firstKind + sector) % LANDMARK_KINDS.length];
      this.composeLandmark(kind, site, storeyAtMost(level + siteHeight), out);
    }
    return out;
  }

  private composeLandmark(kind: LandmarkKind, site: Building, roof: number, out: Array<{ box: CityBox; distance: number }>): void {
    const podium = storeyAtMost(this.rules.courseLevel + LANDMARK_PODIUM);
    const rise = roof - podium;
    const alongX = site.rect.maxX - site.rect.minX >= site.rect.maxZ - site.rect.minZ;
    const put = (rect: PlanRect, foot: number, top: number, pattern: FacadePattern): void => {
      const tint = pattern === 'sheet' ? NO_TINT : site.tint;
      out.push({
        box: { minX: rect.minX, minY: foot, minZ: rect.minZ, maxX: rect.maxX, maxY: top, maxZ: rect.maxZ, pattern, tint, crown: STOREY, coping: 'full', roof: 'rimmed' },
        distance: site.distance,
      });
    };
    /** A part `across` modules wide of `rect`, measured from its near or its far side across the long axis. */
    const strip = (rect: PlanRect, across: number, farSide: boolean): PlanRect => {
      const width = across * MODULE;
      if (alongX) return farSide ? { ...rect, minZ: rect.maxZ - width } : { ...rect, maxZ: rect.minZ + width };
      return farSide ? { ...rect, minX: rect.maxX - width } : { ...rect, maxX: rect.minX + width };
    };

    if (kind === 'tiers') {
      // Three steps back, like a stair turned on end.
      const base = centred(site.rect, 30, 30);
      const first = storeyAtMost(podium + 0.55 * rise);
      const second = storeyAtMost(podium + 0.82 * rise);
      put(base, this.foot, first, 'comb');
      put(shrunk(base, 3), first, second, 'comb');
      put(shrunk(base, 6), second, roof, 'comb');
      this.raiseSpire(shrunk(base, 6), roof, site.limit);
    } else if (kind === 'slab') {
      // A sheet of bottle glass on a low coffered podium.
      put(centred(site.rect, 40, 40), this.foot, podium, 'grid');
      put(centred(site.rect, alongX ? 36 : 14, alongX ? 14 : 36), podium, roof, 'sheet');
    } else if (kind === 'twin') {
      // Two slabs side by side, one a little the lower, on a shared podium.
      const pair = centred(site.rect, 32, 32);
      put(centred(site.rect, 38, 38), this.foot, podium, 'comb');
      put(strip(pair, 12, false), podium, roof, 'comb');
      put(strip(pair, 12, true), podium, roof - 5 * STOREY, 'comb');
    } else if (kind === 'needle') {
      // A pin: one slim unbroken shaft on a broad low podium, with a short lantern under its mast.
      const shaft = centred(site.rect, 12, 12);
      put(centred(site.rect, 30, 30), this.foot, podium, 'grid');
      put(shaft, podium, roof - 2 * STOREY, 'comb');
      put(shrunk(shaft, 2), roof - 2 * STOREY, roof, 'blank');
      this.raiseSpire(shrunk(shaft, 2), roof, site.limit);
    } else if (kind === 'stair') {
      // Three slabs shoulder to shoulder, each lower than the last: a stair in profile.
      const plot = rectLot(centred(site.rect, alongX ? 36 : 14, alongX ? 14 : 36));
      const width = Math.floor((alongX ? plot.x1 - plot.x0 : plot.z1 - plot.z0) / 3);
      [1, 0.8, 0.58].forEach((share, step) => {
        const part: Lot = alongX
          ? { ...plot, x0: plot.x0 + width * step, x1: plot.x0 + width * (step + 1) }
          : { ...plot, z0: plot.z0 + width * step, z1: plot.z0 + width * (step + 1) };
        put(lotRect(part), this.foot, storeyAtMost(podium + share * rise), 'comb');
      });
    } else {
      // A tall coffered slab with a lower wing standing square to it.
      const plot = centred(site.rect, 38, 38);
      const slab = strip(plot, 14, false);
      const rest = alongX ? { ...plot, minZ: slab.maxZ } : { ...plot, minX: slab.maxX };
      const wing = alongX ? { ...rest, maxX: rest.minX + 14 * MODULE } : { ...rest, maxZ: rest.minZ + 14 * MODULE };
      put(slab, this.foot, roof, 'grid');
      put(wing, this.foot, storeyAtMost(podium + 0.5 * rise), 'grid');
    }
  }

  /** The mast of a landmark, if the course lets anything stand that high there. */
  private raiseSpire(roofRect: PlanRect, roof: number, limit: number): void {
    if (roof + SPIRE_HEIGHT > limit) return;
    const x = (roofRect.minX + roofRect.maxX) / 2;
    const z = (roofRect.minZ + roofRect.maxZ) / 2;
    const step = roof + SPIRE_BASE_SHARE * SPIRE_HEIGHT;
    for (const [foot, top, width] of [[roof, step, SPIRE_BASE_WIDTH], [step, roof + SPIRE_HEIGHT, SPIRE_WIDTH]]) {
      const half = width / 2;
      this.furniture.push({ kind: 'mast', minX: x - half, minY: foot, minZ: z - half, maxX: x + half, maxY: top, maxZ: z + half });
    }
  }

  // ---------------------------------------------------------------- plant on roofs

  /**
   * Stair heads and plant on the roofs the player looks down on: what gives a roof far below
   * its scale. Each roof is quartered and every kind of thing gets a quarter to itself, so
   * nothing needs to be kept apart. Whatever stands on a roof counts as part of it for the
   * rules, so a roof with no room above it stays bare.
   */
  private furnish(kept: readonly Building[]): void {
    const rng = this.rng;
    const overlooked = kept.filter((building) => building.distance < FURNISHED_WITHIN && !building.tower && building.top < this.rules.highestEye);
    overlooked.sort((a, b) => a.distance - b.distance);
    let structures = 0;

    for (const building of overlooked) {
      const { rect, top } = building;
      const headroom = Math.min(building.limit, building.low ? this.rules.unreachableBelow : Infinity) - top;
      const width = rect.maxX - rect.minX;
      const depth = rect.maxZ - rect.minZ;
      if (Math.min(width, depth) < FURNITURE_ROOF) continue;

      const midX = Math.round((rect.minX + rect.maxX) / 2 / MODULE) * MODULE;
      const midZ = Math.round((rect.minZ + rect.maxZ) / 2 / MODULE) * MODULE;
      const west = rect.minX + ROOF_MARGIN;
      const east = rect.maxX - ROOF_MARGIN;
      const north = rect.minZ + ROOF_MARGIN;
      const south = rect.maxZ - ROOF_MARGIN;
      const gap = MODULE / 2;
      const quarters: PlanRect[] = [
        { minX: west, minZ: north, maxX: midX - gap, maxZ: midZ - gap },
        { minX: midX + gap, minZ: north, maxX: east, maxZ: midZ - gap },
        { minX: west, minZ: midZ + gap, maxX: midX - gap, maxZ: south },
        { minX: midX + gap, minZ: midZ + gap, maxX: east, maxZ: south },
      ];
      for (let i = quarters.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [quarters[i], quarters[j]] = [quarters[j], quarters[i]];
      }

      // A stair head: a small blank box with a cap.
      if (structures < ROOF_STRUCTURE_BUDGET && headroom >= STOREY && Math.min(width, depth) >= STAIR_HEAD_ROOF) {
        const turned = rng() < 0.5;
        const place = this.placeIn(quarters[0], STAIR_HEAD[turned ? 1 : 0], STAIR_HEAD[turned ? 0 : 1], MODULE);
        if (place) {
          this.boxes.push({
            box: { minX: place.minX, minY: top, minZ: place.minZ, maxX: place.maxX, maxY: top + STOREY, maxZ: place.maxZ, pattern: 'blank', tint: building.tint, crown: 0, coping: 'line', roof: 'cap' },
            distance: building.distance,
          });
          structures++;
        }
      }

      // A row of air-handling units along the longer side of their quarter.
      if (headroom >= UNIT_SIZE[1] && rng() < 0.8) {
        const cell = quarters[1];
        const rowAlongX = cell.maxX - cell.minX >= cell.maxZ - cell.minZ;
        const room = rowAlongX ? cell.maxX - cell.minX : cell.maxZ - cell.minZ;
        const count = Math.min(1 + Math.floor(rng() * 3), Math.floor((room + UNIT_GAP) / (UNIT_SIZE[0] + UNIT_GAP)));
        const length = count * UNIT_SIZE[0] + (count - 1) * UNIT_GAP;
        const row = count > 0 ? this.placeIn(cell, rowAlongX ? length : UNIT_SIZE[2], rowAlongX ? UNIT_SIZE[2] : length, HALF_MODULE) : null;
        for (let i = 0; row && i < count; i++) {
          const offset = i * (UNIT_SIZE[0] + UNIT_GAP);
          this.furniture.push({
            kind: 'unit',
            minX: rowAlongX ? row.minX + offset : row.minX,
            minY: top,
            minZ: rowAlongX ? row.minZ : row.minZ + offset,
            maxX: rowAlongX ? row.minX + offset + UNIT_SIZE[0] : row.maxX,
            maxY: top + UNIT_SIZE[1],
            maxZ: rowAlongX ? row.maxZ : row.minZ + offset + UNIT_SIZE[0],
          });
        }
      }

      // A tank, or a duct run, or neither.
      const third = rng();
      if (third < 0.3) {
        const radius = rng() < 0.5 ? MODULE : 1.25 * MODULE;
        const height = lerp(TANK_HEIGHT[0], TANK_HEIGHT[1], rng());
        const place = headroom >= height ? this.placeIn(quarters[2], 2 * radius, 2 * radius, HALF_MODULE) : null;
        if (place) this.furniture.push({ kind: 'tank', minX: place.minX, minY: top, minZ: place.minZ, maxX: place.maxX, maxY: top + height, maxZ: place.maxZ });
      } else if (third < 0.6 && headroom >= DUCT_LIFT + DUCT_SECTION) {
        const cell = quarters[2];
        const runAlongX = cell.maxX - cell.minX >= cell.maxZ - cell.minZ;
        const length = Math.floor(((runAlongX ? cell.maxX - cell.minX : cell.maxZ - cell.minZ) * (0.6 + 0.4 * rng())) / MODULE) * MODULE;
        const place = length >= 3 * MODULE ? this.placeIn(cell, runAlongX ? length : DUCT_SECTION, runAlongX ? DUCT_SECTION : length, HALF_MODULE) : null;
        if (place) {
          this.furniture.push({ kind: 'duct', minX: place.minX, minY: top + DUCT_LIFT, minZ: place.minZ, maxX: place.maxX, maxY: top + DUCT_LIFT + DUCT_SECTION, maxZ: place.maxZ });
        }
      }

      // Now and then a mast.
      const mastHeight = lerp(MAST_HEIGHT[0], MAST_HEIGHT[1], rng());
      if (rng() < 0.14 && headroom >= mastHeight) {
        const place = this.placeIn(quarters[3], MAST_WIDTH, MAST_WIDTH, HALF_MODULE);
        if (place) this.furniture.push({ kind: 'mast', minX: place.minX, minY: top, minZ: place.minZ, maxX: place.maxX, maxY: top + mastHeight, maxZ: place.maxZ });
      }
    }
  }

  /** Somewhere inside `cell` for a footprint of the given size, with its corner on the `grid`; null if it does not fit. */
  private placeIn(cell: PlanRect, sizeX: number, sizeZ: number, grid: number): PlanRect | null {
    const ROUNDING = 1e-9;
    const firstX = Math.ceil(cell.minX / grid - ROUNDING);
    const firstZ = Math.ceil(cell.minZ / grid - ROUNDING);
    const stepsX = Math.floor((cell.maxX - sizeX) / grid + ROUNDING) - firstX;
    const stepsZ = Math.floor((cell.maxZ - sizeZ) / grid + ROUNDING) - firstZ;
    if (stepsX < 0 || stepsZ < 0) return null;
    const minX = (firstX + Math.floor(this.rng() * (stepsX + 1))) * grid;
    const minZ = (firstZ + Math.floor(this.rng() * (stepsZ + 1))) * grid;
    return { minX, minZ, maxX: minX + sizeX, maxZ: minZ + sizeZ };
  }
}

/** Plans the city round a course. The same course always gives the same plan. */
export function planCity(level: LevelData): CityPlan {
  return new Planner(level).plan();
}
