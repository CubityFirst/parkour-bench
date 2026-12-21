import type { FacadeStyle } from './Facade';
import type { LevelLayout } from './LevelLayout';

/**
 * Decides where everything in the city goes, as plain numbers. No rendering
 * here: CityGenerator and CityProps turn this into meshes.
 */

export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }

/** Solid shapes a building is put together from. All fill a unit cube. */
export type PartShape = 'box' | 'octagon' | 'taper' | 'wedge';

export interface Part extends Rect {
  shape: PartShape;
  style: FacadeStyle;
  bottom: number;
  top: number;
  tint: number;
  /** Turn about the vertical axis. Only far towers use it. */
  yaw: number;
}

export interface Building {
  parts: Part[];
  /** Metres to the nearest piece of the course. */
  distance: number;
  /** Unit vector pointing at that piece. */
  towards: { x: number; z: number };
}

export interface CityPlan {
  blocks: Rect[];
  /** Centre lines and widths of the streets. */
  avenues: Street[];
  streets: Street[];
  buildings: Building[];
  /** Far towers, and the low roofs between them that hide the ground. */
  skyline: Building[];
  landmarks: Landmark[];
  extent: Rect;
}

export interface Street { at: number; width: number }

export interface Landmark {
  kind: 'mast' | 'crane';
  x: number;
  z: number;
  /** Roof the landmark stands on. */
  base: number;
  height: number;
  yaw: number;
}

export type Random = () => number;

/** Small seeded generator: the city is the same on every visit. */
export function createRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Nothing in the city comes closer to the course than this. */
const CLEARANCE = 15;
const FLOOR = 4;
const EXTENT: Rect = { minX: -480, maxX: 600, minZ: -930, maxZ: 420 };

/** Streets are placed by hand near the course so its gaps look down on them. */
const AVENUES: Street[] = [-474, -398, -322, -246, -172, -98, -22, 54, 136, 212, 288, 364, 440, 516, 592]
  .map((at, i) => ({ at, width: i % 3 === 0 ? 24 : 16 }));
const STREETS: Street[] = [412, 336, 262, 190, 120, 50, -24, -99, -180, -277, -396, -500, -576, -650, -724, -798, -872, -926]
  .map((at) => ({ at, width: at === -277 ? 26 : 14 }));

/** Directions the runner faces: kept low so the skyline stays in view. */
const VISTAS: Rect[] = [
  { minX: -55, maxX: 60, minZ: -470, maxZ: -165 },
  { minX: 122, maxX: 440, minZ: -205, maxZ: -95 },
  { minX: 40, maxX: 155, minZ: -800, maxZ: -485 },
];

const LANDMARKS: Landmark[] = [
  { kind: 'mast', x: -34, z: -338, base: -23, height: 104, yaw: 0 },
  { kind: 'crane', x: 262, z: -118, base: -31, height: 92, yaw: 2.5 },
  { kind: 'crane', x: 52, z: -690, base: -43, height: 112, yaw: 0.7 },
];
const LANDMARK_LOT = 15;

const TINTS = [0xffffff, 0xf4f7fb, 0xe6edf5, 0xd8e2ec, 0xfff8ee, 0xeef0ee, 0xccd8e4];

interface Obstacle extends Rect { y: number }

export function planCity(layout: LevelLayout): CityPlan {
  const random = createRandom(7411);
  const route = routeObstacles(layout);
  const buildings: Building[] = [];
  const blocks: Rect[] = [];

  for (const landmark of LANDMARKS) {
    const lot = around(landmark.x, landmark.z, LANDMARK_LOT * 2, LANDMARK_LOT * 2);
    buildings.push({ parts: [part(lot, 'grid', layout.streetY, landmark.base, 0xffffff)], ...nearest(route, lot) });
  }

  for (let i = 0; i + 1 < AVENUES.length; i++) {
    for (let j = 0; j + 1 < STREETS.length; j++) {
      const block: Rect = {
        minX: AVENUES[i].at + AVENUES[i].width / 2, maxX: AVENUES[i + 1].at - AVENUES[i + 1].width / 2,
        minZ: STREETS[j + 1].at + STREETS[j + 1].width / 2, maxZ: STREETS[j].at - STREETS[j].width / 2,
      };
      blocks.push(block);
      for (const lot of splitLots(inset(block, 3.5), route, random)) {
        const building = planBuilding(lot, route, layout.streetY, random);
        if (building) buildings.push(building);
      }
    }
  }

  return {
    blocks, avenues: AVENUES, streets: STREETS, buildings, extent: EXTENT, landmarks: LANDMARKS,
    skyline: planSkyline(route, layout.streetY, random),
  };
}

/** Roofs of the course, plus the straight lines the runner flies between them. */
function routeObstacles(layout: LevelLayout): Obstacle[] {
  const roofs = layout.solids.filter((s) => s.kind === 'building' || s.kind === 'wallrun');
  const obstacles: Obstacle[] = roofs.map((s) => ({ minX: s.minX, maxX: s.maxX, minZ: s.minZ, maxZ: s.maxZ, y: s.maxY }));
  const addLine = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): void => {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 3);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      obstacles.push({ minX: x - 1, maxX: x + 1, minZ: z - 1, maxZ: z + 1, y: ay + (by - ay) * t });
    }
  };
  for (let i = 0; i + 1 < roofs.length; i++) {
    const [a, b] = [roofs[i], roofs[i + 1]];
    addLine((a.minX + a.maxX) / 2, a.maxY, (a.minZ + a.maxZ) / 2, (b.minX + b.maxX) / 2, b.maxY, (b.minZ + b.maxZ) / 2);
  }
  for (const { start, end } of layout.zipLines) addLine(start.x, start.y - 3, start.z, end.x, end.y - 3, end.z);
  return obstacles;
}

interface Nearest { distance: number; towards: { x: number; z: number }; routeY: number }

function nearest(route: Obstacle[], rect: Rect): Nearest {
  let distance = Infinity;
  let closest = route[0];
  for (const obstacle of route) {
    const dx = Math.max(obstacle.minX - rect.maxX, rect.minX - obstacle.maxX, 0);
    const dz = Math.max(obstacle.minZ - rect.maxZ, rect.minZ - obstacle.maxZ, 0);
    const d = Math.hypot(dx, dz);
    if (d < distance) {
      distance = d;
      closest = obstacle;
    }
  }
  const x = (closest.minX + closest.maxX - rect.minX - rect.maxX) / 2;
  const z = (closest.minZ + closest.maxZ - rect.minZ - rect.maxZ) / 2;
  const length = Math.hypot(x, z) || 1;
  return { distance, towards: { x: x / length, z: z / length }, routeY: closest.y };
}

/** Halves a block until its pieces are building sized and clear of the course. */
function splitLots(area: Rect, route: Obstacle[], random: Random): Rect[] {
  const width = area.maxX - area.minX;
  const depth = area.maxZ - area.minZ;
  const { distance } = nearest(route, area);
  const blocked = distance < CLEARANCE || LANDMARKS.some((l) => overlaps(area, around(l.x, l.z, LANDMARK_LOT * 2 + 6, LANDMARK_LOT * 2 + 6)));
  if (blocked && Math.max(width, depth) < 26) return [];

  const target = distance > 200 ? 62 : 34 + random() * 26;
  if (!blocked && Math.max(width, depth) <= target) return [area];

  const alley = random() < 0.6 ? 0 : 1.5;
  const cut = 0.4 + random() * 0.2;
  const [first, second] = [{ ...area }, { ...area }];
  if (width > depth) {
    const x = area.minX + width * cut;
    first.maxX = x - alley;
    second.minX = x + alley;
  } else {
    const z = area.minZ + depth * cut;
    first.maxZ = z - alley;
    second.minZ = z + alley;
  }
  return [...splitLots(first, route, random), ...splitLots(second, route, random)];
}

/** Roof height relative to the course. Close by it is always out of reach. */
function pickRise(distance: number, inVista: boolean, random: Random): number {
  const r = random();
  if (distance < 42) return -(11 + 24 * r);
  if (inVista) return -26 + (12 + distance * 0.09) * r;
  if (distance < 110) return random() < 0.22 && distance > 55 ? 8 + 16 * r : -24 + 26 * r;
  if (distance < 230) return random() < 0.25 ? 18 + 36 * r : -24 + 40 * r;
  return random() < 0.3 ? 30 + 60 * r : -28 + 56 * r;
}

const NEAR_STYLES: FacadeStyle[] = ['bands', 'bands', 'bands', 'grid', 'grid', 'grid', 'ribs', 'ribs', 'dark', 'dark', 'glass'];
const FAR_STYLES: FacadeStyle[] = ['glass', 'glass', 'glass', 'glass', 'bands', 'bands', 'ribs', 'ribs', 'dark', 'grid'];

function planBuilding(lot: Rect, route: Obstacle[], streetY: number, random: Random): Building | null {
  const near = nearest(route, lot);
  const width = lot.maxX - lot.minX;
  const depth = lot.maxZ - lot.minZ;
  if (Math.min(width, depth) < 11) return null;

  const x = (lot.minX + lot.maxX) / 2;
  const z = (lot.minZ + lot.maxZ) / 2;
  const inVista = VISTAS.some((v) => x > v.minX && x < v.maxX && z > v.minZ && z < v.maxZ);
  const roof = near.routeY + pickRise(near.distance, inVista, random);
  // Whole floors, so the wall always ends on a solid strip above the windows.
  const top = Math.floor(roof / FLOOR) * FLOOR;

  const style = pick(top > 20 ? FAR_STYLES : NEAR_STYLES, random);
  const tint = pick(TINTS, random);
  const parts: Part[] = [];
  const kind = random();
  if (kind < 0.42 || Math.min(width, depth) < 18) {
    parts.push(part(lot, style, streetY, top, tint));
  } else if (kind < 0.72) {
    // Stepped: a broad base with one or two smaller storeys on top.
    const lower = top - FLOOR * (2 + Math.floor(random() * 4));
    parts.push(part(lot, style, streetY, lower, tint));
    const upper = shrink(lot, 0.55 + random() * 0.25, random);
    parts.push(part(upper, style, lower, top, tint));
    if (random() < 0.35) parts.push(part(shrink(upper, 0.55, random), style, top, top + FLOOR, tint));
  } else {
    // L-shaped: two wings of different height sharing a corner.
    const split = 0.4 + random() * 0.2;
    const lower = top - FLOOR * (1 + Math.floor(random() * 5));
    const tall = random() < 0.5
      ? { ...lot, maxX: lot.minX + width * split }
      : { ...lot, minX: lot.maxX - width * split };
    const wing = tall.minX === lot.minX ? { ...lot, minX: tall.maxX } : { ...lot, maxX: tall.minX };
    if (random() < 0.5) wing.maxZ = lot.minZ + depth * 0.6;
    parts.push(part(tall, style, streetY, top, tint), part(wing, style, streetY, lower, tint));
  }
  return { parts, distance: near.distance, towards: near.towards };
}

/** Hazy towers far outside the street grid, denser and taller in clusters. */
function planSkyline(route: Obstacle[], streetY: number, random: Random): Building[] {
  const result: Building[] = [];
  const centre = { x: 50, z: -225 };
  // Bearing (0 = north, clockwise), spread and extra height of each district.
  const districts = [
    { bearing: -0.32, spread: 0.2, rise: 135 }, { bearing: 0.3, spread: 0.16, rise: 100 },
    { bearing: 1.35, spread: 0.24, rise: 130 }, { bearing: 2.4, spread: 0.3, rise: 90 },
    { bearing: -1.5, spread: 0.3, rise: 105 }, { bearing: 3.6, spread: 0.3, rise: 80 },
  ];

  for (let i = 0; i < 1500; i++) {
    const bearing = random() * Math.PI * 2;
    const radius = 480 + 900 * Math.sqrt(random());
    const x = centre.x + Math.sin(bearing) * radius;
    const z = centre.z - Math.cos(bearing) * radius;
    const isTower = i < 480;
    const size = isTower ? 30 + random() * 34 : 34 + random() * 50;
    const lot = around(x, z, size, size * (0.7 + random() * 0.5));
    const near = nearest(route, lot);
    if (near.distance < 340 || overlaps(lot, EXTENT)) continue;

    if (!isTower) {
      const top = -62 + random() * 60;
      result.push({ parts: [part(lot, pick(NEAR_STYLES, random), streetY, top, pick(TINTS, random))], distance: near.distance, towards: near.towards });
      continue;
    }
    if (result.some((b) => overlaps(b.parts[0], lot))) continue;
    let lift = 0;
    for (const d of districts) {
      const off = Math.atan2(Math.sin(bearing - d.bearing), Math.cos(bearing - d.bearing)) / d.spread;
      lift += d.rise * Math.exp(-off * off);
    }
    const top = 18 + random() * 60 + lift * (0.4 + 1.3 * random());
    result.push({ parts: planTower(lot, streetY, top, random), distance: near.distance, towards: near.towards });
  }
  return result;
}

function planTower(lot: Rect, streetY: number, top: number, random: Random): Part[] {
  const style = pick(FAR_STYLES, random);
  const tint = pick(TINTS, random);
  const form = Math.floor(random() * 7);
  // Parts turn about their own middle, so forms with off-centre parts stay square.
  const yaw = form !== 2 && form !== 5 && random() < 0.3 ? (random() - 0.5) * 1.2 : 0;
  const make = (rect: Rect, bottom: number, height: number, shape: PartShape = 'box'): Part => ({ ...part(rect, style, bottom, height, tint, shape), yaw });
  const rise = top - streetY;

  switch (form) {
    case 0: // Slim taper with a needle.
      return [make(lot, streetY, top, 'taper'), make(centred(lot, 0.3), top, top + rise * 0.1, 'taper'), make(centred(lot, 0.06), top + rise * 0.1, top + rise * 0.3)];
    case 1: // Round tower with a crown.
      return [make(lot, streetY, top, 'octagon'), make(centred(lot, 0.72), top, top + 9, 'octagon')];
    case 2: // Twins on a shared base.
      return twins(lot, streetY, top, make);
    case 3: // One sloped crown.
      return [make(lot, streetY, top - 26, 'box'), make(lot, top - 26, top, 'wedge')];
    case 4: { // Three setbacks and a mast.
      const middle = centred(lot, 0.76);
      const crown = centred(lot, 0.5);
      return [make(lot, streetY, top - rise * 0.34), make(middle, top - rise * 0.34, top - rise * 0.12), make(crown, top - rise * 0.12, top), make(centred(lot, 0.05), top, top + rise * 0.16)];
    }
    case 5: { // Notched: the core stands above two shoulders.
      const core = { ...lot, minX: mix(lot.minX, lot.maxX, 0.3), maxX: mix(lot.minX, lot.maxX, 0.72) };
      return [make(lot, streetY, top - 18), make(core, top - 18, top)];
    }
    default:
      return [make(lot, streetY, top), make(centred(lot, 0.6), top, top + 6)];
  }
}

function twins(lot: Rect, streetY: number, top: number, make: (rect: Rect, bottom: number, top: number) => Part): Part[] {
  const west = { ...lot, maxX: mix(lot.minX, lot.maxX, 0.4) };
  const east = { ...lot, minX: mix(lot.minX, lot.maxX, 0.6) };
  const link = { minX: west.maxX, maxX: east.minX, minZ: mix(lot.minZ, lot.maxZ, 0.35), maxZ: mix(lot.minZ, lot.maxZ, 0.65) };
  return [make(west, streetY, top), make(east, streetY, top - 10), make(link, mix(streetY, top, 0.62), mix(streetY, top, 0.68))];
}

// ------------------------------------------------------------------- helpers

function part(rect: Rect, style: FacadeStyle, bottom: number, top: number, tint: number, shape: PartShape = 'box'): Part {
  return { minX: rect.minX, maxX: rect.maxX, minZ: rect.minZ, maxZ: rect.maxZ, shape, style, bottom, top, tint, yaw: 0 };
}

export function pick<T>(list: readonly T[], random: Random): T {
  return list[Math.floor(random() * list.length)];
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const around = (x: number, z: number, width: number, depth: number): Rect =>
  ({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });

const inset = (r: Rect, by: number): Rect => ({ minX: r.minX + by, maxX: r.maxX - by, minZ: r.minZ + by, maxZ: r.maxZ - by });

const centred = (r: Rect, scale: number): Rect =>
  around((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2, (r.maxX - r.minX) * scale, (r.maxZ - r.minZ) * scale);

/** A smaller rectangle somewhere inside, often flush with one side. */
function shrink(r: Rect, scale: number, random: Random): Rect {
  const width = (r.maxX - r.minX) * scale;
  const depth = (r.maxZ - r.minZ) * scale;
  const x = r.minX + (r.maxX - r.minX - width) * pick([0.15, 0.5, 0.85], random);
  const z = r.minZ + (r.maxZ - r.minZ - depth) * pick([0.15, 0.5, 0.85], random);
  return { minX: x, maxX: x + width, minZ: z, maxZ: z + depth };
}

const overlaps = (a: Rect, b: Rect): boolean => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
