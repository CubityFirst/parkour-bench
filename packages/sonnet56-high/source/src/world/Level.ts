// The course, as data. Colliders are exactly what gets drawn for anything solid, and
// `deco` holds the non-solid dressing. The runner heads towards -Z, turns east (+X) for
// the billboard wall run, then north again all the way to the beacon.

import type { Zipline } from '../player/ParkourSystem.ts';
import { CollisionWorld } from './CollisionWorld.ts';
import type { Box, Collider, ColliderKind, Vec3 } from './types.ts';

export interface Checkpoint {
  name: string;
  trigger: Box;
  spawn: Vec3;
  yaw: number;
  /** Falling below this height respawns the player here. */
  killY: number;
}

export interface Hint {
  zone: Box;
  text: string;
}

export interface Section {
  /** Entering this zone shows the section name. */
  zone: Box;
  name: string;
}

export type Deco =
  | { type: 'box'; box: Box; material: 'red' | 'white' | 'grey' | 'dark' | 'orange' | 'glass' }
  | { type: 'flag'; pos: Vec3; height: number }
  | { type: 'billboard'; pos: Vec3; width: number; height: number; facing: number; art: number }
  | { type: 'mast'; pos: Vec3; height: number; width: number; cabinet: boolean }
  | { type: 'pipe'; from: Vec3; to: Vec3; radius: number; material: 'red' | 'white' | 'dark' }
  | { type: 'arrow'; pos: Vec3; yaw: number }
  | { type: 'ramp'; box: Box }
  | { type: 'vent'; pos: Vec3 };

export interface LevelData {
  world: CollisionWorld;
  colliders: Collider[];
  deco: Deco[];
  ziplines: Zipline[];
  checkpoints: Checkpoint[];
  hints: Hint[];
  sections: Section[];
  finish: Box;
  /** Centre points of the route, used to keep the background city out of the way. */
  route: Vec3[];
}

export function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box {
  return { minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1 };
}

const NORTH = 0; // facing -Z
const EAST = -Math.PI / 2; // facing +X

export function buildLevel(): LevelData {
  const colliders: Collider[] = [];
  const deco: Deco[] = [];
  let nextId = 0;

  const solid = (kind: ColliderKind, b: Box, extra: Partial<Collider> = {}) => {
    colliders.push({ ...b, id: nextId++, kind, ...extra });
  };

  /** A whole building from street level up to its roof deck. */
  const tower = (x0: number, x1: number, z0: number, z1: number, top: number, rims: string = '') => {
    solid('building', box(x0, x1, 0, top, z0, z1));
    // Low parapets on the requested sides (w, e, s = +Z, n = -Z). They can be stepped over.
    const h = 0.28;
    if (rims.includes('w')) solid('rim', box(x0, x0 + 0.4, top, top + h, z0, z1));
    if (rims.includes('e')) solid('rim', box(x1 - 0.4, x1, top, top + h, z0, z1));
    if (rims.includes('s')) solid('rim', box(x0 + 0.4, x1 - 0.4, top, top + h, z1 - 0.4, z1));
    if (rims.includes('n')) solid('rim', box(x0 + 0.4, x1 - 0.4, top, top + h, z0, z0 + 0.4));
  };

  const unit = (x0: number, x1: number, z0: number, z1: number, base: number, h: number) => {
    solid('ac', box(x0, x1, base, base + h, z0, z1));
    if (x1 - x0 > 1.5 && z1 - z0 > 1.5) deco.push({ type: 'vent', pos: { x: (x0 + x1) / 2, y: base + h, z: (z0 + z1) / 2 } });
  };

  /** A red trunk line across a roof with just enough room to slide beneath. */
  const duct = (x0: number, x1: number, z0: number, z1: number, deck: number, height = 1.5) => {
    solid('duct', box(x0, x1, deck + 1.12, deck + 1.12 + height, z0, z1), { noMantle: true, noVault: true });
    for (const x of [x0 + 0.15, x1 - 0.55]) {
      deco.push({ type: 'box', material: 'dark', box: box(x, x + 0.4, deck, deck + 1.12, z0 + 0.2, z0 + 0.6) });
    }
    // White joint bands along the trunk.
    for (let x = x0 + 3; x < x1 - 2; x += 4.5) {
      deco.push({
        type: 'box',
        material: 'white',
        box: box(x, x + 0.25, deck + 1.1, deck + 1.14 + height, z0 - 0.03, z1 + 0.03),
      });
    }
  };

  /** A red strip at a jump edge: "take off here". */
  const jumpMark = (x0: number, x1: number, z0: number, z1: number, deck: number) => {
    deco.push({ type: 'box', material: 'red', box: box(x0, x1, deck, deck + 0.025, z0, z1) });
  };

  // ------------------------------------------------------------ 1. warm-up deck (y 60)
  tower(-12, 12, -70, 10, 60, 'wes');
  solid('house', box(-9, -3.5, 60, 63.2, 4.5, 9.4), { noMantle: true });
  deco.push({ type: 'box', material: 'red', box: box(-7.2, -5.6, 60, 62.3, 4.42, 4.5) });
  solid('red', box(-5.5, 5.5, 60, 61.05, -20.8, -20));
  unit(-11.6, -5.5, -22, -19, 60, 1.75);
  unit(5.5, 11.6, -22, -19, 60, 1.75);
  duct(-13, 13, -41.2, -39.4, 60);
  unit(7, 10, -33, -30, 60, 1.2);
  unit(-10, -7, -54, -50, 60, 1);
  solid('mast', box(-9.8, -8.2, 60, 74, -63.8, -62.2), { noMantle: true, noVault: true });
  deco.push({ type: 'mast', pos: { x: -9, y: 60, z: -63 }, height: 14, width: 1.6, cabinet: true });
  jumpMark(-3.5, 3.5, -70, -68.4, 60);
  deco.push({ type: 'arrow', pos: { x: 0, y: 60.03, z: -10 }, yaw: NORTH });
  deco.push({ type: 'arrow', pos: { x: 0, y: 60.03, z: -63 }, yaw: NORTH });
  deco.push({ type: 'flag', pos: { x: -11.5, y: 60, z: -69 }, height: 3.2 });
  deco.push({ type: 'flag', pos: { x: 11.5, y: 60, z: -69 }, height: 3.2 });

  // ------------------------------------------------------------ 2. stepping roofs
  tower(-9, 9, -95, -73, 60);
  unit(4.5, 8.5, -86, -82, 60, 1.2);
  jumpMark(-3, 3, -95, -93.4, 60);
  tower(-7, 9, -118, -99, 58.8);
  unit(-6.5, -3.5, -112, -108, 58.8, 1.3);
  jumpMark(-1, 6, -118, -116.4, 58.8);
  tower(-4, 12, -141, -122, 59.6);
  unit(8, 11, -132, -128, 59.6, 1.4);
  // Narrow walkway to the duct yard.
  solid('bridge', box(3.1, 4.9, 59.15, 59.6, -153, -141));
  for (const x of [3.12, 4.8]) {
    for (let z = -152; z <= -142; z += 2.5) {
      deco.push({ type: 'box', material: 'red', box: box(x, x + 0.08, 59.6, 60.5, z, z + 0.08) });
    }
    deco.push({ type: 'box', material: 'red', box: box(x, x + 0.08, 60.42, 60.5, -153, -141) });
  }
  deco.push({ type: 'arrow', pos: { x: 4, y: 59.63, z: -137 }, yaw: NORTH });

  // ------------------------------------------------------------ 3. duct yard (y 59.6)
  tower(-6, 14, -215, -153, 59.6, 'we');
  duct(-7, 15, -169.5, -168, 59.6);
  unit(-5.6, 1.5, -177, -175, 59.6, 1.7);
  unit(10.5, 13.6, -178, -174, 59.6, 1.2);
  duct(-7, 15, -186, -182, 59.6, 1.8);
  solid('red', box(-5.6, 13.6, 59.6, 60.6, -194.8, -194));
  duct(-7, 15, -204.2, -202, 59.6);
  unit(-5.6, -2, -212, -208, 59.6, 1.5);
  deco.push({ type: 'pipe', from: { x: -5.2, y: 60, z: -155 }, to: { x: -5.2, y: 60, z: -214 }, radius: 0.22, material: 'red' });

  // The turn: a billboard straight ahead says "go right".
  tower(-6, 22, -237, -215, 59.6, 'wn');
  deco.push({ type: 'billboard', pos: { x: 4, y: 63.5, z: -236.6 }, width: 12, height: 5, facing: 0, art: 0 });
  unit(-5, -1, -228, -224, 59.6, 1.6);
  deco.push({ type: 'arrow', pos: { x: 6, y: 59.63, z: -226 }, yaw: EAST });
  deco.push({ type: 'arrow', pos: { x: 13, y: 59.63, z: -229 }, yaw: EAST });
  jumpMark(20.4, 22, -231, -227.5, 59.6);

  // ------------------------------------------------------------ 4. billboard wall run
  solid('wall', box(17, 37.5, 57, 65.5, -232.2, -231), { runnable: true, noMantle: true, noVault: true });
  for (const x of [18.5, 27, 35.5]) {
    deco.push({ type: 'box', material: 'dark', box: box(x, x + 0.5, 0, 57, -232.1, -231.6) });
  }
  deco.push({ type: 'billboard', pos: { x: 27, y: 66.9, z: -231.4 }, width: 9, height: 2.6, facing: 0, art: 1 });

  tower(33, 58, -248, -216, 59.6, 'es');
  deco.push({ type: 'billboard', pos: { x: 57.5, y: 63, z: -229 }, width: 11, height: 4.6, facing: -Math.PI / 2, art: 2 });
  unit(52, 56, -222, -218, 59.6, 1.5);
  deco.push({ type: 'arrow', pos: { x: 45, y: 59.63, z: -232 }, yaw: NORTH });
  jumpMark(44, 50, -248, -246.4, 59.6);
  deco.push({ type: 'flag', pos: { x: 57, y: 59.6, z: -247 }, height: 3.4 });

  // ------------------------------------------------------------ 5. switchyard
  tower(40, 54, -276, -252, 59.6);
  solid('red', box(40, 54, 59.6, 60.7, -261, -260.1));
  // A raised plant room: jump at it and climb.
  solid('block', box(40, 54, 59.6, 61.4, -276, -268));
  deco.push({ type: 'box', material: 'red', box: box(40, 54, 61.15, 61.42, -268, -267.96) });
  solid('wall', box(54, 55.2, 56, 68, -291, -267.5), { runnable: true, noMantle: true, noVault: true });
  deco.push({ type: 'box', material: 'dark', box: box(54.35, 54.85, 0, 56, -290, -289.5) });
  deco.push({ type: 'box', material: 'dark', box: box(54.35, 54.85, 0, 56, -270, -269.5) });
  jumpMark(50.5, 54, -276, -274.6, 61.4);

  tower(40, 54, -312, -287, 60.4);
  duct(39, 55, -300.4, -298.4, 60.4, 1.6);
  jumpMark(44, 50, -312, -310.4, 60.4);

  tower(38, 56, -342, -316.5, 59.8, 'we');
  unit(38.4, 42, -332, -328, 59.8, 1.3);
  solid('mast', box(52.4, 54, 59.8, 71.8, -327.8, -326.2), { noMantle: true, noVault: true });
  deco.push({ type: 'mast', pos: { x: 53.2, y: 59.8, z: -327 }, height: 12, width: 1.6, cabinet: false });

  // ------------------------------------------------------------ 6. signal run
  jumpMark(44, 50, -342, -340.4, 59.8);
  tower(40, 54, -362, -346, 59.2);
  jumpMark(44, 50, -362, -360.4, 59.2);
  tower(40, 54, -388, -366.5, 58.4);
  unit(40.4, 43, -376, -372, 58.4, 1.4);
  deco.push({ type: 'arrow', pos: { x: 47, y: 58.43, z: -378 }, yaw: NORTH });
  jumpMark(45, 49, -388, -386.4, 58.4);

  const zipline: Zipline = { a: { x: 47, y: 61.1, z: -382 }, b: { x: 47, y: 52.1, z: -429 } };
  // Gantry holding the high end, and the post at the low end.
  for (const x of [44.6, 49.1]) {
    solid('mast', box(x, x + 0.3, 58.4, 62, -381.3, -381), { noMantle: true, noVault: true });
    deco.push({ type: 'box', material: 'red', box: box(x, x + 0.3, 58.4, 62, -381.3, -381) });
  }
  deco.push({ type: 'box', material: 'red', box: box(44.6, 49.4, 61.7, 62, -381.3, -381) });
  deco.push({ type: 'pipe', from: { x: 47, y: 61.85, z: -381.2 }, to: zipline.a, radius: 0.08, material: 'red' });
  deco.push({ type: 'pipe', from: zipline.a, to: zipline.b, radius: 0.055, material: 'dark' });
  deco.push({ type: 'pipe', from: zipline.b, to: { x: 51, y: 49.5, z: -432 }, radius: 0.055, material: 'dark' });
  deco.push({ type: 'box', material: 'red', box: box(50.8, 51.2, 49.5, 50, -432.2, -431.8) });

  tower(36, 58, -480, -422, 49.5, 'we');
  duct(35, 59, -446, -444.5, 49.5);
  solid('red', box(36.4, 57.6, 49.5, 50.5, -458.8, -458));
  unit(36.4, 40, -470, -466, 49.5, 1.5);
  unit(54, 57.6, -470, -466, 49.5, 1.5);
  // Launch ramp: six shallow steps hidden under a smooth red wedge.
  for (let i = 0; i < 6; i++) {
    const z1 = -475.5 - i * 0.75;
    const z0 = i === 5 ? -480 : z1 - 0.75;
    solid('spring', box(43.5, 50.5, 49.5, 49.5 + 0.11 * (i + 1), z0, z1), { spring: true, noVault: true, noMantle: true });
  }
  deco.push({ type: 'ramp', box: box(43.5, 50.5, 49.5, 50.16, -480, -475.5) });
  deco.push({ type: 'arrow', pos: { x: 47, y: 49.53, z: -470 }, yaw: NORTH });
  deco.push({ type: 'flag', pos: { x: 36.6, y: 49.5, z: -479 }, height: 3.4 });
  deco.push({ type: 'flag', pos: { x: 57.4, y: 49.5, z: -479 }, height: 3.4 });

  // Finish roof with the beacon gate.
  tower(36, 58, -522, -486, 50, 'wen');
  for (const x of [40, 53.4]) {
    solid('red', box(x, x + 0.6, 50, 56, -510.6, -510), { noMantle: true, noVault: true });
  }
  deco.push({ type: 'box', material: 'red', box: box(40, 54, 56, 57.1, -510.7, -509.9) });
  deco.push({ type: 'billboard', pos: { x: 47, y: 56.55, z: -509.86 }, width: 8, height: 0.95, facing: 0, art: 3 });
  deco.push({ type: 'box', material: 'red', box: box(41, 53, 50, 50.03, -515, -509) });
  solid('mast', box(46.2, 47.8, 50, 68, -520.8, -519.2), { noMantle: true, noVault: true });
  deco.push({ type: 'mast', pos: { x: 47, y: 50, z: -520 }, height: 18, width: 1.6, cabinet: true });
  for (const x of [38, 42, 52, 56]) deco.push({ type: 'flag', pos: { x, y: 50, z: -521 }, height: 4 });

  const world = new CollisionWorld();
  for (const c of colliders) world.add(c);

  const cp = (name: string, trigger: Box, spawn: Vec3, yaw: number, killY: number): Checkpoint => ({
    name,
    trigger,
    spawn,
    yaw,
    killY,
  });

  return {
    world,
    colliders,
    deco,
    ziplines: [zipline],
    checkpoints: [
      cp('Start', box(-12, 12, 59, 65, -5, 10), { x: 0, y: 60, z: 2 }, NORTH, 50),
      cp('Duct Yard', box(-6, 14, 59, 66, -162, -153), { x: 4, y: 59.6, z: -156 }, NORTH, 50),
      cp('East Stacks', box(34.5, 44, 59, 68, -240, -218), { x: 39, y: 59.6, z: -228 }, EAST, 50),
      cp('High Line', box(38, 56, 59, 66, -325, -316.5), { x: 47, y: 59.8, z: -319 }, NORTH, 50),
      cp('Cable Head', box(40, 54, 58, 64, -374, -366.5), { x: 47, y: 58.4, z: -369 }, NORTH, 44),
      cp('Last Block', box(36, 58, 49, 56, -440, -424), { x: 47, y: 49.5, z: -434 }, NORTH, 43),
    ],
    hints: [
      { zone: box(-12, 12, 59, 66, -12, 10), text: '[W A S D] move   [Shift] sprint   [Mouse] look' },
      { zone: box(-12, 12, 59, 66, -20, -12), text: '[E] vault the red rail, or [Space] to jump it' },
      { zone: box(-12, 12, 59, 66, -39, -24), text: 'Sprint, then hold [C] to slide under the duct' },
      { zone: box(-12, 12, 59, 66, -70, -55), text: '[Space] at the red edge. Hold it to jump higher' },
      { zone: box(-9, 9, 59, 66, -95, -80), text: 'Keep sprinting. Speed carries you across' },
      { zone: box(-6, 14, 59, 66, -166, -155), text: 'Slide [C], then jump out of it to keep your pace' },
      { zone: box(5, 22, 59, 66, -237, -215), text: 'Jump at the red wall and hold [W] to run along it. [Space] kicks off' },
      { zone: box(40, 54, 59, 66, -268, -262), text: 'Jump at the ledge and hold [W] to climb' },
      { zone: box(40, 54, 61, 68, -276, -268), text: 'Wall on your right: jump into it' },
      { zone: box(40, 54, 58, 64, -388, -370), text: 'Jump off the edge to catch the cable. [Space] lets go' },
      { zone: box(36, 58, 49, 56, -478, -462), text: 'Sprint up the ramp and jump at its lip' },
    ],
    sections: [
      { zone: box(-12, 12, 55, 70, -8, 10), name: '01  Warm-Up Deck' },
      { zone: box(-9, 9, 55, 70, -95, -73), name: '02  Stepping Roofs' },
      { zone: box(-6, 14, 55, 70, -162, -153), name: '03  Duct Yard' },
      { zone: box(2, 22, 55, 70, -237, -216), name: '04  Billboard Run' },
      { zone: box(40, 54, 55, 70, -262, -252), name: '05  Switchyard' },
      { zone: box(38, 56, 55, 70, -330, -316.5), name: '06  Signal Run' },
    ],
    finish: box(36, 58, 49.5, 58, -522, -510),
    route: [
      { x: 0, y: 60, z: 10 },
      { x: 0, y: 60, z: -100 },
      { x: 4, y: 60, z: -225 },
      { x: 47, y: 60, z: -228 },
      { x: 47, y: 59, z: -390 },
      { x: 47, y: 50, z: -525 },
    ],
  };
}
