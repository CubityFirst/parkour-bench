/**
 * "Meridian Heights": the one hand-built course.
 *
 * The route runs north (-Z) over the first rooftops, turns east (+X) across the vent field,
 * turns north again for the wall runs, crosses a street on a cable and finishes on an
 * eastward sprint. Every number here is checked by tests/route.test.ts, which runs the
 * course with the real movement code.
 */
import type { BoxDef, BoxStyle, CheckpointDef, DecorDef, HintDef, LevelData, Vec3Tuple, Volume } from './types.ts';

const STREET = 0;
/** Roof height of the vent field. */
const VENT = 41.4;
/** Clearance under a slide duct, and how far up it reaches (too tall to climb). */
export const DUCT_CLEARANCE = 1.15;
const DUCT_TOP = 3.9;

const HALF_PI = Math.PI / 2;
/** Yaw looking east (+X). */
const EAST = -HALF_PI;

export function createLevel(): LevelData {
  const boxes: BoxDef[] = [];
  const decor: DecorDef[] = [];

  const box = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    style: BoxStyle,
    extra: Partial<BoxDef> = {},
  ): void => {
    boxes.push({ min: [x0, y0, z0], max: [x1, y1, z1], style, ...extra });
  };

  /** A building from the street up to its roof. */
  const tower = (x0: number, x1: number, z0: number, z1: number, top: number, style: BoxStyle = 'tower-white'): void =>
    box(x0, x1, STREET, top, z0, z1, style);

  /** A prop sitting on a roof at height `roof`. */
  const prop = (x0: number, x1: number, z0: number, z1: number, roof: number, height: number, style: BoxStyle): void =>
    box(x0, x1, roof, roof + height, z0, z1, style);

  /** Slide duct spanning the running line, with a support post at each end. */
  const duct = (x0: number, x1: number, z0: number, z1: number, roof: number, style: BoxStyle = 'duct-red'): void => {
    box(x0, x1, roof + DUCT_CLEARANCE, roof + DUCT_TOP, z0, z1, style);
    const alongX = x1 - x0 >= z1 - z0;
    const t = 0.3;
    if (alongX) {
      box(x0, x0 + t, roof, roof + DUCT_CLEARANCE, z0, z1, 'post');
      box(x1 - t, x1, roof, roof + DUCT_CLEARANCE, z0, z1, 'post');
    } else {
      box(x0, x1, roof, roof + DUCT_CLEARANCE, z0, z0 + t, 'post');
      box(x0, x1, roof, roof + DUCT_CLEARANCE, z1 - t, z1, 'post');
    }
  };

  const stripe = (x: number, roof: number, z: number, w: number, d: number): void => {
    decor.push({ kind: 'stripe', pos: [x, roof, z], size: [w, 0, d], color: 'red' });
  };
  const chevron = (x: number, roof: number, z: number, yaw: number): void => {
    decor.push({ kind: 'chevron', pos: [x, roof, z], size: [1.6, 0, 1.8], yaw, color: 'red' });
  };
  const flag = (x: number, roof: number, z: number, height = 4, yaw = 0): void => {
    decor.push({ kind: 'flag', pos: [x, roof, z], size: [1.6, height, 0.9], yaw, color: 'red' });
  };
  const antenna = (x: number, roof: number, z: number, height = 6): void => {
    decor.push({ kind: 'antenna', pos: [x, roof, z], size: [0.6, height, 0.6] });
  };
  const billboard = (x: number, y: number, z: number, w: number, h: number, yaw: number, text: string, color: 'red' | 'white' | 'blue'): void => {
    decor.push({ kind: 'billboard', pos: [x, y, z], size: [w, h, 0.25], yaw, text, color });
  };
  const door = (x: number, roof: number, z: number, yaw: number): void => {
    decor.push({ kind: 'door', pos: [x, roof, z], size: [1.4, 2.5, 0.12], yaw, color: 'red' });
  };
  const pipe = (from: Vec3Tuple, to: Vec3Tuple, radius: number, color: 'red' | 'white' | 'dark' = 'red'): void => {
    decor.push({ kind: 'pipe', pos: from, to, size: [radius * 2, 0, radius * 2], color });
  };

  // ---------------------------------------------------------------------------------------
  // 1. Launch deck: run, jump, slide, first short gap.
  // ---------------------------------------------------------------------------------------
  tower(-11, 11, -60, 8, 40);
  // Stair head behind the start, with the red door the run begins at.
  prop(-6, 6, 5, 8, 40, 3.4, 'stairwell');
  door(0, 40, 4.94, Math.PI);
  // Hurdle: jump or vault.
  prop(-11, 11, -18.4, -17.9, 40, 0.65, 'pipe-red');
  // First slide.
  duct(-11, 11, -36, -34, 40);
  prop(-11, -7.5, -13, -8, 40, 1.6, 'ac');
  prop(7.5, 11, -28, -23, 40, 1.6, 'ac');
  prop(7, 11, -50, -44, 40, 2.6, 'tank');
  prop(-11, -10.85, -59, -38, 40, 1.05, 'railing');
  prop(10.85, 11, -22, 4, 40, 1.05, 'railing');
  flag(-9.5, 40, -57);
  flag(9.5, 40, -57);
  antenna(-9, 40, 6);
  stripe(0, 40, -59.55, 14, 0.7);
  chevron(0, 40, -53, 0);
  chevron(0, 40, -10, 0);

  // ---------------------------------------------------------------------------------------
  // 2. Rooftop jumps: three gaps, a narrow bridge and a springboard leap.
  // ---------------------------------------------------------------------------------------
  tower(-10, 10, -90, -65, 40, 'tower-stone');
  prop(-10, -6.5, -76, -71, 40, 1.5, 'ac');
  prop(6, 10, -86, -80, 40, 1.1, 'skylight');
  stripe(0, 40, -89.55, 12, 0.7);
  chevron(1, 40, -82, 0);

  tower(-8, 12, -114, -95, 39.6);
  prop(-8, -3, -108, -100, 39.6, 3.2, 'stairwell');
  door(-2.94, 39.6, -104, HALF_PI);
  prop(8, 12, -103, -99, 39.6, 1.5, 'ac');
  flag(10.5, 39.6, -112);
  chevron(2.2, 39.6, -109, 0);

  // Narrow bridge.
  box(1.0, 3.4, 39.25, 39.6, -128, -114, 'bridge');
  pipe([1.05, 39.5, -128], [1.05, 39.5, -114], 0.09);
  pipe([3.35, 39.5, -128], [3.35, 39.5, -114], 0.09);

  tower(-6, 12, -152, -128, 39.6, 'tower-stone');
  prop(-6, -2, -140, -134, 39.6, 1.5, 'ac');
  prop(8, 12, -146, -141, 39.6, 2.4, 'tank');
  // Springboard up to the higher corner roof.
  box(-0.2, 4.6, 39.6, 39.78, -151.4, -147.2, 'spring', { spring: 1.55 });
  chevron(2.2, 39.6, -143, 0);

  // Corner platform: the blank wall ahead and the arrows turn the runner east.
  tower(-6, 14, -178, -157, 41.6);
  prop(-6, 12, -178, -176.6, 41.6, 4.2, 'white');
  billboard(2, 42.4, -176.52, 10, 2.6, 0, 'HALCYON WATER', 'blue');
  chevron(3, 41.6, -169, EAST);
  chevron(9, 41.6, -168, EAST);
  stripe(13.55, 41.6, -168, 0.7, 12);
  flag(-4.5, 41.6, -160, 4.5);
  antenna(-4, 41.6, -174, 7);

  // ---------------------------------------------------------------------------------------
  // 3. Vent field: slide under ducts, hop the barrier, keep the speed.
  // ---------------------------------------------------------------------------------------
  tower(19, 74, -178, -158, VENT, 'tower-white');
  duct(28, 29.6, -178, -158, VENT);
  prop(40, 40.5, -178, -158, VENT, 0.9, 'barrier-red');
  duct(50, 54, -178, -158, VENT, 'duct-white');
  duct(65, 66.6, -178, -158, VENT);
  prop(33, 36, -178, -173, VENT, 1.6, 'ac');
  prop(44, 47, -163, -158, VENT, 1.6, 'ac');
  prop(57, 61, -178, -174, VENT, 1.6, 'ac');
  prop(58, 61, -161, -158, VENT, 1.2, 'skylight');
  pipe([19.5, VENT + 0.25, -177.6], [73.5, VENT + 0.25, -177.6], 0.22);
  pipe([50, VENT + 3.9, -178], [50, VENT + 3.9, -158], 0.16, 'white');
  chevron(23, VENT, -168, EAST);
  chevron(45, VENT, -168, EAST);
  chevron(61, VENT, -168, EAST);
  stripe(73.55, VENT, -168, 0.7, 12);

  // ---------------------------------------------------------------------------------------
  // 4. The long wall: a gap no jump can cross.
  // ---------------------------------------------------------------------------------------
  tower(80, 96, -180, -156, 40.6, 'tower-stone');
  prop(96, 97, -175, -156, 40.6, 3.4, 'white');
  prop(80, 84, -180, -175, 40.6, 1.5, 'ac');
  // Runnable wall on the right-hand side.
  box(96, 97, 30, 45.8, -196, -175, 'wallrun', { runnable: true });
  chevron(87, 40.6, -166, 0);
  chevron(94.2, 40.6, -172, 0);
  chevron(94.8, 40.6, -176.5, 0);
  stripe(91, 40.6, -179.55, 10, 0.7);
  flag(82, 40.6, -158, 4.5);

  // ---------------------------------------------------------------------------------------
  // 5. Combination: vault, jump, vault, slide, wall run, climb.
  // ---------------------------------------------------------------------------------------
  tower(82, 96, -214, -193.6, 39.6);
  prop(82, 96, -206.5, -206, 39.6, 1.0, 'barrier-red');
  stripe(89, 39.6, -213.55, 10, 0.7);
  chevron(89, 39.6, -201, 0);

  tower(82, 96, -246, -218.5, 39.6, 'tower-stone');
  prop(82, 96, -225.6, -224.8, 39.6, 1.05, 'barrier-red');
  duct(82, 96, -232.5, -231, 39.6);
  chevron(86, 39.6, -237, 0);
  chevron(83.4, 39.6, -242, 0);
  stripe(87, 39.6, -245.55, 10, 0.7);
  // Runnable wall on the left-hand side.
  box(81, 82, 29.6, 45, -262, -241, 'wallrun', { runnable: true });

  tower(82, 96, -268, -259, 39.9);
  // The ledge to climb.
  tower(82, 96, -292, -268, 41.8, 'tower-stone');
  stripe(89, 41.8, -268.35, 12, 0.7);
  pipe([82.1, 41.74, -267.9], [95.9, 41.74, -267.9], 0.1);
  for (const x of [86, 89, 92]) pipe([x, 40.2, -267.9], [x, 41.7, -267.9], 0.06);
  chevron(89, 39.9, -263.5, 0);

  // ---------------------------------------------------------------------------------------
  // 6. Cable crossing and final sprint.
  // ---------------------------------------------------------------------------------------
  prop(92.15, 92.65, -290.2, -289.7, 41.8, 4.6, 'post');
  decor.push({ kind: 'mast', pos: [92.4, 41.8, -289.95], size: [1.2, 9, 1.2], color: 'red' });
  box(91.8, 93.0, 41.8, 50.8, -290.55, -289.35, 'hidden');
  prop(82, 85.5, -288, -282, 41.8, 1.5, 'ac');
  chevron(89, 41.8, -277, 0);
  chevron(89, 41.8, -283, 0);
  stripe(89, 41.8, -289.4, 3, 1.2);
  flag(95, 41.8, -270);

  tower(78, 104, -374, -336, 31.5);
  prop(92.15, 92.65, -349.9, -349.4, 31.5, 5.2, 'post');
  decor.push({ kind: 'mast', pos: [92.4, 31.5, -349.65], size: [1.2, 8, 1.2], color: 'red' });
  box(91.8, 93.0, 31.5, 39.5, -350.25, -349.05, 'hidden');
  prop(78, 100, -374, -372.6, 31.5, 5, 'white');
  billboard(89, 32.6, -372.52, 14, 3.4, 0, 'ORBIT NOODLE CO.', 'red');
  prop(80, 84, -368, -362, 31.5, 1.5, 'ac');
  chevron(94, 31.5, -352, EAST);
  chevron(99, 31.5, -352, EAST);
  stripe(103.55, 31.5, -352, 0.7, 14);

  tower(109, 131, -364, -340, 31.2, 'tower-stone');
  prop(119, 119.6, -364, -340, 31.2, 1.0, 'barrier-red');
  prop(123, 127, -364, -360, 31.2, 1.5, 'ac');
  stripe(130.55, 31.2, -352, 0.7, 14);
  chevron(113, 31.2, -352, EAST);

  tower(136.5, 160, -364, -340, 30.6);
  duct(146, 147.6, -364, -340, 30.6);
  box(156.8, 159.4, 30.6, 30.78, -356, -348, 'spring', { spring: 1.55 });
  chevron(141, 30.6, -352, EAST);
  chevron(153, 30.6, -352, EAST);

  tower(167.5, 206, -364, -340, 31.6, 'tower-stone');
  prop(174, 178, -364, -361, 31.6, 1.5, 'ac');
  prop(178, 182, -343, -340, 31.6, 1.2, 'skylight');
  flag(190, 31.6, -341.5, 6, EAST);
  flag(190, 31.6, -362.5, 6, EAST);
  chevron(172, 31.6, -352, EAST);
  chevron(183, 31.6, -352, EAST);
  decor.push({ kind: 'finish', pos: [192, 31.6, -352], size: [3, 7, 12], yaw: EAST, color: 'red' });
  stripe(192, 31.6, -352, 2.4, 12);
  for (const z of [-358, -346]) box(191.25, 192.75, 31.6, 38.6, z - 0.35, z + 0.35, 'hidden');
  prop(202, 206, -364, -340, 31.6, 5.5, 'white');
  billboard(201.9, 33.2, -352, 14, 3.4, -HALF_PI, 'CINNABAR', 'red');

  // ---------------------------------------------------------------------------------------
  // Neighbouring landmarks: far enough from the route to be scenery only.
  // ---------------------------------------------------------------------------------------
  tower(-48, -28, -60, -30, 58, 'tower-glass');
  tower(30, 52, -92, -62, 49, 'tower-white');
  billboard(29.9, 40, -77, 14, 5, -HALF_PI, 'VELLA TRANSIT', 'red');
  tower(-52, -26, -158, -124, 46, 'tower-stone');
  tower(34, 56, -140, -114, 66, 'tower-glass');
  tower(24, 58, -224, -204, 47, 'tower-white');
  tower(116, 140, -190, -160, 61, 'tower-glass');
  tower(120, 142, -262, -232, 44, 'tower-stone');
  billboard(119.9, 34, -247, 16, 6, -HALF_PI, 'SABLE AIR', 'blue');
  tower(44, 66, -300, -262, 55, 'tower-glass');
  tower(58, 72, -350, -320, 27, 'tower-white');
  tower(108, 132, -320, -292, 36, 'tower-stone');
  tower(214, 238, -372, -332, 52, 'tower-glass');
  decor.push({ kind: 'crane', pos: [-70, 44, -230], size: [34, 46, 2], yaw: 0, color: 'red' });
  decor.push({ kind: 'crane', pos: [160, 30, -130], size: [30, 56, 2], yaw: Math.PI, color: 'red' });
  decor.push({ kind: 'mast', pos: [45, 49, -77], size: [2.4, 22, 2.4], color: 'red' });
  decor.push({ kind: 'dish', pos: [-38, 58, -45], size: [3, 3, 3], yaw: 0.6, color: 'white' });
  decor.push({ kind: 'dish', pos: [128, 61, -175], size: [3, 3, 3], yaw: -2.2, color: 'white' });

  const volume = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Volume => ({
    min: [x0, y0, z0],
    max: [x1, y1, z1],
  });

  const checkpoint = (name: string, trigger: Volume, spawn: Vec3Tuple, yaw: number, killY: number): CheckpointDef => ({
    name,
    trigger,
    spawn,
    yaw,
    killY,
  });

  const checkpoints: CheckpointDef[] = [
    checkpoint('Launch deck', volume(-11, 11, 40, 46, -4, 5), [0, 40, 1.5], 0, 31),
    checkpoint('Rooftop jumps', volume(-10, 10, 40, 46, -75, -65), [2.2, 40, -67], 0, 31),
    checkpoint('Vent field', volume(-6, 22, 41.4, 48, -178.4, -157), [1, 41.6, -168], EAST, 33),
    checkpoint('The long wall', volume(80, 89, 40.6, 47, -180, -156), [95.2, 40.6, -159], 0, 31),
    checkpoint('Switchback', volume(82, 96, 39.6, 47, -204, -193.6), [89, 39.6, -196], 0, 30),
    checkpoint('Cable crossing', volume(82, 96, 41.8, 48, -278, -268), [89, 41.8, -270.5], 0, 28),
    checkpoint('Final sprint', volume(78, 104, 31.5, 41, -362, -340), [88, 31.5, -352], EAST, 28),
  ];

  const hint = (text: string, x0: number, x1: number, y0: number, z0: number, z1: number): HintDef => ({
    text,
    ...volume(x0, x1, y0, y0 + 6, z0, z1),
  });

  const hints: HintDef[] = [
    hint('WASD to move · hold SHIFT to sprint', -11, 11, 40, -9, 5),
    hint('SPACE to jump — or press E to vault', -11, 11, 40, -18, -11),
    hint('Sprint, then hold C or CTRL to slide under', -11, 11, 40, -34, -24),
    hint('Jump at the red edge. Hold SPACE to jump higher', -11, 11, 40, -60, -47),
    hint('Red ramps launch you — jump while on it', -6, 12, 39.6, -151.4, -138),
    hint('Keep your speed: slide under, then jump the red barrier', 19, 40, VENT, -178, -158),
    hint('Jump beside the red wall and hold W to run it', 80, 96, 40.6, -180, -165),
    hint('Vault the red barriers with E', 82, 96, 39.6, -205, -196),
    hint('Run the left wall · SPACE near the far end kicks off', 82, 96, 39.6, -246, -234),
    hint('Jump at a ledge to climb it', 82, 96, 39.9, -268, -259),
    hint('Jump into the cable to ride it down', 82, 96, 41.8, -292, -274),
    hint('Last stretch — follow the red', 92, 104, 31.5, -364, -340),
  ];

  return {
    name: 'Meridian Heights',
    boxes,
    decor,
    ziplines: [{ a: [89, 44.4, -289.5], b: [89, 34.2, -352] }],
    checkpoints,
    finish: volume(190.6, 194, 31.6, 42, -364, -340),
    hints,
    floorY: STREET,
  };
}
