import * as THREE from 'three';
import { latticeMast, PAINT, STREET_Y, Style } from './Course.ts';
import type { Course, Piece, StyleId, Zone } from './Course.ts';
import { buildPieceMeshes } from './PieceMeshes.ts';

/** Matches the street grid drawn by the architecture material. */
const BLOCK = 46;
const CENTRE = { x: 60, z: -190 };
const RADIUS = 640;

/** Everything beyond the playable route. Scenery only: it has no colliders. */
export function buildCity(course: Course, material: THREE.Material): THREE.Group {
  const rnd = random(20417);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)]!;
  const pieces: Piece[] = [];
  const box = (x: number, y0: number, z: number, w: number, y1: number, d: number, color: number, style: StyleId, shape: Piece['shape'] = 'box'): void => {
    pieces.push({ shape, x, y: (y0 + y1) / 2, z, sx: w, sy: y1 - y0, sz: d, color, style });
  };

  // Ground the runner may cross in the air must stay open.
  const route: Zone[] = [...course.roofs];
  for (const { a, b } of course.lines) {
    route.push({ x0: Math.min(a.x, b.x) - 6, x1: Math.max(a.x, b.x) + 6, z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) });
  }
  const clearance = (x: number, z: number, w: number, d: number): number => {
    let best = Infinity;
    for (const r of route) {
      const dx = Math.max(r.x0 - (x + w / 2), x - w / 2 - r.x1, 0);
      const dz = Math.max(r.z0 - (z + d / 2), z - d / 2 - r.z1, 0);
      best = Math.min(best, Math.hypot(dx, dz));
    }
    return best;
  };

  const whites = [0xeef1f4, 0xe3e9ee, 0xf4f5f6, 0xd5dde4] as const;
  const glass = [0x2f6ea3, 0x3d86b5, 0x24557f, 0x4b98bd, 0x6aa6c4] as const;

  box(CENTRE.x, STREET_Y - 1, CENTRE.z, 5000, STREET_Y, 5000, PAINT.grey, Style.street);

  const n = Math.ceil(RADIUS / BLOCK);
  const cx = Math.round(CENTRE.x / BLOCK), cz = Math.round(CENTRE.z / BLOCK);
  for (let i = cx - n; i <= cx + n; i++) {
    for (let j = cz - n; j <= cz + n; j++) {
      // Blocks near the route are split in four so they fill in around it.
      const mx = (i + 0.5) * BLOCK, mz = (j + 0.5) * BLOCK;
      const split = clearance(mx, mz, 30, 30) < 40 ? 2 : 1;
      for (let a = 0; a < split; a++) for (let b = 0; b < split; b++) {
        const lot = 33 / split;
        const x = mx + (a - (split - 1) / 2) * lot, z = mz + (b - (split - 1) / 2) * lot;
        const w = lot * (split > 1 ? 0.9 + rnd() * 0.1 : 0.72 + rnd() * 0.26);
        const d = lot * (split > 1 ? 0.9 + rnd() * 0.1 : 0.72 + rnd() * 0.26);
        const gap = clearance(x, z, w, d);
        if (gap < 4) continue;
        if (Math.hypot(x - CENTRE.x, z - CENTRE.z) > RADIUS) continue;
        building(x, z, w, d, gap);
      }
    }
  }

  function building(x: number, z: number, w: number, d: number, gap: number): void {
    // Next to the route: well below it. Mid ring: around it. Far off: skyline.
    let top: number;
    if (gap < 17) top = -48 + rnd() * 18;
    else if (gap < 75) top = -34 + rnd() * 34 + (rnd() < 0.14 ? 10 + rnd() * 16 : 0);
    else if (gap < 190) top = -28 + rnd() * 50 + (rnd() < 0.2 ? 20 + rnd() * 50 : 0);
    else top = 0 + rnd() * 55 + (rnd() < 0.34 ? 40 + rnd() * 110 : 0);

    if (top > 26) {
      tower(x, z, w, d, top);
      return;
    }
    const style = pick([Style.bands, Style.bands, Style.windows, Style.windows, Style.glass]);
    const color = style === Style.glass ? pick(glass) : pick(whites);
    box(x, STREET_Y, z, w, top - 1.2, d, color, style);
    box(x, top - 1.2, z, w + 0.4, top, d + 0.4, pick(whites), Style.plain);
    // Raised rim, plant room and boxes keep roofs from reading as blank slabs.
    box(x, top, z - d / 2 + 0.2, w, top + 0.8, 0.4, PAINT.white, Style.plain);
    box(x, top, z + d / 2 - 0.2, w, top + 0.8, 0.4, PAINT.white, Style.plain);
    box(x - w / 2 + 0.2, top, z, 0.4, top + 0.8, d, PAINT.white, Style.plain);
    box(x + w / 2 - 0.2, top, z, 0.4, top + 0.8, d, PAINT.white, Style.plain);
    const units = 2 + Math.floor(rnd() * 4);
    for (let k = 0; k < units; k++) {
      const uw = 1.5 + rnd() * w * 0.16, ud = 1.5 + rnd() * d * 0.16;
      box(x + (rnd() - 0.5) * (w - uw - 2), top, z + (rnd() - 0.5) * (d - ud - 2), uw, top + 1 + rnd() * 2, ud, pick([PAINT.pale, PAINT.grey, PAINT.white]), Style.louvre);
    }
    if (rnd() < 0.5) box(x + (rnd() - 0.5) * w * 0.4, top, z + (rnd() - 0.5) * d * 0.4, w * 0.3, top + 3.4, d * 0.3, PAINT.white, Style.plain);
    if (rnd() < 0.3) box(x + w * 0.3, top, z - d * 0.3, 2.6, top + 3.4, 2.6, PAINT.white, Style.plain, 'cylinder');
    if (rnd() < 0.22) box(x, top - 5, z, w + 0.5, top - 2.4, d + 0.5, PAINT.orange, Style.paint);
  }

  function tower(x: number, z: number, w: number, d: number, top: number): void {
    const glassy = rnd() < 0.72;
    const color = glassy ? pick(glass) : pick(whites);
    const style = glassy ? Style.glass : pick([Style.bands, Style.windows]);
    const s = 0.85;
    if (rnd() < 0.16) {
      box(x, STREET_Y, z, w * s, top, w * s, color, style === Style.glass ? Style.bands : style, 'cylinder');
      box(x, top, z, w * s * 0.8, top + 4, w * s * 0.8, PAINT.pale, Style.plain, 'cylinder');
      return;
    }
    const steps = 1 + Math.floor(rnd() * 3);
    let base = STREET_Y, tw = w * s, td = d * s;
    for (let k = 1; k <= steps; k++) {
      const y = k === steps ? top : top - (top * 0.5 * (steps - k)) / steps - 6;
      box(x, base, z, tw, y, td, color, style);
      box(x, y, z, tw + 0.5, y + 1.2, td + 0.5, PAINT.pale, Style.plain);
      base = y + 1.2;
      tw *= 0.74 + rnd() * 0.14;
      td *= 0.74 + rnd() * 0.14;
    }
    if (rnd() < 0.5) box(x + w * 0.4 * s, STREET_Y, z, 2, top - 3, d * s + 1, PAINT.pale, Style.plain);
    if (rnd() < 0.45) box(x, top, z, 0.7, top + 16 + rnd() * 22, 0.7, PAINT.grey, Style.plain, 'cylinder');
  }

  // Red masts give the eye landmarks in line with each leg of the route.
  for (const [x, z, h, w] of [[-30, -250, 150, 2.6], [215, -150, 165, 2.8], [150, -440, 170, 3], [-120, -330, 150, 2.6]] as const) {
    pieces.push(...latticeMast(x, STREET_Y, z, h, w));
  }
  // Tower crane.
  pieces.push(...latticeMast(-95, STREET_Y, -170, 158, 1.5));
  box(-78, 46, -170, 74, 48, 1.8, PAINT.red, Style.paint);
  box(-112, 42, -170, 6, 46, 3, PAINT.dark, Style.paint);

  const group = new THREE.Group();
  group.name = 'city';
  group.add(...buildPieceMeshes(pieces, material, false));
  return group;
}

function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
