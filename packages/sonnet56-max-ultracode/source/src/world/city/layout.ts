/**
 * Decides where everything in the surrounding city goes. Pure data (no three.js) so the clearances
 * around the course can be checked in Node.
 *
 * The city is a street grid. Blocks close to the course stay well below its rooftops so the route never
 * feels walled in; farther out they climb into a dense skyline with a few landmark towers.
 */
import { mulberry32, type Vec3 } from '../../core/math.ts';
import type { LevelDefinition } from '../types.ts';

/** Horizontal clearance kept around every level solid, the zipline and the beacon (pennants and the like
 * overhang their roofs a little, so this is a bit more than the 14 m the course needs). */
export const COURSE_MARGIN = 16;
/** Radius assumed for the beacon tower drawn by the level renderer. */
const BEACON_RADIUS = 12;

export const GRID = { cell: 44, street: 11, originX: 6, originZ: 19 } as const;

/** Facade looks, kept in step with the facade shader. */
export const STYLE = { ribbon: 0, curtain: 1, punched: 2, smoked: 3, banded: 4, plain: 5 } as const;
/** Added to a style when the box is drawn as a cylinder, so the shader unrolls it by angle. */
export const CYLINDER_STYLE_OFFSET = 10;

export type Rgb = readonly [number, number, number];

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface CityBox {
  x: number;
  z: number;
  w: number;
  d: number;
  y0: number;
  y1: number;
  style: number;
  seed: number;
  tint: Rgb;
}

/** An instance of a unit-sized clutter shape standing on (x, y, z). */
export interface Placement {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  yaw: number;
  color: Rgb;
  /** Close enough to the course to be worth detail and a shadow. */
  near?: boolean;
}

export interface Billboard {
  x: number;
  y: number;
  z: number;
  /** 0 faces +Z. */
  yaw: number;
  width: number;
  height: number;
  /** Index into the artwork atlas. */
  art: number;
}

export interface Crane {
  x: number;
  z: number;
  /** Mast height above street level. */
  height: number;
  /** Direction the jib points, radians, 0 = +Z. */
  yaw: number;
  jib: number;
}

export interface Flock {
  x: number;
  y: number;
  z: number;
  radius: number;
  count: number;
}

export interface CityLayout {
  /** Close and middle distance blocks: they cast and receive shadows. */
  blocks: CityBox[];
  skyline: CityBox[];
  towers: CityBox[];
  parapets: Placement[];
  units: Placement[];
  tanks: Placement[];
  masts: Placement[];
  huts: Placement[];
  slabs: Placement[];
  flags: Placement[];
  billboards: Billboard[];
  cranes: Crane[];
  steam: { x: number; y: number; z: number; scale: number }[];
  flocks: Flock[];
  streetY: number;
  exclusions: Rect[];
  beacon: { x: number; z: number } | null;
}

const WHITE: Rgb = [1, 1, 1];

export const overlaps = (a: Rect, b: Rect): boolean => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const contains = (a: Rect, b: Rect): boolean => a.x0 <= b.x0 && a.x1 >= b.x1 && a.z0 <= b.z0 && a.z1 >= b.z1;

const rectAround = (x: number, z: number, halfX: number, halfZ: number): Rect => ({
  x0: x - halfX,
  x1: x + halfX,
  z0: z - halfZ,
  z1: z + halfZ,
});

/** Distance in the XZ plane from a point to a rectangle (0 inside). */
export const rectDistance = (r: Rect, x: number, z: number): number =>
  Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));

/** Footprints nothing may intrude into: every solid, the zipline run and the beacon, plus the margin. */
export function courseExclusions(level: LevelDefinition, margin = COURSE_MARGIN): Rect[] {
  // Hidden barriers sit on top of drawn structures, so they add nothing to keep clear of.
  const rects: Rect[] = level.solids.filter((s) => s.kind !== 'barrier').map((s) => ({
    x0: s.min.x - margin,
    x1: s.max.x + margin,
    z0: s.min.z - margin,
    z1: s.max.z + margin,
  }));
  for (const zip of level.ziplines) {
    rects.push({
      x0: Math.min(zip.from.x, zip.to.x) - margin,
      x1: Math.max(zip.from.x, zip.to.x) + margin,
      z0: Math.min(zip.from.z, zip.to.z) - margin,
      z1: Math.max(zip.from.z, zip.to.z) + margin,
    });
  }
  for (const prop of level.props) {
    if (prop.type === 'beacon') rects.push(rectAround(prop.pos.x, prop.pos.z, BEACON_RADIUS + margin, BEACON_RADIUS + margin));
  }
  // Drop rectangles swallowed by others to keep later tests cheap (of identical ones, keep the first).
  return rects.filter((r, i) => !rects.some((other, j) => j !== i && contains(other, r) && (j < i || !contains(r, other))));
}

/** Shrinks a lot until it clears every exclusion, or returns null if too little is left. */
function fitLot(lot: Rect, exclusions: Rect[], minSide: number): Rect | null {
  let r = { ...lot };
  for (let pass = 0; pass < 8; pass++) {
    const hit = exclusions.find((e) => overlaps(r, e));
    if (!hit) return r;
    const candidates: Rect[] = [
      { ...r, x1: Math.min(r.x1, hit.x0) },
      { ...r, x0: Math.max(r.x0, hit.x1) },
      { ...r, z1: Math.min(r.z1, hit.z0) },
      { ...r, z0: Math.max(r.z0, hit.z1) },
    ].filter((c) => c.x1 - c.x0 >= minSide && c.z1 - c.z0 >= minSide);
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0));
    r = candidates[0];
  }
  return null;
}

/** Distance from point to segment in the XZ plane. */
const segmentDistance = (x: number, z: number, ax: number, az: number, bx: number, bz: number): number => {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};

interface Volume3 {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

/** Whether the straight line between two points passes through a box (slab test, stopping just short). */
function crosses(from: Vec3, to: Vec3, box: Volume3): boolean {
  let near = 0;
  let far = 0.985;
  for (const [origin, delta, lo, hi] of [
    [from.x, to.x - from.x, box.x0, box.x1],
    [from.y, to.y - from.y, box.y0, box.y1],
    [from.z, to.z - from.z, box.z0, box.z1],
  ]) {
    if (Math.abs(delta) < 1e-6) {
      if (origin < lo || origin > hi) return false;
      continue;
    }
    const a = (lo - origin) / delta;
    const b = (hi - origin) / delta;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) return false;
  }
  return true;
}

export function createCityLayout(level: LevelDefinition, seed: number): CityLayout {
  const random = mulberry32(seed * 7919 + 17);
  const between = (min: number, max: number): number => min + random() * (max - min);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const chance = (p: number): boolean => random() < p;

  const streetY = level.streetY;
  const exclusions = courseExclusions(level);
  const roofs = level.solids
    .filter((s) => s.kind === 'building')
    .map((s) => ({ x0: s.min.x, x1: s.max.x, z0: s.min.z, z1: s.max.z, top: s.max.y }));
  const beaconProp = level.props.find((p) => p.type === 'beacon');
  const beacon = beaconProp && beaconProp.type === 'beacon' ? { x: beaconProp.pos.x, z: beaconProp.pos.z } : null;
  const start = level.checkpoints[0]?.spawn ?? { x: 0, y: 24, z: 0 };

  const bounds = roofs.reduce(
    (b, r) => ({ x0: Math.min(b.x0, r.x0), x1: Math.max(b.x1, r.x1), z0: Math.min(b.z0, r.z0), z1: Math.max(b.z1, r.z1) }),
    { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity },
  );
  const centreX = (bounds.x0 + bounds.x1) / 2;
  const centreZ = (bounds.z0 + bounds.z1) / 2;

  const layout: CityLayout = {
    blocks: [],
    skyline: [],
    towers: [],
    parapets: [],
    units: [],
    tanks: [],
    masts: [],
    huts: [],
    slabs: [],
    flags: [],
    billboards: [],
    cranes: [],
    steam: [],
    flocks: [],
    streetY,
    exclusions,
    beacon,
  };

  const courseDistance = (x: number, z: number): number => roofs.reduce((d, r) => Math.min(d, rectDistance(r, x, z)), Infinity);
  /** Lowest course rooftop within reach, so neighbouring blocks stay visibly below it. */
  const nearbyRoof = (x: number, z: number, reach: number): number => {
    let lowest = Infinity;
    let closest = Infinity;
    let closestTop = 16;
    for (const r of roofs) {
      const d = rectDistance(r, x, z);
      if (d < reach) lowest = Math.min(lowest, r.top);
      if (d < closest) {
        closest = d;
        closestTop = r.top;
      }
    }
    return Number.isFinite(lowest) ? lowest : closestTop;
  };

  /** Height limit that keeps the beacon standing clear against the sky. */
  const beaconCap = (x: number, z: number): number => {
    if (!beacon) return Infinity;
    const behindX = beacon.x + (beacon.x - start.x) * 1.4;
    const behindZ = beacon.z + (beacon.z - start.z) * 1.4;
    if (segmentDistance(x, z, start.x, start.z, behindX, behindZ) < 48) return 24;
    // The last stretch runs due west toward it.
    if (x < bounds.x1 && x > beacon.x - 520 && Math.abs(z - beacon.z) < 62) return 22;
    return Infinity;
  };

  /** Where the tall towers bunch up. */
  const downtown = [
    { x: centreX - 40, z: centreZ - 560, r: 190, lift: 80 },
    { x: centreX - 430, z: centreZ - 250, r: 170, lift: 60 },
    { x: centreX + 470, z: centreZ - 40, r: 190, lift: 70 },
    { x: centreX + 260, z: centreZ + 430, r: 170, lift: 55 },
    { x: centreX - 250, z: centreZ + 360, r: 150, lift: 40 },
  ];
  const lift = (x: number, z: number): number =>
    downtown.reduce((sum, c) => sum + c.lift * Math.exp(-((x - c.x) ** 2 + (z - c.z) ** 2) / (c.r * c.r)), 0);

  const tintFor = (style: number): Rgb => {
    const v = between(0.9, 1.04);
    if (style === STYLE.curtain) return [v * between(0.9, 1.05), v, v * between(1.0, 1.08)];
    const warm = between(-0.025, 0.035);
    return [v + warm, v, v - warm * 0.6];
  };

  const nearStyle = (): number => {
    const r = random();
    if (r < 0.34) return STYLE.ribbon;
    if (r < 0.56) return STYLE.curtain;
    if (r < 0.78) return STYLE.punched;
    if (r < 0.9) return STYLE.smoked;
    return STYLE.banded;
  };
  const farStyle = (): number => {
    const r = random();
    if (r < 0.45) return STYLE.curtain;
    if (r < 0.74) return STYLE.ribbon;
    if (r < 0.86) return STYLE.punched;
    if (r < 0.96) return STYLE.smoked;
    return STYLE.banded;
  };

  // ------------------------------------------------------------------------------------------
  // Roof dressing
  // ------------------------------------------------------------------------------------------

  const unitColors: Rgb[] = [
    [0.86, 0.88, 0.92],
    [0.62, 0.66, 0.72],
    [0.95, 0.95, 0.95],
    [0.42, 0.46, 0.53],
  ];

  const addParapet = (box: CityBox): void => {
    const h = 0.55;
    const t = 0.34;
    const y = box.y1;
    const color: Rgb = [0.93, 0.94, 0.96];
    layout.parapets.push({ x: box.x, y, z: box.z - box.d / 2 + t / 2, sx: box.w, sy: h, sz: t, yaw: 0, color });
    layout.parapets.push({ x: box.x, y, z: box.z + box.d / 2 - t / 2, sx: box.w, sy: h, sz: t, yaw: 0, color });
    layout.parapets.push({ x: box.x - box.w / 2 + t / 2, y, z: box.z, sx: t, sy: h, sz: box.d - t * 2, yaw: 0, color });
    layout.parapets.push({ x: box.x + box.w / 2 - t / 2, y, z: box.z, sx: t, sy: h, sz: box.d - t * 2, yaw: 0, color });
  };

  const dressRoof = (box: CityBox, distance: number): void => {
    const near = distance < 80;
    const taken: Rect[] = [];
    const inner = { x0: box.x - box.w / 2 + 1.1, x1: box.x + box.w / 2 - 1.1, z0: box.z - box.d / 2 + 1.1, z1: box.z + box.d / 2 - 1.1 };
    const place = (w: number, d: number): { x: number; z: number } | null => {
      if (inner.x1 - inner.x0 < w || inner.z1 - inner.z0 < d) return null;
      for (let attempt = 0; attempt < 6; attempt++) {
        const x = between(inner.x0 + w / 2, inner.x1 - w / 2);
        const z = between(inner.z0 + d / 2, inner.z1 - d / 2);
        const r = rectAround(x, z, w / 2 + 0.3, d / 2 + 0.3);
        if (!taken.some((t) => overlaps(t, r))) {
          taken.push(r);
          return { x, z };
        }
      }
      return null;
    };
    const y = box.y1;

    if (chance(near ? 0.55 : 0.4)) {
      const w = between(3, 5.5);
      const d = between(3, 5);
      const h = between(2.6, 3.6);
      const spot = place(w, d);
      if (spot) layout.huts.push({ x: spot.x, y, z: spot.z, sx: w, sy: h, sz: d, yaw: pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), color: WHITE });
    }
    if (chance(near ? 0.3 : 0.16)) {
      const radius = between(1.4, 2.4);
      const spot = place(radius * 2, radius * 2);
      if (spot) layout.tanks.push({ x: spot.x, y, z: spot.z, sx: radius, sy: radius * between(0.95, 1.3), sz: radius, yaw: between(0, 6.28), color: pick(unitColors) });
    }
    const units = Math.min(near ? 9 : 4, Math.floor((box.w * box.d) / (near ? 55 : 110)) + 1);
    for (let i = 0; i < units; i++) {
      const w = between(1.5, 3.4);
      const d = between(1.4, 2.8);
      const h = between(0.8, 1.7);
      const spot = place(w, d);
      if (spot) layout.units.push({ x: spot.x, y, z: spot.z, sx: w, sy: h, sz: d, yaw: chance(0.5) ? 0 : Math.PI / 2, color: pick(unitColors), near });
    }
    if (near && chance(0.5)) {
      // Duct run or a row of solar panels.
      const alongX = box.w > box.d;
      const length = between(0.45, 0.8) * ((alongX ? box.w : box.d) - 2.4);
      const spot = place(alongX ? length : 0.9, alongX ? 0.9 : length);
      if (spot) layout.slabs.push({ x: spot.x, y, z: spot.z, sx: alongX ? length : 0.9, sy: between(0.45, 0.8), sz: alongX ? 0.9 : length, yaw: 0, color: pick(unitColors) });
    }
    if (near && chance(0.28)) {
      const rows = 2 + Math.floor(random() * 3);
      const spot = place(7, rows * 1.7);
      if (spot) {
        for (let row = 0; row < rows; row++) {
          layout.slabs.push({ x: spot.x, y: y + 0.35, z: spot.z - (rows - 1) * 0.85 + row * 1.7, sx: 6.6, sy: 0.12, sz: 1.1, yaw: 0, color: [0.11, 0.19, 0.36] });
        }
      }
    }
    if (chance(near ? 0.3 : 0.18)) {
      const spot = place(1.2, 1.2);
      if (spot) layout.masts.push({ x: spot.x, y, z: spot.z, sx: 1, sy: between(5, 13), sz: 1, yaw: between(0, 3.14), color: chance(0.35) ? [0.86, 0.16, 0.08] : [0.8, 0.83, 0.88] });
    }
    if (near && layout.units.length > 0 && chance(0.2)) {
      const unit = layout.units[layout.units.length - 1];
      const scale = between(0.8, 1.4);
      // The plume drifts south-east, so that side must be clear of the course too.
      const plume = { x0: unit.x - 2, x1: unit.x + 6 * scale, z0: unit.z - 2, z1: unit.z + 3 * scale };
      if (unit.y === y && !exclusions.some((e) => overlaps(e, plume))) layout.steam.push({ x: unit.x, y: unit.y + unit.sy, z: unit.z, scale });
    }
  };

  /** A row of orange pennants along the roof edge that faces the course. */
  const addFlags = (box: CityBox, nx: number, nz: number): void => {
    const alongX = nz !== 0;
    const length = alongX ? box.w : box.d;
    const count = Math.min(5, Math.floor(length / 4.2));
    if (count < 2) return;
    const spacing = (length - 2.4) / (count - 1);
    for (let i = 0; i < count; i++) {
      const offset = -length / 2 + 1.2 + spacing * i;
      layout.flags.push({
        x: box.x + (alongX ? offset : (nx * box.w) / 2 - nx * 0.4),
        y: box.y1,
        z: box.z + (alongX ? (nz * box.d) / 2 - nz * 0.4 : offset),
        sx: 1,
        sy: between(3.4, 4.6),
        sz: 1,
        yaw: 0.35 + between(-0.12, 0.12),
        color: [1, 0.36, 0.015],
      });
    }
  };

  /** Outward direction (axis aligned) from a box toward the closest bit of the course. */
  const towardCourse = (x: number, z: number): { nx: number; nz: number } => {
    let best = Infinity;
    let dx = 0;
    let dz = 1;
    for (const r of roofs) {
      const px = Math.max(r.x0, Math.min(x, r.x1));
      const pz = Math.max(r.z0, Math.min(z, r.z1));
      const d = Math.hypot(px - x, pz - z);
      if (d < best) {
        best = d;
        dx = px - x;
        dz = pz - z;
      }
    }
    return Math.abs(dx) > Math.abs(dz) ? { nx: Math.sign(dx), nz: 0 } : { nx: 0, nz: Math.sign(dz) || 1 };
  };

  // ------------------------------------------------------------------------------------------
  // Blocks
  // ------------------------------------------------------------------------------------------

  const { cell, street, originX, originZ } = GRID;
  const reach = 760;
  const first = { i: Math.floor((centreX - reach - originX) / cell), k: Math.floor((centreZ - reach - originZ) / cell) };
  const last = { i: Math.ceil((centreX + reach - originX) / cell), k: Math.ceil((centreZ + reach - originZ) / cell) };

  for (let i = first.i; i <= last.i; i++) {
    for (let k = first.k; k <= last.k; k++) {
      const block: Rect = {
        x0: originX + i * cell + street / 2,
        x1: originX + (i + 1) * cell - street / 2,
        z0: originZ + k * cell + street / 2,
        z1: originZ + (k + 1) * cell - street / 2,
      };
      const bx = (block.x0 + block.x1) / 2;
      const bz = (block.z0 + block.z1) / 2;
      const radial = Math.hypot(bx - centreX, bz - centreZ);
      if (radial > reach) continue;
      const distance = courseDistance(bx, bz);

      // Plazas and gaps break up the grid farther out.
      if (distance > 120 && chance(radial > 480 ? 0.2 : 0.07)) continue;

      const lots: Rect[] = [];
      const split = distance < 150 ? random() : 0.3 + random() * 0.7;
      const gap = 1.6;
      const cutX = block.x0 + (block.x1 - block.x0) * between(0.4, 0.6);
      const cutZ = block.z0 + (block.z1 - block.z0) * between(0.4, 0.6);
      if (split < 0.34 && distance < 170) {
        lots.push(
          { x0: block.x0, x1: cutX - gap / 2, z0: block.z0, z1: cutZ - gap / 2 },
          { x0: cutX + gap / 2, x1: block.x1, z0: block.z0, z1: cutZ - gap / 2 },
          { x0: block.x0, x1: cutX - gap / 2, z0: cutZ + gap / 2, z1: block.z1 },
          { x0: cutX + gap / 2, x1: block.x1, z0: cutZ + gap / 2, z1: block.z1 },
        );
      } else if (split < 0.55) {
        lots.push({ ...block, x1: cutX - gap / 2 }, { ...block, x0: cutX + gap / 2 });
      } else if (split < 0.72) {
        lots.push({ ...block, z1: cutZ - gap / 2 }, { ...block, z0: cutZ + gap / 2 });
      } else {
        const inset = between(0, 2.5);
        lots.push({ x0: block.x0 + inset, x1: block.x1 - inset, z0: block.z0 + inset, z1: block.z1 - inset });
      }

      for (const lot of lots) {
        const fitted = fitLot(lot, exclusions, 7.5);
        if (!fitted) continue;
        const w = fitted.x1 - fitted.x0;
        const d = fitted.z1 - fitted.z0;
        const x = (fitted.x0 + fitted.x1) / 2;
        const z = (fitted.z0 + fitted.z1) / 2;
        const lotDistance = courseDistance(x, z);
        const isSkyline = lotDistance > 190;

        let top: number;
        let style: number;
        if (lotDistance < 75) {
          const cap = nearbyRoof(x, z, 55) - 6.5;
          top = cap - between(0, 1) ** 1.25 * 22;
          style = nearStyle();
        } else if (lotDistance < 190) {
          const t = (lotDistance - 75) / 115;
          top = streetY + between(16, 44) + t * between(0, 14) + lift(x, z) * 0.4;
          if (lotDistance > 115 && chance(0.09)) top = streetY + between(62, 92);
          style = nearStyle();
        } else {
          top = streetY + between(22, 62) + between(0, 1) ** 2 * 30 + lift(x, z) * between(0.35, 1.25);
          if (chance(0.07)) top += between(25, 55);
          style = farStyle();
        }
        top = Math.min(top, beaconCap(x, z) - between(0, 5));
        top = Math.max(top, streetY + 5.5);

        const box: CityBox = { x, z, w, d, y0: streetY, y1: top, style, seed: random() * 97, tint: tintFor(style) };
        const list = isSkyline ? layout.skyline : layout.blocks;

        // A stepped crown gives taller buildings a less boxy outline.
        const height = top - streetY;
        if (height > 42 && chance(0.45) && w > 11 && d > 11) {
          const podium = streetY + height * between(0.68, 0.84);
          list.push({ ...box, y1: podium });
          const shrink = between(0.62, 0.8);
          const crown: CityBox = { ...box, w: w * shrink, d: d * shrink, y0: podium, seed: box.seed + 3 };
          list.push(crown);
          if (height > 80 && chance(0.5)) {
            layout.masts.push({ x, y: top, z, sx: 2.2, sy: between(12, 26), sz: 2.2, yaw: 0, color: [0.82, 0.85, 0.9] });
          }
        } else {
          list.push(box);
        }

        if (lotDistance < 190 && top < 60) {
          addParapet(height > 42 && list[list.length - 1].y0 > streetY ? list[list.length - 1] : box);
          if (lotDistance < 135) dressRoof(list[list.length - 1], lotDistance);
          if (lotDistance < 70 && chance(0.34)) {
            const facing = towardCourse(x, z);
            addFlags(list[list.length - 1], facing.nx, facing.nz);
          }
        }
      }
    }
  }

  // ------------------------------------------------------------------------------------------
  // Landmarks: a ring of distinctive towers that stand out of the haze.
  // ------------------------------------------------------------------------------------------

  const landmark = (x: number, z: number): { x: number; z: number; top: (h: number) => number } | null => {
    if (overlaps(rectAround(x, z, 34, 34), { ...bounds }) || beaconCap(x, z) < Infinity) return null;
    // Clear the skyline boxes standing where the landmark goes.
    const site = rectAround(x, z, 24, 24);
    const clear = (boxes: CityBox[]): CityBox[] => boxes.filter((b) => !overlaps(site, rectAround(b.x, b.z, b.w / 2, b.d / 2)));
    layout.skyline = clear(layout.skyline);
    layout.blocks = clear(layout.blocks);
    return { x, z, top: (h) => streetY + h };
  };
  const box = (list: CityBox[], x: number, z: number, w: number, d: number, y0: number, y1: number, style: number): void => {
    list.push({ x, z, w, d, y0, y1, style, seed: random() * 97, tint: tintFor(style) });
  };

  // Round glass drum tower with white collars.
  const drum = landmark(centreX + 150, centreZ - 400);
  if (drum) {
    box(layout.towers, drum.x, drum.z, 32, 32, streetY, drum.top(150), STYLE.curtain);
    box(layout.towers, drum.x, drum.z, 35, 35, drum.top(100), drum.top(104), STYLE.plain);
    box(layout.towers, drum.x, drum.z, 35, 35, drum.top(150), drum.top(154), STYLE.plain);
    box(layout.towers, drum.x, drum.z, 18, 18, drum.top(154), drum.top(172), STYLE.ribbon);
    layout.masts.push({ x: drum.x, y: drum.top(172), z: drum.z, sx: 3, sy: 34, sz: 3, yaw: 0, color: [0.86, 0.16, 0.08] });
  }
  // Stepped spire.
  const spire = landmark(centreX - 300, centreZ - 470);
  if (spire) {
    const tiers = [
      [40, 0, 70],
      [31, 70, 130],
      [22, 130, 176],
      [13, 176, 206],
    ];
    for (const [size, from, to] of tiers) box(layout.skyline, spire.x, spire.z, size, size, spire.top(from), spire.top(to), STYLE.punched);
    layout.masts.push({ x: spire.x, y: spire.top(206), z: spire.z, sx: 3, sy: 40, sz: 3, yaw: 0, color: [0.82, 0.85, 0.9] });
  }
  // Twin slabs joined by a bridge.
  const twins = landmark(centreX + 430, centreZ - 250);
  if (twins) {
    box(layout.skyline, twins.x, twins.z - 17, 24, 14, streetY, twins.top(160), STYLE.curtain);
    box(layout.skyline, twins.x, twins.z + 17, 24, 14, streetY, twins.top(142), STYLE.curtain);
    box(layout.skyline, twins.x, twins.z, 8, 22, twins.top(92), twins.top(100), STYLE.plain);
  }
  // Tall white slab with deep horizontal bands.
  const slab = landmark(centreX - 440, centreZ + 80);
  if (slab) {
    box(layout.skyline, slab.x, slab.z, 20, 52, streetY, slab.top(132), STYLE.ribbon);
    box(layout.skyline, slab.x, slab.z, 14, 40, slab.top(132), slab.top(144), STYLE.smoked);
  }
  // Slim glass needle to the south.
  const needle = landmark(centreX + 120, centreZ + 470);
  if (needle) {
    box(layout.towers, needle.x, needle.z, 22, 22, streetY, needle.top(138), STYLE.smoked);
    box(layout.towers, needle.x, needle.z, 12, 12, needle.top(138), needle.top(184), STYLE.curtain);
    layout.masts.push({ x: needle.x, y: needle.top(184), z: needle.z, sx: 2.4, sy: 30, sz: 2.4, yaw: 0, color: [0.82, 0.85, 0.9] });
  }
  // A second drum, smaller, beyond the finish.
  const silo = landmark(centreX - 360, centreZ - 190);
  if (silo) {
    box(layout.towers, silo.x, silo.z, 24, 24, streetY, silo.top(96), STYLE.ribbon);
    box(layout.towers, silo.x, silo.z, 27, 27, silo.top(96), silo.top(101), STYLE.plain);
  }

  // ------------------------------------------------------------------------------------------
  // Billboards facing the route, cranes, birds
  // ------------------------------------------------------------------------------------------

  const usedForBillboard = new Set<CityBox>();
  const toVolume = (s: LevelDefinition['solids'][number]): Volume3 => ({ x0: s.min.x, x1: s.max.x, y0: s.min.y, y1: s.max.y, z0: s.min.z, z1: s.max.z });
  const solidBoxes = level.solids.filter((s) => s.kind !== 'barrier').map(toVolume);
  /** The signs that are part of the course itself. */
  const courseSigns = level.solids.filter((s) => s.kind === 'billboard').map(toVolume);
  const volumeOf = (b: CityBox): Volume3 => ({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, y0: b.y0, y1: b.y1, z0: b.z - b.d / 2, z1: b.z + b.d / 2 });
  const panelOf = (o: Billboard): Volume3 => {
    const onX = Math.abs(Math.sin(o.yaw)) > 0.7;
    const hx = onX ? 0.3 : o.width / 2;
    const hz = onX ? o.width / 2 : 0.3;
    return { x0: o.x - hx, x1: o.x + hx, y0: o.y - o.height / 2, y1: o.y + o.height / 2, z0: o.z - hz, z1: o.z + hz };
  };
  /** Whether nothing on the course or in the city (bar `except`) blocks the straight line between two points. */
  const canSee = (from: Vec3, to: Vec3, except: CityBox): boolean =>
    !solidBoxes.some((b) => crosses(from, to, b)) &&
    !layout.blocks.some((b) => b !== except && crosses(from, to, volumeOf(b))) &&
    !layout.billboards.some((o) => crosses(from, to, panelOf(o)));

  /** Viewpoints along the route with the direction the runner looks from them. */
  const views = [
    { x: 0, z: -5, dx: 0.5, dz: -1 },
    { x: 0, z: -68, dx: -0.8, dz: -0.6 },
    { x: 0, z: -122, dx: 0.8, dz: -0.6 },
    { x: -5, z: -155, dx: -0.5, dz: -0.87 },
    { x: 55, z: -156, dx: 1, dz: 0.3 },
    { x: 111, z: -160, dx: 0.45, dz: -0.9 },
    { x: 111, z: -225, dx: -0.3, dz: -1 },
    { x: 60, z: -271, dx: -1, dz: 0.35 },
    { x: 20, z: -271, dx: -0.9, dz: -0.45 },
  ];
  const eyeAt = (view: (typeof views)[number]): Vec3 => ({ x: view.x, y: nearbyRoof(view.x, view.z, 0.5) + 1.62, z: view.z });
  /** Left edge, middle and right edge of a panel at mid height. */
  const span = (board: Billboard): Vec3[] =>
    [-0.46, 0, 0.46].map((side) => ({
      x: board.x + side * Math.cos(board.yaw) * board.width,
      y: board.y,
      z: board.z - side * Math.sin(board.yaw) * board.width,
    }));
  /** A board peeking out from behind one of the course's own signs reads as a mistake. */
  const behindCourseSign = (board: Billboard): boolean =>
    views.some((view) => {
      const eye = eyeAt(view);
      const vx = board.x - eye.x;
      const vz = board.z - eye.z;
      if ((vx * view.dx + vz * view.dz) / (Math.hypot(vx, vz) * Math.hypot(view.dx, view.dz)) < 0.6) return false;
      return span(board).some((point) => courseSigns.some((sign) => crosses(eye, point, sign)));
    });
  /** Too close to a panel already placed (back to back they hide each other), or in its line of sight. */
  const crowdsAnother = (board: Billboard): boolean =>
    layout.billboards.some(
      (other) =>
        Math.hypot(other.x - board.x, other.z - board.z) < 45 ||
        span(other).some((point) => crosses(eyeAt(views[other.art]), point, panelOf(board))),
    );
  /** Which way the panel faces and how big it is when mounted on the given block, seen from `eye`. */
  const mount = (b: CityBox, eye: Vec3, lift: number): Billboard => {
    const vx = eye.x - b.x;
    const vz = eye.z - b.z;
    const onX = Math.abs(vx) / b.w > Math.abs(vz) / b.d;
    const nx = onX ? Math.sign(vx) : 0;
    const nz = onX ? 0 : Math.sign(vz);
    const width = Math.min(18, (onX ? b.d : b.w) * 0.94);
    const height = width * 0.5;
    return {
      x: b.x + nx * (b.w / 2 - 0.6),
      y: b.y1 + lift + height / 2,
      z: b.z + nz * (b.d / 2 - 0.6),
      yaw: Math.atan2(nx, nz),
      width,
      height,
      art: 0,
    };
  };
  views.forEach((view, art) => {
    const length = Math.hypot(view.dx, view.dz);
    const eye = eyeAt(view);
    let best: CityBox | null = null;
    let bestLift = 0;
    let bestScore = -Infinity;
    for (const b of layout.blocks) {
      if (usedForBillboard.has(b) || b.y0 > streetY || Math.min(b.w, b.d) < 8.5) continue;
      const vx = b.x - eye.x;
      const vz = b.z - eye.z;
      const d = Math.hypot(vx, vz);
      if (d < 36 || d > 170) continue;
      const align = (vx * view.dx + vz * view.dz) / (d * length);
      if (align < 0.72) continue;
      // Low roofs get taller frames so the panel clears the course's roof edges.
      for (const lift of [1.2, 6, 11]) {
        const board = mount(b, eye, lift);
        // Keep it near eye level: high enough to clear roof edges, not so high it hangs in the sky.
        if (board.y < eye.y - d * 0.2 || board.y > eye.y + d * 0.22) continue;
        // The whole width must be readable from here, not just a sliver of it.
        if (!span(board).every((point) => canSee(eye, point, b)) || behindCourseSign(board) || crowdsAnother(board)) continue;
        const lowerEdge = canSee(eye, { x: board.x, y: board.y - board.height * 0.4, z: board.z }, b);
        const facing = -(vx * Math.sin(board.yaw) + vz * Math.cos(board.yaw)) / d;
        const score = align * 2.5 + facing * 1.5 + board.width / 14 - d / 110 - lift / 16 + (lowerEdge ? 0.8 : 0);
        if (score > bestScore) {
          best = b;
          bestLift = lift;
          bestScore = score;
        }
      }
    }
    if (!best) return;
    usedForBillboard.add(best);
    const chosen: CityBox = best;
    const board = { ...mount(chosen, eye, bestLift), art };
    layout.billboards.push(board);
    const { x, z, width, height } = board;
    const nx = Math.round(Math.sin(board.yaw));
    const nz = Math.round(Math.cos(board.yaw));
    const onX = nx !== 0;
    // Two posts holding it up, set just behind the panel.
    for (const side of [-0.36, 0.36]) {
      layout.slabs.push({
        x: x - nx * 0.45 + (onX ? 0 : side * width),
        y: chosen.y1,
        z: z - nz * 0.45 + (onX ? side * width : 0),
        sx: 0.4,
        sy: bestLift + height * 0.8,
        sz: 0.4,
        yaw: 0,
        color: [0.3, 0.33, 0.4],
      });
    }
    // Keep roof clutter from poking through the panel.
    const strip = rectAround(x, z, onX ? 2.2 : width / 2 + 0.5, onX ? width / 2 + 0.5 : 2.2);
    const clear = (items: Placement[]): Placement[] =>
      items.filter((p) => Math.abs(p.y - chosen.y1) > 1 || !overlaps(strip, rectAround(p.x, p.z, p.sx / 2, p.sz / 2)));
    layout.units = clear(layout.units);
    layout.huts = clear(layout.huts);
    layout.tanks = clear(layout.tanks);
    layout.flags = clear(layout.flags);
  });

  // None of these may reach into the ring the main menu camera flies (radius 150 around the middle of the
  // course, 52 to 64 m up, which is jib height).
  const craneSites = [
    { x: -156, z: -118, height: 82 },
    { x: 210, z: -102, height: 94 },
    { x: 58, z: -372, height: 76 },
    { x: -128, z: -22, height: 98 },
    { x: 205, z: -300, height: 88 },
    { x: -215, z: -365, height: 104 },
  ];
  for (const site of craneSites) {
    if (exclusions.some((e) => overlaps(e, rectAround(site.x, site.z, 4, 4)))) continue;
    // Point the jib away from the course.
    const yaw = Math.atan2(site.x - centreX, site.z - centreZ) + between(-0.5, 0.5);
    const jib = between(30, 42);
    layout.cranes.push({ x: site.x, z: site.z, height: site.height, yaw, jib });
    const footprint = rectAround(site.x, site.z, 6, 6);
    const clear = (boxes: CityBox[]): CityBox[] => boxes.filter((b) => !overlaps(footprint, rectAround(b.x, b.z, b.w / 2, b.d / 2)));
    layout.blocks = clear(layout.blocks);
    layout.skyline = clear(layout.skyline);
    const above = (items: Placement[]): Placement[] => items.filter((p) => !overlaps(footprint, rectAround(p.x, p.z, p.sx / 2, p.sz / 2)));
    layout.parapets = above(layout.parapets);
    layout.units = above(layout.units);
    layout.huts = above(layout.huts);
    layout.tanks = above(layout.tanks);
    layout.masts = above(layout.masts);
    layout.slabs = above(layout.slabs);
    layout.flags = above(layout.flags);
  }

  layout.flocks.push(
    { x: -70, y: 44, z: -120, radius: 34, count: 14 },
    { x: 205, y: 56, z: -330, radius: 45, count: 12 },
    { x: 30, y: 72, z: -405, radius: 60, count: 10 },
  );

  return layout;
}
