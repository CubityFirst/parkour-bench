/**
 * The courier's own arms and legs, drawn in a second pass on top of the world
 * so they never poke into walls. Arms live in view space; legs live in body
 * space, so looking down finds them where feet should be.
 */
import * as THREE from 'three';
import { SUN_DIRECTION } from '../world/Sky.ts';
import type { PlayerController } from './PlayerController.ts';

type Vec = [number, number, number];

interface Limb {
  group: THREE.Group;
  bone: THREE.Object3D;
  end: THREE.Vector3;
  root: THREE.Vector3;
}

const matte = (color: number, emissive = 0x000000) => new THREE.MeshLambertMaterial({ color, emissive });

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, at: Vec = [0, 0, 0], rotation: Vec = [0, 0, 0]): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...at);
  m.rotation.set(...rotation);
  return m;
}

/** A tapered tube lying along +Z from 0 to 1. */
function tube(r0: number, r1: number): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(r1, r0, 1, 9, 1);
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, 0, 0.5);
  return geometry;
}

export class BodyView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(68, 1, 0.02, 10);
  private readonly arms: Limb[] = [];
  private readonly legs: {
    thigh: THREE.Object3D;
    shin: THREE.Object3D;
    joint: THREE.Object3D;
    shoe: THREE.Group;
    hip: THREE.Vector3;
    knee: THREE.Vector3;
    foot: THREE.Vector3;
  }[] = [];
  private readonly legRoot = new THREE.Group();
  private readonly armRoot = new THREE.Group();
  private readonly sun = new THREE.DirectionalLight(0xfff2df, 2.1);
  private time = 0;

  constructor() {
    this.camera.rotation.order = 'YXZ';
    this.scene.add(new THREE.HemisphereLight(0xd6e8ff, 0x8d9cb5, 1.7), this.sun, this.camera);
    this.camera.add(this.armRoot);
    this.scene.add(this.legRoot);

    const jacket = matte(0xe9edf2);
    const glove = matte(0x222a36);
    const skin = matte(0xd9a47f);
    const band = matte(0xe3170c, 0x300300);
    const trousers = matte(0xdfe4ec);
    const shoe = matte(0x1b212b);
    const sole = matte(0xe3170c, 0x2a0200);

    for (const side of [-1, 1]) {
      const group = new THREE.Group();
      const bone = new THREE.Group();
      bone.add(mesh(tube(0.047, 0.078), jacket));
      // Cuff and wrist band sit near the hand end of the forearm.
      const hand = new THREE.Group();
      hand.add(mesh(new THREE.BoxGeometry(0.1, 0.045, 0.11), glove, [0, 0, -0.035]));
      for (let i = 0; i < 4; i++) {
        const fx = -0.036 + i * 0.024;
        hand.add(mesh(new THREE.BoxGeometry(0.021, 0.028, 0.055), glove, [fx, -0.004, -0.113], [-0.18, 0, 0]));
        hand.add(mesh(new THREE.BoxGeometry(0.019, 0.022, 0.035), skin, [fx, -0.019, -0.152], [-0.55, 0, 0]));
      }
      hand.add(mesh(new THREE.BoxGeometry(0.028, 0.03, 0.08), glove, [-side * 0.062, -0.012, -0.05], [0, side * 0.55, 0]));
      hand.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 10), band, [0, 0, 0.035], [Math.PI / 2, 0, 0]));
      group.add(bone, hand);
      this.armRoot.add(group);
      this.arms.push({ group, bone, end: new THREE.Vector3(side * 0.45, -0.75, -0.35), root: new THREE.Vector3(side * 0.55, -0.9, 0.1) });

      const thigh = new THREE.Group();
      thigh.add(mesh(tube(0.092, 0.074), trousers));
      const shin = new THREE.Group();
      shin.add(mesh(tube(0.074, 0.056), trousers));
      // A split-toe running shoe: dark upper, vermilion sole and lacing.
      const boot = new THREE.Group();
      boot.add(
        mesh(new THREE.BoxGeometry(0.125, 0.095, 0.2), shoe, [0, 0, -0.02]),
        mesh(new THREE.CylinderGeometry(0.0625, 0.0625, 0.095, 12, 1, false, Math.PI / 2, Math.PI), shoe, [0, 0, -0.12]),
        mesh(new THREE.BoxGeometry(0.138, 0.032, 0.21), sole, [0, -0.06, -0.02]),
        mesh(new THREE.CylinderGeometry(0.069, 0.069, 0.032, 12, 1, false, Math.PI / 2, Math.PI), sole, [0, -0.06, -0.125]),
        mesh(new THREE.BoxGeometry(0.034, 0.012, 0.15), sole, [0, 0.052, -0.075]),
        mesh(new THREE.BoxGeometry(0.09, 0.012, 0.022), jacket, [0, 0.056, -0.05]),
        mesh(new THREE.BoxGeometry(0.09, 0.012, 0.022), jacket, [0, 0.056, -0.095]),
        mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), shoe, [0, 0.05, 0.04]),
      );
      const knee = mesh(new THREE.SphereGeometry(0.075, 10, 8), trousers);
      this.legRoot.add(thigh, shin, knee, boot);
      this.legs.push({
        thigh,
        shin,
        shoe: boot,
        joint: knee,
        hip: new THREE.Vector3(side * 0.12, -0.78, 0.05),
        knee: new THREE.Vector3(side * 0.13, -1.18, 0),
        foot: new THREE.Vector3(side * 0.13, -1.56, 0),
      });
    }
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(player: PlayerController, view: THREE.Camera, eyeHeight: number, dt: number, reducedMotion: boolean): void {
    this.time += dt;
    this.camera.rotation.set(view.rotation.x, 0, view.rotation.z);
    // Keep the sun fixed in the world while the body turns.
    this.sun.position.copy(SUN_DIRECTION).applyAxisAngle(new THREE.Vector3(0, 1, 0), -view.rotation.y);

    const speed = player.horizontalSpeed;
    const phase = (player.stride / 2.1) * Math.PI;
    const pump = reducedMotion ? 0.35 : 1;
    const progress = player.maneuverProgress;
    const lookingDown = player.pitch < -0.55;

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const swing = Math.sin(phase + (side > 0 ? Math.PI : 0));
      let hand: Vec = [side * 0.46, -0.78, -0.3];
      let elbow: Vec = [side * 0.6, -0.95, 0.15];

      switch (player.state) {
        case 'ground':
          if (speed > 5.8 && player.height > 1) {
            const k = Math.min(1, (speed - 5.8) / 3);
            hand = [side * 0.33, -0.56 + k * 0.17 + swing * 0.11 * pump, -0.52 - swing * 0.13 * pump];
            elbow = [side * 0.52, -0.7 + swing * 0.05, -0.08];
          }
          break;
        case 'air':
          hand = [side * 0.44, -0.36 + Math.sin(this.time * 3 + i) * 0.015, -0.6];
          elbow = [side * 0.66, -0.52, -0.1];
          break;
        case 'slide':
          if (side < 0) {
            hand = [-0.5, -0.42, -0.55];
            elbow = [-0.72, -0.5, -0.05];
          }
          break;
        case 'vault': {
          const push = Math.sin(Math.PI * progress);
          if (side < 0) {
            hand = [-0.2, -0.24 - push * 0.2 - progress * 0.22, -0.66 + progress * 0.3];
            elbow = [-0.55, -0.45 - push * 0.1, -0.15];
          } else {
            hand = [0.56, -0.3 + push * 0.12, -0.55];
            elbow = [0.75, -0.55, -0.05];
          }
          break;
        }
        case 'mantle':
          hand = [side * 0.26, -0.08 - progress * 0.55, -0.6 + progress * 0.2];
          elbow = [side * 0.5, -0.42 - progress * 0.3, -0.12];
          break;
        case 'wallrun':
          if (player.wall && side === player.wall.side) {
            hand = [side * 0.66, -0.16 + Math.sin(phase * 2) * 0.03, -0.82];
            elbow = [side * 0.74, -0.56, -0.34];
          } else {
            hand = [side * 0.36, -0.42 + swing * 0.1 * pump, -0.55 - swing * 0.1 * pump];
            elbow = [side * 0.55, -0.68, -0.08];
          }
          break;
        case 'zip':
          // Forearms come in from the top corners so the view ahead stays open.
          hand = [side * 0.07, 0.31, -0.74];
          elbow = [side * 0.52, 0.38, -0.34];
          break;
      }

      const arm = this.arms[i];
      const rate = 1 - Math.exp(-16 * dt);
      arm.end.lerp(tmp.set(...hand), rate);
      arm.root.lerp(tmp.set(...elbow), rate);
      poseArm(arm);
    }

    this.updateLegs(player, eyeHeight, phase, lookingDown, dt);
  }

  private updateLegs(player: PlayerController, eyeHeight: number, phase: number, lookingDown: boolean, dt: number): void {
    const state = player.state;
    const visible = state === 'slide' || state === 'zip' || lookingDown;
    this.legRoot.visible = visible;
    const speed = player.horizontalSpeed;

    this.legs.forEach((leg, i) => {
      const side = i === 0 ? -1 : 1;
      const p = phase + (side > 0 ? Math.PI : 0);
      const stride = Math.min(1, speed / 8);
      let hip: Vec = [side * 0.12, -eyeHeight + 0.82, 0.36];
      let knee: Vec = [side * 0.14, -eyeHeight + 0.46, 0.04];
      let foot: Vec = [side * 0.15, -eyeHeight + 0.09, -0.24];

      if (state === 'ground') {
        knee = [side * 0.14, -eyeHeight + 0.46 + Math.max(0, Math.sin(p)) * 0.16 * stride, 0.04 - Math.cos(p) * 0.24 * stride];
        foot = [side * 0.15, -eyeHeight + 0.09 + Math.max(0, Math.sin(p)) * 0.26 * stride, -0.24 - Math.cos(p) * 0.36 * stride];
      } else if (state === 'slide') {
        hip = [side * 0.17, -0.66, -0.06];
        knee = side < 0 ? [-0.27, -0.45, -0.68] : [0.26, -0.6, -0.66];
        foot = side < 0 ? [-0.24, -0.53, -1.2] : [0.2, -0.56, -1.4];
      } else if (state === 'zip') {
        const sway = Math.sin(this.time * 2.6 + side) * 0.03;
        hip = [side * 0.17, -0.8, -0.08];
        knee = [side * 0.24, -0.68 + sway, -0.66];
        foot = side < 0 ? [-0.14, -0.55 + sway, -1.2] : [0.26, -0.76 - sway, -1.12];
      } else {
        knee = [side * 0.15, -eyeHeight + 0.62, -0.22 - side * 0.08];
        foot = [side * 0.16, -eyeHeight + 0.32, -0.3 - side * 0.16];
      }

      const rate = 1 - Math.exp(-18 * dt);
      leg.hip.lerp(tmp.set(...hip), rate);
      leg.knee.lerp(tmp.set(...knee), rate);
      leg.foot.lerp(tmp.set(...foot), rate);
      span(leg.thigh, leg.hip, leg.knee);
      span(leg.shin, leg.knee, leg.foot);
      leg.joint.position.copy(leg.knee);
      leg.shoe.position.copy(leg.foot);
      leg.shoe.rotation.set(state === 'slide' ? 1.15 : state === 'zip' ? 0.75 : 0, side * -0.04, 0);
    });
  }
}

const tmp = new THREE.Vector3();
const forward = new THREE.Vector3(0, 0, 1);
const direction = new THREE.Vector3();

/** Stretches a unit tube so it runs from one point to another. */
function span(object: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3): void {
  direction.copy(to).sub(from);
  const length = direction.length();
  object.position.copy(from);
  object.scale.set(1, 1, length);
  object.quaternion.setFromUnitVectors(forward, direction.divideScalar(length || 1));
}

function poseArm(arm: Limb): void {
  const hand = arm.group.children[1];
  hand.position.copy(arm.end);
  // Fingers continue the line of the forearm.
  direction.copy(arm.root).sub(arm.end).normalize();
  hand.quaternion.setFromUnitVectors(forward, direction);
  span(arm.bone, arm.root, arm.end);
}
