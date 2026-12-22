/**
 * The runner's arms and legs. Drawn in their own scene after the world with a cleared depth
 * buffer, so they never clip into walls. Arms are posed in camera space; legs stay with the
 * feet and only follow the heading.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Material,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, damp, lerp, smoothstep } from '../core/math.ts';
import type { BodyView } from '../render/contracts.ts';
import { SUN_DIRECTION } from '../render/Environment.ts';
import { CROUCH_HEIGHT, EYE_STAND } from './constants.ts';
import type { PlayerState, SimEvent } from './types.ts';

/** Where a limb wants to be: position and Euler angles. */
interface Pose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

/** Leg joint angles (radians): thigh forward, knee bend, ankle, and sideways splay. */
interface LegPose {
  thigh: number;
  knee: number;
  ankle: number;
  splay: number;
}

const pose = (x: number, y: number, z: number, rx: number, ry = 0, rz = 0): Pose => ({ x, y, z, rx, ry, rz });
const leg = (thigh: number, knee: number, ankle = 0, splay = 0): LegPose => ({ thigh, knee, ankle, splay });

type Part = [Material, BufferGeometry];

const RIGHT = new Vector3(1, 0, 0);

/** Merge parts that share a material into one mesh each. */
function assemble(parts: Part[]): Group {
  const byMaterial = new Map<Material, BufferGeometry[]>();
  for (const [material, geometry] of parts) {
    let list = byMaterial.get(material);
    if (!list) byMaterial.set(material, (list = []));
    list.push(geometry);
  }
  const group = new Group();
  for (const [material, list] of byMaterial) {
    const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
    const mesh = new Mesh(mergeGeometries(flat, false), material);
    mesh.frustumCulled = false;
    for (const g of new Set([...list, ...flat])) g.dispose();
    group.add(mesh);
  }
  return group;
}

/** A tapered limb segment lying along -Z from `from` to `to`. */
function segment(from: number, to: number, radiusFrom: number, radiusTo: number): BufferGeometry {
  const g = new CylinderGeometry(radiusTo, radiusFrom, from - to, 12, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, (from + to) / 2);
  return g;
}

const slab = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0): BufferGeometry => {
  const g = new BoxGeometry(w, h, d);
  g.rotateX(rx);
  g.translate(x, y, z);
  return g;
};

const rounded = (w: number, h: number, d: number, radius: number, x: number, y: number, z: number, rx = 0): BufferGeometry => {
  const g = new RoundedBoxGeometry(w, h, d, 3, radius);
  g.rotateX(rx);
  g.translate(x, y, z);
  return g;
};

const capsule = (radius: number, length: number, x: number, y: number, z: number, rx = Math.PI / 2, rz = 0): BufferGeometry => {
  const g = new CapsuleGeometry(radius, length, 3, 8);
  g.rotateX(rx);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
};

export class PlayerBody implements BodyView {
  readonly scene = new Scene();

  private readonly materials = {
    sleeve: new MeshStandardMaterial({ color: 0x2b313c, roughness: 0.82 }),
    band: new MeshStandardMaterial({ color: 0xe3241b, roughness: 0.5, emissive: 0x3a0502 }),
    wrap: new MeshStandardMaterial({ color: 0xbfc4cd, roughness: 0.9 }),
    skin: new MeshStandardMaterial({ color: 0xc08562, roughness: 0.7 }),
    glove: new MeshStandardMaterial({ color: 0x1d222b, roughness: 0.6 }),
    trousers: new MeshStandardMaterial({ color: 0xd4d9e1, roughness: 0.85 }),
    shoe: new MeshStandardMaterial({ color: 0xd8261d, roughness: 0.45, emissive: 0x2a0301 }),
    sole: new MeshStandardMaterial({ color: 0x15181e, roughness: 0.75 }),
    lace: new MeshStandardMaterial({ color: 0xf1f3f6, roughness: 0.6 }),
  };

  /** Follows the camera; arms are its children. */
  private readonly view = new Group();
  private readonly arms: { root: Group; fist: Group; open: Group; upper: Group }[];
  /** The handle held while riding the cable. */
  private readonly handle: Group;
  /** Follows the feet and heading; legs are its children. */
  private readonly hips = new Group();
  private readonly legs: { thigh: Group; shin: Group; foot: Group }[];
  private readonly pelvis: Group;

  private readonly armNow: Pose[];
  private readonly legNow: LegPose[];
  private readonly hipNow = new Vector3(0, 0.91, 0.25);
  private pumpWeight = 0;
  private legWeight = 0;
  private action: 'vault' | 'mantle' | null = null;
  private actionTime = 0;
  private actionDuration = 1;
  private landing = 0;
  /** 0..1: how far the arms are held overhead, fixed to the body instead of the view. */
  private overhead = 0;

  constructor() {
    const sky = new HemisphereLight(0xcfe2ff, 0x8d94a4, 1.7);
    const sun = new DirectionalLight(0xfff0d8, 2.4);
    sun.position.copy(SUN_DIRECTION).multiplyScalar(10);
    this.scene.add(sky, sun, this.view, this.hips);

    this.arms = [-1, 1].map((side) => {
      const arm = this.buildArm(side);
      this.view.add(arm.root);
      return arm;
    });
    this.handle = assemble([
      [this.materials.band, segment(0.24, -0.24, 0.014, 0.014).rotateY(Math.PI / 2)],
      [this.materials.sole, slab(0.06, 0.11, 0.06, 0, 0.06, 0)],
    ]);
    this.view.add(this.handle);
    this.legs = [-1, 1].map((side) => this.buildLeg(side));
    this.pelvis = assemble([
      [this.materials.trousers, rounded(0.34, 0.14, 0.2, 0.065, 0, -0.01, 0.01)],
      [this.materials.sleeve, rounded(0.33, 0.055, 0.19, 0.024, 0, 0.075, 0.012)],
      [this.materials.band, rounded(0.07, 0.03, 0.02, 0.006, 0, 0.078, -0.09)],
    ]);
    this.hips.add(this.pelvis);
    this.armNow = [this.restArm(-1), this.restArm(1)];
    this.legNow = [leg(0, 0), leg(0, 0)];
  }

  reset(): void {
    this.pumpWeight = this.legWeight = this.landing = this.overhead = 0;
    this.action = null;
    this.armNow[0] = this.restArm(-1);
    this.armNow[1] = this.restArm(1);
    this.legNow[0] = leg(0, 0);
    this.legNow[1] = leg(0, 0);
    this.hipNow.set(0, 0.91, 0.25);
  }

  onEvent(event: SimEvent): void {
    if (event.type === 'vault' || event.type === 'mantle') {
      this.action = event.type;
      this.actionTime = 0;
      this.actionDuration = event.duration;
    } else if (event.type === 'land') {
      this.landing = clamp(event.fallSpeed / 14, 0, 1);
    }
  }

  update(state: PlayerState, camera: PerspectiveCamera, dt: number, reducedMotion: boolean): void {
    this.view.position.copy(camera.position);
    this.view.quaternion.copy(camera.quaternion);

    const speed = Math.hypot(state.vel.x, state.vel.z);
    const swingScale = reducedMotion ? 0.35 : 1;
    const running = state.mode === 'ground' && speed > 1.5;
    this.pumpWeight = damp(this.pumpWeight, running ? smoothstep((speed - 4.5) / 3.5) : 0, 8, dt);
    this.legWeight = damp(this.legWeight, running ? clamp(speed / 8, 0.3, 1) : 0, 10, dt);
    this.landing = damp(this.landing, 0, 6, dt);
    if (this.action) {
      this.actionTime += dt;
      if (this.actionTime >= this.actionDuration) this.action = null;
    }
    const progress = this.action ? clamp(this.actionTime / this.actionDuration, 0, 1) : 0;
    this.overhead = damp(this.overhead, state.mode === 'zip' ? 1 : 0, 14, dt);
    // Looking down leaves raised arms above the view; looking up brings them into it.
    const tilt = -state.pitch * this.overhead;

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const target = this.armTarget(side, state, progress);
      const now = this.armNow[i]!;
      const rate = this.action ? 22 : 13;
      for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz'] as const) now[key] = damp(now[key], target[key], rate, dt);

      // The pump is added on top of the smoothed pose so it keeps its full swing.
      const swing = Math.sin(Math.PI * state.stride) * side * this.pumpWeight * swingScale;
      const arm = this.arms[i]!;
      arm.root.position.set(now.x, now.y + swing * 0.055, now.z - swing * 0.13).applyAxisAngle(RIGHT, tilt);
      arm.root.rotation.set(now.rx + swing * 0.24 + tilt, now.ry, now.rz);
      // Fists to pump and hang on; an open hand to plant on walls and ledges.
      const open = state.mode === 'vault' || state.mode === 'mantle' || (state.mode === 'wallrun' && side === state.wallSide);
      arm.open.visible = open;
      arm.fist.visible = !open;
      arm.upper.visible = state.mode === 'zip';
    }
    this.handle.visible = state.mode === 'zip';
    this.handle.position.set(0, 0.362, -0.54).applyAxisAngle(RIGHT, tilt);
    this.handle.rotation.x = tilt;

    this.updateLegs(state, camera, dt, progress, swingScale);
  }

  dispose(): void {
    this.scene.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
    for (const material of Object.values(this.materials)) material.dispose();
    this.scene.clear();
  }

  // ---------------------------------------------------------------------------------------
  // Construction
  // ---------------------------------------------------------------------------------------

  /** Elbow at the origin, forearm reaching along -Z, with a closed and an open hand. */
  private buildArm(side: number): { root: Group; fist: Group; open: Group; upper: Group } {
    const m = this.materials;
    const root = assemble([
      [m.sleeve, segment(0.12, 0.0, 0.056, 0.053)],
      [m.sleeve, new SphereGeometry(0.056, 12, 10).translate(0, 0, 0.12)],
      [m.sleeve, segment(0.01, -0.13, 0.053, 0.038)],
      [m.band, segment(-0.03, -0.068, 0.0505, 0.0465)],
      [m.wrap, segment(-0.128, -0.228, 0.0365, 0.029)],
      [m.wrap, segment(-0.146, -0.164, 0.0395, 0.039)],
      [m.wrap, segment(-0.19, -0.204, 0.035, 0.0345)],
    ]);

    // Closed fist: rounded glove, a row of knuckles, bare fingers folded under.
    const fistParts: Part[] = [
      [m.glove, rounded(0.078, 0.05, 0.078, 0.022, 0, -0.002, -0.262)],
      [m.glove, segment(-0.212, -0.236, 0.03, 0.033)],
      [m.band, rounded(0.066, 0.011, 0.022, 0.005, 0, 0.024, -0.274)],
      // Thumb lying across the front of the fingers.
      [m.glove, capsule(0.0125, 0.03, -side * 0.04, -0.016, -0.268, Math.PI / 2)],
      [m.skin, capsule(0.0105, 0.022, -side * 0.028, -0.034, -0.295, Math.PI / 2, side * 0.7)],
    ];
    for (let f = 0; f < 4; f++) {
      const x = (f - 1.5) * 0.0188;
      fistParts.push([m.glove, new SphereGeometry(0.0118, 8, 6).translate(x, 0.008, -0.299)]);
      fistParts.push([m.skin, capsule(0.0094, 0.018, x, -0.012, -0.303, 0)]);
      fistParts.push([m.skin, capsule(0.009, 0.014, x, -0.027, -0.29)]);
    }

    // Open hand: fingers extended and slightly curled.
    const openParts: Part[] = [
      [m.glove, rounded(0.08, 0.032, 0.088, 0.014, 0, 0, -0.262)],
      [m.glove, segment(-0.212, -0.236, 0.029, 0.03)],
      [m.band, rounded(0.068, 0.009, 0.018, 0.004, 0, 0.017, -0.287)],
      [m.glove, capsule(0.012, 0.028, -side * 0.046, -0.006, -0.262, Math.PI / 2, side * 0.3)],
      [m.skin, capsule(0.0102, 0.024, -side * 0.056, -0.012, -0.298, Math.PI / 2 - 0.3)],
    ];
    for (let f = 0; f < 4; f++) {
      const x = (f - 1.5) * 0.0196;
      const reach = f === 1 || f === 2 ? 0.005 : f === 0 || f === 3 ? -0.003 : 0;
      openParts.push([m.glove, capsule(0.0094, 0.018, x, -0.001, -0.314 - reach)]);
      openParts.push([m.skin, capsule(0.0086, 0.022, x, -0.012, -0.344 - reach, Math.PI / 2 - 0.5)]);
    }

    const fist = assemble(fistParts);
    const open = assemble(openParts);
    // Extra sleeve back toward the shoulder, only needed when the arms are raised.
    const upper = assemble([[m.sleeve, segment(0.42, 0.12, 0.066, 0.056)]]);
    open.visible = false;
    upper.visible = false;
    root.add(fist, open, upper);
    return { root, fist, open, upper };
  }

  private buildLeg(side: number): { thigh: Group; shin: Group; foot: Group } {
    const m = this.materials;
    const bone = (top: number, bottom: number, length: number): BufferGeometry => {
      const g = new CylinderGeometry(top, bottom, length, 12, 1);
      g.translate(0, -length / 2, 0);
      return g;
    };
    const thigh = assemble([
      [m.trousers, bone(0.086, 0.064, 0.45)],
      [m.trousers, new SphereGeometry(0.086, 12, 8)],
      [m.trousers, new SphereGeometry(0.064, 10, 8).translate(0, -0.45, 0)],
      [m.band, slab(0.012, 0.3, 0.05, side * 0.085, -0.18, 0)],
    ]);
    const shin = assemble([
      [m.trousers, bone(0.064, 0.048, 0.4)],
      [m.glove, new CylinderGeometry(0.055, 0.052, 0.07, 12).translate(0, -0.41, 0)],
    ]);
    const foot = assemble([
      [m.shoe, slab(0.11, 0.075, 0.2, 0, -0.035, -0.05)],
      [m.shoe, capsule(0.052, 0.02, 0, -0.045, -0.16)],
      [m.shoe, slab(0.105, 0.05, 0.08, 0, 0.012, 0.005)],
      [m.sole, slab(0.118, 0.032, 0.3, 0, -0.088, -0.07)],
      [m.lace, slab(0.052, 0.008, 0.09, 0, 0.004, -0.09, -0.12)],
    ]);
    thigh.position.set(side * 0.13, 0, 0);
    shin.position.set(0, -0.45, 0);
    foot.position.set(0, -0.43, 0);
    shin.add(foot);
    thigh.add(shin);
    this.hips.add(thigh);
    return { thigh, shin, foot };
  }

  // ---------------------------------------------------------------------------------------
  // Posing
  // ---------------------------------------------------------------------------------------

  private restArm(side: number): Pose {
    return pose(side * 0.42, -0.66, -0.16, 0.25, side * 0.12, -side * 0.9);
  }

  /** Camera-space target for one arm. +x is right, -z is ahead. */
  private armTarget(side: number, state: PlayerState, progress: number): Pose {
    switch (state.mode) {
      case 'ground': {
        const t = this.pumpWeight;
        const rest = this.restArm(side);
        const run = pose(side * 0.42, -0.45, -0.31, 0.68, side * 0.3, -side * 1.2);
        return pose(
          lerp(rest.x, run.x, t),
          lerp(rest.y, run.y, t) - this.landing * 0.06,
          lerp(rest.z, run.z, t),
          lerp(rest.rx, run.rx, t),
          lerp(rest.ry, run.ry, t),
          lerp(rest.rz, run.rz, t),
        );
      }
      case 'air': {
        const rising = clamp(state.vel.y / 8, -1, 1);
        return pose(side * 0.47, -0.41 + rising * 0.03, -0.34, 0.45 + rising * 0.14, side * -0.08, -side * 0.8);
      }
      case 'wallrun':
        // The hand nearest the wall skims it; the other swings out for balance.
        return side === state.wallSide
          ? pose(side * 0.43, -0.37, -0.38, 0.62, side * -0.36, side * 1.4)
          : pose(side * 0.44, -0.47, -0.3, 0.38, side * 0.22, -side * 0.8);
      case 'vault': {
        // Reach out, plant, then push away behind.
        const plant = Math.sin(Math.PI * clamp(progress * 1.15, 0, 1));
        return side < 0
          ? pose(-0.27, lerp(-0.52, -0.3, plant), lerp(-0.22, -0.43, plant), lerp(0.3, -0.08, plant), -0.2, 0.15)
          : pose(0.42, lerp(-0.6, -0.42, plant), lerp(-0.16, -0.32, plant), 0.35, 0.15, -0.9);
      }
      case 'mantle': {
        const push = smoothstep((progress - 0.35) / 0.65);
        return pose(side * 0.36, lerp(-0.26, -0.58, push), lerp(-0.42, -0.26, push), lerp(0.72, -0.2, push), side * 0.16, -side * 0.12);
      }
      case 'zip':
        // Both hands on the handle overhead (body space, see `tilt`).
        return pose(side * 0.42, 0.18, -0.42, 1.0, side * 0.75, -side * 0.3);
      case 'slide':
        return side < 0 ? pose(-0.49, -0.43, -0.33, 0.18, -0.32, 0.9) : pose(0.46, -0.42, -0.38, 0.36, -0.06, -0.9);
      case 'crouch':
        return pose(side * 0.4, -0.48, -0.28, 0.36, side * 0.18, -side * 0.7);
    }
  }

  private updateLegs(state: PlayerState, camera: PerspectiveCamera, dt: number, progress: number, swingScale: number): void {
    const hip = new Vector3(0, 0.91, 0.25);
    let targets: [LegPose, LegPose];
    switch (state.mode) {
      case 'slide':
        hip.set(0.07, 0.29, 0.14);
        targets = [leg(1.22, -0.95, -0.2, -0.12), leg(1.5, -0.12, 0.35, 0.07)];
        break;
      case 'crouch':
        hip.set(0, 0.45, 0.22);
        targets = [leg(1.25, -1.9, 0.6), leg(1.05, -1.75, 0.6)];
        break;
      case 'zip':
        hip.set(0, 0.98, 0.0);
        targets = [leg(1.34, -0.42, -0.1, -0.09), leg(1.56, -0.22, -0.05, 0.09)];
        break;
      case 'wallrun':
        targets = [leg(0.55, -0.7, 0.1), leg(-0.15, -0.9, 0.3)];
        break;
      case 'vault':
        hip.set(0.08, 0.86, 0.2);
        targets = [leg(1.1, -1.5, 0.2, 0.12), leg(1.25, -0.9, 0.1, 0.34 * Math.sin(Math.PI * progress))];
        break;
      case 'mantle':
        hip.set(0, 0.84, 0.3);
        targets = [leg(0.9 - progress * 0.8, -1.4 + progress, 0.3), leg(0.3, -0.8 + progress * 0.6, 0.2)];
        break;
      case 'air': {
        const tuck = clamp(0.5 + state.vel.y / 16, 0, 1);
        targets = [leg(0.45 + tuck * 0.45, -0.7 - tuck * 0.5, 0.15), leg(0.12 + tuck * 0.2, -0.45 - tuck * 0.5, 0.25)];
        break;
      }
      default: {
        const dip = this.landing * 0.22;
        hip.y -= dip;
        targets = [leg(dip * 1.8, -dip * 3.2, dip), leg(dip * 1.4, -dip * 2.6, dip)];
      }
    }

    this.hipNow.lerp(hip, 1 - Math.exp(-14 * dt));
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const target = targets[i]!;
      const now = this.legNow[i]!;
      for (const key of ['thigh', 'knee', 'ankle', 'splay'] as const) now[key] = damp(now[key], target[key], 13, dt);

      const phase = state.stride * Math.PI - (side > 0 ? 0 : Math.PI);
      const weight = this.legWeight * swingScale;
      const swing = Math.cos(phase) * 0.62 * weight;
      const lift = Math.max(0, Math.sin(phase + 0.5)) * 1.1 * weight;
      const limb = this.legs[i]!;
      limb.thigh.rotation.set(now.thigh + swing, 0, side * now.splay);
      limb.shin.rotation.x = now.knee - lift;
      limb.foot.rotation.x = now.ankle + lift * 0.35;
    }

    // The legs stand on the feet and turn with the heading, never with the pitch.
    const feet = state.mode === 'slide' || state.mode === 'crouch' ? camera.position.y - (CROUCH_HEIGHT - 0.18) : camera.position.y - EYE_STAND;
    this.hips.position.set(camera.position.x, feet, camera.position.z);
    this.hips.rotation.y = state.yaw;
    this.hips.updateMatrix();
    for (let i = 0; i < 2; i++) this.legs[i]!.thigh.position.set((i === 0 ? -1 : 1) * 0.115 + this.hipNow.x, this.hipNow.y, this.hipNow.z);
    this.pelvis.position.copy(this.hipNow);
  }
}
