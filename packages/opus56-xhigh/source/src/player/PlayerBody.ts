import { Group, Mesh, MeshBasicMaterial, Object3D, SphereGeometry, Vector3 } from 'three';
import type { BufferGeometry, MeshStandardMaterial, PerspectiveCamera } from 'three';
import { GeometryBatcher } from '../world/GeometryBatcher.ts';
import type { Paint } from '../world/GeometryBatcher.ts';
import { plainMaterial } from '../world/Materials.ts';
import type { PlayerController } from './PlayerController.ts';

const SLEEVE: Paint = { color: 0x33414e };
const CUFF: Paint = { color: 0xe4040f };
const SKIN: Paint = { color: 0xa86f4c };
const WRAP: Paint = { color: 0xc3c9cc };
const TROUSER: Paint = { color: 0x2b3641 };
const SHOE: Paint = { color: 0xf2f3f1 };
const SOLE: Paint = { color: 0xe4040f };

const THIGH = 0.45;
const SHIN = 0.45;
const UPPER = 0.31;
const FORE = 0.29;

function build(draw: (b: GeometryBatcher) => void): BufferGeometry {
  const b = new GeometryBatcher(1000);
  draw(b);
  return b.build()[0]!.geometry;
}

/** Two bones and an end piece, bent towards a hint so the end reaches a target. */
class Limb {
  readonly root = new Object3D();
  private readonly lower = new Object3D();
  private readonly end = new Object3D();
  private readonly a: number;
  private readonly b: number;
  private readonly dir = new Vector3();
  private readonly pole = new Vector3();
  private readonly mid = new Vector3();
  private readonly tmp = new Vector3();
  readonly target = new Vector3();

  constructor(a: number, b: number, upper: BufferGeometry, lower: BufferGeometry, end: BufferGeometry, material: MeshStandardMaterial) {
    this.a = a;
    this.b = b;
    this.root.add(new Mesh(upper, material));
    this.lower.add(new Mesh(lower, material));
    this.end.add(new Mesh(end, material));
    for (const part of [this.root, this.lower, this.end]) {
      const mesh = part.children[0] as Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    }
  }

  addTo(parent: Object3D): void {
    parent.add(this.root, this.lower, this.end);
  }

  /** Bones are modelled pointing down -Y with +Z at the back. */
  solve(origin: Vector3, hint: Vector3, endPitch: number, endYaw = 0, endRoll = 0): void {
    const { a, b, dir, pole, mid, tmp } = this;
    dir.subVectors(this.target, origin);
    const reach = Math.min(dir.length(), (a + b) * 0.998);
    dir.normalize();
    const along = (a * a - b * b + reach * reach) / (2 * reach);
    const out = Math.sqrt(Math.max(0, a * a - along * along));
    pole.copy(hint).addScaledVector(dir, -hint.dot(dir)).normalize();
    mid.copy(origin).addScaledVector(dir, along).addScaledVector(pole, out);
    this.point(this.root, origin, mid, pole);
    tmp.copy(origin).addScaledVector(dir, reach);
    this.point(this.lower, mid, tmp, pole);
    this.end.position.copy(tmp);
    this.end.rotation.set(endPitch, endYaw, endRoll, 'YXZ');
  }

  private readonly x = new Vector3();
  private readonly y = new Vector3();
  private readonly z = new Vector3();

  private point(bone: Object3D, from: Vector3, to: Vector3, pole: Vector3): void {
    this.y.subVectors(from, to).normalize();
    // -Z of the bone faces the pole.
    this.z.copy(pole).negate().addScaledVector(this.y, pole.dot(this.y)).normalize();
    this.x.crossVectors(this.y, this.z);
    bone.matrix.makeBasis(this.x, this.y, this.z);
    bone.quaternion.setFromRotationMatrix(bone.matrix);
    bone.position.copy(from);
  }
}

function legGeometry(): [BufferGeometry, BufferGeometry, BufferGeometry] {
  const thigh = build((b) => {
    b.tube('p', TROUSER, 0, 0.05, 0, 0, -THIGH, 0, 0.098, 0.072, 12);
    b.tube('p', TROUSER, 0, -THIGH + 0.05, -0.012, 0, -THIGH - 0.05, -0.012, 0.079, 0.074, 12);
  });
  const shin = build((b) => {
    b.tube('p', TROUSER, 0, 0, 0, 0, -0.2, 0.012, 0.073, 0.07, 12);
    b.tube('p', TROUSER, 0, -0.2, 0.012, 0, -SHIN + 0.07, 0, 0.07, 0.05, 12);
    b.tube('p', CUFF, 0, -SHIN + 0.085, 0, 0, -SHIN + 0.06, 0, 0.054, 0.054, 12);
    b.tube('p', WRAP, 0, -SHIN + 0.07, 0, 0, -SHIN - 0.02, 0, 0.04, 0.042, 10);
  });
  const shoe = build((b) => {
    b.box('p', SHOE, 0, -0.005, 0.005, 0.088, 0.085, 0.13, 0.028);
    b.box('p', SHOE, 0, -0.028, -0.105, 0.094, 0.062, 0.15, 0.026);
    b.box('p', SOLE, 0, -0.066, -0.055, 0.102, 0.026, 0.272, 0.01);
    b.box('p', SOLE, 0, 0.018, 0.068, 0.05, 0.045, 0.014, 0.004);
    for (let i = 0; i < 3; i++) b.box('p', SOLE, 0, 0.012 - i * 0.004, -0.052 - i * 0.03, 0.066, 0.01, 0.012, 0.003);
  });
  return [thigh, shin, shoe];
}

function armGeometry(side: number): [BufferGeometry, BufferGeometry, BufferGeometry] {
  const upper = build((b) => b.tube('p', SLEEVE, 0, 0.03, 0, 0, -UPPER - 0.02, 0, 0.062, 0.05, 12));
  const fore = build((b) => {
    b.tube('p', SLEEVE, 0, 0.01, 0, 0, -FORE + 0.1, 0, 0.05, 0.041, 12);
    b.tube('p', CUFF, 0, -FORE + 0.105, 0, 0, -FORE + 0.075, 0, 0.0435, 0.043, 12);
    b.tube('p', SKIN, 0, -FORE + 0.09, 0, 0, -FORE, 0, 0.03, 0.027, 10);
  });
  // Hand: fingers along -Y, palm facing +Z, thumb towards the body's midline.
  const hand = build((b) => {
    b.box('p', WRAP, 0, -0.045, 0, 0.082, 0.082, 0.034, 0.013);
    b.box('p', SKIN, 0, -0.008, 0, 0.056, 0.03, 0.036, 0.011);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.0202;
      const l = [0.062, 0.074, 0.07, 0.054][side < 0 ? 3 - i : i]!;
      b.tube('p', SKIN, x, -0.08, 0, x * 1.06, -0.08 - l * 0.55, 0.006, 0.0098, 0.0092, 7);
      b.tube('p', SKIN, x * 1.06, -0.08 - l * 0.55, 0.006, x * 1.04, -0.08 - l, 0.02, 0.0092, 0.007, 7);
    }
    b.tube('p', SKIN, -side * 0.036, -0.026, 0.004, -side * 0.062, -0.062, 0.014, 0.0125, 0.0108, 7);
    b.tube('p', SKIN, -side * 0.062, -0.062, 0.014, -side * 0.062, -0.092, 0.022, 0.0105, 0.0085, 7);
  });
  return [upper, fore, hand];
}

/** Where one hand wants to be, in view space, with its orientation. */
interface HandPose {
  x: number;
  y: number;
  z: number;
  pitch: number;
  yaw: number;
  roll: number;
}

const pose = (x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0): HandPose => ({ x, y, z, pitch, yaw, roll });
const HALF = Math.PI / 2;

/**
 * The runner's own body. Legs stand in the world under the camera; arms hang
 * from the camera and only come up when a move uses them. The torso and head
 * exist only to throw a complete shadow.
 */
export class PlayerBody {
  /** World-space part: legs and shadow. */
  readonly group = new Group();
  /** View-space part: arms. Added to the camera. */
  readonly arms = new Group();
  visible = true;

  private readonly material = plainMaterial();
  private readonly shadowOnly = new MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false });
  private readonly legL: Limb;
  private readonly legR: Limb;
  private readonly armL: Limb;
  private readonly armR: Limb;
  private readonly torso = new Object3D();
  private readonly hip = new Vector3(0, 0.95, 0.04);
  private readonly footL = new Vector3(-0.1, 0, 0);
  private readonly footR = new Vector3(0.1, 0, 0);
  private readonly handL = pose(-0.3, -0.8, -0.1);
  private readonly handR = pose(0.3, -0.8, -0.1);
  private readonly scratch = new Vector3();
  private raised = 0;
  private readonly origin = new Vector3();
  private readonly hint = new Vector3();
  private twist = 0;

  constructor() {
    const leg = legGeometry();
    this.legL = new Limb(THIGH, SHIN, leg[0], leg[1], leg[2], this.material);
    this.legR = new Limb(THIGH, SHIN, leg[0], leg[1], leg[2], this.material);
    this.armL = new Limb(UPPER, FORE, ...armGeometry(-1), this.material);
    this.armR = new Limb(UPPER, FORE, ...armGeometry(1), this.material);
    this.legL.addTo(this.group);
    this.legR.addTo(this.group);
    this.armL.addTo(this.arms);
    this.armR.addTo(this.arms);

    const torso = new Mesh(build((b) => {
      b.tube('p', SLEEVE, 0, 0, 0, 0, 0.5, 0, 0.13, 0.18, 10);
      b.tube('p', SLEEVE, 0, 0.5, 0, 0, 0.58, 0, 0.18, 0.06, 10);
    }), this.shadowOnly);
    const head = new Mesh(new SphereGeometry(0.12, 12, 8).translate(0, 0.72, 0), this.shadowOnly);
    for (const m of [torso, head]) {
      m.castShadow = true;
      m.frustumCulled = false;
      this.torso.add(m);
    }
    this.group.add(this.torso);
  }

  update(dt: number, player: PlayerController, camera: PerspectiveCamera, feet: { x: number; y: number; z: number }, eyeHeight: number, yaw: number): void {
    this.group.visible = this.arms.visible = this.visible;
    if (!this.visible) return;
    const speed = player.speed;
    const { vel } = player.body;

    // Hips follow the direction of travel a little, so strafing looks right.
    let along = 0;
    let across = 0;
    if (speed > 0.5) {
      along = (-Math.sin(yaw) * vel.x - Math.cos(yaw) * vel.z) / speed;
      across = (Math.cos(yaw) * vel.x - Math.sin(yaw) * vel.z) / speed;
    }
    this.twist += ((along >= -0.2 ? -across * 0.5 : across * 0.5) - this.twist) * Math.min(1, dt * 9);
    this.group.position.set(feet.x, feet.y, feet.z);
    this.group.rotation.y = yaw + this.twist;

    this.poseLegs(dt, player, speed, eyeHeight, along, across);
    this.poseArms(dt, player, speed, camera, feet);
  }

  private poseLegs(dt: number, player: PlayerController, speed: number, eye: number, along: number, across: number): void {
    const l = this.scratch.set(-0.1, 0, 0.02);
    const r = this.origin.set(0.1, 0, 0.02);
    let hipY = Math.max(0.3, eye - 0.71);
    let hipZ = 0.09;
    let pitchL = 0;
    let pitchR = 0;
    let rate = 18;
    const t = player.stride * Math.PI;
    switch (player.state) {
      case 'ground':
      case 'wall': {
        const amp = Math.min(1, speed / 8.5);
        const reach = 0.16 + amp * 0.34;
        const moving = speed > 0.6 ? 1 : 0;
        const dir = along >= -0.2 ? 1 : -1;
        const cycle = (phase: number, foot: Vector3): number => {
          const swing = Math.cos(phase);
          const lift = Math.max(0, Math.sin(phase));
          foot.z += -swing * reach * dir * moving;
          foot.x += swing * across * 0.12 * moving;
          foot.y += lift * (0.12 + amp * 0.3) * moving;
          return moving * (lift * -0.9 * amp + Math.max(0, swing) * 0.3 * amp);
        };
        // The left foot lands on even strides, the right on odd ones.
        pitchL = cycle(t, l);
        pitchR = cycle(t + Math.PI, r);
        rate = 40;
        if (player.state === 'wall') {
          const side = player.parkour.wall?.side ?? 1;
          l.x += side * 0.24;
          r.x += side * 0.24;
          l.y += 0.18;
          r.y += 0.18;
        }
        break;
      }
      case 'slide':
        l.set(-0.13, 0.13, -0.98);
        r.set(0.15, 0.1, -0.62);
        hipY = 0.24;
        hipZ = -0.02;
        pitchL = 0.75;
        pitchR = 0.25;
        break;
      case 'air': {
        const rising = player.body.vel.y > 0;
        l.set(-0.11, rising ? 0.42 : 0.2, rising ? -0.36 : -0.34);
        r.set(0.11, rising ? 0.16 : 0.12, rising ? 0.3 : 0.02);
        pitchL = rising ? 0.1 : 0.25;
        pitchR = rising ? -0.7 : 0.1;
        rate = 10;
        break;
      }
      case 'vault':
        l.set(0.42, 0.5, -0.42);
        r.set(0.5, 0.42, -0.1);
        pitchL = 0.3;
        rate = 22;
        break;
      case 'mantle':
        l.set(-0.12, 0.42, -0.3);
        r.set(0.13, 0.12, 0.05);
        break;
      case 'zip': {
        const sway = Math.sin(player.stateTime * 2.4) * 0.05;
        // Knees up and feet out in front, inside the bottom of the view.
        l.set(-0.13 + sway, 1.02, -1.06);
        r.set(0.15 + sway, 0.86, -0.98);
        hipY = 1.0;
        hipZ = -0.24;
        pitchL = 0.8;
        pitchR = 0.6;
        rate = 6;
        break;
      }
    }
    const k = 1 - Math.exp(-rate * dt);
    this.footL.lerp(l, k);
    this.footR.lerp(r, k);
    this.hip.y += (hipY - this.hip.y) * Math.min(1, dt * 14);
    this.hip.z += (hipZ - this.hip.z) * Math.min(1, dt * 14);

    const ankle = 0.08;
    this.hint.set(0, 0.25, -1);
    this.legL.target.set(this.footL.x, this.footL.y + ankle, this.footL.z);
    this.legL.solve(this.origin.set(-0.095, this.hip.y, this.hip.z), this.hint, pitchL);
    this.legR.target.set(this.footR.x, this.footR.y + ankle, this.footR.z);
    this.legR.solve(this.origin.set(0.095, this.hip.y, this.hip.z), this.hint, pitchR);
    this.torso.position.set(0, this.hip.y + 0.04, this.hip.z);
    this.torso.rotation.x = player.state === 'slide' ? 0.75 : player.state === 'ground' ? -0.13 * Math.min(1, speed / 9) : 0;
  }

  private poseArms(dt: number, player: PlayerController, speed: number, camera: PerspectiveCamera, feet: { x: number; y: number; z: number }): void {
    let l = pose(-0.3, -0.74, -0.12, 0, 0, 0);
    let r = pose(0.3, -0.74, -0.12, 0, 0, 0);
    let rate = 11;
    const swing = Math.cos(player.stride * Math.PI);
    switch (player.state) {
      case 'ground': {
        const amp = Math.max(0, Math.min(1, (speed - 5.5) / 3));
        if (amp > 0) {
          // Opposite arm to leg. Hands crest just inside the bottom of the view.
          const hand = (s: number, phase: number): HandPose =>
            pose(s * (0.27 - 0.05 * Math.max(0, phase)), -0.52 + phase * 0.155 * amp, -0.33 - phase * 0.13 * amp, HALF * 0.9 + phase * 0.35, 0, s * -0.5);
          l = hand(-1, -swing);
          r = hand(1, swing);
          rate = 26;
        }
        break;
      }
      case 'air':
        l = pose(-0.43, -0.36, -0.44, 1.35, 0.25, 0.5);
        r = pose(0.43, -0.4, -0.42, 1.35, -0.25, -0.5);
        rate = 8;
        break;
      case 'slide':
        l = pose(-0.34, -0.27, -0.46, 1.5, 0.2, 0.55);
        r = pose(0.42, -0.5, -0.2, 0.6, 0, -0.3);
        break;
      case 'wall': {
        const side = player.parkour.wall?.side ?? 1;
        // The near hand skims the wall; the far one balances.
        const pat = 0.05 * swing;
        const near = pose(side * 0.4, -0.13 + pat, -0.47 - pat, 2.5, side * -0.9, side * 0.25);
        const far = pose(-side * 0.42, -0.44 - pat, -0.36, 1.3, 0, side * 0.5);
        l = side < 0 ? near : far;
        r = side < 0 ? far : near;
        rate = 13;
        break;
      }
      case 'vault':
      case 'mantle': {
        const move = player.parkour.move;
        if (move) {
          // Hands are planted on the real edge and stay there as the body passes.
          const t = move.time / move.duration;
          const lip = move.kind === 'vault' ? 0.42 : 0.5;
          const at = this.scratch;
          const plant = (s: number): HandPose => {
            const spread = move.kind === 'vault' ? 0.2 : 0.24;
            const distance = Math.hypot(move.to.x - move.from.x, move.to.z - move.from.z) * lip + 0.1;
            at.set(
              move.from.x + move.dirX * distance - move.dirZ * spread * s,
              move.crest + 0.03,
              move.from.z + move.dirZ * distance + move.dirX * spread * s,
            );
            camera.worldToLocal(at);
            const d = at.length();
            if (d > 0.58) at.multiplyScalar(0.58 / d);
            // Held inside the view while the edge is ahead, then left behind.
            const ahead = at.z < -0.12;
            const y = Math.min(-0.12, ahead ? Math.max(at.y, -0.31) : at.y);
            return pose(at.x, y, ahead ? Math.min(at.z, -0.4) : at.z, 1.35, s * 0.15, 0);
          };
          if (t < 0.82) {
            l = plant(-1);
            r = move.kind === 'vault' && t > 0.45 ? pose(0.45, -0.42, -0.3, 1.2, 0, -0.5) : plant(1);
          }
          rate = 24;
        }
        break;
      }
      case 'zip': {
        // Both hands on the trolley, where the cable really is.
        const at = this.scratch.set(feet.x, feet.y + 2.12, feet.z);
        camera.worldToLocal(at);
        const d = at.length();
        if (d > 0.56) at.multiplyScalar(0.56 / d);
        const y = Math.min(at.y, 0.37);
        const z = Math.min(at.z, -0.42);
        l = pose(at.x - 0.08, y, z, Math.PI * 0.9, 0, 0.12);
        r = pose(at.x + 0.08, y, z - 0.05, Math.PI * 0.9, 0, -0.12);
        rate = 18;
        break;
      }
    }
    const k = 1 - Math.exp(-rate * dt);
    // Hanging lifts the shoulders beside the head, so the arms frame the view.
    this.raised += ((player.state === 'zip' ? 1 : 0) - this.raised) * k;
    this.placeArm(this.armL, this.handL, l, k, -1);
    this.placeArm(this.armR, this.handR, r, k, 1);
  }

  private placeArm(arm: Limb, now: HandPose, goal: HandPose, k: number, side: number): void {
    now.x += (goal.x - now.x) * k;
    now.y += (goal.y - now.y) * k;
    now.z += (goal.z - now.z) * k;
    now.pitch += (goal.pitch - now.pitch) * k;
    now.yaw += (goal.yaw - now.yaw) * k;
    now.roll += (goal.roll - now.roll) * k;
    arm.target.set(now.x, now.y, now.z);
    const up = this.raised;
    this.origin.set(side * (0.21 + 0.16 * up), -0.3 + 0.36 * up, 0.1 - 0.08 * up);
    this.hint.set(side * (0.7 + 0.3 * up), -0.7 + 0.75 * up, 0.35);
    arm.solve(this.origin, this.hint, now.pitch, now.yaw, now.roll);
  }

  dispose(): void {
    this.material.dispose();
    this.shadowOnly.dispose();
  }
}
