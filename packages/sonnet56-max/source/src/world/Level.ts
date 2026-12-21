/**
 * The course, "Delivery 07": six rooftop sections from the courier depot to the
 * drop point. Pure data, shared by the collision world, the mesh builder and
 * the tests.
 *
 * Axes: x is east, z is south (the run starts facing north, toward -z), y is up
 * with 0 at the depot roof. Gaps and heights are tuned to game/config.ts.
 */

import { CollisionWorld, FLAG, type AABB, type Ramp, type RiseDirection } from './CollisionWorld.ts';

export const STREET_Y = -80;

export type FacadeStyle = 'office' | 'curtain' | 'grid' | 'white';
export type Face = '+x' | '-x' | '+z' | '-z';

export type PartKind =
  | 'building'
  | 'penthouse'
  | 'runWall'
  | 'climbBlock'
  | 'acUnit'
  | 'stack'
  | 'duct'
  | 'vault'
  | 'beam'
  | 'railing'
  | 'tank'
  | 'mastBase'
  /** Collision only; drawn as part of a decoration. */
  | 'blocker';

export interface Part {
  kind: PartKind;
  box: AABB;
  flags: number;
  style?: FacadeStyle;
  /** Which face carries the red guide paint. */
  face?: Face;
  /** Roof height a run wall serves. */
  deck?: number;
}

export type Decor =
  | { type: 'chevrons'; x: number; y: number; z: number; yaw: number; count: number }
  | { type: 'pipe'; points: [number, number, number][]; radius: number }
  | { type: 'door'; x: number; y: number; z: number; face: Face }
  | { type: 'sign'; art: string; x: number; y: number; z: number; face: Face; width: number; height: number }
  | { type: 'number'; text: string; x: number; y: number; z: number; yaw: number }
  | { type: 'flag'; x: number; y: number; z: number }
  | { type: 'mast'; x: number; y: number; z: number; height: number }
  | { type: 'gate'; x: number; y: number; z: number; width: number; yaw: number }
  | { type: 'vent'; x: number; y: number; z: number };

export interface Checkpoint {
  name: string;
  trigger: AABB;
  spawn: { x: number; y: number; z: number };
  yaw: number;
  /** Falling below this height while this checkpoint is active means respawn. */
  killY: number;
}

export interface HintZone {
  box: AABB;
  text: string;
  /** Key caps shown before the text. */
  keys: string[];
}

export interface LevelData {
  parts: Part[];
  ramps: Ramp[];
  decor: Decor[];
  checkpoints: Checkpoint[];
  finish: AABB;
  hints: HintZone[];
}

const NORTH = 0;
const EAST = -Math.PI / 2;

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): AABB => ({
  minX: x0,
  maxX: x1,
  minY: y0,
  maxY: y1,
  minZ: z0,
  maxZ: z1,
});

/** Props are too low or too fussy to wall-run on. */
const PROP = FLAG.noWallRun;
/** Barriers that must be slid under or jumped, never climbed. */
const BARRIER = FLAG.noWallRun | FLAG.noMantle | FLAG.noVault;

export function createLevel(): LevelData {
  const parts: Part[] = [];
  const ramps: Ramp[] = [];
  const decor: Decor[] = [];
  const hints: HintZone[] = [];

  const add = (kind: PartKind, b: AABB, flags = 0, extra: Partial<Part> = {}) => {
    parts.push({ kind, box: b, flags, ...extra });
  };
  const building = (x0: number, x1: number, z0: number, z1: number, top: number, style: FacadeStyle) => {
    add('building', box(x0, x1, STREET_Y, top, z0, z1), 0, { style });
  };
  const prop = (kind: PartKind, x0: number, x1: number, base: number, height: number, z0: number, z1: number, flags: number = PROP) => {
    add(kind, box(x0, x1, base, base + height, z0, z1), flags);
  };
  /** Waist-high red obstacle: the thing to vault. */
  const vaultRail = (x0: number, x1: number, base: number, z0: number, z1: number, height = 0.95) => {
    add('vault', box(x0, x1, base, base + height, z0, z1), PROP);
  };
  /** Overhead duct with a slide-sized gap underneath. */
  const duct = (x0: number, x1: number, base: number, z0: number, z1: number, face: Face) => {
    add('duct', box(x0, x1, base + 1.15, base + 2.3, z0, z1), BARRIER, { face });
  };
  const railing = (x0: number, x1: number, base: number, z0: number, z1: number) => {
    add('railing', box(x0, x1, base, base + 1, z0, z1), BARRIER);
  };
  const runWall = (x0: number, x1: number, z0: number, z1: number, top: number, face: Face, deck: number) => {
    add('runWall', box(x0, x1, STREET_Y, top, z0, z1), 0, { style: 'white', face, deck });
    // Red arrow panel marking where to plant your feet.
    const x = face === '-x' ? x0 : x1;
    decor.push({ type: 'sign', art: 'wallrun', x, y: deck + 1.75, z: (z0 + z1) / 2, face, width: z1 - z0 - 3, height: 2.3 });
  };
  const kicker = (x0: number, x1: number, z0: number, z1: number, base: number, rise: RiseDirection, height = 0.45) => {
    ramps.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, baseY: base, topY: base + height, rise });
  };
  const hint = (x0: number, x1: number, y: number, z0: number, z1: number, keys: string[], text: string) => {
    hints.push({ box: box(x0, x1, y - 1, y + 4, z0, z1), keys, text });
  };

  // ── Section 1 · The Depot: run, sprint, jump, vault, slide ────────────────
  building(-9, 9, -48, 10, 0, 'office');
  add('penthouse', box(-4, 4, 0, 3.2, 7, 10), 0, { style: 'white' });
  decor.push({ type: 'door', x: 0, y: 0, z: 7, face: '-z' });
  decor.push({ type: 'sign', art: 'depot', x: 2.5, y: 2.25, z: 7, face: '-z', width: 2.6, height: 1.0 });
  prop('acUnit', 6, 8.6, 0, 1.3, -6, -3);
  prop('acUnit', 6.6, 8.6, 0, 0.9, -12.5, -10);
  prop('tank', -8.6, -6.2, 0, 3.2, -11, -8.4);
  prop('acUnit', -8.6, -6.4, 0, 1.2, -3.4, -1);
  railing(-9, -8.9, 0, -48, 7);
  railing(8.9, 9, 0, -48, 7);
  decor.push({ type: 'chevrons', x: 0, y: 0, z: -4, yaw: NORTH, count: 4 });
  vaultRail(-4.2, 4.2, 0, -19.2, -18.6);
  prop('acUnit', -8.9, -4.2, 0, 1.9, -20.2, -17.8);
  prop('acUnit', 4.2, 8.9, 0, 1.9, -20.2, -17.8);
  duct(-8.9, 8.9, 0, -31, -29.6, '+z');
  kicker(-2.2, 2.2, -48, -45, 0, '-z', 0.35);
  decor.push({ type: 'number', text: '01', x: -5, y: 0, z: -2, yaw: NORTH });
  decor.push({ type: 'vent', x: 7.2, y: 1.35, z: -4.5 });
  hint(-9, 9, 0, -7, 8, ['W', 'A', 'S', 'D'], 'Move — look with the mouse');
  hint(-9, 9, 0, -15, -7, ['SHIFT'], 'Hold to sprint');
  hint(-9, 9, 0, -20, -15, ['E'], 'Vault the red rail — or SPACE over it');
  hint(-9, 9, 0, -31, -21, ['C', 'CTRL'], 'Slide under the duct');
  hint(-9, 9, 0, -48, -34, ['SPACE'], 'Sprint off the red plank to clear the gap');

  // ── Section 2 · Stepping Stones: gaps, a beam and a climb ─────────────────
  building(-7, 7, -68, -51.5, 0, 'curtain');
  prop('acUnit', -6.6, -4.2, 0, 1.1, -61, -58);
  prop('acUnit', 4.4, 6.6, 0, 1.4, -58, -55);
  kicker(-2.5, 2.5, -68, -65, 0, '-z');
  building(-5, 9, -92, -74, -1, 'grid');
  vaultRail(-1, 4, -1, -83, -81.6, 0.9);
  prop('stack', -4.8, -1.6, -1, 2.2, -84, -80);
  prop('stack', 5, 8.8, -1, 1.9, -83, -80);
  building(-4, 8, -112, -98.5, -0.6, 'white');
  prop('acUnit', -3.6, -1.4, -0.6, 1.2, -108, -105);
  prop('tank', 5, 7.6, -0.6, 2.8, -110, -107.4);
  add('beam', box(1.35, 2.65, -0.95, -0.6, -126, -112), PROP);
  decor.push({ type: 'pipe', points: [[3.3, -0.95, -112.4], [3.3, -0.95, -125.6]], radius: 0.22 });
  decor.push({ type: 'pipe', points: [[0.7, -1.6, -111], [0.7, -1.6, -127]], radius: 0.16 });
  building(-6, 12, -142, -126, -0.6, 'office');
  add('climbBlock', box(7, 12, -0.6, 1.3, -142, -126), PROP, { face: '-x' });
  add('penthouse', box(-6, -1.5, -0.6, 2.9, -142, -139), 0, { style: 'white' });
  decor.push({ type: 'door', x: -3.8, y: -0.6, z: -139, face: '+z' });
  add('mastBase', box(3.4, 4.8, -0.6, 0.2, -141.6, -140.2), BARRIER);
  decor.push({ type: 'mast', x: 4.1, y: -0.6, z: -140.9, height: 15 });
  decor.push({ type: 'chevrons', x: 1.2, y: -0.6, z: -134.5, yaw: EAST, count: 3 });
  decor.push({ type: 'number', text: '02', x: -3, y: 0, z: -55, yaw: NORTH });
  hint(-7, 7, 0, -68, -55, ['SHIFT', 'SPACE'], 'Longer gap ahead — keep your speed');
  hint(-5, 9, -1, -92, -76, ['SPACE'], 'Jump late, off the very edge');
  hint(-4, 8, -0.6, -112, -99, ['W'], 'Stay centred on the beam');
  hint(-6, 12, -0.6, -140, -126, ['SPACE'], 'Turn right and jump at the red ledge to climb');

  // ── Section 3 · Duct Alley: slide, hop, slide ─────────────────────────────
  building(16.5, 80, -142, -128, 0, 'grid');
  railing(16.5, 80, 0, -142, -141.9);
  railing(16.5, 80, 0, -128.1, -128);
  duct(27, 28.4, 0, -141.9, -128.1, '-x');
  vaultRail(36, 37, 0, -139, -131, 0.85);
  prop('stack', 35.5, 37.5, 0, 3, -141.9, -139, BARRIER);
  prop('stack', 35.5, 37.5, 0, 3, -131, -128.1, BARRIER);
  duct(43.5, 46.5, 0, -141.9, -128.1, '-x');
  vaultRail(52.5, 53.5, 0, -139.5, -130.5, 0.85);
  prop('stack', 52, 54, 0, 3, -141.9, -139.5, BARRIER);
  prop('stack', 52, 54, 0, 3, -130.5, -128.1, BARRIER);
  duct(59, 66, 0, -141.9, -128.1, '-x');
  kicker(76, 80, -138, -132, 0, '+x');
  decor.push({ type: 'pipe', points: [[17, 0.35, -141.4], [58, 0.35, -141.4], [58, 2.4, -141.4], [68, 2.4, -141.4]], radius: 0.18 });
  decor.push({ type: 'number', text: '03', x: 21, y: 0, z: -131, yaw: EAST });
  decor.push({ type: 'vent', x: 36.5, y: 3.05, z: -140.4 });
  decor.push({ type: 'vent', x: 53, y: 3.05, z: -129.3 });
  hint(16.5, 26, 0, -142, -128, ['C'], 'Slide, hop, slide — don’t lose the flow');
  hint(66, 80, 0, -142, -128, ['SPACE'], 'Off the plank to the next roof');

  // ── Section 4 · The Long Wall: run right, then left ───────────────────────
  building(86, 98, -150, -124, -0.5, 'white');
  runWall(98, 103, -172, -143, 9, '-x', -0.5);
  building(86, 98, -184, -164, -1.6, 'curtain');
  runWall(81, 86, -206, -172, 8, '+x', -1.6);
  building(86, 98, -218, -198, -2.6, 'office');
  prop('acUnit', 86.4, 89, -0.5, 1.5, -130, -126.4);
  decor.push({ type: 'chevrons', x: 91.5, y: -0.5, z: -137, yaw: -0.6, count: 3 });
  decor.push({ type: 'number', text: '04', x: 89, y: -0.5, z: -141, yaw: NORTH });
  hint(86, 98, -0.5, -150, -134, ['SPACE', 'W'], 'Jump along the red wall and keep holding W');
  hint(86, 98, -1.6, -184, -166, ['SPACE'], 'Now the left wall — SPACE kicks off early');

  // ── Section 5 · Crosswind: everything chained together ────────────────────
  building(84, 100, -244, -224, -2.6, 'grid');
  vaultRail(84, 100, -2.6, -230.6, -230);
  vaultRail(84, 100, -2.6, -237.6, -237);
  runWall(100, 105, -264, -238, 6, '-x', -2.6);
  building(88, 100, -276, -258, -3.4, 'curtain');
  duct(88, 100, -3.4, -270, -268.4, '+z');
  railing(88, 88.1, -3.4, -276, -262);
  building(84, 102, -300, -281, -3.4, 'office');
  decor.push({ type: 'number', text: '05', x: 89, y: -2.6, z: -204, yaw: NORTH });
  decor.push({ type: 'vent', x: 85, y: -3.4, z: -297 });
  hint(86, 98, -2.6, -218, -199, ['E', 'SPACE'], 'Chain it: vault, wall run, slide');
  hint(84, 100, -2.6, -244, -238, ['SPACE'], 'Jump to the red wall on your right');
  hint(88, 100, -3.4, -268, -259, ['C', 'SPACE'], 'Slide under, then jump out of the slide');
  hint(84, 102, -3.4, -300, -282, ['W'], 'Turn right — final stretch');
  decor.push({ type: 'chevrons', x: 94, y: -3.4, z: -290, yaw: EAST, count: 4 });

  // ── Section 6 · Last Light: flat out to the drop point ────────────────────
  building(108, 128, -300, -280, -4.4, 'white');
  vaultRail(116, 117, -4.4, -296, -284);
  prop('stack', 115.5, 117.5, -4.4, 2.6, -300, -296, BARRIER);
  prop('stack', 115.5, 117.5, -4.4, 2.6, -284, -280, BARRIER);
  kicker(124, 128, -293, -287, -4.4, '+x');
  building(135, 153, -298, -282, -5.4, 'curtain');
  duct(142, 144, -5.4, -298, -282, '-x');
  building(160, 214, -302, -278, -6.4, 'grid');
  vaultRail(172, 173, -6.4, -296, -284);
  prop('acUnit', 166, 169, -6.4, 1.3, -301.5, -298);
  prop('acUnit', 176, 180, -6.4, 1.5, -282, -278.5);
  prop('tank', 182, 185, -6.4, 3.4, -301.4, -298.4);
  add('penthouse', box(204, 209, -6.4, -2.6, -295, -285), 0, { style: 'white' });
  decor.push({ type: 'door', x: 204, y: -6.4, z: -290, face: '-x' });
  decor.push({ type: 'sign', art: 'drop', x: 204, y: -3.35, z: -290, face: '-x', width: 5.2, height: 1.2 });
  decor.push({ type: 'gate', x: 192, y: -6.4, z: -290, width: 11, yaw: EAST });
  add('blocker', box(191.7, 192.3, -6.4, -1.2, -296, -295.5), BARRIER);
  add('blocker', box(191.7, 192.3, -6.4, -1.2, -284.5, -284), BARRIER);
  add('mastBase', box(210.4, 212, -6.4, -5.2, -291, -289), BARRIER);
  decor.push({ type: 'mast', x: 211.2, y: -6.4, z: -290, height: 34 });
  decor.push({ type: 'flag', x: 189, y: -6.4, z: -281 });
  decor.push({ type: 'flag', x: 189, y: -6.4, z: -299 });
  decor.push({ type: 'number', text: '06', x: 111, y: -4.4, z: -290, yaw: EAST });
  decor.push({ type: 'chevrons', x: 162, y: -6.4, z: -290, yaw: EAST, count: 5 });
  hint(108, 128, -4.4, -300, -280, ['SHIFT'], 'Flat out to the red gate');

  // Small flags that point the way from a distance.
  for (const [x, y, z] of [
    [-8.4, 0, -46],
    [-6.4, 0, -66.6],
    [8.4, -1, -90.6],
    [97.2, -2.6, -216.6],
    [101, -3.4, -298.6],
    [152.4, -5.4, -283],
  ] as const) {
    decor.push({ type: 'flag', x, y, z });
  }

  const checkpoints: Checkpoint[] = [
    {
      name: 'The Depot',
      trigger: box(0, 0, 0, 0, 0, 0),
      spawn: { x: 0, y: 0, z: 4.5 },
      yaw: NORTH,
      killY: -6,
    },
    {
      name: 'Stepping Stones',
      trigger: box(-7, 7, -0.5, 4, -57, -51.5),
      spawn: { x: 0, y: 0, z: -53.5 },
      yaw: NORTH,
      killY: -8,
    },
    {
      name: 'Duct Alley',
      trigger: box(16.5, 23, -0.5, 4.5, -142, -128),
      spawn: { x: 18.5, y: 0, z: -135 },
      yaw: EAST,
      killY: -7,
    },
    {
      name: 'The Long Wall',
      trigger: box(86, 93, -1, 3, -145, -128),
      spawn: { x: 94.5, y: -0.5, z: -131 },
      yaw: NORTH,
      killY: -9,
    },
    {
      name: 'Crosswind',
      trigger: box(86, 98, -3, 1, -208, -198),
      spawn: { x: 92, y: -2.6, z: -201 },
      yaw: NORTH,
      killY: -10,
    },
    {
      name: 'Last Light',
      trigger: box(84, 102, -4, 0, -292, -281),
      spawn: { x: 91, y: -3.4, z: -290 },
      yaw: EAST,
      killY: -13,
    },
  ];

  return {
    parts,
    ramps,
    decor,
    checkpoints,
    finish: box(191.8, 196, -7, -1, -302, -278),
    hints,
  };
}

export function createCollisionWorld(level: LevelData): CollisionWorld {
  const world = new CollisionWorld();
  for (const part of level.parts) world.addBox(part.box, part.flags);
  for (const ramp of level.ramps) world.addRamp(ramp);
  return world;
}
