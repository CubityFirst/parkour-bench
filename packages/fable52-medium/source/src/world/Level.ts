import { CollisionWorld } from './CollisionWorld.ts';

/**
 * Level layout as plain data (no rendering), so the same description feeds
 * the collision world, the renderer and the headless route simulation.
 *
 * The course runs along -Z. Layout code works in "d" = distance travelled, with z = -d.
 */
export type PieceKind =
  | 'building' // white rooftop block with a windowed facade below
  | 'tower' // tall blue glass office building (wall-run walls)
  | 'white'
  | 'grey'
  | 'dark'
  | 'red'
  | 'rail';

export interface Piece {
  kind: PieceKind;
  minX: number; maxX: number;
  minY: number; maxY: number;
  minZ: number; maxZ: number;
  solid: boolean;
}

export interface Checkpoint {
  index: number;
  label: string;
  /** Spawn position (feet). */
  x: number; y: number; z: number;
  /** Trigger half-width around x. */
  halfWidth: number;
}

export interface Hint {
  minD: number;
  maxD: number;
  text: string;
}

export interface LevelData {
  pieces: Piece[];
  checkpoints: Checkpoint[];
  hints: Hint[];
  finish: { minX: number; maxX: number; y: number; z: number };
  killY: number;
  collision: CollisionWorld;
}

const BUILDING_BASE = -140;

export function buildLevel(): LevelData {
  const pieces: Piece[] = [];
  const checkpoints: Checkpoint[] = [];

  const add = (
    kind: PieceKind, x0: number, x1: number, y0: number, y1: number, d0: number, d1: number, solid = true,
  ): void => {
    pieces.push({ kind, minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: -d1, maxZ: -d0, solid });
  };

  /** A building whose roof is the running surface, with low kerbs on the chosen sides. */
  const roof = (x0: number, x1: number, top: number, d0: number, d1: number, kerbL = true, kerbR = true): void => {
    add('building', x0, x1, BUILDING_BASE, top, d0, d1);
    if (kerbL) add('white', x0, x0 + 0.3, top, top + 0.35, d0, d1);
    if (kerbR) add('white', x1 - 0.3, x1, top, top + 0.35, d0, d1);
  };

  /** Machine housings either side of a low red duct: the only way through is to slide. */
  const slideGate = (x0: number, x1: number, top: number, d0: number, d1: number, openX0: number, openX1: number): void => {
    add('white', x0, openX0, top, top + 3.4, d0, d1);
    add('white', openX1, x1, top, top + 3.4, d0, d1);
    add('red', openX0, openX1, top + 1.1, top + 1.75, d0 + 0.3, d1 - 0.3);
    add('grey', openX0, openX1, top + 1.75, top + 3.4, d0 + 0.6, d1 - 0.6);
  };

  /** Thin red floor marking (visual only) used to point at take-off spots. */
  const marker = (x0: number, x1: number, top: number, d0: number, d1: number): void => {
    add('red', x0, x1, top + 0.005, top + 0.03, d0, d1, false);
  };

  const acUnit = (x: number, top: number, d: number, w = 1.6, h = 1.0, l = 1.2): void => {
    add('grey', x - w / 2, x + w / 2, top, top + h, d - l / 2, d + l / 2);
    add('dark', x - w / 2 + 0.15, x + w / 2 - 0.15, top + h, top + h + 0.06, d - l / 2 + 0.15, d + l / 2 - 0.15, false);
  };

  const checkpoint = (label: string, x: number, top: number, d: number, halfWidth: number): void => {
    checkpoints.push({ index: checkpoints.length, label, x, y: top, z: -d, halfWidth });
  };

  // ------------------------------------------------ Section 1: movement tutorial
  roof(-9, 9, 0, -8, 40);
  add('white', -2.6, 2.6, 0, 2.9, -8, -5.6); // stair house behind the spawn
  add('red', -0.65, 0.65, 0, 2.1, -5.6, -5.54, false); // red door
  add('red', -4, 4, 0, 1.0, 13, 13.9); // first vault obstacle
  acUnit(-6.5, 0, 6);
  acUnit(6.3, 0, 18, 2.0, 1.2, 1.4);
  slideGate(-9, 9, 0, 25, 28, -2, 2);
  acUnit(-6, 0, 34);
  marker(-2.5, 2.5, 0, 38.2, 39.8);
  checkpoint('START', 0, 0, -3, 9);

  // ------------------------------------------------ Section 2: rooftop jumps
  roof(-7, 7, 0, 43.5, 62);
  checkpoint('ROOFTOPS', 0, 0, 46, 7);
  acUnit(-4.8, 0, 52, 2.2, 1.3, 1.6);
  add('white', 4.2, 6.7, 0, 2.6, 49, 53); // small plant room
  add('red', 4.14, 4.2, 0, 2.0, 50.4, 51.6, false); // red door
  marker(-1.5, 3.5, 0, 60.2, 61.8);

  roof(-4, 9, -1, 66.5, 84);
  acUnit(-2.2, -1, 75);
  add('red', 7.6, 7.9, -1, 1.6, 70, 70.3); // red standpipe
  marker(2, 7, -1, 82.2, 83.8);

  roof(-1, 11, -0.4, 88.5, 104);
  acUnit(8.6, -0.4, 96, 2.2, 1.2, 1.6);
  acUnit(1.0, -0.4, 99);
  add('rail', -0.7, 4.3, -0.4, 0.65, 103.85, 104);
  add('rail', 5.7, 10.7, -0.4, 0.65, 103.85, 104);
  // Narrow red bridge
  add('red', 4.4, 5.6, -0.7, -0.4, 104, 116);

  // ------------------------------------------------ Section 3: sliding challenge
  roof(-2, 12, -0.4, 116, 160, true, false);
  add('white', 11.7, 12, -0.4, -0.05, 116, 148); // kerb up to the tower
  checkpoint('VENT ROW', 5, -0.4, 119, 7);
  slideGate(-2, 12, -0.4, 126, 129, 3, 7);
  slideGate(-2, 12, -0.4, 137, 140, 1.5, 5.5);
  slideGate(-2, 12, -0.4, 147, 150, 5, 9);

  // ------------------------------------------------ Section 4: wall run
  checkpoint('THE WALL', 8, -0.4, 152, 6);
  add('tower', 12, 26, BUILDING_BASE, 16, 148, 200);
  add('red', 11.95, 12, -0.6, 2.6, 155, 176, false); // red wall-run panel
  marker(10.6, 12, -0.4, 152, 160);
  add('rail', -1.7, 10.2, -0.4, 0.65, 159.85, 160);

  roof(1, 12, -1.2, 171, 200, true, false);
  checkpoint('CROSSING', 8, -1.2, 177, 6);

  // ------------------------------------------------ Section 5: parkour combination
  add('red', 1.3, 11.7, -1.2, -0.1, 187, 187.9); // vault pipe box
  acUnit(3.2, -1.2, 194);
  marker(3, 9, -1.2, 198.2, 199.8);

  roof(1, 10, -1.2, 204.5, 218, false, true);
  add('tower', -13, 1, BUILDING_BASE, 14, 209, 256);
  add('red', 1, 1.05, -1.4, 1.8, 212, 233, false);
  marker(1, 2.4, -1.2, 210, 218);
  add('rail', 2.8, 9.7, -1.2, -0.15, 217.85, 218);

  roof(1, 11, -1.8, 229, 256, false, true);
  slideGate(1, 11, -1.8, 244, 247, 2.5, 6.5);
  // Raised tier that has to be climbed
  roof(1, 11, 0, 256, 274);
  add('red', 1.3, 10.7, -0.22, -0.02, 255.94, 256, false); // red ledge lip
  checkpoint('LAST LEG', 6, 0, 259, 5);

  // ------------------------------------------------ Section 6: final sprint
  acUnit(2.6, 0, 266);
  marker(3.5, 8.5, 0, 272.2, 273.8);
  roof(2, 10, -0.8, 278.5, 292);
  marker(3, 8, -0.8, 290.2, 291.8);
  roof(-1, 8, -1.5, 296.5, 310);
  add('red', -0.7, 7.7, -1.5, -0.55, 302, 302.8); // last vault
  marker(1, 6, -1.5, 308.2, 309.8);
  roof(-2, 10, -2.2, 314.5, 346);
  // Finish arch
  const fTop = -2.2;
  const fD = 334;
  add('red', -0.4, 0, fTop, fTop + 4.2, fD - 0.2, fD + 0.2);
  add('red', 8, 8.4, fTop, fTop + 4.2, fD - 0.2, fD + 0.2);
  add('red', -0.4, 8.4, fTop + 4.2, fTop + 4.7, fD - 0.2, fD + 0.2);
  marker(0, 8, fTop, fD - 0.6, fD + 0.6);
  add('white', -2, 10, fTop, fTop + 3.0, 343.5, 346); // end wall / plant room
  add('red', 3.3, 4.7, fTop, fTop + 2.1, 343.44, 343.5, false);

  const hints: Hint[] = [
    { minD: -8, maxD: 8, text: 'WASD to move · hold SHIFT to sprint' },
    { minD: 8, maxD: 13, text: 'Press E to vault the red block — or SPACE to jump it' },
    { minD: 17, maxD: 25, text: 'Sprint, then hold CTRL or C to slide under the duct' },
    { minD: 30, maxD: 40, text: 'Sprint and hold SPACE for a long jump' },
    { minD: 96, maxD: 104, text: 'Cross the red beam' },
    { minD: 118, maxD: 126, text: 'Chain your slides — keep the speed' },
    { minD: 150.5, maxD: 160, text: 'Jump along the red wall and hold W to wall-run · SPACE to leap off' },
    { minD: 206, maxD: 218, text: 'Wall-run on the left' },
    { minD: 248, maxD: 256, text: 'Jump at the ledge and hold W to climb up' },
    { minD: 316, maxD: 334, text: 'Finish line ahead!' },
  ];

  const collision = new CollisionWorld();
  for (const p of pieces) {
    if (p.solid) collision.add(p.minX, p.maxX, p.minY, p.maxY, p.minZ, p.maxZ);
  }

  return {
    pieces,
    checkpoints,
    hints,
    finish: { minX: 0, maxX: 8, y: fTop, z: -fD },
    killY: -13,
    collision,
  };
}
