import type { Vector3 } from 'three';
import { clamp, createRandom, inverseLerp, lerp } from '../core/math.ts';
import { FacadeBuilder, Pattern, type FacadeStyle } from './FacadeBuilder.ts';
import { GeometryBuilder, type Paint } from './GeometryBuilder.ts';
import type { Level } from './Level.ts';
import { STREET, type Area, type ContactShade, type FlagSpec, type PropInstance } from './LevelKit.ts';
import { Color, paint } from './palette.ts';
import { PROP_KINDS, PROP_SIZE, type PropKind } from './props.ts';
import type { SignId, SignSpec } from './signs.ts';

/** Distance between street centre lines, and the width of a street. */
export const BLOCK_PITCH = 84;
export const STREET_WIDTH = 21;
/** The harbour begins here, west of the finish. */
export const SHORE_X = -430;

const CITY_REACH = 1500;
/** Buildings nearer than this get parapets and rooftop equipment. */
const DETAIL_DISTANCE = 230;

export interface CityData {
  facades: FacadeBuilder;
  roofs: GeometryBuilder;
  /** Equipment close enough to the route to need crisp shadows, and the rest. */
  nearProps: Record<PropKind, PropInstance[]>;
  farProps: Record<PropKind, PropInstance[]>;
  contacts: ContactShade[];
  signs: SignSpec[];
  flags: FlagSpec[];
  cars: { x: number; z: number; alongX: boolean; speed: number; color: number }[];
}

interface RoutePoint {
  distance: number;
  height: number;
  x: number;
  z: number;
}

const WALLS = [0xf1f4f6, 0xe6ebee, 0xdbe2e7, 0xf4f1ea, 0xcfd8de, 0xe9e4da] as const;
const GLASSES = [0x2f5f8c, 0x3a78ab, 0x285073, 0x4a8dbd, 0x356a92] as const;

const emptyProps = (): Record<PropKind, PropInstance[]> =>
  Object.fromEntries(PROP_KINDS.map((kind) => [kind, [] as PropInstance[]])) as Record<PropKind, PropInstance[]>;

/**
 * Fills the space around the course with a city. Lots close to the route stay
 * well below it, so nothing out there can be mistaken for the way on; further
 * out the buildings grow into a downtown skyline.
 */
export function generateCity(level: Level): CityData {
  const random = createRandom(77031);
  const city: CityData = {
    facades: new FacadeBuilder(),
    roofs: new GeometryBuilder(),
    nearProps: emptyProps(),
    farProps: emptyProps(),
    contacts: [],
    signs: [],
    flags: [],
    cars: [],
  };
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
  const between = (a: number, b: number): number => a + (b - a) * random();

  // ------------------------------------------------------------- helpers

  const nearestRoutePoint = (x: number, z: number): RoutePoint => {
    let best: RoutePoint = { distance: Infinity, height: 0, x: 0, z: 0 };
    for (let i = 0; i < level.route.length - 1; i++) {
      const a = level.route[i] as Vector3;
      const b = level.route[i + 1] as Vector3;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const px = a.x + dx * t;
      const pz = a.z + dz * t;
      const distance = Math.hypot(x - px, z - pz);
      if (distance < best.distance) best = { distance, height: lerp(a.y, b.y, t), x: px, z: pz };
    }
    return best;
  };

  /** The red mast at the finish has to stay visible from the very first roof. */
  const blocksFinishMast = (x: number, z: number): boolean => {
    const { finish, spawn } = level;
    const dx = finish.x - 19 - spawn.spawn.x;
    const dz = finish.z - 11 - spawn.spawn.z;
    const t = ((x - spawn.spawn.x) * dx + (z - spawn.spawn.z) * dz) / (dx * dx + dz * dz);
    if (t < 0 || t > 1) return false;
    return Math.hypot(x - spawn.spawn.x - dx * t, z - spawn.spawn.z - dz * t) < 42;
  };

  const taken: Area[] = [...level.kit.footprints];
  const isFree = ([x0, x1, z0, z1]: Area, gap: number): boolean =>
    taken.every(([a0, a1, b0, b1]) => x0 - gap > a1 || x1 + gap < a0 || z0 - gap > b1 || z1 + gap < b0);

  const style = (): FacadeStyle => {
    const roll = random();
    const pattern =
      roll < 0.34 ? Pattern.ribbon : roll < 0.62 ? Pattern.punched : roll < 0.84 ? Pattern.curtain : Pattern.fins;
    return {
      pattern,
      floorHeight: pattern === Pattern.punched ? between(3.2, 3.6) : between(3.6, 4.1),
      bay: pattern === Pattern.punched ? between(2.4, 3.2) : between(1.4, 1.9),
      wall: pick(WALLS),
      glass: pick(GLASSES),
      seed: Math.floor(random() * 900) + 30,
    };
  };

  /** Roof plane, with a rim and a cornice when it will be seen up close. */
  const roof = ([x0, x1, z0, z1]: Area, y: number, detailed: boolean, tone: number): void => {
    const surface: Paint = { ...paint.roof, color: tone };
    city.roofs.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], surface);
    if (!detailed) return;
    const rim = 0.4;
    const top = y + 0.55;
    const edges: Area[] = [
      [x0 - 0.1, x1 + 0.1, z0 - 0.1, z0 + rim],
      [x0 - 0.1, x1 + 0.1, z1 - rim, z1 + 0.1],
      [x0 - 0.1, x0 + rim, z0 + rim, z1 - rim],
      [x1 - rim, x1 + 0.1, z0 + rim, z1 - rim],
    ];
    for (const [ex0, ex1, ez0, ez1] of edges) {
      city.roofs.box(ex0, y - 0.5, ez0, ex1, top, ez1, paint.trim, { base: y - 0.3, skipBottom: true });
      city.contacts.push({
        x: (ex0 + ex1) / 2,
        y,
        z: (ez0 + ez1) / 2,
        halfWidth: (ex1 - ex0) / 2,
        halfDepth: (ez1 - ez0) / 2,
        yaw: 0,
        spread: 1.3,
        strength: 0.55,
      });
    }
  };

  const furnish = ([x0, x1, z0, z1]: Area, y: number, near: boolean): void => {
    const width = x1 - x0;
    const depth = z1 - z0;
    const placed: { x: number; z: number; r: number }[] = [];
    const count = Math.round(clamp((width * depth) / 105, 2, 9));
    const kinds: readonly PropKind[] = [
      'fanUnit', 'fanUnit', 'ductRun', 'hut', 'mushroom', 'mushroom', 'tank', 'skylight', 'cabinet', 'gooseneck', 'mast', 'acBox', 'acBox', 'dish',
    ];
    for (let i = 0; i < count; i++) {
      const kind = pick(kinds);
      const size = PROP_SIZE[kind];
      const turned = random() < 0.5;
      const halfX = (turned ? size.depth : size.width) / 2 + 1;
      const halfZ = (turned ? size.width : size.depth) / 2 + 1;
      if (width < halfX * 2 + 2 || depth < halfZ * 2 + 2) continue;
      const x = between(x0 + halfX, x1 - halfX);
      const z = between(z0 + halfZ, z1 - halfZ);
      const r = Math.max(halfX, halfZ);
      if (placed.some((other) => Math.hypot(other.x - x, other.z - z) < other.r + r)) continue;
      placed.push({ x, z, r });
      const yaw = turned ? Math.PI / 2 : random() < 0.5 ? 0 : Math.PI;
      (near ? city.nearProps : city.farProps)[kind].push({ x, y, z, yaw, scale: 1 });
      if (!near) continue;
      city.contacts.push({
        x,
        y,
        z,
        halfWidth: size.width / 2,
        halfDepth: size.depth / 2,
        yaw,
        spread: 1.2,
        strength: 0.55,
      });
    }
  };

  const billboard = (id: SignId, x: number, y: number, z: number, w: number, h: number, yaw: number): void => {
    city.roofs.at(x, y, z, yaw, () => {
      city.roofs.box(-w / 2 - 0.2, 1.4, -0.4, w / 2 + 0.2, 1.8 + h, 0, paint.trim, { base: -1000 });
      for (let i = 0; i < 4; i++) {
        const lx = -w / 2 + 0.6 + ((w - 1.2) * i) / 3;
        city.roofs.box(lx - 0.12, 0, -0.75, lx + 0.12, 1.6 + h * 0.8, -0.4, { color: Color.slate });
        city.roofs.cylinder([lx, 0, -3], [lx, 1.4 + h * 0.65, -0.6], 0.09, { color: Color.slate }, { segments: 5 });
      }
    });
    city.signs.push({
      id,
      x: x + Math.sin(yaw) * 0.04,
      y: y + 1.6 + h / 2,
      z: z + Math.cos(yaw) * 0.04,
      width: w,
      height: h,
      yaw,
    });
  };

  /** A plain block with everything that belongs on its roof. */
  const block = (area: Area, top: number, s: FacadeStyle, detailed: boolean, near: boolean): void => {
    const [x0, x1, z0, z1] = area;
    city.facades.block(x0, x1, z0, z1, STREET, top, s);
    roof(area, top, detailed, pick([0xe4e9ec, 0xdde3e7, 0xd3dbe0, 0xc9d3da]));
    if (detailed) furnish(area, top, near);
  };

  /** Towers: stepped, tapered, slanted, chamfered or round. */
  const tower = (area: Area, top: number, s: FacadeStyle, shape: number, detailed: boolean): void => {
    const [x0, x1, z0, z1] = area;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const hx = (x1 - x0) / 2;
    const hz = (z1 - z0) / 2;
    const height = top - STREET;
    const cap = (points: [number, number][], y: number): void =>
      city.roofs.polygon(points.map(([x, z]) => [x, y, z] as const), [0, 1, 0], paint.roof);

    if (shape < 0.3) {
      // Stepped: each tier pulled in from the one below.
      let bottom = STREET;
      const tiers = 2 + Math.floor(random() * 2);
      for (let i = 0; i < tiers; i++) {
        const share = 1 - (i / tiers) * between(0.32, 0.5);
        const tierTop = i === tiers - 1 ? top : STREET + height * lerp(0.42, 0.86, (i + random() * 0.4) / tiers);
        const tier: Area = [cx - hx * share, cx + hx * share, cz - hz * share, cz + hz * share];
        city.facades.block(...tier, bottom, tierTop, s);
        roof(tier, tierTop, detailed, 0xdfe5e9);
        bottom = tierTop;
      }
      mastOn(cx, top, cz, height * 0.12);
    } else if (shape < 0.5) {
      const taper = between(0.62, 0.8);
      const corners: [number, number][] = [
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [x0, z0],
      ];
      city.facades.ring(corners, STREET, top, s, taper);
      cap(corners.map(([x, z]) => [cx + (x - cx) * taper, cz + (z - cz) * taper]), top);
      mastOn(cx, top, cz, height * 0.16);
    } else if (shape < 0.68) {
      // Slanted crown, cut towards the east or the west.
      const drop = height * between(0.08, 0.16);
      const west = random() < 0.5;
      const topOf = (x: number): number => ((x < cx) === west ? top - drop : top);
      const sides: [number, number, number, number][] = [
        [x0, z1, x1, z1],
        [x1, z1, x1, z0],
        [x1, z0, x0, z0],
        [x0, z0, x0, z1],
      ];
      for (const [ax, az, bx, bz] of sides) {
        city.facades.wall(ax, az, bx, bz, STREET, topOf(ax), s, { ax, az, bx, bz, topB: topOf(bx) });
      }
      const slope = drop / (x1 - x0);
      const length = Math.hypot(1, slope);
      city.roofs.quad(
        [x0, topOf(x0), z0],
        [x1, topOf(x1), z0],
        [x1, topOf(x1), z1],
        [x0, topOf(x0), z1],
        [((west ? -1 : 1) * slope) / length, 1 / length, 0],
        paint.crown,
      );
    } else if (shape < 0.86) {
      const cut = Math.min(hx, hz) * between(0.25, 0.5);
      const corners: [number, number][] = [
        [x0 + cut, z1],
        [x1 - cut, z1],
        [x1, z1 - cut],
        [x1, z0 + cut],
        [x1 - cut, z0],
        [x0 + cut, z0],
        [x0, z0 + cut],
        [x0, z1 - cut],
      ];
      city.facades.ring(corners, STREET, top, s);
      cap(corners, top);
      const crown = corners.map(([x, z]) => [cx + (x - cx) * 0.6, cz + (z - cz) * 0.6] as [number, number]);
      city.facades.ring(crown, top, top + height * 0.05, { ...s, pattern: Pattern.fins });
      cap(crown, top + height * 0.05);
    } else {
      const radius = Math.min(hx, hz);
      const corners: [number, number][] = [];
      for (let i = 0; i < 20; i++) {
        const angle = -(i / 20) * Math.PI * 2;
        corners.push([cx + Math.cos(angle) * radius, cz + Math.sin(angle) * radius]);
      }
      city.facades.ring(corners, STREET, top, { ...s, pattern: Pattern.ribbon });
      cap(corners, top);
      mastOn(cx, top, cz, height * 0.1);
    }
  };

  const mastOn = (x: number, y: number, z: number, height: number): void => {
    if (random() < 0.45) return;
    city.roofs.cylinder([x, y, z], [x, y + height, z], Math.max(0.35, height * 0.022), { color: Color.pale }, {
      segments: 6,
      endRadius: 0.12,
    });
  };

  const crane = (x: number, y: number, z: number, height: number, jib: number, yaw: number): void => {
    const steel: Paint = { color: 0xf0a020 };
    city.roofs.at(x, y, z, yaw, () => {
      const lattice = (from: [number, number, number], to: [number, number, number], half: number, bays: number): void => {
        const vertical = from[0] === to[0];
        for (const a of [-half, half]) {
          for (const b of [-half, half]) {
            const shift = (p: [number, number, number]): [number, number, number] =>
              vertical ? [p[0] + a, p[1], p[2] + b] : [p[0], p[1] + a, p[2] + b];
            city.roofs.cylinder(shift(from), shift(to), 0.13, steel, { segments: 4, caps: false });
          }
        }
        for (let i = 0; i < bays; i++) {
          const at = (t: number, s: number, side: number): [number, number, number] => {
            const p = [0, 1, 2].map((k) => lerp(from[k] as number, to[k] as number, t)) as [number, number, number];
            return vertical ? [p[0] + s * half, p[1], p[2] + side * half] : [p[0], p[1] + s * half, p[2] + side * half];
          };
          const flip = i % 2 ? 1 : -1;
          for (const side of [-1, 1]) {
            city.roofs.cylinder(at(i / bays, flip, side), at((i + 1) / bays, -flip, side), 0.075, steel, { segments: 3, caps: false });
          }
        }
      };
      lattice([0, 0, 0], [0, height, 0], 0.9, Math.round(height / 3));
      lattice([-jib * 0.28, height, 0], [jib, height, 0], 0.7, Math.round(jib / 3));
      city.roofs.box(-jib * 0.28, height - 2.6, -1, -jib * 0.18, height - 0.4, 1, { color: Color.pale });
      city.roofs.box(0.9, height - 2.8, -1.1, 3, height - 0.6, 1.1, { color: Color.white });
      city.roofs.cylinder([0, height, 0], [0, height + 7, 0], 0.2, steel, { segments: 4, endRadius: 0.1 });
      city.roofs.cylinder([0, height + 7, 0], [jib * 0.7, height + 0.7, 0], 0.05, steel, { segments: 3 });
      city.roofs.cylinder([0, height + 7, 0], [-jib * 0.24, height + 0.7, 0], 0.05, steel, { segments: 3 });
      city.roofs.cylinder([jib * 0.62, height - 0.7, 0], [jib * 0.62, height - 16, 0], 0.04, steel, { segments: 3 });
    });
  };

  // ------------------------------------------- composed around the route

  const claim = (area: Area): Area => {
    taken.push(area);
    return area;
  };
  // Orange-trimmed offices left of the first roof, with a board on top.
  {
    const area = claim([-62, -27, -66, -24]);
    block(area, -12, { pattern: Pattern.ribbon, floorHeight: 3.8, bay: 1.7, wall: 0xf3f5f6, glass: 0x2f5f8c, seed: 41 }, true, true);
    city.roofs.box(-62.3, -16.6, -66.3, -26.7, -13.6, -23.7, paint.orange, { base: -1000 });
    billboard('kite', -44, -12, -60, 15, 7.5, 0.32);
    for (const z of [-28, -34, -40]) {
      city.flags.push({ x: -28, y: -5.6, z, width: 1.9, height: 1.2, color: Color.orange });
      city.roofs.cylinder([-28, -12, z], [-28, -5.5, z], 0.06, paint.trim, { segments: 6 });
    }
  }
  // Its taller neighbour, level with the first roof and dressed in orange.
  {
    const area = claim([-78, -38, -16, 28]);
    block(area, 5.2, { pattern: Pattern.ribbon, floorHeight: 3.8, bay: 1.6, wall: 0xf1f4f6, glass: 0x285073, seed: 47 }, true, true);
    city.roofs.box(-78.3, 0.9, -16.3, -37.7, 3.7, 28.3, paint.orange, { base: -1000 });
    billboard('pool', -52, 5.2, -9, 14, 7, 0.9);
    for (const z of [2, 8, 14]) {
      city.flags.push({ x: -39.4, y: 12, z, width: 2.1, height: 1.35, color: Color.orange });
      city.roofs.cylinder([-39.4, 5.2, z], [-39.4, 12.1, z], 0.06, paint.trim, { segments: 6 });
    }
  }
  // Glass tower to the right, close enough to show the clouds in its panes.
  tower(claim([38, 66, -74, -40]), 46, { pattern: Pattern.curtain, floorHeight: 3.9, bay: 1.6, wall: 0xdfe6ea, glass: 0x4a90c4, seed: 52 }, 0.75, true);
  // The high wall behind the start.
  block(claim([-30, 26, 26, 58]), 24, { pattern: Pattern.punched, floorHeight: 3.5, bay: 2.8, wall: 0xf1f4f6, glass: 0x33597d, seed: 63 }, true, false);
  city.signs.push({ id: 'library', x: -26.4, y: 12.4, z: 25.9, width: 5, height: 15, yaw: Math.PI });
  // Landmark: a tower that turns as it climbs.
  {
    claim([-104, -52, -434, -382]);
    const s: FacadeStyle = { pattern: Pattern.curtain, floorHeight: 4, bay: 1.7, wall: 0xe8eef2, glass: 0x5aa0d0, seed: 71 };
    const levels = 30;
    const total = 268;
    for (let i = 0; i < levels; i++) {
      const y0 = STREET + (total * i) / levels;
      const y1 = STREET + (total * (i + 1)) / levels;
      const angle = (i / levels) * 1.35;
      const half = 21 - (i / levels) * 6;
      const corners: [number, number][] = [
        [-half, half],
        [half, half],
        [half, -half],
        [-half, -half],
      ].map(([x, z]) => [
        -78 + (x as number) * Math.cos(angle) + (z as number) * Math.sin(angle),
        -408 - (x as number) * Math.sin(angle) + (z as number) * Math.cos(angle),
      ]);
      city.facades.ring(corners, y0, y1, s);
      city.roofs.polygon(corners.map(([x, z]) => [x, y1, z] as const), [0, 1, 0], paint.trim);
      const under = corners.map(([x, z]) => [x, y0, z] as const);
      city.roofs.polygon(under, [0, -1, 0], { color: Color.pale });
    }
    city.roofs.cylinder([-78, STREET + total, -408], [-78, STREET + total + 34, -408], 0.9, paint.trim, { segments: 8, endRadius: 0.15 });
  }
  // Works in progress, for the cranes.
  block(claim([196, 236, -262, -214]), 2, { pattern: Pattern.fins, floorHeight: 3.8, bay: 1.5, wall: 0xdbe2e7, glass: 0x285073, seed: 88 }, true, false);
  crane(216, 2, -240, 44, 46, 2.5);
  block(claim([-250, -212, -190, -150]), -6, { pattern: Pattern.punched, floorHeight: 3.5, bay: 2.6, wall: 0xf4f1ea, glass: 0x33597d, seed: 91 }, true, false);
  crane(-232, -6, -170, 38, 40, 0.5);

  // -------------------------------------------------------- the rest of it

  /** Two centres where buildings grow tall. */
  const skyline = (x: number, z: number): number =>
    Math.max(
      Math.exp(-(((x - 60) / 330) ** 2 + ((z + 800) / 230) ** 2)),
      0.85 * Math.exp(-(((x - 640) / 240) ** 2 + ((z + 220) / 330) ** 2)),
      0.7 * Math.exp(-(((x - 160) / 320) ** 2 + ((z - 620) / 220) ** 2)),
    );
  const boards: SignId[] = ['pool', 'radio', 'electric', 'type', 'kite', 'tea'];
  let boardIndex = 0;

  const reach = Math.ceil(CITY_REACH / BLOCK_PITCH);
  for (let gx = -reach; gx <= reach; gx++) {
    for (let gz = -reach; gz <= reach; gz++) {
      const blockX = gx * BLOCK_PITCH + BLOCK_PITCH / 2;
      const blockZ = gz * BLOCK_PITCH + BLOCK_PITCH / 2 - 60;
      const radius = Math.hypot(blockX - 20, blockZ + 150);
      if (radius > CITY_REACH || blockX - BLOCK_PITCH / 2 < SHORE_X + 14) continue;
      const half = (BLOCK_PITCH - STREET_WIDTH) / 2;
      const far = radius > 620;

      // Split the block into one, two or four lots.
      const lots: Area[] = [];
      const splitX = far ? (random() < 0.25 ? 2 : 1) : random() < 0.62 ? 2 : 1;
      const splitZ = far ? 1 : random() < 0.62 ? 2 : 1;
      const cutX = splitX === 2 ? between(-8, 8) : 0;
      const cutZ = splitZ === 2 ? between(-8, 8) : 0;
      for (let ix = 0; ix < splitX; ix++) {
        for (let iz = 0; iz < splitZ; iz++) {
          const inset = between(0.5, 3);
          const x0 = ix === 0 ? -half : cutX;
          const x1 = ix === splitX - 1 ? half : cutX;
          const z0 = iz === 0 ? -half : cutZ;
          const z1 = iz === splitZ - 1 ? half : cutZ;
          lots.push([blockX + x0 + inset, blockX + x1 - inset, blockZ + z0 + inset, blockZ + z1 - inset]);
        }
      }

      for (const lot of lots) {
        const [x0, x1, z0, z1] = lot;
        const x = (x0 + x1) / 2;
        const z = (z0 + z1) / 2;
        const route = nearestRoutePoint(x, z);
        const edgeDistance = Math.max(0, route.distance - Math.hypot(x1 - x0, z1 - z0) / 2);
        if (!isFree(lot, edgeDistance < 60 ? 9 : 3)) continue;

        const downtown = skyline(x, z);
        const s = style();
        let top: number;
        if (route.distance < DETAIL_DISTANCE) {
          // Safely out of reach right beside the route, at eye level further out.
          const ceiling = route.height - 15 + Math.max(0, edgeDistance - 20) * 0.75;
          top = Math.min(ceiling, route.height + lerp(-34, 9, random() ** 0.75) + downtown * 40);
          if (edgeDistance > 85 && random() < 0.22) top = between(8, 66);
          if (blocksFinishMast(x, z)) top = Math.min(top, -13);
          top = Math.max(top, STREET + 26);
        } else {
          top = lerp(-86, -20, random() ** 0.8) + downtown * between(70, 330);
          if (random() < 0.1) top += between(30, 90);
        }

        const height = top - STREET;
        const detailed = route.distance < DETAIL_DISTANCE;
        const slender = height > 128 && Math.min(x1 - x0, z1 - z0) > 14;
        if (slender) {
          tower(lot, top, height > 200 ? { ...s, pattern: random() < 0.7 ? Pattern.curtain : Pattern.fins } : s, random(), detailed);
          continue;
        }
        block(lot, top, s, detailed, edgeDistance < 90);

        if (!detailed) continue;
        const roll = random();
        if (roll < 0.16) {
          // A coloured storey below the roof line, or an awning strip.
          const color = random() < 0.65 ? Color.orange : pick([Color.amber, Color.azure]);
          const y = top - between(4, 9);
          city.roofs.box(x0 - 0.25, y, z0 - 0.25, x1 + 0.25, y + between(1.6, 3.2), z1 + 0.25, { ...paint.orange, color }, { base: -1000 });
        } else if (roll < 0.34 && edgeDistance > 14 && edgeDistance < 140) {
          const id = boards[boardIndex++ % boards.length] as SignId;
          const square = id === 'radio' || id === 'electric' || id === 'type';
          const h = square ? 9 : 7;
          const w = square ? 9 : 14;
          if (Math.min(x1 - x0, z1 - z0) > w + 2) {
            const yaw = Math.atan2(route.x - x, route.z - z);
            // Turn the board to the nearest wall direction, a touch towards the route.
            const square4 = (Math.round(yaw / (Math.PI / 2)) * Math.PI) / 2;
            billboard(id, x, top, z, w, h, lerp(square4, yaw, 0.25));
          }
        } else if (roll < 0.44) {
          const count = 3 + Math.floor(random() * 3);
          for (let i = 0; i < count; i++) {
            const fx = x0 + 1.2;
            const fz = z0 + 2 + i * 3.4;
            if (fz > z1 - 1) break;
            city.roofs.cylinder([fx, top, fz], [fx, top + 7, fz], 0.06, paint.trim, { segments: 5 });
            city.flags.push({ x: fx, y: top + 6.9, z: fz, width: 1.9, height: 1.2, color: Color.orange });
          }
        } else if (roll < 0.5 && height > 60) {
          city.signs.push({
            id: random() < 0.5 ? 'library' : 'transit',
            x: x1 + 0.12,
            y: top - 14,
            z: z1 - 4,
            width: 5,
            height: 15,
            yaw: Math.PI / 2,
          });
        }
      }
    }
  }

  // -------------------------------------------------------------- traffic

  const carColors = [0xffffff, 0xe8ecef, 0xbfc8cf, 0x39434d, 0x1b222a, 0xf6c12a, 0xc7d0d6, 0x2f5f8c];
  for (let i = 0; i < 420; i++) {
    const alongX = random() < 0.5;
    const line = Math.round(between(-4, 5)) * BLOCK_PITCH;
    const forwards = random() < 0.5;
    const lane = (forwards ? 1 : -1) * (random() < 0.5 ? 2.2 : 5.6);
    const start = between(-460, 460);
    city.cars.push({
      x: alongX ? start : line + lane,
      z: alongX ? line - 60 - lane : start,
      alongX,
      speed: (forwards ? 1 : -1) * between(8, 14),
      color: pick(carColors),
    });
  }

  // Low hills across the water close the view to the west.
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const z = lerp(-1500, 1100, t);
    const h = 26 + 46 * Math.abs(Math.sin(i * 1.7)) * inverseLerp(0, 0.15, Math.min(t, 1 - t));
    city.roofs.cylinder([-2050 - 90 * Math.sin(i * 2.3), STREET - 4, z], [-2050, STREET + h, z], 150, { color: 0x9fb4a8 }, {
      endRadius: 40,
      segments: 9,
      caps: true,
    });
  }

  return city;
}
