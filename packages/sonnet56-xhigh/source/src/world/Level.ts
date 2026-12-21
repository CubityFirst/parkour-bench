/**
 * Courier Route 7: the single course, described as data. Nothing here touches
 * the DOM or builds meshes; LevelMeshes turns it into something visible and the
 * tests drive the movement code straight against it.
 *
 * The route heads north (-Z), turns east (+X) for the first wall run, then
 * north again. Heights are roof-top Y values.
 */
import { Vector3 } from 'three';
import { CollisionWorld } from './CollisionWorld.ts';

export type Surface =
  | 'roof'
  | 'white'
  | 'facade'
  | 'facadeWarm'
  | 'glass'
  | 'concrete'
  | 'red'
  | 'redPanel'
  | 'orange'
  | 'duct'
  | 'dark'
  | 'grate';

export interface Block {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
  side: Surface;
  top: Surface;
  solid: boolean;
  runnable?: boolean;
  noMantle?: boolean;
  /** Collides but is drawn by a prop instead (railings). */
  hidden?: boolean;
}

export interface Zipline {
  start: Vector3;
  end: Vector3;
  dir: Vector3;
  length: number;
}

export interface Zone {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export interface Ramp {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
}

export interface Checkpoint {
  name: string;
  zone: Zone;
  spawn: Vector3;
  yaw: number;
  /** Falling below this height sends the player back here. */
  killY: number;
}

export interface Hint {
  zone: Zone;
  text: string;
}

export type Prop =
  | { kind: 'mast'; x: number; y: number; z: number; height: number }
  | { kind: 'flag'; x: number; y: number; z: number; height: number }
  | { kind: 'fan'; x: number; y: number; z: number; radius: number }
  | { kind: 'pipe'; points: [number, number, number][]; radius: number; red: boolean }
  | { kind: 'billboard'; x: number; y: number; z: number; w: number; h: number; yaw: number; art: number }
  | { kind: 'chevron'; x: number; y: number; z: number; yaw: number }
  | { kind: 'steam'; x: number; y: number; z: number }
  | { kind: 'antenna'; x: number; y: number; z: number; height: number }
  | { kind: 'tank'; x: number; y: number; z: number; radius: number; height: number }
  | { kind: 'door'; x: number; y: number; z: number; yaw: number }
  | { kind: 'vent'; x: number; y: number; z: number; yaw: number }
  | { kind: 'slideSign'; x: number; y: number; z: number }
  /** A chevron painted on a wall-run panel, pointing the way to run. */
  | { kind: 'wallMark'; x: number; y: number; z: number; yaw: number }
  | { kind: 'railing'; from: [number, number, number]; to: [number, number, number] }
  | { kind: 'springboard'; x0: number; x1: number; z0: number; z1: number; y: number }
  | { kind: 'frame'; x: number; y: number; z: number; width: number; height: number; banner?: string };

/** The parts of a level the movement code needs. */
export interface LevelRuntime {
  world: CollisionWorld;
  ziplines: Zipline[];
  ramps: Ramp[];
}

export interface Level extends LevelRuntime {
  blocks: Block[];
  props: Prop[];
  checkpoints: Checkpoint[];
  hints: Hint[];
  finish: Zone;
}

/** Street level, far beneath every roof. */
export const GROUND_Y = -84;

const zone = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Zone => ({
  x0,
  x1,
  y0,
  y1,
  z0,
  z1,
});

export function inZone(z: Zone, p: Vector3): boolean {
  return p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1 && p.z >= z.z0 && p.z <= z.z1;
}

export function buildLevel(): Level {
  const blocks: Block[] = [];
  const props: Prop[] = [];
  const ramps: Ramp[] = [];
  const ziplines: Zipline[] = [];

  const block = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    side: Surface,
    extra: Partial<Block> = {},
  ): void => {
    blocks.push({ x0, x1, y0, y1, z0, z1, side, top: side, solid: true, ...extra });
  };

  /** A building that reaches the street, capped with a walkable roof. */
  const building = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    top: number,
    side: Surface = 'facade',
  ): void => {
    block(x0, x1, GROUND_Y, top, z0, z1, side, { top: 'roof' });
  };

  /** Painted strip marking a take-off edge. */
  const paint = (x0: number, x1: number, y: number, z0: number, z1: number): void => {
    block(x0, x1, y, y + 0.015, z0, z1, 'red', { solid: false });
  };

  /** Low kerb along a roof edge; low enough to run straight over. */
  const kerb = (x0: number, x1: number, y: number, z0: number, z1: number): void => {
    block(x0, x1, y, y + 0.28, z0, z1, 'white');
  };

  /** Rooftop plant: a unit that can be vaulted, climbed or walked around. */
  const unit = (x: number, y: number, z: number, w: number, h: number, d: number): void => {
    block(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 'concrete', { top: 'duct' });
    props.push({ kind: 'fan', x, y: y + h, z, radius: Math.min(w, d) * 0.34 });
  };

  /** A duct across the whole roof: too tall to jump, open underneath to slide. */
  const duct = (x0: number, x1: number, y: number, z0: number, z1: number): void => {
    block(x0, x1, y + 1.15, y + 3.5, z0, z1, 'duct', { noMantle: true });
    block(x0, x1, y + 1.15, y + 1.34, z1, z1 + 0.04, 'red', { solid: false });
    block(x0, x1, y + 1.15, y + 1.34, z0 - 0.04, z0, 'red', { solid: false });
    // Slim legs outside the roof edges carry it.
    for (const x of [x0 + 0.1, x1 - 0.3]) {
      for (const z of [z0 + 0.1, z1 - 0.3]) block(x, x + 0.2, y - 2.6, y + 1.15, z, z + 0.2, 'dark', { solid: false });
    }
    props.push({ kind: 'slideSign', x: (x0 + x1) / 2, y: y + 1.95, z: z1 + 0.03 });
  };

  /** A red bar to vault or hop. */
  const bar = (x0: number, x1: number, y: number, z: number, h: number): void => {
    const mid = (x0 + x1) / 2;
    block(x0, mid - 3.5, y, y + h, z - 0.3, z + 0.3, 'white');
    block(mid - 3.5, mid + 3.5, y, y + h, z - 0.3, z + 0.3, 'red');
    block(mid + 3.5, x1, y, y + h, z - 0.3, z + 0.3, 'white');
  };

  const railing = (x0: number, z0: number, x1: number, z1: number, y: number): void => {
    block(
      Math.min(x0, x1) - 0.06,
      Math.max(x0, x1) + 0.06,
      y,
      y + 1,
      Math.min(z0, z1) - 0.06,
      Math.max(z0, z1) + 0.06,
      'white',
      { hidden: true },
    );
    props.push({ kind: 'railing', from: [x0, y, z0], to: [x1, y, z1] });
  };

  const chevron = (x: number, y: number, z: number, yaw = 0): void => {
    props.push({ kind: 'chevron', x, y, z, yaw });
  };

  const EAST = -Math.PI / 2;

  /** Collider for a prop that would otherwise be walked through. */
  const post = (x: number, y: number, z: number, half: number, height: number): void => {
    block(x - half, x + half, y, y + height, z - half, z + half, 'white', {
      hidden: true,
      noMantle: true,
    });
  };

  // ------------------------------------------------ 1. Orientation
  building(-10, 10, -46, 12, 0);
  // Stair hut behind the start, with the courier's red door.
  block(-4, 4, 0, 3.4, 9.6, 12, 'white', { noMantle: true });
  props.push({ kind: 'door', x: 0, y: 0, z: 9.6, yaw: Math.PI });
  props.push({ kind: 'antenna', x: 3, y: 3.4, z: 11, height: 5 });
  kerb(-10, -9.6, 0, -46, 12);
  kerb(9.6, 10, 0, -46, 12);
  unit(-7.6, 0, -3, 2.6, 1.2, 2);
  unit(7.8, 0, -19, 2.6, 1.1, 3);
  unit(-7.8, 0, -20, 2.2, 0.8, 2.2);
  bar(-10, 10, 0, -12.6, 0.9);
  duct(-11.5, 11.5, 0, -27, -25);
  block(1.6, 3.8, 0, 0.06, 1.2, 3.4, 'grate', { solid: false });
  paint(-6, 6, 0, -46, -45.3);
  chevron(0, 0, -38);
  chevron(0, 0, -41.5);
  props.push({ kind: 'mast', x: -8, y: 0, z: -36, height: 11 });
  props.push({ kind: 'flag', x: 9.3, y: 0, z: -44, height: 3.4 });
  props.push({ kind: 'flag', x: 9.3, y: 0, z: -34, height: 3.4 });
  props.push({
    kind: 'pipe',
    points: [
      [-9.2, 0.35, -6],
      [-9.2, 0.35, -23],
    ],
    radius: 0.18,
    red: false,
  });
  props.push({ kind: 'steam', x: 8.6, y: 0, z: -30 });

  // ------------------------------------------------ 2. Rooftop jumps
  building(-8, 8, -72, -49, 0, 'facadeWarm');
  kerb(-8, -7.6, 0, -72, -49);
  kerb(7.6, 8, 0, -72, -49);
  paint(-6, 6, 0, -72, -71.3);
  chevron(0, 0, -66);
  unit(-5.6, 0, -60, 2.4, 1.3, 2.4);
  unit(5.8, 0, -65, 2, 1, 2);
  props.push({ kind: 'tank', x: 5.6, y: 0, z: -54, radius: 1.3, height: 3 });
  block(4.4, 6.8, 0, 3, -55.2, -52.8, 'white', { hidden: true, noMantle: true });
  props.push({ kind: 'flag', x: -7.3, y: 0, z: -70, height: 3.4 });

  building(-7, 7, -96, -76.5, -1.2, 'glass');
  paint(-5, 5, -1.2, -96, -95.3);
  chevron(0, -1.2, -90);
  unit(-4.8, -1.2, -83, 2.4, 1.2, 2.4);
  unit(4.6, -1.2, -89, 2.4, 0.9, 3);
  railing(-6.8, -77, -6.8, -95, -1.2);
  railing(6.8, -77, 6.8, -95, -1.2);
  props.push({ kind: 'steam', x: -5.5, y: -1.2, z: -92 });

  building(-9, 6, -120, -101, -1.2);
  kerb(-9, -8.6, -1.2, -120, -101);
  paint(-5, 4, -1.2, -120, -119.3);
  unit(-0.4, -1.2, -109, 3, 1, 1.6);
  unit(-6.6, -1.2, -113, 2.6, 1.4, 2.6);
  props.push({ kind: 'mast', x: 5.1, y: -1.2, z: -103, height: 9 });
  chevron(-0.4, -1.2, -116);

  // ------------------------------------------------ 3. The ducts
  building(-7, 7, -190, -123.5, 0.6);
  // Red coping on the climbable face.
  block(-7, 7, 0.34, 0.6, -123.5, -123.44, 'red', { solid: false });
  duct(-8.5, 8.5, 0.6, -141, -139);
  bar(-7, 7, 0.6, -148.5, 0.8);
  duct(-8.5, 8.5, 0.6, -158, -156);
  duct(-8.5, 8.5, 0.6, -176, -168);
  kerb(-7, -6.6, 0.6, -190, -123.5);
  kerb(6.6, 7, 0.6, -190, -123.5);
  props.push({
    kind: 'pipe',
    points: [
      [-6.1, 0.95, -124],
      [-6.1, 0.95, -137],
      [-6.1, 2.2, -138.6],
      [-6.1, 2.2, -138.9],
    ],
    radius: 0.26,
    red: true,
  });
  props.push({
    kind: 'pipe',
    points: [
      [6.2, 0.9, -142],
      [6.2, 0.9, -188],
    ],
    radius: 0.3,
    red: false,
  });
  chevron(0, 0.6, -134);
  chevron(0, 0.6, -152);
  chevron(0, 0.6, -163);
  paint(-5, 5, 0.6, -190, -189.3);
  props.push({ kind: 'steam', x: 5.4, y: 0.6, z: -146 });
  props.push({ kind: 'steam', x: -5.4, y: 0.6, z: -183 });

  // ------------------------------------------------ 4. The crossing (wall run)
  building(-7, 14, -208, -193.5, -0.4, 'facadeWarm');
  // One long wall: a billboard stretch, then the red runnable panel over the gap.
  block(-7.5, 12, -9, 4.2, -208.8, -208, 'white', { noMantle: true });
  block(12, 31, -9, 4.2, -208.8, -208, 'redPanel', { runnable: true, noMantle: true });
  props.push({ kind: 'billboard', x: 3, y: 2.3, z: -207.96, w: 9, h: 3, yaw: 0, art: 0 });
  chevron(-1, -0.4, -200, EAST);
  chevron(4, -0.4, -205.5, EAST);
  chevron(9, -0.4, -207, EAST);
  paint(13.3, 14, -0.4, -208, -201);
  unit(-5.2, -0.4, -196.5, 2.2, 1.1, 2.2);
  unit(10.5, -0.4, -196, 2.6, 1.4, 2.2);
  props.push({ kind: 'flag', x: 13.5, y: -0.4, z: -194.2, height: 3.4 });

  building(28, 52, -214, -192, -2.4);
  chevron(36, -2.4, -204, EAST);
  chevron(42, -2.4, -207, 0);
  chevron(42, -2.4, -211, 0);
  paint(37, 47, -2.4, -214, -213.3);
  unit(49.4, -2.4, -196, 3, 1.3, 3);
  props.push({ kind: 'mast', x: 50, y: -2.4, z: -209, height: 12 });
  railing(29, -192.3, 46, -192.3, -2.4);
  block(51.2, 52, -2.4, 1.6, -214, -199, 'white', { noMantle: true });
  props.push({ kind: 'billboard', x: 51.16, y: -0.2, z: -206.5, w: 10, h: 3.2, yaw: -Math.PI / 2, art: 1 });

  // ------------------------------------------------ 5. The weave
  building(34, 50, -252, -218, -2.4, 'glass');
  bar(33, 51, -2.4, -228.7, 1);
  bar(33, 50, -2.4, -240, 1.1);
  block(50, 50.8, -10, 3.2, -250, -234, 'white', { noMantle: true });
  block(50, 50.8, -10, 3.2, -270, -250, 'redPanel', { runnable: true, noMantle: true });
  chevron(42, -2.4, -223);
  chevron(42, -2.4, -235);
  chevron(46, -2.4, -245, -0.35);
  chevron(48.6, -2.4, -249.5);
  paint(43, 50, -2.4, -252, -251.3);
  railing(34.2, -219, 34.2, -251, -2.4);

  building(34, 50, -300, -266, -3.6);
  duct(32.5, 51.5, -3.6, -281, -279);
  unit(36.2, -3.6, -287, 2.4, 1.2, 2.4);
  unit(48, -3.6, -291, 2.4, 1.2, 2.4);
  chevron(42, -3.6, -274);
  chevron(42, -3.6, -290);
  kerb(34, 34.4, -3.6, -300, -266);
  kerb(49.6, 50, -3.6, -300, -266);
  // Springboard up to the high roof.
  // Two low invisible treads under the drawn wedge.
  block(39, 45, -3.6, -3.44, -298.6, -297.4, 'red', { hidden: true });
  block(39, 45, -3.6, -3.28, -300, -298.6, 'red', { hidden: true });
  ramps.push({ x0: 39, x1: 45, z0: -300.4, z1: -297, y: -3.3 });
  props.push({ kind: 'springboard', x0: 39, x1: 45, z0: -300, z1: -296.4, y: -3.6 });
  props.push({ kind: 'flag', x: 38.6, y: -3.6, z: -299.6, height: 3 });
  props.push({ kind: 'flag', x: 45.4, y: -3.6, z: -299.6, height: 3 });

  building(32, 52, -336, -303.5, -0.8, 'facadeWarm');
  block(32, 52, -1.06, -0.8, -303.5, -303.44, 'red', { solid: false });
  chevron(42, -0.8, -311);
  chevron(42, -0.8, -319);
  unit(35, -0.8, -314, 3, 1.4, 3);
  unit(49, -0.8, -320, 3, 1.2, 4);
  props.push({ kind: 'mast', x: 34, y: -0.8, z: -328, height: 13 });
  props.push({ kind: 'steam', x: 49, y: -0.8, z: -309 });

  // The cable down to the last district.
  const start = new Vector3(42, 2.2, -333);
  const end = new Vector3(42, -9.6, -378);
  const span = end.clone().sub(start);
  ziplines.push({ start, end, dir: span.clone().normalize(), length: span.length() });
  props.push({ kind: 'frame', x: 42, y: -0.8, z: -332.6, width: 4.6, height: 3.6 });
  props.push({ kind: 'frame', x: 42, y: -12, z: -380.5, width: 5, height: 3.6 });

  // ------------------------------------------------ 6. Home stretch
  building(34, 50, -406, -370, -12);
  paint(36, 48, -12, -406, -405.3);
  chevron(42, -12, -390);
  chevron(42, -12, -400);
  unit(36.4, -12, -388, 2.6, 1.2, 2.6);
  unit(48, -12, -398, 2.4, 1.3, 3);
  kerb(34, 34.4, -12, -406, -370);
  kerb(49.6, 50, -12, -406, -370);

  building(34, 50, -436, -411, -12.8, 'glass');
  paint(36, 48, -12.8, -436, -435.3);
  chevron(42, -12.8, -429);
  unit(37, -12.8, -420, 2.4, 1.1, 2.4);
  railing(49.7, -412, 49.7, -435, -12.8);
  props.push({ kind: 'flag', x: 35, y: -12.8, z: -434, height: 3.4 });

  building(35, 49, -466, -442, -14, 'facadeWarm');
  bar(35, 49, -14, -454.5, 0.9);
  paint(37, 47, -14, -466, -465.3);
  chevron(42, -14, -461);
  props.push({ kind: 'flag', x: 48.2, y: -14, z: -464, height: 3.4 });

  // A last climb, a duct and a vault before the gate.
  building(35, 49, -504, -469.5, -12.4, 'glass');
  block(35, 49, -12.66, -12.4, -469.5, -469.44, 'red', { solid: false });
  chevron(42, -12.4, -474);
  duct(33.5, 50.5, -12.4, -487, -485);
  paint(37, 47, -12.4, -504, -503.3);
  props.push({ kind: 'steam', x: 47, y: -12.4, z: -496 });

  building(34, 50, -538, -509.5, -13.6, 'facadeWarm');
  bar(34, 50, -13.6, -524, 1);
  chevron(42, -13.6, -532);
  paint(36, 48, -13.6, -538, -537.3);
  unit(36.4, -13.6, -515, 2.4, 1.3, 2.4);
  props.push({ kind: 'flag', x: 35, y: -13.6, z: -536, height: 3.4 });

  building(30, 54, -590, -543, -14);
  kerb(30, 30.4, -14, -590, -543);
  kerb(53.6, 54, -14, -590, -543);
  chevron(42, -14, -551);
  chevron(42, -14, -558);
  block(37, 47, -14, -13.985, -570, -567.5, 'red', { solid: false });
  props.push({ kind: 'frame', x: 42, y: -14, z: -568.5, width: 11, height: 5, banner: 'DELIVERED' });
  block(30, 54, -14, -9, -590, -589, 'white', { noMantle: true });
  props.push({ kind: 'billboard', x: 42, y: -11.2, z: -588.96, w: 16, h: 3.4, yaw: 0, art: 2 });
  props.push({ kind: 'antenna', x: 52, y: -14, z: -583, height: 14 });
  props.push({ kind: 'mast', x: 33, y: -14, z: -578, height: 12 });

  // Red ventilation stacks, set to the side of the racing line.
  const vents: [number, number, number, number][] = [
    [8.6, 0, -9, -Math.PI / 2],
    [-6, -1.2, -79.5, Math.PI / 2],
    [5.4, 0.6, -172, -Math.PI / 2],
    [35.6, -3.6, -271, Math.PI / 2],
    [48.6, -12, -377.5, -Math.PI / 2],
    [47.4, -13.6, -513, -Math.PI / 2],
  ];
  for (const [x, y, z, yaw] of vents) props.push({ kind: 'vent', x, y, z, yaw });

  // Direction marks give the flat panels a sense of speed.
  for (let x = 14.5; x < 30; x += 3.6) props.push({ kind: 'wallMark', x, y: 1.25, z: -207.985, yaw: 0 });
  for (let z = -252; z > -269; z -= 3.6) props.push({ kind: 'wallMark', x: 49.985, y: -0.75, z, yaw: Math.PI / 2 });

  // Solid footprints for everything tall or chunky the props draw.
  for (const prop of props) {
    if (prop.kind === 'mast') post(prop.x, prop.y, prop.z, 0.72, prop.height);
    else if (prop.kind === 'antenna') post(prop.x, prop.y, prop.z, 0.14, prop.height);
    else if (prop.kind === 'vent') post(prop.x, prop.y, prop.z, 0.46, 1.7);
    else if (prop.kind === 'frame') {
      post(prop.x - prop.width / 2, prop.y, prop.z, 0.18, prop.height);
      post(prop.x + prop.width / 2, prop.y, prop.z, 0.18, prop.height);
    }
  }
  // Floor-level pipe runs are a low kerb you step over.
  block(-9.38, -9.02, 0, 0.36, -23, -6, 'white', { hidden: true });
  block(-6.36, -5.84, 0.6, 1.0, -138.9, -124, 'white', { hidden: true });
  block(5.9, 6.5, 0.6, 1.0, -188, -142, 'white', { hidden: true });

  // ------------------------------------------------ gameplay volumes
  const checkpoints: Checkpoint[] = [
    {
      name: 'Orientation',
      zone: zone(-10, 10, -1, 3, -10, 10),
      spawn: new Vector3(0, 0, 7),
      yaw: 0,
      killY: -9,
    },
    {
      name: 'Rooftops',
      zone: zone(-8, 8, -0.6, 4, -72, -49),
      spawn: new Vector3(0, 0, -51),
      yaw: 0,
      killY: -10,
    },
    {
      name: 'The Ducts',
      zone: zone(-7, 7, 0.4, 4, -190, -123.5),
      spawn: new Vector3(0, 0.6, -125),
      yaw: 0,
      killY: -9,
    },
    {
      name: 'The Crossing',
      zone: zone(-7, 14, -0.6, 3, -208, -193.5),
      spawn: new Vector3(-4, -0.4, -207.25),
      yaw: EAST,
      killY: -11,
    },
    {
      name: 'The Weave',
      zone: zone(28, 52, -2.7, 1, -214, -192),
      spawn: new Vector3(42, -2.4, -198),
      yaw: 0,
      killY: -12,
    },
    {
      name: 'Second Wind',
      zone: zone(34, 50, -3.8, -1.6, -300, -266),
      spawn: new Vector3(42, -3.6, -267.5),
      yaw: 0,
      killY: -12,
    },
    {
      name: 'The Descent',
      zone: zone(32, 52, -1, 3, -336, -303.5),
      spawn: new Vector3(42, -0.8, -306),
      yaw: 0,
      killY: -23,
    },
    {
      name: 'Home Stretch',
      zone: zone(34, 50, -12.2, -8, -406, -370),
      spawn: new Vector3(42, -12, -381),
      yaw: 0,
      killY: -23,
    },
    {
      name: 'Final Approach',
      zone: zone(35, 49, -12.6, -9, -504, -469.5),
      spawn: new Vector3(42, -12.4, -471.5),
      yaw: 0,
      killY: -23,
    },
  ];

  const hint = (z: Zone, text: string): Hint => ({ zone: z, text });
  const hints: Hint[] = [
    hint(zone(-10, 10, -1, 3, -3, 12), 'WASD to move · hold SHIFT to sprint'),
    hint(zone(-10, 10, -1, 3, -12.4, -3), 'SPACE to hop the red bar · or press E to vault it'),
    hint(zone(-10, 10, -1, 3, -25, -14), 'While sprinting, press C (or CTRL) to slide under'),
    hint(zone(-10, 10, -1, 3, -46, -32), 'Sprint, then SPACE at the red edge'),
    hint(zone(-9, 6, -2, 2, -120, -108), 'Higher roof: jump at it and keep holding W to climb'),
    hint(zone(-7, 7, 0, 4, -139, -125), 'Slide early. Jumping out of a slide keeps your speed'),
    hint(zone(-7, 12, -1, 3, -208, -193.5), 'Jump beside the red wall and hold W to run it · SPACE leaps off'),
    hint(zone(34, 50, -3, 1, -228.5, -216), 'Press E just before a red bar to vault it'),
    hint(zone(34, 50, -3, 1, -251.5, -242), 'Wall on your right: jump at the edge and hold W'),
    hint(zone(34, 50, -4, 0, -298, -284), 'SPACE on the red springboard for extra height'),
    hint(zone(32, 52, -1, 3, -336, -316), 'Jump into the red cable to ride it down'),
    hint(zone(34, 50, -13, -9, -406, -380), 'Last stretch. Sprint for the red gate'),
  ];

  const world = new CollisionWorld();
  for (const b of blocks) {
    if (!b.solid) continue;
    world.add({
      minX: b.x0,
      maxX: b.x1,
      minY: b.y0,
      maxY: b.y1,
      minZ: b.z0,
      maxZ: b.z1,
      runnable: b.runnable,
      noMantle: b.noMantle,
    });
  }

  return {
    world,
    blocks,
    props,
    ramps,
    ziplines,
    checkpoints,
    hints,
    finish: zone(30, 54, -14.5, -8, -584, -568.5),
  };
}
