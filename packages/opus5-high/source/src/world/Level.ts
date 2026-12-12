/**
 * The level: one continuous rooftop route across six sections.
 *
 *   1  WARM UP         large roof, vault block, duct to slide under, first gap
 *   2  ROOFTOP JUMPS   four roofs, running jumps, stepping gently downhill
 *   3  DUCT RUN        three ducts in a row that must be slid under at speed
 *   4  WALL RUN        an 11 m gap with a red wall running alongside it
 *   5  COMBINATION     vault, narrow bridge, slide, a second wall run
 *   6  FINAL SPRINT    four quick roofs into the finish arch
 *
 * All gaps are tuned against the movement constants in PlayerState.TUNE:
 * a sprint jump covers ~7.8 m flat, so 6.0–6.5 m gaps are comfortable but
 * demand real speed, and the 11 m wall-run gaps are impossible without the
 * wall.
 */

import * as THREE from 'three';
import { CollisionWorld, SOLID, NOMANTLE, WALLRUN } from './CollisionWorld';
import { WorldBuilder } from './WorldBuilder';
import { Checkpoints, Zone } from './Checkpoints';
import { CityGenerator } from './CityGenerator';

export interface HintZone extends Zone {
  text: string;
  shown: boolean;
}

/** Yaw that faces +X — the direction the whole route runs. */
const EAST = -Math.PI / 2;

export class Level {
  readonly group = new THREE.Group();
  readonly collision = new CollisionWorld();
  readonly checkpoints = new Checkpoints();
  readonly hints: HintZone[] = [];
  readonly spawn = { position: new THREE.Vector3(-8, 40.05, 0), yaw: EAST };
  readonly killY = 2;
  finishZone: Zone = { x0: 0, x1: 0, z0: 0, z1: 0, y0: 0, y1: 0 };
  readonly bounds = { x0: -40, x1: 456, z0: -46, z1: 62 };

  private b: WorldBuilder;

  constructor() {
    this.b = new WorldBuilder(this.collision);
    this.group.add(this.b.group);
    this.group.add(this.checkpoints.group);

    this.sectionOne();
    this.sectionTwo();
    this.sectionThree();
    this.sectionFour();
    this.sectionFive();
    this.sectionSix();

    const city = new CityGenerator(this.bounds);
    this.group.add(city.group);
  }

  // ============================================================ 1 · WARM UP

  private sectionOne(): void {
    const b = this.b;
    const top = 40;
    b.building({ x0: -16, x1: 40, z0: -18, z1: 18, top, edges: { e: 'lip' } });

    this.checkpoints.add(-10, top, 0, EAST, '1 · WARM UP', 9);

    // vault obstacle
    b.vaultBlock(11, top, 0, 1.0, 1.0, 6);
    b.arrow(7, top, 0, EAST, 2.2);

    // duct to slide under
    b.slideGate(23, top, 0, 8, 1.16);
    b.arrow(18.5, top, 0, EAST, 2.2);

    // take-off marker at the first gap
    b.rampMarker(37.4, top, 5.6, 0, 4.2, 3.0, 0.5);
    b.arrow(32.5, top, 0, EAST, 2.6);

    // dressing
    b.hut(-6, top, -13, 0);
    b.antenna(-12, top, 13, 8);
    b.waterTower(31, top, -13);
    b.pipeRun(-14, 12, 20, 12, top + 0.4);
    b.grate(2, top, 8, 5, 4);
    b.dressRoof(-16, 40, -18, 18, top, -6, 6, 8);

    this.hint(-16, 4, -18, 18, top, 'W A S D to move · hold <b>SHIFT</b> to sprint');
    this.hint(4, 15, -18, 18, top, 'Sprint straight at the red block to <b>VAULT</b> it — or press <b>E</b>');
    this.hint(15, 28, -18, 18, top, 'Hold <b>CTRL</b> while sprinting to <b>SLIDE</b> under the duct');
    this.hint(28, 40, -18, 18, top, 'Sprint and press <b>SPACE</b> to clear the gap');
  }

  // ===================================================== 2 · ROOFTOP JUMPS

  private sectionTwo(): void {
    const b = this.b;

    // gap 6.0
    b.building({ x0: 46, x1: 66, z0: -14, z1: 14, top: 39.2, edges: { w: 'lip', e: 'lip' } });
    this.checkpoints.add(50, 39.2, 0, EAST, '2 · ROOFTOP JUMPS', 9);
    b.arrow(61, 39.2, 0, EAST, 2.6);
    b.rampMarker(63.4, 39.2, 5.6, 0, 4.0, 2.8, 0.45);
    b.acUnit(53, 39.2, -10);
    b.skylight(56, 39.2, 9, 4, 3.5);
    b.dressRoof(46, 66, -14, 14, 39.2, -5, 5, 4);

    // gap 6.3, drops 1.6
    b.building({ x0: 72.3, x1: 90, z0: -18, z1: 6, top: 38.4, edges: { w: 'lip', e: 'lip' } });
    b.arrow(85, 38.4, -4, EAST, 2.6);
    b.pipeRun(73, -14, 89, -14, 38.8);
    b.hut(78, 38.4, -14, 0);
    b.dressRoof(72.3, 90, -18, 6, 38.4, -8, 2, 4);

    // gap 6.3, drops 1.4
    b.building({ x0: 96.3, x1: 116, z0: -12, z1: 10, top: 37, edges: { w: 'lip', e: 'lip' } });
    b.arrow(111, 37, -1, EAST, 2.6);
    b.rampMarker(113.4, 37, 4.6, 0, 4.0, 2.8, 0.45);
    b.vaultBlock(104, 37, -1, 0.9, 0.85, 5);
    b.dressRoof(96.3, 116, -12, 10, 37, -6, 4, 4);

    // gap 6.5, drops 1.0
    b.building({ x0: 122.5, x1: 142, z0: -6, z1: 16, top: 36, edges: { w: 'lip', e: 'lip' } });
    b.arrow(137, 36, 6, EAST, 2.6);
    b.waterTower(127, 36, -2);
    b.dressRoof(122.5, 142, -6, 16, 36, 1, 11, 4);

    this.hint(118, 132, -6, 16, 36, 'Chain the jumps — landing with speed keeps your momentum');
  }

  // ========================================================= 3 · DUCT RUN

  private sectionThree(): void {
    const b = this.b;
    const top = 35.5;
    // gap 6.0
    b.building({ x0: 148, x1: 174, z0: 2, z1: 18, top, edges: { w: 'lip', e: 'open' } });
    this.checkpoints.add(152, top, 10, EAST, '3 · DUCT RUN', 9);

    // three ducts to slide under, spaced so you can barely stand up between
    b.slideGate(157, top, 10, 9, 1.16);
    b.slideGate(163.5, top, 10, 9, 1.15);
    b.slideGate(170, top, 10, 9, 1.14);
    b.arrow(154, top, 10, EAST, 2.4);
    b.pipeRun(149, 4, 173, 4, top + 0.5);
    b.pipeRun(149, 16.5, 173, 16.5, top + 0.5);
    b.acUnit(151, top, 5);
    b.acUnit(151, top, 15.5);

    // the rest of the east edge is walled off — the only way on is the corridor
    b.solid('white', 173.66, top + 0.49, 9, 0.34, 0.98, 14, SOLID | NOMANTLE, 3);

    this.hint(144, 156, 2, 18, top, 'Three ducts — hold <b>CTRL</b> and keep sliding to stay fast');
  }

  // ========================================================= 4 · WALL RUN

  private sectionFour(): void {
    const b = this.b;
    const top = 35.5;

    // narrow approach corridor hugging the red wall
    b.building({ x0: 174, x1: 186, z0: 16, z1: 18, top, edges: { n: 'open', s: 'open', e: 'open', w: 'open' } });
    b.railing(174, 16.05, 186, 16.05, top, true, 0.95);
    this.checkpoints.add(177, top, 17, EAST, '4 · WALL RUN', 3.2);
    b.arrow(181, top, 17, EAST, 1.7);

    // the wall-run tower: its south face runs the length of the gap
    b.building({
      x0: 172, x1: 197, z0: 18, z1: 38, top: 52,
      skin: 'glass', wallrun: true,
      edges: { n: 'wall', s: 'open', e: 'wall', w: 'wall' },
    });
    // red paint marks exactly where you can run
    b.wallPaint(185.5, top + 2.6, 17.97, 23, 5.2, 'z', -1);
    for (let x = 176; x < 197; x += 4) {
      b.decor('red', x, top + 5.6, 17.9, 1.4, 0.26, 0.2, 1);
    }

    // landing roof on the far side
    b.building({ x0: 197, x1: 220, z0: 8, z1: 30, top: 35, edges: { w: 'lip', e: 'lip' } });
    b.arrow(200, 35, 16, EAST, 2.6);
    b.dressRoof(197, 220, 8, 30, 35, 11, 21, 5);

    this.hint(172, 186, 15, 19, top, 'Sprint off the edge — you will catch the <b>red wall</b> on your right. <b>SPACE</b> to jump off');
  }

  // ====================================================== 5 · COMBINATION

  private sectionFive(): void {
    const b = this.b;

    this.checkpoints.add(201, 35, 16, EAST, '5 · COMBINATION', 9);
    b.vaultBlock(206, 35, 16, 1.0, 1.05, 7);
    b.slideGate(213, 35, 16, 8, 1.15);
    b.rampMarker(217.4, 35, 21.6, 0, 4.0, 2.8, 0.45);
    b.acUnit(203, 35, 27);
    b.waterTower(216, 35, 11);

    // gap 5.6 → narrow bridge
    b.building({
      x0: 225.6, x1: 240, z0: 12.5, z1: 19.5, top: 34,
      edges: { n: 'open', s: 'open', e: 'open', w: 'open' },
    });
    b.railing(225.6, 12.6, 240, 12.6, 34, true, 0.95);
    b.railing(225.6, 19.4, 240, 19.4, 34, true, 0.95);
    b.slideGate(232, 34, 16, 5.6, 1.15);
    b.grate(228, 34, 16, 3, 6);

    // gap 6.0
    b.building({ x0: 246, x1: 260, z0: 14, z1: 30, top: 33, edges: { w: 'lip', e: 'open' } });
    this.checkpoints.add(250, 33, 19, EAST, '5 · COMBINATION', 10);
    b.vaultBlock(253, 33, 19, 1.0, 1.0, 7);
    b.arrow(257, 33, 15.5, EAST, 2.2);
    b.solid('white', 259.66, 33.49, 23, 0.34, 0.98, 14, SOLID | NOMANTLE, 3);
    b.dressRoof(246, 260, 14, 30, 33, 13, 23, 3);

    // second corridor — this time the wall is on your right
    b.building({ x0: 260, x1: 274, z0: 14, z1: 16, top: 33, edges: { n: 'open', s: 'open', e: 'open', w: 'open' } });
    b.railing(260, 15.95, 274, 15.95, 33, true, 0.95);
    b.arrow(269, 33, 15, EAST, 1.7);

    b.building({
      x0: 258, x1: 285, z0: -12, z1: 14, top: 46,
      skin: 'glass', wallrun: true,
      edges: { n: 'open', s: 'wall', e: 'wall', w: 'wall' },
    });
    b.wallPaint(273.5, 35.6, 14.03, 23, 5.2, 'z', 1);
    for (let x = 262; x < 285; x += 4) {
      b.decor('red', x, 38.6, 14.1, 1.4, 0.26, 0.2, 1);
    }

    b.building({ x0: 285, x1: 308, z0: 6, z1: 28, top: 32.5, edges: { w: 'lip', e: 'lip' } });
    b.dressRoof(285, 308, 6, 28, 32.5, 11, 21, 5);

    this.hint(240, 252, 14, 30, 33, 'Vault the duct without slowing down');
    this.hint(258, 274, 13, 17, 33, 'The wall is on your <b>left</b> this time');
  }

  // ====================================================== 6 · FINAL SPRINT

  private sectionSix(): void {
    const b = this.b;
    this.checkpoints.add(289, 32.5, 15, EAST, '6 · FINAL SPRINT', 10);
    b.arrow(303, 32.5, 15, EAST, 2.6);
    b.rampMarker(305.4, 32.5, 20.6, 0, 4.0, 2.8, 0.45);

    b.building({ x0: 314.3, x1: 332, z0: 7, z1: 25, top: 32, edges: { w: 'lip', e: 'lip' } });
    b.vaultBlock(322, 32, 15, 0.9, 0.9, 6);
    b.arrow(328, 32, 15, EAST, 2.4);
    b.dressRoof(314.3, 332, 7, 25, 32, 11, 19, 3);

    b.building({ x0: 338.3, x1: 354, z0: 8, z1: 26, top: 31.5, edges: { w: 'lip', e: 'lip' } });
    b.slideGate(346, 31.5, 15, 8, 1.15);
    b.arrow(351, 31.5, 15, EAST, 2.4);
    b.dressRoof(338.3, 354, 8, 26, 31.5, 11, 19, 3);

    b.building({ x0: 360.5, x1: 376, z0: 6, z1: 24, top: 31, edges: { w: 'lip', e: 'lip' } });
    b.vaultBlock(367, 31, 14, 0.9, 0.95, 6);
    b.arrow(372, 31, 14, EAST, 2.6);
    b.dressRoof(360.5, 376, 6, 24, 31, 10, 18, 3);

    b.building({ x0: 382.5, x1: 402, z0: 5, z1: 25, top: 30.7, edges: { w: 'lip', e: 'lip' } });
    b.arrow(396, 30.7, 14, EAST, 2.6);
    b.rampMarker(399.4, 30.7, 19.6, 0, 4.2, 3.0, 0.5);
    b.dressRoof(382.5, 402, 5, 25, 30.7, 10, 18, 3);

    // finish roof
    const top = 30.4;
    b.building({ x0: 408.5, x1: 438, z0: 2, z1: 28, top, edges: { w: 'lip' } });
    b.dressRoof(418, 438, 2, 28, top, 8, 22, 6);
    this.finishArch(419, top, 15);
    this.finishZone = { x0: 416.5, x1: 421.5, z0: 7, z1: 23, y0: top - 2, y1: top + 7 };

    this.hint(402, 416, 2, 28, top, 'Cross the red line');
  }

  private finishArch(x: number, y: number, z: number): void {
    const b = this.b;
    const width = 16;
    const h = 6.4;
    for (const s of [-1, 1]) {
      b.solid('red', x, y + h / 2, z + (s * width) / 2, 0.9, h, 0.9, SOLID | NOMANTLE, 2);
    }
    b.decor('red', x, y + h, z, 1.1, 0.9, width + 0.9, 2);
    b.decor('dark', x, y + h - 0.95, z, 1.2, 0.3, width, 2);

    // painted finish line on the roof
    const paint = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, width),
      new THREE.MeshBasicMaterial({ color: 0xe8382b, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    );
    paint.rotation.set(-Math.PI / 2, 0, 0);
    paint.position.set(x, y + 0.03, z);
    b.group.add(paint);

    b.arrow(x - 6, y, z, EAST, 3.2);
    for (let i = -1; i <= 1; i += 2) {
      b.flag(x - 1, y + h, z + (i * width) / 2, i > 0 ? 0 : Math.PI);
    }
    b.antenna(435, y, 4, 10);
    b.antenna(435, y, 24, 7);
  }

  // =================================================================== misc

  private hint(x0: number, x1: number, z0: number, z1: number, y: number, text: string): void {
    this.hints.push({ x0, x1, z0, z1, y0: y - 4, y1: y + 8, text, shown: false });
  }

  resetHints(): void {
    for (const h of this.hints) h.shown = false;
  }

  /** Count of wall-runnable surfaces, used by the loading sanity check. */
  get wallrunSurfaces(): number {
    return this.collision.boxes.filter((b) => b.flags & WALLRUN).length;
  }
}
