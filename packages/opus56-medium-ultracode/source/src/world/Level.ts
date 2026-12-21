import {
  type BufferGeometry, BoxGeometry, Color, CylinderGeometry, type Group, InstancedMesh, Matrix4, Mesh, Quaternion, RingGeometry, Vector3,
} from 'three';
import type { SignName } from './LevelArtwork';
import { addBuilding, addLandingPlates, addRoofFittings, addSigns, addWallRun } from './LevelBuildings';
import { type Fan, LevelCourse } from './LevelCourse';
import type { Checkpoint, Decor, LevelLayout, Solid } from './LevelLayout';
import { LevelMaterials } from './LevelMaterials';
import { LevelMeshBuilder, type Point, type Side } from './LevelMeshBuilder';
import * as props from './LevelProps';
import { PALETTE } from './Palette';

/** Fans further away than this are too small to see turning. */
const FAN_RANGE = 60;
const FAN_SPEED = 9;
const BEAM_HEIGHT = 260;

const UP = new Vector3(0, 1, 0);

/** Draws the course described by a LevelLayout. */
export class Level {
  readonly group: Group;
  private readonly materials = new LevelMaterials();
  private readonly fans: readonly Fan[];
  private readonly fanBlades: InstancedMesh;
  /** One ring on the roof per checkpoint. */
  private readonly checkpointRings: InstancedMesh;
  /** Lamps on two posts per checkpoint, at the edges of its roof. */
  private readonly checkpointLamps: InstancedMesh;
  private readonly checkpointCount: number;

  // Reused every frame.
  private readonly matrix = new Matrix4();
  private readonly spin = new Quaternion();
  private readonly place = new Vector3();
  private readonly size = new Vector3();

  constructor(layout: LevelLayout) {
    const course = new LevelCourse();
    // Signs first: other wall details keep clear of them.
    addSigns(course, layout.solids);
    this.addSolids(course, layout);
    for (const ramp of layout.ramps) props.addRamp(course, ramp);
    for (const decor of layout.decor) this.addDecor(course, decor);
    for (const { start, end } of layout.zipLines) props.addCable(course, [start.x, start.y, start.z], [end.x, end.y, end.z]);
    addLandingPlates(course, layout);
    layout.checkpoints.forEach(({ spawn, yaw }, index) => {
      course.floorSign(String(index + 1) as SignName, [spawn.x, spawn.y + 0.014, spawn.z], yaw, 1, 1.5);
    });

    const lamps = layout.checkpoints.flatMap((checkpoint) => this.addCheckpointPosts(course, layout.solids, checkpoint));

    this.group = course.toGroup(this.materials);
    this.fans = course.fans;
    this.fanBlades = this.createFanBlades();
    this.checkpointCount = layout.checkpoints.length;
    this.checkpointRings = this.createCheckpointRings(layout.checkpoints);
    this.checkpointLamps = this.createCheckpointLamps(lamps);
    this.group.add(this.fanBlades, this.checkpointRings, this.checkpointLamps);
    this.addFinishBeam(layout);
    this.setActiveCheckpoint(-1);
  }

  /**
   * Checkpoints up to and including `index` are reached: their rings turn white
   * and their lamps go out. -1 clears them all.
   */
  setActiveCheckpoint(index: number): void {
    const waiting = new Color(PALETTE.red);
    const reached = new Color(0xffffff);
    const unlit = new Color(PALETTE.metal);
    for (let i = 0; i < this.checkpointCount; i++) {
      this.checkpointRings.setColorAt(i, i <= index ? reached : waiting);
      for (const lamp of [i * 2, i * 2 + 1]) this.checkpointLamps.setColorAt(lamp, i <= index ? unlit : waiting);
    }
    this.checkpointRings.instanceColor!.needsUpdate = true;
    this.checkpointLamps.instanceColor!.needsUpdate = true;
  }

  update(_dt: number, time: number, runner: Vector3): void {
    this.materials.time.value = time;
    this.materials.runner.value.copy(runner);
    this.fans.forEach((fan, index) => {
      if (Math.abs(fan.x - runner.x) > FAN_RANGE || Math.abs(fan.z - runner.z) > FAN_RANGE) return;
      this.placeFan(fan, index, time * FAN_SPEED + index);
    });
    this.fanBlades.instanceMatrix.needsUpdate = true;
  }

  /** Facade materials are shared with the city, so they are not freed here. */
  dispose(): void {
    this.group.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      (object.geometry as BufferGeometry).dispose();
      if (object instanceof InstancedMesh) object.dispose();
    });
    this.group.removeFromParent();
    this.materials.dispose();
  }

  // ------------------------------------------------------------------- drawing

  private addSolids(course: LevelCourse, layout: LevelLayout): void {
    let buildings = 0;
    let towers = 0;
    // Layout order follows the route, so a wall run is always listed after the
    // roof it is reached from.
    let roofY = 0;
    for (const solid of layout.solids) {
      switch (solid.kind) {
        case 'building':
          roofY = solid.maxY;
          addBuilding(course, layout.solids, solid, buildings);
          addRoofFittings(course, layout, solid, buildings);
          buildings++;
          break;
        case 'wallrun':
          addWallRun(course, solid, roofY, towers++);
          break;
        case 'duct':
          props.addDuct(course, solid);
          props.addSlideLane(course, solid, roofY);
          break;
        case 'housing':
          this.addHousing(course, solid);
          break;
        case 'parapet': props.addParapet(course, solid); break;
        case 'ac': props.addAirConditioner(course, solid); break;
        case 'vault': props.addVaultBox(course, solid); break;
        case 'bridge': props.addBridge(course, solid); break;
        case 'deck': props.addDeck(course, solid); break;
        // Legs of gates and gantries: the decor they belong to draws them.
        case 'post': break;
      }
    }
  }

  private addHousing(course: LevelCourse, solid: Solid): void {
    props.addHousing(course, solid);
    if (solid.name !== 'Lift room' && solid.name !== 'Stairwell') return;
    for (let i = 0; i < 3; i++) {
      props.addFlag(course, solid.minX + 0.6 + i * 1.9, solid.maxY, solid.maxZ - 0.5, 2.7, PALETTE.orange);
    }
  }

  private addDecor(course: LevelCourse, decor: Decor): void {
    switch (decor.kind) {
      case 'launch': props.addLaunchStrip(course, decor); break;
      case 'turn': props.addTurnArrow(course, decor); break;
      case 'door': props.addDoor(course, decor); break;
      case 'ledge': props.addLedge(course, decor.box); break;
      case 'cableTower': props.addCableTower(course, decor); break;
      case 'finish': props.addFinishGate(course, decor); break;
    }
  }

  /** One post at each end of the line the runner crosses. Returns their lamps. */
  private addCheckpointPosts(course: LevelCourse, solids: readonly Solid[], { spawn, yaw }: Checkpoint): Point[] {
    const under = (kind: Solid['kind'], x: number, z: number): Solid | undefined => solids.find((solid) => solid.kind === kind
      && solid.minX <= x && solid.maxX >= x && solid.minZ <= z && solid.maxZ >= z);
    const roof = under('building', spawn.x, spawn.z)!;
    const facesNorth = Math.abs(Math.sin(yaw)) < 0.5;
    const ends: Array<[side: Side, right: number, x: number, z: number]> = facesNorth
      ? [['w', spawn.z - roof.minZ, roof.minX, spawn.z], ['e', roof.maxZ - spawn.z, roof.maxX, spawn.z]]
      : [['n', roof.maxX - spawn.x, spawn.x, roof.minZ], ['s', spawn.x - roof.minX, spawn.x, roof.maxZ]];
    return ends.map(([side, right, x, z]) => {
      const kerb = under('parapet', x, z);
      return props.addCheckpointPost(course, roof, side, right, kerb ? kerb.maxY - kerb.minY : 0);
    });
  }

  // ------------------------------------------------------------- moving parts

  private createFanBlades(): InstancedMesh {
    const blades = new LevelMeshBuilder();
    const count = 5;
    for (let i = 0; i < count; i++) {
      const from = (i / count) * Math.PI * 2;
      const to = from + (Math.PI * 2 / count) * 0.62;
      blades.quad([
        [Math.cos(from) * 0.16, 0, Math.sin(from) * 0.16], [Math.cos(from), 0, Math.sin(from)],
        [Math.cos(to), 0.09, Math.sin(to)], [Math.cos(to) * 0.16, 0.09, Math.sin(to) * 0.16],
      ], PALETTE.concreteShade, undefined, [0, 1, 0]);
    }
    blades.tube([0, -0.02, 0], [0, 0.12, 0], 0.2, 10, PALETTE.dark);
    const mesh = new InstancedMesh(blades.buildGeometry(), this.materials.paint, this.fans.length);
    mesh.name = 'course-fans';
    mesh.receiveShadow = true;
    this.fans.forEach((fan, index) => this.placeFan(fan, index, index, mesh));
    mesh.computeBoundingSphere();
    return mesh;
  }

  private placeFan(fan: Fan, index: number, angle: number, mesh = this.fanBlades): void {
    this.place.set(fan.x, fan.y, fan.z);
    this.spin.setFromAxisAngle(UP, angle);
    this.size.set(fan.radius, 1, fan.radius);
    mesh.setMatrixAt(index, this.matrix.compose(this.place, this.spin, this.size));
  }

  private createCheckpointRings(checkpoints: readonly Checkpoint[]): InstancedMesh {
    const geometry = new RingGeometry(1.32, 1.56, 48).rotateX(-Math.PI / 2);
    const mesh = new InstancedMesh(geometry, this.materials.signal, checkpoints.length);
    mesh.name = 'course-checkpoint-rings';
    checkpoints.forEach(({ spawn }, index) => mesh.setMatrixAt(index, this.matrix.makeTranslation(spawn.x, spawn.y + 0.016, spawn.z)));
    return mesh;
  }

  private createCheckpointLamps(centres: readonly Point[]): InstancedMesh {
    const mesh = new InstancedMesh(new BoxGeometry(0.11, props.POST_LAMP, 0.11), this.materials.signal, centres.length);
    mesh.name = 'course-checkpoint-lamps';
    centres.forEach(([x, y, z], index) => mesh.setMatrixAt(index, this.matrix.makeTranslation(x, y, z)));
    return mesh;
  }

  /** Light column above the lift room behind the gate, seen from the whole course. */
  private addFinishBeam(layout: LevelLayout): void {
    const gate = layout.decor.find((decor) => decor.kind === 'finish');
    if (!gate) return;
    const base = layout.solids.find((solid) => solid.kind === 'housing'
      && solid.minX < gate.x && solid.maxX > gate.x && solid.maxZ < gate.z && solid.maxZ > gate.z - 20);
    const geometry = new CylinderGeometry(1.7, 1.7, BEAM_HEIGHT, 32, 1, true);
    const beam = new Mesh(geometry, this.materials.beam);
    beam.name = 'course-finish-beam';
    beam.position.set(gate.x, (base?.maxY ?? gate.y) + BEAM_HEIGHT / 2, base ? (base.minZ + base.maxZ) / 2 : gate.z);
    this.group.add(beam);
  }
}
