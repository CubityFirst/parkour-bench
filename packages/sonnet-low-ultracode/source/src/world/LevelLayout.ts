/**
 * LevelLayout - the pure-data definition of the rooftop course.
 *
 * Coordinates: the route runs along -Z. While authoring, positions are described as
 *   l = lateral offset (x), f = distance along the route (z = -f), y = absolute height.
 * The function returns collision boxes + visual descriptions; Level.ts turns those into meshes and
 * the headless simulator (tools/simulate.ts) uses the very same data.
 *
 * Movement budget used to size the gaps (see PlayerPhysics): sprint 10 m/s, jump apex ~1.45 m,
 * airtime on the flat ~0.66 s (~6.6 m), 6.5 m/s run jump ~4.3 m. Wall-run covers ~20 m.
 */
import { CollisionWorld } from './CollisionWorld';

export type MatKey = 'roof' | 'facade' | 'glass' | 'red' | 'trim' | 'dark' | 'redDark';
export type V3 = [number, number, number];

export interface VisualBox {
  min: V3;
  max: V3;
  top: MatKey;
  side: MatKey;
}

export interface AcUnit { x: number; y: number; z: number; w: number; h: number; d: number }

export interface CheckpointDef {
  id: number;
  name: string;
  x: number; y: number; z: number;
  yaw: number;
  /** Trigger volume. */
  min: V3;
  max: V3;
}

export interface HintZone { fMin: number; fMax: number; text: string }
export interface SectionDef { fMax: number; name: string }
export interface Footprint { minX: number; maxX: number; minZ: number; maxZ: number; top: number }

export interface LevelData {
  world: CollisionWorld;
  /** Visuals of solid (colliding) geometry. */
  solids: VisualBox[];
  /** Visual-only trim, markers and paint. */
  decor: VisualBox[];
  acUnits: AcUnit[];
  checkpoints: CheckpointDef[];
  hints: HintZone[];
  sections: SectionDef[];
  footprints: Footprint[];
  spawn: { x: number; y: number; z: number; yaw: number };
  finish: { min: V3; max: V3 };
  beacon: { x: number; y: number; z: number };
  cables: { from: V3; to: V3 }[];
  flags: V3[];
  /** Absolute respawn depth: falling below this y always respawns. */
  killY: number;
}

const PARAPET_H = 1.0;
const PARAPET_T = 0.35;

export function buildLevelData(): LevelData {
  const world = new CollisionWorld();
  const solids: VisualBox[] = [];
  const decor: VisualBox[] = [];
  const acUnits: AcUnit[] = [];
  const checkpoints: CheckpointDef[] = [];
  const footprints: Footprint[] = [];
  const flags: V3[] = [];
  const cables: { from: V3; to: V3 }[] = [];

  /** Add a solid box (collision + visual). l/f/y ranges in authoring space. */
  const solid = (
    l0: number, l1: number, f0: number, f1: number, y0: number, y1: number,
    top: MatKey, side: MatKey, opts: { wallRun?: boolean; tag?: string } = {},
  ) => {
    const min: V3 = [l0, y0, -f1];
    const max: V3 = [l1, y1, -f0];
    world.add(min[0], min[1], min[2], max[0], max[1], max[2], opts);
    solids.push({ min, max, top, side });
  };
  const paint = (
    l0: number, l1: number, f0: number, f1: number, y0: number, y1: number,
    top: MatKey, side: MatKey = top,
  ) => {
    decor.push({ min: [l0, y0, -f1], max: [l1, y1, -f0], top, side });
  };

  /** A rooftop of a tall building. Returns its top height for convenience. */
  const roof = (
    l0: number, l1: number, f0: number, f1: number, top: number,
    o: { glass?: boolean; parapetL?: boolean; parapetR?: boolean; redEdge?: boolean } = {},
  ) => {
    solid(l0, l1, f0, f1, 0, top, 'roof', o.glass ? 'glass' : 'facade', { tag: 'roof' });
    if (o.parapetL !== false) solid(l0, l0 + PARAPET_T, f0, f1, top, top + PARAPET_H, 'trim', 'trim', { tag: 'parapet' });
    if (o.parapetR !== false) solid(l1 - PARAPET_T, l1, f0, f1, top, top + PARAPET_H, 'trim', 'trim', { tag: 'parapet' });
    if (o.redEdge !== false) {
      // Red paint on the take-off edge shows where to jump from.
      paint(l0 + PARAPET_T, l1 - PARAPET_T, f1 - 0.5, f1, top, top + 0.03, 'red');
    }
    footprints.push({ minX: l0, maxX: l1, minZ: -f1, maxZ: -f0, top });
  };

  /** Full-width overhead duct that must be slid under. Spans between the roof's parapets. */
  const duct = (l0: number, l1: number, f0: number, f1: number, top: number, clear = 1.1, h = 1.1) => {
    const a = l0 + PARAPET_T, b = l1 - PARAPET_T;
    solid(a, b, f0, f1, top + clear, top + clear + h, 'red', 'red', { tag: 'duct' });
    solid(a, a + 0.6, f0, f1, top, top + clear, 'red', 'redDark', { tag: 'duct-leg' });
    solid(b - 0.6, b, f0, f1, top, top + clear, 'red', 'redDark', { tag: 'duct-leg' });
    // louvres on the faces
    paint(a + 1, b - 1, f1, f1 + 0.04, top + clear + 0.25, top + clear + h - 0.25, 'dark');
    paint(a + 1, b - 1, f0 - 0.04, f0, top + clear + 0.25, top + clear + h - 0.25, 'dark');
    // warning stripe on the floor in front, so the slide location reads from afar
    paint(a, b, f0 - 1.2, f0 - 0.6, top, top + 0.03, 'red');
  };

  /** Low red block that can be vaulted (or jumped). */
  const vaultBlock = (l0: number, l1: number, f: number, top: number, h = 1.1, depth = 0.7) => {
    solid(l0, l1, f, f + depth, top, top + h, 'red', 'red', { tag: 'vault' });
    paint(l0, l1, f - 0.9, f - 0.4, top, top + 0.03, 'red');
  };

  const ac = (l: number, f: number, w: number, d: number, h: number, top: number) => {
    world.add(l - w / 2, top, -(f + d / 2), l + w / 2, top + h, -(f - d / 2), { tag: 'ac' });
    acUnits.push({ x: l, y: top, z: -f, w, h, d });
  };

  const bridge = (l0: number, l1: number, f0: number, f1: number, top: number) => {
    solid(l0, l1, f0, f1, top - 0.7, top, 'trim', 'red', { tag: 'bridge' });
    // red guard stripes along the edges
    paint(l0, l0 + 0.12, f0, f1, top, top + 0.03, 'red');
    paint(l1 - 0.12, l1, f0, f1, top, top + 0.03, 'red');
  };

  // ============================================================ SECTION 1 - MOVEMENT
  const T1 = 40;
  roof(-9, 9, -8, 70, T1);
  // stairwell hut with a red door (visible to the left of the start)
  solid(-9 + PARAPET_T, -5, 12, 18, T1, T1 + 3.2, 'roof', 'facade', { tag: 'hut' });
  paint(-5, -4.96, 13.2, 14.8, T1, T1 + 2.2, 'red', 'red');
  // red crane tower with electrical cabinet (a nod to the zipline/crane silhouettes)
  solid(5.4, 7.0, 33, 34.6, T1, T1 + 1.3, 'red', 'red', { tag: 'cabinet' });
  paint(5.5, 6.9, 33.1, 34.5, T1 + 1.3, T1 + 14, 'red', 'red');
  cables.push({ from: [6.2, T1 + 13.5, -33.8], to: [-60, T1 - 18, -230] });
  ac(-6, 26, 2.2, 1.6, 1.2, T1);
  ac(6.3, 50, 2.4, 1.8, 1.3, T1);
  ac(-6.4, 56, 1.8, 1.6, 1.1, T1);
  // vault block, then slide-duct
  vaultBlock(-2.5, 2.5, 28, T1, 1.0);
  duct(-9, 9, 44, 49, T1);
  flags.push([-8, T1 + PARAPET_H, -66], [8, T1 + PARAPET_H, -66]);

  // short tutorial gap (3 m), landing roof B
  roof(-9, 9, 73, 96, T1);
  ac(-6.5, 90, 2.4, 1.8, 1.3, T1);
  checkpoints.push({
    id: 1, name: 'CHECKPOINT 1', x: 0, y: T1, z: -84, yaw: 0,
    min: [-9, T1, -86], max: [9, T1 + 4, -82],
  });

  // ============================================================ SECTION 2 - ROOFTOP JUMPS
  const TC = 38.5;
  roof(-6, 6, 100.5, 122, TC);
  ac(-3.5, 111, 2.2, 1.6, 1.2, TC);
  const TD = 37.5;
  roof(-2, 10, 127.5, 142, TD);
  // narrow bridge between D and E
  bridge(-1.1, 1.1, 142, 149, TD);
  const TE = 37.5;
  roof(-10, 2, 149, 175, TE);
  ac(-7, 158, 2.2, 1.6, 1.2, TE);
  vaultBlock(-4, 0, 164, TE, 1.05);
  ac(-8.2, 169, 1.6, 1.4, 1.0, TE);
  // red pipe marker rails to guide the eye on the bridge approach
  paint(-1.3, -1.2, 130, 142, TD, TD + 0.6, 'red', 'red');

  // ============================================================ SECTION 3 - SLIDING
  const TF = 36.5;
  roof(-8, 8, 179, 262, TF);
  checkpoints.push({
    id: 2, name: 'CHECKPOINT 2', x: 0, y: TF, z: -185, yaw: 0,
    min: [-8, TF, -187], max: [8, TF + 4, -183],
  });
  duct(-8, 8, 195, 201, TF);
  vaultBlock(-4, 4, 212, TF, 1.15);
  duct(-8, 8, 222, 230, TF);
  duct(-8, 8, 238, 244, TF);
  ac(-6.2, 252, 2.2, 1.6, 1.2, TF);
  ac(6.2, 205, 2.0, 1.6, 1.2, TF);
  flags.push([-7.2, TF + PARAPET_H, -179.5], [7.2, TF + PARAPET_H, -179.5]);

  // ============================================================ SECTION 4 - WALL RUN
  const TG = 36;
  roof(-5, 5, 267, 290, TG, { parapetR: false });
  checkpoints.push({
    id: 3, name: 'CHECKPOINT 3', x: 0, y: TG, z: -270, yaw: 0,
    min: [-5, TG, -272], max: [5, TG + 4, -268],
  });
  const TH = 34.5;
  roof(-8, 8, 306, 345, TH);
  // the long wall beside the gap (right side, runnable)
  solid(5.0, 5.9, 272, 309, 22, TG + 14, 'facade', 'facade', { wallRun: true, tag: 'wallrun' });
  // red run-line on the wall face (x = 5.0, so paint just inside at 4.96)
  paint(4.94, 5.0, 272, 309, TG + 1.0, TG + 2.7, 'red', 'red');
  paint(4.94, 5.0, 272, 309, TG + 4.0, TG + 4.2, 'redDark', 'redDark');
  // red guide strip on the floor along the wall
  paint(3.9, 4.5, 273, 289.5, TG, TG + 0.03, 'red');
  flags.push([4.6, TG + 14, -272]);

  // ============================================================ SECTION 5 - COMBINATION
  // landing / wall exit
  checkpoints.push({
    id: 4, name: 'CHECKPOINT 4', x: 0, y: TH, z: -315, yaw: 0,
    min: [-8, TH, -317], max: [8, TH + 4, -313],
  });
  vaultBlock(-5, 5, 324, TH, 1.1);
  duct(-8, 8, 334, 339, TH);
  const TI = 34;
  roof(-8, 6, 350.5, 372, TI, { parapetL: false });
  ac(2.5, 358, 2.2, 1.6, 1.2, TI);
  // left-hand wall run over a 12 m gap
  solid(-8.9, -8.0, 362, 392, 20, TI + 14, 'facade', 'facade', { wallRun: true, tag: 'wallrun' });
  paint(-8.0, -7.96, 362, 392, TI + 1.0, TI + 2.7, 'red', 'red');
  paint(-8.0, -7.96, 362, 392, TI + 4.0, TI + 4.2, 'redDark', 'redDark');
  paint(-6.4, -5.8, 363, 371.5, TI, TI + 0.03, 'red');
  const TJ = 33;
  roof(-8, 8, 384, 418, TJ, { parapetL: false });
  vaultBlock(-5, 5, 401, TJ, 1.15);
  duct(-8, 8, 408, 412, TJ);
  checkpoints.push({
    id: 5, name: 'CHECKPOINT 5', x: 0, y: 32, z: -428, yaw: 0,
    min: [-8, 32, -430], max: [8, 36, -426],
  });

  // ============================================================ SECTION 6 - FINAL SPRINT
  const TK = 32;
  roof(-8, 8, 422, 438, TK);
  const TL = 31;
  bridge(-1.0, 1.0, 438, 443, TK);
  roof(-3, 8, 443, 459, TL);
  const TM = 30;
  roof(-8, 4, 465, 480, TM);
  const TN = 29;
  roof(-4, 8, 486, 501, TN);
  const TO = 30; // one metre higher: a ledge to hop up or mantle
  roof(-8, 4, 505.5, 521, TO);
  paint(-8 + PARAPET_T, 4 - PARAPET_T, 505.5, 506, TO, TO + 0.03, 'red');
  const TP = 28.5;
  roof(-9, 9, 527.5, 576, TP);
  // finish arch
  const FZ = 554;
  solid(-9 + PARAPET_T, -7.4, FZ, FZ + 0.8, TP, TP + 6, 'red', 'red', { tag: 'finish-post' });
  solid(7.4, 9 - PARAPET_T, FZ, FZ + 0.8, TP, TP + 6, 'red', 'red', { tag: 'finish-post' });
  paint(-9 + PARAPET_T, 9 - PARAPET_T, FZ, FZ + 0.8, TP + 5.2, TP + 6, 'red', 'red');
  paint(-7.4, 7.4, FZ + 0.2, FZ + 1.0, TP, TP + 0.03, 'red');
  paint(-7.4, 7.4, FZ - 1.0, FZ - 0.2, TP, TP + 0.03, 'red');
  flags.push([-8.2, TP + PARAPET_H, -541], [8.2, TP + PARAPET_H, -541]);
  const finish = { min: [-9, TP, -(FZ + 1.2)] as V3, max: [9, TP + 6, -(FZ - 0.4)] as V3 };

  // ============================================================ hints & sections
  const hints: HintZone[] = [
    { fMin: -4, fMax: 22, text: 'WASD to move  ·  hold SHIFT to sprint' },
    { fMin: 14, fMax: 29, text: 'Tap SPACE to jump (hold for more height)' },
    { fMin: 22, fMax: 34, text: 'Press E to vault the red obstacle' },
    { fMin: 34, fMax: 52, text: 'Sprint, then CTRL or C to slide under the duct' },
    { fMin: 54, fMax: 74, text: 'Sprint and jump the gap — jump at the very edge' },
    { fMin: 96, fMax: 125, text: 'Follow the red markers · keep your speed up' },
    { fMin: 188, fMax: 224, text: 'Slide under the red ducts — don\'t stop running' },
    { fMin: 262, fMax: 291, text: 'Run along the red wall, then jump toward it to wall-run' },
    { fMin: 291, fMax: 308, text: 'Hold W · SPACE to leap off the wall' },
    { fMin: 340, fMax: 372, text: 'Sprint · jump · and mantle the ledge if you come up short' },
    { fMin: 374, fMax: 384, text: 'Wall-run again — this time the wall is on your left' },
    { fMin: 416, fMax: 446, text: 'Final sprint — chain your jumps' },
    { fMin: 500, fMax: 524, text: 'Higher ledge ahead: jump, or press E / hold forward to climb' },
    { fMin: 528, fMax: 552, text: 'Cross the red finish line!' },
  ];
  const sections: SectionDef[] = [
    { fMax: 98, name: '1 · MOVEMENT' },
    { fMax: 177, name: '2 · ROOFTOP JUMPS' },
    { fMax: 264, name: '3 · SLIDING' },
    { fMax: 312, name: '4 · WALL RUN' },
    { fMax: 420, name: '5 · COMBINATION' },
    { fMax: 9999, name: '6 · FINAL SPRINT' },
  ];

  return {
    world, solids, decor, acUnits, checkpoints, hints, sections, footprints, flags, cables,
    spawn: { x: 0, y: T1, z: -6, yaw: 0 },
    finish,
    beacon: { x: 0, y: TP, z: -FZ },
    killY: 8,
  };
}
