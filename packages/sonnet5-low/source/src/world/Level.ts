import * as THREE from 'three';
import { CollisionWorld, BoxTag } from './CollisionWorld';
import { Checkpoints, CheckpointDef } from './Checkpoints';

/**
 * Builds the single hand-authored rooftop level: six sections (tutorial,
 * rooftop gap jumps, slide-under ducts, wall-run gap, combo section,
 * final sprint) plus checkpoints and the finish trigger. Every piece of
 * visible geometry that should be solid also registers a matching AABB
 * in the CollisionWorld so visuals and physics never disagree.
 */
export class Level {
  group = new THREE.Group();
  world = new CollisionWorld();
  checkpoints: Checkpoints;
  startPosition = new THREE.Vector3(0, 0.1, 2);
  startYaw = Math.PI; // face +Z, the direction the level runs

  private whiteMat = new THREE.MeshStandardMaterial({ color: 0xefefef, roughness: 0.92, metalness: 0.02 });
  private whiteMat2 = new THREE.MeshStandardMaterial({ color: 0xe3e5e8, roughness: 0.95, metalness: 0.02 });
  private grayMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.8, metalness: 0.05 });
  private redMat = new THREE.MeshStandardMaterial({ color: 0xe02026, roughness: 0.55, metalness: 0.1, emissive: 0x4a0000, emissiveIntensity: 0.25 });
  private glassMat = new THREE.MeshStandardMaterial({ color: 0x8fc0e8, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.55 });

  constructor() {
    const start: CheckpointDef = { index: 0, position: this.startPosition.clone(), yaw: this.startYaw };
    this.checkpoints = new Checkpoints(start);

    this.buildSection1Tutorial();
    this.buildSection2Jumps();
    this.buildSection3Ducts();
    this.buildSection4WallRun();
    this.buildSection5Combo();
    this.buildSection6Finish();

    this.addPlayAreaMarkers();
  }

  // ---------------------------------------------------------------------
  // Geometry helpers
  // ---------------------------------------------------------------------

  private addFloor(
    xMin: number,
    xMax: number,
    zMin: number,
    zMax: number,
    topY: number,
    material = this.whiteMat,
    thickness = 2.5
  ) {
    const width = xMax - xMin;
    const depth = zMax - zMin;
    const geo = new THREE.BoxGeometry(width, thickness, depth);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set((xMin + xMax) / 2, topY - thickness / 2, (zMin + zMax) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    this.world.addBox(
      new THREE.Vector3(xMin, topY - thickness, zMin),
      new THREE.Vector3(xMax, topY, zMax),
      'floor'
    );
    return mesh;
  }

  private addBoxObstacle(
    xMin: number,
    xMax: number,
    zMin: number,
    zMax: number,
    yMin: number,
    yMax: number,
    tag: BoxTag,
    material: THREE.Material,
    normal?: THREE.Vector3
  ) {
    const geo = new THREE.BoxGeometry(xMax - xMin, yMax - yMin, zMax - zMin);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set((xMin + xMax) / 2, (yMin + yMax) / 2, (zMin + zMax) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.world.addBox(new THREE.Vector3(xMin, yMin, zMin), new THREE.Vector3(xMax, yMax, zMax), tag, normal);
    return mesh;
  }

  /** Non-colliding decoration (AC units, pipes, railings...). */
  private addDecor(x: number, y: number, z: number, sx: number, sy: number, sz: number, material: THREE.Material, rotY = 0) {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  private addCheckpointTrigger(index: number, x: number, z: number, topY: number, yaw: number, width = 6) {
    const box = this.world.addBox(
      new THREE.Vector3(x - width / 2, topY, z - 0.6),
      new THREE.Vector3(x + width / 2, topY + 2.2, z + 0.6),
      'checkpoint',
      undefined,
      index
    );
    this.checkpoints.register({ index, position: new THREE.Vector3(x, topY + 0.1, z), yaw });

    // Thin red marker strip on the ground to indicate a checkpoint line.
    const geo = new THREE.BoxGeometry(width, 0.05, 0.15);
    const mesh = new THREE.Mesh(geo, this.redMat);
    mesh.position.set(x, topY + 0.03, z);
    this.group.add(mesh);
    return box;
  }

  private addFinish(x: number, z: number, topY: number) {
    this.world.addBox(
      new THREE.Vector3(x - 3, topY, z - 1),
      new THREE.Vector3(x + 3, topY + 2.2, z + 1),
      'finish'
    );
    const padGeo = new THREE.BoxGeometry(5, 0.08, 2.2);
    const pad = new THREE.Mesh(padGeo, this.redMat);
    pad.position.set(x, topY + 0.04, z);
    this.group.add(pad);

    // Vertical red marker beams so the finish is visible from a distance.
    for (const ox of [-2.4, 2.4]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4, 0.12), this.redMat);
      beam.position.set(x + ox, topY + 2, z);
      this.group.add(beam);
    }
  }

  // ---------------------------------------------------------------------
  // Section 1: Movement tutorial (running, sprinting, jumping, sliding)
  // ---------------------------------------------------------------------
  private buildSection1Tutorial() {
    this.addFloor(-6, 6, -4, 12, 0, this.whiteMat);

    // Small vault-able obstacle to teach vaulting early.
    this.addBoxObstacle(-6, 6, 7, 7.8, 0, 0.75, 'vault', this.redMat);

    // Short gap requiring a running jump.
    this.addFloor(-6, 6, 12, 20, 0, this.whiteMat);

    this.addCheckpointTrigger(1, 0, 19, 0, Math.PI, 10);
  }

  // ---------------------------------------------------------------------
  // Section 2: Rooftop gap jumps between separated buildings
  // ---------------------------------------------------------------------
  private buildSection2Jumps() {
    this.addFloor(-4.5, 4.5, 22, 27, 0, this.whiteMat2);
    this.addFloor(-4.5, 4.5, 30.2, 35, -0.3, this.whiteMat2);
    this.addFloor(-4.5, 4.5, 38.4, 43.5, 0.3, this.whiteMat2);
    this.addFloor(-4.5, 4.5, 46.8, 53, 0, this.whiteMat2);

    // Red edge markers at the takeoff lip of each jump.
    for (const z of [26.6, 34.6, 43.1]) {
      this.addDecor(0, 0.5, z, 2.2, 0.06, 0.2, this.redMat);
    }

    this.addCheckpointTrigger(2, 0, 51.5, 0, Math.PI, 9);
  }

  // ---------------------------------------------------------------------
  // Section 3: Slide-under ventilation ducts
  // ---------------------------------------------------------------------
  private buildSection3Ducts() {
    this.addFloor(-4.5, 4.5, 55, 86, 0, this.whiteMat);

    const ductZs = [60, 66.5, 73, 79.5];
    for (const z of ductZs) {
      this.addBoxObstacle(-4.5, 4.5, z, z + 0.7, 1.05, 2.3, 'duct', this.redMat);
      // Side support pipes, decorative only.
      this.addDecor(-4.3, 0.5, z + 0.35, 0.2, 1.0, 0.2, this.grayMat);
      this.addDecor(4.3, 0.5, z + 0.35, 0.2, 1.0, 0.2, this.grayMat);
    }

    this.addCheckpointTrigger(3, 0, 85, 0, Math.PI, 9);
  }

  // ---------------------------------------------------------------------
  // Section 4: Wall-run gap crossing
  // ---------------------------------------------------------------------
  private buildSection4WallRun() {
    this.addFloor(-4.5, 4.5, 86, 90, 0, this.whiteMat2);

    // Gap from z=90 to z=100 is too wide for a normal jump; a tall wall on
    // the right side lets the player wall-run across it.
    this.addBoxObstacle(4.5, 5.3, 90, 101, 0, 4.4, 'wallrun', this.redMat, new THREE.Vector3(-1, 0, 0));
    this.addFloor(-4.5, 4.5, 101, 109, 0, this.whiteMat2);

    this.addCheckpointTrigger(4, 0, 107.5, 0, Math.PI, 9);
  }

  // ---------------------------------------------------------------------
  // Section 5: Combo section (sprint + jump + vault + wall-run + slide)
  // ---------------------------------------------------------------------
  private buildSection5Combo() {
    this.addFloor(-4.5, 4.5, 109, 113, 0, this.whiteMat);

    // Jump across a gap onto a platform with a vault obstacle.
    this.addFloor(-4.5, 4.5, 116, 123, 0, this.whiteMat);
    this.addBoxObstacle(-4.5, 4.5, 119, 119.8, 0, 0.8, 'vault', this.redMat);

    this.addFloor(-4.5, 4.5, 123, 127, 0, this.whiteMat);

    // Second wall-run, this time on the left side, across another gap.
    this.addBoxObstacle(-5.3, -4.5, 127, 136.5, 0, 4.4, 'wallrun', this.redMat, new THREE.Vector3(1, 0, 0));
    this.addFloor(-4.5, 4.5, 136.5, 143, 0, this.whiteMat);

    // Final duct of the combo section to slide under before the checkpoint.
    this.addBoxObstacle(-4.5, 4.5, 139.5, 140.2, 1.05, 2.3, 'duct', this.redMat);

    this.addCheckpointTrigger(5, 0, 142, 0, Math.PI, 9);
  }

  // ---------------------------------------------------------------------
  // Section 6: Final sprint to the finish marker
  // ---------------------------------------------------------------------
  private buildSection6Finish() {
    this.addFloor(-4.5, 4.5, 143, 148, 0, this.whiteMat2);
    this.addFloor(-4.5, 4.5, 151, 157, 0, this.whiteMat2);
    this.addFloor(-4.5, 4.5, 160.5, 167, 0, this.whiteMat2);
    this.addFloor(-5, 5, 170, 184, 0, this.whiteMat);

    for (const z of [147.4, 156.4]) {
      this.addDecor(0, 0.5, z, 2.2, 0.06, 0.2, this.redMat);
    }

    this.addFinish(0, 180, 0);
  }

  // ---------------------------------------------------------------------
  // Background glass "office" shells near the route for atmosphere only.
  // ---------------------------------------------------------------------
  private addPlayAreaMarkers() {
    const glassSpots: [number, number, number, number][] = [
      [-9, 10, 6, 14],
      [9, 10, 40, 10],
      [-9, 14, 70, 20],
      [9, 16, 100, 12],
      [-9, 12, 130, 14],
      [9, 14, 165, 16],
    ];
    for (const [x, h, z, d] of glassSpots) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(5, h, d), this.glassMat);
      mesh.position.set(x, h / 2 - 2, z);
      mesh.castShadow = false;
      this.group.add(mesh);
    }
  }
}
