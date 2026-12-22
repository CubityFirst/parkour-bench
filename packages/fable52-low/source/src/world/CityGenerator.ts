/**
 * Background city: non-colliding towers placed around the course so the
 * rooftops feel like part of a much larger skyline. Deterministic (seeded).
 */
import type { Box } from './CollisionWorld.ts';

export interface CityData {
  /** Tower bodies and caps, merged into the static scenery meshes. */
  boxes: Box[];
  /** Small rooftop machine boxes, drawn with one instanced mesh. */
  clutter: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }>;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const STREET_LEVEL = -110;

export function generateCity(seed = 7): CityData {
  const rand = mulberry32(seed);
  const boxes: Box[] = [];
  const clutter: CityData['clutter'] = [];
  let id = 100000;

  const tower = (cx: number, cz: number, w: number, d: number, top: number, mat: string) => {
    boxes.push({ id: id++, minX: cx - w / 2, maxX: cx + w / 2, minY: STREET_LEVEL, maxY: top, minZ: cz - d / 2, maxZ: cz + d / 2, mat });
    boxes.push({
      id: id++, minX: cx - w / 2 - 0.3, maxX: cx + w / 2 + 0.3, minY: top, maxY: top + 0.7,
      minZ: cz - d / 2 - 0.3, maxZ: cz + d / 2 + 0.3, mat: 'trim',
    });
    // Occasional painted penthouse block, like a distant landmark.
    if (rand() < 0.16) {
      const pw = w * 0.35;
      const pd = d * 0.35;
      boxes.push({ id: id++, minX: cx - pw / 2, maxX: cx + pw / 2, minY: top + 0.7, maxY: top + 4.5, minZ: cz - pd / 2, maxZ: cz + pd / 2, mat: rand() < 0.5 ? 'signal' : 'amber' });
    }
    const n = Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      clutter.push({
        x: cx + (rand() - 0.5) * w * 0.6, y: top + 0.7, z: cz + (rand() - 0.5) * d * 0.6,
        sx: 2 + rand() * 3, sy: 1.2 + rand() * 1.6, sz: 2 + rand() * 3,
      });
    }
  };

  // Course corridor that must stay clear (plus a margin).
  const clearX0 = -30;
  const clearX1 = 30;
  const clearZ0 = -470;
  const clearZ1 = 22;

  const cell = 46;
  for (let gx = -11; gx <= 11; gx++) {
    for (let gz = -18; gz <= 6; gz++) {
      const cx = gx * cell + (rand() - 0.5) * 12;
      const cz = gz * cell + (rand() - 0.5) * 12;
      const w = 20 + rand() * 16;
      const d = 20 + rand() * 16;
      const r = rand();
      const dist = Math.max(0, Math.abs(cx) - 30);
      // Lower blocks near the course, taller towers farther away.
      let top = -55 + rand() * 50 + Math.min(dist, 300) * 0.12;
      if (r < 0.14) top += 40 + rand() * 70;
      if (cx + w / 2 > clearX0 && cx - w / 2 < clearX1 && cz + d / 2 > clearZ0 && cz - d / 2 < clearZ1) {
        // Inside the corridor only allow buildings far below the route.
        if (rand() < 0.55) continue;
        top = -95 + rand() * 45;
      }
      const m = rand();
      tower(cx, cz, w, d, top, m < 0.45 ? 'glass' : 'facade');
    }
  }
  return { boxes, clutter };
}
