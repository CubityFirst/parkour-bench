/**
 * CityGenerator - deterministic background city.
 *
 * Buildings are emitted as plain instance descriptions (two InstancedMeshes in
 * the renderer: concrete and glass). Height rules keep towers on the sunward
 * side of the route low so the course stays brightly lit, while tall towers
 * are allowed on the shadow side for a dramatic skyline. Wide "podium" blocks
 * sit under the playable roofs so looking down reveals a layered city instead
 * of empty air.
 */

import type { BuildingSpec, LevelData, VisualBox } from './Level.ts';

export interface CityData {
  concrete: BuildingSpec[];
  glass: BuildingSpec[];
  decorations: VisualBox[];
  crane: { x: number; z: number; height: number; jib: number; rotY: number } | null;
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

function overlapsExclusion(x0: number, z0: number, x1: number, z1: number, ex: { minX: number; minZ: number; maxX: number; maxZ: number }, margin: number): boolean {
  return x0 < ex.maxX + margin && x1 > ex.minX - margin && z0 < ex.maxZ + margin && z1 > ex.minZ - margin;
}

export function generateCity(level: LevelData, seed = 1337): CityData {
  const rand = mulberry32(seed);
  const concrete: BuildingSpec[] = [];
  const glass: BuildingSpec[] = [];
  const decorations: VisualBox[] = [];
  const ex = level.exclusion;
  const base = -95;

  // Podiums under the playable roofs (top fixed relative to the route, not the tower).
  for (const b of level.buildings) {
    const top = b.podiumTop ?? b.top - 16;
    const expand = 9;
    concrete.push({ x: b.x, z: b.z, w: b.w + expand * 2, d: b.d + expand * 2, base, top, type: 'concrete', tint: 0.5, seed: 3 });
  }

  const CELL = 46;
  const routeCenterZ = -150;
  for (let gx = -1100; gx <= 1100; gx += CELL) {
    for (let gz = -1400; gz <= 700; gz += CELL) {
      if (rand() < 0.14) continue;
      const cx = gx + (rand() - 0.5) * 14;
      const cz = gz + (rand() - 0.5) * 14;
      const w = 18 + rand() * 16;
      const d = 18 + rand() * 16;
      const x0 = cx - w / 2;
      const x1 = cx + w / 2;
      const z0 = cz - d / 2;
      const z1 = cz + d / 2;
      if (overlapsExclusion(x0, z0, x1, z1, ex, 8)) continue;

      const distRoute = Math.hypot(cx, cz - routeCenterZ);
      // Sunward neighbours stay low so their shadows never reach the course.
      const sunward = x0 > ex.maxX - 60 || z0 > ex.maxZ - 60;
      let top: number;
      if (sunward && distRoute < 420) top = base + 90 + rand() * 22; // tops between -5 and +17
      else if (distRoute < 300) top = base + 70 + rand() * 110;
      else if (distRoute < 700) top = base + 90 + rand() * 170;
      else top = base + 100 + rand() * 240;
      if (rand() < 0.06 && !sunward) top += 90; // landmark towers

      const isGlass = rand() < 0.36;
      const tint = rand();
      const spec: BuildingSpec = { x: cx, z: cz, w, d, base, top, type: isGlass ? 'glass' : 'concrete', tint, seed: Math.floor(rand() * 1000) };
      (isGlass ? glass : concrete).push(spec);

      // Rooftop antennas on tall towers.
      if (top > 40 && rand() < 0.3) {
        decorations.push({ x: cx, y: top + 14, z: cz, w: 0.7, h: 28, d: 0.7, mat: 'darkMetal' });
      }
      // Billboards on buildings close to the route.
      if (distRoute < 360 && rand() < 0.22) {
        const colors: VisualBox['mat'][] = ['orange', 'blue', 'red', 'white'];
        const mat = colors[Math.floor(rand() * colors.length)];
        const bh = 6 + rand() * 4;
        const bw = 12 + rand() * 8;
        const onX = rand() < 0.5;
        const side = rand() < 0.5 ? 1 : -1;
        decorations.push({
          x: onX ? cx : cx + side * (w / 2 + 0.3),
          y: top - 10 - rand() * 10,
          z: onX ? cz + side * (d / 2 + 0.3) : cz,
          w: onX ? bw : 0.4,
          h: bh,
          d: onX ? 0.4 : bw,
          mat,
        });
      }
    }
  }

  // A construction crane on the sunward (east) side, visible from the wall-run section.
  const crane = { x: 92, z: -212, height: 78, jib: 54, rotY: 0.35 };

  return { concrete, glass, decorations, crane };
}
