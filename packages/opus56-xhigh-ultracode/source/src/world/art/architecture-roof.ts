import { PALETTE } from '../../render/palette';
import { createRandom } from '../../util/math';
import type { LevelDefinition } from '../types';
import { aerial, condenser, ductRun, ventPipe } from './architecture-equipment';
import { drawBoard, TONE } from './architecture-facade';
import { RoofPlan, type Mass, type Rect } from './architecture-footprint';
import type { Sketch } from './architecture-sketch';

/** Nothing on a walkable roof may be higher than this, because it has no collider. */
const FLAT = 0.03;
/** Same as the parapet thickness of the level: dressing starts inside of it. */
const EDGE = 0.36;

/** White membrane. UVs follow world space along the building's axes, so split roofs line up. */
export function roofMembrane(sketch: Sketch, rects: readonly Rect[], y: number): void {
  const { roof } = sketch.context.materials;
  const cos = Math.cos(sketch.yaw);
  const sin = Math.sin(sketch.yaw);
  for (const r of rects) {
    const corner = sketch.world(r.x0, r.z1);
    const u = corner.x * cos - corner.z * sin;
    const v = -(corner.x * sin + corner.z * cos);
    const [w, d] = [r.x1 - r.x0, r.z1 - r.z0];
    sketch.mapped(roof, [r.x0, y, r.z1], [w, 0, 0], [0, 0, -d], [u, v], [u + w, v + d]);
  }
}

/** Soft shade where roofs meet parapets and taller neighbours. */
export function roofEdgeShade(sketch: Sketch, mass: Mass): void {
  const y = mass.top + 0.004;
  for (const edge of mass.edges) {
    const wall = sketch.at(edge.x, 0, edge.z, edge.turn);
    const half = edge.length / 2;
    if (edge.parapet) wall.contact([-half, y, -EDGE], [edge.length, 0, 0], [0, 0, -0.75], 0.75);
    else if (edge.hidden && edge.length > 1) wall.contact([-half, y, 0], [edge.length, 0, 0], [0, 0, -1], 0.85);
  }
}

interface Spot {
  x: number;
  z: number;
}

/**
 * Flat equipment for roofs the runner crosses: drains, hatches, service mats, cable runs, repaired
 * membrane. All of it stays below FLAT and clear of route objects and of the running line.
 */
export function dressWalkableRoof(sketch: Sketch, mass: Mass, level: LevelDefinition): void {
  const { strips } = sketch;
  const roof = sketch.at(0, mass.top, 0);
  const plan = new RoofPlan(mass, level);
  const random = createRandom(mass.lead.variant * 977 + Math.round(mass.top * 10) + mass.lead.section * 31);
  const parapets = mass.edges.filter((e) => e.parapet);

  // Conduits along the foot of the parapets, with a junction plate at each end.
  parapets.forEach((edge, i) => {
    const run = edge.length - 2.4;
    if (run < 4 || (edge.side !== 'e' && edge.side !== 'w')) return;
    const wall = roof.at(edge.x, 0, edge.z, edge.turn);
    const z = -EDGE - 0.2;
    if (i % 2 === 0) {
      wall.box(strips.cables, 0, 0, z, run, FLAT, 0.24, { skip: 'b', top: strips.cables, color: TONE.white });
      for (const end of [-1, 1]) wall.box(strips.plate, (end * run) / 2, 0, z, 0.5, FLAT + 0.006, 0.42, { color: TONE.shade, skip: 'b', top: strips.plate });
    }
  });

  // Drains sit a little inside the parapets, where the falls lead the water.
  for (const edge of parapets) {
    const wall = roof.at(edge.x, 0, edge.z, edge.turn);
    const count = Math.max(1, Math.round(edge.length / 14));
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) / count - 0.5) * edge.length + (random() - 0.5) * 2;
      const at = localSpot(edge, t, EDGE + 1);
      if (!plan.take(at.x, at.z, 0.9, 0.9, 0.05)) continue;
      const drain = wall.at(t, 0, -EDGE - 1);
      drain.contactRing(0, 0.004, 0, 0.62, 0.62, 0.7, 0.28);
      drain.box(strips.metal, 0, 0, 0, 0.62, 0.014, 0.62, { color: TONE.steel, skip: 'b' });
      drain.box(strips.plain, 0, 0, 0, 0.42, FLAT, 0.42, { color: TONE.dark, skip: 'b', top: strips.grate, topColor: 0x9aa6b1 });
    }
  }

  for (const rect of mass.rects) {
    const [w, d] = [rect.x1 - rect.x0, rect.z1 - rect.z0];
    const tries = Math.round((w * d) / 26);
    const spot = (): Spot => ({ x: rect.x0 + 1 + random() * (w - 2), z: rect.z0 + 1 + random() * (d - 2) });

    // Service path: a broken row of pads parallel to the long side.
    const lane = rect.x0 + (random() < 0.5 ? 0.24 : 0.76) * w;
    for (let z = rect.z0 + 1.2; z < rect.z1 - 1.2; z += 1.1) {
      if (random() < 0.12 || !plan.take(lane, z, 0.72, 1, 0.02)) continue;
      roof.box(strips.plain, lane, 0, z, 0.72, 0.02, 1, { color: 0xbcc6ce, skip: 'b', top: strips.mat, topColor: 0xd3dadf });
    }
    let hatches = 0;
    let plates = 0;
    for (let i = 0; i < tries; i++) {
      const { x, z } = spot();
      const kind = random();
      if (kind < 0.25 && hatches < 2 && plan.take(x, z, 1.1, 1.1, 0.3)) {
        hatches++;
        hatch(roof.at(x, 0, z, random() < 0.5 ? 0 : Math.PI / 2));
      } else if (kind < 0.6 && plates < 4 && plan.take(x, z, 0.5, 0.5, 0.2)) {
        plates++;
        roof.box(strips.metal, x, 0, z, 0.36, 0.018, 0.36, { color: TONE.steel, skip: 'b' });
        roof.box(strips.plain, x, 0, z, 0.16, FLAT, 0.16, { color: TONE.dark, skip: 'b' });
      } else if (kind >= 0.6) {
        const [pw, pd] = [1 + random() * 1.4, 0.7 + random() * 1.1];
        if (plan.take(x, z, pw, pd, 0.1)) {
          roof.box(strips.plain, x, 0, z, pw, 0.006, pd, { color: random() < 0.5 ? TONE.white : 0xe9edf0, skip: 'b' });
        }
      }
    }
  }
}

/** Point on the roof at distance `inset` from an edge, in the mass frame. */
function localSpot(edge: { x: number; z: number; turn: number }, t: number, inset: number): Spot {
  const cos = Math.cos(edge.turn);
  const sin = Math.sin(edge.turn);
  return { x: edge.x + t * cos - inset * sin, z: edge.z - t * sin - inset * cos };
}

/** Access hatch: a flush lid with frame, hinges and a recessed grip. */
function hatch(at: Sketch): void {
  const { strips } = at;
  at.box(strips.metal, 0, 0, 0, 1.1, 0.016, 1.1, { color: TONE.steel, skip: 'b' });
  at.box(strips.plate, 0, 0, 0, 0.94, FLAT, 0.94, { color: TONE.shade, skip: 'b', top: strips.plate, topColor: 0xc7d0d7 });
  at.box(strips.plain, 0, 0, 0.34, 0.2, FLAT + 0.004, 0.07, { color: TONE.dark, skip: 'b' });
  for (const x of [-0.3, 0.3]) at.box(strips.metal, x, 0, -0.47, 0.14, FLAT + 0.004, 0.08, { color: TONE.dark, skip: 'b' });
  at.contactRing(0, 0.004, 0, 1.1, 1.1, 0.25, 0.3);
}

/**
 * Full-height equipment for roofs out of reach: the towers with the run walls, and low roofs that
 * are only looked down upon.
 */
export function dressServiceRoof(sketch: Sketch, area: Rect, y: number, seed: number, options: { accent: number; sign?: number; tower?: boolean }): void {
  const { strips } = sketch;
  const roof = sketch.at(0, y, 0);
  const random = createRandom(seed);
  const [w, d] = [area.x1 - area.x0, area.z1 - area.z0];
  const [cx, cz] = [(area.x0 + area.x1) / 2, (area.z0 + area.z1) / 2];

  // Plant room with a louvred flank and an accent stripe.
  const [pw, pd, ph] = [w * 0.42, d * 0.36, options.tower ? 3.4 : 2.6];
  const [px, pz] = [cx + (random() - 0.5) * w * 0.2, cz - d * 0.18];
  roof.box(strips.cassette, px, 0, pz, pw, ph, pd, { color: TONE.wall, low: 0.86, skip: 'tb', rows: 3 });
  roof.box(strips.louvre, px, 0.5, pz, pw * 0.6, ph - 1.1, pd + 0.3, { color: TONE.shade, skip: 'ewtb' });
  roof.box(strips.plain, px, ph - 0.45, pz, pw + 0.2, 0.22, pd + 0.2, { color: options.accent, skip: 'tb' });
  roof.box(strips.plain, px, ph, pz, pw + 0.3, 0.16, pd + 0.3, { color: TONE.white });
  roof.contactRing(px, 0.006, pz, pw, pd, 0.8, 0.8);

  // Condensers in a row in front of it.
  const units = Math.max(2, Math.floor((w - 2) / 2.4));
  for (let i = 0; i < units; i++) {
    if (random() < 0.18) continue;
    condenser(roof, area.x0 + 1.6 + (i * (w - 3.2)) / Math.max(1, units - 1), cz + d * 0.2, 1.5, 1.1 + random() * 0.5, 1.1);
  }
  ductRun(roof, cx, cz + d * 0.36, w * 0.55, true);
  for (let i = 0; i < 5; i++) ventPipe(roof, area.x0 + 1 + random() * (w - 2), area.z0 + 0.8 + random() * d * 0.1, 0.6 + random() * 0.7);
  if (options.tower) aerial(roof.at(px, ph + 0.16, pz), pw * 0.3, 0, 6);
  if (options.sign !== undefined) {
    const picture = roof.signs[options.sign % roof.signs.length];
    const width = Math.min(w - 2, 7.5);
    const height = width / picture.aspect;
    const z = area.z1 - 1.4;
    drawBoard(roof, picture, cx, 1.1, z, width, height);
    for (const s of [-0.4, 0, 0.4]) {
      roof.beam(strips.metal, [cx + s * width, 0, z - 0.05], [cx + s * width, 1.1 + height, z - 0.05], 0.12, 0.12, { color: TONE.dark });
      roof.beam(strips.metal, [cx + s * width, 0, z - 1.6], [cx + s * width, 1.1 + height * 0.8, z - 0.1], 0.1, 0.1, { color: TONE.dark });
    }
  }
  roof.box(strips.mat, cx, 0, cz + d * 0.04, w * 0.7, 0.03, 0.8, { color: PALETTE.paleGray, skip: 'b', top: strips.mat });
}
