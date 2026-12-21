/**
 * The course, described as data: solid boxes plus markers the renderer dresses up.
 * Route: tutorial roof (-Z) → rooftop jumps → vent crawl → cable bridge → wall run →
 * east-bound combination → final sprint with kicker ramp and cable ride (-Z).
 */
import { CollisionWorld, type BoxStyle } from './CollisionWorld';
import type { Zipline } from '../player/ParkourSystem';

export interface Volume {
  minX: number; maxX: number;
  minZ: number; maxZ: number;
}

export interface Spring extends Volume {
  y: number;
  power: number;
}

export interface Checkpoint extends Volume {
  name: string;
  spawn: { x: number; y: number; z: number };
  yaw: number;
}

export interface Hint extends Volume {
  text: string;
}

export type Decor =
  | { type: 'roof'; minX: number; maxX: number; minZ: number; maxZ: number; top: number }
  | { type: 'rail'; minX: number; maxX: number; minZ: number; maxZ: number; y: number }
  | { type: 'strip'; x: number; y: number; z: number; w: number; d: number }
  | { type: 'arrow'; x: number; y: number; z: number; yaw: number }
  | { type: 'mast'; x: number; y: number; z: number; height: number }
  | { type: 'flag'; x: number; y: number; z: number }
  | { type: 'billboard'; x: number; y: number; z: number; yaw: number; w: number; h: number; art: number }
  | { type: 'pipe'; from: [number, number, number]; to: [number, number, number]; r: number; red: boolean }
  | { type: 'ramp'; x: number; y: number; z: number; w: number; d: number; rise: number }
  | { type: 'gate'; x: number; y: number; z: number; w: number }
  | { type: 'door'; x: number; y: number; z: number; yaw: number };

export interface LevelData {
  world: CollisionWorld;
  zips: Zipline[];
  springs: Spring[];
  checkpoints: Checkpoint[];
  hints: Hint[];
  decor: Decor[];
  finish: Volume & { y: number };
  /** Falling below this height sends the runner back to the last checkpoint. */
  killY: number;
}

export function buildLevel(): LevelData {
  const world = new CollisionWorld();
  const decor: Decor[] = [];
  const zips: Zipline[] = [];
  const springs: Spring[] = [];
  const hints: Hint[] = [];
  const checkpoints: Checkpoint[] = [];
  const EAST = -Math.PI / 2;

  const roof = (minX: number, maxX: number, minZ: number, maxZ: number, top: number) => {
    world.add(minX, 0, minZ, maxX, top, maxZ, 'building');
    decor.push({ type: 'roof', minX, maxX, minZ, maxZ, top });
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, style: BoxStyle, run = false) =>
    world.add(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, style, run);
  const strip = (x: number, y: number, z: number, w: number, d: number) =>
    decor.push({ type: 'strip', x, y, z, w, d });
  const arrow = (x: number, y: number, z: number, yaw = 0) => decor.push({ type: 'arrow', x, y, z, yaw });
  const flag = (x: number, y: number, z: number) => decor.push({ type: 'flag', x, y, z });
  const checkpoint = (name: string, x: number, y: number, z: number, w: number, d: number, yaw = 0) =>
    checkpoints.push({
      name, spawn: { x, y, z }, yaw,
      minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2,
    });
  const hint = (text: string, minX: number, maxX: number, minZ: number, maxZ: number) =>
    hints.push({ text, minX, maxX, minZ, maxZ });

  // ── 1. Warm-up roof ────────────────────────────────────────────────
  roof(-9, 9, -48, 8, 40);
  checkpoint('Start', 0, 40, 3, 18, 8);
  box(0, 40, -16, 18, 0.7, 0.6, 'red');
  // Low service housing to slide under.
  box(0, 41.15, -30, 18, 3.4, 1.2, 'vent');
  strip(0, 41.2, -29.37, 18, 0.08);
  strip(0, 40.02, -47.6, 6, 0.8);
  box(-7, 40, -8, 2.4, 1.6, 3, 'vent');
  box(7, 40, -39, 2.6, 2.4, 4, 'white');
  decor.push({ type: 'door', x: 0, y: 40, z: 7.6, yaw: 0 });
  box(0, 40, 7.8, 3.4, 3.2, 0.3, 'white');
  decor.push({ type: 'mast', x: -7, y: 40, z: -44, height: 14 });
  flag(8.4, 40, -47.4);
  flag(-8.4, 40, -2);
  hint('WASD to move  ·  hold SHIFT to sprint  ·  SPACE to jump the red duct', -9, 9, -13, 8);
  hint('Sprint, then hold C or CTRL to slide under', -9, 9, -28, -19);
  hint('Jump from the red edge', -9, 9, -48, -38);

  // ── 2. Rooftop jumps ───────────────────────────────────────────────
  roof(-9, 9, -70, -51, 40);
  checkpoint('Rooftop jumps', 0, 40, -54, 18, 5);
  strip(0, 40.02, -69.6, 6, 0.8);
  box(-6.5, 40, -62, 3, 1.4, 3, 'vent');
  roof(-6, 6, -90, -74, 40.8);
  strip(0, 40.82, -89.6, 6, 0.8);
  flag(5.4, 40.8, -74.6);
  roof(-4, 10, -110, -95, 39.3);
  strip(1, 39.32, -109.6, 6, 0.8);
  box(8, 39.3, -100, 2.4, 1.8, 3, 'vent');
  roof(-5, 5, -175, -114.5, 39.3);
  decor.push({ type: 'billboard', x: -17, y: 43, z: -84, yaw: 0.9, w: 10, h: 5, art: 0 });

  // ── 3. Vent crawl ──────────────────────────────────────────────────
  checkpoint('Vent crawl', 0, 39.3, -118, 10, 5);
  for (const [z, depth] of [[-131, 1.5], [-145, 4], [-161, 5.5]] as const) {
    box(0, 40.45, z, 10, 3.6, depth, 'vent');
    strip(0, 40.5, z + depth / 2 + 0.03, 10, 0.1);
    decor.push({ type: 'pipe', from: [-5.3, 38, z], to: [-5.3, 44.6, z], r: 0.22, red: true });
    decor.push({ type: 'pipe', from: [5.3, 38, z], to: [5.3, 44.6, z], r: 0.22, red: true });
  }
  arrow(0, 39.32, -124);
  hint('Hold C to slide  ·  keep your speed through the vents', -5, 5, -128, -116);
  flag(-4.4, 39.3, -174);

  // Narrow service bridge.
  box(0, 38.8, -181.5, 2.2, 0.5, 13, 'concrete');
  strip(-1.05, 39.32, -181.5, 0.12, 13);
  strip(1.05, 39.32, -181.5, 0.12, 13);

  // ── 4. Wall run ────────────────────────────────────────────────────
  roof(-8, 8, -208, -188, 39.3);
  checkpoint('Wall run', 0, 39.3, -192, 16, 5);
  world.add(3.4, 30, -220, 4.4, 46, -203, 'wallrun', true);
  strip(3.38, 41.1, -211.5, 0.04, 17);
  arrow(2.2, 39.32, -200, -0.25);
  hint('Jump beside the red wall holding W  ·  SPACE near the far end to leap off', -8, 8, -208, -195);
  decor.push({ type: 'mast', x: -6.5, y: 39.3, z: -204, height: 18 });

  roof(-8, 8, -246, -222, 39.3);
  checkpoint('Combination', 0, 39.3, -227, 16, 6);
  strip(1.8, 39.32, -222.4, 3.5, 0.8);
  decor.push({ type: 'billboard', x: 0, y: 42.4, z: -247, yaw: 0, w: 12, h: 5, art: 1 });
  box(0, 39.3, -246.8, 13, 0.6, 0.6, 'metal');
  arrow(1, 39.32, -237, EAST);

  // ── 5. Combination (heading east) ──────────────────────────────────
  strip(7.6, 39.32, -239, 0.8, 8);
  roof(12, 34, -246, -232, 39.3);
  box(20, 39.3, -239, 0.7, 1.15, 14, 'red');
  hint('E to vault the red barrier', 12, 19, -246, -232);
  world.add(29, 30, -244, 45, 46, -243, 'wallrun', true);
  strip(37, 41.1, -242.98, 16, 0.04);
  arrow(27, 39.32, -240.8, EAST);
  roof(47, 84, -246, -232, 39.3);
  box(57, 40.45, -239, 2.4, 3.6, 14, 'vent');
  strip(55.77, 40.5, -239, 0.06, 14);
  box(65.5, 39.3, -239, 0.7, 1.1, 14, 'red');
  checkpoint('Final sprint', 75, 39.3, -239, 6, 14, 0);
  arrow(76, 39.32, -242);
  decor.push({ type: 'billboard', x: 85, y: 42.6, z: -239, yaw: EAST, w: 11, h: 5, art: 2 });
  box(84.6, 39.3, -239, 0.6, 0.6, 12, 'metal');

  // ── 6. Final sprint ────────────────────────────────────────────────
  strip(76, 39.32, -245.6, 8, 0.8);
  roof(68, 84, -274, -250, 39.3);
  decor.push({ type: 'ramp', x: 76, y: 39.3, z: -272.2, w: 6, d: 3.6, rise: 0.9 });
  springs.push({ minX: 73, maxX: 79, minZ: -274.3, maxZ: -272.4, y: 39.3, power: 11.6 });
  hint('Sprint up the red kicker', 68, 84, -268, -252);
  flag(69, 39.3, -273);
  flag(83, 39.3, -273);

  roof(70, 82, -300, -281, 41.5);
  checkpoint('Cable ride', 76, 41.5, -284, 12, 4);
  zips.push({ a: { x: 76, y: 44.2, z: -297 }, b: { x: 76, y: 38.2, z: -347 } });
  decor.push({ type: 'pipe', from: [73.5, 41.5, -297], to: [73.5, 44.8, -297], r: 0.18, red: true });
  decor.push({ type: 'pipe', from: [73.5, 44.6, -297], to: [76.2, 44.25, -297], r: 0.12, red: true });
  decor.push({ type: 'pipe', from: [79, 36, -347], to: [79, 39, -347], r: 0.18, red: true });
  decor.push({ type: 'pipe', from: [79, 38.8, -347], to: [75.8, 38.2, -347], r: 0.12, red: true });
  hint('Run under the cable to grab it  ·  SPACE to let go', 70, 82, -296, -283);

  roof(68, 84, -358, -338, 36);
  checkpoint('Last gap', 76, 36, -350, 16, 5);
  strip(76, 36.02, -357.6, 8, 0.8);
  // Courier's alley: vault, then slide.
  roof(68, 84, -400, -363, 35.2);
  box(76, 35.2, -377, 16, 1.1, 0.7, 'red');
  box(76, 36.35, -390, 16, 3.6, 3, 'vent');
  strip(76, 36.4, -388.47, 16, 0.1);
  decor.push({ type: 'billboard', x: 93, y: 39, z: -392, yaw: -0.9, w: 10, h: 5, art: 1 });
  strip(76, 35.22, -399.6, 8, 0.8);

  // Plant deck: climb over the red-lipped machine house.
  roof(68, 84, -432, -404.5, 34.2);
  checkpoint('Plant deck', 76, 34.2, -408, 16, 4);
  box(76, 34.2, -420, 16, 1.7, 5, 'white');
  strip(76, 35.9, -417.6, 16, 0.2);
  decor.push({ type: 'pipe', from: [68, 35.76, -417.44], to: [84, 35.76, -417.44], r: 0.11, red: true });
  arrow(76, 34.22, -412);
  hint('Jump at the ledge to climb it', 68, 84, -417, -409);

  // Second wall run, this time on the left.
  world.add(71.6, 25, -444, 72.6, 41, -427, 'wallrun', true);
  strip(72.62, 36, -435.5, 0.04, 17);
  arrow(74, 34.22, -425, 0.25);
  hint('Wall on your left: jump beside it holding W', 68, 84, -431, -423);

  roof(68, 84, -478, -446, 34.2);
  checkpoint('Home stretch', 76, 34.2, -451, 16, 5);
  box(76, 34.2, -463, 16, 1.1, 0.7, 'red');
  strip(76, 34.22, -477.6, 8, 0.8);

  roof(68, 84, -520, -483, 33.4);
  decor.push({ type: 'gate', x: 76, y: 33.4, z: -508, w: 9 });
  box(71.2, 33.4, -508, 0.6, 5, 0.6, 'red');
  box(80.8, 33.4, -508, 0.6, 5, 0.6, 'red');
  box(76, 33.4, -518, 8, 5, 2, 'white');
  decor.push({ type: 'door', x: 76, y: 33.4, z: -516.97, yaw: 0 });
  decor.push({ type: 'mast', x: 81.5, y: 33.4, z: -517, height: 24 });
  flag(69, 33.4, -484);
  flag(83, 33.4, -484);

  // Railings guard the roof sides that are not part of the route.
  const rail = (minX: number, minZ: number, maxX: number, maxZ: number, y: number) => {
    world.add(minX, y, minZ, maxX, y + 1.05, maxZ, 'hidden');
    decor.push({ type: 'rail', minX, maxX, minZ, maxZ, y });
  };
  rail(-9, -47, -8.85, 8, 40);
  rail(8.85, -47, 9, 8, 40);
  rail(-9, 7.85, -1.8, 8, 40);
  rail(1.8, 7.85, 9, 8, 40);
  rail(-9, -70, -8.85, -51, 40);
  rail(8.85, -70, 9, -51, 40);
  rail(68, -273, 68.15, -250, 39.3);
  rail(83.85, -273, 84, -250, 39.3);
  rail(68, -520, 68.15, -483, 33.4);
  rail(83.85, -520, 84, -483, 33.4);

  // Collision for visible props: billboards, lattice masts and cable posts.
  world.add(-6, 39.3, -247.3, 6, 45, -246.7, 'hidden');
  world.add(84.5, 39.3, -244.5, 85.3, 45.2, -233.5, 'hidden');
  for (const d of decor) {
    if (d.type === 'mast') world.add(d.x - 0.8, d.y, d.z - 0.8, d.x + 0.8, d.y + d.height, d.z + 0.8, 'hidden');
  }
  world.add(73.3, 41.5, -297.2, 73.7, 44.8, -296.8, 'hidden');

  return {
    world, zips, springs, checkpoints, hints, decor,
    finish: { minX: 68, maxX: 84, minZ: -516, maxZ: -508, y: 33.4 },
    killY: 28,
  };
}
