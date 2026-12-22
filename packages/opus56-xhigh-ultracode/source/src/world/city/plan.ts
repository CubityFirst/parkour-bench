import { FLOOR } from '../../render/facades';
import { PALETTE } from '../../render/palette';
import { clamp, createRandom, lerp } from '../../util/math';
import type { FacadeStyle, LevelDefinition } from '../types';
import { Clearance } from './clearance';
import { overlaps, Polyline, toLocal, toWorld, type Point, type Rect } from './geometry2d';

/**
 * The city as data, laid out the way a city grows:
 *  - the course follows an old boulevard that winds through the grid; fronts line it on both sides
 *  - a canal, crossed by the zip line, separates two districts with differently turned street grids
 *  - the northern grid is aligned with the last section: boulevard, square and clock tower share one axis
 *  - towers gather in a few clusters, and a handful of signature towers marks the view of each section
 */

export type Form = 'block' | 'slab' | 'stepped' | 'tapered' | 'round' | 'sloped' | 'chamfered' | 'twin' | 'site';

/** How much is modelled: 2 = next to the route, 1 = readable roofs, 0 = silhouette in the haze. */
export type Detail = 0 | 1 | 2;

export interface Building extends Rect {
  height: number;
  form: Form;
  facade: FacadeStyle;
  tint: number;
  accent: number | null;
  detail: Detail;
  seed: number;
  /** Fixed roof dressing for authored buildings. */
  feature?: 'billboard' | 'garden' | 'flags';
  /** Which poster a billboard shows; by default one that depends on the seed. */
  poster?: number;
}

export interface Street {
  line: Polyline;
  width: number;
}

/** Frame of a street grid: yaw plus the centre lines of the streets along both axes. */
interface Grid {
  frame: Point & { yaw: number };
  /** Streets at constant local x / z. */
  x: StreetLine[];
  z: StreetLine[];
  /** Which side of the canal the grid covers: +1 south, -1 north. */
  bank: 1 | -1;
}

interface StreetLine {
  at: number;
  width: number;
}

export interface Canal {
  frame: Point & { yaw: number };
  length: number;
  width: number;
}

export interface CityPlan {
  clearance: Clearance;
  /** Centre line of the boulevard under the course, extended to both ends of the city. */
  boulevard: Polyline;
  /** Arc length along the boulevard where the course starts and where the tower square begins. */
  course: { from: number; to: number };
  canal: Canal;
  square: Rect;
  parks: Rect[];
  /** Raised pavement of the city blocks. */
  blocks: Rect[];
  streets: Street[];
  buildings: Building[];
}

/** Boulevard profile, measured from the centre line. */
export const BOULEVARD = { median: 13.5, curb: 24, front: 28 } as const;
/** Water, promenade and quay road, measured from the middle of the canal. */
export const QUAY = { water: 11, curb: 17, front: 27 } as const;

const CITY_RADIUS = { x: 600, south: 520, north: 560 };
const MIN_LOT = 11;

interface Cluster extends Point {
  radius: number;
  peak: number;
}

/** Skyscraper clusters. The gaps between them are as deliberate as the peaks: they show sky. */
const CLUSTERS: readonly Cluster[] = [
  { x: -300, z: -400, radius: 105, peak: 178 },
  { x: 330, z: -470, radius: 115, peak: 170 },
  { x: 330, z: -90, radius: 90, peak: 142 },
  { x: -330, z: 10, radius: 95, peak: 150 },
  { x: 90, z: 300, radius: 110, peak: 165 },
];

/** Ghosts on the horizon, beyond the street grid. */
const FAR_CLUSTERS: readonly (Cluster & { count: number })[] = [
  { x: -720, z: -760, radius: 170, peak: 250, count: 26 },
  { x: -300, z: -1180, radius: 130, peak: 225, count: 17 },
  { x: 430, z: -1120, radius: 170, peak: 265, count: 24 },
  { x: 900, z: -640, radius: 160, peak: 215, count: 20 },
  { x: 960, z: 40, radius: 170, peak: 235, count: 20 },
  { x: 560, z: 660, radius: 180, peak: 240, count: 22 },
  { x: -160, z: 840, radius: 170, peak: 220, count: 20 },
  { x: -760, z: 470, radius: 180, peak: 230, count: 22 },
  { x: -980, z: -190, radius: 170, peak: 245, count: 22 },
];

const WHITES = [0xffffff, 0xf6f8fa, 0xeaf0f5, 0xfff9f0, 0xdfe7ee] as const;
const GLASS_TINTS = [0xffffff, 0xe4f1f8, 0xcfe3ef, 0xf3f8fa, 0xb9d6e6] as const;
/** Yellower than the orange of the course: blue haze would turn that one into the red of the route. */
const CITY_ORANGE = 0xf79a24;
const ACCENTS = [CITY_ORANGE, CITY_ORANGE, PALETTE.yellow, PALETTE.teal, PALETTE.blue] as const;

export function planCity(level: LevelDefinition): CityPlan {
  return new Planner(level).plan();
}

class Planner {
  private readonly random = createRandom(2024);
  private readonly clearance: Clearance;
  private readonly tower: Point & { yaw: number };
  private readonly boulevard: Polyline;
  private readonly course: { from: number; to: number };
  private readonly canal: Canal;
  private readonly square: Rect;
  private readonly parks: Rect[];
  private readonly buildings: Building[] = [];
  private readonly blocks: Rect[] = [];
  private readonly streets: Street[] = [];
  private seed = 1;

  constructor(level: LevelDefinition) {
    this.clearance = new Clearance(level);
    this.tower = level.clockTower;
    const { yaw } = this.tower;
    const smooth = this.clearance.route.smoothed(8, 26);
    const first = smooth.points[0];
    const south = { x: first.x, z: first.z + CITY_RADIUS.south + 130 };
    const north = toWorld(this.tower, 0, -CITY_RADIUS.north - 260);
    this.boulevard = new Polyline([south, ...smooth.points, this.tower, north]);
    const from = CITY_RADIUS.south + 130;
    this.course = { from, to: from + smooth.length };
    this.canal = { frame: { ...toWorld(this.tower, 0, 209), yaw }, length: 2600, width: QUAY.water * 2 };
    this.square = { ...toWorld(this.tower, 0, -10), w: 104, d: 68, yaw };
    this.parks = [{ x: 104, z: -205, w: 64, d: 52, yaw: 0 }];
  }

  plan(): CityPlan {
    this.placeLandmarks();
    this.lineBoulevard();
    this.lineCanal();
    this.fillGrid(this.southGrid());
    this.fillGrid(this.northGrid());
    this.placeHorizon();
    const { clearance, boulevard, course, canal, square, parks, blocks, streets, buildings } = this;
    return { clearance, boulevard, course, canal, square, parks, blocks, streets, buildings };
  }

  // ------------------------------------------------------------------ authored buildings

  /** Buildings that carry the composition; everything else is filled in around them. */
  private placeLandmarks(): void {
    const authored: (Partial<Building> & Rect & { height: number; form: Form; facade: FacadeStyle })[] = [
      // The two blocks that frame the first look ahead.
      { x: -41.5, z: -43, w: 24, d: 33, yaw: 0, height: 87.5, form: 'slab', facade: 'ribbon', tint: 0xffffff, accent: PALETTE.yellow, feature: 'billboard', poster: 0 },
      { x: 41.5, z: -39, w: 24, d: 30, yaw: 0, height: 91, form: 'slab', facade: 'panel', tint: 0xffffff, accent: PALETTE.orange, feature: 'flags' },
      // Round tower left of sections 3 and 4, tapered one with a mast to the right.
      { x: -95, z: -183, w: 30, d: 30, yaw: 0, height: 133, form: 'round', facade: 'curtainBlue', tint: 0xe4f1f8 },
      { x: 171, z: -249, w: 42, d: 42, yaw: 0, height: 182, form: 'tapered', facade: 'ribbon', tint: 0xf2f7fb },
      // Straight ahead while running along the walls of section 4.
      { ...toWorld(this.tower, -208, 155), w: 42, d: 33, yaw: this.tower.yaw, height: 171.5, form: 'sloped', facade: 'curtainBlue', tint: 0xcfe3ef },
      // Twin towers on the north bank, seen down the canal from the zip line.
      { ...toWorld(this.tower, 136, 158), w: 57, d: 24, yaw: this.tower.yaw, height: 147, form: 'twin', facade: 'curtainBlue', tint: 0xf3f8fa },
      // Behind the start.
      { x: -72, z: 198, w: 42, d: 42, yaw: 0, height: 154, form: 'stepped', facade: 'grid', tint: 0xffffff },
      { x: 93, z: 71, w: 36, d: 27, yaw: 0, height: 108.5, form: 'chamfered', facade: 'curtainDark', tint: 0xdfe7ee },
      // Concrete frame with a tower crane, left of the start.
      { x: -92, z: -114, w: 33, d: 27, yaw: 0, height: 59.5, form: 'site', facade: 'grid', tint: 0xffffff },
      { x: 171, z: -119, w: 30, d: 30, yaw: 0, height: 91, form: 'site', facade: 'grid', tint: 0xffffff },
      // The two blocks the cable flies towards.
      { ...toWorld(this.tower, 46, 160), w: 33, d: 45, yaw: this.tower.yaw, height: 73.5, form: 'slab', facade: 'curtainDark', tint: 0xffffff, accent: PALETTE.orange, feature: 'billboard', poster: 2 },
      { ...toWorld(this.tower, -45, 157), w: 30, d: 42, yaw: this.tower.yaw, height: 56, form: 'slab', facade: 'ribbon', tint: 0xffffff, accent: PALETTE.blue, feature: 'billboard', poster: 1 },
      // Low frame around the clock tower square.
      { ...toWorld(this.tower, 74, -8), w: 24, d: 54, yaw: this.tower.yaw, height: 45.5, form: 'slab', facade: 'grid', tint: 0xffffff, accent: PALETTE.orange, feature: 'flags' },
      { ...toWorld(this.tower, -74, -8), w: 24, d: 54, yaw: this.tower.yaw, height: 45.5, form: 'slab', facade: 'grid', tint: 0xffffff, accent: PALETTE.yellow, feature: 'garden' },
    ];
    for (const item of authored) {
      this.buildings.push({ accent: null, detail: this.detailAt(item), seed: this.seed++, ...item, tint: item.tint ?? 0xffffff });
    }
  }

  // ------------------------------------------------------------------ fronts along a line

  /** Buildings with aligned fronts along the boulevard, broken up by the side streets. */
  private lineBoulevard(): void {
    // Roofs relative to the running line. Mostly below, so the eye travels over white roofs.
    const rhythm = [-17.5, -24.5, -14, 7, -28, -21, -10.5, -31.5, -17.5, 14, -24.5, -14, -35, -21, 3.5, -17.5];
    for (const side of [-1, 1]) {
      let index = side > 0 ? 5 : 0;
      this.lineFronts(this.boulevard, this.course.from - 150, this.boulevard.length - 330, side, BOULEVARD.front, (rect) => {
        const base = this.clearance.routeHeight(rect) + rhythm[index++ % rhythm.length];
        return base + (this.random() < 0.5 ? 0 : FLOOR);
      });
    }
  }

  private lineCanal(): void {
    const { frame, length } = this.canal;
    const line = new Polyline([toWorld(frame, -length / 2, 0), toWorld(frame, length / 2, 0)]);
    for (const side of [-1, 1]) {
      this.lineFronts(line, length / 2 - 420, length / 2 + 420, side, QUAY.front, (rect) => {
        // The south bank stays low: the sun has to reach the water.
        const south = toLocal(frame, rect).z > 0;
        return (south ? 24 : 38) + this.random() * (south ? 14 : 30);
      });
    }
  }

  private lineFronts(line: Polyline, from: number, to: number, side: number, offset: number, height: (rect: Rect) => number): void {
    const widths = [30, 24, 36, 27, 33, 21];
    let s = from;
    let k = side > 0 ? 2 : 0;
    while (s < to) {
      const depth = 21 + 3 * Math.floor(this.random() * 3);
      let placed = false;
      for (const width of [widths[k % widths.length], 21, 15]) {
        const at = line.at(s + width / 2, side * (offset + depth / 2 + 0.4));
        const rect: Rect = { x: at.x, z: at.z, w: depth, d: width, yaw: at.yaw };
        if (line.distanceToRect(rect) < offset || !this.isFree(rect, 0.8)) continue;
        const target = Math.min(height(rect), this.clearance.ceiling(rect));
        if (target < 14) continue;
        this.addBuilding(rect, target, 'block');
        // Mostly party walls, now and then a narrow lane.
        s += width + (this.random() < 0.3 ? 5 : 1.2);
        placed = true;
        break;
      }
      k++;
      if (!placed) s += 3;
    }
  }

  // ------------------------------------------------------------------ street grids

  private southGrid(): Grid {
    return {
      frame: { x: 0, z: 0, yaw: 0 },
      x: streetLines(-CITY_RADIUS.x, CITY_RADIUS.x, [82, 74, 92, 78], 2),
      z: streetLines(-470, CITY_RADIUS.south, [62, 70, 58], 1),
      bank: 1,
    };
  }

  private northGrid(): Grid {
    // Local z runs from the canal (+209) past the clock tower (0) to the northern edge.
    const z = [188, 122, 80, 27, -48, -112, -180, -244, -312, -376, -444, -508].map((at, i) => ({ at, width: i % 4 === 3 ? 20 : 13 }));
    const right = [90, 170, 246, 330, 408, 494, 572].map((at, i) => ({ at, width: i % 3 === 1 ? 22 : 14 }));
    return {
      frame: this.tower,
      x: [...right.map((l) => ({ ...l, at: -l.at })).reverse(), { at: 0, width: 56 }, ...right],
      z: z.reverse(),
      bank: -1,
    };
  }

  private fillGrid(grid: Grid): void {
    const { frame, x, z } = grid;
    const side = grid.bank;
    const line = (from: Point, to: Point, width: number): void => {
      // Streets end at the quay road of their own bank.
      const ends = [toWorld(frame, from.x, from.z), toWorld(frame, to.x, to.z)];
      const inland = ends.map((p) => toLocal(this.canal.frame, p).z * side - QUAY.curb);
      if (inland[0] <= 0 && inland[1] <= 0) return;
      const wet = inland[0] < 0 ? 0 : inland[1] < 0 ? 1 : -1;
      if (wet >= 0) {
        const t = inland[wet] / (inland[wet] - inland[1 - wet]);
        const [a, b] = [ends[wet], ends[1 - wet]];
        ends[wet] = { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t) };
      }
      this.streets.push({ line: new Polyline(ends), width });
    };
    const [x0, x1, z0, z1] = [x[0].at, x[x.length - 1].at, z[0].at, z[z.length - 1].at];
    for (const s of x) line({ x: s.at, z: z0 }, { x: s.at, z: z1 }, s.width);
    for (const s of z) line({ x: x0, z: s.at }, { x: x1, z: s.at }, s.width);

    for (let i = 1; i < x.length; i++) {
      for (let k = 1; k < z.length; k++) {
        const left = x[i - 1].at + x[i - 1].width / 2;
        const right = x[i].at - x[i].width / 2;
        const near = z[k - 1].at + z[k - 1].width / 2;
        const far = z[k].at - z[k].width / 2;
        const center = toWorld(frame, (left + right) / 2, (near + far) / 2);
        const block: Rect = { ...center, w: right - left, d: far - near, yaw: frame.yaw };
        if (toLocal(this.canal.frame, center).z * side < 0) continue;
        this.blocks.push(block);
        this.subdivide(block);
      }
    }
  }

  /** Splits a block into lots. Blocks further out get fewer, larger buildings. */
  private subdivide(block: Rect): void {
    const distance = this.clearance.route.distanceTo(block);
    const size = distance > 330 ? 44 : distance > 180 ? 34 : 27;
    const columns = Math.max(1, Math.round((block.w - 4) / size));
    const rows = Math.max(1, Math.round((block.d - 4) / size));
    const lot = { w: (block.w - 4) / columns, d: (block.d - 4) / rows };
    for (let i = 0; i < columns; i++) {
      for (let k = 0; k < rows; k++) {
        const c = toWorld(block, (i + 0.5) * lot.w - (block.w - 4) / 2, (k + 0.5) * lot.d - (block.d - 4) / 2);
        this.fillLot({ ...c, w: lot.w - 1.6, d: lot.d - 1.6, yaw: block.yaw });
      }
    }
  }

  /** Builds on a lot. If something is in the way, the free halves are used instead. */
  private fillLot(lot: Rect): void {
    const ceiling = this.isFree(lot, 1.4) ? this.clearance.ceiling(lot) : 0;
    if (ceiling >= 14) {
      const cluster = this.clusterHeight(lot);
      const target = Math.min(this.districtHeight(lot) + cluster, ceiling);
      const isTower = target > 88 && Math.min(lot.w, lot.d) > 20;
      this.addBuilding(lot, target, isTower ? this.pickTowerForm() : 'block');
      return;
    }
    const alongX = lot.w > lot.d;
    if ((alongX ? lot.w : lot.d) / 2 < MIN_LOT) return;
    for (const half of [-1, 1]) {
      const shift = (half * (alongX ? lot.w : lot.d)) / 4;
      const c = toWorld(lot, alongX ? shift : 0, alongX ? 0 : shift);
      this.fillLot({ ...c, w: alongX ? lot.w / 2 - 0.8 : lot.w, d: alongX ? lot.d : lot.d / 2 - 0.8, yaw: lot.yaw });
    }
  }

  // ------------------------------------------------------------------ horizon

  private placeHorizon(): void {
    for (const cluster of FAR_CLUSTERS) {
      const yaw = this.random() * 1.5;
      for (let i = 0; i < cluster.count; i++) {
        const angle = this.random() * Math.PI * 2;
        const distance = Math.sqrt(this.random()) * cluster.radius;
        const w = 30 + this.random() * 26;
        const rect: Rect = {
          x: cluster.x + Math.cos(angle) * distance,
          z: cluster.z + Math.sin(angle) * distance,
          w,
          d: w * (0.6 + this.random() * 0.5),
          yaw,
        };
        if (this.buildings.some((b) => overlaps(b, rect, 4))) continue;
        const falloff = 1 - 0.62 * (distance / cluster.radius);
        const target = Math.min(cluster.peak * falloff * (0.62 + this.random() * 0.38), this.clearance.ceiling(rect));
        this.addBuilding(rect, target, target > 100 ? this.pickTowerForm() : 'block');
      }
    }
  }

  // ------------------------------------------------------------------ shared rules

  private isFree(rect: Rect, gap: number): boolean {
    const onCanal = Math.abs(toLocal(this.canal.frame, rect).z) - Math.hypot(rect.w, rect.d) / 2;
    if (onCanal < QUAY.front) {
      const banks: Rect = { ...this.canal.frame, w: this.canal.length, d: QUAY.front * 2 - 1 };
      if (overlaps(rect, banks)) return false;
    }
    if (overlaps(rect, this.square, 2) || this.parks.some((park) => overlaps(rect, park, 2))) return false;
    if (this.boulevard.distanceToRect(rect) < BOULEVARD.front - 0.5) return false;
    return !this.buildings.some((b) => overlaps(b, rect, gap));
  }

  /** Ordinary roofs: around and below the running line near the route, lower further out. */
  private districtHeight(p: Point): number {
    const distance = this.clearance.route.distanceTo(p);
    const level = this.clearance.routeHeight(p);
    const near = level - 34 + this.random() * 28;
    const far = 24 + this.random() * 34;
    const height = lerp(near, far, clamp((distance - 90) / 220, 0, 1));
    // A few taller blocks keep the roofscape from going flat.
    return this.random() < 0.09 ? height + 14 + this.random() * 24 : height;
  }

  private clusterHeight(p: Point): number {
    let sum = 0;
    for (const c of CLUSTERS) {
      const d = Math.hypot(p.x - c.x, p.z - c.z) / c.radius;
      sum += c.peak * Math.exp(-d * d * 1.3);
    }
    return sum * (0.3 + 0.62 * this.random());
  }

  private pickTowerForm(): Form {
    const forms: Form[] = ['slab', 'slab', 'stepped', 'chamfered', 'tapered', 'round', 'sloped', 'stepped', 'slab'];
    return forms[Math.floor(this.random() * forms.length)];
  }

  private detailAt(p: Point): Detail {
    const distance = this.clearance.route.distanceTo(p);
    return distance < 92 ? 2 : distance < 230 ? 1 : 0;
  }

  private addBuilding(rect: Rect, height: number, form: Form): void {
    const { random } = this;
    const isTower = form !== 'block';
    const roll = random();
    const detail = this.detailAt(rect);
    // In the haze the finer patterns look alike; leaving them out saves draw calls.
    const styles: [FacadeStyle, number][] =
      detail === 0
        ? [['curtainBlue', isTower ? 0.46 : 0.1], ['ribbon', isTower ? 0.74 : 0.52], ['curtainDark', isTower ? 0.84 : 0.58], ['grid', 1]]
        : isTower
          ? [['curtainBlue', 0.44], ['ribbon', 0.6], ['louvre', 0.74], ['curtainDark', 0.84], ['grid', 1]]
          : [['ribbon', 0.33], ['grid', 0.6], ['panel', 0.8], ['curtainBlue', 0.88], ['louvre', 0.94], ['curtainDark', 1]];
    const facade = styles.find(([, limit]) => roll < limit)![0];
    const tints = facade.startsWith('curtain') ? GLASS_TINTS : WHITES;
    this.buildings.push({
      ...rect,
      // Never round up: the ceiling is a hard limit.
      height: Math.max(3, Math.floor(height / FLOOR)) * FLOOR,
      form,
      facade,
      tint: tints[Math.floor(random() * tints.length)],
      accent: !isTower && random() < (detail === 2 ? 0.34 : 0.16) ? ACCENTS[Math.floor(random() * ACCENTS.length)] : null,
      detail,
      seed: this.seed++,
    });
  }
}

/** Evenly varied street centre lines; every fourth one, shifted by `offset`, is a wide avenue. */
function streetLines(from: number, to: number, spacing: number[], offset: number): StreetLine[] {
  const lines: StreetLine[] = [];
  for (let at = from, i = 0; at <= to; at += spacing[i % spacing.length], i++) {
    lines.push({ at, width: (i + offset) % 4 === 0 ? 24 : 14 });
  }
  return lines;
}
