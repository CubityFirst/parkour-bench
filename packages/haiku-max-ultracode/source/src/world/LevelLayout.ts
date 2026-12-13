/**
 * Pure level data for "ROOFTOP FLOW". Nothing in this file touches three.js or the DOM,
 * so the same layout drives rendering, collision and the headless route verification.
 *
 * Coordinates: metres. +X is the direction of travel. Every rooftop's top surface is at
 * `top` (the y value a player's feet stand on). The route runs along z = 0.
 */

export type Vec3Tuple = [number, number, number];

/** Solid categories. The movement system reads these to decide which actions apply. */
export type SolidKind =
  | 'roof' //      walkable rooftop; its top edge can be mantled (ledge)
  | 'wall' //      tall vertical face; can be wall-run while airborne
  | 'obstacle' //  low block; can be vaulted with E
  | 'gantry' //    overhead beam; must be slid under
  | 'post' //      support column for gantries and railings (blocking only)
  | 'railing' //   low rooftop railing (blocking only)
  | 'prop'; //     air-conditioning units, ducts (blocking only)

/** Visual material keys. The renderer maps these to shared materials. */
export type MaterialKey = 'roof' | 'facade' | 'glass' | 'red' | 'steel' | 'decal' | 'finish';

export interface SolidSpec {
  readonly name: string;
  readonly kind: SolidKind;
  readonly min: Vec3Tuple;
  readonly max: Vec3Tuple;
  /** Material for the side faces. */
  readonly material: MaterialKey;
  /** Material for the top face (defaults to the side material). */
  readonly top?: MaterialKey;
}

/** Non-colliding visual elements: route markers, decals, arches, beacons. */
export interface DecorSpec {
  readonly name: string;
  readonly min: Vec3Tuple;
  readonly max: Vec3Tuple;
  readonly material: MaterialKey;
}

export interface ZoneSpec {
  readonly min: Vec3Tuple;
  readonly max: Vec3Tuple;
}

export interface CheckpointSpec {
  readonly id: number;
  readonly title: string;
  readonly zone: ZoneSpec;
  /** Feet position and yaw used when respawning here. */
  readonly spawn: { x: number; y: number; z: number; yaw: number };
}

export interface HintSpec {
  readonly text: string;
  readonly zone: ZoneSpec;
}

export interface LevelLayout {
  readonly name: string;
  /** Falling below this height respawns the player at the latest checkpoint. */
  readonly killY: number;
  readonly start: { x: number; y: number; z: number; yaw: number };
  readonly solids: readonly SolidSpec[];
  readonly decor: readonly DecorSpec[];
  readonly checkpoints: readonly CheckpointSpec[];
  readonly hints: readonly HintSpec[];
  readonly finish: ZoneSpec;
}

const FACE_DEPTH = 30; // how far roof bodies extend below their top surface

function roof(name: string, x0: number, x1: number, z0: number, z1: number, top: number, material: MaterialKey = 'facade'): SolidSpec {
  return { name, kind: 'roof', min: [x0, top - FACE_DEPTH, z0], max: [x1, top, z1], material, top: 'roof' };
}

function solid(name: string, kind: SolidKind, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, material: MaterialKey): SolidSpec {
  return { name, kind, min: [x0, y0, z0], max: [x1, y1, z1], material };
}

function decal(name: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, material: MaterialKey = 'decal'): DecorSpec {
  return { name, min: [x0, y0, z0], max: [x1, y1, z1], material };
}

/** Thin red launch pad painted on a rooftop just before a take-off edge. */
function launchPad(name: string, edgeX: number, top: number): DecorSpec {
  return decal(name, edgeX - 2.6, edgeX - 0.6, top + 0.01, top + 0.03, -1.2, 1.2);
}

/** Low railing along both long sides of a rooftop (blocking, never on the route line). */
function railings(prefix: string, x0: number, x1: number, top: number, zHalf: number): SolidSpec[] {
  return [
    solid(`${prefix} railing +z`, 'railing', x0, x1, top, top + 0.95, zHalf - 0.25, zHalf, 'steel'),
    solid(`${prefix} railing -z`, 'railing', x0, x1, top, top + 0.95, -zHalf, -zHalf + 0.25, 'steel'),
  ];
}

/** Overhead beam across the full rooftop width with two supports at the edges. */
function gantry(prefix: string, x0: number, x1: number, top: number, zHalf: number): SolidSpec[] {
  const bottom = top + 1.1; // crouching (0.9 m) fits underneath, standing (1.8 m) does not
  return [
    solid(`${prefix} gantry beam`, 'gantry', x0, x1, bottom, top + 1.6, -zHalf, zHalf, 'red'),
    solid(`${prefix} gantry post +z`, 'post', x0, x1, top, top + 1.6, zHalf - 0.6, zHalf - 0.05, 'steel'),
    solid(`${prefix} gantry post -z`, 'post', x0, x1, top, top + 1.6, -zHalf + 0.05, -zHalf + 0.6, 'steel'),
  ];
}

const solids: SolidSpec[] = [
  // ---- Section 1: movement tutorial -------------------------------------------------
  roof('Start rooftop', -12, 36, -14, 14, 0),
  ...railings('Start', -12, 36, 0, 14),
  solid('Tutorial vault block', 'obstacle', 12.0, 13.3, 0, 1.0, -1.6, 1.6, 'red'),
  ...gantry('Tutorial', 21.0, 22.3, 0, 14),

  // ---- Section 2: rooftop jumps -----------------------------------------------------
  roof('Rooftop 2A', 39.8, 47.0, -9, 9, 0),
  ...railings('2A', 39.8, 47.0, 0, 9),
  solid('2A ventilation duct', 'prop', 42.0, 43.4, 0, 1.3, 5.0, 6.6, 'red'),
  roof('Rooftop 2B', 51.6, 58.0, -9, 9, 0.6),
  ...railings('2B', 51.6, 58.0, 0.6, 9),
  roof('Rooftop 2C', 62.6, 70.0, -8, 8, -0.4),
  ...railings('2C', 62.6, 70.0, -0.4, 8),
  roof('Rooftop 2D', 74.6, 83.4, -8, 8, 0.6),
  ...railings('2D', 74.6, 83.4, 0.6, 8),
  solid('2D air-conditioning unit', 'prop', 77.0, 79.0, 0.6, 1.8, -7.0, -5.5, 'steel'),
  roof('Glass office 2E', 87.6, 96.0, -9, 9, 0.6, 'glass'),
  ...railings('2E', 87.6, 96.0, 0.6, 9),

  // ---- Section 3: sliding challenge -------------------------------------------------
  roof('Ventilation roof 3', 99.6, 150.0, -10, 10, 0.8),
  ...railings('3', 99.6, 150.0, 0.8, 10),
  ...gantry('3A', 106.0, 107.3, 0.8, 10),
  solid('3 vent hood A', 'obstacle', 112.0, 113.4, 0.8, 1.9, -4, 4, 'red'),
  ...gantry('3B', 119.0, 120.3, 0.8, 10),
  solid('3 vent hood B', 'obstacle', 126.0, 127.4, 0.8, 1.9, -4, 4, 'red'),
  ...gantry('3C', 134.0, 136.3, 0.8, 10),
  solid('3 vent hood C', 'obstacle', 141.0, 142.4, 0.8, 1.9, -4, 4, 'red'),

  // ---- Section 4: wall run ----------------------------------------------------------
  roof('Rooftop 4A', 153.6, 162.0, -9, 9, 0.6),
  ...railings('4A', 153.6, 162.0, 0.6, 9),
  // Long facade beside the 9 m gap. It sits on the -z side of the route, so a wall-run
  // keeps the player's left shoulder against it while they cross.
  solid('Wall-run facade 4', 'wall', 162.0, 171.0, -30, 9.6, -3.2, -0.45, 'facade'),
  roof('Rooftop 4B', 171.0, 180.0, -9, 9, 0.0),
  ...railings('4B', 171.0, 180.0, 0.0, 9),

  // ---- Section 5: parkour combination -----------------------------------------------
  roof('Rooftop 5A', 184.0, 192.0, -8, 8, 0.6),
  solid('5A vault block', 'obstacle', 187.2, 188.5, 0.6, 1.6, -8, 8, 'red'),
  roof('Rooftop 5B', 195.6, 201.0, -8, 8, 1.6),
  ...gantry('5B', 198.0, 199.2, 1.6, 8),
  roof('Rooftop 5C', 205.6, 212.0, -8, 8, 0.6),
  // Wall-run facade on the +z side; the 7.6 m gap is too wide for a plain sprint jump.
  solid('Wall-run facade 5', 'wall', 212.0, 219.6, -30, 10.2, 0.45, 3.2, 'facade'),
  roof('Rooftop 5D', 219.6, 226.0, -8, 8, 0.0),

  // ---- Section 6: final sprint ------------------------------------------------------
  roof('Rooftop 6A', 230.2, 235.0, -9, 9, 0.6),
  roof('Rooftop 6B', 239.6, 244.8, -9, 9, 1.2),
  // Narrow bridge across the 4.8 m gap: 1.8 m wide with railings, so the line must be held.
  { ...solid('Narrow bridge 6', 'roof', 244.8, 249.6, 0.5, 1.2, -0.9, 0.9, 'steel'), top: 'roof' },
  solid('Bridge railing +z', 'railing', 244.8, 249.6, 1.2, 2.15, 0.65, 0.9, 'steel'),
  solid('Bridge railing -z', 'railing', 244.8, 249.6, 1.2, 2.15, -0.9, -0.65, 'steel'),
  roof('Rooftop 6C', 249.6, 256.0, -9, 9, 0.6),
  roof('Finish rooftop', 260.4, 268.0, -9, 9, 0.0),
];

const decor: DecorSpec[] = [
  // Red launch pads on take-off edges (runner-vision markers).
  launchPad('Launch pad 2A', 47.0, 0),
  launchPad('Launch pad 2B', 58.0, 0.6),
  launchPad('Launch pad 2C', 70.0, -0.4),
  launchPad('Launch pad 2D', 83.4, 0.6),
  launchPad('Launch pad 3', 150.0, 0.8),
  launchPad('Launch pad 4A', 162.0, 0.6),
  launchPad('Launch pad 5A', 192.0, 0.6),
  launchPad('Launch pad 5C', 212.0, 0.6),
  launchPad('Launch pad 6A', 235.0, 0.6),
  launchPad('Launch pad 6B', 244.8, 1.2),
  // Red stripes that mark the wall-run surfaces.
  decal('Wall-run stripe 4 low', 162.0, 171.0, 1.4, 1.8, -0.45, -0.43),
  decal('Wall-run stripe 4 high', 162.0, 171.0, 8.6, 8.9, -0.45, -0.43),
  decal('Wall-run stripe 5 low', 212.0, 219.6, 1.4, 1.8, 0.43, 0.45),
  decal('Wall-run stripe 5 high', 212.0, 219.6, 9.4, 9.7, 0.43, 0.45),
  // Finish arch.
  decal('Finish pillar -z', 265.2, 265.8, 0, 5.0, -3.2, -2.8, 'red'),
  decal('Finish pillar +z', 265.2, 265.8, 0, 5.0, 2.8, 3.2, 'red'),
  decal('Finish crossbar', 265.2, 265.8, 4.4, 5.0, -3.2, 3.2, 'red'),
  decal('Finish beacon', 266.6, 267.2, 0, 26, -0.4, 0.4, 'finish'),
  // Red drainpipe running down the glass office facade, a visual accent only.
  decal('Red drainpipe 2E', 96.0, 96.35, -22, 0.6, 4.0, 4.35, 'red'),
];

const finish: ZoneSpec = { min: [265.4, -2, -9], max: [266.0, 8, 9] };

export const LEVEL_LAYOUT: LevelLayout = {
  name: 'ROOFTOP FLOW',
  killY: -12,
  start: { x: 0, y: 0, z: 0, yaw: -Math.PI / 2 },
  solids,
  decor,
  checkpoints: [
    { id: 1, title: 'SECTION 2 · ROOFTOP JUMPS', zone: { min: [40.5, -2, -9], max: [42.5, 6, 9] }, spawn: { x: 41.5, y: 0, z: 0, yaw: -Math.PI / 2 } },
    { id: 2, title: 'SECTION 3 · SLIDING CHALLENGE', zone: { min: [100.5, -2, -10], max: [102.5, 6, 10] }, spawn: { x: 101.5, y: 0.8, z: 0, yaw: -Math.PI / 2 } },
    { id: 3, title: 'SECTION 4 · WALL RUN', zone: { min: [154.5, -2, -9], max: [156.5, 6, 9] }, spawn: { x: 155.5, y: 0.6, z: 0, yaw: -Math.PI / 2 } },
    { id: 4, title: 'SECTION 5 · COMBINATION', zone: { min: [185.0, -2, -8], max: [187.0, 6, 8] }, spawn: { x: 186.0, y: 0.6, z: 0, yaw: -Math.PI / 2 } },
    { id: 5, title: 'SECTION 6 · FINAL SPRINT', zone: { min: [231.0, -2, -9], max: [233.0, 6, 9] }, spawn: { x: 232.0, y: 0.6, z: 0, yaw: -Math.PI / 2 } },
  ],
  hints: [
    { text: 'W A S D to move · hold Shift to sprint', zone: { min: [-10, -3, -13], max: [6, 8, 13] } },
    { text: 'E vaults the red block · Space jumps over it', zone: { min: [8, -3, -13], max: [11.5, 8, 13] } },
    { text: 'Ctrl or C slides under the red beam', zone: { min: [17, -3, -13], max: [20.5, 8, 13] } },
    { text: 'Sprint and jump the gaps · red pads mark take-off', zone: { min: [43, -3, -9], max: [46.5, 8, 9] } },
    { text: 'Slide under each beam · E vaults the red blocks', zone: { min: [103, -3, -9], max: [105.5, 8, 9] } },
    { text: 'Jump into the red-striped wall · wall-run carries you across', zone: { min: [158, -3, -9], max: [161.5, 8, 9] } },
    { text: 'Vault the block, then slide under the beam', zone: { min: [183.5, -3, -8], max: [186.5, 8, 8] } },
    { text: 'Stay centred on the narrow bridge', zone: { min: [244, -3, -2], max: [250, 8, 2] } },
    { text: 'Finish under the red arch', zone: { min: [258, -3, -9], max: [264, 8, 9] } },
  ],
  finish,
};
