import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { Materials } from './Materials';
import { BlockBuilder } from './BlockBuilder';
import { Checkpoints } from './Checkpoints';

export interface LevelData {
  spawnPosition: THREE.Vector3;
  spawnYaw: number;
  checkpoints: Checkpoints;
}

/**
 * Builds the single hand-authored rooftop route (six sections: tutorial, rooftop jumps,
 * slide corridor, wall-run gap, combo gauntlet, final sprint) plus its checkpoints/finish.
 * All gameplay geometry stays axis-aligned (see BlockBuilder) and is added to both the
 * render scene and the CollisionWorld at once.
 */
export class Level {
  readonly group = new THREE.Group();
  readonly checkpoints = new Checkpoints();

  private readonly builder: BlockBuilder;

  constructor(
    private readonly world: CollisionWorld,
    private readonly materials: Materials,
  ) {
    this.builder = new BlockBuilder(this.group, this.world, this.materials.unitBox);
  }

  build(): LevelData {
    this.sectionOneTutorial();
    this.sectionTwoRooftopJumps();
    this.sectionThreeSlideCorridor();
    this.sectionFourWallRun();
    this.sectionFiveCombo();
    this.sectionSixFinalSprint();

    return {
      spawnPosition: new THREE.Vector3(0, 0.1, -8),
      spawnYaw: Math.PI,
      checkpoints: this.checkpoints,
    };
  }

  // ---- shared helpers ----

  private roof(cx: number, topY: number, cz: number, sx: number, sz: number, thickness = 2, dark = false): void {
    this.builder.addBlock(
      new THREE.Vector3(cx, topY - thickness / 2, cz),
      new THREE.Vector3(sx, thickness, sz),
      dark ? this.materials.roofWhiteDark : this.materials.roofWhite,
      'solid',
    );
  }

  private edgeMarker(cx: number, topY: number, cz: number, sx: number, sz: number): void {
    this.builder.addDecoration(new THREE.Vector3(cx, topY + 0.015, cz), new THREE.Vector3(sx, 0.03, sz), this.materials.accentRed);
  }

  private railing(cx: number, topY: number, cz: number, sx: number, sz: number): void {
    this.builder.addDecoration(new THREE.Vector3(cx, topY + 0.55, cz), new THREE.Vector3(sx, 1.1, sz), this.materials.railingMetal);
  }

  private acUnit(cx: number, topY: number, cz: number): void {
    this.builder.addDecoration(new THREE.Vector3(cx, topY + 0.3, cz), new THREE.Vector3(0.8, 0.6, 0.8), this.materials.metalGray);
  }

  private flag(cx: number, topY: number, cz: number): void {
    const pole = new THREE.Mesh(this.materials.unitCylinder, this.materials.metalDark);
    pole.scale.set(0.025, 1.4, 0.025);
    pole.position.set(cx, topY + 0.7, cz);
    pole.castShadow = true;
    this.group.add(pole);
    const cloth = new THREE.Mesh(this.materials.unitBox, this.materials.accentRedEmissive);
    cloth.scale.set(0.5, 0.3, 0.02);
    cloth.position.set(cx + 0.26, topY + 1.25, cz);
    cloth.castShadow = true;
    this.group.add(cloth);
  }

  private redDoor(cx: number, topY: number, cz: number, rotationY: number): void {
    const frame = this.builder.addDecoration(new THREE.Vector3(cx, topY + 1.1, cz), new THREE.Vector3(1.2, 2.2, 0.15), this.materials.metalDark, rotationY);
    const door = new THREE.Mesh(this.materials.unitBox, this.materials.accentRed);
    door.scale.set(0.9, 1.9, 0.08);
    door.position.set(0, 0, 0.05);
    frame.add(door);
  }

  // ---- Section 1: Movement Tutorial ----

  private sectionOneTutorial(): void {
    this.roof(0, 0, 0, 14, 22);
    this.railing(-7, 0, 0, 0.3, 22);
    this.railing(7, 0, 0, 0.3, 22);
    this.railing(0, 0, -11, 14, 0.3);

    this.builder.addBlock(new THREE.Vector3(0, 0.4, 4), new THREE.Vector3(1.4, 0.8, 1.4), this.materials.accentRed, 'vault');
    this.acUnit(-4.5, 0, -4);
    this.acUnit(4.5, 0, 6);

    this.edgeMarker(0, 0, 10.6, 6, 0.6);

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(0, 0.1, -8),
      Math.PI,
      new THREE.Vector3(0, 1, -8),
      new THREE.Vector3(12, 2.5, 6),
    );
  }

  // ---- Section 2: Rooftop Jumps ----

  private sectionTwoRooftopJumps(): void {
    // Roof B: landing after the short tutorial gap.
    this.roof(0, 0, 17, 10, 6);
    this.railing(-5, 0, 17, 0.3, 6);
    this.railing(5, 0, 17, 0.3, 6);
    this.edgeMarker(0, 0, 19.6, 6, 0.6);
    this.flag(-4.3, 0, 14.3);

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(0, 0.1, 17),
      Math.PI,
      new THREE.Vector3(0, 1, 17),
      new THREE.Vector3(8, 2.5, 4),
    );

    // Roof C: slight descent.
    this.roof(0, -1, 28, 8, 6, 2, true);
    this.edgeMarker(0, -1, 30.6, 5, 0.6);

    // Roof D: lateral shift + further descent.
    this.roof(3, -1.5, 39.5, 8, 6, 2, true);
    this.edgeMarker(3, -1.5, 42.1, 5, 0.6);
    this.flag(6.3, -1.5, 37);

    // Roof E: landing before the slide corridor, biggest gap of the section.
    this.roof(0, -2, 52, 9, 7);
    this.railing(-4.5, -2, 52, 0.3, 7);
    this.railing(4.5, -2, 52, 0.3, 7);
  }

  // ---- Section 3: Sliding Challenge ----

  private sectionThreeSlideCorridor(): void {
    const topY = -2;
    this.roof(0, topY, 67.75, 6, 24.5, 2, true);
    this.railing(-3.15, topY, 67.75, 0.3, 24.5);
    this.railing(3.15, topY, 67.75, 0.3, 24.5);

    for (const z of [61, 67, 73]) {
      const bottom = topY + 1.05;
      const top = topY + 2.5;
      const centerY = (bottom + top) / 2;
      this.builder.addBlock(new THREE.Vector3(0, centerY, z), new THREE.Vector3(6.4, top - bottom, 1.0), this.materials.metalGray, 'solid');
      this.builder.addDecoration(new THREE.Vector3(0, bottom - 0.03, z), new THREE.Vector3(6.4, 0.06, 1.04), this.materials.accentRed);
      this.builder.addDecoration(new THREE.Vector3(0, top + 0.03, z), new THREE.Vector3(6.4, 0.06, 1.04), this.materials.accentRed);
    }

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(0, topY + 0.1, 58),
      Math.PI,
      new THREE.Vector3(0, topY + 1, 58),
      new THREE.Vector3(5, 2.5, 4),
    );
  }

  // ---- Section 4: Wall Run ----

  private sectionFourWallRun(): void {
    const topY = -2;
    // Wall beside the gap: tall enough that it cannot be hopped onto, long enough to cross the gap.
    this.builder.addBlock(
      new THREE.Vector3(3.5, -5, 85.5),
      new THREE.Vector3(1.0, 14, 19),
      this.materials.buildingBody,
      'wallrun',
      [new THREE.Vector3(-1, 0, 0)],
    );
    this.builder.addDecoration(new THREE.Vector3(3.02, 1.9, 85.5), new THREE.Vector3(0.08, 0.15, 19), this.materials.accentRed);

    this.edgeMarker(0, topY, 76.6, 5, 0.6);

    const roofGTopY = -2;
    this.roof(2, roofGTopY, 96, 8, 12, 2, true);
    this.railing(-2, roofGTopY, 96, 0.3, 12);

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(2, roofGTopY + 0.1, 93),
      Math.PI,
      new THREE.Vector3(2, roofGTopY + 1, 93),
      new THREE.Vector3(7, 2.5, 5),
    );
  }

  // ---- Section 5: Parkour Combination ----

  private sectionFiveCombo(): void {
    // Roof H: vault obstacle mid-sprint.
    this.roof(2, -1, 110, 7, 8, 2, true);
    this.builder.addBlock(new THREE.Vector3(2, -1 + 0.45, 110), new THREE.Vector3(3, 0.9, 0.6), this.materials.accentRed, 'vault');
    this.redDoor(5.4, -1, 107, -Math.PI / 2);

    // Connecting floor carrying a short duct, forcing one more slide right after the vault.
    this.roof(2, -1, 118, 7.2, 8, 2, true);
    {
      const topY = -1;
      const bottom = topY + 1.05;
      const top = topY + 2.5;
      const centerY = (bottom + top) / 2;
      this.builder.addBlock(new THREE.Vector3(2, centerY, 118), new THREE.Vector3(7.2, top - bottom, 1.0), this.materials.metalGray, 'solid');
      this.builder.addDecoration(new THREE.Vector3(2, bottom - 0.03, 118), new THREE.Vector3(7.2, 0.06, 1.04), this.materials.accentRed);
    }
    this.edgeMarker(2, -1, 121.6, 5, 0.5);

    // Roof I: short jump after the slide.
    this.roof(2, -1.5, 129, 7, 8, 2, true);
    this.edgeMarker(2, -1.5, 132.6, 5, 0.6);

    // Wall-run gap combo.
    this.builder.addBlock(
      new THREE.Vector3(6, -4.5, 137.5),
      new THREE.Vector3(1.0, 14, 15),
      this.materials.buildingBody,
      'wallrun',
      [new THREE.Vector3(-1, 0, 0)],
    );
    this.builder.addDecoration(new THREE.Vector3(5.52, 2.4, 137.5), new THREE.Vector3(0.08, 0.15, 15), this.materials.accentRed);

    this.roof(2, -1.5, 146, 8, 8, 2, true);
    this.builder.addBlock(new THREE.Vector3(2, -1.5 + 0.4, 146), new THREE.Vector3(2.6, 0.8, 0.6), this.materials.accentRed, 'vault');
    this.flag(-1.6, -1.5, 143.3);

    this.checkpoints.addCheckpoint(
      new THREE.Vector3(2, -1.4, 144),
      Math.PI,
      new THREE.Vector3(2, -0.5, 144),
      new THREE.Vector3(7, 2.5, 4),
    );
  }

  // ---- Section 6: Final Sprint ----

  private sectionSixFinalSprint(): void {
    this.roof(2, -2.5, 157, 7, 8, 2, true);
    this.edgeMarker(2, -2.5, 160.6, 5, 0.6);

    this.roof(2, -3.2, 168.8, 7, 8, 2, true);
    this.edgeMarker(2, -3.2, 172.4, 5, 0.6);
    this.flag(5.3, -3.2, 166.3);

    // Final rooftop with the finish gate.
    const topY = -3.8;
    this.roof(2, topY, 187.8, 18, 22, 2, true);
    this.railing(-7, topY, 187.8, 0.3, 22);
    this.railing(11, topY, 187.8, 0.3, 22);
    this.flag(-6.3, topY, 180);
    this.flag(10.3, topY, 180);
    this.flag(-6.3, topY, 195);
    this.flag(10.3, topY, 195);

    this.buildFinishGate(2, topY, 195);

    this.checkpoints.setFinish(new THREE.Vector3(2, topY + 1.3, 195), new THREE.Vector3(8, 3, 1.2));
  }


  private buildFinishGate(cx: number, topY: number, cz: number): void {
    const postGeo = this.materials.unitBox;
    const left = new THREE.Mesh(postGeo, this.materials.finishGold);
    left.position.set(cx - 4, topY + 1.5, cz);
    left.scale.set(0.4, 3, 0.4);
    left.castShadow = true;
    this.group.add(left);

    const right = new THREE.Mesh(postGeo, this.materials.finishGold);
    right.position.set(cx + 4, topY + 1.5, cz);
    right.scale.set(0.4, 3, 0.4);
    right.castShadow = true;
    this.group.add(right);

    const top = new THREE.Mesh(postGeo, this.materials.finishGold);
    top.position.set(cx, topY + 3.1, cz);
    top.scale.set(8.4, 0.4, 0.4);
    top.castShadow = true;
    this.group.add(top);

    this.builder.addDecoration(new THREE.Vector3(cx, topY + 0.015, cz), new THREE.Vector3(8, 0.03, 1.4), this.materials.accentRedEmissive);
  }
}
