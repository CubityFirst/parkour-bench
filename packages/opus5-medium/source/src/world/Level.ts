import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { MAT, WorldBuilder } from './Materials';
import {
  acUnit, antenna, arrow, building, flag, grate, paint, pipeRun, railing,
  redRamp, redTower, roofBlock, roofDoor, slideDuct, ventBox, wallrunPanel,
} from './Props';
import { CheckpointSystem } from './Checkpoints';

export interface HintZone {
  min: THREE.Vector2;
  max: THREE.Vector2;
  text: string;
  once?: boolean;
  shown?: boolean;
}

export interface LevelData {
  group: THREE.Group;
  collision: CollisionWorld;
  checkpoints: CheckpointSystem;
  hints: HintZone[];
  spawn: THREE.Vector3;
  spawnYaw: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Below this height the player has fallen off the city. */
  killY: number;
}

/** Facing straight down +X, which is the direction the whole route runs. */
const YAW_EAST = -Math.PI / 2;

/**
 * The route is laid out around the real movement numbers:
 * a sprint jump covers about 8 m of flat ground, so required gaps stay at 5–7 m,
 * the wall-run gaps are 13 m (impossible without the wall) and every hard jump has
 * a generous landing apron behind it.
 */
export function buildLevel(): LevelData {
  const group = new THREE.Group();
  const collision = new CollisionWorld();
  const b = new WorldBuilder(group, collision);
  const checkpoints = new CheckpointSystem();
  const hints: HintZone[] = [];

  /** Rooftop defined by its x/z extents; returns handy edge values. */
  const roof = (
    x0: number, x1: number, z0: number, z1: number, y: number,
    opts: Parameters<typeof building>[6] = {},
  ) => {
    building(b, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y, {
      parapet: true, openEdges: ['e', 'w'], ...opts,
    });
    return { x0, x1, z0, z1, y, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
  };

  const hint = (x0: number, x1: number, z0: number, z1: number, text: string) => {
    hints.push({ min: new THREE.Vector2(x0, z0), max: new THREE.Vector2(x1, z1), text, once: true });
  };

  // ============================================================= SECTION 1 — tutorial
  const r1 = roof(-26, 26, -15, 15, 40, { openEdges: ['e'] });
  roofDoor(b, -22, r1.y, 6, Math.PI / 2);
  redTower(b, -20, r1.y, -9, 7.5);
  antenna(b, 20, r1.y, -13, 8);
  flag(b, -18, r1.y, 12); flag(b, 14, r1.y, 13.2); flag(b, 6, r1.y, -13.4);
  grate(b, -14, r1.y, 0, 5, 3.4);
  pipeRun(b, 0, r1.y, 13.2, 30, true);
  acUnit(b, -16, r1.y, -4);
  acUnit(b, -8, r1.y, 8, 0.85);

  // learn to vault
  ventBox(b, -2, r1.y, 0, 1.3, 1.0, 2.8, true);
  arrow(b, -6.5, r1.y, 0, YAW_EAST);
  hint(-12, -3, -5, 5, 'Sprint with <b>SHIFT</b> — vault obstacles with <b>E</b>');

  // learn to slide
  slideDuct(b, 9, r1.y, 0, 11, 1.15, 2.0);
  paint(b, 4.5, r1.y, 0, 2.4, 6);
  hint(1, 7, -5, 5, 'Hold <b>CTRL</b> at speed to slide underneath');

  redRamp(b, 17, r1.y, -7);
  ventBox(b, 17, r1.y, 7, 2.0, 0.9, 2.0);
  paint(b, 24.6, r1.y, 0, 1.4, 20);
  arrow(b, 22, r1.y, 0, YAW_EAST);
  hint(16, 24, -12, 12, 'Keep your speed — <b>SPACE</b> to clear the gap');

  // ============================================================= SECTION 2 — rooftop jumps
  const r2 = roof(31.5, 52, -13, 10, 40.4);                        // 5.5 m gap
  paint(b, 32.4, r2.y, -1.5, 1.6, 14, false);
  acUnit(b, 47, r2.y, 6);
  ventBox(b, 42, r2.y, -9, 2.2, 0.95, 2.2);
  flag(b, 50, r2.y, -11); flag(b, 35, r2.y, 8);
  arrow(b, 45, r2.y, -2, YAW_EAST);
  checkpointGate(1, 34.5, r2.y, -1.5, 2.6, 'CHECKPOINT 1');

  const r3 = roof(57.8, 74.3, -22, -1, 40.8);                      // 5.8 m gap, 0.4 m step up
  paint(b, 58.7, r3.y, -8, 1.6, 12, false);
  redTower(b, 71, r3.y, -19, 6);
  acUnit(b, 62, r3.y, -19);
  ventBox(b, 67, r3.y, -5, 1.4, 0.9, 2.4, true);
  arrow(b, 70, r3.y, -8, YAW_EAST);
  flag(b, 60, r3.y, -3);
  hint(58, 66, -20, -2, 'Red marks the route');

  const r4 = roof(80.9, 97, -16, 5, 39.4);                         // 6.6 m gap, 1.4 m drop
  paint(b, 81.8, r4.y, -7, 1.6, 12, false);
  pipeRun(b, 88, r4.y, 3.4, 14, true, true);
  acUnit(b, 93, r4.y, -13);
  ventBox(b, 88, r4.y, -12, 2.4, 1.0, 2.0);
  arrow(b, 93, r4.y, -6, YAW_EAST);
  flag(b, 95, r4.y, 3);

  const r5 = roof(102.8, 124, -10, 13, 39.8);                      // 5.8 m gap, 0.4 m step up
  paint(b, 103.7, r5.y, -1, 1.6, 14, false);
  roofDoor(b, 120, r5.y, 10, Math.PI);
  acUnit(b, 110, r5.y, 10);
  grate(b, 112, r5.y, -1, 6, 4);
  checkpointGate(2, 106, r5.y, -1, 2.6, 'CHECKPOINT 2');
  hint(103, 112, -9, 10, 'Momentum is everything — never stop moving');

  // narrow bridge over to the long slide roof
  b.box(128, r5.y - 0.3, 3, 10, 0.6, 3.6, MAT.roof, { wallrun: false });
  railing(b, 128, r5.y, 1.1, 10, true, 0.95);
  railing(b, 128, r5.y, 4.9, 10, true, 0.95);
  paint(b, 128, r5.y, 3, 10, 1.2);
  arrow(b, 122, r5.y, 3, YAW_EAST);

  // ============================================================= SECTION 3 — slide run
  // 'n' edge left open: the wall-run surface in section 4 needs to sit flush with it.
  const r6 = roof(132, 176, -12, 13, 39.8, { openEdges: ['e', 'w', 'n'] });
  for (let i = 0; i < 4; i++) {
    const x = 139 + i * 9.5;
    const z = i % 2 ? -1.2 : 5.6;
    slideDuct(b, x, r6.y, z, 12, 1.14, 2.0);
    paint(b, x - 4.4, r6.y, z, 1.6, 9);
  }
  acUnit(b, 136, r6.y, -9);
  acUnit(b, 170, r6.y, 10);
  antenna(b, 134, r6.y, 11, 10);
  pipeRun(b, 154, r6.y, 12.2, 40, true);
  flag(b, 150, r6.y, 11.4); flag(b, 164, r6.y, 11.6);
  grate(b, 160, r6.y, 4, 7, 4);
  hint(133, 140, -10, 12, 'Chain the slides — jumping out of a slide keeps the boost');

  // ============================================================= SECTION 4 — wall run
  // A 13 m gap: impossible to jump, simple once you commit to the wall on your left.
  const wallZ = -12.5;   // face sits flush with the r6 roof edge at z = -12
  b.box(179.75, 20, wallZ - 2.1, 17.5, 38.8, 3.2, MAT.facade, { wallrun: false });
  wallrunPanel(b, 179.75, r6.y - 0.4, wallZ, 17.5, 7.5, 1.0, true);
  paint(b, 172.5, r6.y, -11.3, 7, 1.4);
  arrow(b, 168, r6.y, -11.3, YAW_EAST);
  arrow(b, 163, r6.y, -10.2, YAW_EAST);
  hint(162, 176, -12, -4, 'Hug the red wall, jump — then <b>run along it</b> and <b>SPACE</b> to leap off');

  const r7 = roof(189, 212, -16, 6, 40, { openEdges: ['e'] });
  paint(b, 190, r7.y, -10, 2.0, 12, false);
  checkpointGate(3, 193, r7.y, -9, 3.0, 'CHECKPOINT 3');
  flag(b, 196, r7.y, 4);

  // ============================================================= SECTION 5 — combination
  ventBox(b, 201, r7.y, -8, 1.4, 1.05, 2.8, true);
  acUnit(b, 206, r7.y, -14);
  roofBlock(b, 209, r7.y, 2, 4, 1.3, 5, false);
  arrow(b, 204, r7.y, -5, YAW_EAST);

  const r8 = roof(218, 236, -14, 7, 40.4, { openEdges: ['e', 'w', 's'] });   // 6.0 m gap
  paint(b, 219, r8.y, -4, 1.6, 12, false);
  slideDuct(b, 225, r8.y, -4, 12, 1.14, 2.0);
  ventBox(b, 231, r8.y, -4, 1.4, 1.0, 2.6, true);
  acUnit(b, 222, r8.y, -12);
  flag(b, 234, r8.y, -12);
  hint(218, 226, -13, 6, 'Slide, vault — then take the wall on your <b>right</b>');

  // second wall run, mirrored to the other side of the route
  // Sits just inside the roof edge so the landing roof beyond can share the same lane.
  const wall2Z = 6.3;
  b.box(239.5, 20, wall2Z + 2.1, 17, 40.0, 3.2, MAT.facade, { wallrun: false });
  wallrunPanel(b, 239.5, r8.y - 0.4, wall2Z, 17, 7.5, 1.0, true);
  paint(b, 232.5, r8.y, 5.1, 7, 1.4);
  arrow(b, 229, r8.y, 5.1, YAW_EAST);
  arrow(b, 224, r8.y, 3.8, YAW_EAST);

  const r9 = roof(249, 268, -10, 6, 40.4);                         // 13 m gap
  paint(b, 250, r9.y, 3, 2.0, 10, false);
  checkpointGate(4, 253, r9.y, 2, 2.6, 'CHECKPOINT 4');
  acUnit(b, 265, r9.y, -7);
  redTower(b, 252, r9.y, -7, 6.5);
  arrow(b, 262, r9.y, 3, YAW_EAST);

  // stepping-stone pillars
  const pillars: Array<[number, number, number, number, number]> = [
    [272.5, 278.5, 1, 7, 39.8],
    [283, 289, 4, 10, 39.2],
    [293.5, 299.5, 0, 6, 38.6],
  ];
  for (const [x0, x1, z0, z1, y] of pillars) {
    building(b, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y, { parapet: false, wallrun: true });
    paint(b, (x0 + x1) / 2, y, (z0 + z1) / 2, 3.0, 3.0);
    flag(b, x0 + 0.7, y, z0 + 0.7, 2.2);
  }
  hint(268, 274, -8, 6, 'Three hops — keep sprinting, do not stop on the pillars');

  // ============================================================= SECTION 6 — final sprint
  const r10 = roof(304, 338, -8, 13, 38.0, { openEdges: ['e', 'w'] });
  paint(b, 305, r10.y, 2, 1.8, 14, false);
  checkpointGate(5, 308, r10.y, 2.5, 2.6, 'CHECKPOINT 5');
  ventBox(b, 316, r10.y, 2, 1.4, 1.0, 3.0, true);
  acUnit(b, 322, r10.y, 10);
  slideDuct(b, 329, r10.y, 2, 12, 1.14, 2.0);
  paint(b, 324.6, r10.y, 2, 1.6, 9);
  arrow(b, 312, r10.y, 2, YAW_EAST);
  flag(b, 336, r10.y, -6); flag(b, 307, r10.y, 11);
  hint(304, 312, -7, 12, 'Final stretch — three roofs and the finish line');

  const rA = roof(344.2, 372, -6, 14, 37.4);                       // 6.2 m gap
  paint(b, 345.2, rA.y, 3, 1.8, 14, false);
  checkpointGate(6, 348, rA.y, 3, 2.6, 'CHECKPOINT 6');
  redRamp(b, 355, rA.y, 10);
  ventBox(b, 355.5, rA.y, 2, 1.4, 1.0, 3.2, true);
  acUnit(b, 352, rA.y, 12);
  roofBlock(b, 368, rA.y, 12, 4, 1.4, 4, false);
  slideDuct(b, 362, rA.y, 2, 12, 1.14, 2.0);
  paint(b, 357.6, rA.y, 2, 1.6, 9);
  antenna(b, 370, rA.y, -4, 9);
  flag(b, 346, rA.y, 12);

  const rB = roof(377.6, 399, -11, 8, 36.8, { openEdges: ['e', 'w'] });  // 5.6 m gap
  paint(b, 379, rB.y, -1, 1.8, 12, false);
  ventBox(b, 386, rB.y, -4, 1.4, 1.0, 2.6, true);
  ventBox(b, 386, rB.y, 3, 1.4, 1.0, 2.6, true);
  acUnit(b, 395, rB.y, -8);
  redTower(b, 382, rB.y, 6, 6);
  arrow(b, 391, rB.y, -1, YAW_EAST);
  grate(b, 393, rB.y, 1, 5, 4);

  const r11 = roof(405.4, 452, -9, 13, 36.2, { openEdges: ['w'] });      // 6.4 m gap
  paint(b, 406.4, r11.y, 1, 1.8, 14, false);
  ventBox(b, 416, r11.y, 5, 1.4, 0.95, 2.4, true);
  ventBox(b, 416, r11.y, -3, 1.4, 0.95, 2.4, true);
  redTower(b, 448, r11.y, -6, 8);
  antenna(b, 450, r11.y, 10, 11);
  flag(b, 444, r11.y, 11); flag(b, 430, r11.y, -8);
  grate(b, 424, r11.y, 1, 6, 5);
  arrow(b, 412, r11.y, 1, YAW_EAST);
  // finish apron
  paint(b, 438, r11.y, 1, 7, 18);
  b.box(438, r11.y + 0.03, 1, 6.2, 0.04, 17.2, MAT.white, { solid: false, castShadow: false });
  checkpointGate(7, 438, r11.y, 1, 4.6, 'FINISH', true);

  // ----------------------------------------------------------------- spawn
  const spawn = new THREE.Vector3(-20, r1.y + 0.1, 0);

  // Start gate behind the player.
  checkpoints.defs[0] = {
    name: 'START', position: new THREE.Vector3(-20, r1.y + 1.5, 0),
    size: new THREE.Vector3(2, 1.5, 4), spawn: spawn.clone(), yaw: YAW_EAST, section: 1,
  };
  checkpoints.reached = 1;

  // Build the gate meshes now that every definition exists.
  checkpoints.defs.forEach((def, i) => checkpoints.buildMarker(b, def, i));

  const bounds = { minX: -40, maxX: 470, minZ: -40, maxZ: 42 };

  return { group, collision, checkpoints, hints, spawn, spawnYaw: YAW_EAST, bounds, killY: 18 };

  // ----------------------------------------------------------------- helpers
  function checkpointGate(
    index: number, x: number, y: number, z: number, halfWidth: number,
    name: string, finish = false,
  ) {
    checkpoints.defs[index] = {
      name,
      position: new THREE.Vector3(x, y + 2.0, z),
      size: new THREE.Vector3(1.4, 2.0, halfWidth),
      spawn: new THREE.Vector3(x - 2.5, y + 0.1, z),
      yaw: YAW_EAST,
      section: Math.min(index + 1, 6),
      finish,
    };
  }
}
