/**
 * Turns LevelData into renderable Three.js objects.
 *
 * Every box of the level is an instance of ONE shared unit cube, batched per surface material
 * (and per shadow-casting flag), so the whole route costs at most 16 draw calls. Non-box dressing
 * (pipes, antenna masts, painted chevrons, checkpoint gates, the finish beacon) adds a handful more.
 * Nothing created here collides - collision is built from the same LevelData elsewhere.
 */
import * as THREE from 'three';
import type { BoxDef, CheckpointDef, LevelData, SurfaceKind } from '../core/types';
import { Palette } from '../core/palette';
import { createLevelDressing, type LevelDressing, type PipeDef } from './LevelData';
import { Materials, getSharedMaterials } from './Materials';

const Y_AXIS = new THREE.Vector3(0, 1, 0);

interface Gate {
  beams: THREE.Mesh[];
  /** Random-ish phase so neighbouring gates do not pulse in sync. */
  phase: number;
}

export class Level {
  /** Add this to the scene. */
  readonly group = new THREE.Group();
  readonly data: LevelData;

  private readonly materials: Materials;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly ownMaterials: THREE.Material[] = [];
  private readonly instanced: THREE.InstancedMesh[] = [];

  private readonly gates: Gate[] = [];
  private readonly beamIdle: THREE.MeshBasicMaterial;
  private readonly beamNext: THREE.MeshBasicMaterial;
  private readonly beamDone: THREE.MeshBasicMaterial;
  private readonly finishBeam: THREE.MeshBasicMaterial;
  private readonly finishHalo: THREE.MeshBasicMaterial;
  private activeCheckpoint = -1;

  /**
   * @param data level description (see LevelData.ts)
   * @param materials shared surface materials; defaults to the app-wide singleton
   * @param dressing non-box dressing; defaults to the dressing authored with the built-in level
   */
  constructor(
    data: LevelData,
    materials: Materials = getSharedMaterials(),
    dressing: LevelDressing = createLevelDressing(),
  ) {
    this.data = data;
    this.materials = materials;
    this.group.name = 'Level';

    this.beamIdle = this.glowMaterial(Palette.accent, 0.22);
    this.beamNext = this.glowMaterial(Palette.accent, 0.6);
    this.beamDone = this.glowMaterial(Palette.accent, 0.1);
    this.finishBeam = this.glowMaterial(Palette.accent, 0.45);
    this.finishHalo = this.glowMaterial(Palette.accentBright, 0.5);

    this.buildBoxes(data.boxes);
    this.buildPipes(dressing);
    this.buildArrows(dressing);
    this.buildCheckpointGates(data.checkpoints);
    this.buildFinishBeacon();
    this.setActiveCheckpoint(-1);
  }

  /**
   * Tells the level which checkpoint the player has reached (index into data.checkpoints, -1 = none)
   * so gates already passed dim down and the next one is highlighted.
   */
  setActiveCheckpoint(index: number): void {
    this.activeCheckpoint = index;
    this.gates.forEach((gate, i) => {
      const material = i <= index ? this.beamDone : i === index + 1 ? this.beamNext : this.beamIdle;
      for (const beam of gate.beams) beam.material = material;
    });
  }

  /** Animates the beacons. `time` is seconds since the game started. */
  update(_dt: number, time: number): void {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
    this.beamNext.opacity = 0.45 + 0.25 * pulse;
    const slow = 0.5 + 0.5 * Math.sin(time * 1.7);
    this.finishBeam.opacity = 0.38 + 0.16 * slow;
    this.finishHalo.opacity = 0.35 + 0.3 * slow;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const mesh of this.instanced) mesh.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.ownMaterials) material.dispose();
    this.instanced.length = 0;
    this.geometries.length = 0;
    this.ownMaterials.length = 0;
    this.gates.length = 0;
    this.group.clear();
  }

  /* ------------------------------------------------------------------ */

  private track<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.push(geometry);
    return geometry;
  }

  private glowMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      // Normal blending: additive light turns cyan against the blue sky, this stays emerald.
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    });
    this.ownMaterials.push(material);
    return material;
  }

  private addInstanced(
    name: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    matrices: THREE.Matrix4[],
    castShadow: boolean,
    receiveShadow: boolean,
  ): void {
    if (matrices.length === 0) return;
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    mesh.name = name;
    for (let i = 0; i < matrices.length; i++) mesh.setMatrixAt(i, matrices[i]);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    // The level is static: compute culling bounds once and freeze the transform.
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.matrixAutoUpdate = false;
    this.instanced.push(mesh);
    this.group.add(mesh);
  }

  private buildBoxes(boxes: BoxDef[]): void {
    const unitBox = this.track(new THREE.BoxGeometry(1, 1, 1));
    const buckets = new Map<string, { kind: SurfaceKind; cast: boolean; matrices: THREE.Matrix4[] }>();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const identity = new THREE.Quaternion();

    for (const box of boxes) {
      const cast = box.castShadow !== false;
      const key = `${box.material}|${cast ? 1 : 0}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { kind: box.material, cast, matrices: [] };
        buckets.set(key, bucket);
      }
      position.fromArray(box.center);
      scale.fromArray(box.size);
      bucket.matrices.push(new THREE.Matrix4().compose(position, identity, scale));
    }

    for (const [key, bucket] of buckets) {
      this.addInstanced(`boxes:${key}`, unitBox, this.materials.get(bucket.kind), bucket.matrices, bucket.cast, true);
    }
  }

  /** Pipes and antenna masts: instances of one unit cylinder, stretched between two points. */
  private buildPipes(dressing: LevelDressing): void {
    const cylinder = this.track(new THREE.CylinderGeometry(1, 1, 1, 10, 1, false));
    const accent: THREE.Matrix4[] = [];
    const metal: THREE.Matrix4[] = [];

    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const segment = (def: PipeDef): void => {
      from.fromArray(def.from);
      to.fromArray(def.to);
      dir.subVectors(to, from);
      const length = dir.length();
      if (length < 1e-4) return;
      quat.setFromUnitVectors(Y_AXIS, dir.divideScalar(length));
      mid.addVectors(from, to).multiplyScalar(0.5);
      scale.set(def.radius, length, def.radius);
      (def.accent ? accent : metal).push(new THREE.Matrix4().compose(mid, quat, scale));
    };

    for (const pipe of dressing.pipes) segment(pipe);

    for (const antenna of dressing.antennas) {
      const [x, y, z] = antenna.base;
      const h = antenna.height;
      segment({ from: [x, y, z], to: [x, y + h * 0.55, z], radius: 0.11, accent: false });
      segment({ from: [x, y + h * 0.55, z], to: [x, y + h, z], radius: 0.05, accent: false });
      // Two cross-arms so the mast reads as an aerial, not a pole.
      segment({ from: [x - 0.9, y + h * 0.62, z], to: [x + 0.9, y + h * 0.62, z], radius: 0.035, accent: false });
      segment({ from: [x, y + h * 0.78, z - 0.6], to: [x, y + h * 0.78, z + 0.6], radius: 0.035, accent: false });
    }

    this.addInstanced('pipes:accent', cylinder, this.materials.get('accent'), accent, true, true);
    this.addInstanced('pipes:metal', cylinder, this.materials.get('metal'), metal, true, true);
  }

  /** Painted chevrons lying on the roof, pointing along the route. */
  private buildArrows(dressing: LevelDressing): void {
    // One chevron, 1 unit wide, pointing toward -Z (yaw 0), wound to face +Y.
    const t = [0, -0.5];
    const inner = [0, -0.12];
    const wl = [-0.5, 0.08];
    const wlBack = [-0.5, 0.46];
    const wr = [0.5, 0.08];
    const wrBack = [0.5, 0.46];
    const tris = [t, wl, wlBack, t, wlBack, inner, t, inner, wrBack, t, wrBack, wr];
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    for (const [x, z] of tris) {
      positions.push(x, 0, z);
      normals.push(0, 1, 0);
      uvs.push(x + 0.5, z + 0.5);
    }
    const chevron = this.track(new THREE.BufferGeometry());
    chevron.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    chevron.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    chevron.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

    const matrices: THREE.Matrix4[] = [];
    const position = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    for (const arrow of dressing.arrows) {
      quat.setFromAxisAngle(Y_AXIS, arrow.yaw);
      const fx = -Math.sin(arrow.yaw);
      const fz = -Math.cos(arrow.yaw);
      const spacing = arrow.scale * 0.62;
      for (let i = 0; i < arrow.count; i++) {
        const offset = (i - (arrow.count - 1) / 2) * spacing;
        position.set(
          arrow.position[0] + fx * offset,
          arrow.position[1] + 0.045,
          arrow.position[2] + fz * offset,
        );
        scale.set(arrow.scale, 1, arrow.scale);
        matrices.push(new THREE.Matrix4().compose(position, quat, scale));
      }
    }
    this.addInstanced('arrows', chevron, this.materials.get('accent'), matrices, false, true);
  }

  /**
   * A gate per checkpoint: a painted line across the roof through the respawn point, a short pylon
   * at each end and a soft light column above each pylon. Purely visual.
   */
  private buildCheckpointGates(checkpoints: CheckpointDef[]): void {
    if (checkpoints.length === 0) return;
    const unitBox = this.track(new THREE.BoxGeometry(1, 1, 1));
    const beamGeometry = this.track(new THREE.CylinderGeometry(0.16, 0.16, 1, 8, 1, true));
    const solid: THREE.Matrix4[] = [];
    const position = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();

    checkpoints.forEach((cp, index) => {
      const [px, py, pz] = cp.position;
      const rx = Math.cos(cp.yaw);
      const rz = -Math.sin(cp.yaw);
      const [tcx, , tcz] = cp.trigger.center;
      const [tsx, , tsz] = cp.trigger.size;
      // Trigger extent to each side of the respawn point, measured along the player's right axis.
      const halfWidth = (Math.abs(rx) * tsx + Math.abs(rz) * tsz) / 2;
      const centreOffset = (tcx - px) * rx + (tcz - pz) * rz;
      const left = centreOffset - halfWidth + 0.55;
      const right = centreOffset + halfWidth - 0.55;
      quat.setFromAxisAngle(Y_AXIS, cp.yaw);

      // Painted line.
      const mid = (left + right) / 2;
      position.set(px + rx * mid, py + 0.02, pz + rz * mid);
      scale.set(right - left, 0.06, 0.22);
      solid.push(new THREE.Matrix4().compose(position, quat, scale));

      const gate: Gate = { beams: [], phase: index * 1.3 };
      for (const side of [left, right]) {
        const x = px + rx * side;
        const z = pz + rz * side;
        position.set(x, py + 0.55, z);
        scale.set(0.3, 1.1, 0.3);
        solid.push(new THREE.Matrix4().compose(position, quat, scale));

        const beam = new THREE.Mesh(beamGeometry, this.beamIdle);
        beam.name = `checkpoint-beam:${cp.id}`;
        beam.position.set(x, py + 1.1 + 4.5, z);
        beam.scale.set(1, 9, 1);
        beam.renderOrder = 10;
        beam.updateMatrix();
        beam.matrixAutoUpdate = false;
        this.group.add(beam);
        gate.beams.push(beam);
      }
      this.gates.push(gate);
    });

    this.addInstanced('checkpoint-gates', unitBox, this.materials.get('accent'), solid, true, true);
  }

  /** A tall emerald light column over the finish arch, visible from the whole final sprint. */
  private buildFinishBeacon(): void {
    const [fx, fy, fz] = this.data.finish.center;
    const [fsx, fsy] = this.data.finish.size;
    const roofY = fy - fsy / 2 + 0.5;

    // Centre the beacon on the arch if the level has one, otherwise on the trigger.
    const lintel = this.data.boxes.find((b) => b.id === 'finish:lintel');
    const cx = lintel ? lintel.center[0] : fx;
    const cz = lintel ? lintel.center[2] : fz;
    const baseY = lintel ? lintel.center[1] + lintel.size[1] / 2 : roofY + 6;
    const width = lintel ? lintel.size[0] : Math.min(fsx, 12);

    const column = this.track(new THREE.CylinderGeometry(0.55, 1.5, 1, 16, 1, true));
    const beam = new THREE.Mesh(column, this.finishBeam);
    beam.name = 'finish-beam';
    const height = 150;
    beam.position.set(cx, baseY + height / 2, cz);
    beam.scale.set(1, height, 1);
    beam.renderOrder = 10;
    beam.updateMatrix();
    beam.matrixAutoUpdate = false;
    this.group.add(beam);

    // A glowing band on the roof under the arch: the line the runner crosses.
    const sheet = this.track(new THREE.PlaneGeometry(1, 1));
    const veil = new THREE.Mesh(sheet, this.finishHalo);
    veil.name = 'finish-veil';
    const openingHeight = Math.max(0.5, baseY - roofY - (lintel ? lintel.size[1] : 0));
    veil.position.set(cx, roofY + 0.09, cz);
    veil.rotation.x = -Math.PI / 2;
    veil.scale.set(Math.max(1, width - 2), 1.6, 1);
    veil.renderOrder = 9;
    veil.updateMatrix();
    veil.matrixAutoUpdate = false;
    this.group.add(veil);

    // Glow strips up the inner faces of the pillars.
    const strip = this.track(new THREE.PlaneGeometry(1, 1));
    for (const id of ['finish:pillar-w', 'finish:pillar-e']) {
      const pillar = this.data.boxes.find((b) => b.id === id);
      if (!pillar) continue;
      const inward = Math.sign(cx - pillar.center[0]) || 1;
      const glow = new THREE.Mesh(strip, this.finishHalo);
      glow.name = `finish-glow:${id}`;
      glow.position.set(
        pillar.center[0] + inward * (pillar.size[0] / 2 + 0.03),
        roofY + openingHeight / 2,
        pillar.center[2],
      );
      glow.rotation.y = (inward * Math.PI) / 2;
      glow.scale.set(pillar.size[2] * 0.5, openingHeight * 0.96, 1);
      glow.renderOrder = 9;
      glow.updateMatrix();
      glow.matrixAutoUpdate = false;
      this.group.add(glow);
    }
  }
}
