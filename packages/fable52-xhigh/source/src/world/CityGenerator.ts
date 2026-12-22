import { FACE_ALL, FACE_NY, FACE_PY, FACE_SIDES } from './LevelTypes';
import type { Footprint, LevelDefinition, MatKey } from './LevelTypes';

/** Small deterministic random number generator, so the city is the same every run. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CELL = 36;
const MID_RADIUS = 430;
const FAR_RADIUS = 1150;
/** Generated buildings keep at least this far from anything hand placed. */
const CLEARANCE = 9;

/**
 * Fills the space around the course with a city.
 *
 * Close in, buildings are real geometry on a street grid: mostly well below
 * the route, so the player looks down onto roofs, with some towers rising
 * past it. Further out the skyline is a ring of instanced blocks that fade
 * into the haze. Nothing generated here can be reached from the route.
 */
export function generateCity(def: LevelDefinition, seed = 20261222): void {
  const rand = mulberry32(seed);
  const placed = def.footprints.slice();

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const f of placed) {
    minX = Math.min(minX, f.x0);
    maxX = Math.max(maxX, f.x1);
    minZ = Math.min(minZ, f.z0);
    maxZ = Math.max(maxZ, f.z1);
  }
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  const cells = Math.ceil(MID_RADIUS / CELL);
  for (let gx = -cells; gx <= cells; gx++) {
    for (let gz = -cells; gz <= cells; gz++) {
      // Always draw the same number of values per cell so edits stay local.
      const r0 = rand();
      const r1 = rand();
      const r2 = rand();
      const r3 = rand();
      const r4 = rand();
      const r5 = rand();
      const r6 = rand();
      const ox = cx + gx * CELL;
      const oz = cz + gz * CELL;
      const dist = Math.hypot(ox - cx, oz - cz);
      if (dist > MID_RADIUS || r0 < 0.12) continue;

      const width = 17 + r1 * 11;
      const depth = 17 + r2 * 11;
      const x0 = ox - CELL / 2 + 3 + r3 * (CELL - 6 - width);
      const z0 = oz - CELL / 2 + 3 + r4 * (CELL - 6 - depth);
      const fp: Footprint = { x0, z0, x1: x0 + width, z1: z0 + depth, top: 0 };

      const gap = nearestGap(fp, placed);
      if (gap < CLEARANCE) continue;

      // Height. Near the course most buildings sit far below it, and the
      // tall ones stay modest on the sunny side so the route keeps its light.
      const near = gap < 48;
      let top: number;
      if (near) {
        if (r5 < 0.7) top = -58 + r6 * 26;
        else top = 6 + r6 * (sunSide(fp, placed) ? 8 : 30);
      } else if (r5 < 0.5) {
        top = -60 + r6 * 34;
      } else if (r5 < 0.9) {
        top = -22 + r6 * 46;
      } else {
        top = 34 + r6 * 58;
      }
      fp.top = top;

      const pick = rand();
      const facade: MatKey = pick < 0.44 ? 'facade' : pick < 0.74 ? 'glass' : pick < 0.9 ? 'facadeDark' : 'panel';
      addBuilding(def, fp, facade, rand, near && top > -24);
    }
  }

  // Far skyline: instanced blocks in a wide ring.
  const count = 420;
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = MID_RADIUS + 20 + Math.pow(rand(), 0.8) * (FAR_RADIUS - MID_RADIUS);
    const width = 22 + rand() * 30;
    const depth = 22 + rand() * 30;
    const tall = rand();
    const top = tall < 0.6 ? -40 + rand() * 60 : tall < 0.93 ? 10 + rand() * 70 : 70 + rand() * 90;
    const toneRoll = rand();
    def.skyline.push({
      x: cx + Math.cos(angle) * radius,
      z: cz + Math.sin(angle) * radius,
      width,
      depth,
      top,
      tone: toneRoll < 0.5 ? 0 : toneRoll < 0.82 ? 1 : 2,
    });
  }
}

function addBuilding(
  def: LevelDefinition,
  fp: Footprint,
  facade: MatKey,
  rand: () => number,
  collide: boolean,
): void {
  const { x0, z0, x1, z1, top } = fp;
  const base = def.baseY;
  const push = (mat: MatKey, a: number, b: number, c: number, d: number, e: number, f: number, faces: number, ao = 0): void => {
    def.pieces.push({ mat, x0: a, y0: b, z0: c, x1: d, y1: e, z1: f, faces, ao, shadow: false });
  };
  push(facade, x0, base, z0, x1, top, z1, FACE_SIDES);
  push('roofAlt', x0, top - 0.3, z0, x1, top, z1, FACE_PY);
  const band = facade === 'glass' ? 1.1 : 0.45;
  push('slate', x0 - 0.08, top - band, z0 - 0.08, x1 + 0.08, top - 0.02, z1 + 0.08, FACE_SIDES | FACE_PY);

  // Roof furniture, so roofs seen from above are not blank.
  const w = x1 - x0;
  const d = z1 - z0;
  const kind = rand();
  if (kind < 0.45) {
    const inset = 2.5 + rand() * 2.5;
    const h = 2.2 + rand() * 3.5;
    push(facade === 'glass' ? 'slate' : 'panel', x0 + inset, top, z0 + inset, x1 - inset, top + h, z1 - inset, FACE_ALL & ~FACE_NY, 0.12);
  } else {
    const units = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < units; i++) {
      const uw = 2.4 + rand() * 3;
      const ud = 2.4 + rand() * 3;
      const ux = x0 + 1.5 + rand() * Math.max(0.1, w - uw - 3);
      const uz = z0 + 1.5 + rand() * Math.max(0.1, d - ud - 3);
      push('unit', ux, top, uz, ux + uw, top + 1.2 + rand() * 1.2, uz + ud, FACE_ALL & ~FACE_NY, 0.25);
    }
  }
  if (collide) def.solids.push({ x0, y0: base, z0, x1, y1: top, z1, flags: 0 });
}

/** Smallest horizontal gap between a footprint and any already placed one. */
function nearestGap(fp: Footprint, placed: ReadonlyArray<Footprint>): number {
  let best = Infinity;
  for (const p of placed) {
    const dx = Math.max(0, p.x0 - fp.x1, fp.x0 - p.x1);
    const dz = Math.max(0, p.z0 - fp.z1, fp.z0 - p.z1);
    const g = Math.hypot(dx, dz);
    if (g < best) best = g;
  }
  return best;
}

/** True when the footprint lies towards the sun from its nearest neighbour. */
function sunSide(fp: Footprint, placed: ReadonlyArray<Footprint>): boolean {
  let best = Infinity;
  let nearest: Footprint | null = null;
  for (const p of placed) {
    const dx = Math.max(0, p.x0 - fp.x1, fp.x0 - p.x1);
    const dz = Math.max(0, p.z0 - fp.z1, fp.z0 - p.z1);
    const g = Math.hypot(dx, dz);
    if (g < best) {
      best = g;
      nearest = p;
    }
  }
  if (!nearest) return false;
  const ax = (fp.x0 + fp.x1) / 2 - (nearest.x0 + nearest.x1) / 2;
  const az = (fp.z0 + fp.z1) / 2 - (nearest.z0 + nearest.z1) / 2;
  // The sun stands to the south-east (+X, +Z).
  return ax * 0.65 + az * 0.76 > 0;
}
