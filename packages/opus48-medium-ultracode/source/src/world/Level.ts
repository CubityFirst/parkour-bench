import * as THREE from 'three';
import { MAT, UNIT_BOX } from './materials';
import { CollisionWorld } from './CollisionWorld';
import { Checkpoints } from './Checkpoints';
import { buildBackgroundCity } from './CityGenerator';
import type { ColliderTags } from '../core/types';

export interface LevelBuildResult {
  group: THREE.Group;
  spawn: THREE.Vector3;
  spawnYaw: number;
  finishMin: THREE.Vector3;
  finishMax: THREE.Vector3;
  /** Approximate route length for progress readout. */
  routeLength: number;
}

/**
 * Builds the complete six-section rooftop level: geometry, colliders,
 * checkpoints, runner-vision accents and the finish trigger. Forward travel is
 * along -Z; lateral is X. All gaps are sized to be crossable with the tuned
 * movement values (see core/constants.ts).
 */
export class Level {
  readonly group = new THREE.Group();

  constructor(
    private readonly world: CollisionWorld,
    private readonly checkpoints: Checkpoints,
  ) {}

  build(): LevelBuildResult {
    this.group.add(buildBackgroundCity());

    // Start checkpoint (index 0, auto-activated) at the spawn point.
    this.addCheckpoint(0, 0, -2, 0, 'Start');

    // ---------------------------------------------------------- SECTION 1
    // Tutorial rooftop: run, sprint, jump, a vault obstacle and a small gap.
    this.building(0, -8, 9, 12, 0, 'white');
    this.rail(-9, -8, 12, 0, 'z');
    this.rail(9, -8, 12, 0, 'z');
    this.rail(0, 4, 9, 0, 'x');
    this.grate(0, -5, 2.2, 2.2, 0); // decorative dark grate like the reference
    this.acUnit(-5, -2, 0);
    this.acUnit(6, -9, 0);
    // Vault obstacle (red) — press E or jump over.
    this.vaultObstacle(0, -13, 3, 0, 0.9);
    this.redRamp(5, -16, 0); // red ramp decoration echoing the reference

    this.building(0, -30, 7, 6, 0, 'glass');
    this.chevrons(0, -20.5, 0); // guide toward the gap
    this.addCheckpoint(0, 0, -27, 0, 'Rooftop Start');

    // ---------------------------------------------------------- SECTION 2
    // Rooftop jumps: gaps with slight height + lateral changes.
    this.building(3, -46, 4, 5, 1.0, 'white');
    this.redPad(3, -42, 1.0);
    this.chevrons(1.5, -36.5, 0);
    this.flag(6, -46, 1.0);

    this.building(0, -61, 4, 5, 1.6, 'glass');
    this.chevrons(1.5, -51.5, 1.0);
    this.redPad(0, -57, 1.6);

    this.building(-3, -76, 4, 5, 0.8, 'white');
    this.chevrons(-1.5, -66.5, 1.6);
    this.flag(-6, -76, 0.8);
    this.acUnit(-4, -79, 0.8);
    this.addCheckpoint(-3, 0.8, -74, 0, 'Skyline Jumps');

    // ---------------------------------------------------------- SECTION 3
    // Sliding challenge: a long roof with low red ducts to slide under.
    this.building(0, -100, 5, 14, 0.8, 'white');
    this.chevrons(-1.5, -82.5, 0.8);
    this.slideDuct(0, -92, 5, 0.8);
    this.slideDuct(0, -100, 5, 0.8);
    this.slideDuct(0, -108, 5, 0.8);
    this.grate(0, -96, 3, 3, 0.8);
    this.addCheckpoint(0, 0.8, -111, 0, 'Vent Run');

    // ---------------------------------------------------------- SECTION 4
    // Wall run: an uncrossable gap bridged by a long red-striped wall.
    this.building(3.7, -120, 0.35, 7, 0.8, 'wall'); // the wall (tall, thin)
    this.wallRunCollider(3.7, -120, 0.35, 7, 0.8, 6.0);
    this.wallStripe(3.4, -120, 7, 3.4); // red runner-vision stripe on the wall face
    this.chevrons(2.5, -114.5, 0.8);
    this.flag(4.3, -127, 6.0);

    this.building(0, -132, 5, 7, 0.8, 'white');
    this.redPad(0, -127, 0.8);
    this.addCheckpoint(0, 0.8, -130, 0, 'The Wall');

    // ---------------------------------------------------------- SECTION 5
    // Combination: vault, slide, jump and a left-side wall run.
    this.building(2, -149, 4, 5, 0.8, 'glass');
    this.chevrons(1, -139.5, 0.8);
    this.vaultObstacle(2, -147, 4, 0.8, 0.95);

    this.building(-1, -164, 4, 5, 0.8, 'white');
    this.chevrons(0.5, -154.5, 0.8);
    this.slideDuct(-1, -164, 4, 0.8);

    // Left-side wall (normal points +x).
    this.building(-3.7, -174, 0.35, 6, 0.8, 'wall');
    this.wallRunCollider(-3.7, -174, 0.35, 6, 0.8, 6.0);
    this.wallStripe(-3.4, -174, 6, 3.4);
    this.chevrons(-2.5, -169, 0.8);

    this.building(0, -184, 5, 6, 0.8, 'white');
    this.redPad(0, -179, 0.8);
    this.addCheckpoint(0, 0.8, -182, 0, 'Combination');

    // ---------------------------------------------------------- SECTION 6
    // Final sprint: quick platforms to an obvious red finish.
    this.building(0, -199, 4, 4, 0.8, 'glass');
    this.chevrons(0, -190.5, 0.8);
    this.building(2, -212, 4, 4, 0.8, 'white');
    this.chevrons(1, -203.5, 0.8);
    this.flag(5, -212, 0.8);
    this.building(0, -227, 5, 6, 0.8, 'white');
    this.chevrons(1, -216.5, 0.8);

    // Finish gate (red) + trigger.
    const finishZ = -228;
    this.finishGate(0, finishZ, 0.8);
    const finishMin = new THREE.Vector3(-5, 0.8, finishZ - 1.2);
    const finishMax = new THREE.Vector3(5, 5, finishZ + 1.2);

    return {
      group: this.group,
      spawn: new THREE.Vector3(0, 0, -2),
      spawnYaw: 0,
      finishMin,
      finishMax,
      routeLength: 230,
    };
  }

  // ---------------------------------------------------------------- builders

  private box(
    cx: number, cy: number, cz: number,
    hx: number, hy: number, hz: number,
    mat: THREE.Material,
    cast = false, receive = true,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(UNIT_BOX, mat);
    mesh.scale.set(hx * 2, hy * 2, hz * 2);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    this.group.add(mesh);
    return mesh;
  }

  /** A building/platform: tall facade + white roof cap + top collider slab. */
  private building(
    cx: number, cz: number, hx: number, hz: number, topY: number,
    kind: 'white' | 'glass' | 'wall',
  ): void {
    const base = -40;
    const facadeMat = kind === 'glass' ? MAT.glass : kind === 'wall' ? MAT.concrete : MAT.roofWhite;
    const facadeTop = topY - 0.25;
    const facadeH = facadeTop - base;
    if (facadeH > 0) {
      this.box(cx, (base + facadeTop) / 2, cz, hx, facadeH / 2, hz, facadeMat, false, false);
    }
    // White roof cap (walkable surface reads white).
    this.box(cx, topY - 0.125, cz, hx, 0.125, hz, MAT.roofWhite, false, true);
    this.box(cx, topY - 0.3, cz, hx + 0.05, 0.05, hz + 0.05, MAT.roofEdge, false, false);

    // Collider: top slab, 2m thick.
    this.world.addMinMax(
      new THREE.Vector3(cx - hx, topY - 2, cz - hz),
      new THREE.Vector3(cx + hx, topY, cz + hz),
      { mantle: true },
    );
  }

  private wallRunCollider(
    cx: number, cz: number, hx: number, hz: number, bottomY: number, topY: number,
  ): void {
    this.world.addMinMax(
      new THREE.Vector3(cx - hx, bottomY, cz - hz),
      new THREE.Vector3(cx + hx, topY, cz + hz),
      { wallRun: true } as ColliderTags,
    );
  }

  private wallStripe(cx: number, cz: number, hz: number, atY: number): void {
    // Thin red stripe just proud of the wall face (visual only).
    this.box(cx, atY, cz, 0.06, 0.25, hz * 0.9, MAT.redSign, false, false);
  }

  private vaultObstacle(cx: number, cz: number, hx: number, baseTopY: number, height: number): void {
    const cy = baseTopY + height / 2;
    this.box(cx, cy, cz, hx, height / 2, 0.4, MAT.red, true, true);
    this.world.addMinMax(
      new THREE.Vector3(cx - hx, baseTopY, cz - 0.4),
      new THREE.Vector3(cx + hx, baseTopY + height, cz + 0.4),
      { vault: true, mantle: true },
    );
  }

  private slideDuct(cx: number, cz: number, hx: number, roofTopY: number): void {
    const bottom = roofTopY + 1.2; // low ceiling: slide under, can't stand
    const top = bottom + 0.7;
    const cy = (bottom + top) / 2;
    this.box(cx, cy, cz, hx, (top - bottom) / 2, 0.55, MAT.red, true, true);
    // Supports.
    this.box(cx - hx + 0.2, roofTopY + 0.6, cz, 0.12, 0.6, 0.12, MAT.darkMetal, true, true);
    this.box(cx + hx - 0.2, roofTopY + 0.6, cz, 0.12, 0.6, 0.12, MAT.darkMetal, true, true);
    this.world.addMinMax(
      new THREE.Vector3(cx - hx, bottom, cz - 0.55),
      new THREE.Vector3(cx + hx, top, cz + 0.55),
      {},
    );
  }

  private rail(cx: number, cz: number, half: number, topY: number, axis: 'x' | 'z'): void {
    const hx = axis === 'z' ? 0.06 : half;
    const hz = axis === 'z' ? half : 0.06;
    this.box(cx, topY + 0.5, cz, hx, 0.03, hz, MAT.railing, false, false);
    this.box(cx, topY + 0.95, cz, hx, 0.04, hz, MAT.railing, false, false);
    this.world.addMinMax(
      new THREE.Vector3(cx - hx, topY, cz - hz),
      new THREE.Vector3(cx + hx, topY + 1.0, cz + hz),
      {},
    );
  }

  private acUnit(cx: number, cz: number, topY: number): void {
    this.box(cx, topY + 0.35, cz, 0.7, 0.35, 0.5, MAT.concrete, true, true);
    this.box(cx, topY + 0.72, cz, 0.5, 0.03, 0.35, MAT.grate, false, true);
    this.world.addMinMax(
      new THREE.Vector3(cx - 0.7, topY, cz - 0.5),
      new THREE.Vector3(cx + 0.7, topY + 0.7, cz + 0.5),
      { vault: true, mantle: true },
    );
  }

  private grate(cx: number, cz: number, hx: number, hz: number, topY: number): void {
    this.box(cx, topY + 0.01, cz, hx, 0.01, hz, MAT.grate, false, true);
  }

  private redPad(cx: number, cz: number, topY: number): void {
    this.box(cx, topY + 0.015, cz, 1.3, 0.015, 1.3, MAT.redSign, false, true);
  }

  private redRamp(cx: number, cz: number, topY: number): void {
    const ramp = this.box(cx, topY + 0.35, cz, 1.0, 0.03, 1.4, MAT.red, true, true);
    ramp.rotation.x = -0.5;
  }

  private chevrons(cx: number, cz: number, topY: number): void {
    // A small red arrow pad to read the route direction.
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(UNIT_BOX, MAT.redSign);
      bar.scale.set(1.4, 0.02, 0.28);
      bar.position.set(0, 0, i * 0.5);
      g.add(bar);
    }
    g.position.set(cx, topY + 0.02, cz);
    this.group.add(g);
  }

  private flag(cx: number, cz: number, topY: number): void {
    // Orange pennant like the reference rooftops.
    this.box(cx, topY + 1.1, cz, 0.03, 1.1, 0.03, MAT.darkMetal, false, false);
    const flag = this.box(cx + 0.35, topY + 1.9, cz, 0.35, 0.22, 0.02, MAT.orange, false, false);
    flag.rotation.z = 0.05;
  }

  private finishGate(cx: number, cz: number, topY: number): void {
    // Two red posts + a banner spanning the route = the finish line.
    this.box(cx - 4, topY + 2, cz, 0.25, 2, 0.25, MAT.red, true, true);
    this.box(cx + 4, topY + 2, cz, 0.25, 2, 0.25, MAT.red, true, true);
    this.box(cx, topY + 3.7, cz, 4.25, 0.35, 0.12, MAT.redSign, false, false);
    // Checkered-ish floor marker.
    this.box(cx, topY + 0.02, cz, 4.5, 0.02, 0.9, MAT.redSign, false, true);
  }

  private addCheckpoint(x: number, y: number, z: number, yaw: number, name: string): void {
    const idx = this.checkpoints.list.length;
    this.checkpoints.add({
      index: idx,
      position: new THREE.Vector3(x, y, z),
      yaw,
      min: new THREE.Vector3(x - 6, y - 1, z - 2.5),
      max: new THREE.Vector3(x + 6, y + 4, z + 2.5),
      name,
    });
    if (idx > 0) {
      // A subtle red checkpoint pylon.
      this.box(x + 5.5, y + 0.8, z, 0.12, 0.8, 0.12, MAT.redSign, false, false);
      this.box(x - 5.5, y + 0.8, z, 0.12, 0.8, 0.12, MAT.redSign, false, false);
    }
  }
}
