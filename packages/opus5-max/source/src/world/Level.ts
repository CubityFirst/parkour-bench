/**
 * ROOFTOP FLOW — the level.
 *
 * One continuous route across a city block, in six sections:
 *   1  tutorial roof    run, sprint, vault, slide, first gap
 *   2  rooftop jumps    gaps of increasing length, a red launch ramp
 *   3  slide gauntlet   ducts to slide under, crates to vault, in a canyon
 *   4  wall run         a 12 m gap crossed along a red building face
 *   5  combination      the route turns north: vault, slide, wall run, mantle
 *   6  final sprint     four descending jumps to the red finish gate
 *
 * Gap sizes are checked against the real movement numbers: a flat sprint jump
 * covers ~7.2 m, and no required gap here is longer than 6.5 m. Every gap that
 * cannot be jumped (the two wall runs) has a funnel of blocking geometry that
 * puts the player within reach of the runnable face.
 */

import * as THREE from 'three';
import { LevelBuilder } from './Builder';
import { CollisionWorld, ColliderFlags } from './CollisionWorld';
import { MaterialLibrary, type MaterialKey } from './Materials';
import {
  acUnit, antenna, chevrons, clutter, gratingPanel, paintMark, parapet, penthouse,
  pipeRun, railing, ramp, roofDoor, slideDuct, vaultDuct, waterTank,
} from './Props';

export type Edge = 'nx' | 'px' | 'nz' | 'pz';

export interface CheckpointSpec {
  id: number;
  label: string;
  position: THREE.Vector3;
  yaw: number;
  trigger: THREE.Box3;
}

export interface HintZone {
  id: string;
  box: THREE.Box3;
  text: string;
  hold: number;
}

export interface LevelData {
  root: THREE.Group;
  checkpoints: CheckpointSpec[];
  hints: HintZone[];
  finish: THREE.Box3;
  finishAnchor: THREE.Vector3;
  spawn: { position: THREE.Vector3; yaw: number };
  killY: number;
  bounds: THREE.Box3;
}

const STATIC = ColliderFlags.NoWallRun | ColliderFlags.NoVault;
/** Building masses: solid, but never climbed, vaulted or wall-run. */
const BODY = ColliderFlags.NoWallRun | ColliderFlags.NoVault | ColliderFlags.NoMantle;
/** The only two surfaces in the level the player may wall-run on. */
const RUNNABLE = ColliderFlags.NoVault | ColliderFlags.NoMantle;

const FACE_PX = -Math.PI / 2;  // looking towards +X
const FACE_PZ = Math.PI;       // looking towards +Z
const FACE_NX = Math.PI / 2;   // looking towards -X

interface RoofOpts {
  base?: number;
  slab?: number;
  skip?: Edge[];
  facade?: MaterialKey;
  parapetH?: number;
}

export function buildLevel(lib: MaterialLibrary, collision: CollisionWorld): LevelData {
  const b = new LevelBuilder(lib, collision);
  const checkpoints: CheckpointSpec[] = [];
  const hints: HintZone[] = [];

  /** Roof slab + building mass below + parapets on the edges that are not exits. */
  const roof = (name: string, x0: number, x1: number, z0: number, z1: number, y: number, o: RoofOpts = {}): void => {
    b.group(name);
    const slab = o.slab ?? 0.65;
    const base = o.base ?? 0;
    b.boxBetween(x0, y - slab, z0, x1, y, z1, 'roof', { flags: ColliderFlags.NoWallRun });
    b.boxBetween(x0 + 0.3, base, z0 + 0.3, x1 - 0.3, y - slab, z1 - 0.3, o.facade ?? 'facade', {
      flags: BODY, tile: 15, tileY: 56,
    });
    const skip = o.skip ?? [];
    const h = o.parapetH ?? 0.92;
    const t = 0.34;
    if (!skip.includes('nx')) parapet(b, x0 + t / 2, z0, x0 + t / 2, z1, y, h, t);
    if (!skip.includes('px')) parapet(b, x1 - t / 2, z0, x1 - t / 2, z1, y, h, t);
    if (!skip.includes('nz')) parapet(b, x0, z0 + t / 2, x1, z0 + t / 2, y, h, t);
    if (!skip.includes('pz')) parapet(b, x0, z1 - t / 2, x1, z1 - t / 2, y, h, t);
  };

  /** A plain building mass (no walkable roof) that frames the route. */
  const block = (
    name: string, x0: number, x1: number, z0: number, z1: number, top: number,
    mat: MaterialKey = 'facade', flags = BODY,
  ): void => {
    b.group(name);
    b.boxBetween(x0, 0, z0, x1, top, z1, mat, {
      flags, tile: mat === 'facadeGlass' ? 12 : 15, tileY: mat === 'facadeGlass' ? 32 : 56,
    });
    b.boxBetween(x0 - 0.25, top, z0 - 0.25, x1 + 0.25, top + 0.7, z1 + 0.25, 'roof', { flags: STATIC });
    parapet(b, x0 + 0.2, z0, x0 + 0.2, z1, top + 0.7, 0.8, 0.4);
    parapet(b, x1 - 0.2, z0, x1 - 0.2, z1, top + 0.7, 0.8, 0.4);
    parapet(b, x0, z0 + 0.2, x1, z0 + 0.2, top + 0.7, 0.8, 0.4);
    parapet(b, x0, z1 - 0.2, x1, z1 - 0.2, top + 0.7, 0.8, 0.4);
  };

  const checkpoint = (label: string, x: number, y: number, z: number, yaw: number, rx = 5, rz = 5): void => {
    checkpoints.push({
      id: checkpoints.length,
      label,
      position: new THREE.Vector3(x, y, z),
      yaw,
      trigger: new THREE.Box3(
        new THREE.Vector3(x - rx, y - 1.8, z - rz),
        new THREE.Vector3(x + rx, y + 3.4, z + rz),
      ),
    });
  };

  const hint = (id: string, text: string, x0: number, z0: number, x1: number, z1: number, y: number, hold = 4.5): void => {
    hints.push({
      id, text, hold,
      box: new THREE.Box3(
        new THREE.Vector3(Math.min(x0, x1), y - 5, Math.min(z0, z1)),
        new THREE.Vector3(Math.max(x0, x1), y + 7, Math.max(z0, z1)),
      ),
    });
  };

  /* ===================================================================== *
   *  SECTION 1 — tutorial roof                                            *
   * ===================================================================== */

  roof('s1', -52, -12, -14, 14, 40, { skip: ['px'] });
  b.group('s1-props');
  roofDoor(b, -48.5, 40, -8.5, 'px');
  penthouse(b, -45, 40, 10, 8, 3.4, 6.5);
  antenna(b, -50, 40, 12, 8);
  waterTank(b, -49.5, 40, -11.5, 1.2, 2.0);
  gratingPanel(b, -41, 40, 0, 3.4, 2.6);
  pipeRun(b, -51, -12.6, -36, -12.6, 40);
  acUnit(b, -38, 40, 8.5, 2.2, 0.9, 1.7);
  acUnit(b, -36, 40, -10, 1.8, 0.8, 1.5);
  chevrons(b, -43, 40, 0, 1, 0, 3);

  vaultDuct(b, -33, 40, 0, 11, 0.95, 'z');                 // vault beat
  slideDuct(b, -24, 40, 0, 19, 1.2, 'z', 1.3);            // slide beat
  paintMark(b, -13.4, 40, 0, 1.6, 13);

  hint('h-move', 'Hold <kbd>Shift</kbd> to sprint — speed is everything up here', -51, -14, -41, 14, 40, 5);
  hint('h-vault', 'Sprint into the red duct to vault it — or press <kbd>E</kbd>', -39, -9, -34.5, 9, 40, 4);
  hint('h-slide', 'Hold <kbd>Ctrl</kbd> to slide under the overhead duct', -30, -10, -26, 10, 40, 4);
  hint('h-jump', 'Keep sprinting and press <kbd>Space</kbd> to clear the gap', -20, -14, -15, 14, 40, 4);

  /* ===================================================================== *
   *  SECTION 2 — rooftop jumps                                            *
   * ===================================================================== */

  roof('s2a', -7, 10, -12, 12, 39.6, { skip: ['nx', 'px'] });   // gap 5.0 m
  b.group('s2a-props');
  paintMark(b, -5.8, 39.6, 0, 1.6, 11);
  paintMark(b, 8.8, 39.6, 0, 1.6, 11);
  acUnit(b, 1, 39.6, 9, 2.4, 1.0, 1.8);
  acUnit(b, -2, 39.6, -9, 2.0, 0.9, 1.6);
  gratingPanel(b, 4, 39.6, 0, 3, 2.6);
  pipeRun(b, -6, 10.6, 9, 10.6, 39.6, 0.14, false);
  clutter(b, 11, -4, 8, -10.5, -7.5, 39.6, 3);
  chevrons(b, 3, 39.6, 0, 1, 0, 2);

  roof('s2b', 15.6, 33, -10, 14, 38.8, { skip: ['nx', 'px'] });  // gap 5.6 m
  b.group('s2b-props');
  paintMark(b, 16.8, 38.8, 0, 1.6, 12);
  penthouse(b, 21, 38.8, 11, 9, 3.2, 6);
  acUnit(b, 19, 38.8, -7, 2.2, 1.0, 1.8);
  waterTank(b, 30.5, 38.8, -8, 1.3, 2.2);
  clutter(b, 22, 18, 27, -8.5, -6, 38.8, 3);
  ramp(b, 28.2, 33, -3.2, 3.2, 38.8, 40.2, 8);                   // red launch ramp
  chevrons(b, 24.5, 38.8, 0, 1, 0, 2);
  hint('h-ramp', 'The red ramp launches you further — do not slow down', 20, -6, 26, 6, 38.8, 3.5);

  roof('s2c', 39.5, 60, -8, 16, 38, { skip: ['nx', 'px'] });     // gap 6.5 m off the ramp
  b.group('s2c-props');
  paintMark(b, 40.7, 38, 0, 1.6, 12);
  penthouse(b, 46, 38, 12.5, 11, 3.6, 6);
  acUnit(b, 50, 38, -5.5, 2.4, 1.0, 1.9);
  acUnit(b, 53.5, 38, -5.5, 2.0, 0.8, 1.6);
  pipeRun(b, 41, -7.2, 58, -7.2, 38);
  gratingPanel(b, 55, 38, 2, 3.2, 2.6);
  clutter(b, 33, 44, 56, 6.5, 9, 38, 3);
  checkpoint('SLIDE GAUNTLET', 43.5, 38, 2, FACE_PX, 5, 5);
  chevrons(b, 52, 38, 0, 1, 0, 3);

  // Narrow service bridge across to the gauntlet.
  b.group('bridge');
  b.boxBetween(60, 37.5, -1.7, 66.2, 38, 1.7, 'roof', { flags: STATIC });
  b.boxBetween(60, 37.2, -1.9, 66.2, 37.5, 1.9, 'darkMetal', { collide: false });
  railing(b, 60.2, -1.75, 66, -1.75, 38, true, 1.0);
  railing(b, 60.2, 1.75, 66, 1.75, 38, true, 1.0);
  paintMark(b, 63, 38, 0, 6, 1.2);

  /* ===================================================================== *
   *  SECTION 3 — slide gauntlet, in a canyon between two buildings        *
   * ===================================================================== */

  roof('s3', 66, 112, -5, 6.2, 38, { skip: ['nx', 'px', 'nz', 'pz'] });
  // South building (plain). North building is split so only the last stretch
  // of its face — the part beside the gap — can actually be wall-run.
  block('s3-south', 66, 112, -18, -5, 43.5);
  b.group('s3-north-a');
  b.boxBetween(66, 0, 6.2, 104, 45.5, 20, 'facade', { flags: BODY, tile: 15, tileY: 56 });
  b.boxBetween(65.75, 45.5, 5.95, 104, 46.2, 20, 'roof', { flags: STATIC });

  b.group('s3-props');
  // Spaced so the player has room to pick speed back up between beats:
  // slide, vault, then two ducts close enough to take in one long slide.
  slideDuct(b, 70, 38, 0.6, 10.8, 1.2, 'z', 1.2);
  vaultDuct(b, 77, 38, 0.6, 10.6, 0.9, 'z');
  slideDuct(b, 84, 38, 0.6, 10.8, 1.2, 'z', 1.2);
  slideDuct(b, 90, 38, 0.6, 10.8, 1.2, 'z', 1.2);
  gratingPanel(b, 68.5, 38, 0.6, 3.4, 4);
  pipeRun(b, 66, -4.6, 94, -4.6, 38, 0.15, false);

  // Three-step funnel that walks the player onto the wall before the gap.
  penthouse(b, 98, 38, -2, 8, 3.4, 6, false);          // x 94..102, z -5..1
  penthouse(b, 107, 38, -1, 10, 3.4, 8, false);        // x 102..112, z -5..3
  penthouse(b, 109, 38, 3.7, 6, 3.4, 1.4, false);      // x 106..112, z 3..4.4
  checkpoint('WALL RUN', 99, 38, 4.6, FACE_PX, 5, 2.6);
  b.group('s3-paint');
  paintMark(b, 106, 38, 5.3, 13, 1.5);
  chevrons(b, 101, 38, 5.3, 1, 0, 3, 0.8);

  hint('h-slide2', 'Slide under the ducts and vault the crates — keep the speed', 67, -5, 70, 6.2, 38, 4);
  hint('h-wallrun', 'Sprint along the <b>red wall</b> holding <kbd>W</kbd> — you will run across it. <kbd>Space</kbd> jumps off', 100, 3, 111, 6.2, 38, 6);

  /* ===================================================================== *
   *  SECTION 4 — wall run (12 m gap, x 112 → 124)                         *
   * ===================================================================== */

  b.group('s4-wall');
  b.boxBetween(104, 0, 6.2, 132, 50, 22, 'facade', { flags: RUNNABLE, tile: 15, tileY: 56 });
  b.boxBetween(103.75, 50, 5.95, 132.25, 50.8, 22.25, 'roof', { flags: STATIC });
  // Red runner-vision panel across the runnable stretch.
  b.boxBetween(111.6, 38.4, 6.12, 129, 43.1, 6.19, 'red', { collide: false });
  b.boxBetween(111.6, 43.1, 6.12, 129, 43.45, 6.19, 'trim', { collide: false });
  for (let x = 113.5; x < 129; x += 3.5) {
    b.box(x, 36.2, 6.1, 0.45, 2.2, 0.16, 'darkMetal', { collide: false });
  }
  b.boxBetween(104, 44.8, 6.1, 132, 46.6, 6.2, 'glass', { collide: false });
  b.boxBetween(104, 47.8, 6.1, 132, 49.4, 6.2, 'glass', { collide: false });

  /* ===================================================================== *
   *  SECTION 5 — combination; the route turns north                       *
   * ===================================================================== */

  roof('s5a', 124, 152, -8, 6.2, 39.2, { skip: ['nx', 'pz'] });
  roof('s5b', 132, 152, 6.2, 22, 39.2, { skip: ['nx', 'nz', 'pz'] });
  b.group('s5-props');
  paintMark(b, 125.4, 39.2, 2, 1.6, 8);
  checkpoint('COMBINATION', 129, 39.2, 1, FACE_PX, 5, 5);
  acUnit(b, 130, 39.2, -5.5, 2.4, 1.0, 1.9);
  gratingPanel(b, 137, 39.2, -3, 3.4, 3);
  clutter(b, 51, 128, 148, -7.2, -4.5, 39.2, 4);
  antenna(b, 149, 39.2, -6, 9);
  chevrons(b, 143, 39.2, 1, 0, 1, 3);
  vaultDuct(b, 142, 39.2, 12, 20, 1.05, 'x');
  slideDuct(b, 142, 39.2, 18, 20, 1.2, 'x', 1.2);
  paintMark(b, 142, 39.2, 21, 19, 1.4);
  hint('h-turn', 'Follow the red — the route turns north', 133, 1, 152, 8, 39.2, 4);

  roof('s5c', 132, 152, 27.6, 44, 38.6, { skip: ['nx', 'nz', 'pz', 'px'] });  // gap 5.6 m
  block('s5c-west', 112, 132, 27.6, 50, 43);
  b.group('s5c-props');
  paintMark(b, 142, 38.6, 28.8, 19, 1.5);
  acUnit(b, 136, 38.6, 30.5, 2.2, 0.9, 1.8);
  pipeRun(b, 133, 29, 133, 43, 38.6);
  // Funnel onto the east wall.
  penthouse(b, 139, 38.6, 35, 14, 3.4, 8, false);      // x 132..146, z 31..39
  penthouse(b, 141, 38.6, 41.5, 18.2, 3.4, 5, false);  // x 132..150.2, z 39..44
  chevrons(b, 148.5, 38.6, 33, 0, 1, 3, 0.8);
  paintMark(b, 151.1, 38.6, 39, 1.5, 12);

  b.group('s5-wall2');
  b.boxBetween(152, 0, 20, 176, 48, 74, 'facade', { flags: RUNNABLE, tile: 15, tileY: 56 });
  b.boxBetween(151.75, 48, 19.75, 176.25, 48.8, 74.25, 'roof', { flags: STATIC });
  b.boxBetween(151.88, 38.9, 43.6, 151.95, 43.6, 58, 'red', { collide: false });
  b.boxBetween(151.88, 43.6, 43.6, 151.95, 43.95, 58, 'trim', { collide: false });
  for (let z = 45; z < 58; z += 3.5) {
    b.box(151.9, 36.8, z, 0.16, 2.2, 0.45, 'darkMetal', { collide: false });
  }
  b.boxBetween(151.9, 45.2, 20, 152, 47.0, 74, 'glass', { collide: false });

  roof('s5d', 130, 152, 55, 72, 39.6, { skip: ['nz', 'pz', 'px'] });   // wall-run landing
  b.group('s5d-props');
  paintMark(b, 141, 39.6, 56.4, 20, 1.5);
  checkpoint('THE CLIMB', 141, 39.6, 59, FACE_PZ, 7, 4);
  acUnit(b, 134, 39.6, 64, 2.4, 1.0, 1.9);
  waterTank(b, 133, 39.6, 59, 1.4, 2.4);
  gratingPanel(b, 140, 39.6, 66, 4, 3);
  clutter(b, 91, 131.5, 135.5, 63, 70, 39.6, 3);
  chevrons(b, 141, 39.6, 65, 0, 1, 3);

  // Gap 5.4 m, then a 1.6 m ledge to mantle.
  roof('s5e', 126, 148, 76.8, 98, 39, { skip: ['nx', 'px', 'nz', 'pz'] });  // gap 4.8 m
  b.group('s5e-props');
  parapet(b, 126.17, 76.8, 126.17, 88, 39);
  parapet(b, 147.83, 76.8, 147.83, 88, 39);
  b.boxBetween(126, 39, 88, 148, 40.6, 98, 'roof', { flags: ColliderFlags.NoWallRun });
  b.boxBetween(126, 39.02, 87.88, 148, 40.56, 87.96, 'red', { collide: false });
  parapet(b, 126.17, 88, 126.17, 98, 40.6);
  parapet(b, 147.83, 88, 147.83, 98, 40.6);
  paintMark(b, 137, 39, 78.0, 20, 1.5);
  acUnit(b, 129.5, 39, 82, 2.0, 0.9, 1.6);
  pipeRun(b, 128, 79, 128, 86, 39);
  chevrons(b, 137, 39, 83.5, 0, 1, 2);
  paintMark(b, 137, 40.6, 96.6, 20, 1.5);
  clutter(b, 103, 130, 145, 91, 95, 40.6, 3);
  hint('h-mantle', 'Run at the ledge and press <kbd>Space</kbd> to pull yourself up', 127, 81, 148, 86.5, 39, 4);

  roof('s5f', 112, 146, 104, 130, 38.4, { skip: ['nz', 'nx'] });     // gap 6.0 m
  b.group('s5f-props');
  paintMark(b, 137, 38.4, 105.4, 20, 1.5);
  slideDuct(b, 129, 38.4, 110, 32, 1.2, 'x', 1.2);
  slideDuct(b, 129, 38.4, 117, 32, 1.2, 'x', 1.2);
  penthouse(b, 141, 38.4, 126, 9, 3.4, 7);
  acUnit(b, 118, 38.4, 108, 2.2, 0.9, 1.8);
  checkpoint('FINAL SPRINT', 122, 38.4, 123, FACE_NX, 6, 5);
  chevrons(b, 120, 38.4, 122, -1, 0, 3);
  paintMark(b, 113.2, 38.4, 121, 1.6, 14);
  clutter(b, 117, 116, 132, 127, 129, 38.4, 3);

  /* ===================================================================== *
   *  SECTION 6 — final sprint, heading back west                          *
   * ===================================================================== */

  const finalRoofs: [number, number, number, number, number][] = [
    [88, 107, 108, 130, 37.6],
    [64, 82, 106, 128, 36.8],
    [40, 58, 106, 128, 36.0],
  ];
  finalRoofs.forEach((r, i) => {
    const [x0, x1, z0, z1, y] = r;
    roof(`s6-${i}`, x0, x1, z0, z1, y, { skip: ['nx', 'px'] });
    b.group(`s6-${i}-props`);
    paintMark(b, x1 - 1.2, y, (z0 + z1) / 2, 1.6, 13);
    paintMark(b, x0 + 1.2, y, (z0 + z1) / 2, 1.6, 13);
    acUnit(b, x1 - 4 - i, y, z1 - 4, 2.2, 0.9, 1.8);
    clutter(b, 200 + i * 7, x0 + 3, x1 - 3, z1 - 6, z1 - 3.5, y, 3);
    chevrons(b, (x0 + x1) / 2 + 2, y, (z0 + z1) / 2, -1, 0, 2);
  });

  roof('s6-end', 10, 34, 104, 128, 35.2, { skip: ['px'] });
  b.group('s6-end-props');
  paintMark(b, 32.8, 35.2, 116, 1.6, 15);
  slideDuct(b, 29, 35.2, 116, 20, 1.2, 'z', 1.2);
  penthouse(b, 14.5, 35.2, 124, 7, 3.2, 6);
  antenna(b, 13, 35.2, 107, 7);
  acUnit(b, 24, 35.2, 107.5, 2.2, 0.9, 1.8);
  chevrons(b, 25, 35.2, 116, -1, 0, 2);

  // ---- finish gate ------------------------------------------------------
  // Barriers either side force the route through the gate, so the finish
  // trigger can never be missed by running around it.
  b.group('finish');
  const fx = 19;
  const fz0 = 113, fz1 = 119;
  for (const z of [fz0, fz1]) {
    b.box(fx, 37.6, z, 0.5, 4.8, 0.5, 'red', { flags: STATIC });
    b.box(fx, 35.32, z, 1.4, 0.24, 1.4, 'darkMetal', { collide: false });
  }
  b.boxBetween(fx - 0.38, 40.0, fz0 - 0.4, fx + 0.38, 41.0, fz1 + 0.4, 'red', { collide: false });
  b.boxBetween(fx - 0.14, 40.1, fz0 + 0.1, fx + 0.14, 40.9, fz1 - 0.1, 'redGlow', { collide: false, castShadow: false });
  b.boxBetween(fx - 0.05, 35.2, fz0 + 0.25, fx + 0.05, 40.0, fz1 - 0.25, 'redVeil', { collide: false, castShadow: false });
  // Side barriers.
  for (const [z0, z1] of [[104.4, fz0], [fz1, 127.6]] as [number, number][]) {
    b.boxBetween(fx - 0.26, 35.2, z0, fx + 0.26, 36.5, z1, 'red', { flags: STATIC | ColliderFlags.NoMantle });
    b.boxBetween(fx - 0.36, 36.5, z0, fx + 0.36, 36.62, z1, 'trim', { collide: false });
  }
  paintMark(b, fx, 35.2, 116, 2.4, 5.6);
  for (let i = 0; i < 5; i++) {
    b.box(fx - 3.4 - i * 1.4, 35.21, 116, 0.5, 0.03, 9 - i * 1.1, 'redPaint', { collide: false, castShadow: false });
  }
  // A mast so the gate is visible from the far end of the final sprint.
  b.box(fx, 43.5, fz1 + 1.6, 0.3, 5.0, 0.3, 'red', { collide: false });
  b.box(fx, 45.6, fz1 + 2.6, 0.12, 1.1, 2.0, 'red', { collide: false });

  hint('h-finish', 'The red gate is the finish line — sprint through it', 38, 106, 46, 126, 36, 4);

  /* ===================================================================== *
   *  Street level and the surrounding block                               *
   * ===================================================================== */

  b.group('street');
  b.boxBetween(-220, -1.4, -200, 360, 0, 340, 'street', { collide: false, castShadow: false, tile: 18 });

  block('blk-e1', 158, 196, -30, 24, 72, 'facadeGlass');
  block('blk-e2', 180, 216, 80, 124, 56, 'facadeGlass');
  block('blk-w1', -42, 2, 58, 102, 44);
  block('blk-n1', 52, 104, 148, 198, 50, 'facadeGlass');
  block('blk-s1', -30, 26, -94, -42, 48);
  block('blk-s2', 60, 114, -98, -46, 62, 'facadeGlass');
  block('blk-w2', -46, -10, 104, 150, 38);
  block('blk-n2', 120, 168, 136, 186, 44);

  const root = b.flush();
  collision.build();

  return {
    root,
    checkpoints,
    hints,
    finish: new THREE.Box3(
      new THREE.Vector3(fx - 1.6, 34.6, fz0),
      new THREE.Vector3(fx + 1.6, 41.2, fz1),
    ),
    finishAnchor: new THREE.Vector3(fx, 37.6, 116),
    spawn: { position: new THREE.Vector3(-46, 40, 0), yaw: FACE_PX },
    killY: 22,
    bounds: new THREE.Box3(
      new THREE.Vector3(-60, 0, -26),
      new THREE.Vector3(200, 60, 140),
    ),
  };
}
