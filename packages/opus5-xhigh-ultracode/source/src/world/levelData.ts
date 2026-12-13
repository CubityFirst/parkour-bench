import { SURF } from './CollisionWorld';
import { PALETTE } from './Palette';

/**
 * THE LEVEL
 * =========
 * The whole course is authored here as plain data so it can be consumed both by
 * the renderer and by the headless route checker in tools/route-check.ts.
 *
 * The run goes along +X and drifts on Z so it reads as a city block rather than
 * a corridor. Heights step gently downwards, which means every jump has a bit
 * of extra airtime to spare.
 *
 *   S1 tutorial    R1  R2  R3          run, sprint, vault, slide, climb
 *   S2 jumps       R4..R8              five sprinting gaps, 5.4 - 6.8 m
 *   S3 sliding     R9..R12             six full-width vent ducts
 *   S4 wall run    alley A -> R13      12.5 m gap, impossible with a jump
 *   S5 combo       R14..R17            vault, slide, bridge, wall run, climb
 *   S6 sprint      R18..R22            fast finish to the red gate
 *
 * Jump budget used while authoring (see PlayerConfig): sprint 11 m/s, jump
 * 8.4 m/s, gravity 24 m/s^2. A flat sprinting jump covers ~7.6 m and a jump
 * onto a roof 0.8 m lower covers ~8.6 m, so no gap on the critical path is
 * wider than 6.8 m except the two wall-run crossings.
 */

export type PartKind =
  | 'building'
  | 'slab'
  | 'wall'
  | 'glass'
  | 'crate'
  | 'duct'
  | 'ductLeg'
  | 'ac'
  | 'railing'
  | 'pipe'
  | 'door'
  | 'decal'
  | 'antenna'
  | 'gate'
  | 'skylight'
  | 'vent';

export interface PartDef {
  kind: PartKind;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  bottom: number;
  top: number;
  /** 0 means decoration only - no collision. */
  flags: number;
  color?: number;
}

export interface CheckpointDef {
  index: number;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  yaw: number;
  hint: string;
}

export interface RouteStep {
  x: number;
  z: number;
  sprint: boolean;
  action?: 'jump' | 'slide' | 'vault';
  tol?: number;
  note?: string;
}

export interface LevelData {
  parts: PartDef[];
  checkpoints: CheckpointDef[];
  finish: { minX: number; maxX: number; minZ: number; maxZ: number; y: number };
  spawn: { x: number; y: number; z: number; yaw: number };
  route: RouteStep[];
  /** Bounds of the playable rooftops, used to place the background city. */
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

const RED = PALETTE.red;
const RED_DARK = PALETTE.redDark;
const WHITE = PALETTE.white;
const GREY = PALETTE.grey;
const DARK = PALETTE.dark;

/** Facing +X (Three.js forward is -Z rotated by yaw). */
const FACE_X = -Math.PI / 2;

/** Tiny deterministic PRNG so rooftop clutter is varied but reproducible. */
function makeRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildLevel(): LevelData {
  const parts: PartDef[] = [];
  const checkpoints: CheckpointDef[] = [];
  const route: RouteStep[] = [];
  const rand = makeRandom(20260413);

  const add = (
    kind: PartKind,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    bottom: number,
    top: number,
    flags = SURF.SOLID,
    color?: number,
  ): PartDef => {
    const p: PartDef = { kind, minX, maxX, minZ, maxZ, bottom, top, flags, color };
    parts.push(p);
    return p;
  };

  /** A rooftop: the walkable top plus the building shaft below it. */
  const roof = (minX: number, maxX: number, minZ: number, maxZ: number, top: number): void => {
    add('building', minX, maxX, minZ, maxZ, 0, top, SURF.SOLID, WHITE);
  };

  /** Low parapet along a roof edge. Never placed on an edge you jump from. */
  const parapet = (minX: number, maxX: number, minZ: number, maxZ: number, top: number, h = 0.95): void => {
    add('railing', minX, maxX, minZ, maxZ, top, top + h, SURF.SOLID | SURF.NO_MANTLE, WHITE);
  };

  /** Side parapets + back wall for a roof, leaving the +X edge clear. */
  const frame = (minX: number, maxX: number, minZ: number, maxZ: number, top: number): void => {
    parapet(minX, maxX, minZ, minZ + 0.6, top);
    parapet(minX, maxX, maxZ - 0.6, maxZ, top);
  };

  /** Red paint on a roof - navigation only, never collides. */
  const decal = (minX: number, maxX: number, minZ: number, maxZ: number, top: number, color = RED): void => {
    add('decal', minX, maxX, minZ, maxZ, top, top + 0.02, 0, color);
  };

  /** Landing stripe + take-off stripe pair that frames a gap. */
  const takeoff = (x: number, cz: number, top: number): void => decal(x - 1.1, x - 0.12, cz - 4, cz + 4, top);
  const landing = (x: number, cz: number, top: number): void => decal(x + 0.25, x + 1.9, cz - 4, cz + 4, top);

  /** Red vault obstacle. */
  const crate = (cx: number, minZ: number, maxZ: number, top: number, h: number, depth = 1.1): void => {
    add('crate', cx - depth / 2, cx + depth / 2, minZ, maxZ, top, top + h, SURF.SOLID | SURF.VAULT, RED);
  };

  /** Full-width vent duct you have to slide under. 1.15 m of clearance. */
  const duct = (cx: number, minZ: number, maxZ: number, roofTop: number, depth = 2.0): void => {
    const clear = 1.15;
    const thick = 0.85;
    const x0 = cx - depth / 2;
    const x1 = cx + depth / 2;
    add('duct', x0, x1, minZ, maxZ, roofTop + clear, roofTop + clear + thick, SURF.SOLID | SURF.NO_MANTLE, RED);
    add('ductLeg', x0 + 0.1, x1 - 0.1, minZ, minZ + 0.7, roofTop, roofTop + clear, SURF.SOLID | SURF.NO_MANTLE, RED_DARK);
    add('ductLeg', x0 + 0.1, x1 - 0.1, maxZ - 0.7, maxZ, roofTop, roofTop + clear, SURF.SOLID | SURF.NO_MANTLE, RED_DARK);
    // Two guide stripes on the run-up rather than a red carpet: the eye needs
    // a line to follow, not a painted floor.
    const cz = (minZ + maxZ) / 2;
    decal(x0 - 4.4, x0 - 0.5, cz - 1.75, cz - 1.05, roofTop);
    decal(x0 - 4.4, x0 - 0.5, cz + 1.05, cz + 1.75, roofTop);
  };

  const acUnit = (cx: number, cz: number, roofTop: number, w = 1.8, d = 1.4, h = 0.9): void => {
    add('ac', cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, roofTop, roofTop + h, SURF.SOLID, GREY);
  };

  const rooftopDoor = (cx: number, cz: number, roofTop: number): void => {
    add('door', cx - 0.25, cx + 0.25, cz - 0.85, cz + 0.85, roofTop, roofTop + 2.3, SURF.SOLID, RED);
    add('door', cx - 0.45, cx + 0.45, cz - 1.05, cz + 1.05, roofTop, roofTop + 2.5, SURF.SOLID, WHITE);
  };

  const antenna = (cx: number, cz: number, roofTop: number, h = 7): void => {
    add('antenna', cx - 0.14, cx + 0.14, cz - 0.14, cz + 0.14, roofTop, roofTop + h, 0, RED);
    add('antenna', cx - 0.5, cx + 0.5, cz - 0.5, cz + 0.5, roofTop, roofTop + 0.3, 0, GREY);
  };

  const skylight = (minX: number, maxX: number, minZ: number, maxZ: number, roofTop: number): void => {
    add('skylight', minX, maxX, minZ, maxZ, roofTop, roofTop + 0.32, SURF.SOLID, DARK);
  };

  const pipeX = (minX: number, maxX: number, cz: number, y: number): void => {
    add('pipe', minX, maxX, cz - 0.17, cz + 0.17, y, y + 0.34, 0, RED);
  };

  const vent = (cx: number, cz: number, roofTop: number, h = 1.3): void => {
    add('vent', cx - 0.45, cx + 0.45, cz - 0.45, cz + 0.45, roofTop, roofTop + h, SURF.SOLID, GREY);
  };

  /**
   * Scatters clutter over the parts of a roof the player does not run across,
   * so rooftops look lived-in without ever becoming an obstacle course.
   */
  const dress = (minX: number, maxX: number, minZ: number, maxZ: number, top: number, routeZ: number): void => {
    const count = Math.floor((maxX - minX) / 9);
    for (let i = 0; i < count; i++) {
      const x = minX + 4 + rand() * (maxX - minX - 8);
      const side = rand() < 0.5 ? -1 : 1;
      const z = routeZ + side * (6.5 + rand() * Math.max(1, (maxZ - minZ) / 2 - 7));
      if (z < minZ + 2 || z > maxZ - 2) continue;
      const r = rand();
      if (r < 0.34) acUnit(x, z, top, 1.5 + rand() * 1.2, 1.2 + rand() * 0.8, 0.7 + rand() * 0.5);
      else if (r < 0.52) vent(x, z, top, 1.0 + rand() * 0.9);
      else if (r < 0.68) skylight(x - 2.2, x + 2.2, z - 1.8, z + 1.8, top);
      else if (r < 0.8) rooftopDoor(x, z, top);
      else if (r < 0.9) antenna(x, z, top, 5 + rand() * 6);
      else pipeX(x - 6, x + 6, z, top + 0.45);
    }
  };

  const checkpoint = (
    label: string,
    cx: number,
    minZ: number,
    maxZ: number,
    y: number,
    spawnZ: number,
    hint: string,
  ): void => {
    checkpoints.push({
      index: checkpoints.length,
      label,
      minX: cx - 1.8,
      maxX: cx + 1.8,
      minZ,
      maxZ,
      y,
      // Respawn just past the gate, not inside it: the marker is a 2.4 m tall
      // curtain, and spawning in the middle of it fills the screen with red.
      spawnX: cx + 2.4,
      spawnY: y,
      spawnZ,
      yaw: FACE_X,
      hint,
    });
    decal(cx - 0.7, cx + 0.7, minZ, maxZ, y);
  };

  const step = (x: number, z: number, action?: RouteStep['action'], tol = 1.1, note?: string): void => {
    route.push({ x, z, sprint: true, action, tol, note });
  };

  /** Builds one wall-run alley: two faces 2.2 m apart with red paint. */
  const alley = (x0: number, x1: number, cz: number, roofTop: number, bottom: number, top: number): void => {
    const half = 1.1;
    add('wall', x0, x1, cz - half - 4, cz - half, bottom, top, SURF.SOLID | SURF.WALLRUN, WHITE);
    add('wall', x0, x1, cz + half, cz + half + 4, bottom, top, SURF.SOLID | SURF.WALLRUN, WHITE);
    add('decal', x0, x1 - 0.4, cz - half - 0.04, cz - half + 0.02, roofTop + 0.2, roofTop + 3.8, 0, RED);
    add('decal', x0, x1 - 0.4, cz + half - 0.02, cz + half + 0.04, roofTop + 0.2, roofTop + 3.8, 0, RED);
    add('pipe', x0, x1 - 0.4, cz - half - 0.4, cz - half - 0.04, roofTop + 5.0, roofTop + 5.34, 0, RED);
    add('pipe', x0, x1 - 0.4, cz + half + 0.04, cz + half + 0.4, roofTop + 5.0, roofTop + 5.34, 0, RED);
  };

  // ===================================================================
  // SECTION 1 - tutorial
  // ===================================================================
  roof(-8, 42, -15, 15, 60);
  frame(-8, 42, -15, 15, 60);
  parapet(-8.6, -8, -15, 15, 60);
  rooftopDoor(-5.5, 9, 60);
  antenna(-4, -12, 60, 9);
  skylight(8, 14, 8, 13, 60);
  acUnit(6, -11.5, 60);
  pipeX(-8, 16, 13.2, 60.5);
  decal(-6, -1, -1.6, 1.6, 60);
  crate(18, -3.8, 3.8, 60, 1.05);
  duct(29.5, -5.5, 5.5, 60);
  takeoff(42, 0, 60);
  step(14, 0, undefined, 2.0, 'sprint');
  step(16.7, 0, 'vault', 1.0, 'vault the red crate');
  step(25.8, 0, 'slide', 0.9, 'slide under the duct');
  step(40.8, 0, 'jump', 0.8, 'gap 1 (3.6 m)');

  // --- 3.6 m ---------------------------------------------------------
  roof(45.6, 72, -13, 11, 60);
  frame(45.6, 72, -13, 11, 60);
  landing(45.6, -1, 60);
  dress(49, 72, -13, 11, 60, -1);
  checkpoint('SECTION 1 CLEAR', 49, -13, 11, 60, -1, 'Sprint and jump - red paint marks every take-off');
  takeoff(72, -2, 60);
  step(70.8, -2, 'jump', 0.8, 'gap 2 (4.4 m)');

  // --- 4.4 m ---------------------------------------------------------
  roof(76.4, 100, -14, 8, 59.6);
  frame(76.4, 100, -14, 8, 59.6);
  landing(76.4, -3, 59.6);
  dress(80, 100, -14, 8, 59.6, -3);
  // Raised block 1.7 m up: deliberately above vaultMaxHeight (1.5 m) so it can
  // only be climbed, which is how the player meets ledge recovery.
  add('building', 88, 100, -14, 8, 0, 61.3, SURF.SOLID, WHITE);
  add('decal', 87.96, 88.02, -8, 2, 59.7, 61.3, 0, RED);
  decal(88.2, 90.4, -5.4, -0.6, 61.3);
  parapet(88, 100, -14, -13.4, 61.3);
  parapet(88, 100, 7.4, 8, 61.3);
  acUnit(96, 5, 61.3);
  takeoff(100, -3, 61.3);
  step(86.8, -3, undefined, 1.2, 'run at the ledge');
  step(98.8, -3, 'jump', 0.8, 'gap 3 (5.4 m)');

  // ===================================================================
  // SECTION 2 - rooftop jumps
  // ===================================================================
  // --- 5.4 m ---------------------------------------------------------
  roof(105.4, 126, -15, 7, 58.8);
  frame(105.4, 126, -15, 7, 58.8);
  landing(105.4, -4, 58.8);
  dress(109, 126, -15, 7, 58.8, -4);
  crate(119, -8.5, -0.5, 58.8, 1.0);
  takeoff(126, -5, 58.8);
  step(114, -4, undefined, 2.0);
  step(117.7, -4.5, 'vault', 1.0, 'vault');
  step(124.8, -5, 'jump', 0.8, 'gap 4 (6.0 m)');

  // --- 6.0 m ---------------------------------------------------------
  roof(132, 152, -16.5, 5.5, 58.0);
  frame(132, 152, -16.5, 5.5, 58.0);
  landing(132, -6, 58.0);
  dress(136, 152, -16.5, 5.5, 58.0, -6);
  takeoff(152, -7, 58.0);
  step(142, -6, undefined, 2.2);
  step(150.8, -7, 'jump', 0.8, 'gap 5 (6.4 m)');

  // --- 6.4 m ---------------------------------------------------------
  roof(158.4, 178, -18, 4, 57.2);
  frame(158.4, 178, -18, 4, 57.2);
  landing(158.4, -8, 57.2);
  checkpoint('CHECKPOINT', 161, -18, 4, 57.2, -8, 'Keep moving - speed is what carries you across');
  dress(165, 178, -18, 4, 57.2, -8);
  crate(171, -12, -4, 57.2, 1.1);
  takeoff(178, -9, 57.2);
  step(169.7, -8, 'vault', 1.0, 'vault');
  step(176.8, -9, 'jump', 0.8, 'gap 6 (6.6 m)');

  // --- 6.6 m ---------------------------------------------------------
  roof(184.6, 204, -19, 3, 56.4);
  frame(184.6, 204, -19, 3, 56.4);
  landing(184.6, -9, 56.4);
  dress(188, 204, -19, 3, 56.4, -9);
  duct(195, -19, 3, 56.4);
  takeoff(204, -10, 56.4);
  step(192.3, -9, 'slide', 0.9, 'slide');
  step(202.8, -10, 'jump', 0.8, 'gap 7 (6.8 m)');

  // --- 6.8 m ---------------------------------------------------------
  roof(210.8, 232, -20, 2, 55.6);
  frame(210.8, 232, -20, 2, 55.6);
  landing(210.8, -10, 55.6);
  dress(214, 232, -20, 2, 55.6, -10);
  takeoff(232, -10, 55.6);
  step(221, -10, undefined, 2.2);
  step(230.8, -10, 'jump', 0.8, 'gap 8 (5.5 m)');

  // ===================================================================
  // SECTION 3 - sliding challenge
  // ===================================================================
  // --- 5.5 m ---------------------------------------------------------
  roof(237.5, 275, -21, 1, 55.0);
  frame(237.5, 275, -21, 1, 55.0);
  landing(237.5, -10, 55.0);
  checkpoint('SLIDE SECTION', 240.5, -21, 1, 55.0, -10, 'Hold CTRL at speed to slide under the ducts');
  duct(246, -21, 1, 55.0);
  duct(254, -21, 1, 55.0);
  duct(262, -21, 1, 55.0);
  duct(270, -21, 1, 55.0);
  pipeX(238, 274, -0.2, 55.5);
  step(243.4, -10, 'slide', 0.9, 'slide 1');
  step(251.4, -10, 'slide', 0.9, 'slide 2');
  step(259.4, -10, 'slide', 0.9, 'slide 3');
  step(267.4, -9, 'slide', 0.9, 'slide 4');

  // Runway narrowing towards the next block.
  roof(275, 290, -13.2, -4.8, 55.0);
  decal(269, 275, -10.4, -9.6, 55.0);
  decal(269, 275, -8.4, -7.6, 55.0);
  decal(275, 290, -13.2, -12.4, 55.0);
  decal(275, 290, -5.6, -4.8, 55.0);
  takeoff(290, -9, 55.0);
  step(281, -9, undefined, 1.6);
  step(288.8, -9, 'jump', 0.8, 'gap 9 (4.5 m)');

  // --- 4.5 m ---------------------------------------------------------
  roof(294.5, 312, -14, -2, 54.6);
  frame(294.5, 312, -14, -2, 54.6);
  landing(294.5, -8, 54.6);
  checkpoint('KEEP LOW', 297, -14, -2, 54.6, -8, 'Slide, stand, slide again - do not lose your speed');
  duct(302, -14, -2, 54.6);
  crate(306.5, -12, -4, 54.6, 1.0);
  duct(310.5, -14, -2, 54.6, 1.6);
  step(299.4, -8, 'slide', 0.9, 'slide 5');
  step(305.2, -8, 'vault', 1.0, 'vault');
  step(308.1, -8, 'slide', 0.9, 'slide 6');

  // Runway into the alley.
  roof(312, 326, -12.2, -3.8, 54.6);
  decal(312, 326, -12.2, -11.4, 54.6);
  decal(312, 326, -4.6, -3.8, 54.6);
  checkpoint('WALL RUN AHEAD', 316, -12.2, -3.8, 54.6, -8, 'Jump into the alley, then run along the red wall');
  takeoff(326, -8, 54.6);
  step(321, -8, undefined, 1.6);
  step(325.4, -8, 'jump', 0.7, 'leap into the alley');

  // ===================================================================
  // SECTION 4 - wall run (12.5 m, impossible with a plain jump)
  // ===================================================================
  alley(326, 340, -8, 54.6, 44, 70);

  // --- 12.5 m --------------------------------------------------------
  roof(338.5, 362, -16, 0, 54.2);
  frame(338.5, 362, -16, 0, 54.2);
  decal(341, 343.5, -10.5, -5.5, 54.2);
  checkpoint('WALL RUN CLEAR', 343, -16, 0, 54.2, -8, 'Now chain them: vault, slide, wall run');
  dress(346, 362, -16, 0, 54.2, -8);
  crate(354, -11, -4, 54.2, 1.05);
  takeoff(362, -7, 54.2);
  step(348, -8, undefined, 2.2);
  step(352.7, -7.5, 'vault', 1.0, 'vault');
  step(360.8, -7, 'jump', 0.8, 'gap 10 (5.5 m)');

  // ===================================================================
  // SECTION 5 - parkour combination
  // ===================================================================
  // --- 5.5 m ---------------------------------------------------------
  roof(367.5, 386, -15, 1, 53.8);
  frame(367.5, 386, -15, 1, 53.8);
  landing(367.5, -7, 53.8);
  dress(371, 386, -15, 1, 53.8, -7);
  duct(375, -15, 1, 53.8);
  crate(381, -11, -3, 53.8, 1.1);
  takeoff(386, -6, 53.8);
  step(372.4, -7, 'slide', 0.9, 'slide 7');
  step(379.7, -7, 'vault', 1.0, 'vault');
  step(384.8, -6, 'jump', 0.8, 'gap 11 (6.0 m) - aim for the bridge');

  // --- 6.0 m onto a narrow bridge ------------------------------------
  // Narrow enough to read as a bridge, wide enough that a slightly off-line
  // landing does not drop you straight into the street.
  add('slab', 392, 408, -8.8, -3.2, 52.5, 53.2, SURF.SOLID, WHITE);
  add('slab', 394, 396.5, -8.2, -3.8, 49.5, 52.5, 0, GREY);
  add('slab', 403.5, 406, -8.2, -3.8, 49.5, 52.5, 0, GREY);
  add('pipe', 392, 408, -9.04, -8.8, 53.2, 53.52, 0, RED);
  add('pipe', 392, 408, -3.2, -2.96, 53.2, 53.52, 0, RED);
  decal(392, 396.5, -6.6, -5.4, 53.2);
  step(400, -6, undefined, 1.6);
  step(406.4, -6, 'jump', 0.7, 'leap into the second alley');

  // Second alley - 9.5 m.
  alley(407, 419, -6, 53.2, 42, 68);

  // --- 9.5 m ---------------------------------------------------------
  roof(417.5, 436, -14, 4, 53.0);
  frame(417.5, 436, -14, 4, 53.0);
  checkpoint('ALMOST THERE', 421, -14, 4, 53.0, -6, 'One more climb, then sprint for the red gate');
  dress(424, 436, -14, 4, 53.0, -6);
  takeoff(436, -5, 53.0);
  step(427, -6, undefined, 2.0);
  step(434.8, -5, 'jump', 0.8, 'gap 12 (4.6 m) - grab the ledge');

  // --- 4.6 m onto a ledge 1.5 m higher: the ledge-recovery challenge --
  roof(440.6, 460, -12, 6, 54.5);
  frame(440.6, 460, -12, 6, 54.5);
  // Red paint down the climbable face so the move reads before you jump.
  add('decal', 440.54, 440.6, -9, -1, 52.4, 54.5, 0, RED);
  decal(440.8, 443.0, -6.4, -1.6, 54.5);
  dress(446, 460, -12, 6, 54.5, -4);
  takeoff(460, -4, 54.5);
  step(445, -4, undefined, 2.0);
  step(458.8, -4, 'jump', 0.8, 'gap 13 (6.0 m)');

  // ===================================================================
  // SECTION 6 - final sprint
  // ===================================================================
  // --- 6.0 m ---------------------------------------------------------
  roof(466, 484, -10, 8, 53.6);
  frame(466, 484, -10, 8, 53.6);
  landing(466, -3, 53.6);
  checkpoint('FINAL SPRINT', 469, -10, 8, 53.6, -3, 'Four jumps left - do not stop');
  dress(472, 484, -10, 8, 53.6, -3);
  crate(478, -7, 0, 53.6, 0.95);
  takeoff(484, -2, 53.6);
  step(476.7, -3, 'vault', 1.0, 'vault');
  step(482.8, -2, 'jump', 0.8, 'gap 14 (6.4 m)');

  // --- 6.4 m ---------------------------------------------------------
  roof(490.4, 508, -9, 9, 52.8);
  frame(490.4, 508, -9, 9, 52.8);
  landing(490.4, -2, 52.8);
  dress(494, 508, -9, 9, 52.8, -2);
  duct(499, -9, 9, 52.8, 1.6);
  takeoff(508, -1, 52.8);
  step(496.4, -2, 'slide', 0.9, 'slide 8');
  step(506.8, -1, 'jump', 0.8, 'gap 15 (6.8 m)');

  // --- 6.8 m ---------------------------------------------------------
  roof(514.8, 532, -8, 10, 52.0);
  frame(514.8, 532, -8, 10, 52.0);
  landing(514.8, -1, 52.0);
  dress(518, 532, -8, 10, 52.0, -1);
  takeoff(532, 0, 52.0);
  step(523, -1, undefined, 2.0);
  step(530.8, 0, 'jump', 0.8, 'gap 16 (6.0 m)');

  // --- 6.0 m ---------------------------------------------------------
  roof(538, 556, -7, 11, 51.4);
  frame(538, 556, -7, 11, 51.4);
  landing(538, 0, 51.4);
  dress(542, 556, -7, 11, 51.4, 0);
  crate(548, -3, 4, 51.4, 0.95);
  takeoff(556, 1, 51.4);
  step(546.7, 0, 'vault', 1.0, 'vault');
  step(554.8, 1, 'jump', 0.8, 'gap 17 (6.4 m) - the finish');

  // --- 6.4 m - finish roof -------------------------------------------
  roof(562.4, 600, -6, 14, 50.8);
  frame(562.4, 600, -6, 14, 50.8);
  parapet(599.4, 600, -6, 14, 50.8);
  landing(562.4, 2, 50.8);
  dress(584, 600, -6, 14, 50.8, 2);

  // Finish gate: two red pillars and a beam over a red pad.
  add('gate', 575.2, 576.8, -4.6, -3.0, 50.8, 55.4, SURF.SOLID | SURF.NO_MANTLE, RED);
  add('gate', 575.2, 576.8, 8.0, 9.6, 50.8, 55.4, SURF.SOLID | SURF.NO_MANTLE, RED);
  add('gate', 575.2, 576.8, -4.6, 9.6, 55.4, 56.7, 0, RED);
  decal(574.0, 578.0, -3.0, 8.0, 50.8);
  antenna(582, 12, 50.8, 6);
  step(574, 2.5, undefined, 1.6, 'finish');

  return {
    parts,
    checkpoints,
    finish: { minX: 574.6, maxX: 577.4, minZ: -4.6, maxZ: 9.6, y: 50.8 },
    spawn: { x: 0, y: 60, z: 0, yaw: FACE_X },
    route,
    bounds: { minX: -8, maxX: 600, minZ: -24, maxZ: 18 },
  };
}

/** Shown when the run starts, before the first checkpoint. */
export const START_HINT = 'WASD move   SHIFT sprint   SPACE jump   CTRL slide   E vault';

/** Section headings, used by the README and the pause screen. */
export const SECTIONS = [
  'Tutorial',
  'Rooftop jumps',
  'Sliding challenge',
  'Wall run',
  'Parkour combination',
  'Final sprint',
];
