/**
 * Decides where everything in the surrounding city goes. Pure data (no DOM, no Three.js
 * objects), so the keep-out rules can be checked in Node.
 *
 * Rules: nothing stands within KEEP_OUT_MARGIN of a course solid or under the zipline, and
 * buildings ahead of the runner stay below the course roofs so the route reads against sky.
 */
import { createRandom, type Random } from './random';
import type { FacadeStyle } from './textures';
import type { Box, Heading, LevelData, Vec3 } from './types';

export const BLOCK_PITCH = 44;
export const STREET_WIDTH = 12;
export const KEEP_OUT_MARGIN = 7;
export const ZIPLINE_MARGIN = 16;

const CITY_REACH = 780;
const DETAIL_REACH = 110;
const CLUTTER_REACH = 270;
const SHADOW_REACH = 90;

export type CityLook = FacadeStyle | 'glass';

export interface CityBuilding {
  box: Box;
  look: CityLook;
  tint: number;
  round: boolean;
  /** Close enough to the course for its shadow to be seen. */
  casts: boolean;
}

/** A small coloured box or cylinder: roof clutter, parapets, cars. */
export interface CityProp {
  shape: 'box' | 'cylinder' | 'louvre';
  box: Box;
  color: number;
  casts: boolean;
}

export interface CityBillboard {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  /** Rotation about +Y; 0 faces +Z. */
  yaw: number;
  variant: number;
}

export interface CityMast {
  x: number;
  z: number;
  baseY: number;
  height: number;
}

export interface CityLayout {
  buildings: CityBuilding[];
  props: CityProp[];
  billboards: CityBillboard[];
  masts: CityMast[];
  flags: { x: number; y: number; z: number; height: number }[];
  steam: Vec3[];
}

interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface Corridor {
  rect: Rect;
  /** Ceiling for buildings inside it. */
  cap: number;
}

const HEADINGS: Record<Heading, [number, number]> = {
  '+x': [1, 0],
  '-x': [-1, 0],
  '+z': [0, 1],
  '-z': [0, -1],
};

const overlaps = (a: Rect, b: Rect): boolean =>
  a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

const grow = (r: Rect, by: number): Rect => ({
  minX: r.minX - by,
  maxX: r.maxX + by,
  minZ: r.minZ - by,
  maxZ: r.maxZ + by,
});

const rectDistance = (a: Rect, b: Rect): number =>
  Math.hypot(Math.max(0, b.minX - a.maxX, a.minX - b.maxX), Math.max(0, b.minZ - a.maxZ, a.minZ - b.maxZ));

/** Shortest XZ distance from a rectangle to a line segment (sampled, which is plenty here). */
export function segmentDistance(r: Rect, from: Vec3, to: Vec3): number {
  let best = Infinity;
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = from.x + (to.x - from.x) * t;
    const z = from.z + (to.z - from.z) * t;
    best = Math.min(best, rectDistance(r, { minX: x, maxX: x, minZ: z, maxZ: z }));
  }
  return best;
}

export class CourseZones {
  private readonly keepOut: Rect[];
  /** Short corridors ahead of each arrow: nothing may rise near deck height there. */
  private readonly near: Corridor[] = [];
  /** Long narrow corridors: no towers blocking the view down the route. */
  private readonly far: Corridor[] = [];
  private readonly roofs: Box[];
  readonly bounds: Rect;

  constructor(private readonly level: LevelData) {
    this.roofs = level.solids.filter((s) => s.style === 'tower');
    this.keepOut = level.solids.map((s) => grow(s, KEEP_OUT_MARGIN));
    for (const d of level.decor) {
      if (d.type === 'crane') this.keepOut.push(grow({ minX: d.x, maxX: d.x, minZ: d.z, maxZ: d.z }, 12));
      if (d.type !== 'arrow') continue;
      const [fx, fz] = HEADINGS[d.heading];
      const corridor = (length: number, half: number): Rect => ({
        minX: Math.min(d.x, d.x + fx * length) - Math.abs(fz) * half,
        maxX: Math.max(d.x, d.x + fx * length) + Math.abs(fz) * half,
        minZ: Math.min(d.z, d.z + fz * length) - Math.abs(fx) * half,
        maxZ: Math.max(d.z, d.z + fz * length) + Math.abs(fx) * half,
      });
      this.near.push({ rect: corridor(90, 24), cap: d.y - 9 });
      this.far.push({ rect: corridor(330, 30), cap: d.y + 4 });
    }
    this.bounds = {
      minX: Math.min(...level.solids.map((s) => s.minX)),
      maxX: Math.max(...level.solids.map((s) => s.maxX)),
      minZ: Math.min(...level.solids.map((s) => s.minZ)),
      maxZ: Math.max(...level.solids.map((s) => s.maxZ)),
    };
  }

  blocked(r: Rect): boolean {
    if (this.keepOut.some((zone) => overlaps(zone, r))) return true;
    return this.level.ziplines.some((z) => segmentDistance(r, z.from, z.to) < ZIPLINE_MARGIN);
  }

  /** True where a course building reaches down to street level. */
  insideBuilding(r: Rect): boolean {
    return this.level.solids.some((s) => s.minY < 5 && overlaps(s, r));
  }

  /** Distance to the closest course roof, and that roof's height. */
  nearest(r: Rect): { distance: number; top: number } {
    let distance = Infinity;
    let top = 55;
    for (const roof of this.roofs) {
      const d = rectDistance(r, roof);
      if (d < distance - 0.01 || (d < distance + 0.01 && roof.maxY < top)) {
        distance = d;
        top = roof.maxY;
      }
    }
    return { distance, top };
  }

  /** Highest a building on this footprint may reach. */
  ceiling(r: Rect): number {
    let cap = Infinity;
    for (const list of [this.near, this.far]) {
      for (const corridor of list) if (overlaps(corridor.rect, r)) cap = Math.min(cap, corridor.cap);
    }
    return cap;
  }
}

const WALL_TINTS = [0xffffff, 0xf4f8ff, 0xfffaf2, 0xe6eef8, 0xffffff];
const GLASS_TINTS = [0xffffff, 0xd4ecff, 0xbcd4ff, 0xe2fbff, 0x9fc0ea];

function pickLook(random: Random, tall: boolean): CityLook {
  const roll = random.next();
  if (tall) return roll < 0.55 ? 'glass' : roll < 0.72 ? 'fins' : roll < 0.86 ? 'banded' : 'ribbon';
  if (roll < 0.23) return 'ribbon';
  if (roll < 0.46) return 'punched';
  if (roll < 0.66) return 'banded';
  if (roll < 0.83) return 'glass';
  if (roll < 0.92) return 'fins';
  return 'accent';
}

class Planner {
  readonly layout: CityLayout = { buildings: [], props: [], billboards: [], masts: [], flags: [], steam: [] };
  private readonly random = createRandom(20261);
  private readonly zones: CourseZones;
  /** Whether what is being placed now is near enough to cast shadows. */
  private casts = false;

  constructor(level: LevelData) {
    this.zones = new CourseZones(level);
  }

  run(): CityLayout {
    const { bounds } = this.zones;
    const first = (v: number) => Math.floor((v - CITY_REACH) / BLOCK_PITCH);
    const last = (v: number) => Math.ceil((v + CITY_REACH) / BLOCK_PITCH);
    for (let i = first(bounds.minX); i <= last(bounds.maxX); i++) {
      for (let j = first(bounds.minZ); j <= last(bounds.maxZ); j++) this.block(i, j);
    }
    this.addCars();
    return this.layout;
  }

  private block(i: number, j: number): void {
    const random = this.random;
    const half = STREET_WIDTH / 2;
    const rect: Rect = {
      minX: i * BLOCK_PITCH + half,
      maxX: (i + 1) * BLOCK_PITCH - half,
      minZ: j * BLOCK_PITCH + half,
      maxZ: (j + 1) * BLOCK_PITCH - half,
    };
    const { distance } = this.zones.nearest(rect);
    if (distance > CITY_REACH) return;
    if (distance > 230) {
      // Far away: one mass per block, with gaps so the skyline has rhythm.
      if (random.chance(0.3)) return;
      this.lot(grow(rect, -random.range(0, 6)));
      return;
    }
    const alongX = random.chance(0.5);
    const cut = random.range(0.38, 0.62);
    for (const part of this.split(rect, alongX, cut, random.range(2, 4))) {
      if (random.chance(0.6)) for (const lot of this.split(part, !alongX, random.range(0.4, 0.6), 2.5)) this.lot(lot);
      else this.lot(part);
    }
  }

  private split(r: Rect, alongX: boolean, at: number, gap: number): Rect[] {
    if (alongX) {
      const x = r.minX + (r.maxX - r.minX) * at;
      return [
        { ...r, maxX: x - gap / 2 },
        { ...r, minX: x + gap / 2 },
      ];
    }
    const z = r.minZ + (r.maxZ - r.minZ) * at;
    return [
      { ...r, maxZ: z - gap / 2 },
      { ...r, minZ: z + gap / 2 },
    ];
  }

  /** Builds on a lot, or subdivides it to fill the space left beside the course. */
  private lot(rect: Rect): void {
    const width = rect.maxX - rect.minX;
    const depth = rect.maxZ - rect.minZ;
    if (width < 6 || depth < 6) return;
    if (this.zones.blocked(rect)) {
      if (Math.max(width, depth) < 13) return;
      for (const part of this.split(rect, width > depth, 0.5, 0.8)) this.lot(part);
      return;
    }
    this.building(rect);
  }

  private building(rect: Rect): void {
    const random = this.random;
    const { distance, top: deck } = this.zones.nearest(rect);
    this.casts = distance < SHADOW_REACH;
    let top: number;
    if (distance < 28) {
      top = deck - random.range(8, 26);
    } else if (distance < 75) {
      top = random.chance(0.07) ? deck + random.range(2, 14) : deck - random.range(3, 26);
    } else if (distance < 230) {
      top = random.chance(0.11) ? random.range(70, 118) : random.range(24, 58);
    } else {
      top = random.chance(distance > 420 ? 0.36 : 0.18) ? random.range(95, 215) : random.range(30, 82);
    }
    top = Math.max(12, Math.min(top, this.zones.ceiling(rect) - random.range(0, 7)));

    const tall = top > 75;
    const look = pickLook(random, tall);
    const tint = random.pick(look === 'glass' ? GLASS_TINTS : WALL_TINTS);
    // Tall buildings are slimmer than their lot.
    const footprint = tall ? grow(rect, -Math.min(rect.maxX - rect.minX, rect.maxZ - rect.minZ) * random.range(0.04, 0.2)) : rect;
    const round = tall && look === 'glass' && random.chance(0.22);
    const main: Box = { ...footprint, minY: 0, maxY: top };
    this.layout.buildings.push({ box: main, look, tint, round, casts: this.casts });

    let roof = footprint;
    let height = top;
    if (tall || (distance > 40 && random.chance(0.22) && top < this.zones.ceiling(rect) - 9)) {
      const inset = Math.min(footprint.maxX - footprint.minX, footprint.maxZ - footprint.minZ) * random.range(0.14, 0.24);
      roof = grow(footprint, -inset);
      height = top + (tall ? random.range(8, 26) : random.range(3.5, 7));
      this.layout.buildings.push({ box: { ...roof, minY: top, maxY: height }, look, tint, round, casts: this.casts });
      if (distance < CLUTTER_REACH && !round) this.parapet(footprint, top);
    }
    if (tall) {
      const x = (roof.minX + roof.maxX) / 2;
      const z = (roof.minZ + roof.maxZ) / 2;
      this.prop('box', x, height, z, 4, 3, 4, 0xdfe5ec);
      this.prop('box', x, height + 3, z, 0.5, random.range(8, 20), 0.5, 0xc8d0da);
    } else if (distance < CLUTTER_REACH && !round) {
      this.parapet(roof, height);
      this.clutter(roof, height, distance);
    }
    if (distance > 10 && distance < 120 && !tall) this.landmarks(footprint, top, height, deck);
  }

  private prop(
    shape: CityProp['shape'],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ): void {
    this.layout.props.push({
      shape,
      color,
      casts: this.casts,
      box: { minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2 },
    });
  }

  private parapet(r: Rect, y: number): void {
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const x = (r.minX + r.maxX) / 2;
    const z = (r.minZ + r.maxZ) / 2;
    const t = 0.45;
    this.prop('box', x, y - 0.5, r.minZ + t / 2 - 0.12, w + 0.3, 1.2, t, 0xf1f4f7);
    this.prop('box', x, y - 0.5, r.maxZ - t / 2 + 0.12, w + 0.3, 1.2, t, 0xf1f4f7);
    this.prop('box', r.minX + t / 2 - 0.12, y - 0.5, z, t, 1.2, d - 0.68, 0xf1f4f7);
    this.prop('box', r.maxX - t / 2 + 0.12, y - 0.5, z, t, 1.2, d - 0.68, 0xf1f4f7);
  }

  private clutter(r: Rect, y: number, distance: number): void {
    const random = this.random;
    const w = r.maxX - r.minX - 2.4;
    const d = r.maxZ - r.minZ - 2.4;
    if (w < 3 || d < 3) return;
    const detailed = distance < DETAIL_REACH;
    const count = detailed ? Math.min(11, 2 + Math.floor((w * d) / 40)) : 2;
    // Items go into cells of a coarse grid so they never overlap.
    const columns = Math.max(1, Math.floor(w / 4.2));
    const rows = Math.max(1, Math.floor(d / 4.2));
    const free = Array.from({ length: columns * rows }, (_, i) => i);
    for (let n = 0; n < count && free.length; n++) {
      const cell = free.splice(Math.floor(random.next() * free.length), 1)[0];
      const cw = w / columns;
      const cd = d / rows;
      const x = r.minX + 1.2 + (cell % columns) * cw + cw / 2;
      const z = r.minZ + 1.2 + Math.floor(cell / columns) * cd + cd / 2;
      const sw = Math.min(cw - 0.5, 3.8);
      const sd = Math.min(cd - 0.5, 3.8);
      const roll = random.next();
      if (roll < 0.34) {
        const h = random.range(0.8, 1.7);
        this.prop('louvre', x, y, z, sw, h, sd * random.range(0.5, 0.9), 0xd5dce4);
        if (detailed) {
          const fan = Math.min(sw, sd) * 0.45;
          this.prop('cylinder', x - sw * 0.2, y + h, z, fan, 0.18, fan, 0x454f5e);
          this.prop('cylinder', x + sw * 0.24, y + h, z, fan, 0.18, fan, 0x454f5e);
        }
      } else if (roll < 0.5) {
        const h = random.range(2.4, 3.4);
        this.prop('box', x, y, z, sw * 0.9, h, sd * 0.9, 0xe9edf1);
        this.prop('box', x, y + h, z, sw, 0.22, sd, 0xb9c3cf);
        if (detailed) this.prop('box', x, y, z + sd * 0.45 + 0.02, 0.9, 2, 0.06, random.chance(0.18) ? 0xe2661c : 0x54606f);
      } else if (roll < 0.62) {
        const size = Math.min(sw, sd) * 0.85;
        this.prop('box', x, y, z, size * 0.7, 0.8, size * 0.7, 0x58626f);
        this.prop('cylinder', x, y + 0.8, z, size, size * 0.9, size, 0xdbe2ea);
        this.prop('cylinder', x, y + 0.8 + size * 0.9, z, size * 0.55, 0.45, size * 0.55, 0xaab5c3);
      } else if (roll < 0.74) {
        for (let k = -1; k <= 1; k++) {
          this.prop('box', x, y + 0.25, z + (k * sd) / 3.2, sw, 0.14, sd / 4.5, 0x24466f);
          this.prop('box', x, y, z + (k * sd) / 3.2, sw * 0.9, 0.25, 0.12, 0x8d99a8);
        }
      } else if (roll < 0.86) {
        for (let k = 0; k < 3; k++) {
          const size = random.range(0.45, 0.8);
          this.prop('cylinder', x - sw / 3 + (k * sw) / 3, y, z, size, random.range(0.6, 1.5), size, 0xc9d1db);
        }
        if (random.chance(0.35)) this.layout.steam.push({ x, y: y + 1.4, z });
      } else if (roll < 0.95) {
        this.prop('box', x, y + 0.3, z, sw, 0.45, 0.45, 0xbac4d0);
        this.prop('box', x + sw / 2 - 0.22, y, z + sd * 0.25, 0.45, 0.75, sd * 0.5, 0xbac4d0);
      } else {
        this.prop('box', x, y, z, 0.14, random.range(3, 7), 0.14, 0x9aa5b3);
        this.prop('box', x, y + 2.4, z, 1.2, 0.08, 0.08, 0x9aa5b3);
      }
    }
  }

  /** Billboards, flag rows and the odd radio mast on nearby buildings. */
  private landmarks(r: Rect, top: number, roofTop: number, deck: number): void {
    const random = this.random;
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const { bounds } = this.zones;
    const x = (r.minX + r.maxX) / 2;
    const z = (r.minZ + r.maxZ) / 2;
    const toCourseX = (bounds.minX + bounds.maxX) / 2 - x;
    const toCourseZ = (bounds.minZ + bounds.maxZ) / 2 - z;
    const roll = random.next();
    if (roll < 0.07 && roofTop === top && top + 6.5 < deck + 2 && Math.min(w, d) > 11) {
      // Board standing on the roof, turned toward the course.
      const alongX = Math.abs(toCourseZ) > Math.abs(toCourseX);
      const width = Math.min(alongX ? w : d, 16) - 2;
      const yaw = alongX ? (toCourseZ > 0 ? 0 : Math.PI) : toCourseX > 0 ? Math.PI / 2 : -Math.PI / 2;
      const px = alongX ? x : x + Math.sign(toCourseX) * (w / 2 - 0.8);
      const pz = alongX ? z + Math.sign(toCourseZ) * (d / 2 - 0.8) : z;
      this.layout.billboards.push({ x: px, y: top + 4, z: pz, w: width, h: width * 0.45, yaw, variant: random.int(0, 3) });
    } else if (roll < 0.15 && top + 5 < deck + 1 && w > 9) {
      for (let k = 0; k < 3; k++) {
        this.layout.flags.push({ x: r.minX + 2 + k * ((w - 4) / 2), y: top, z: r.minZ + 0.6, height: 4.5 });
      }
    } else if (roll < 0.162 && this.layout.masts.length < 4 && this.zones.ceiling(r) === Infinity) {
      this.layout.masts.push({ x, z, baseY: roofTop, height: random.range(22, 34) });
    }
  }

  /** Parked and queued traffic gives the streets their scale. */
  private addCars(): void {
    const random = this.random;
    const { bounds } = this.zones;
    this.casts = false;
    const colors = [0xf2f4f6, 0xf2f4f6, 0x2b3442, 0x8c99a8, 0x2c67b0, 0xe8791a, 0xc32026];
    for (let n = 0; n < 650; n++) {
      const alongX = random.chance(0.5);
      const line = alongX
        ? Math.round(random.range(bounds.minZ - 160, bounds.maxZ + 160) / BLOCK_PITCH) * BLOCK_PITCH
        : Math.round(random.range(bounds.minX - 160, bounds.maxX + 160) / BLOCK_PITCH) * BLOCK_PITCH;
      const lane = line + (random.chance(0.5) ? 2.4 : -2.4);
      const along = alongX
        ? random.range(bounds.minX - 160, bounds.maxX + 160)
        : random.range(bounds.minZ - 160, bounds.maxZ + 160);
      const x = alongX ? along : lane;
      const z = alongX ? lane : along;
      const long = random.chance(0.1) ? 8 : 4.2;
      // Course buildings stand on the street grid, so skip traffic that would be inside one.
      const reach = long / 2 + 0.5;
      if (this.zones.insideBuilding({ minX: x - reach, maxX: x + reach, minZ: z - reach, maxZ: z + reach })) continue;
      this.prop('box', x, 0, z, alongX ? long : 1.9, 1.5, alongX ? 1.9 : long, random.pick(colors));
    }
  }
}

export function planCity(level: LevelData): CityLayout {
  return new Planner(level).run();
}
