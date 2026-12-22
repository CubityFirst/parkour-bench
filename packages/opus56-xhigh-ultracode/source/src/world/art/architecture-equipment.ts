import { PALETTE } from '../../render/palette';
import { TONE } from './architecture-facade';
import type { Sketch, Vec } from './architecture-sketch';

/**
 * Small technical objects for places the runner never reaches: tops of huts and towers, roofs far
 * below the course. They have no colliders, so none of them may stand on a walkable roof.
 */

/** Condenser with side louvres and a fan opening on top. */
export function condenser(sketch: Sketch, x: number, z: number, w: number, h: number, d: number): void {
  const { strips } = sketch;
  sketch.box(strips.plain, x, 0, z, w - 0.16, 0.12, d - 0.16, { color: TONE.dark, skip: 'tb' });
  sketch.box(strips.louvre, x, 0.12, z, w, h - 0.24, d, { color: 0xdde3e7, low: 0.75, skip: 'tb', rows: 1 });
  sketch.box(strips.plain, x, h - 0.12, z, w + 0.05, 0.12, d + 0.05, { color: TONE.white });
  const fans = Math.max(1, Math.round(Math.max(w, d) / 1.2));
  for (let i = 0; i < fans; i++) {
    const t = ((i + 0.5) / fans - 0.5) * Math.max(w, d);
    const [fx, fz] = w >= d ? [x + t, z] : [x, z + t];
    drum(sketch, fx, h, fz, Math.min(w, d) * 0.36, 0.09, TONE.dark);
  }
  sketch.contactRing(x, 0.01, z, w, d, 0.5, 0.7);
}

/** Short upright cylinder with a closed top. */
export function drum(sketch: Sketch, x: number, y: number, z: number, radius: number, height: number, color: number, capColor = color): void {
  const { strips } = sketch;
  const sides = 12;
  sketch.pipe(strips.plain, [[x, y, z], [x, y + height, z]], radius, { color, sides });
  const lid = Array.from({ length: sides }, (_, i): Vec => {
    const angle = (i / sides) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + height, z - Math.sin(angle) * radius];
  });
  sketch.polygon(strips.plain, lid, capColor);
}

/** Ventilation pipe with a rain cap. */
export function ventPipe(sketch: Sketch, x: number, z: number, height: number, radius = 0.12): void {
  const { strips } = sketch;
  sketch.pipe(strips.metal, [[x, 0, z], [x, height, z]], radius, { color: TONE.steel });
  drum(sketch, x, height + 0.06, z, radius * 1.9, 0.07, TONE.white);
  sketch.pipe(strips.metal, [[x, 0, z], [x, 0.06, z]], radius * 2, { color: TONE.dark });
}

/** Horizontal duct on low supports, with flanges. */
export function ductRun(sketch: Sketch, x: number, z: number, length: number, alongX: boolean): void {
  const { strips } = sketch;
  const [w, d] = alongX ? [length, 0.8] : [0.8, length];
  sketch.box(strips.metal, x, 0.35, z, w, 0.62, d, { color: 0xdbe1e5, low: 0.8 });
  const flanges = Math.max(2, Math.round(length / 1.6));
  for (let i = 0; i <= flanges; i++) {
    const t = (i / flanges - 0.5) * (length - 0.02);
    const [fx, fz] = alongX ? [x + t, z] : [x, z + t];
    const [fw, fd] = alongX ? [0.06, 0.9] : [0.9, 0.06];
    sketch.box(strips.metal, fx, i % 2 ? 0.3 : 0, fz, fw, i % 2 ? 0.72 : 1.02, fd, { color: TONE.steel, skip: 'b' });
  }
  sketch.contactRing(x, 0.01, z, w, d, 0.45, 0.6);
}

/** Post-and-rail guard along local X, centred on the origin. */
export function guardRail(sketch: Sketch, length: number, height: number, color: number): void {
  const { strips } = sketch;
  const spans = Math.max(1, Math.round(length / 1.6));
  for (let i = 0; i <= spans; i++) {
    const x = (i / spans - 0.5) * (length - 0.06);
    sketch.box(strips.metal, x, 0, 0, 0.06, height - 0.03, 0.06, { color, low: 0.7, skip: 'tb' });
    sketch.box(strips.metal, x, 0, 0, 0.18, 0.02, 0.18, { color: TONE.steel, skip: 'b' });
  }
  for (const [y, radius] of [[height - 0.035, 0.035], [height * 0.55, 0.022]] as const) {
    sketch.pipe(strips.metal, [[-length / 2, y, 0], [length / 2, y, 0]], radius, { color });
  }
  sketch.box(strips.metal, 0, 0.02, 0, length, 0.1, 0.02, { color, skip: 'b' });
}

/** Slender lattice-free aerial with a few cross arms and a warning light. */
export function aerial(sketch: Sketch, x: number, z: number, height: number): void {
  const { strips } = sketch;
  sketch.pipe(strips.metal, [[x, 0, z], [x, height, z]], 0.06, { color: TONE.shade, sides: 6 });
  for (const [t, arm] of [[0.62, 0.9], [0.74, 0.65], [0.86, 0.4]] as const) {
    sketch.pipe(strips.metal, [[x - arm, height * t, z], [x + arm, height * t, z]], 0.025, { color: TONE.steel, sides: 5 });
  }
  drum(sketch, x, height, z, 0.09, 0.16, PALETTE.orange);
}
