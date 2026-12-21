/**
 * The courier's arms and legs. They live in their own small scene drawn over
 * the world, so they never poke through walls, and stay out of the way unless
 * a move calls for them.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE } from '../render/palette.ts';
import type { PlayerController } from './PlayerController.ts';

type Pose = [x: number, y: number, z: number, rx: number, ry: number, rz: number];

const HIDDEN: Pose = [0.34, -0.82, -0.24, 0.2, 0.1, -0.1];
const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;

const material = (color: number, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });

/** The courier's kit: navy jacket, graphite gloves, white runners. */
const KIT = {
  jacket: material(0x22344f),
  jacketLight: material(0x33486a),
  cuff: material(PALETTE.red, 0.6),
  glove: material(0x232830, 0.6),
  pad: material(0xd9dee6, 0.5),
  skin: material(0xc58e6c, 0.65),
  trousers: material(0x505b70),
  shoe: material(0xf3f4f6, 0.45),
  sole: material(PALETTE.red, 0.6),
  lace: material(0x2b303a),
};

type KitKey = keyof typeof KIT;

/** Collects shapes per material and merges them into a few meshes. */
class Part {
  private readonly shapes = new Map<KitKey, THREE.BufferGeometry[]>();

  add(key: KitKey, geometry: THREE.BufferGeometry): this {
    const list = this.shapes.get(key) ?? [];
    list.push(geometry);
    this.shapes.set(key, list);
    return this;
  }

  /** Box with softened look: size, centre and optional x rotation. */
  box(key: KitKey, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0): this {
    const geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.38);
    geometry.rotateX(rx);
    geometry.rotateY(ry);
    geometry.translate(x, y, z);
    return this.add(key, geometry);
  }

  /** Tapered limb running along z from `from` to `to`. */
  limb(key: KitKey, from: number, to: number, fromRadius: number, toRadius: number): this {
    const geometry = new THREE.CylinderGeometry(toRadius, fromRadius, Math.abs(to - from), 12, 1, false);
    geometry.rotateX(to < from ? -Math.PI / 2 : Math.PI / 2);
    geometry.translate(0, 0, (from + to) / 2);
    return this.add(key, geometry);
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    for (const [key, list] of this.shapes) {
      // Rounded boxes come unindexed, so everything has to be before merging.
      const flat = list.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry));
      const merged = mergeGeometries(flat);
      for (const geometry of new Set([...list, ...flat])) geometry.dispose();
      if (merged) group.add(new THREE.Mesh(merged, KIT[key]));
    }
    return group;
  }
}

/** An arm pointing forward from just behind the elbow. `side` is 1 for right. */
function buildArm(side: 1 | -1): THREE.Group {
  const part = new Part()
    .limb('jacket', 0.3, -0.04, 0.074, 0.062)
    .limb('jacketLight', -0.04, -0.2, 0.062, 0.048)
    .limb('cuff', -0.2, -0.245, 0.051, 0.05)
    .limb('skin', -0.245, -0.285, 0.033, 0.031)
    .limb('glove', -0.275, -0.31, 0.038, 0.04)
    .box('glove', 0.086, 0.038, 0.085, 0, 0, -0.35)
    .box('pad', 0.07, 0.01, 0.026, 0, 0.022, -0.375)
    .box('glove', 0.026, 0.03, 0.062, -side * 0.055, -0.008, -0.34, 0, side * 0.55);
  for (let i = 0; i < 4; i++) {
    const x = -0.031 + i * 0.0207;
    part.box('glove', 0.0185, 0.026, 0.036, x, -0.004, -0.407, -0.16).box('skin', 0.0165, 0.021, 0.022, x, -0.012, -0.434, -0.42);
  }
  return part.build();
}

interface Leg {
  hip: THREE.Group;
  knee: THREE.Group;
  ankle: THREE.Group;
}

/** Legs are built hanging down; the joints rotate about x. */
function buildLeg(): Leg {
  const hip = new THREE.Group();
  const knee = new THREE.Group();
  const ankle = new THREE.Group();
  /** A tapered bone hanging from its joint, rounded off at both ends. */
  const bone = (key: KitKey, length: number, top: number, bottom: number) => {
    const shaft = new THREE.CylinderGeometry(top, bottom, length, 16, 1, true).translate(0, -length / 2, 0);
    const head = new THREE.SphereGeometry(top, 16, 10);
    const tail = new THREE.SphereGeometry(bottom, 16, 10).translate(0, -length, 0);
    const merged = mergeGeometries([shaft, head, tail])!;
    for (const geometry of [shaft, head, tail]) geometry.dispose();
    return new THREE.Mesh(merged, KIT[key]);
  };
  hip.add(bone('trousers', 0.45, 0.078, 0.06));
  knee.position.y = -0.45;
  knee.add(bone('trousers', 0.42, 0.063, 0.048));
  ankle.position.y = -0.43;
  ankle.add(
    new Part()
      .box('cuff', 0.108, 0.035, 0.108, 0, 0.012, 0)
      .box('shoe', 0.116, 0.085, 0.2, 0, -0.045, -0.04)
      .box('shoe', 0.108, 0.055, 0.085, 0, -0.06, -0.165, 0.1)
      .box('sole', 0.124, 0.03, 0.295, 0, -0.1, -0.072)
      .box('lace', 0.05, 0.012, 0.09, 0, 0.0, -0.085, -0.3)
      .build(),
  );
  knee.add(ankle);
  hip.add(knee);
  return { hip, knee, ankle };
}

export class ViewModel {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(68, 1, 0.02, 12);
  private readonly arms: [THREE.Group, THREE.Group];
  private readonly body = new THREE.Group();
  private readonly legs: [Leg, Leg];
  private readonly sun: THREE.DirectionalLight;
  private readonly sunWorld: THREE.Vector3;
  private legsOut = 0;

  constructor(sunDirection: THREE.Vector3) {
    this.sunWorld = sunDirection.clone().normalize();
    this.sun = new THREE.DirectionalLight(0xfff0dc, 2.4);
    this.scene.add(this.sun, new THREE.HemisphereLight(0xcfe4ff, 0x8d93a0, 1.5));
    this.arms = [buildArm(-1), buildArm(1)];
    for (const arm of this.arms) this.scene.add(arm);
    this.legs = [buildLeg(), buildLeg()];
    this.legs[0].hip.position.x = -0.13;
    this.legs[1].hip.position.x = 0.13;
    this.body.add(this.legs[0].hip, this.legs[1].hip);
    this.scene.add(this.body);
    this.reset();
  }

  reset(): void {
    this.arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      arm.position.set(side * HIDDEN[0], HIDDEN[1], HIDDEN[2]);
      arm.rotation.set(HIDDEN[3], side * HIDDEN[4], side * HIDDEN[5]);
    });
    this.legsOut = 0;
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(
    dt: number,
    player: PlayerController,
    view: { yaw: number; pitch: number; roll: number; eye: number; reduced: boolean },
  ): void {
    const mode = player.mode;
    const speed = player.speed;
    const phase = player.stride * Math.PI;
    const run = clamp((speed - 3.5) / 5.5, 0, 1);
    const calm = view.reduced ? 0.4 : 1;

    // Keep the light fixed in the world while the camera turns.
    const inverse = new THREE.Quaternion().setFromEuler(new THREE.Euler(view.pitch, view.yaw, view.roll, 'YXZ')).invert();
    this.sun.position.copy(this.sunWorld).applyQuaternion(inverse);

    this.arms.forEach((arm, i) => {
      const side: 1 | -1 = i === 0 ? -1 : 1;
      const pose = this.armPose(player, side, phase, run, calm);
      const rate = mode === 'vault' || mode === 'mantle' ? 22 : 13;
      arm.position.x = damp(arm.position.x, side * pose[0], rate, dt);
      arm.position.y = damp(arm.position.y, pose[1], rate, dt);
      arm.position.z = damp(arm.position.z, pose[2], rate, dt);
      arm.rotation.x = damp(arm.rotation.x, pose[3], rate, dt);
      arm.rotation.y = damp(arm.rotation.y, side * pose[4], rate, dt);
      arm.rotation.z = damp(arm.rotation.z, side * pose[5], rate, dt);
    });

    // Legs stay upright in the world while the head looks around.
    this.body.quaternion
      .setFromAxisAngle(new THREE.Vector3(0, 0, 1), -view.roll)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -view.pitch));
    const sliding = mode === 'slide';
    this.legsOut = damp(this.legsOut, sliding ? 1 : 0, 14, dt);
    this.legPose(player, phase, run, view.eye);
    this.body.visible = mode !== 'vault' && (mode !== 'crouch' || view.pitch < -0.7);
  }

  private armPose(player: PlayerController, side: 1 | -1, phase: number, run: number, calm: number): Pose {
    const mode = player.mode;
    const pump = Math.sin(phase) * side;
    switch (mode) {
      case 'ground': {
        if (run <= 0.02) return HIDDEN;
        const s = run * calm;
        return [0.29 - s * 0.02, -0.66 + run * 0.28 + pump * 0.045 * s, -0.33 - pump * 0.13 * s, 0.42 + pump * 0.34 * s, 0.2, -0.22];
      }
      case 'air':
        return player.body.vy > 0 ? [0.34, -0.34, -0.43, 0.42, 0.04, -0.32] : [0.41, -0.34, -0.4, 0.18, -0.18, -0.55];
      case 'wallrun': {
        if (side === player.wallSide) return [0.4, -0.17, -0.5, 0.2, -0.45, -1.15];
        return [0.3, -0.4 + pump * 0.04 * calm, -0.36 - pump * 0.1 * calm, 0.5 + pump * 0.25 * calm, 0.2, -0.25];
      }
      case 'vault': {
        const m = player.motion!;
        const u = clamp(m.time / m.plan.duration, 0, 1);
        const plant = Math.sin(Math.PI * clamp(u * 1.35, 0, 1));
        return [0.22, -0.55 + plant * 0.24, -0.3 - plant * 0.24, -0.05 - plant * 0.25, 0.12, -0.15];
      }
      case 'mantle': {
        const m = player.motion!;
        const u = clamp(m.time / m.plan.duration, 0, 1);
        const push = clamp((u - 0.35) / 0.65, 0, 1);
        return [0.24, -0.14 - push * 0.55, -0.52 + push * 0.14, 0.45 - push * 0.9, 0.08, -0.1];
      }
      default:
        return HIDDEN;
    }
  }

  private legPose(player: PlayerController, phase: number, run: number, eye: number): void {
    const slide = this.legsOut;
    const airborne = player.mode === 'air' || player.mode === 'mantle';
    const wall = player.mode === 'wallrun';
    this.legs.forEach((leg, i) => {
      const side = i === 0 ? -1 : 1;
      const swing = Math.sin(phase) * side;
      // Standing and running.
      // A slight forward stance so the shins and shoes show when looking down.
      let hip = 0.13 + swing * 0.62 * run;
      let knee = -(0.17 + Math.max(0, Math.cos(phase) * side) * 0.95 * run);
      if (airborne) {
        hip = side > 0 ? 0.62 : 0.28;
        knee = side > 0 ? -1.15 : -0.7;
      } else if (wall) {
        hip = 0.25 + swing * 0.6;
        knee = -0.6 - Math.max(0, Math.cos(phase) * side) * 0.6;
      }
      // Sliding: lead leg out ahead, trailing leg tucked.
      const slideHip = side > 0 ? 1.66 : 1.35;
      const slideKnee = side > 0 ? -0.14 : -1.25;
      leg.hip.rotation.x = THREE.MathUtils.lerp(hip, slideHip, slide);
      leg.knee.rotation.x = THREE.MathUtils.lerp(knee, slideKnee, slide);
      leg.ankle.rotation.x = THREE.MathUtils.lerp(-(hip + knee) * 0.6, side > 0 ? -0.25 : 0.1, slide);
      leg.hip.position.y = THREE.MathUtils.lerp(0.93 - eye, -0.5, slide);
      // Hips sit behind the eyes, as they do on a real body.
      leg.hip.position.z = THREE.MathUtils.lerp(0.11, 0.04, slide);
    });
  }
}
