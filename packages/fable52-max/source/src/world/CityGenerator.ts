/**
 * Procedural background city.
 *
 * Produces plain data: a few hundred textured buildings on a street grid around the
 * course, simple roof furniture for the ones seen from above, and a ring of distant
 * silhouettes for the skyline. Everything is seeded, so the city is identical on every
 * launch.
 *
 * The generator keeps the play space honest:
 *  - nothing is placed within reach of a course roof,
 *  - close buildings are either far below the kill plane or far taller than the player
 *    can climb, and they are solid, so there are no invisible walls and nothing to
 *    fall "into".
 */
import { mulberry32 } from '../core/math.ts';
import { BUILDING_BOTTOM } from './LevelBuilder.ts';
import type { CourseBounds, FacadeStyle, LevelData, MaterialId, SolidDef } from './LevelTypes.ts';

export interface CityBuilding {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  top: number;
  style: FacadeStyle;
  /** Brightness multiplier baked into the vertex colours. */
  tint: number;
}

export interface CityRoofBox {
  mat: MaterialId;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
}

export interface FarTower {
  x: number;
  z: number;
  w: number;
  d: number;
  top: number;
  /** 0..1, lighter = further into the haze. */
  shade: number;
}

export interface CityData {
  buildings: CityBuilding[];
  roofBoxes: CityRoofBox[];
  far: FarTower[];
  solids: SolidDef[];
}

const PITCH = 62;
const STREET = 17;
const EXTENT_MIN_X = -760;
const EXTENT_MAX_X = 620;
const EXTENT_MIN_Z = -780;
const EXTENT_MAX_Z = 600;
/** Generated buildings keep at least this far from any course roof. */
const KEEP_OUT = 15;
/** Within this distance of the course, buildings are forced very low or very tall. */
const NEAR = 48;
/** Buildings this close to the course get collision. */
const SOLID_RANGE = 75;

function rectDistance(ax0: number, az0: number, ax1: number, az1: number, b: CourseBounds): number {
  const dx = Math.max(b.minX - ax1, ax0 - b.maxX, 0);
  const dz = Math.max(b.minZ - az1, az0 - b.maxZ, 0);
  return Math.hypot(dx, dz);
}

export function generateCity(level: LevelData, seed = 20260722): CityData {
  const rand = mulberry32(seed);
  const range = (a: number, b: number): number => a + (b - a) * rand();
  const buildings: CityBuilding[] = [];
  const roofBoxes: CityRoofBox[] = [];
  const solids: SolidDef[] = [];

  // Samples of the menu fly-through so no tower is ever grown through the camera path.
  const fly: Array<[number, number, number]> = [];
  const fp = level.flyPath;
  const n = fp.length / 3;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      fly.push([
        fp[i * 3] + (fp[j * 3] - fp[i * 3]) * t,
        fp[i * 3 + 1] + (fp[j * 3 + 1] - fp[i * 3 + 1]) * t,
        fp[i * 3 + 2] + (fp[j * 3 + 2] - fp[i * 3 + 2]) * t,
      ]);
    }
  }

  const courseDistance = (x0: number, z0: number, x1: number, z1: number): number => {
    let d = Infinity;
    for (const r of level.courseRoofs) d = Math.min(d, rectDistance(x0, z0, x1, z1, r));
    return d;
  };

  const tryPlace = (x0: number, z0: number, x1: number, z1: number): void => {
    if (x1 - x0 < 9 || z1 - z0 < 9) return;
    const dist = courseDistance(x0, z0, x1, z1);
    if (dist < KEEP_OUT) return;

    // Height: near the course only "far below" or "far above"; further out anything
    // goes, trending taller towards the horizon so the skyline rises around the player.
    let top: number;
    const roll = rand();
    if (dist < NEAR) {
      top = roll < 0.5 ? range(-78, -46) : range(18, 58);
    } else {
      const lift = Math.min(60, (dist - NEAR) * 0.085);
      if (roll < 0.3) top = range(-85, -34);
      else if (roll < 0.58) top = range(-34, 8) + lift * 0.4;
      else if (roll < 0.9) top = range(12, 70) + lift;
      else top = range(80, 150) + lift;
    }

    for (const [fx, fy, fz] of fly) {
      if (fx > x0 - 11 && fx < x1 + 11 && fz > z0 - 11 && fz < z1 + 11 && top > fy - 7) return;
    }

    const sroll = rand();
    let style: FacadeStyle;
    if (top > 60) style = sroll < 0.72 ? 'glass' : sroll < 0.9 ? 'ribbon' : 'grid';
    else style = sroll < 0.36 ? 'glass' : sroll < 0.64 ? 'ribbon' : sroll < 0.9 ? 'grid' : 'concrete';

    const b: CityBuilding = { x0, z0, x1, z1, top, style, tint: range(0.9, 1) };
    buildings.push(b);
    if (dist < SOLID_RANGE) {
      solids.push({ minX: x0, minY: BUILDING_BOTTOM, minZ: z0, maxX: x1, maxY: top, maxZ: z1, flags: 0 });
    }

    // Roof furniture, only where the roof can actually be seen (below or near eye level).
    if (top < 20 && dist < 420) {
      const w = x1 - x0;
      const d = z1 - z0;
      // Parapet rim (four slim boxes).
      const rim = 0.5;
      roofBoxes.push({ mat: 'wall', x0, y0: top, z0, x1, y1: top + rim, z1: z0 + 0.4 });
      roofBoxes.push({ mat: 'wall', x0, y0: top, z0: z1 - 0.4, x1, y1: top + rim, z1 });
      roofBoxes.push({ mat: 'wall', x0, y0: top, z0: z0 + 0.4, x1: x0 + 0.4, y1: top + rim, z1: z1 - 0.4 });
      roofBoxes.push({ mat: 'wall', x0: x1 - 0.4, y0: top, z0: z0 + 0.4, x1, y1: top + rim, z1: z1 - 0.4 });
      // A penthouse and a few units.
      if (rand() < 0.75) {
        const pw = range(4, Math.min(9, w * 0.45));
        const pd = range(4, Math.min(9, d * 0.45));
        const px = range(x0 + 1.5, x1 - 1.5 - pw);
        const pz = range(z0 + 1.5, z1 - 1.5 - pd);
        roofBoxes.push({ mat: 'concrete', x0: px, y0: top, z0: pz, x1: px + pw, y1: top + range(2.6, 4), z1: pz + pd });
      }
      const units = Math.floor(range(1, 5));
      for (let i = 0; i < units; i++) {
        const uw = range(1.6, 4.2);
        const ud = range(1.4, 2.6);
        const ux = range(x0 + 1.2, x1 - 1.2 - uw);
        const uz = range(z0 + 1.2, z1 - 1.2 - ud);
        roofBoxes.push({ mat: 'unit', x0: ux, y0: top, z0: uz, x1: ux + uw, y1: top + range(0.9, 1.5), z1: uz + ud });
      }
      if (rand() < 0.3) {
        const sw = Math.min(w - 4, range(6, 12));
        const sd = Math.min(d - 4, range(4, 7));
        const sx = range(x0 + 1.5, x1 - 1.5 - sw);
        const sz = range(z0 + 1.5, z1 - 1.5 - sd);
        roofBoxes.push({ mat: 'solar', x0: sx, y0: top + 0.5, z0: sz, x1: sx + sw, y1: top + 0.58, z1: sz + sd });
      }
    }
  };

  for (let gx = EXTENT_MIN_X; gx < EXTENT_MAX_X; gx += PITCH) {
    for (let gz = EXTENT_MIN_Z; gz < EXTENT_MAX_Z; gz += PITCH) {
      const bx0 = gx + STREET / 2;
      const bz0 = gz + STREET / 2;
      const bx1 = gx + PITCH - STREET / 2;
      const bz1 = gz + PITCH - STREET / 2;
      const split = rand();
      const gap = 3.5;
      if (split < 0.34) {
        // One building filling the block, inset a little.
        tryPlace(bx0 + range(0, 5), bz0 + range(0, 5), bx1 - range(0, 5), bz1 - range(0, 5));
      } else if (split < 0.67) {
        const cut = range(0.38, 0.62);
        const mx = bx0 + (bx1 - bx0) * cut;
        tryPlace(bx0 + range(0, 3), bz0 + range(0, 6), mx - gap / 2, bz1 - range(0, 6));
        tryPlace(mx + gap / 2, bz0 + range(0, 6), bx1 - range(0, 3), bz1 - range(0, 6));
      } else if (split < 0.9) {
        const cut = range(0.38, 0.62);
        const mz = bz0 + (bz1 - bz0) * cut;
        tryPlace(bx0 + range(0, 6), bz0 + range(0, 3), bx1 - range(0, 6), mz - gap / 2);
        tryPlace(bx0 + range(0, 6), mz + gap / 2, bx1 - range(0, 6), bz1 - range(0, 3));
      } else {
        const mx = bx0 + (bx1 - bx0) * range(0.42, 0.58);
        const mz = bz0 + (bz1 - bz0) * range(0.42, 0.58);
        tryPlace(bx0, bz0, mx - gap / 2, mz - gap / 2);
        tryPlace(mx + gap / 2, bz0, bx1, mz - gap / 2);
        tryPlace(bx0, mz + gap / 2, mx - gap / 2, bz1);
        tryPlace(mx + gap / 2, mz + gap / 2, bx1, bz1);
      }
    }
  }

  // Distant skyline: untextured silhouettes that dissolve into the haze.
  const far: FarTower[] = [];
  const cx = -70;
  const cz = -90;
  for (let i = 0; i < 620; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 760 + Math.pow(rand(), 0.8) * 1250;
    const w = range(26, 78);
    const d = range(26, 78);
    const rise = Math.pow(rand(), 2.2);
    const top = -20 + rise * 300 + (rand() < 0.06 ? range(60, 160) : 0);
    far.push({
      x: cx + Math.cos(angle) * radius,
      z: cz + Math.sin(angle) * radius,
      w,
      d,
      top,
      shade: Math.min(1, (radius - 760) / 1250),
    });
  }

  return { buildings, roofBoxes, far, solids };
}
