/**
 * The course, authored as plain data (no rendering imports) so the same description
 * drives collision, visuals and the headless route check.
 *
 * Authoring space: x = east, f = north ("forward" at spawn), y = up.
 * World space:     x = x,    z = -f,                          y = y.
 */
import type { ColliderDef } from './CollisionWorld';

export type Mat = 'roof' | 'concrete' | 'facade' | 'glass' | 'red' | 'metal' | 'dark' | 'white' | 'panel';

/** A visual box. `topMat` lets a block have a different surface on its upward face. */
export interface VisualBox {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  mat: Mat;
  topMat?: Mat;
  /** Flat markings that should not cast shadows. */
  decal?: boolean;
}

export interface VisualCylinder {
  x: number;
  y: number;
  z: number;
  radius: number;
  length: number;
  axis: 'x' | 'y' | 'z';
  mat: Mat;
}

export interface Zone {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
}

export interface CheckpointDef {
  index: number;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: Zone;
  /** Positions of the marker pylons (visual + solid). */
  pylons: { x: number; y: number; z: number }[];
}

export interface HintZone {
  zone: Zone;
  text: string;
}

export interface Footprint {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  top: number;
}

export interface LevelData {
  colliders: ColliderDef[];
  boxes: VisualBox[];
  cylinders: VisualCylinder[];
  checkpoints: CheckpointDef[];
  hints: HintZone[];
  finish: Zone;
  finishGate: { x: number; y: number; z0: number; z1: number; height: number };
  footprints: Footprint[];
  killY: number;
  sections: { name: string; fromCheckpoint: number }[];
}

type Span = [number, number];
type Side = 'n' | 's' | 'e' | 'w';
type OpenSpec = Partial<Record<Side, Span[] | 'all'>>;

interface SolidOpts {
  topMat?: Mat;
  wallRun?: boolean;
  climb?: boolean;
  solid?: boolean;
  decal?: boolean;
}

const PARAPET_H = 0.5;
const PARAPET_T = 0.35;
const YAW_NORTH = 0;
const YAW_EAST = -Math.PI / 2;

export function buildLevelData(): LevelData {
  const colliders: ColliderDef[] = [];
  const boxes: VisualBox[] = [];
  const cylinders: VisualCylinder[] = [];
  const checkpoints: CheckpointDef[] = [];
  const hints: HintZone[] = [];
  const footprints: Footprint[] = [];

  // ---------------------------------------------------------------- helpers

  const collider = (x0: number, x1: number, f0: number, f1: number, y0: number, y1: number, wallRun = false, climb = true): void => {
    colliders.push({ minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: -f1, maxZ: -f0, wallRun, climb });
  };

  /** A box that is both drawn and (unless solid:false) collidable. */
  const box = (x0: number, x1: number, f0: number, f1: number, y0: number, y1: number, mat: Mat, opts: SolidOpts = {}): void => {
    boxes.push({ x0, x1, y0, y1, z0: -f1, z1: -f0, mat, topMat: opts.topMat, decal: opts.decal });
    if (opts.solid !== false) collider(x0, x1, f0, f1, y0, y1, opts.wallRun ?? false, opts.climb ?? true);
  };

  const visual = (x0: number, x1: number, f0: number, f1: number, y0: number, y1: number, mat: Mat, topMat?: Mat): void => {
    box(x0, x1, f0, f1, y0, y1, mat, { solid: false, topMat });
  };

  const decal = (x0: number, x1: number, f0: number, f1: number, y: number, mat: Mat): void => {
    box(x0, x1, f0, f1, y + 0.012, y + 0.03, mat, { solid: false, decal: true });
  };

  const cyl = (x: number, y: number, f: number, radius: number, length: number, axis: 'x' | 'y' | 'f', mat: Mat): void => {
    cylinders.push({ x, y, z: -f, radius, length, axis: axis === 'f' ? 'z' : axis, mat });
  };

  const zone = (x0: number, x1: number, f0: number, f1: number, y0: number, y1: number): Zone => ({
    x0,
    x1,
    y0,
    y1,
    z0: -f1,
    z1: -f0,
  });

  const complement = (from: number, to: number, open: Span[] | 'all' | undefined): Span[] => {
    if (open === 'all') return [];
    if (!open || open.length === 0) return [[from, to]];
    const sorted = [...open].sort((a, b) => a[0] - b[0]);
    const out: Span[] = [];
    let cursor = from;
    for (const [a, b] of sorted) {
      if (a > cursor + 0.01) out.push([cursor, Math.min(a, to)]);
      cursor = Math.max(cursor, b);
    }
    if (cursor < to - 0.01) out.push([cursor, to]);
    return out;
  };

  /** Low parapet walls around a rectangle, leaving the given spans open. */
  const parapets = (x0: number, x1: number, f0: number, f1: number, y: number, open: OpenSpec): void => {
    for (const [a, b] of complement(x0, x1, open.s)) box(a, b, f0, f0 + PARAPET_T, y, y + PARAPET_H, 'concrete');
    for (const [a, b] of complement(x0, x1, open.n)) box(a, b, f1 - PARAPET_T, f1, y, y + PARAPET_H, 'concrete');
    for (const [a, b] of complement(f0, f1, open.w)) box(x0, x0 + PARAPET_T, a, b, y, y + PARAPET_H, 'concrete');
    for (const [a, b] of complement(f0, f1, open.e)) box(x1 - PARAPET_T, x1, a, b, y, y + PARAPET_H, 'concrete');
  };

  /** A route building: solid from the street to its roof, with a concrete cap and parapets. */
  const rooftop = (x0: number, x1: number, f0: number, f1: number, top: number, open: OpenSpec, style: Mat = 'facade'): void => {
    collider(x0, x1, f0, f1, 0, top);
    visual(x0, x1, f0, f1, 0, top - 0.6, style);
    visual(x0, x1, f0, f1, top - 0.6, top, 'concrete', 'roof');
    parapets(x0, x1, f0, f1, top, open);
    footprints.push({ x0, x1, z0: -f1, z1: -f0, top });
  };

  /** A tall glass tower whose faces can be wall-run. */
  const tower = (x0: number, x1: number, f0: number, f1: number, top: number): void => {
    collider(x0, x1, f0, f1, 0, top, true, false);
    visual(x0, x1, f0, f1, 0, top - 1.2, 'glass');
    visual(x0, x1, f0, f1, top - 1.2, top, 'concrete', 'roof');
    visual(x0 + 3, x1 - 3, f0 + 3, f1 - 3, top, top + 2.4, 'white', 'roof');
    footprints.push({ x0, x1, z0: -f1, z1: -f0, top });
  };

  /** Air-conditioning unit: grey casing with a dark grille on top. */
  const acUnit = (x0: number, x1: number, f0: number, f1: number, y: number, h: number): void => {
    box(x0, x1, f0, f1, y, y + h, 'metal', { topMat: 'dark' });
    visual(x0 - 0.04, x1 + 0.04, f0 - 0.04, f1 + 0.04, y + h * 0.42, y + h * 0.5, 'white');
  };

  /** Roof access hut with a red door on one face. */
  const hut = (x0: number, x1: number, f0: number, f1: number, y: number, h: number, door: Side): void => {
    box(x0, x1, f0, f1, y, y + h, 'white', { topMat: 'roof', climb: false });
    visual(x0 - 0.12, x1 + 0.12, f0 - 0.12, f1 + 0.12, y + h, y + h + 0.16, 'concrete', 'roof');
    const cx = (x0 + x1) / 2;
    const cf = (f0 + f1) / 2;
    const dw = 0.55;
    const dh = 2.1;
    if (door === 'n') visual(cx - dw, cx + dw, f1, f1 + 0.05, y, y + dh, 'red');
    if (door === 's') visual(cx - dw, cx + dw, f0 - 0.05, f0, y, y + dh, 'red');
    if (door === 'e') visual(x1, x1 + 0.05, cf - dw, cf + dw, y, y + dh, 'red');
    if (door === 'w') visual(x0 - 0.05, x0, cf - dw, cf + dw, y, y + dh, 'red');
  };

  /**
   * An overhead vent housing to slide under. Spans x0..x1; `lanes` are the open slots,
   * everything else underneath is filled with solid plant.
   */
  const slideGate = (x0: number, x1: number, f0: number, f1: number, y: number, lanes: Span[], clearance = 1.1, thickness = 1.4): void => {
    const under = y + clearance;
    box(x0, x1, f0, f1, under, under + thickness, 'white', { topMat: 'roof' });
    for (const [a, b] of complement(x0 + PARAPET_T, x1 - PARAPET_T, lanes)) {
      box(a, b, f0, f1, y, under, 'metal');
    }
    for (const [a, b] of lanes) {
      // Red lips mark the slots from both directions.
      visual(a, b, f0 - 0.04, f0, under, under + 0.2, 'red');
      visual(a, b, f1, f1 + 0.04, under, under + 0.2, 'red');
    }
    // Round ducting on top keeps the silhouette from reading as a plain block.
    const top = under + thickness;
    const fm = (f0 + f1) / 2;
    cyl((x0 + x1) / 2, top + 0.32, fm, 0.32, x1 - x0 - 1.2, 'x', 'metal');
    collider(x0 + 0.6, x1 - 0.6, fm - 0.32, fm + 0.32, top, top + 0.64, false, false);
  };

  /** Painted red take-off marking at a roof edge. */
  const launchPad = (x0: number, x1: number, f0: number, f1: number, y: number): void => {
    decal(x0, x1, f0, f1, y, 'red');
  };

  /** Post-and-rail fence. Solid, but low enough to vault. */
  const railing = (x0: number, x1: number, f0: number, f1: number, y: number): void => {
    collider(x0, x1, f0, f1, y, y + 1.0);
    const alongX = x1 - x0 > f1 - f0;
    if (alongX) {
      const fm = (f0 + f1) / 2;
      visual(x0, x1, fm - 0.035, fm + 0.035, y + 0.93, y + 1.0, 'metal');
      visual(x0, x1, fm - 0.025, fm + 0.025, y + 0.48, y + 0.53, 'metal');
      const n = Math.max(2, Math.round((x1 - x0) / 1.6) + 1);
      for (let i = 0; i < n; i++) {
        const px = x0 + ((x1 - x0) * i) / (n - 1);
        visual(px - 0.035, px + 0.035, fm - 0.035, fm + 0.035, y, y + 0.93, 'metal');
      }
    } else {
      const xm = (x0 + x1) / 2;
      visual(xm - 0.035, xm + 0.035, f0, f1, y + 0.93, y + 1.0, 'metal');
      visual(xm - 0.025, xm + 0.025, f0, f1, y + 0.48, y + 0.53, 'metal');
      const n = Math.max(2, Math.round((f1 - f0) / 1.6) + 1);
      for (let i = 0; i < n; i++) {
        const pf = f0 + ((f1 - f0) * i) / (n - 1);
        visual(xm - 0.035, xm + 0.035, pf - 0.035, pf + 0.035, y, y + 0.93, 'metal');
      }
    }
  };

  /** Antenna mast (thin, solid). */
  const mast = (x: number, f: number, y: number, h: number): void => {
    collider(x - 0.08, x + 0.08, f - 0.08, f + 0.08, y, y + h, false, false);
    cyl(x, y + h / 2, f, 0.05, h, 'y', 'metal');
    visual(x - 0.3, x + 0.3, f - 0.3, f + 0.3, y, y + 0.14, 'metal');
    visual(x - 0.5, x + 0.5, f - 0.03, f + 0.03, y + h * 0.78, y + h * 0.78 + 0.05, 'metal');
    visual(x - 0.07, x + 0.07, f - 0.07, f + 0.07, y + h, y + h + 0.22, 'red');
  };

  /** Water tank on a short frame. */
  const tank = (x: number, f: number, y: number, radius: number, h: number): void => {
    collider(x - radius, x + radius, f - radius, f + radius, y, y + h + 0.5, false, false);
    cyl(x, y + 0.5 + h / 2, f, radius, h, 'y', 'white');
    cyl(x, y + 0.5 + h + 0.06, f, radius * 1.04, 0.12, 'y', 'metal');
    for (const [dx, df] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      visual(x + dx * radius * 0.6 - 0.07, x + dx * radius * 0.6 + 0.07, f + df * radius * 0.6 - 0.07, f + df * radius * 0.6 + 0.07, y, y + 0.5, 'metal');
    }
  };

  /** Low glazed skylight (walkable). */
  const skylight = (x0: number, x1: number, f0: number, f1: number, y: number): void => {
    box(x0, x1, f0, f1, y, y + 0.22, 'concrete', { topMat: 'panel' });
  };

  /** Row of dark solar panels on low frames. */
  const solar = (x0: number, x1: number, f0: number, f1: number, y: number, rows: number): void => {
    const depth = (f1 - f0) / rows;
    for (let i = 0; i < rows; i++) {
      const a = f0 + i * depth + 0.15;
      const b = f0 + (i + 1) * depth - 0.15;
      box(x0, x1, a, b, y, y + 0.3, 'metal', { topMat: 'panel' });
    }
  };

  const checkpoint = (
    name: string,
    x: number,
    f: number,
    y: number,
    yaw: number,
    z: Zone,
    ...pylonAt: [number, number][]
  ): void => {
    const pylons = pylonAt.map(([px, pf]) => ({ x: px, y, z: -pf }));
    for (const [px, pf] of pylonAt) collider(px - 0.16, px + 0.16, pf - 0.16, pf + 0.16, y, y + 3.2, false, false);
    checkpoints.push({ index: checkpoints.length, name, x, y, z: -f, yaw, zone: z, pylons });
  };

  // ================================================================ SECTION 1
  // Warm-up roof: run, sprint, hop a duct, slide under a vent housing, clear a short gap.
  const A = 60;
  rooftop(-10, 10, -5, 52, A, { n: [[-7, 7]] });
  hut(-2.4, 2.4, -4.4, -1.4, A, 2.7, 'n');
  checkpoint('START', 0, 0.8, A, YAW_NORTH, zone(-10, 10, -5, 4, A - 1, A + 6), [-3.6, 1.2], [3.6, 1.2]);
  acUnit(-9.3, -6.3, 5, 8, A, 1.3);
  acUnit(6.6, 9.3, 7.5, 10, A, 1.1);
  decal(-1.6, 1.6, 4, 12, A, 'dark');
  // Red duct across the roof: vault it (E) or jump it.
  box(-9.65, 6.4, 16, 17, A, A + 1.0, 'red');
  box(6.4, 9.65, 14.8, 18.2, A, A + 1.9, 'metal', { topMat: 'dark' });
  visual(6.36, 9.69, 14.76, 18.24, A + 1.0, A + 1.12, 'white');
  // Vent housing to slide under.
  slideGate(-10, 10, 30, 33, A, [[-8.2, 8.2]]);
  skylight(-7.5, -3.5, 38, 44, A);
  solar(3.2, 8.6, 37.5, 45, A, 3);
  mast(8.9, 50.6, A, 5.2);
  launchPad(-3, 3, 50.6, 52, A);

  rooftop(-8, 8, 55, 72, A - 0.5, { s: 'all', n: [[-5.5, 5.5]] });
  checkpoint('GAPS', 0, 57.6, A - 0.5, YAW_NORTH, zone(-8, 8, 55, 60.5, A - 1.5, A + 6), [-7.2, 58], [7.2, 58]);
  acUnit(4.6, 7.4, 62.5, 65.5, A - 0.5, 1.2);
  tank(-5.6, 64, A - 0.5, 1.3, 2.2);
  launchPad(-2.6, 2.6, 70.6, 72, A - 0.5);

  // ================================================================ SECTION 2
  // Rooftop jumps: north, a turn east, a beam crossing, then a ledge to pull up onto.
  const B = 58.8;
  rooftop(-7, 7, 76.6, 96, B, { s: 'all', e: [[81.5, 91.5]] });
  // Plant block closes off the north side so the turn east reads at a glance.
  box(-6.65, 6.65, 92.4, 95.65, B, B + 3.3, 'white', { topMat: 'roof', climb: false });
  visual(-6.75, 6.75, 92.3, 95.75, B + 3.3, B + 3.46, 'concrete', 'roof');
  visual(-6.2, 6.2, 92.34, 92.4, B + 0.5, B + 2.7, 'panel');
  cyl(-1.5, B + 2.2, 92.24, 0.13, 9.6, 'x', 'red');
  cyl(3.4, B + 1.1, 92.24, 0.13, 2.2, 'y', 'red');
  acUnit(-6.4, -4, 79.5, 82.5, B, 1.2);
  launchPad(5.6, 7, 83.5, 89.5, B);

  const C = 57.8;
  rooftop(12, 30, 82, 96, C, { w: 'all', e: [[87.3, 90.7]] });
  acUnit(14, 17, 92.2, 95.2, C, 1.4);
  acUnit(17.6, 20.6, 92.2, 95.2, C, 1.4);
  solar(21.5, 28.5, 82.8, 86.4, C, 2);
  launchPad(28.4, 30, 87.6, 90.4, C);
  // Narrow red beam between the two buildings.
  box(30, 41, 88.4, 89.6, C - 0.45, C, 'red');
  visual(30, 41, 88.85, 89.15, C - 1.1, C - 0.45, 'red');

  rooftop(41, 57, 80, 98, C, { w: [[87.3, 90.7]], n: [[44, 54]] });
  hut(52, 56.2, 80.8, 84.6, C, 2.7, 'n');
  acUnit(42, 44.6, 82, 85, C, 1.2);
  mast(56, 96.8, C, 4.6);
  launchPad(46.5, 51.5, 96.6, 98, C);

  const E = 59;
  rooftop(42, 56, 102, 116, E, { s: 'all', n: [[44.5, 53.5]] });
  // Red band on the ledge the player pulls up onto.
  visual(44, 54, 101.95, 102, E - 0.45, E, 'red');
  acUnit(42.6, 45, 107.5, 110.5, E, 1.25);
  skylight(51, 54.6, 106.5, 111.5, E);
  launchPad(46.5, 51.5, 114.6, 116, E);

  // Two free-standing vent stacks with red caps: stepping stones across the wide gap.
  const stack = (x0: number, x1: number, f0: number, f1: number, top: number): void => {
    collider(x0, x1, f0, f1, 0, top);
    visual(x0, x1, f0, f1, 0, top - 0.5, 'concrete');
    visual(x0, x1, f0, f1, top - 0.5, top, 'red', 'red');
    visual(x0 - 0.25, x1 + 0.25, f0 - 0.25, f1 + 0.25, top - 4.2, top - 3.8, 'white');
    footprints.push({ x0, x1, z0: -f1, z1: -f0, top });
  };
  stack(45.5, 52.5, 120.5, 128, 58.6);
  stack(45.5, 52.5, 132.5, 140, 58.2);

  // ================================================================ SECTION 3
  // Slide challenge: four vent housings, each with a red-lipped slot in a different place.
  const F = 57;
  const f3 = 145;
  rooftop(40, 58, f3, f3 + 62, F, { s: 'all', n: 'all', e: [[f3 + 50, f3 + 62]] });
  checkpoint('UNDERCUT', 49, f3 + 2.6, F, YAW_NORTH, zone(40, 58, f3, f3 + 6, F - 1, F + 6), [40.9, f3 + 3], [57.1, f3 + 3]);
  slideGate(40, 58, f3 + 10, f3 + 13, F, [[48, 56]]);
  slideGate(40, 58, f3 + 19, f3 + 22, F, [[42, 50.5]]);
  slideGate(40, 58, f3 + 29, f3 + 32, F, [[46, 53]]);
  slideGate(40, 58, f3 + 41, f3 + 47, F, [[44.5, 53.5]], 1.1, 1.6);
  decal(48.2, 50.2, f3 + 34, f3 + 39.5, F, 'dark');
  checkpoint('THE WALL', 49, f3 + 49.4, F, YAW_NORTH, zone(40, 58, f3 + 47.6, f3 + 53, F - 1, F + 6), [40.9, f3 + 49.4], [57.1, f3 + 49.4]);
  // Rail along the far edge funnels the run toward the red wall.
  railing(40.35, 53.4, f3 + 61.55, f3 + 61.75, F);
  acUnit(41, 44, f3 + 52.5, f3 + 55.5, F, 1.3);
  launchPad(56, 57.95, f3 + 58.6, f3 + 62, F);

  // ================================================================ SECTION 4
  // The wall: a 14 m gap that only a wall-run along the glass tower can cross.
  const f4 = f3 + 76;
  tower(58, 78, f3 + 50, f4 + 25, 77);
  visual(57.93, 58, f3 + 58.5, f4 + 4, F - 0.3, F + 4.4, 'red');

  const G = 57.5;
  rooftop(40, 58, f4, f4 + 44, G, { s: 'all', e: 'all', w: [[f4 + 25, f4 + 44]], n: 'all' });
  checkpoint('LINK-UP', 49, f4 + 2.6, G, YAW_NORTH, zone(40, 58, f4, f4 + 6, G - 1, G + 6), [40.9, f4 + 3]);

  // ================================================================ SECTION 5
  // Combination: vault the duct, hop the raised deck, wall-run left, land into a slide.
  box(40.35, 58, f4 + 10, f4 + 11.1, G, G + 1.1, 'red');
  acUnit(41, 43.6, f4 + 14.5, f4 + 17.5, G, 1.2);
  skylight(50, 55, f4 + 15, f4 + 21, G);
  const DECK = G + 1.2;
  box(40, 58, f4 + 25, f4 + 44, G, DECK, 'concrete', { topMat: 'roof' });
  visual(41, 57, f4 + 24.95, f4 + 25, DECK - 0.4, DECK, 'red');
  parapets(40, 58, f4 + 25, f4 + 44, DECK, { s: 'all', n: 'all', w: [[f4 + 34, f4 + 44]] });
  tank(54.4, f4 + 33, DECK, 1.4, 2.3);
  railing(45.4, 57.65, f4 + 43.55, f4 + 43.75, DECK);
  launchPad(40.05, 42, f4 + 40.6, f4 + 44, DECK);

  const f5 = f4 + 56;
  tower(20, 40, f4 + 34, f5 + 11, 75);
  visual(40, 40.07, f4 + 40.5, f5 + 4, DECK - 0.5, DECK + 4.2, 'red');

  const H = 58;
  rooftop(40, 58, f5, f5 + 26, H, { s: 'all', w: [[f5, f5 + 11]], e: [[f5 + 15, f5 + 26]] });
  slideGate(40, 58, f5 + 11, f5 + 14, H, [[43, 55]]);
  hut(43.5, 48.5, f5 + 21.6, f5 + 25.3, H, 2.7, 'e');
  acUnit(41, 43.6, f5 + 15.5, f5 + 18.5, H, 1.25);
  launchPad(56.4, 58, f5 + 16.5, f5 + 23.5, H);

  // ================================================================ SECTION 6
  // Home stretch: five descending roofs heading east to the red gate.
  const fc = f5 + 20;
  const I = 57.2;
  rooftop(62.5, 82, fc - 8, fc + 8, I, { w: 'all', e: [[fc - 5, fc + 5]] });
  checkpoint('HOME STRETCH', 66, fc, I, YAW_EAST, zone(62.5, 69, fc - 8, fc + 8, I - 1, I + 6), [65, fc - 7.1], [65, fc + 7.1]);
  acUnit(72, 75, fc + 4.2, fc + 7.2, I, 1.2);
  launchPad(80.4, 82, fc - 3, fc + 3, I);

  const J = 56.2;
  rooftop(87, 105, fc - 7, fc + 7, J, { w: 'all', e: [[fc - 4.5, fc + 4.5]] });
  box(95, 96, fc - 6.65, fc + 6.65, J, J + 0.9, 'red');
  launchPad(103.4, 105, fc - 3, fc + 3, J);

  const K = 55;
  rooftop(110.5, 128, fc - 8, fc + 8, K, { w: 'all', e: [[fc - 5, fc + 5]] });
  acUnit(114, 117, fc - 7.2, fc - 4.2, K, 1.2);
  acUnit(114, 117, fc + 4.2, fc + 7.2, K, 1.2);
  solar(120, 126, fc - 7.3, fc - 4.1, K, 2);
  launchPad(126.4, 128, fc - 3, fc + 3, K);

  const K2 = 54;
  rooftop(134, 150, fc - 7, fc + 7, K2, { w: 'all', e: [[fc - 4.5, fc + 4.5]] });
  skylight(138, 142, fc + 3.4, fc + 6.2, K2);
  mast(148.8, fc - 6, K2, 4.4);
  launchPad(148.4, 150, fc - 3, fc + 3, K2);

  const L = 52.5;
  rooftop(156, 192, fc - 14, fc + 14, L, { w: 'all' });
  // Finish gate.
  const gateX = 177;
  box(gateX - 0.45, gateX + 0.45, fc - 7.4, fc - 6.4, L, L + 6.4, 'red', { climb: false });
  box(gateX - 0.45, gateX + 0.45, fc + 6.4, fc + 7.4, L, L + 6.4, 'red', { climb: false });
  box(gateX - 0.45, gateX + 0.45, fc - 7.4, fc + 7.4, L + 5.2, L + 6.4, 'red', { climb: false });
  decal(gateX - 0.6, gateX + 0.6, fc - 6.4, fc + 6.4, L, 'red');
  hut(185, 190.6, fc - 3, fc + 3, L, 3, 'w');
  tank(187.6, fc + 9.4, L, 1.5, 2.6);
  acUnit(183, 186, fc - 12, fc - 9, L, 1.3);
  mast(190.4, fc - 12.4, L, 6.4);

  // ---------------------------------------------------------------- hints
  hints.push(
    { zone: zone(-10, 10, -5, 7, A - 1, A + 5), text: 'WASD to move · MOUSE to look · hold SHIFT to sprint' },
    { zone: zone(-10, 10, 8.5, 16, A - 1, A + 5), text: 'Press E to vault the duct — or SPACE to jump it' },
    { zone: zone(-10, 10, 19.5, 30, A - 1, A + 5), text: 'Sprint, then hold C or CTRL to slide under' },
    { zone: zone(-10, 10, 40, 52, A - 1, A + 5), text: 'Sprint and hold SPACE to clear the gap' },
    { zone: zone(41, 57, 90.5, 98, C - 1, C + 5), text: 'Jump for the red ledge — you pull yourself up' },
    { zone: zone(40, 58, f3, f3 + 9, F - 1, F + 5), text: 'Slide through the red-lipped slots · keep your speed' },
    { zone: zone(40, 58, f3 + 47.5, f3 + 62, F - 1, F + 5), text: 'Jump at the red wall and hold W to wall-run · SPACE to leap off' },
    { zone: zone(40, 58, f4 + 25.5, f4 + 40, DECK - 0.2, DECK + 5), text: 'Wall-run the red panel on your left' },
  );

  return {
    colliders,
    boxes,
    cylinders,
    checkpoints,
    hints,
    finish: zone(gateX - 0.2, gateX + 2.2, fc - 6.4, fc + 6.4, L - 0.5, L + 5.4),
    finishGate: { x: gateX, y: L, z0: -(fc + 6.4), z1: -(fc - 6.4), height: 5.2 },
    footprints,
    killY: 39,
    sections: [
      { name: 'WARM-UP', fromCheckpoint: 0 },
      { name: 'GAPS', fromCheckpoint: 1 },
      { name: 'UNDERCUT', fromCheckpoint: 2 },
      { name: 'THE WALL', fromCheckpoint: 3 },
      { name: 'LINK-UP', fromCheckpoint: 4 },
      { name: 'HOME STRETCH', fromCheckpoint: 5 },
    ],
  };
}

export function insideZone(z: Zone, x: number, y: number, zz: number): boolean {
  return x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1 && zz >= z.z0 && zz <= z.z1;
}
