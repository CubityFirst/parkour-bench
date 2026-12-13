/**
 * Level - the single hand-designed rooftop run, described as data and built into
 *   (a) a CollisionWorld of axis-aligned boxes and
 *   (b) a handful of merged, textured meshes (one per material kind).
 *
 * Route (heading in brackets, y = roof height of the start roof is 0):
 *   1. TUTORIAL     (N)  one big roof: run, sprint, a vault wall, a low red gantry to slide under, a 3.2 m gap
 *   2. ROOFTOP JUMPS(N,E) four jumps 4.4 .. 5.4 m, red take-off strips, one turn
 *   3. SLIDE        (E)  a long roof of red ducts / hoods to slide under, plus a vault box
 *   4. WALL RUN     (E)  an 11.5 m gap next to a tall building with a red wall-run panel
 *   5. COMBINATION  (S)  turn, vault, jump, climb a 2.3 m ledge, wall-run on the OTHER side, vault, slide
 *   6. FINAL SPRINT (S)  six short roofs, six jumps, a red finish gate
 *
 * Gap widths are derived from the movement values in config.ts (see "feasibility" below).
 * Feasibility: a full-speed (9.5 m/s) running jump covers ~6.0 m flat, 4.9 m when the landing
 * is 0.9 m higher and ~7.5 m when it is 2 m lower; the hull may overhang an edge by 0.3 m at
 * both ends. Every gap below stays at least ~0.5 m inside those limits.
 */
import * as THREE from 'three';
import type { AABB, CheckpointSpec, HintSpec, MaterialKind, Materials, Rect, SpawnPoint, Vec3Tuple } from '../types';
import { CollisionWorld } from './CollisionWorld';
import { GeometryBatch, type FaceKinds } from './GeometryBatch';

export interface Building {
  rect: Rect;
  topY: number;
}

export interface Level {
  group: THREE.Group;
  world: CollisionWorld;
  start: SpawnPoint;
  checkpoints: CheckpointSpec[];
  finish: AABB;
  /** Centre of the finish gate (feet level), used for the menu camera and effects. */
  finishCenter: Vec3Tuple;
  hints: HintSpec[];
  /** Footprints + roof heights of every building, for the background-city generator. */
  buildings: Building[];
  /** Centre line of the intended route (x, y, z), start to finish. */
  route: Vec3Tuple[];
  /** 0..1 progress along the route for a position (monotone-friendly nearest-segment projection). */
  progressAt(x: number, z: number): number;
  /** Lowest point of the route's roofs, for the hard kill plane. */
  lowestRoofY: number;
  triangleCount: number;
  dispose(): void;
}

const BODY_DEPTH = 130; // buildings reach down towards the street far below
const PARAPET_H = 0.95;
const PARAPET_T = 0.4;
const D = Math.PI;

type Side = 'n' | 's' | 'e' | 'w';
type Range = [number, number];

interface RoofOpts {
  /** Material of the building's side walls. */
  body?: MaterialKind;
  /** Which edges get a parapet (n = -Z side, s = +Z side, e = +X, w = -X). */
  parapets?: string;
  /** Openings in parapets: [from, to] along the side's axis (x for n/s, z for e/w). */
  cuts?: Partial<Record<Side, Range[]>>;
}

export function buildLevel(materials: Materials): Level {
  const batch = new GeometryBatch();
  const world = new CollisionWorld();
  const buildings: Building[] = [];
  const extraMeshes: THREE.Mesh[] = [];
  const disposables: { dispose(): void }[] = [];

  /* ---------------------------------------------------------------------- */
  /* Primitive helpers                                                       */
  /* ---------------------------------------------------------------------- */

  /** A solid (visible + collidable) box. */
  const solid = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    faces: FaceKinds | MaterialKind,
    opts: { wallRun?: boolean } = {},
  ) => {
    batch.addBox(x0, y0, z0, x1, y1, z1, faces);
    world.add({ minX: x0, minY: y0, minZ: z0, maxX: x1, maxY: y1, maxZ: z1 }, opts);
  };
  /** A purely visual box (paint, panels, details). */
  const deco = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    faces: FaceKinds | MaterialKind,
  ) => batch.addBox(x0, y0, z0, x1, y1, z1, faces);

  const cut = (from: number, to: number, cuts: Range[] | undefined): Range[] => {
    let pieces: Range[] = [[from, to]];
    for (const [a, b] of cuts ?? []) {
      const next: Range[] = [];
      for (const [p, q] of pieces) {
        if (b <= p || a >= q) next.push([p, q]);
        else {
          if (a > p) next.push([p, a]);
          if (b < q) next.push([b, q]);
        }
      }
      pieces = next;
    }
    return pieces.filter(([p, q]) => q - p > 0.05);
  };

  /** A rooftop: building body from the street up to `y`, parapets on the requested edges. */
  const roof = (x0: number, x1: number, z0: number, z1: number, y: number, o: RoofOpts = {}) => {
    buildings.push({ rect: { x0, z0, x1, z1 }, topY: y });
    solid(x0, y - BODY_DEPTH, z0, x1, y, z1, { top: 'roof', side: o.body ?? 'facade' });
    const sides = o.parapets ?? '';
    const hasW = sides.includes('w');
    const hasE = sides.includes('e');
    const para = (ax0: number, az0: number, ax1: number, az1: number) =>
      solid(ax0, y, az0, ax1, y + PARAPET_H, az1, { top: 'trim', side: 'white' });
    if (hasW) for (const [a, b] of cut(z0, z1, o.cuts?.w)) para(x0, a, x0 + PARAPET_T, b);
    if (hasE) for (const [a, b] of cut(z0, z1, o.cuts?.e)) para(x1 - PARAPET_T, a, x1, b);
    const nx0 = x0 + (hasW ? PARAPET_T : 0);
    const nx1 = x1 - (hasE ? PARAPET_T : 0);
    if (sides.includes('n')) for (const [a, b] of cut(nx0, nx1, o.cuts?.n)) para(a, z0, b, z0 + PARAPET_T);
    if (sides.includes('s')) for (const [a, b] of cut(nx0, nx1, o.cuts?.s)) para(a, z1 - PARAPET_T, b, z1);
  };

  /** A tall tower beside the route (wall-run walls). */
  const tower = (x0: number, x1: number, z0: number, z1: number, topY: number, body: MaterialKind) => {
    buildings.push({ rect: { x0, z0, x1, z1 }, topY });
    solid(x0, topY - 190, z0, x1, topY, z1, { top: 'roof', side: body });
  };

  /** Red paint strip on the roof surface (take-off markers, guide lines). */
  const paint = (x0: number, z0: number, x1: number, z1: number, y: number, kind: MaterialKind = 'red') =>
    deco(x0, y, z0, x1, y + 0.025, z1, { top: kind });

  /** Rooftop air-conditioning unit. `face` is the side with the grille. */
  const acUnit = (
    cx: number,
    cz: number,
    y: number,
    w: number,
    d: number,
    h: number,
    opts: { red?: boolean; face?: Side } = {},
  ) => {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;
    solid(x0, y, z0, x1, y + h, z1, { top: 'trim', side: opts.red ? 'red' : 'white' });
    batch.addCylinder('y', cx, y + h + 0.02, cz, Math.min(w, d) * 0.34, 0.04, 'darkGray', 16);
    const g = 0.04;
    switch (opts.face ?? 'e') {
      case 'e':
        deco(x1, y + 0.15, z0 + 0.15, x1 + g, y + h - 0.15, z1 - 0.15, { px: 'darkGray' });
        break;
      case 'w':
        deco(x0 - g, y + 0.15, z0 + 0.15, x0, y + h - 0.15, z1 - 0.15, { nx: 'darkGray' });
        break;
      case 's':
        deco(x0 + 0.15, y + 0.15, z1, x1 - 0.15, y + h - 0.15, z1 + g, { pz: 'darkGray' });
        break;
      default:
        deco(x0 + 0.15, y + 0.15, z0 - g, x1 - 0.15, y + h - 0.15, z0, { nz: 'darkGray' });
        break;
    }
  };

  /** Stair / machine housing with a red door on the given face. */
  const housing = (x0: number, z0: number, x1: number, z1: number, y: number, h: number, doorSide: Side) => {
    solid(x0, y, z0, x1, y + h, z1, { top: 'roof', side: 'white' });
    // slim cornice
    deco(x0 - 0.06, y + h - 0.12, z0 - 0.06, x1 + 0.06, y + h, z1 + 0.06, { top: 'trim', side: 'trim' });
    const dw = 1.15;
    const dh = 2.15;
    if (doorSide === 'e' || doorSide === 'w') {
      const zc = (z0 + z1) / 2;
      const xf = doorSide === 'e' ? x1 : x0;
      const s = doorSide === 'e' ? 1 : -1;
      const f = doorSide === 'e' ? { px: 'black' as const } : { nx: 'black' as const };
      const r = doorSide === 'e' ? { px: 'red' as const } : { nx: 'red' as const };
      deco(Math.min(xf, xf + s * 0.04), y, zc - dw / 2 - 0.1, Math.max(xf, xf + s * 0.04), y + dh + 0.1, zc + dw / 2 + 0.1, f);
      deco(Math.min(xf, xf + s * 0.08), y, zc - dw / 2, Math.max(xf, xf + s * 0.08), y + dh, zc + dw / 2, r);
    } else {
      const xc = (x0 + x1) / 2;
      const zf = doorSide === 's' ? z1 : z0;
      const s = doorSide === 's' ? 1 : -1;
      const f = doorSide === 's' ? { pz: 'black' as const } : { nz: 'black' as const };
      const r = doorSide === 's' ? { pz: 'red' as const } : { nz: 'red' as const };
      deco(xc - dw / 2 - 0.1, y, Math.min(zf, zf + s * 0.04), xc + dw / 2 + 0.1, y + dh + 0.1, Math.max(zf, zf + s * 0.04), f);
      deco(xc - dw / 2, y, Math.min(zf, zf + s * 0.08), xc + dw / 2, y + dh, Math.max(zf, zf + s * 0.08), r);
    }
  };

  /** Pipe lying along an axis (visual). */
  const pipe = (axis: 'x' | 'z', fixedA: number, y: number, fixedB: number, from: number, to: number, r: number, kind: MaterialKind = 'red') => {
    const mid = (from + to) / 2;
    const len = Math.abs(to - from);
    if (axis === 'z') batch.addCylinder('z', fixedA, y, mid, r, len, kind, 10);
    else batch.addCylinder('x', mid, y, fixedB, r, len, kind, 10);
  };

  /** Railing: visible posts + 2 rails; collision is a thin solid so it genuinely blocks. */
  const railing = (axis: 'x' | 'z', fixed: number, from: number, to: number, y: number) => {
    const h = 1.05;
    const t = 0.05;
    const n = Math.max(1, Math.round(Math.abs(to - from) / 2));
    for (let i = 0; i <= n; i++) {
      const p = from + ((to - from) * i) / n;
      if (axis === 'x') deco(p - t, y, fixed - t, p + t, y + h, fixed + t, 'trim');
      else deco(fixed - t, y, p - t, fixed + t, y + h, p + t, 'trim');
    }
    for (const ry of [y + 0.55, y + h - 0.03]) {
      if (axis === 'x') deco(from, ry, fixed - 0.035, to, ry + 0.06, fixed + 0.035, 'trim');
      else deco(fixed - 0.035, ry, from, fixed + 0.035, ry + 0.06, to, 'trim');
    }
    if (axis === 'x') world.add({ minX: Math.min(from, to), maxX: Math.max(from, to), minY: y, maxY: y + h, minZ: fixed - 0.05, maxZ: fixed + 0.05 });
    else world.add({ minX: fixed - 0.05, maxX: fixed + 0.05, minY: y, maxY: y + h, minZ: Math.min(from, to), maxZ: Math.max(from, to) });
  };

  /** Low obstacle spanning a roof; white body with a red cap so it reads as "vault me". */
  const hurdle = (x0: number, x1: number, z0: number, z1: number, y: number, h: number) => {
    solid(x0, y, z0, x1, y + h, z1, { top: 'red', side: 'white' });
    // red base stripe on both long faces for readability from a distance
    deco(x0, y + h - 0.2, z0 - 0.015, x1, y + h - 0.08, z0, { nz: 'red' });
    deco(x0, y + h - 0.2, z1, x1, y + h - 0.08, z1 + 0.015, { pz: 'red' });
  };

  /**
   * Slide gantry: a full-width red beam with 1.0 m of clearance under it (the slide hull is
   * 0.85 m tall, the standing hull 1.8 m), held up by dark posts at both ends.
   */
  const gantry = (x0: number, x1: number, zA: number, zB: number, y: number, top: number, clearance = 1.0) => {
    solid(x0, y + clearance, zA, x1, y + top, zB, { top: 'white', side: 'red', bottom: 'darkGray' });
    solid(x0, y, zA, x0 + 0.35, y + clearance, zA + 0.35, 'darkGray');
    solid(x0, y, zB - 0.35, x0 + 0.35, y + clearance, zB, 'darkGray');
    solid(x1 - 0.35, y, zA, x1, y + clearance, zA + 0.35, 'darkGray');
    solid(x1 - 0.35, y, zB - 0.35, x1, y + clearance, zB, 'darkGray');
  };

  /** Same for gantries running across Z (route heading south). */
  const gantryZ = (xA: number, xB: number, z0: number, z1: number, y: number, top: number, clearance = 1.0) => {
    solid(xA, y + clearance, z0, xB, y + top, z1, { top: 'white', side: 'red', bottom: 'darkGray' });
    for (const [px, pz] of [
      [xA, z0],
      [xA, z1 - 0.35],
      [xB - 0.35, z0],
      [xB - 0.35, z1 - 0.35],
    ] as const) {
      solid(px, y, pz, px + 0.35, y + clearance, pz + 0.35, 'darkGray');
    }
  };

  /* ====================================================================== */
  /* SECTION 1 - tutorial roof (heading north, -Z)                           */
  /* ====================================================================== */
  const R1 = 0;
  roof(-12, 12, -70, 8, R1, { parapets: 's' });
  // pipe railings along both long sides (see-through, but solid: the bars are closer than the hull is wide)
  railing('z', -11.85, -70, -15.4, R1);
  railing('z', -11.85, -6.6, 8, R1);
  railing('z', 11.85, -70, 8, R1);
  housing(-12, -15, -7, -7, R1, 3.6, 'e'); // stair housing with a red door, visible from the start
  acUnit(10.4, -14, R1, 1.9, 1.3, 1.05, { face: 'w' });
  acUnit(10.4, -23, R1, 1.9, 1.3, 1.05, { face: 'w' });
  acUnit(-10.4, -30, R1, 1.9, 1.3, 1.05, { face: 'e' });
  acUnit(10.4, -45, R1, 1.9, 1.3, 1.05, { face: 'w', red: true });
  acUnit(-10.4, -58, R1, 1.9, 1.3, 1.05, { face: 'e' });
  pipe('z', -11.3, R1 + 0.22, 0, -68, -16, 0.11); // red pipe along the west parapet
  deco(3.2, R1, -9, 5.4, R1 + 0.05, -6.8, { top: 'grate' }); // floor hatch like the reference
  deco(-1.2, R1, -4.6, 1.2, R1 + 0.02, -4.2, { top: 'white' }); // start line
  hurdle(-11.6, 11.6, -36.6, -36.0, R1, 1.1); // vault wall
  gantry(-11.6, 11.6, -52.7, -51.3, R1, 2.0); // slide gantry
  paint(-11.6, -70, 11.6, -68.6, R1); // red take-off strip
  paint(-0.1, -68.6, 0.1, -61, R1, 'red'); // guide line towards the edge

  /* ====================================================================== */
  /* SECTION 2 - rooftop jumps (north, then east)                            */
  /* ====================================================================== */
  const R2 = -1.0;
  roof(-12, 12, -100, -73.2, R2, { parapets: 'ew' }); // gap 3.2 from R1
  acUnit(-10.4, -80, R2, 1.9, 1.3, 1.05, { face: 'e' });
  acUnit(10.4, -92, R2, 1.9, 1.3, 1.05, { face: 'w', red: true });
  paint(-11.6, -100, 11.6, -98.6, R2);

  const R3 = -1.6;
  roof(-9, 9, -128, -104.4, R3, { parapets: 'ew' }); // gap 4.4, 0.6 down
  hurdle(-3.4, 3.4, -117.3, -116.7, R3, 1.1);
  pipe('z', -8.3, R3 + 0.22, 0, -126, -106, 0.11);
  paint(-8.6, -128, 8.6, -126.6, R3);

  const R4 = -1.6;
  roof(-6, 14, -156, -133.2, R4, { parapets: 'wn' }); // gap 5.2, level
  acUnit(-4.6, -140, R4, 1.9, 1.3, 1.05, { face: 'e' });
  acUnit(2, -153.6, R4, 1.9, 1.3, 1.05, { face: 's', red: true });
  paint(12.6, -156, 14, -133.2, R4);

  const R5 = -1.1;
  roof(18.6, 42, -163, -139, R5, { parapets: 'ns' }); // gap 4.6 east, 0.5 up
  acUnit(24, -161.4, R5, 1.9, 1.3, 1.05, { face: 's' });
  acUnit(30, -140.6, R5, 1.9, 1.3, 1.05, { face: 'n' });
  paint(40.6, -162.6, 42, -139.4, R5);

  /* ====================================================================== */
  /* SECTION 3 - sliding challenge (east, -> +X)                              */
  /* ====================================================================== */
  const R6 = -2.1;
  roof(47.4, 120, -163, -139, R6, { parapets: 'ns' }); // gap 5.4 east, 1.0 down
  // gantries run across Z (the route heads east)
  gantryZ(60, 61.4, -162.6, -139.4, R6, 2.2);
  gantryZ(72, 79, -162.6, -139.4, R6, 2.8); // long low hood: a 7 m slide
  hurdle(88, 89, -162.6, -139.4, R6, 1.2);
  gantryZ(98, 99.4, -162.6, -139.4, R6, 2.1);
  gantryZ(108, 109.4, -162.6, -139.4, R6, 2.3);
  // low units to weave around, placed against the parapets so the lane stays readable
  acUnit(53, -161.2, R6, 1.9, 1.3, 1.0, { face: 's' });
  acUnit(66, -140.8, R6, 1.9, 1.3, 1.0, { face: 'n', red: true });
  acUnit(84, -161.2, R6, 1.9, 1.3, 1.0, { face: 's' });
  acUnit(93, -140.8, R6, 1.9, 1.3, 1.0, { face: 'n' });
  acUnit(103.5, -161.2, R6, 1.9, 1.3, 1.0, { face: 's', red: true });
  pipe('x', 0, R6 + 0.22, -162.2, 48, 118, 0.11);
  paint(118.6, -162.6, 120, -139.4, R6);
  paint(50, -151.1, 58, -150.9, R6); // guide line to the first duct

  /* ====================================================================== */
  /* SECTION 4 - wall run                                                    */
  /* ====================================================================== */
  roof(124.8, 148, -163, -139, R6, { parapets: 's' }); // gap 4.8 east; the wall-run wall runs along its north side
  paint(128, -162.45, 148, -162.05, R6); // red lane hugging the wall: run along it, then jump
  paint(146.2, -163, 148, -139.4, R6); // take-off strip
  const R8 = -4.4;
  roof(159.5, 195, -163, -139, R8, { parapets: 's' }); // 11.5 m gap, 2.3 down: needs the wall run
  // the tall building that forms the wall (north of the whole section)
  tower(124.8, 196, -215, -163, 14, 'facade');
  // red wall-run panel (the only runnable surface here)
  solid(143, -6.5, -163, 162, 4.5, -162.7, { nz: 'red', px: 'red', nx: 'red', pz: 'red', top: 'red' }, { wallRun: true });
  deco(143, 4.5, -163, 162, 4.75, -162.6, { top: 'white', pz: 'white', nz: 'white' });
  // dashed "run this way" line painted on the panel at running height
  for (let x = 144.5; x < 161; x += 2.6) {
    deco(x, -2.35, -162.69, x + 1.4, -2.05, -162.66, { pz: 'white' });
  }
  acUnit(170, -161.4, R8, 1.9, 1.3, 1.05, { face: 's' });
  acUnit(186, -140.6, R8, 1.9, 1.3, 1.05, { face: 'n', red: true });
  pipe('x', 0, R8 + 0.22, -140.3, 162, 192, 0.11);
  paint(193.6, -162.6, 195, -139.4, R8);

  /* ====================================================================== */
  /* SECTION 5 - combination (turn south, +Z)                                */
  /* ====================================================================== */
  const R9 = -4.4;
  roof(200, 224, -163, -120, R9, { parapets: 'wen', cuts: { w: [[-163, -143]] } }); // gap 5.0 east
  hurdle(200.4, 223.6, -141, -140.4, R9, 1.15);
  acUnit(221.4, -150, R9, 1.9, 1.3, 1.05, { face: 'w', red: true });
  acUnit(202.6, -131, R9, 1.9, 1.3, 1.05, { face: 'e' });
  paint(200.4, -121.4, 223.6, -120, R9);
  paint(210.9, -135, 211.1, -121.4, R9);

  roof(200, 224, -114.8, -78, R9, { parapets: 'we', cuts: { w: [[-98, -78]] } }); // gap 5.2 south
  // climbable ledge: 2.3 m high, red marked, full roof width so there is no way around it
  solid(200, R9, -104, 224, R9 + 2.3, -99, { top: 'roof', side: 'white' });
  deco(200.4, R9 + 2.18, -104.02, 223.6, R9 + 2.32, -103.6, { top: 'red', nz: 'red' });
  deco(200.4, R9 + 1.0, -104.02, 223.6, R9 + 1.12, -104, { nz: 'red' });
  acUnit(221.2, -110, R9, 1.9, 1.3, 1.05, { face: 'w' });
  paint(200.4, -94, 223.6, -92.6, R9, 'trim');
  // the wall-run wall: a tall glass tower west of the route with a red runnable panel on its face
  tower(165, 200, -98, -55, 10, 'glass');
  solid(200, -10, -84, 200.3, 0, -66, { px: 'red', pz: 'red', nz: 'red', top: 'red' }, { wallRun: true });
  deco(200, 0, -84, 200.4, 0.25, -66, { top: 'white', px: 'white' });
  for (let z = -83; z < -66.5; z += 2.6) {
    deco(200.3, -5.2, z, 200.34, -4.9, z + 1.4, { px: 'white' });
  }
  paint(200.6, -92, 201.0, -78, R9); // red lane hugging the wall: run along it, then jump
  paint(200.4, -79.6, 223.6, -78, R9); // take-off strip

  const R11 = -7.0;
  roof(200, 224, -67.5, -30, R11, { parapets: 'we', cuts: { w: [[-67.5, -55]] } }); // 10.5 m gap, 2.6 down
  hurdle(200.4, 223.6, -58, -57.4, R11, 1.15);
  gantry(200.4, 223.6, -46, -44.6, R11, 2.1);
  acUnit(221.4, -64, R11, 1.9, 1.3, 1.05, { face: 'w' });
  acUnit(202.6, -38, R11, 1.9, 1.3, 1.05, { face: 'e', red: true });
  paint(200.4, -31.4, 223.6, -30, R11);

  /* ====================================================================== */
  /* SECTION 6 - final sprint (south)                                        */
  /* ====================================================================== */
  const R12 = -7.4;
  roof(200, 224, -24.6, -10, R12, { parapets: 'w' }); // gap 5.4
  railing('z', 223.85, -24.6, -10, R12);
  acUnit(202.4, -16, R12, 1.9, 1.3, 1.05, { face: 'e' });
  paint(200.4, -11.4, 223.6, -10, R12);

  const R13 = -8.0;
  roof(205, 227, -5, 8.4, R13, { parapets: 'we' }); // gap 5.0, 0.6 down
  acUnit(225, 2, R13, 1.9, 1.3, 1.05, { face: 'w', red: true });
  paint(205.4, 7, 226.6, 8.4, R13);

  const R14 = -8.8;
  roof(196, 220, 13.8, 27, R14, { parapets: 'we' }); // gap 5.4, 0.8 down
  acUnit(198, 20, R14, 1.9, 1.3, 1.05, { face: 'e' });
  paint(196.4, 25.6, 219.6, 27, R14);

  const R15 = -7.9;
  roof(200, 222, 31.4, 44, R15, { parapets: 'we' }); // gap 4.4, 0.9 UP
  acUnit(220, 38, R15, 1.9, 1.3, 1.05, { face: 'w' });
  paint(200.4, 42.6, 221.6, 44, R15);

  const R16 = -10.1;
  roof(196, 222, 49.6, 62, R16, { parapets: 'we' }); // gap 5.6, 2.2 down
  acUnit(198.2, 56, R16, 1.9, 1.3, 1.05, { face: 'e', red: true });
  paint(196.4, 60.6, 221.6, 62, R16);

  const R17 = -11.1;
  roof(196, 224, 67.8, 100, R17, { parapets: 's' }); // gap 5.8, 1.0 down
  railing('z', 196.15, 67.8, 100, R17);
  railing('z', 223.85, 67.8, 100, R17);
  acUnit(198.2, 76, R17, 1.9, 1.3, 1.05, { face: 'e' });
  acUnit(221.8, 94, R17, 1.9, 1.3, 1.05, { face: 'w' });

  /* ---- finish gate ---- */
  const FIN_Z = 87;
  const FIN_X = 210;
  // checker strip on the roof
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 2; j++) {
      deco(FIN_X - 6 + i, R17, FIN_Z - 0.5 + j * 0.5, FIN_X - 5 + i, R17 + 0.03, FIN_Z + j * 0.5, { top: (i + j) % 2 === 0 ? 'red' : 'white' });
    }
  }
  const pillar = (cx: number) => {
    deco(cx - 0.45, R17, FIN_Z - 0.45, cx + 0.45, R17 + 7.2, FIN_Z + 0.45, { top: 'red', side: 'red' });
    deco(cx - 0.7, R17, FIN_Z - 0.7, cx + 0.7, R17 + 0.35, FIN_Z + 0.7, { top: 'white', side: 'white' });
  };
  pillar(FIN_X - 6.5);
  pillar(FIN_X + 6.5);
  deco(FIN_X - 7.0, R17 + 7.2, FIN_Z - 0.5, FIN_X + 7.0, R17 + 8.2, FIN_Z + 0.5, { top: 'red', side: 'red', bottom: 'red' });
  deco(FIN_X - 7.0, R17 + 8.2, FIN_Z - 0.55, FIN_X + 7.0, R17 + 8.35, FIN_Z + 0.55, { top: 'white', side: 'white' });

  /* ---------------------------------------------------------------------- */
  /* Meshes                                                                  */
  /* ---------------------------------------------------------------------- */
  const group = batch.build(materials);

  // Finish "tape" and beacon: unlit, transparent, never write depth.
  const tapeMat = new THREE.MeshBasicMaterial({ color: 0xe3222b, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(12.0, 7.0), tapeMat);
  tape.position.set(FIN_X, R17 + 3.5 + 0.1, FIN_Z);
  tape.renderOrder = 5;
  group.add(tape);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xff2a33, transparent: true, opacity: 0.2, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 140, 16, 1, true), beamMat);
  beam.position.set(FIN_X, R17 + 70, FIN_Z);
  beam.renderOrder = 4;
  group.add(beam);
  extraMeshes.push(tape, beam);
  disposables.push(tapeMat, tape.geometry, beamMat, beam.geometry);

  /* ---------------------------------------------------------------------- */
  /* Gameplay data                                                           */
  /* ---------------------------------------------------------------------- */
  const start: SpawnPoint = { position: [0, R1, 2], yaw: 0 };

  const trig = (x0: number, x1: number, z0: number, z1: number, y: number): AABB => ({
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    minY: y - 3,
    maxY: y + 9,
  });

  const checkpoints: CheckpointSpec[] = [
    { id: 1, label: 'Tutorial complete', trigger: trig(-12, 12, -84.4, -82.6, R2), spawn: { position: [0, R2, -87], yaw: 0 } },
    { id: 2, label: 'Rooftop jumps complete', trigger: trig(50, 52, -163, -139, R6), spawn: { position: [54, R6, -151], yaw: -D / 2 } },
    { id: 3, label: 'Slide section complete', trigger: trig(128, 129.6, -163, -139, R6), spawn: { position: [131.5, R6, -151], yaw: -D / 2 } },
    { id: 4, label: 'Wall run complete', trigger: trig(166, 167.6, -163, -139, R8), spawn: { position: [169, R8, -150], yaw: -D / 2 } },
    { id: 5, label: 'Ledge climbed', trigger: trig(200, 224, -97, -95.4, R9), spawn: { position: [204, R9, -94.5], yaw: D } },
    { id: 6, label: 'Combination complete', trigger: trig(200, 224, -22.4, -20.8, R12), spawn: { position: [212, R12, -18], yaw: D } },
  ];

  const finish: AABB = { minX: FIN_X - 14, maxX: FIN_X + 14, minY: R17 - 3, maxY: R17 + 10, minZ: FIN_Z - 0.4, maxZ: FIN_Z + 0.9 };

  const hint = (id: string, x0: number, x1: number, z0: number, z1: number, y: number, text: string): HintSpec => ({
    id,
    trigger: trig(x0, x1, z0, z1, y),
    text,
  });
  const hints: HintSpec[] = [
    hint('move', -12, 12, -13, 8, R1, '{W}{A}{S}{D} Move   Mouse: look around'),
    hint('sprint', -12, 12, -28, -13, R1, 'Hold {SHIFT} to sprint'),
    hint('vault', -12, 12, -35.6, -28, R1, '{E} Vault low obstacles   or {SPACE} to jump'),
    hint('slide', -12, 12, -50.6, -37, R1, 'Sprint, then press {C} (or {CTRL}) to slide'),
    hint('gap1', -12, 12, -69.5, -56, R1, 'Sprint and {SPACE} to jump the gap'),
    hint('edges', -12, 12, -98, -86, R2, 'Red marks the best take-off points'),
    hint('air', -9, 9, -127, -120, R3, 'Hold {SPACE} for height, {A}{D} to steer'),
    hint('slide2', 47, 59, -163, -139, R6, 'Slide {C} under red ducts to keep your speed'),
    hint('vault2', 80, 87.4, -163, -139, R6, '{E} Vault red obstacles'),
    hint('wall', 126, 148, -163, -139, R6, 'Follow the red lane, jump and hold {W} to wall-run'),
    hint('combo', 200, 224, -163, -142, R9, 'Chain it: vault, jump, climb, wall-run, slide'),
    hint('ledge', 200, 224, -114, -106.4, R9, 'Jump at the red ledge to climb it'),
    hint('wall2', 200, 224, -92, -80, R9, 'Run along the red lane, jump and wall-run (wall on your right)'),
    hint('final', 200, 224, -24, -12, R12, 'Final sprint! Keep your speed up'),
    hint('finish', 196, 224, 70, 85, R17, 'Cross the red gate'),
  ];

  /* ---- route centre line (progress bar) ---- */
  const route: Vec3Tuple[] = [
    [0, R1, 2],
    [0, R1, -70],
    [0, R2, -100],
    [0, R3, -128],
    [3, R4, -144],
    [30, R5, -151],
    [83, R6, -151],
    [130, R6, -151],
    [142, R6, -160.5],
    [177, R8, -156],
    [212, R9, -151],
    [212, R9, -120],
    [212, R9, -100],
    [203, R9, -85],
    [212, R11, -50],
    [212, R12, -17],
    [216, R13, 2],
    [208, R14, 20],
    [211, R15, 38],
    [209, R16, 56],
    [210, R17, 84],
  ];
  const segLen: number[] = [];
  let total = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const l = Math.hypot(route[i + 1][0] - route[i][0], route[i + 1][2] - route[i][2]);
    segLen.push(l);
    total += l;
  }
  const progressAt = (x: number, z: number): number => {
    let best = 0;
    let bestD = Infinity;
    let acc = 0;
    for (let i = 0; i < route.length - 1; i++) {
      const ax = route[i][0];
      const az = route[i][2];
      const bx = route[i + 1][0];
      const bz = route[i + 1][2];
      const dx = bx - ax;
      const dz = bz - az;
      const l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const px = ax + dx * t;
      const pz = az + dz * t;
      const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (d2 < bestD) {
        bestD = d2;
        best = acc + segLen[i] * t;
      }
      acc += segLen[i];
    }
    return best / total;
  };

  const lowestRoofY = Math.min(R1, R2, R3, R4, R5, R6, R8, R9, R11, R12, R13, R14, R15, R16, R17);

  return {
    group,
    world,
    start,
    checkpoints,
    finish,
    finishCenter: [FIN_X, R17, FIN_Z],
    hints,
    buildings,
    route,
    progressAt,
    lowestRoofY,
    triangleCount: batch.triangleCount,
    dispose() {
      group.removeFromParent();
      for (const child of group.children) {
        if (child instanceof THREE.Mesh && !extraMeshes.includes(child)) child.geometry.dispose();
      }
      for (const d of disposables) d.dispose();
      world.clear();
      batch.clear();
    },
  };
}
