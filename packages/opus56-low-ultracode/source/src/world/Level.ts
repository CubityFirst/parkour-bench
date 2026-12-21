import { Vector3 } from 'three';
import type { Aabb, Solid } from './CollisionWorld.ts';

/**
 * The course as pure data: no meshes and no DOM, so the same description feeds
 * collision, rendering and the headless route test.
 *
 * Axes: the run starts heading -Z ("north"), turns to +X ("east") for the duct
 * and wall-run roofs, then back to -Z for the descent to the finish.
 */
export type Look =
  | 'building' | 'runwall' | 'parapet' | 'rail' | 'duct' | 'redDuct' | 'ac' | 'redAc'
  | 'pipe' | 'redPipe' | 'hut' | 'board' | 'bridge' | 'ledge' | 'post' | 'tank' | 'skylight';

export interface LevelSolid extends Solid { look: Look }

export type Decor =
  | { kind: 'strip'; box: Aabb }
  | { kind: 'wedge'; box: Aabb; axis: 'x' | 'z'; sign: 1 | -1 }
  | { kind: 'door'; at: Vector3; yaw: number }
  | { kind: 'arrow'; at: Vector3; yaw: number }
  | { kind: 'flag'; at: Vector3; height: number }
  | { kind: 'wallPanel'; at: Vector3; length: number; yaw: number }
  | { kind: 'gantry'; at: Vector3; height: number }
  | { kind: 'gate'; at: Vector3; width: number }
  | { kind: 'mast'; at: Vector3; height: number };

export interface Cable { from: Vector3; to: Vector3; dir: Vector3; length: number }

export interface Checkpoint {
  name: string;
  spawn: Vector3;
  yaw: number;
  trigger: Aabb;
  /** Falling below this height counts as a fall while this checkpoint is active. */
  killY: number;
}

export interface Hint { zone: Aabb; keys: string[]; text: string }

export interface LevelData {
  solids: LevelSolid[];
  decor: Decor[];
  cables: Cable[];
  checkpoints: Checkpoint[];
  hints: Hint[];
  finish: Aabb;
  /** Key traversal points in order; the guide highlight fades in around the next one. */
  route: Vector3[];
}

export const STREET_Y = -72;
export const NORTH = 0;
export const EAST = -Math.PI / 2;
const DUCT_CLEARANCE = 1.15;

type Range = [number, number];
type Edge = 'n' | 's' | 'e' | 'w';

const aabb = (x: Range, y: Range, z: Range): Aabb => ({
  minX: Math.min(...x), maxX: Math.max(...x),
  minY: Math.min(...y), maxY: Math.max(...y),
  minZ: Math.min(...z), maxZ: Math.max(...z),
});
const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

export function createLevel(): LevelData {
  const solids: LevelSolid[] = [];
  const decor: Decor[] = [];
  const cables: Cable[] = [];
  const checkpoints: Checkpoint[] = [];
  const hints: Hint[] = [];

  const add = (look: Look, x: Range, y: Range, z: Range, extra: Partial<Solid> = {}): void => {
    solids.push({ look, ...aabb(x, y, z), ...extra });
  };

  /** A building whose roof is at `y`, with parapets along the listed edges. */
  const roof = (x: Range, z: Range, y: number, edges: Edge[], bottom = STREET_Y): void => {
    add('building', x, [bottom, y], z);
    const b = aabb(x, [y, y + 0.9], z);
    const t = 0.35;
    const side = { noGrab: true };
    if (edges.includes('w')) add('parapet', [b.minX, b.minX + t], [y, y + 0.9], z, side);
    if (edges.includes('e')) add('parapet', [b.maxX - t, b.maxX], [y, y + 0.9], z, side);
    if (edges.includes('n')) add('parapet', x, [y, y + 0.9], [b.minZ, b.minZ + t], side);
    if (edges.includes('s')) add('parapet', x, [y, y + 0.9], [b.maxZ - t, b.maxZ], side);
  };

  /** Red painted take-off line on a roof edge. */
  const strip = (x: Range, y: number, z: Range): void => {
    decor.push({ kind: 'strip', box: aabb(x, [y, y + 0.02], z) });
  };

  /** Springboard: shallow collision steps drawn as one smooth red wedge. */
  const board = (cx: number, y: number, zStart: number): void => {
    const length = 3.2;
    const rise = 0.6;
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      add('board', [cx - 1.5, cx + 1.5], [y, y + (rise * (i + 1)) / steps],
        [zStart - (length * i) / steps, zStart - (length * (i + 1)) / steps], { launch: 1.32, noGrab: true });
    }
    decor.push({
      kind: 'wedge', axis: 'z', sign: -1,
      box: aabb([cx - 1.5, cx + 1.5], [y, y + rise], [zStart, zStart - length]),
    });
  };

  const checkpoint = (
    name: string, spawn: Vector3, yaw: number, x: Range, z: Range, killY = spawn.y - 11,
  ): void => {
    checkpoints.push({ name, spawn, yaw, killY, trigger: aabb(x, [spawn.y - 1, spawn.y + 7], z) });
  };

  const hint = (keys: string[], text: string, x: Range, y: number, z: Range): void => {
    hints.push({ keys, text, zone: aabb(x, [y - 1, y + 6], z) });
  };

  // ------------------------------------------------- 1. Warm-up: run, jump, slide
  roof([-12, 12], [12, -50], 0, ['e', 'w', 's']);
  checkpoint('Start', v(0, 0, 5), NORTH, [-12, 12], [12, 0]);
  add('hut', [-11, -4], [0, 3.4], [11.6, 7.5]);
  decor.push({ kind: 'door', at: v(-7.5, 0, 7.5), yaw: 0 });
  add('ac', [7, 9.4], [0, 1.5], [6, 3]);
  add('ac', [7, 9.4], [0, 1.5], [1.5, -1.5]);
  add('tank', [-10.6, -7.4], [0, 3.6], [-3, -6.2]);
  add('skylight', [6.5, 10.5], [0, 0.4], [-20, -25]);
  add('skylight', [-10.5, -6.5], [0, 0.4], [-20, -25]);
  hint(['W', 'A', 'S', 'D'], 'Move   -   hold SHIFT to sprint', [-12, 12], 0, [12, -5]);
  add('redPipe', [-6, 6], [0, 0.7], [-15, -15.7]);
  hint(['SPACE'], 'Jump   -   hold longer to go higher', [-12, 12], 0, [-5, -16]);
  add('redDuct', [-11.65, 11.65], [DUCT_CLEARANCE, 2.5], [-32, -33.8], { noGrab: true });
  hint(['C', 'CTRL'], 'Slide under the duct', [-12, 12], 0, [-20, -34]);
  add('ac', [8, 10.6], [0, 1.3], [-39, -42]);
  add('ac', [-10.6, -8], [0, 1.3], [-39, -42]);
  strip([-3, 3], 0, [-49, -50]);
  decor.push({ kind: 'arrow', at: v(0, 0.03, -44), yaw: NORTH });
  hint(['SPACE'], 'Jump the gap', [-12, 12], 0, [-38, -50]);

  roof([-9, 9], [-53.8, -84], -0.5, ['e', 'w']);
  add('redAc', [-3.4, 3.4], [-0.5, 0.6], [-67, -68.4]);
  add('ac', [-8.4, -3.9], [-0.5, 1.3], [-66.6, -68.8]);
  add('ac', [3.9, 8.4], [-0.5, 1.3], [-66.6, -68.8]);
  hint(['E'], 'Vault the red unit', [-9, 9], -0.5, [-54, -68]);
  strip([-3, 3], -0.5, [-83, -84]);
  checkpoint('Warmed up', v(0, -0.5, -73), NORTH, [-9, 9], [-71.5, -76]);

  // ------------------------------------------------------------ 2. Rooftop jumps
  roof([-8, 6], [-89, -109], -1.5, ['w', 'e']);
  hint(['SHIFT', 'SPACE'], 'Sprint, then jump from the red line', [-9, 9], -0.5, [-71, -84]);
  add('ac', [-7, -4.4], [-1.5, -0.2], [-94, -97]);
  add('hut', [2.4, 5.5], [-1.5, 1.2], [-91.5, -95]);
  decor.push({ kind: 'door', at: v(3.9, -1.5, -91.5), yaw: Math.PI });
  strip([-2, 4], -1.5, [-108, -109]);

  roof([-3, 11], [-115, -136], -1, ['w', 'e']);
  add('pipe', [7.2, 7.8], [-1, 0.2], [-117, -131]);
  add('skylight', [-1.9, 0.7], [-1, -0.6], [-126, -131]);
  board(4, -1, -132.8);
  decor.push({ kind: 'arrow', at: v(4, -0.97, -127), yaw: NORTH });
  hint(['SPACE'], 'Jump off the springboard for extra height', [-3, 11], -1, [-118, -136]);

  roof([-9, 14], [-143.6, -176], 1, ['w', 'n']);
  add('parapet', [13.65, 14], [1, 1.9], [-143.6, -160], { noGrab: true });
  add('parapet', [13.65, 14], [1, 1.9], [-168, -176], { noGrab: true });
  add('hut', [-8, -1], [1, 5], [-168, -175]);
  decor.push({ kind: 'door', at: v(-4.5, 1, -168), yaw: Math.PI });
  add('ac', [-7.5, -4.5], [1, 2.4], [-150, -153]);
  add('tank', [9.6, 12.8], [1, 4.4], [-171, -174.2]);
  decor.push({ kind: 'arrow', at: v(3, 1.03, -164), yaw: EAST });
  checkpoint('High roof', v(4, 1, -150), NORTH, [-9, 14], [-147, -152]);

  // Narrow bridge east.
  add('bridge', [14, 31], [0.65, 1], [-165.2, -162.8]);
  add('rail', [14, 31], [1, 1.95], [-165.2, -165.1], { noGrab: true });
  strip([12.8, 14], 1, [-165.2, -162.8]);

  // ---------------------------------------------------------- 3. Slide challenge
  roof([31, 86], [-176, -158], 1, ['n', 's']);
  add('parapet', [31, 31.35], [1, 1.9], [-176, -165.4], { noGrab: true });
  add('parapet', [31, 31.35], [1, 1.9], [-162.6, -158], { noGrab: true });
  const lane: Range = [-175.65, -158.35];
  const under = 1 + DUCT_CLEARANCE;
  add('redDuct', [41, 43], [under, 3.6], lane, { noGrab: true });
  add('redPipe', [50.4, 51], [1, 1.7], [-172, -160]);
  add('redDuct', [58, 59.6], [under, 3.6], lane, { noGrab: true });
  add('duct', [59.6, 63], [under, 3.4], lane, { noGrab: true });
  add('redDuct', [71.5, 73.5], [under, 3.6], lane, { noGrab: true });
  add('ac', [46, 48.8], [1, 2.3], [-174.6, -172.4]);
  add('ac', [52, 55], [1, 2.3], [-161, -158.8]);
  add('ac', [65.5, 68.5], [1, 2.3], [-161.4, -159]);
  add('tank', [35, 38], [1, 4.2], [-174.6, -171.6]);
  hint(['C', 'CTRL'], 'Stay low   -   keep sprinting between slides', [30, 46], 1, [-176, -158]);
  checkpoint('Duct yard', v(77, 1, -169.8), EAST, [75.5, 79], [-176, -158]);

  // ---------------------------------------------------------------- 4. Wall runs
  strip([85, 86], 1, [-170.8, -169.1]);
  add('runwall', [86, 103], [STREET_Y, 8.5], [-186, -171]);
  decor.push({ kind: 'wallPanel', at: v(94.5, 2.4, -171), length: 15, yaw: 0 });
  hint(['SPACE'], 'Leap beside the red wall and hold W to run along it', [75, 95], 1, [-176, -158]);
  roof([103, 124], [-176, -156], 0, ['n']);
  add('parapet', [103, 114], [0, 0.9], [-156.35, -156], { noGrab: true });
  add('ac', [108, 111], [0, 1.3], [-174.8, -172.6]);
  hint(['SPACE'], 'Now the right-hand wall   -   jump off it at the end', [104, 134], 0, [-176, -156]);
  decor.push({ kind: 'arrow', at: v(116, 0.03, -162.6), yaw: EAST });
  strip([123, 124], 0, [-162.9, -161.2]);
  add('runwall', [124, 141], [STREET_Y, 7.5], [-161, -146]);
  decor.push({ kind: 'wallPanel', at: v(132.5, 1.4, -161), length: 15, yaw: Math.PI });
  roof([141, 168], [-190, -156], -0.5, ['e', 's']);
  add('parapet', [141, 141.35], [-0.5, 0.4], [-190, -176], { noGrab: true });
  add('hut', [159.5, 167], [-0.5, 3], [-164, -157]);
  decor.push({ kind: 'door', at: v(163.2, -0.5, -164), yaw: 0 });
  add('ac', [142, 145], [-0.5, 0.9], [-186, -183]);
  checkpoint('Off the wall', v(148, -0.5, -166), EAST, [144, 152], [-190, -156]);

  // --------------------------------------------------------------- 5. Combination
  decor.push({ kind: 'arrow', at: v(155, -0.47, -168), yaw: NORTH });
  add('redAc', [151.4, 158.6], [-0.5, 0.6], [-178, -179.4]);
  add('ac', [147, 150.9], [-0.5, 1.3], [-177.6, -179.8]);
  add('ac', [159.1, 164], [-0.5, 1.3], [-177.6, -179.8]);
  hint(['E'], 'Vault', [147, 168], -0.5, [-168, -179]);
  strip([152, 158], -0.5, [-189, -190]);

  roof([146, 164], [-195.8, -225], -1.2, ['e', 'w']);
  add('redDuct', [146.35, 163.65], [-1.2 + DUCT_CLEARANCE, 1.3], [-204.6, -206.8], { noGrab: true });
  add('ac', [159, 162], [-1.2, 0.1], [-198, -201]);
  hint(['C', 'CTRL'], 'Slide, then line up with the left wall', [146, 164], -1.2, [-196, -206]);
  decor.push({ kind: 'arrow', at: v(151.6, -1.17, -216), yaw: NORTH });
  strip([150.2, 151.9], -1.2, [-224, -225]);
  add('runwall', [135, 150], [STREET_Y, 6], [-225, -241]);
  decor.push({ kind: 'wallPanel', at: v(150, 0.2, -233), length: 14, yaw: Math.PI / 2 });

  roof([144, 163], [-241, -258], -1.8, ['e', 'w']);
  checkpoint('Crosswind', v(153, -1.8, -245.5), NORTH, [144, 163], [-243, -248]);
  roof([144, 163], [-258, -276], 0.7, ['e', 'w']);
  add('ledge', [147, 159], [0.35, 0.72], [-258, -258.8]);
  hint(['SPACE'], 'Jump at the ledge and hold W to climb', [144, 163], -1.8, [-243, -258]);

  // Cable descent: the red gantry marks the line, hands catch it by themselves.
  const cableFrom = v(153, 4.3, -270);
  const cableTo = v(153, -9.6, -336);
  const span = cableTo.clone().sub(cableFrom);
  cables.push({ from: cableFrom, to: cableTo, dir: span.clone().normalize(), length: span.length() });
  decor.push({ kind: 'gantry', at: v(153, 0.7, -270), height: 4.6 });
  add('post', [150.6, 151], [0.7, 5.3], [-270.2, -269.8], { noGrab: true });
  add('post', [155, 155.4], [0.7, 5.3], [-270.2, -269.8], { noGrab: true });
  decor.push({ kind: 'arrow', at: v(153, 0.73, -265), yaw: NORTH });
  strip([151, 155], 0.7, [-275, -276]);
  add('ac', [145.2, 148], [0.7, 2], [-266, -269]);
  hint(['SPACE'], 'Jump under the red cable to grab it', [144, 163], 0.7, [-259, -276]);
  checkpoint('Cable', v(153, 0.7, -262), NORTH, [144, 163], [-259, -266], -26);

  // --------------------------------------------------------------- 6. Final sprint
  roof([142, 164], [-326, -362], -13, ['e', 'w']);
  decor.push({ kind: 'gantry', at: v(153, -13, -336.2), height: 4.4 });
  add('post', [150.6, 151], [-13, -8.6], [-336.4, -336], { noGrab: true });
  add('post', [155, 155.4], [-13, -8.6], [-336.4, -336], { noGrab: true });
  add('ac', [143.4, 146.4], [-13, -11.6], [-344, -347]);
  add('tank', [159.4, 162.6], [-13, -9.6], [-347, -350.2]);
  checkpoint('Final sprint', v(153, -13, -345), NORTH, [142, 164], [-341, -347]);
  hint(['SHIFT'], 'Final sprint   -   follow the red mast', [142, 164], -13, [-336, -362]);
  strip([150, 156], -13, [-361, -362]);

  roof([145, 161], [-367.6, -390], -13.6, ['e', 'w']);
  add('redPipe', [147, 159], [-13.6, -12.9], [-377, -377.7]);
  strip([150, 156], -13.6, [-389, -390]);

  roof([147, 163], [-396, -420], -14, ['e', 'w']);
  add('redAc', [152, 158], [-14, -12.9], [-404.4, -405.8]);
  add('ac', [148, 151.5], [-14, -12.2], [-404, -406.2]);
  add('ac', [158.5, 162], [-14, -12.2], [-404, -406.2]);
  hint(['E'], 'Vault', [147, 163], -14, [-396, -405]);
  board(155, -14, -416.8);

  roof([145, 165], [-427.6, -452], -12, ['e', 'w']);
  add('redDuct', [145.35, 164.65], [-12 + DUCT_CLEARANCE, -9.5], [-440, -441.8], { noGrab: true });
  strip([152, 158], -12, [-451, -452]);

  roof([141, 169], [-458, -500], -12.6, ['e', 'w', 'n']);
  decor.push({ kind: 'gate', at: v(155, -12.6, -482), width: 11 });
  add('post', [149.1, 149.9], [-12.6, -6.4], [-482.4, -481.6], { noGrab: true });
  add('post', [160.1, 160.9], [-12.6, -6.4], [-482.4, -481.6], { noGrab: true });
  decor.push({ kind: 'mast', at: v(155, -12.6, -496), height: 46 });
  add('post', [153.7, 156.3], [-12.6, 0], [-497.3, -494.7]);
  decor.push({ kind: 'arrow', at: v(155, -12.57, -470), yaw: NORTH });
  add('ac', [143, 146], [-12.6, -11.2], [-466, -470]);
  add('ac', [164, 167], [-12.6, -11.2], [-466, -470]);
  for (const [x, z] of [[142, -482], [168, -482], [142, -499], [168, -499]] as const) {
    decor.push({ kind: 'flag', at: v(x, -12.6, z), height: 7 });
  }

  return {
    solids, decor, cables, checkpoints, hints,
    finish: aabb([141, 169], [-13, 4], [-482, -500]),
    route: [
      v(0, 0.4, -15), v(0, 1.5, -33), v(0, 0, -50), v(0, 0, -67.5), v(0, -0.5, -84), v(1, -1.5, -109),
      v(4, -1, -134), v(14, 1, -164), v(42, 2, -167), v(51, 1.5, -167), v(60, 2, -167), v(72.5, 2, -167),
      v(94, 2.4, -171), v(132, 1.4, -161), v(155, 0, -178.6), v(155, -0.5, -190), v(155, 0, -205.7),
      v(150, 0.2, -233), v(153, 0.6, -258), v(153, 4, -270), v(153, -13, -362), v(153, -13, -377),
      v(153, -13.6, -390), v(155, -13, -405), v(155, -13.5, -418), v(155, -10, -441), v(155, -12, -452),
      v(155, -9, -482),
    ],
  };
}
