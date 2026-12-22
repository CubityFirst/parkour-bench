/**
 * The course: "Calder Heights", a courier run across the rooftops of a fictional city.
 *
 * Route: north (-Z) off the start roof, over the gap roofs, east (+X) through the vent
 * field, north along the two wall runs, then east down the zipline to the red gate.
 * Jump distances are built around player/tuning.ts (a sprint jump covers about 6 m on the
 * flat) and tests/course.test.ts runs the whole route to prove it can be finished.
 */
import type { Box, Checkpoint, Decor, Heading, HintZone, LevelData, Solid, SolidStyle, Zipline } from './types';

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({
  minX: x0,
  maxX: x1,
  minY: y0,
  maxY: y1,
  minZ: z0,
  maxZ: z1,
});

export function createLevel(): LevelData {
  const solids: Solid[] = [];
  const decor: Decor[] = [];
  const hints: HintZone[] = [];
  const checkpoints: Checkpoint[] = [];

  const add = (style: SolidStyle, b: Box, extra: Partial<Solid> = {}): void => {
    solids.push({ ...b, ...extra, style, id: solids.length + 1 });
  };
  /** A whole building from street level up to a flat roof. */
  const tower = (x0: number, x1: number, z0: number, z1: number, top: number) =>
    add('tower', box(x0, x1, 0, top, z0, z1));
  /** An overhead duct to slide under, spanning a roof. Clearance fits only a crouched body. */
  const slideGate = (x0: number, x1: number, z0: number, z1: number, floor: number) => {
    add('redDuct', box(x0, x1, floor + 1.15, floor + 4.6, z0, z1));
  };
  const arrow = (x: number, y: number, z: number, heading: Heading) =>
    decor.push({ type: 'arrow', x, y, z, heading });
  const stripe = (x: number, y: number, z: number, w: number, d: number) =>
    decor.push({ type: 'stripe', x, y, z, w, d });
  const hint = (id: string, zone: Box, text: string) => hints.push({ id, zone, text });

  // ------------------------------------------------ 1. Movement tutorial (heading -Z)
  tower(-9, 9, -52, 8, 60);
  add('redBlock', box(-9, 9, 60, 60.95, -19, -18.2));
  slideGate(-9, 9, -35, -34, 60);
  add('hut', box(-9, -5, 60, 63.4, -2, 7));
  add('ac', box(5.4, 8.4, 60, 61.7, -12, -7));
  add('ac', box(-8.4, -6, 60, 61.3, -28, -24));
  add('tank', box(5.6, 8.6, 60, 64.2, 2, 5));
  add('pylon', box(5.8, 8.2, 60, 71, -49, -46.6));
  decor.push({ type: 'pipe', from: { x: 5.9, y: 70.5, z: -47 }, to: { x: 5.2, y: 60.05, z: -51.6 }, radius: 0.07, red: true });
  decor.push({ type: 'grate', x: -3.2, y: 60, z: -8, w: 3, d: 3.4 });
  add('rail', box(-9, -8.88, 60, 61, -16, -3));
  add('rail', box(8.88, 9, 60, 61, -32, -14));
  arrow(0, 60, -6, '-z');
  arrow(0, 60, -26, '-z');
  arrow(0, 60, -45, '-z');
  stripe(0, 60, -51.55, 7, 0.7);
  decor.push({ type: 'flag', x: -8.6, y: 60, z: -50, height: 4 });

  hint('move', box(-9, 9, 59, 64, -5, 8), 'WASD to move  ·  mouse to look');
  hint('sprint', box(-9, 9, 59, 64, -12, -5), 'Hold SHIFT to sprint');
  hint('vault', box(-9, 9, 59, 64, -18.2, -12), 'E to vault the red barrier, or SPACE to jump it');
  hint('slide', box(-9, 9, 59, 64, -34, -23), 'Sprint, then hold C (or CTRL) to slide under');
  hint('gap', box(-9, 9, 59, 64, -52, -39), 'Sprint and press SPACE at the edge');

  tower(-8, 8, -78, -55, 60);
  add('ac', box(-7.6, -5, 60, 61.5, -70, -64));
  add('pylon', box(5.4, 7.6, 60, 72, -73, -70.8));
  decor.push({ type: 'grate', x: -2.6, y: 60, z: -60, w: 2.6, d: 3 });
  arrow(0, 60, -68, '-z');
  stripe(0, 60, -77.55, 6, 0.7);

  // ------------------------------------------------ 2. Rooftop jumps
  tower(-7, 7, -100, -82.5, 59.2);
  add('ac', box(4, 6.6, 59.2, 60.7, -94, -89));
  arrow(0, 59.2, -91, '-z');
  stripe(0, 59.2, -99.55, 6, 0.7);

  tower(-8, 8, -124, -105.5, 58.4);
  add('tank', box(-7.6, -4.8, 58.4, 62.2, -115, -112));
  add('pad', box(-2.2, 2.2, 58.4, 58.72, -124, -121), { facing: '-z' });
  arrow(0, 58.4, -112, '-z');
  decor.push({ type: 'flag', x: 7.6, y: 58.4, z: -123.5, height: 4 });
  hint('pad', box(-8, 8, 57, 63, -123, -108), 'Jump from the red ramp for extra height');

  tower(-10, 10, -152, -128, 60.6);
  add('ac', box(-10, -5.5, 60.6, 63, -152, -146));
  decor.push({ type: 'flag', x: 9.6, y: 60.6, z: -151, height: 4.5 });
  decor.push({ type: 'grate', x: -5, y: 60.6, z: -138, w: 3, d: 3 });
  add('ac', box(-9.5, -6.5, 60.6, 62, -134, -130));
  decor.push({ type: 'sign', x: 4.5, y: 60.6, z: -150.5, heading: '+x' });
  arrow(0, 60.6, -134, '+x');
  arrow(2, 60.6, -140, '+x');
  arrow(7, 60.6, -140, '+x');
  stripe(9.55, 60.6, -140, 0.7, 8);
  checkpoints.push({
    id: 1,
    name: 'The Vent Field',
    trigger: box(-10, 10, 60.4, 66, -152, -128),
    spawn: { x: -3, y: 60.6, z: -140 },
    yaw: -Math.PI / 2,
  });

  // ------------------------------------------------ 3. Sliding challenge (heading +X)
  tower(14, 80, -148, -132, 60);
  slideGate(28, 29.4, -148, -132, 60);
  add('ac', box(35.5, 37.5, 60, 61.05, -148, -139));
  slideGate(44, 49, -148, -132, 60);
  add('redBlock', box(55.5, 56.2, 60, 60.85, -148, -132));
  slideGate(64, 65.4, -148, -132, 60);
  add('ac', box(70, 74, 60, 61.6, -148, -145.4));
  add('ac', box(70, 74, 60, 61.6, -134.6, -132));
  arrow(20, 60, -136, '+x');
  arrow(40, 60, -136, '+x');
  arrow(60, 60, -140, '+x');
  arrow(75, 60, -140, '+x');
  stripe(79.55, 60, -140, 0.7, 9);
  for (const [from, to] of [[15, 35.2], [37.8, 55.2], [56.5, 63.6]]) {
    decor.push({ type: 'pipe', from: { x: from, y: 60.25, z: -147.5 }, to: { x: to, y: 60.25, z: -147.5 }, radius: 0.22, red: false });
  }
  hint('vents', box(16, 28, 59, 64, -148, -132), 'Keep your speed: slide under, vault over');

  tower(84, 104, -158, -130, 60);
  add('hut', box(100, 104, 60, 63.4, -136, -130));
  add('ac', box(85, 87.5, 60, 61.5, -156, -150));
  arrow(92, 60, -141, '+x');
  arrow(96.8, 60, -145, '-z');
  arrow(98, 60, -153, '-z');
  checkpoints.push({
    id: 2,
    name: 'The Long Wall',
    trigger: box(84, 104, 59.8, 66, -150, -130),
    spawn: { x: 98.2, y: 60, z: -137 },
    yaw: 0,
  });

  // ------------------------------------------------ 4. Wall run
  add('wallTower', box(99, 104, 0, 68, -174, -155), { runnable: true });
  hint('wallrun', box(90, 99, 59, 65, -158, -144), 'Jump beside the red wall and hold W to run along it');

  tower(86, 104, -200, -171, 59.5);
  arrow(96, 59.5, -178, '-z');
  checkpoints.push({
    id: 3,
    name: 'Crosswind',
    trigger: box(86, 104, 59.3, 66, -182, -171),
    spawn: { x: 94.5, y: 59.5, z: -175.5 },
    yaw: 0,
  });

  // ------------------------------------------------ 5. Combination
  add('redBlock', box(86, 104, 59.5, 60.5, -185, -184.2));
  add('ac', box(101, 104, 59.5, 61.2, -196, -190));
  arrow(95, 59.5, -193, '-z');
  stripe(95, 59.5, -199.55, 9, 0.7);
  hint('combo', box(86, 104, 58, 65, -182, -174), 'Vault, jump, slide, climb, wall run');

  tower(86, 104, -232, -204.5, 59.5);
  slideGate(86, 104, -212, -211, 59.5);
  add('redLedge', box(86, 104, 59.5, 61.6, -232, -222));
  arrow(95, 59.5, -218, '-z');
  arrow(91, 61.6, -226, '-z');
  arrow(89.8, 61.6, -229.5, '-z');
  hint('climb', box(86, 104, 58.5, 63, -222, -214.5), 'Jump at the high ledge and hold W to climb');
  add('wallTower', box(84, 89, 0, 69, -253, -224), { runnable: true });
  hint('kick', box(89, 98, 61, 66, -232, -223), 'Run the left wall, then SPACE to kick off to the right');

  tower(91.5, 112, -268, -246, 60);
  add('redBlock', box(102.4, 103.2, 60, 60.95, -268, -246));
  add('hut', box(105, 109, 60, 63.4, -250, -246));
  arrow(96, 60, -256, '+x');
  arrow(108, 60, -256, '+x');
  stripe(111.55, 60, -256, 0.7, 9);
  checkpoints.push({
    id: 4,
    name: 'The Drop Line',
    trigger: box(91.5, 112, 59.8, 66, -268, -246),
    spawn: { x: 95, y: 60, z: -256 },
    yaw: -Math.PI / 2,
  });

  // ------------------------------------------------ 6. Final sprint (heading +X)
  tower(117, 140, -268, -244, 60.4);
  add('ac', box(122, 126, 60.4, 62, -268, -263));
  add('tank', box(130, 133, 60.4, 64.4, -247.5, -244.5));
  arrow(128, 60.4, -256, '+x');
  arrow(136, 60.4, -256, '+x');
  const zipline: Zipline = { from: { x: 138.6, y: 63.9, z: -256 }, to: { x: 198, y: 52.6, z: -256 } };
  add('mast', box(137.9, 138.2, 60.4, 65.2, -257.9, -257.6));
  decor.push({ type: 'pipe', from: { x: 138.05, y: 64.9, z: -257.75 }, to: { x: 138.6, y: 63.9, z: -256 }, radius: 0.09, red: true });
  hint('zip', box(128, 140, 59, 66, -263, -249), 'Jump up into the cable to ride it');

  tower(192, 214, -268, -244, 49.6);
  add('ac', box(206, 209, 49.6, 51.2, -247.5, -244));
  arrow(204, 49.6, -256, '+x');
  stripe(213.55, 49.6, -256, 0.7, 9);
  checkpoints.push({
    id: 5,
    name: 'Home Stretch',
    trigger: box(192, 214, 49.4, 55, -268, -244),
    spawn: { x: 197, y: 49.6, z: -256 },
    yaw: -Math.PI / 2,
  });

  tower(219.5, 240, -266, -246, 48.8);
  slideGate(228, 229.2, -266, -246, 48.8);
  arrow(222, 48.8, -256, '+x');
  arrow(235, 48.8, -256, '+x');
  stripe(239.55, 48.8, -256, 0.7, 9);

  // Climb onto the raised plant deck, then drop off its far end.
  tower(245, 272, -268, -244, 49);
  add('redBlock', box(253, 253.8, 49, 49.95, -268, -244));
  add('redLedge', box(261, 272, 49, 50.8, -268, -244));
  arrow(248.5, 49, -256, '+x');
  arrow(257, 49, -256, '+x');
  arrow(266, 50.8, -256, '+x');
  stripe(271.55, 50.8, -256, 0.7, 9);

  tower(278.2, 316, -266, -246, 48.8);
  slideGate(292, 293.2, -266, -246, 48.8);
  add('ac', box(299, 301.5, 48.8, 49.85, -266, -255.2));
  slideGate(306, 307.4, -266, -246, 48.8);
  add('tank', box(311, 313.6, 48.8, 52.4, -266, -263));
  arrow(282, 48.8, -256, '+x');
  arrow(288, 48.8, -256, '+x');
  arrow(297, 48.8, -253.6, '+x');
  arrow(312.5, 48.8, -256, '+x');
  stripe(315.55, 48.8, -256, 0.7, 2);
  checkpoints.push({
    id: 6,
    name: 'Last Light',
    trigger: box(278.2, 316, 48.6, 55, -266, -246),
    spawn: { x: 281, y: 48.8, z: -256 },
    yaw: -Math.PI / 2,
  });

  // A narrow bridge: keep straight and hop the red pipe halfway.
  add('bridge', box(316, 348, 48.2, 48.8, -256.9, -255.1));
  add('redDuct', box(331.6, 332.2, 48.8, 49.35, -256.9, -255.1));
  arrow(320, 48.8, -256, '+x');

  tower(348, 360, -264, -248, 48.8);
  arrow(352, 48.8, -256, '+x');
  stripe(359.55, 48.8, -256, 0.7, 9);

  tower(366, 400, -270, -242, 47.4);
  add('redBlock', box(374, 374.8, 47.4, 48.35, -270, -242));
  add('hut', box(396, 400, 47.4, 51.2, -260, -252));
  arrow(369, 47.4, -256, '+x');
  arrow(381, 47.4, -256, '+x');
  arrow(386, 47.4, -256, '+x');
  decor.push({ type: 'finishGate', x: 389, y: 47.4, z: -256, width: 9, heading: '+x' });
  // The gate posts are solid; their mesh comes from the gate itself.
  add('mast', box(388.75, 389.25, 47.4, 52.4, -260.75, -260.25), { hidden: true });
  add('mast', box(388.75, 389.25, 47.4, 52.4, -251.75, -251.25), { hidden: true });
  decor.push({ type: 'flag', x: 392, y: 47.4, z: -265, height: 5 });
  decor.push({ type: 'flag', x: 392, y: 47.4, z: -247, height: 5 });
  // Landmark: a red crane beyond the finish, visible from most of the course.
  decor.push({ type: 'crane', x: 420, z: -262, baseY: 0, height: 96 });

  // Fictional advertising on the sides of the route.
  decor.push({ type: 'billboard', x: -9.05, y: 55, z: -28, w: 12, h: 6, heading: '-x', variant: 0 });
  decor.push({ type: 'billboard', x: 47, y: 55, z: -131.95, w: 14, h: 6, heading: '+z', variant: 1 });
  decor.push({ type: 'billboard', x: 85.95, y: 54, z: -188, w: 12, h: 7, heading: '-x', variant: 2 });

  return {
    solids,
    decor,
    ziplines: [zipline],
    checkpoints,
    hints,
    // Only the gate opening counts.
    finish: box(389, 396, 47, 56, -260.5, -251.5),
    start: { pos: { x: 0, y: 60, z: 3 }, yaw: 0 },
    killHeight: (x) => (x > 140 ? 36 : 47),
  };
}
