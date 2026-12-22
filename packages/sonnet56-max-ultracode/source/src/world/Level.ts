/**
 * "Courier Run 07" - the one hand-built course.
 *
 * Route (the courier starts facing -Z, then turns east, north and finally west toward the beacon):
 *   1 Warm-Up        roof A            run, sprint, vault a duct, slide under ductwork, short gap
 *   2 Rooftops       roofs B-E         four sprint jumps with drops and a rise
 *   3 Ductworks      bridge + roof F   narrow bridge, three slide gates (one long tunnel), a vault
 *   4 The Span       F to G            13.5 m gap, only crossable along the red wall
 *   5 Gauntlet       roofs G-I         vault, slide, wall run, vault, ledge climb, slide, big drop
 *   6 Last Delivery  roofs J-N         vaults, springboard, zipline, finish gate
 *
 * All distances are checked against src/player/tuning.ts by tests/route.test.ts.
 */
import { vec3 } from '../core/math.ts';
import type {
  Checkpoint,
  Face,
  HintZone,
  LevelDefinition,
  Prop,
  Solid,
  SolidColor,
  SolidKind,
  Volume,
  Zipline,
} from './types.ts';

const STREET = -30;
const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;
const NORTH = 0;

export function createLevel(): LevelDefinition {
  const solids: Solid[] = [];
  const props: Prop[] = [];
  /** z of each handrail that is drawn as a pipe and needs hidden collision (added after everything else). */
  const handrails: number[] = [];

  const box = (
    kind: SolidKind,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    color: SolidColor = 'white',
    extra: Partial<Solid> = {},
  ): void => {
    solids.push({
      id: solids.length,
      kind,
      min: vec3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)),
      max: vec3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)),
      color,
      ...extra,
    });
  };

  const volume = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Volume => ({
    min: vec3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)),
    max: vec3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)),
  });

  /** A whole tower; `rims` lists the roof edges that get a low parapet. */
  const building = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    top: number,
    variant: number,
    rims: Face[] = ['north', 'south', 'east', 'west'],
  ): void => {
    box('building', x0, x1, STREET, top, z0, z1, 'white', { variant });
    const h = 0.24;
    const w = 0.3;
    for (const rim of rims) {
      if (rim === 'north') box('parapet', x0, x1, top, top + h, z0, z0 + w);
      if (rim === 'south') box('parapet', x0, x1, top, top + h, z1 - w, z1);
      if (rim === 'west') box('parapet', x0, x0 + w, top, top + h, z0 + w, z1 - w);
      if (rim === 'east') box('parapet', x1 - w, x1, top, top + h, z0 + w, z1 - w);
    }
  };

  /** Overhead ductwork spanning the path: 1.15 m clearance, far too tall to climb over. */
  const gate = (x0: number, x1: number, z0: number, z1: number, roof: number, spanAlong: 'x' | 'z'): void => {
    const bottom = roof + 1.15;
    box('gate', x0, x1, bottom, roof + 5.2, z0, z1, 'white', { noMantle: true, noVault: true });
    const w = 0.4;
    if (spanAlong === 'x') {
      box('post', x0, x0 + w, roof, bottom, z0, z1, 'gray', { noMantle: true, noVault: true });
      box('post', x1 - w, x1, roof, bottom, z0, z1, 'gray', { noMantle: true, noVault: true });
    } else {
      box('post', x0, x1, roof, bottom, z0, z0 + w, 'gray', { noMantle: true, noVault: true });
      box('post', x0, x1, roof, bottom, z1 - w, z1, 'gray', { noMantle: true, noVault: true });
    }
  };

  const unit = (x0: number, x1: number, z0: number, z1: number, roof: number, height: number, color: SolidColor = 'gray'): void => {
    box('unit', x0, x1, roof, roof + height, z0, z1, color);
  };

  /** Railing that keeps the player from wandering off a long edge. Never vaulted by accident. */
  const rail = (x0: number, x1: number, z0: number, z1: number, roof: number): void => {
    box('rail', x0, x1, roof, roof + 1.05, z0, z1, 'gray', { noVault: true, noMantle: true });
  };

  const flag = (x: number, y: number, z: number, yaw: number, color: 'red' | 'orange' = 'orange'): void => {
    props.push({ type: 'flag', pos: vec3(x, y, z), yaw, height: 3.2, color });
  };
  const stripe = (x: number, y: number, z: number, yaw: number, length = 4.5, width = 0.55): void => {
    props.push({ type: 'stripe', pos: vec3(x, y, z), yaw, length, width });
  };
  const arrow = (x: number, y: number, z: number, yaw: number, size = 2.4): void => {
    props.push({ type: 'arrow', pos: vec3(x, y, z), yaw, size });
  };
  const pipe = (from: [number, number, number], to: [number, number, number], radius: number, color: SolidColor): void => {
    props.push({ type: 'pipe', from: vec3(...from), to: vec3(...to), radius, color });
  };
  const antenna = (x: number, y: number, z: number, height: number, color: SolidColor = 'red'): void => {
    props.push({ type: 'antenna', pos: vec3(x, y, z), height, color });
  };
  const grate = (x: number, y: number, z: number, width: number, depth: number): void => {
    props.push({ type: 'grate', pos: vec3(x, y, z), width, depth });
  };
  const vent = (x: number, y: number, z: number, size = 0.5): void => {
    props.push({ type: 'vent', pos: vec3(x, y, z), size });
  };
  /** Red edge on a take-off that faces north, where the far roof would otherwise look continuous. */
  const lipTrim = (x0: number, x1: number, y: number, z: number): void => {
    props.push({ type: 'lipTrim', pos: vec3((x0 + x1) / 2, y, z), yaw: NORTH, length: x1 - x0 });
  };

  // -------------------------------------------------------------------------------------------
  // 1. Warm-Up (roof A, top 24)
  // -------------------------------------------------------------------------------------------
  building(-13, 13, -60, 10, 24, 0);
  box('stairhouse', -4, 4, 24, 27.2, 7, 10, 'white', { face: 'north', noVault: true });
  unit(-12, -8, -11, -7, 24, 1.3);
  unit(8.5, 12, -30.5, -27, 24, 1.1);
  unit(-12, -9.5, -52, -47, 24, 1.2);
  // Small obstacle: jump it or vault it.
  box('duct', -13, 13, 24, 24.85, -22.6, -22, 'red');
  // First slide.
  gate(-13, 13, -40, -38.6, 24, 'x');
  stripe(-2.6, 24, -34, NORTH, 5);
  stripe(2.6, 24, -34, NORTH, 5);
  stripe(0, 24, -55, NORTH, 7, 0.9);
  arrow(0, 24, -49, NORTH);
  grate(4.5, 24, -6, 2.4, 2.4);
  grate(-5, 24, -32, 1.8, 1.8);
  vent(6, 24, -16);
  vent(-7, 24, -44, 0.6);
  pipe([-12.4, 24.3, 6], [-12.4, 24.3, -36], 0.16, 'red');
  pipe([12.4, 24.3, -2], [12.4, 24.3, -36], 0.12, 'gray');
  antenna(10.5, 24, 7, 7);
  flag(-10, 24, -58.5, NORTH);
  flag(10, 24, -58.5, NORTH);

  // -------------------------------------------------------------------------------------------
  // 2. Rooftops (B, C, D, E)
  // -------------------------------------------------------------------------------------------
  building(-11, 11, -88, -63.5, 24, 1);
  unit(-9, -4.5, -81, -77, 24, 1.4);
  unit(4, 9, -74.5, -71, 24, 1.2);
  box('stairhouse', 8, 11, 24, 26.8, -68, -64.5, 'white', { face: 'west', noVault: true });
  stripe(0, 24, -84.5, NORTH, 6, 0.9);
  lipTrim(-11, 11, 24.24, -88.03);
  arrow(0, 24, -78, NORTH);
  vent(-6, 24, -68);

  building(-9, 9, -113, -93, 22.5, 2);
  unit(-2, 2, -104, -102.5, 22.5, 1.0, 'red');
  rail(-9, -8.85, -110, -96, 22.5);
  rail(8.85, 9, -110, -96, 22.5);
  stripe(0, 22.5, -109.5, NORTH, 6, 0.9);
  flag(-7.5, 22.5, -94.5, NORTH, 'red');
  flag(7.5, 22.5, -94.5, NORTH, 'red');
  grate(-4.5, 22.5, -99, 2, 2);

  building(-10, 10, -137, -118, 23.2, 3);
  unit(-9, -5, -128, -124, 23.2, 1.6);
  unit(5, 9, -133, -130, 23.2, 1.0);
  rail(-10, -9.85, -135, -121, 23.2);
  rail(9.85, 10, -135, -121, 23.2);
  stripe(0, 23.2, -133.5, NORTH, 6, 0.9);
  lipTrim(-10, 10, 23.44, -137.03);
  flag(-8.5, 23.2, -120, NORTH, 'red');
  flag(8.5, 23.2, -120, NORTH, 'red');
  antenna(-8, 23.2, -122, 6, 'gray');
  pipe([9.4, 23.5, -120], [9.4, 23.5, -134], 0.14, 'red');

  building(-11, 11, -170, -143, 21.5, 0, ['south', 'west']);
  // Corner billboard: blocks running straight on and announces the turn.
  box('billboard', -11, 11, 21.5, 27.6, -171.2, -170, 'white', { face: 'south', variant: 0, noMantle: true, noVault: true });
  box('stairhouse', -11, -7.5, 21.5, 24.4, -170, -165, 'white', { face: 'east', noVault: true });
  unit(-10.5, -7, -150, -146.5, 21.5, 1.3);
  arrow(0, 21.5, -152, NORTH, 2.2);
  arrow(1.5, 21.5, -156.8, EAST, 3);
  stripe(7.5, 21.5, -156.75, EAST, 6, 0.9);
  flag(-9.5, 21.5, -144.5, NORTH, 'red');
  flag(9.5, 21.5, -144.5, NORTH, 'red');

  // -------------------------------------------------------------------------------------------
  // 3. Ductworks (bridge E to F, then roof F heading east)
  // -------------------------------------------------------------------------------------------
  box('ledge', 11, 15.5, 20.62, 21.0, -158.1, -155.4, 'gray', { noMantle: true });
  for (const z of [-158.1, -155.4]) {
    pipe([10.6, 21.9, z], [15.9, 21.4, z], 0.07, 'red');
    handrails.push(z);
  }

  building(15.5, 84, -168, -146, 20.5, 1, ['north', 'west']);
  gate(26, 27.5, -168, -146, 20.5, 'z');
  box('duct', 34, 34.8, 20.5, 21.35, -168, -146, 'red');
  gate(42, 49, -168, -146, 20.5, 'z');
  gate(58, 59.5, -168, -146, 20.5, 'z');
  unit(52, 54.5, -168, -161, 20.5, 1.2);
  unit(52, 54.5, -151, -146, 20.5, 1.2);
  unit(65, 69, -168, -164, 20.5, 1.4);
  rail(61, 84, -168, -167.85, 20.5);
  stripe(20, 20.5, -157, EAST, 5);
  stripe(39, 20.5, -157, EAST, 4);
  arrow(31, 20.5, -157, EAST);
  arrow(55.5, 20.5, -156, EAST);
  grate(63, 20.5, -163, 2.2, 2.2);
  vent(30, 20.5, -165, 0.6);
  vent(37, 20.5, -149, 0.5);
  pipe([16, 20.8, -167.4], [25, 20.8, -167.4], 0.18, 'red');
  pipe([28, 20.8, -167.4], [41, 20.8, -167.4], 0.18, 'gray');
  antenna(18, 20.5, -166, 8);

  // -------------------------------------------------------------------------------------------
  // 4. The Span (red wall along the south side of a 13.5 m gap)
  // -------------------------------------------------------------------------------------------
  box('wall', 80, 102, STREET, 27, -146, -144.8, 'red', { runnable: true, noMantle: true, noVault: true });
  props.push({ type: 'wallArrow', pos: vec3(83, 21.4, -146), yaw: EAST, face: 'north', size: 1.1 });
  props.push({ type: 'wallArrow', pos: vec3(91, 21.4, -146), yaw: EAST, face: 'north', size: 1.1 });
  // The painted run-ups must cross when followed exactly, even looking straight along the wall.
  stripe(78, 20.5, -147.2, -Math.PI / 2 - 0.12, 8, 0.6);
  arrow(72, 20.5, -148.3, -Math.PI / 2 - 0.2, 2.4);

  building(97.5, 124, -172, -146, 20, 2, ['south']);
  box('billboard', 124, 125.2, 20, 26.2, -172, -146, 'white', { face: 'west', variant: 1, noMantle: true, noVault: true });
  unit(99, 103, -172, -168, 20, 1.5);
  unit(118, 122.5, -151, -147, 20, 1.2);
  flag(99, 20, -147.5, EAST, 'red');
  flag(99, 20, -170.5, EAST, 'red');
  arrow(111, 20, -163, NORTH, 3);
  stripe(111, 20, -168.5, NORTH, 5, 0.9);
  vent(121, 20, -166, 0.6);

  // -------------------------------------------------------------------------------------------
  // 5. Gauntlet (roofs H, I1, I2 heading north)
  // -------------------------------------------------------------------------------------------
  building(102, 120, -206, -176.5, 19, 3, ['south', 'east']);
  box('duct', 102, 120, 19, 20.05, -186.6, -186, 'red');
  gate(102, 120, -197, -195, 19, 'x');
  arrow(108, 19, -200, NORTH + 0.35, 2.4);
  // Close enough to the wall to latch on, and just clear of the slide gate's west post.
  stripe(102.85, 19, -202, NORTH, 5, 0.6);
  vent(116, 19, -181);
  grate(115, 19, -191, 2, 2);

  box('wall', 100.8, 102, STREET, 25.5, -224, -201.5, 'red', { runnable: true, noMantle: true, noVault: true });
  props.push({ type: 'wallArrow', pos: vec3(102, 21.2, -204), yaw: NORTH, face: 'east', size: 1.8 });
  props.push({ type: 'wallArrow', pos: vec3(102, 21.2, -214), yaw: NORTH, face: 'east', size: 1.8 });

  building(102, 122, -236, -219.5, 18.5, 0, ['east']);
  box('duct', 102, 122, 18.5, 19.45, -228.6, -228, 'red');
  flag(120.5, 18.5, -221, NORTH, 'red');

  building(102, 122, -252, -236, 20.7, 1, ['east', 'west']);
  box('ledge', 102, 122, 20.5, 20.7, -236.25, -236, 'red');
  gate(102, 122, -245, -243.5, 20.7, 'x');
  stripe(112, 20.7, -249.5, NORTH, 4, 0.9);
  lipTrim(102, 122, 20.7, -252.055);
  antenna(120, 20.7, -250, 7);
  vent(105, 20.7, -240);

  // -------------------------------------------------------------------------------------------
  // 6. Last Delivery (roofs J, K, L, M, N heading west)
  // -------------------------------------------------------------------------------------------
  building(100, 124, -285, -257, 15.5, 2, ['south', 'east']);
  box('billboard', 100, 124, 15.5, 22, -286.2, -285, 'white', { face: 'south', variant: 2, noMantle: true, noVault: true });
  box('stairhouse', 120, 124, 15.5, 18.6, -263, -258, 'white', { face: 'west', noVault: true });
  unit(118, 122, -283, -279, 15.5, 1.3);
  arrow(112, 15.5, -266, NORTH, 2.2);
  arrow(108.5, 15.5, -271, WEST, 3);
  stripe(103.5, 15.5, -271, WEST, 6, 0.9);
  grate(117, 15.5, -275, 2.4, 2.4);

  building(73, 95, -283, -259, 15, 3);
  box('duct', 85, 85.7, 15, 15.85, -283, -259, 'red');
  box('duct', 78.2, 78.9, 15, 15.85, -283, -259, 'red');
  stripe(76, 15, -271, WEST, 4.5, 0.9);
  flag(93.5, 15, -260.5, WEST, 'red');
  flag(93.5, 15, -281.5, WEST, 'red');
  vent(90, 15, -263, 0.6);
  antenna(92, 15, -281, 6, 'gray');

  building(45, 68.5, -282, -260, 15.6, 0);
  unit(58, 62, -282, -277, 15.6, 1.5);
  unit(57, 60, -264, -260, 15.6, 1.1);
  props.push({ type: 'springboard', pos: vec3(46.6, 15.6, -271), yaw: WEST, width: 5, length: 3 });
  stripe(53, 15.6, -271, WEST, 6, 0.7);
  arrow(58, 15.6, -271, WEST);
  flag(66.5, 15.6, -261.5, WEST, 'red');
  flag(66.5, 15.6, -280.5, WEST, 'red');

  building(14, 37.5, -283, -259, 16.8, 1, ['north', 'south', 'east']);
  props.push({ type: 'cableAnchor', pos: vec3(15.6, 16.8, -271), yaw: WEST, height: 2.5 });
  arrow(27, 16.8, -271, WEST, 3);
  stripe(22, 16.8, -271, WEST, 6, 0.9);
  unit(30, 34, -283, -278, 16.8, 1.3);
  unit(24, 27, -263, -259, 16.8, 1.0);
  flag(36, 16.8, -261, WEST, 'red');
  flag(36, 16.8, -281, WEST, 'red');

  building(-52, -16, -286, -256, 9.5, 2);
  props.push({ type: 'cableAnchor', pos: vec3(-22, 9.5, -271), yaw: WEST, height: 2.5 });
  props.push({ type: 'finishGate', pos: vec3(-40, 9.5, -271), yaw: WEST, width: 14 });
  stripe(-30, 9.5, -271, WEST, 10, 1.4);
  arrow(-34, 9.5, -271, WEST, 3.4);
  unit(-51, -46, -285, -280, 9.5, 2.2);
  unit(-30, -26, -261, -257, 9.5, 1.3);
  flag(-40, 9.5, -262.5, WEST, 'red');
  flag(-40, 9.5, -279.5, WEST, 'red');
  antenna(-50, 9.5, -258, 9);

  // The landmark the courier is delivering to.
  props.push({ type: 'beacon', pos: vec3(-86, STREET, -271), height: 118 });

  const ziplines: Zipline[] = [{ id: 0, from: vec3(15.6, 19.3, -271), to: vec3(-22, 12.0, -271) }];
  const springboards: Volume[] = [volume(45, 48.6, 15.5, 16.4, -273.5, -268.5)];

  const checkpoints: Checkpoint[] = [
    { index: 0, name: 'Warm-Up', spawn: vec3(0, 24, 4.5), yaw: NORTH, trigger: volume(-4, 4, 23.5, 29, 0, 7) },
    { index: 1, name: 'Rooftops', spawn: vec3(0, 24, -66), yaw: NORTH, trigger: volume(-11, 11, 23.5, 30, -73, -63.5) },
    // All of roof E and the west end of roof F: a long leap from roof D can land there without touching E.
    { index: 2, name: 'Ductworks', spawn: vec3(-3, 21.5, -156.75), yaw: EAST, trigger: volume(-11, 20, 20, 28, -170, -143) },
    { index: 3, name: 'The Span', spawn: vec3(62.5, 20.5, -155), yaw: EAST, trigger: volume(60.5, 68, 20, 27, -168, -146) },
    { index: 4, name: 'Gauntlet', spawn: vec3(111, 20, -155), yaw: NORTH, trigger: volume(97.5, 124, 19.5, 27, -172, -146) },
    // Reaches over roof K as well: a long jump from I2 can clear roof J, and must still start the last section.
    { index: 5, name: 'Last Delivery', spawn: vec3(113, 15.5, -271), yaw: WEST, trigger: volume(73, 124, 14.5, 22, -285, -257) },
  ];

  /** A zone over a surface at height `y`; `below` reaches down for hints that must survive a drop. */
  const hint = (id: string, x0: number, x1: number, y: number, z0: number, z1: number, text: string, below = 0.5): HintZone => ({
    id,
    volume: volume(x0, x1, y - below, y + 5, z0, z1),
    text,
  });
  const hints: HintZone[] = [
    hint('move', -13, 13, 24, -4, 7, '[W][A][S][D] Move  ·  Mouse to look'),
    hint('sprint', -13, 13, 24, -13, -4, 'Hold [Shift] to sprint'),
    hint('obstacle', -13, 13, 24, -21.9, -13, '[Space] to jump the red duct, or [E] to vault it'),
    hint('slide', -13, 13, 24, -38.6, -29, 'Sprint, then hold [C] to slide under'),
    hint('gap', -13, 13, 24, -60, -46, 'Sprint and [Space] across the gap'),
    hint('takeoff', -11, 11, 24, -88, -79, 'Red paint marks the take-off'),
    hint('turn', -11, 11, 21.5, -168, -146, 'Follow the red arrows'),
    hint('tunnel', 36, 42, 20.5, -168, -146, 'A slide keeps your speed. Stay low'),
    hint('wall', 68, 84, 20.5, -168, -146, 'Sprint along the red wall, [Space] near the edge, keep holding [W]'),
    hint('walljump', 100, 118, 19, -206.5, -188, 'Wall run again: hug the red wall, [Space] at the edge, hold [W]'),
    hint('climb', 102, 122, 18.5, -236, -229, '[Space] at the red ledge and pull yourself up'),
    // Stays up all the way down to roof J, even from a flat-out jump.
    hint('roll', 102, 122, 20.7, -265, -245, 'Jump, then hold [C] in the air to roll on landing', 5.7),
    hint('ducts', 74, 96, 15, -283, -259, '[E] vaults the ducts, then [Space] over the gap behind them'),
    hint('springboard', 48.6, 62, 15.6, -282, -260, 'Sprint over the red ramp to launch'),
    hint('zipline', 14, 33, 16.8, -283, -259, 'Jump into the cable, or press [E] beneath it'),
  ];

  // Collision for the drawn handrails, in short level steps that follow each pipe's slope. Every step is
  // low enough to walk onto from roof E (an end face there would stop a runner dead) and too high to
  // walk over from the deck. Added last so the towers keep their ids, which pick their facade tint.
  for (const z of handrails) {
    for (let i = 0; i < 5; i++) {
      const x = 11 + i * 0.9;
      const pipeTop = 21.9 - (0.5 * (x + 0.45 - 10.6)) / 5.3 + 0.07;
      box('barrier', x, x + 0.9, 21, pipeTop, z - 0.07, z + 0.07, 'red', { noMantle: true, noVault: true });
    }
  }

  return {
    name: 'Courier Run 07',
    solids,
    props,
    ziplines,
    springboards,
    checkpoints,
    finish: volume(-44, -38.5, 9, 16, -286, -256),
    hints,
    streetY: STREET,
  };
}
