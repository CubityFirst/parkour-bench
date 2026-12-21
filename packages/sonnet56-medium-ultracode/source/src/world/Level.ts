/**
 * The course, "Signal Run": six rooftop sections heading towards -Z.
 * Distances are chosen against player/tuning.ts: a sprint jump covers about
 * 6 m flat, so ordinary gaps are 3-5.5 m and only the wall-run and cable gaps
 * (12 m and more) need their moves.
 */
import type { BoxKind, Checkpoint, Decor, HintZone, LevelBox, LevelData, Springboard, Vec3, Zipline } from '../types';

const DEPTH = -80;

export function createLevel(): LevelData {
  const boxes: LevelBox[] = [];
  const decor: Decor[] = [];
  const springboards: Springboard[] = [];
  const ziplines: Zipline[] = [];
  const checkpoints: Checkpoint[] = [];
  const hints: HintZone[] = [];

  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, kind: BoxKind, extra: Partial<LevelBox> = {}) => {
    boxes.push({ min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)], kind, ...extra });
  };

  /** A building whose roof spans z0 (near) to z1 (far), with side parapets. */
  const roof = (cx: number, width: number, z0: number, z1: number, top: number, kind: BoxKind = 'tower') => {
    const half = width / 2;
    box(cx - half, DEPTH, z0, cx + half, top, z1, kind);
    for (const side of [-1, 1]) {
      const edge = cx + side * half;
      box(edge - side * 0.4, top, z0, edge, top + 0.22, z1, 'parapet', { solid: false });
    }
  };

  /** Red strip on the take-off edge and a chevron leading to it. */
  const takeoff = (cx: number, edgeZ: number, top: number, width = 6) => {
    decor.push({ type: 'paint', pos: [cx, top, edgeZ + 0.5], width, depth: 0.7 });
    decor.push({ type: 'chevron', pos: [cx, top, edgeZ + 3.6], rotY: 0 });
  };

  /**
   * Full-width red duct to slide under, with a screen above so it cannot be
   * climbed and a riser past each roof edge so it cannot be swung around.
   */
  const slideDuct = (cx: number, width: number, z: number, depth: number, top: number) => {
    const half = width / 2;
    const out = half + 2.5;
    box(cx - out, top + 1.15, z, cx + out, top + 2.3, z - depth, 'duct');
    box(cx - out, top + 2.3, z - 0.15, cx + out, top + 4.3, z - depth + 0.15, 'metal');
    for (const side of [-1, 1]) {
      box(cx + side * out, top - 3, z, cx + side * (half - 0.5), top + 4.3, z - depth, 'metal');
    }
    decor.push({ type: 'paint', pos: [cx, top, z + 1.4], width: 3, depth: 0.35 });
  };

  /** Full-width waist-high barrier for vaulting (or jumping). */
  const vaultBar = (cx: number, width: number, z: number, top: number, height = 1.0, depth = 0.7) => {
    box(cx - width / 2, top, z, cx + width / 2, top + height, z - depth, 'red');
  };

  const ac = (x: number, z: number, top: number, w = 2.6, h = 1.5, d = 2.2) => {
    box(x - w / 2, top, z + d / 2, x + w / 2, top + h, z - d / 2, 'ac');
  };

  const checkpoint = (label: string, cx: number, width: number, z: number, top: number, spawnX = cx) => {
    checkpoints.push({
      id: checkpoints.length,
      label,
      min: [cx - width / 2, top - 0.5, z - 5],
      max: [cx + width / 2, top + 6, z],
      spawn: [spawnX, top, z - 1.5],
      yaw: 0,
    });
  };

  const hint = (cx: number, z0: number, z1: number, top: number, text: string) => {
    hints.push({ min: [cx - 14, top - 1, z1], max: [cx + 14, top + 5, z0], text });
  };

  /** Steel guard rail along a roof edge (solid, see decorColliders). */
  const rail = (x: number, top: number, z0: number, z1: number) => {
    decor.push({ type: 'railing', from: [x, top, z0], to: [x, top, z1] });
  };

  // ------------------------------------------------ 1. Movement tutorial
  roof(0, 20, 12, -60, 12);
  box(-10, 12, 12, 10, 13.1, 11.4, 'white');
  decor.push({ type: 'door', pos: [-4, 12, 11.38], rotY: Math.PI });
  decor.push({ type: 'mast', pos: [-7.2, 12, -6], height: 9 });
  decor.push({ type: 'grate', pos: [2.5, 12, -3], width: 3, depth: 3 });
  decor.push({ type: 'chevron', pos: [0, 12, -8], rotY: 0 });
  for (const x of [-9.7, 9.7]) rail(x, 12, 11.3, -18);
  ac(8, -8, 12);
  ac(8, -11.5, 12);
  vaultBar(0, 20, -20, 12, 0.9, 0.6);
  slideDuct(0, 20, -36, 1.4, 12);
  ac(-8, -46, 12, 3, 1.8, 3);
  decor.push({ type: 'waterTank', pos: [7.5, 12, -48], radius: 1.7, height: 3.4 });
  decor.push({ type: 'vents', pos: [-6, 12, -28], count: 5, spread: 2 });
  takeoff(0, -60, 12);
  hint(0, 12, -14, 12, '[W A S D] move   [Shift] sprint   Mouse look');
  hint(0, -14, -24, 12, '[E] vault the red barrier, or [Space] to jump it');
  hint(0, -28, -37, 12, 'Sprint, then hold [C] or [Ctrl] to slide under the duct');
  hint(0, -48, -60, 12, 'Sprint and press [Space] at the red edge. Hold for height');

  // ------------------------------------------------ 2. Rooftop jumps
  checkpoint('ROOFTOP JUMPS', 0, 18, -64, 12);
  roof(0, 18, -63.5, -90, 12);
  ac(-6.5, -78, 12);
  decor.push({ type: 'billboard', pos: [-7, 15.6, -86], width: 4, height: 2.4, rotY: 0.5, title: 'HALCYON', subtitle: 'air you can trust', palette: 'blue' });
  takeoff(1, -90, 12);

  roof(4, 18, -94, -118, 10.8, 'glass');
  decor.push({ type: 'flag', pos: [-4, 10.8, -96], height: 3.4, color: 'orange' });
  decor.push({ type: 'vents', pos: [10, 10.8, -108], count: 4, spread: 1.6 });
  ac(-2.5, -108, 10.8);
  takeoff(5, -118, 10.8);

  roof(7, 16, -122.5, -143, 11.8);
  decor.push({ type: 'antenna', pos: [13.5, 11.8, -126], height: 8 });
  ac(2, -131, 11.8, 2, 1.2, 2);
  // Kicker ramp up to the taller roof.
  springboards.push({ min: [6, 11.8, -142.6], max: [11, 12.8, -138.4], rotY: 0 });
  decor.push({ type: 'chevron', pos: [8.5, 11.8, -135], rotY: 0 });
  hint(7, -128, -143, 11.8, 'Red ramps launch you: press [Space] on the ramp');

  roof(9, 16, -148, -170, 14.4);
  decor.push({ type: 'flag', pos: [2.5, 14.4, -150], height: 3.6, color: 'red' });
  ac(15, -160, 14.4);
  takeoff(9.5, -170, 14.4);
  hint(9, -148, -150, 14.4, 'Just short of a ledge? Keep holding [W] to pull yourself up');

  // ------------------------------------------------ 3. Sliding challenge
  roof(10, 16, -174, -228.5, 13);
  checkpoint('LOW CLEARANCE', 10, 16, -175, 13);
  slideDuct(10, 16, -186, 1.6, 13);
  slideDuct(10, 16, -197, 1.2, 13);
  slideDuct(10, 16, -207, 5, 13);
  decor.push({ type: 'pipe', from: [2.4, 17.6, -178], to: [2.4, 17.6, -214], radius: 0.28, color: 'red' });
  decor.push({ type: 'pipe', from: [17.6, 14, -180], to: [17.6, 14, -214], radius: 0.4, color: 'grey' });
  hint(10, -176, -212, 13, 'Stay fast: [C] slide. Jump out of a slide with [Space]');

  // ------------------------------------------------ 4. Wall run
  checkpoint('WALL RUN', 10, 16, -213, 13, 13.4);
  box(15, DEPTH, -221, 18, 20.5, -247, 'concrete');
  box(14.6, 9, -222, 15, 19, -246, 'red', { wallRun: true });
  takeoff(13.4, -228.5, 13, 2.4);
  hint(10, -214, -231, 13, 'Sprint beside the red wall, jump, hold [W]. [Space] leaps off');
  decor.push({ type: 'billboard', pos: [-2, 18, -244], width: 7, height: 4, rotY: 0.6, title: 'NIMBUS', subtitle: 'courier cloud', palette: 'orange' });

  roof(9, 18, -242, -268, 12);
  checkpoint('THE CIRCUIT', 9, 18, -247, 12, 11);

  // ------------------------------------------------ 5. Combination
  vaultBar(9, 18, -257, 12, 1.05);
  takeoff(8, -268, 12);

  roof(6, 16, -272, -292.5, 12, 'glass');
  vaultBar(6, 16, -279, 12, 1.05);
  // Left-hand wall across the gap.
  box(-1, DEPTH, -285, 1.4, 19.5, -310, 'concrete');
  box(1.4, 8, -286, 1.8, 18, -309, 'red', { wallRun: true });
  takeoff(3, -292.5, 12, 2.4);
  hint(6, -280, -295, 12, 'Wall on your left: jump alongside it');

  roof(5, 16, -306, -342, 11);
  slideDuct(5, 16, -318, 1.6, 11);
  vaultBar(5, 16, -329, 11, 1.1, 1.2);
  box(3, 11, -337, 7, 12.4, -342, 'red');
  decor.push({ type: 'chevron', pos: [5, 11, -334], rotY: 0 });
  decor.push({ type: 'pipe', from: [-2.6, 11.4, -310], to: [-2.6, 11.4, -340], radius: 0.35, color: 'red' });
  hint(5, -331, -340, 11, 'Hop the red unit and grab the ledge above');

  roof(4, 14, -342, -370, 14);
  checkpoint('THE LONG CABLE', 4, 14, -344, 14);
  // Funnel to the cable gantry.
  box(-3, 14, -367.6, 2.4, 18.2, -370, 'white');
  box(5.6, 14, -367.6, 11, 18.2, -370, 'white');
  box(2.4, 17.4, -367.9, 5.6, 17.8, -368.5, 'red', { solid: false });
  ziplines.push({ from: [4, 16.6, -367], to: [4, 11.5, -410] });
  // Gantry posts for the cable's two ends, standing clear of the run line.
  for (const [z, floor, top] of [[-366.1, 14, 16.96], [-410.9, 9, 11.64]]) {
    for (const x of [1.6, 6.4]) box(x - 0.12, floor, z + 0.12, x + 0.12, top, z - 0.12, 'metal');
  }
  decor.push({ type: 'chevron', pos: [4, 14, -361], rotY: 0 });
  decor.push({ type: 'flag', pos: [-2, 18.2, -369], height: 2.6, color: 'orange' });
  decor.push({ type: 'flag', pos: [10, 18.2, -369], height: 2.6, color: 'orange' });
  hint(4, -350, -368, 14, 'Run into the cable to ride it. [Space] lets go');

  // ------------------------------------------------ 6. Final sprint
  roof(4, 14, -404, -428, 9);
  checkpoint('FINAL SPRINT', 4, 14, -406, 9);
  decor.push({ type: 'billboard', pos: [-7, 12, -420], width: 6, height: 3.4, rotY: 0.7, title: 'OSPREY', subtitle: 'run light', palette: 'red' });
  takeoff(4, -428, 9);
  hint(4, -406, -427, 9, 'Final sprint!');

  roof(2, 14, -432.5, -455, 9, 'glass');
  vaultBar(2, 14, -444, 9, 0.9);
  takeoff(2, -455, 9);

  roof(3, 14, -460, -482, 8);
  slideDuct(3, 14, -470, 1.2, 8);
  takeoff(3, -482, 8);
  // Narrow footbridge: a slower, safe way across for anyone who misses the jump line.
  box(-2.8, 7.8, -481.6, -1.4, 8.2, -487.4, 'white');

  roof(5, 16, -487, -510, 8.4);
  vaultBar(5, 16, -498, 8.4, 0.9);
  takeoff(5, -510, 8.4);

  roof(2, 14, -514.5, -538, 7.6, 'glass');
  slideDuct(2, 14, -525, 1.2, 7.6);
  takeoff(2, -538, 7.6);

  roof(3, 18, -542.5, -587, 8);
  for (const x of [-5.7, 11.7]) rail(x, 8, -544, -568);
  decor.push({ type: 'beacon', pos: [-3, 8, -571], height: 26 });
  decor.push({ type: 'beacon', pos: [9, 8, -571], height: 26 });
  decor.push({ type: 'paint', pos: [3, 8, -571], width: 12, depth: 1.2 });
  box(-3, 13, -570.8, 9, 13.8, -571.2, 'red', { solid: false });
  box(-6, 8, -585, 12, 13.6, -587, 'white');
  decor.push({ type: 'door', pos: [3, 8, -584.98], rotY: 0 });
  decor.push({ type: 'mast', pos: [10, 8, -581], height: 12 });

  return {
    name: 'Signal Run',
    boxes,
    decor,
    springboards,
    ziplines,
    checkpoints,
    hints,
    finish: { min: [-6, 7.5, -585], max: [12, 20, -571] },
    start: { pos: [0 as number, 12, 6] as Vec3, yaw: 0 },
    killY: -3,
  };
}
