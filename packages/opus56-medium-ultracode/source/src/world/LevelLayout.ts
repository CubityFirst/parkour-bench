import { Vector3 } from 'three';
import type { ZipLine } from '../player/ParkourSystem';
import type { Box, RampShape } from './CollisionWorld';

/**
 * The course, as plain data. Collision, visuals, checkpoints and the automated
 * route test are all built from this one description, so what you see is always
 * exactly what you can stand on.
 *
 * Axes: north is -Z, east is +X. Sizes are metres.
 */

/** What a solid is. Collision ignores this; the visuals are chosen by it. */
export type SolidKind =
  /** A whole building from the street up. maxY is its roof. */
  | 'building'
  /** Low kerb around a roof edge. */
  | 'parapet'
  /** White concrete housing: stairwells, lift rooms, plinths. */
  | 'housing'
  /** Air conditioning / plant unit. */
  | 'ac'
  /** Low obstacle on the route, meant to be vaulted. */
  | 'vault'
  /** Raised duct with a gap underneath, meant to be slid under. */
  | 'duct'
  /** Tall building whose face is meant to be run along. */
  | 'wallrun'
  /** Narrow walkway between roofs. */
  | 'bridge'
  /** Raised deck reached by climbing. */
  | 'deck'
  /** Legs, posts and frames. */
  | 'post';

export interface Solid extends Box {
  kind: SolidKind;
  name: string;
  /** True for things on the ideal line. These carry the red accents. */
  route: boolean;
  /** For wall-run faces: which side is run along. */
  face?: 'n' | 's' | 'e' | 'w';
}

export interface Ramp extends RampShape {
  name: string;
}

export interface Checkpoint {
  name: string;
  /** Crossing this volume activates the checkpoint. */
  trigger: Box;
  spawn: Vector3;
  yaw: number;
  /** Falling below this height, while it is active, means a respawn. */
  killY: number;
}

export interface HintZone {
  zone: Box;
  /** Key caps to draw, then what they do. */
  keys: string[];
  text: string;
}

/** Pure decoration. The visuals decide how to draw each one. */
export type Decor =
  /** Painted strip at a take-off edge. */
  | { kind: 'launch'; x: number; z: number; width: number; depth: number; y: number; dir: 'n' | 'e' }
  /** Flat painted arrow where the route turns. (x, y, z) is its centre on the roof. */
  | { kind: 'turn'; x: number; y: number; z: number; dir: 'n' | 'e' }
  /** Red door set in a wall. (x, y, z) is the bottom centre of the door. */
  | { kind: 'door'; x: number; y: number; z: number; facing: 'n' | 's' | 'e' | 'w' }
  /** Coloured lip along a climbable ledge. */
  | { kind: 'ledge'; box: Box }
  /** Cable tower. (x, y, z) is the anchor point the cable leaves from. */
  | { kind: 'cableTower'; x: number; y: number; z: number; footY: number }
  /** Finish gate straddling the path. */
  | { kind: 'finish'; x: number; y: number; z: number; width: number; height: number };

export interface LevelLayout {
  solids: Solid[];
  ramps: Ramp[];
  zipLines: ZipLine[];
  checkpoints: Checkpoint[];
  finish: Box;
  hints: HintZone[];
  decor: Decor[];
  start: { position: Vector3; yaw: number };
  /** Street level, far below everything. */
  streetY: number;
}

export const STREET_Y = -95;
const EAST = -Math.PI / 2;
const NORTH = 0;

export function createLevelLayout(): LevelLayout {
  const solids: Solid[] = [];
  const ramps: Ramp[] = [];
  const decor: Decor[] = [];
  const hints: HintZone[] = [];

  const box = (
    kind: SolidKind, name: string,
    x: [number, number], y: [number, number], z: [number, number],
    options: { route?: boolean; face?: Solid['face'] } = {},
  ): void => {
    solids.push({
      kind, name, route: options.route ?? false, face: options.face,
      minX: x[0], maxX: x[1], minY: y[0], maxY: y[1], minZ: z[0], maxZ: z[1],
    });
  };

  /**
   * A rooftop, with kerbs on the listed sides. Kerbs are low enough to run
   * straight over, so they never act as an invisible trap.
   */
  const roof = (name: string, x: [number, number], z: [number, number], top: number, kerbs: string): void => {
    box('building', name, x, [STREET_Y, top], z);
    const t = 0.4;
    const y: [number, number] = [top, top + 0.32];
    if (kerbs.includes('w')) box('parapet', name, [x[0], x[0] + t], y, z);
    if (kerbs.includes('e')) box('parapet', name, [x[1] - t, x[1]], y, z);
    const inner: [number, number] = [x[0] + (kerbs.includes('w') ? t : 0), x[1] - (kerbs.includes('e') ? t : 0)];
    if (kerbs.includes('n')) box('parapet', name, inner, y, [z[0], z[0] + t]);
    if (kerbs.includes('s')) box('parapet', name, inner, y, [z[1] - t, z[1]]);
  };

  const hint = (x: [number, number], z: [number, number], y: number, keys: string[], text: string): void => {
    hints.push({ zone: { minX: x[0], maxX: x[1], minY: y - 1, maxY: y + 6, minZ: z[0], maxZ: z[1] }, keys, text });
  };

  // ------------------------------------------- 1. Movement tutorial (north)
  roof('Start', [-11, 11], [-22, 33], 0, 'wes');
  box('housing', 'Stairwell', [-3.5, 3.5], [0, 3.2], [28.6, 32.6]);
  decor.push({ kind: 'door', x: 0, y: 0, z: 28.6, facing: 'n' });
  box('ac', 'AC', [-10, -6.6], [0, 1.7], [21, 24.4]);
  box('ac', 'AC', [6.4, 9.8], [0, 1.7], [15, 18.2]);
  box('housing', 'Lift room', [-10.6, -5], [0, 2.8], [5, 10]);
  box('vault', 'First vault', [-3.6, 3.6], [0, 0.95], [7.4, 8.3], { route: true });
  box('ac', 'AC', [5.6, 9.8], [0, 1.9], [6, 9.4]);
  // The first duct spans the roof: a riser at each side, a gap underneath.
  box('housing', 'Duct riser', [-10.6, -5.2], [0, 3], [-8, -4.4]);
  box('housing', 'Duct riser', [5.2, 10.6], [0, 3], [-8, -4.4]);
  box('duct', 'First slide', [-5.2, 5.2], [1.12, 2.7], [-7.3, -5.1], { route: true });
  decor.push({ kind: 'launch', x: 0, z: -21, width: 5, depth: 2, y: 0, dir: 'n' });
  hint([-11, 11], [15, 28.6], 0, ['W', 'A', 'S', 'D'], 'Move');
  hint([-11, 11], [8.4, 15], 0, ['E'], 'Vault the red box');
  hint([-11, 11], [-5, 7], 0, ['C'], 'Hold while running to slide');
  hint([-11, 11], [-22, -8], 0, ['Space'], 'Jump the gap');

  roof('One', [-8, 8], [-45.6, -25.4], 0, 'we');
  box('ac', 'AC', [-7, -3.6], [0, 1.7], [-38, -34.6]);
  box('housing', 'Vent stack', [4.4, 7.4], [0, 2.2], [-42, -38.6]);
  decor.push({ kind: 'launch', x: 0.5, z: -44.6, width: 5, depth: 2, y: 0, dir: 'n' });
  hint([-8, 8], [-45.6, -25.4], 0, ['Shift'], 'Hold to sprint. Speed is distance');

  // --------------------------------------------------- 2. Rooftop jumps (north)
  roof('Two', [-9, 9], [-70, -49.6], 0, 'we');
  box('ac', 'AC', [-8, -4.4], [0, 1.6], [-64, -60.4]);
  box('housing', 'Vent stack', [5, 8], [0, 2.4], [-61, -57]);
  decor.push({ kind: 'launch', x: 1.5, z: -69, width: 5, depth: 2, y: 0, dir: 'n' });

  roof('Three', [-6, 10], [-93, -74.8], -1.2, 'we');
  box('ac', 'AC', [5.5, 9], [-1.2, 0.5], [-88, -84.6]);
  box('housing', 'Vent stack', [-5.4, -2.4], [-1.2, 1.4], [-91, -86]);
  // A narrow walkway takes the place of the third jump.
  box('bridge', 'Walkway', [1, 2.6], [-1.55, -1.2], [-106, -93], { route: true });

  roof('Four', [-7, 11], [-127, -106], -1.2, 'we');
  box('ac', 'AC', [-6, -2.6], [-1.2, 0.5], [-116, -112.4]);
  box('ac', 'AC', [6.6, 10], [-1.2, 0.5], [-122, -118.4]);
  ramps.push({
    name: 'Kicker', axis: 'z', dir: -1,
    minX: 0.2, maxX: 3.8, minY: -1.2, maxY: 0.2, minZ: -126.6, maxZ: -121.4,
  });
  hint([-7, 11], [-121.4, -108], -1.2, ['Space'], 'Jump off the top of the ramp');

  roof('Five', [-8, 16], [-160, -133.8], 0, 'wn');
  box('housing', 'Lift room', [-7, -1], [0, 3.4], [-158, -151]);
  decor.push({ kind: 'door', x: -1, y: 0, z: -154.5, facing: 'e' });
  box('ac', 'AC', [-6.6, -3], [0, 1.7], [-143, -139.4]);

  // ---------------------------------------------- 3. Sliding challenge (east)
  // Its roof is one storey up: the way on is a climb.
  const f = 2.3;
  roof('Plant room', [16, 74], [-160, -134], f, 'ns');
  decor.push({ kind: 'ledge', box: { minX: 15.84, maxX: 16.5, minY: f - 0.34, maxY: f + 0.015, minZ: -151, maxZ: -143 } });
  decor.push({ kind: 'turn', x: 2.6, y: 0, z: -144.5, dir: 'e' });
  hint([-8, 16], [-160, -133.8], 0, ['Space'], 'Jump at the red ledge to climb');

  const barrier = (name: string, x: [number, number], open: [number, number]): void => {
    box('housing', name, x, [f, f + 3.2], [-159.6, open[0]]);
    box('housing', name, x, [f, f + 3.2], [open[1], -134.4]);
    box('duct', name, [x[0] + 0.3, x[1] - 0.3], [f + 1.12, f + 2.9], open, { route: true });
  };
  barrier('Low duct A', [27, 29.4], [-151, -144]);
  box('ac', 'AC', [33, 36.4], [f, f + 1.7], [-157, -153.6]);
  box('ac', 'AC', [34, 37.4], [f, f + 1.7], [-139.5, -136]);
  barrier('Low duct B', [40.6, 43.4], [-148.5, -141.5]);
  box('ac', 'AC', [47, 50.4], [f, f + 1.7], [-156, -152.6]);
  barrier('Long duct', [54, 58.4], [-150, -143]);
  hint([17, 27], [-160, -134], f, ['C'], 'Slide under the ducts, stay fast');

  // ------------------------------------------------------- 4. Wall run (east)
  box('housing', 'Vent stack', [67.5, 70.5], [f, f + 2.4], [-158, -153]);
  box('wallrun', 'Red wall', [73.8, 90.2], [STREET_Y, f + 8], [-160, -146.6], { route: true, face: 's' });
  decor.push({ kind: 'launch', x: 73, z: -145.6, width: 1.9, depth: 2, y: f, dir: 'e' });
  hint([59, 80], [-160, -134], f, ['Space'], 'Jump along the red wall, hold W to run it. Space again to leap off');

  const g = 1.2;
  roof('Seven', [91.4, 117], [-160, -134], g, 'es');
  box('ac', 'AC', [111, 114.6], [g, g + 1.7], [-142, -138.4]);
  box('housing', 'Lift room', [92.4, 98], [g, g + 3.2], [-158.6, -152]);
  decor.push({ kind: 'door', x: 98, y: g, z: -155, facing: 'e' });

  decor.push({ kind: 'turn', x: 105, y: g, z: -146, dir: 'n' });

  // --------------------------------------------- 5. Parkour combination (north)
  decor.push({ kind: 'launch', x: 106.5, z: -159, width: 5, depth: 2, y: g, dir: 'n' });
  const h = 0.4;
  roof('Eight', [98, 118], [-187, -166], h, 'we');
  box('vault', 'Combo vault', [101.8, 112], [h, h + 1.05], [-174.6, -173.6], { route: true });
  box('ac', 'AC', [98.6, 101.8], [h, h + 1.8], [-175.8, -172.4]);
  box('housing', 'Vent stack', [112, 117.4], [h, h + 2.8], [-176, -171.6]);
  decor.push({ kind: 'launch', x: 108.4, z: -186, width: 1.9, depth: 2, y: h, dir: 'n' });
  box('wallrun', 'Right wall', [109.4, 121], [STREET_Y, h + 8], [-200.5, -188.4], { route: true, face: 'w' });
  box('wallrun', 'Left wall', [92, 104.9], [STREET_Y, h + 8.6], [-216, -197], { route: true, face: 'e' });
  hint([98, 118], [-172, -165], h, ['E'], 'Vault');
  hint([98, 118], [-192, -175], h, ['Space'], 'Run the right wall, look left, then leap across');

  const i = -0.8;
  roof('Nine', [97, 117], [-246, -217.2], i, 'we');
  box('housing', 'Duct riser', [97.4, 101.6], [i, i + 3], [-230.6, -227]);
  box('housing', 'Duct riser', [111, 116.6], [i, i + 3], [-230.6, -227]);
  box('duct', 'Combo slide', [101.6, 111], [i + 1.12, i + 2.7], [-230, -227.6], { route: true });
  const tower = i + 2.3;
  box('deck', 'Cable deck', [102, 112], [i, tower], [-245.6, -239], { route: true });
  decor.push({ kind: 'ledge', box: { minX: 102, maxX: 112, minY: tower - 0.34, maxY: tower + 0.015, minZ: -239.5, maxZ: -238.84 } });
  hint([97, 117], [-238.9, -231], i, ['Space'], 'Climb the red ledge');
  hint([97, 117], [-246, -239], tower, ['Space'], 'Jump to grab the cable');

  const k = -13;
  const cable: ZipLine = {
    start: new Vector3(107, tower + 3.25, -241.6),
    end: new Vector3(98, k + 3.1, -318),
  };
  decor.push({ kind: 'cableTower', x: cable.start.x, y: cable.start.y, z: cable.start.z, footY: tower });
  decor.push({ kind: 'cableTower', x: cable.end.x, y: cable.end.y, z: cable.end.z, footY: k });

  // ----------------------------------------------------- 6. Final sprint (north)
  roof('Ten', [88, 108], [-342, -308], k, 'wes');
  box('ac', 'AC', [89, 92.4], [k, k + 1.7], [-330, -326.6]);
  box('housing', 'Vent stack', [103.6, 107], [k, k + 2.6], [-336, -331]);
  decor.push({ kind: 'launch', x: 98, z: -341, width: 5, depth: 2, y: k, dir: 'n' });

  roof('Eleven', [89, 105], [-366, -348], k - 1, 'we');
  box('vault', 'Last vault', [93.6, 101.4], [k - 1, k - 0.05], [-357.4, -356.5], { route: true });
  box('ac', 'AC', [89.6, 93.4], [k - 1, k + 0.8], [-358.6, -355]);
  decor.push({ kind: 'launch', x: 97, z: -365, width: 5, depth: 2, y: k - 1, dir: 'n' });

  roof('Twelve', [87, 106], [-392, -371.6], k - 2, 'we');
  box('ac', 'AC', [101, 104.6], [k - 2, k - 0.3], [-381, -377.4]);
  ramps.push({
    name: 'Last kicker', axis: 'z', dir: -1,
    minX: 95, maxX: 98.8, minY: k - 2, maxY: k - 0.6, minZ: -391.6, maxZ: -386.4,
  });

  const m = k - 1.8;
  roof('Thirteen', [86, 108], [-428, -399], m, 'we');
  box('housing', 'Duct riser', [86.4, 92], [m, m + 3], [-416.6, -413]);
  box('housing', 'Duct riser', [102, 107.6], [m, m + 3], [-416.6, -413]);
  box('duct', 'Last slide', [92, 102], [m + 1.12, m + 2.7], [-416, -413.6], { route: true });
  decor.push({ kind: 'launch', x: 97, z: -427, width: 5, depth: 2, y: m, dir: 'n' });

  const n = k - 2.8;
  roof('Finish', [83, 111], [-482, -433.8], n, 'wen');
  box('ac', 'AC', [84, 87.6], [n, n + 1.7], [-446, -442.4]);
  box('ac', 'AC', [106, 109.6], [n, n + 1.7], [-454, -450.4]);
  box('housing', 'Lift room', [91, 103], [n, n + 3.6], [-480, -474]);
  decor.push({ kind: 'door', x: 97, y: n, z: -474, facing: 's' });
  decor.push({ kind: 'finish', x: 97, y: n, z: -462, width: 10, height: 5.5 });
  hint([87, 106], [-385, -372], k - 2, ['Shift'], 'Last ramp. Everything you have');

  // Legs of the gantries and the finish gate. The decor draws them; these only
  // make them solid.
  const legs = (name: string, centres: [number, number], half: number, bottom: number, height: number, z: number): void => {
    for (const x of centres) box('post', name, [x - half, x + half], [bottom, bottom + height], [z - half, z + half]);
  };
  legs('Cable gantry', [104.85, 109.15], 0.41, tower, 4.37, cable.start.z);
  legs('Cable gantry', [95.85, 100.15], 0.41, k, 4.22, cable.end.z);
  legs('Finish gate', [92, 102], 0.3, n, 5.5, -462);

  const volume = (x: [number, number], y: number, z: [number, number]): Box => ({
    minX: x[0], maxX: x[1], minY: y - 1, maxY: y + 9, minZ: z[0], maxZ: z[1],
  });
  const checkpoints: Checkpoint[] = [
    { name: 'Rooftops', trigger: volume([-8, 8], 0, [-32, -25.4]), spawn: new Vector3(0.5, 0, -28), yaw: NORTH, killY: -13 },
    { name: 'The climb', trigger: volume([-8, 16], 0, [-150, -135]), spawn: new Vector3(4, 0, -147), yaw: EAST, killY: -13 },
    { name: 'Red wall', trigger: volume([59.5, 66], f, [-160, -134]), spawn: new Vector3(62, f, -145.6), yaw: EAST, killY: -11 },
    { name: 'Crosswind', trigger: volume([91.4, 110], g, [-160, -134]), spawn: new Vector3(106.5, g, -147), yaw: NORTH, killY: -12 },
    { name: 'The cable', trigger: volume([97, 117], i, [-226, -217.2]), spawn: new Vector3(106.5, i, -221), yaw: NORTH, killY: -26 },
    { name: 'Final sprint', trigger: volume([88, 108], k, [-342, -308]), spawn: new Vector3(98, k, -322), yaw: NORTH, killY: k - 13 },
  ];

  return {
    solids, ramps, zipLines: [cable], checkpoints, hints, decor,
    finish: volume([83, 111], n, [-473, -462]),
    start: { position: new Vector3(0, 0, 26), yaw: NORTH },
    streetY: STREET_Y,
  };
}
