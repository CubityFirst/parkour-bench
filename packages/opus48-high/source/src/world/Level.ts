/**
 * Level — builds the single, complete rooftop parkour course: geometry,
 * colliders, runner-vision red accents, checkpoints and the finish trigger.
 *
 * The route runs along +X through six sections (tutorial, rooftop jumps, slide
 * challenge, wall run, parkour combination, final sprint). All jump distances
 * are tuned to the movement values in PlayerPhysics so the level is always
 * completable, with landing room and ledge-recovery as safety nets.
 */

import * as THREE from 'three';
import { CollisionWorld, SurfaceTag } from './CollisionWorld';
import { Palette, boxBetween, createPalette } from './Materials';

export interface SectionMarker {
  x: number;
  name: string;
}

export class Level {
  readonly group = new THREE.Group();
  readonly collision = new CollisionWorld();
  readonly palette: Palette = createPalette();

  spawnPos = new THREE.Vector3(5, 0.05, 0);
  spawnYaw = -Math.PI / 2; // face +X

  /** Checkpoint definitions: {name, spawn, yaw, trigger}. */
  readonly checkpoints: {
    name: string;
    spawn: THREE.Vector3;
    yaw: number;
    trigger: THREE.Box3;
  }[] = [];

  finishTrigger = new THREE.Box3();
  finishMarker = new THREE.Vector3();

  /** Section name by X position, for the HUD. */
  readonly sections: SectionMarker[] = [];

  deathY = -16;
  sunDirection = new THREE.Vector3(0.38, 0.88, 0.28).normalize();

  readonly center = new THREE.Vector3(161, 0, 0);
  readonly length = 340;

  build() {
    this.buildTutorial();
    this.buildRooftopJumps();
    this.buildSlideChallenge();
    this.buildWallRun();
    this.buildCombination();
    this.buildFinalSprint();
  }

  // ------------------------------------------------------------- helpers
  private solidBox(
    minx: number,
    miny: number,
    minz: number,
    maxx: number,
    maxy: number,
    maxz: number,
    tag: SurfaceTag,
    material: THREE.Material,
    opts: { solid?: boolean; shadow?: boolean } = {},
  ): THREE.Mesh {
    const min = new THREE.Vector3(minx, miny, minz);
    const max = new THREE.Vector3(maxx, maxy, maxz);
    const mesh = boxBetween(min, max, material);
    const shadow = opts.shadow ?? true;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (opts.solid ?? true) {
      this.collision.add(new THREE.Box3(min.clone(), max.clone()), tag);
    }
    return mesh;
  }

  /** A rooftop building box with optional edge parapets. */
  private building(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    topY: number,
    opts: { mat?: THREE.Material; rails?: 'both' | 'none' | 'posZ' | 'negZ'; depth?: number } = {},
  ) {
    const mat = opts.mat ?? this.palette.roof;
    const depth = opts.depth ?? 55;
    this.solidBox(x0, topY - depth, z0, x1, topY, z1, 'roof', mat);

    const rails = opts.rails ?? 'both';
    const railH = 0.5;
    const t = 0.14;
    const addRail = (zc: number) => {
      this.solidBox(
        x0,
        topY,
        zc - t,
        x1,
        topY + railH,
        zc + t,
        'rail',
        this.palette.rail,
        { shadow: false },
      );
    };
    if (rails === 'both' || rails === 'negZ') addRail(z0 + t);
    if (rails === 'both' || rails === 'posZ') addRail(z1 - t);
  }

  /** Flat red "runner vision" pad painted on a roof (visual only). */
  private redPad(x: number, z: number, topY: number, sx = 1.6, sz = 3.2) {
    this.solidBox(
      x - sx / 2,
      topY,
      z - sz / 2,
      x + sx / 2,
      topY + 0.05,
      z + sz / 2,
      'prop',
      this.palette.redGlow,
      { solid: false, shadow: false },
    );
  }

  /** Red chevron arrow pointing +X, guiding the route (visual only). */
  private redArrow(x: number, z: number, topY: number) {
    for (let i = 0; i < 3; i++) {
      this.solidBox(
        x + i * 0.9,
        topY,
        z - (1.0 - i * 0.25),
        x + i * 0.9 + 0.4,
        topY + 0.05,
        z + (1.0 - i * 0.25),
        'prop',
        this.palette.redGlow,
        { solid: false, shadow: false },
      );
    }
  }

  private acUnit(x: number, z: number, topY: number, w = 1.6, h = 0.9, d = 1.4) {
    this.solidBox(
      x - w / 2,
      topY,
      z - d / 2,
      x + w / 2,
      topY + h,
      z + d / 2,
      'obstacle',
      this.palette.metalDark,
    );
    // little vent grille cap
    this.solidBox(
      x - w / 2 + 0.1,
      topY + h,
      z - d / 2 + 0.1,
      x + w / 2 - 0.1,
      topY + h + 0.08,
      z + d / 2 - 0.1,
      'prop',
      this.palette.trim,
      { solid: false, shadow: false },
    );
  }

  /** Rooftop housing (grey box) with a red door accent. */
  private housing(x: number, z: number, topY: number, w = 3, h = 2.4, d = 3) {
    this.solidBox(
      x - w / 2,
      topY,
      z - d / 2,
      x + w / 2,
      topY + h,
      z + d / 2,
      'wall',
      this.palette.concrete,
    );
    // red door on the -X face
    this.solidBox(
      x - w / 2 - 0.03,
      topY,
      z - 0.5,
      x - w / 2 + 0.02,
      topY + 1.7,
      z + 0.5,
      'prop',
      this.palette.red,
      { solid: false, shadow: false },
    );
  }

  /** Red overhead duct the player must slide under; spans full z of the roof. */
  private slideDuct(x: number, z0: number, z1: number, topY: number) {
    const bottom = topY + 1.15;
    const top = topY + 2.05;
    // Main horizontal duct (the thing you slide under).
    this.solidBox(x - 0.45, bottom, z0, x + 0.45, top, z1, 'obstacle', this.palette.red);
    // Support legs at each end (visual only, out of the slide lane).
    this.solidBox(x - 0.45, topY, z0, x + 0.45, bottom, z0 + 0.35, 'prop', this.palette.red, {
      solid: false,
    });
    this.solidBox(x - 0.45, topY, z1 - 0.35, x + 0.45, bottom, z1, 'prop', this.palette.red, {
      solid: false,
    });
  }

  private wallRunWall(x0: number, x1: number, z: number, topY: number, side: 'neg' | 'pos') {
    const thick = 0.4;
    const zMin = side === 'neg' ? z - thick : z;
    const zMax = side === 'neg' ? z : z + thick;
    this.solidBox(x0, topY - 6, zMin, x1, topY + 6, zMax, 'wallrun', this.palette.red);
    // subtle white frame top so the red surface reads as architectural
    this.solidBox(x0, topY + 6, zMin - 0.05, x1, topY + 6.3, zMax + 0.05, 'prop', this.palette.roof, {
      solid: false,
    });
  }

  private addCheckpoint(name: string, x: number, topY: number, z0: number, z1: number) {
    const spawn = new THREE.Vector3(x + 1.2, topY + 0.05, 0);
    const trigger = new THREE.Box3(
      new THREE.Vector3(x, topY - 0.5, z0),
      new THREE.Vector3(x + 2.2, topY + 2.6, z1),
    );
    this.checkpoints.push({ name, spawn, yaw: -Math.PI / 2, trigger });

    // Subtle visual gate: two slim red posts framing the checkpoint line.
    this.solidBox(x + 1, topY, z0 + 0.3, x + 1.2, topY + 2.2, z0 + 0.5, 'prop', this.palette.redGlow, {
      solid: false,
    });
    this.solidBox(x + 1, topY, z1 - 0.5, x + 1.2, topY + 2.2, z1 - 0.3, 'prop', this.palette.redGlow, {
      solid: false,
    });
  }

  // ------------------------------------------------------- SECTION 1
  private buildTutorial() {
    this.sections.push({ x: 0, name: 'WARM-UP' });
    const top = 0;
    this.building(0, 26, -9, 9, top, { mat: this.palette.roof });
    this.spawnPos.set(5, top + 0.05, 0);

    // A small vault obstacle and a guide, then a short gap at the far edge.
    this.redArrow(9, 0, top);
    this.solidBox(13.4, top, -1.1, 14.8, top + 0.9, 1.1, 'vault', this.palette.red); // vault crate
    this.acUnit(20, 5.5, top);
    this.housing(18, -6, top, 3, 2.6, 3);
    this.redPad(25, 0, top); // launch marker at the gap
  }

  // ------------------------------------------------------- SECTION 2
  private buildRooftopJumps() {
    this.sections.push({ x: 30, name: 'ROOFTOP JUMPS' });
    const b1 = 0;
    this.building(31.5, 50, -8, 8, b1, { mat: this.palette.roofB });
    this.redArrow(33.5, 0, b1);
    this.acUnit(42, -5, b1);
    this.redPad(49, 0, b1);

    const b2 = -0.5;
    this.building(55.5, 72, -7.5, 7.5, b2, { mat: this.palette.roof });
    this.redPad(56.5, 0, b2);
    this.housing(64, 5.5, b2, 3, 2.2, 3);
    this.redPad(71, 0, b2);
  }

  // ------------------------------------------------------- SECTION 3
  private buildSlideChallenge() {
    this.sections.push({ x: 77, name: 'SLIDE' });
    const top = 0;
    this.building(77.5, 132, -8, 8, top, { mat: this.palette.roof });
    this.addCheckpoint('SLIDE SECTION', 78, top, -8, 8);

    // Overhead red ducts: must slide under, chaining momentum.
    this.slideDuct(92, -8, 8, top);
    this.slideDuct(105, -8, 8, top);
    this.slideDuct(118, -8, 8, top);

    // A couple of AC units to weave the slide line.
    this.acUnit(99, 6, top);
    this.acUnit(112, -6, top);
    this.redArrow(85, 0, top);
    this.redPad(131, 0, top);
  }

  // ------------------------------------------------------- SECTION 4
  private buildWallRun() {
    this.sections.push({ x: 137, name: 'WALL RUN' });
    const top = 0;
    // Approach roof, no rail on the wall side so the wall reads as runnable.
    this.building(137, 150, -8, 8, top, { mat: this.palette.roofB, rails: 'posZ' });
    this.addCheckpoint('WALL RUN', 137.5, top, -8, 8);

    // The wall sits along the -Z edge, starting on the roof then extending over
    // a gap too wide to jump. Red = runnable (runner vision).
    this.wallRunWall(146, 166, -8.0, top, 'neg');
    // Guide the player into the left lane beside the wall.
    this.redArrow(139, -6.2, top);
    this.redPad(149, -6.2, top);

    // Landing roof after the wall run, slightly lower for forgiveness.
    const b5 = -0.5;
    this.building(165, 186, -8, 8, b5, { mat: this.palette.roof });
    this.addCheckpoint('AFTER WALL RUN', 165.5, b5, -8, 8);
    this.redPad(185, 0, b5);
  }

  // ------------------------------------------------------- SECTION 5
  private buildCombination() {
    this.sections.push({ x: 191, name: 'COMBINATION' });
    const b6 = 0;
    this.building(191, 212, -8, 8, b6, { mat: this.palette.roofB });
    this.addCheckpoint('COMBINATION', 191, b6, -8, 8);

    // Vault crate, then slide duct, then launch.
    this.redArrow(193, 0, b6);
    this.solidBox(196.4, b6, -1.1, 197.8, b6 + 0.9, 1.1, 'vault', this.palette.red);
    this.slideDuct(205, -8, 8, b6);
    this.redPad(211, 0, b6);

    // Short roof leading into a second wall run (wall on +Z side this time).
    const b7 = 0;
    this.building(217, 226, -8, 8, b7, { mat: this.palette.roof, rails: 'negZ' });
    this.redArrow(218, 6.2, b7);
    this.redPad(225, 6.2, b7);
    this.wallRunWall(222, 241, 8.0, b7, 'pos');

    const b8 = -0.5;
    this.building(240, 256, -8, 8, b8, { mat: this.palette.roofB });
    this.addCheckpoint('FINAL STRETCH', 240.5, b8, -8, 8);
    this.redPad(255, 0, b8);
  }

  // ------------------------------------------------------- SECTION 6
  private buildFinalSprint() {
    this.sections.push({ x: 261, name: 'FINAL SPRINT' });
    this.building(261, 272, -7, 7, 0, { mat: this.palette.roof });
    this.redPad(271, 0, 0);
    this.building(277, 288, -7, 7, 0, { mat: this.palette.roofB });
    this.redPad(287, 0, 0);

    const topF = 0;
    this.building(293, 322, -9, 9, topF, { mat: this.palette.roof });
    this.redArrow(296, 0, topF);

    // Finish gate: two tall red posts + beam, with a glowing finish strip.
    this.solidBox(304.4, topF, -3.2, 305.2, topF + 3.4, -2.6, 'prop', this.palette.redGlow);
    this.solidBox(304.4, topF, 2.6, 305.2, topF + 3.4, 3.2, 'prop', this.palette.redGlow);
    this.solidBox(304.4, topF + 3.4, -3.2, 305.2, topF + 3.8, 3.2, 'prop', this.palette.redGlow);
    // Glowing finish strip on the ground.
    this.solidBox(304.3, topF, -9, 305.3, topF + 0.06, 9, 'prop', this.palette.redGlow, {
      solid: false,
      shadow: false,
    });

    this.finishMarker.set(305, topF + 1.7, 0);
    this.finishTrigger.set(
      new THREE.Vector3(303.5, topF - 0.5, -9),
      new THREE.Vector3(306.5, topF + 3.5, 9),
    );
  }
}
