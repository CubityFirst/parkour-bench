import { SUN_DIRECTION } from '../render/Atmosphere';
import { cablePoint } from '../player/ParkourSystem';
import { STREET_Y, type Box, type BuildingSpec, type CourseData, type FacadeStyle, type Finish, type Part } from './CourseBuilder';
import type { Solid } from './CollisionWorld';

export interface CityData {
  buildings: BuildingSpec[];
  parts: Part[];
  /** Collision for the few towers a player could conceivably touch. */
  solids: Solid[];
}

interface Footprint {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Fills the space around the course with a deterministic city. Buildings beside
 * the route are kept well below it, or are towers placed so they do not put the
 * roofs in shade; further out they grow into a skyline.
 */
export function generateCity(course: CourseData): CityData {
  const random = mulberry32(20417);
  const city: CityData = { buildings: [], parts: [], solids: [] };
  const route = routeFootprints(course);

  const centreX = 20;
  const centreZ = -200;

  // Neighbourhood: small, tightly packed lots.
  for (let gx = -15; gx <= 15; gx++) {
    for (let gz = -18; gz <= 18; gz++) {
      const w = 15 + random() * 11;
      const d = 15 + random() * 11;
      const x = centreX + gx * 25 + (random() - 0.5) * 4;
      const z = centreZ + gz * 25 + (random() - 0.5) * 4;
      const lot = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
      const nearest = nearestRoute(route, lot);
      if (nearest.distance < 3.5) continue;
      const tall = nearest.distance > 9 && random() < 0.34;
      let top = nearest.floor - 17 - random() * random() * 42;
      if (tall) {
        const height = nearest.y + 6 + random() * (20 + Math.min(60, nearest.distance * 0.6));
        if (!shadesRoute(route, lot, height)) top = height;
      }
      addBuilding(city, random, lot, Math.max(top, STREET_Y + 14), nearest.distance < 170);
      if (top > nearest.y && nearest.distance < 45) city.solids.push({ ...lot, minY: STREET_Y, maxY: top });
    }
  }

  // Skyline: larger lots, taller the closer they are to one of a few districts.
  const districts = [
    { x: -150, z: -820, r: 330, h: 165 },
    { x: 420, z: -760, r: 260, h: 130 },
    { x: 760, z: -260, r: 300, h: 150 },
    { x: -680, z: -420, r: 320, h: 170 },
    { x: -420, z: 260, r: 300, h: 110 },
  ];
  for (let gx = -26; gx <= 26; gx++) {
    for (let gz = -26; gz <= 26; gz++) {
      const x = centreX + gx * 46 + (random() - 0.5) * 14;
      const z = centreZ + gz * 46 + (random() - 0.5) * 14;
      if (Math.abs(x - centreX) < 400 && Math.abs(z - centreZ) < 476) continue;
      if (Math.hypot(x - centreX, z - centreZ) > 1180) continue;
      let height = 32 + random() * 46;
      for (const c of districts) {
        const t = Math.max(0, 1 - Math.hypot(x - c.x, z - c.z) / c.r);
        height += c.h * t * (0.35 + 0.9 * random());
      }
      const w = 22 + random() * 16;
      const d = 22 + random() * 16;
      addBuilding(city, random, { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }, STREET_Y + height, false);
    }
  }
  return city;
}

function addBuilding(city: CityData, random: () => number, lot: Footprint, top: number, detailed: boolean): void {
  const roll = random();
  const style: FacadeStyle = roll < 0.34 ? 0 : roll < 0.6 ? 1 : roll < 0.84 ? 2 : 3;
  const shade = random() < 0.76 ? random() * 0.14 : 0.3 + random() * 0.5;
  const seed = random();
  const main: BuildingSpec = { ...lot, minY: STREET_Y, maxY: top, style, seed, shade };
  city.buildings.push(main);

  // Tall buildings step back towards the top.
  const height = top - STREET_Y;
  if (height > 95 && random() < 0.6) {
    const inset = 2.5 + random() * 3;
    const extra = height * (0.08 + random() * 0.2);
    const upper = shrink(lot, inset);
    city.buildings.push({ ...upper, minY: top - 1, maxY: top + extra, style, seed: seed + 0.1, shade });
    if (random() < 0.5) {
      const x = (lot.minX + lot.maxX) / 2;
      const z = (lot.minZ + lot.maxZ) / 2;
      city.parts.push({ shape: 'tube', finish: 'white', from: [x, top + extra, z], to: [x, top + extra + 12 + random() * 16, z], radius: 0.35 });
    }
  }
  if (detailed) addRoofscape(city.parts, random, lot, top);
}

/** Parapet rim, plant and the occasional billboard for roofs that are seen from above. */
function addRoofscape(parts: Part[], random: () => number, lot: Footprint, top: number): void {
  const box = (finish: Finish, minX: number, maxX: number, minZ: number, maxZ: number, minY: number, maxY: number) =>
    parts.push({ shape: 'box', finish, minX, maxX, minZ, maxZ, minY, maxY });
  const t = 0.4;
  box('white', lot.minX, lot.maxX, lot.minZ, lot.minZ + t, top, top + 0.8);
  box('white', lot.minX, lot.maxX, lot.maxZ - t, lot.maxZ, top, top + 0.8);
  box('white', lot.minX, lot.minX + t, lot.minZ + t, lot.maxZ - t, top, top + 0.8);
  box('white', lot.maxX - t, lot.maxX, lot.minZ + t, lot.maxZ - t, top, top + 0.8);

  const inner = shrink(lot, 2);
  const spot = (w: number, d: number) => ({
    x: inner.minX + random() * Math.max(0.1, inner.maxX - inner.minX - w),
    z: inner.minZ + random() * Math.max(0.1, inner.maxZ - inner.minZ - d),
  });
  const hut = { w: 4 + random() * 4, d: 4 + random() * 4, h: 2.4 + random() * 2.4 };
  const at = spot(hut.w, hut.d);
  box('plaster', at.x, at.x + hut.w, at.z, at.z + hut.d, top, top + hut.h);
  box('white', at.x - 0.2, at.x + hut.w + 0.2, at.z - 0.2, at.z + hut.d + 0.2, top + hut.h, top + hut.h + 0.25);
  const units = 2 + Math.floor(random() * 5);
  const row = spot(units * 2.2, 2);
  for (let i = 0; i < units; i++) {
    const x = row.x + i * 2.2;
    if (x + 1.7 > lot.maxX - 1) break;
    box('white', x, x + 1.7, row.z, row.z + 1.5, top + 0.15, top + 1.25);
    box('dark', x + 0.2, x + 1.5, row.z + 0.2, row.z + 1.3, top + 1.25, top + 1.32);
  }
  if (random() < 0.5) {
    const p = spot(0.6, 6);
    box('steel', p.x, p.x + 0.6, inner.minZ, inner.maxZ, top + 0.3, top + 0.8);
  }

  // Billboards carry colour into the distance; never red, which is reserved for the route.
  if (random() < 0.13) {
    const finish: Finish = random() < 0.55 ? 'blue' : 'amber';
    const width = Math.min(12, lot.maxX - lot.minX - 4);
    const x = lot.minX + 2;
    const z = lot.maxZ - 1.6;
    box('steel', x + 0.8, x + 1, z - 0.3, z - 0.1, top, top + 6);
    box('steel', x + width - 1, x + width - 0.8, z - 0.3, z - 0.1, top, top + 6);
    box(finish, x, x + width, z, z + 0.3, top + 1.6, top + 6.4);
    // An abstract mark rather than lettering.
    const bars = 3 + Math.floor(random() * 3);
    for (let i = 0; i < bars; i++) {
      box('white', x + 1 + i * 1.3, x + 1.8 + i * 1.3, z + 0.28, z + 0.36, top + 2.6, top + 3.6 + random() * 1.8);
    }
  }
}

interface RouteFootprint extends Footprint {
  y: number;
}

function routeFootprints(course: CourseData): RouteFootprint[] {
  const list: RouteFootprint[] = course.buildings.map((b: Box) => ({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY }));
  for (const p of course.parts) {
    if (p.shape === 'box' && p.maxX - p.minX > 1 && p.maxZ - p.minZ > 10) list.push({ ...p, y: p.maxY });
  }
  for (const cable of course.cables) {
    for (let i = 0; i <= 24; i++) {
      const p = cablePoint(cable, i / 24);
      list.push({ minX: p.x - 5, maxX: p.x + 5, minZ: p.z - 3, maxZ: p.z + 3, y: p.y - 3 });
    }
  }
  // Neighbouring towers that carry wall runs are taller than the route; treat them at route height.
  return list.map((r) => ({ ...r, y: Math.min(r.y, 1) }));
}

function nearestRoute(route: RouteFootprint[], lot: Footprint): { distance: number; y: number; floor: number } {
  let distance = Infinity;
  let y = 0;
  let floor = Infinity;
  for (const r of route) {
    const dx = Math.max(r.minX - lot.maxX, lot.minX - r.maxX, 0);
    const dz = Math.max(r.minZ - lot.maxZ, lot.minZ - r.maxZ, 0);
    const d = Math.hypot(dx, dz);
    if (d < distance) {
      distance = d;
      y = r.y;
    }
    if (d < 40) floor = Math.min(floor, r.y);
  }
  return { distance, y, floor: Math.min(floor, y) };
}

/** Would a building of this height throw its shadow across the course? */
function shadesRoute(route: RouteFootprint[], lot: Footprint, top: number): boolean {
  return route.some((r) => {
    const reach = Math.max(0, top - r.y) / SUN_DIRECTION.y;
    const sx = -SUN_DIRECTION.x * reach;
    const sz = -SUN_DIRECTION.z * reach;
    for (let t = 0; t <= 1; t += 0.1) {
      if (lot.minX + sx * t < r.maxX && lot.maxX + sx * t > r.minX && lot.minZ + sz * t < r.maxZ && lot.maxZ + sz * t > r.minZ) return true;
    }
    return false;
  });
}

function shrink(lot: Footprint, by: number): Footprint {
  return { minX: lot.minX + by, maxX: lot.maxX - by, minZ: lot.minZ + by, maxZ: lot.maxZ - by };
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
