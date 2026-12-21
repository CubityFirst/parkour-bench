import * as THREE from 'three';
import { stridePhase } from './FirstPersonCamera';
import type { PlayerState } from './PlayerState';
import { TUNING } from './Tuning';

interface Leg {
  thigh: THREE.Group;
  shin: THREE.Group;
}

interface ViewArm {
  hand: THREE.Group;
  position: THREE.Vector3;
  curl: number;
  side: number;
}

/**
 * The runner's own body: legs that are seen when looking down, hands that enter
 * the view during moves, and an unseen torso that completes the cast shadow.
 */
export class PlayerBody {
  readonly root = new THREE.Group();
  readonly viewRoot = new THREE.Group();
  private readonly pelvis = new THREE.Group();
  private readonly upper = new THREE.Group();
  private readonly legs: Leg[] = [];
  private readonly shadowArms: THREE.Group[] = [];
  private readonly arms: ViewArm[] = [];
  private readonly pose = { hip: 0.92, reach: 0.17, lean: 0, thighs: [0, 0], knees: [0, 0] };
  private yaw = 0;
  private readonly disposables: { dispose(): void }[] = [];

  constructor() {
    const mat = (color: number, roughness = 0.85) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness });
      this.disposables.push(m);
      return m;
    };
    const cloth = mat(0x39424f);
    const sleeve = mat(0xd9dde2);
    const glove = mat(0x1d232b, 0.7);
    const skin = mat(0xb97f5f, 0.65);
    const red = mat(0xd9130f, 0.5);
    const shoe = mat(0xf1f3f5, 0.55);
    const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.disposables.push(ghost);

    const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
      this.disposables.push(geometry);
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };
    const limb = (top: number, bottom: number, length: number) =>
      new THREE.CylinderGeometry(top, bottom, length, 10).translate(0, -length / 2, 0);

    this.root.add(this.pelvis);
    for (const side of [-1, 1]) {
      const thigh = new THREE.Group();
      thigh.position.x = side * 0.105;
      const shin = new THREE.Group();
      shin.position.y = -0.44;
      mesh(limb(0.092, 0.066, 0.46), cloth, thigh);
      mesh(new THREE.SphereGeometry(0.067, 10, 8), cloth, shin);
      mesh(limb(0.064, 0.044, 0.4), cloth, shin);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), red, shin, 0, -0.38, 0);
      const upperShoe = mesh(new THREE.CapsuleGeometry(0.05, 0.15, 4, 10).rotateX(Math.PI / 2), shoe, shin, 0, -0.445, -0.055);
      upperShoe.scale.set(0.95, 0.85, 1);
      mesh(new THREE.BoxGeometry(0.1, 0.03, 0.27), red, shin, 0, -0.482, -0.055);
      mesh(new THREE.BoxGeometry(0.05, 0.02, 0.11), glove, shin, 0, -0.405, -0.07);
      thigh.add(shin);
      this.pelvis.add(thigh);
      this.legs.push({ thigh, shin });
    }

    // Shadow-only upper body.
    this.pelvis.add(this.upper);
    mesh(new THREE.CapsuleGeometry(0.17, 0.34, 4, 10), ghost, this.upper, 0, 0.28, 0);
    mesh(new THREE.SphereGeometry(0.125, 12, 10), ghost, this.upper, 0, 0.74, -0.03);
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.22, 0.48, 0);
      mesh(limb(0.05, 0.045, 0.28), ghost, arm);
      const fore = mesh(limb(0.045, 0.04, 0.28), ghost, arm, 0, -0.27, 0);
      fore.rotation.x = 1.5;
      this.upper.add(arm);
      this.shadowArms.push(arm);
    }
    this.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });

    // Hands and forearms, modelled with the wrist at the origin and the forearm along +Z.
    for (const side of [-1, 1]) {
      const hand = new THREE.Group();
      const palm = mesh(new THREE.CapsuleGeometry(0.03, 0.05, 6, 14).rotateX(Math.PI / 2), glove, hand, 0, 0, -0.05);
      palm.scale.set(1.45, 0.62, 1.02);
      const knuckles = mesh(new THREE.CapsuleGeometry(0.0145, 0.056, 4, 10).rotateZ(Math.PI / 2), glove, hand, 0, 0.002, -0.088);
      knuckles.scale.z = 1.2;
      for (let i = 0; i < 4; i++) {
        // Two joints per finger, so a loose hand can close into a fist.
        const length = 0.037 - Math.abs(i - 1.4) * 0.004;
        const base = new THREE.Group();
        base.position.set((i - 1.5) * 0.0195, 0.002, -0.094);
        base.name = 'finger';
        const segment = () => new THREE.CapsuleGeometry(0.0098, length, 4, 8).rotateX(Math.PI / 2).translate(0, 0, -length / 2);
        mesh(segment(), glove, base);
        const tip = mesh(segment(), skin, base, 0, 0, -length);
        tip.scale.setScalar(0.93);
        hand.add(base);
      }
      const thumb = mesh(new THREE.CapsuleGeometry(0.011, 0.04, 3, 6).rotateX(Math.PI / 2), skin, hand, -side * 0.044, -0.006, -0.055);
      thumb.rotation.y = side * 0.65;
      mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.04, 12).rotateX(Math.PI / 2), red, hand, 0, 0, 0.012);
      mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.36, 12).rotateX(Math.PI / 2), sleeve, hand, 0, 0, 0.205);
      hand.traverse((o) => (o.receiveShadow = true));
      this.viewRoot.add(hand);
      this.arms.push({ hand, position: new THREE.Vector3(side * 0.3, -0.8, -0.3), curl: 0, side });
    }
  }

  update(p: PlayerState, viewYaw: number, alpha: number, dt: number, motion: number): void {
    const k = (rate: number) => 1 - Math.exp(-rate * dt);
    this.root.position.set(p.prevX + (p.x - p.prevX) * alpha, p.prevY + (p.y - p.prevY) * alpha, p.prevZ + (p.z - p.prevZ) * alpha);
    let turn = viewYaw - this.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.yaw += turn * k(16);
    this.root.rotation.y = this.yaw;

    this.poseLegs(p, k(16));
    this.poseArms(p, viewYaw, k(p.mode === 'scripted' ? 20 : 11), motion);
  }

  private poseLegs(p: PlayerState, blend: number): void {
    const phase = stridePhase(p);
    const pace = Math.min(1, p.speed / TUNING.sprintSpeed);
    let hip = 0.93;
    let reach = 0.17; // How far the hips sit behind the eyes.
    let lean = -0.12 * pace;
    let thighs = [0, 0];
    let knees = [0.06, 0.06];
    switch (p.mode) {
      case 'ground':
      case 'wallrun':
        thighs = [0.12 + Math.sin(phase) * 0.85 * pace, 0.12 - Math.sin(phase) * 0.85 * pace];
        knees = [0.15 + Math.max(0, Math.cos(phase)) * 1.45 * pace, 0.15 + Math.max(0, -Math.cos(phase)) * 1.45 * pace];
        if (p.crouched) {
          hip = 0.52;
          thighs = [1.15 + thighs[0] * 0.3, 1.15 + thighs[1] * 0.3];
          knees = [1.9, 1.9];
        }
        break;
      case 'air':
        thighs = p.foot ? [1.0, 0.25] : [0.25, 1.0];
        knees = p.foot ? [1.1, 0.75] : [0.75, 1.1];
        if (p.vy < -8) {
          thighs = [0.65, 0.5];
          knees = [0.8, 0.7];
        }
        break;
      case 'slide':
        hip = 0.2;
        reach = -0.14;
        lean = 0.75;
        thighs = [1.5, 1.95];
        knees = [0.06, 1.35];
        break;
      case 'scripted':
        hip = 0.95;
        lean = -0.4;
        thighs = [1.65, 1.35];
        knees = [1.5, 1.2];
        break;
      case 'cable':
        reach = -0.02;
        lean = 0.15;
        thighs = [1.62, 1.4];
        knees = [0.22, 0.5];
        break;
    }
    const pose = this.pose;
    pose.hip += (hip - pose.hip) * blend;
    pose.reach += (reach - pose.reach) * blend;
    pose.lean += (lean - pose.lean) * blend;
    this.legs.forEach((leg, i) => {
      pose.thighs[i] += (thighs[i] - pose.thighs[i]) * blend;
      pose.knees[i] += (knees[i] - pose.knees[i]) * blend;
      leg.thigh.rotation.x = pose.thighs[i];
      leg.shin.rotation.x = -pose.knees[i];
      this.shadowArms[i].rotation.x = p.mode === 'cable' ? 2.9 : -pose.thighs[i] * 0.8;
    });
    this.pelvis.position.set(0, pose.hip, pose.reach);
    this.upper.rotation.x = pose.lean;
  }

  private poseArms(p: PlayerState, viewYaw: number, blend: number, motion: number): void {
    const phase = stridePhase(p);
    const pace = Math.max(0, Math.min(1, (p.speed - 4) / 5));
    const rightX = Math.cos(viewYaw);
    const rightZ = -Math.sin(viewYaw);
    for (const arm of this.arms) {
      const { side } = arm;
      // At rest the hands sit just out of view.
      let x = side * 0.3;
      let y = -0.62;
      let z = -0.3;
      let curl = 0.9;
      if (p.mode === 'ground' && !p.crouched) {
        const swing = Math.sin(phase) * -side * (0.4 + 0.6 * motion);
        x = side * (0.29 - 0.05 * swing);
        y = -0.62 + pace * (0.2 + 0.085 * swing);
        z = -0.4 - 0.13 * swing;
      } else if (p.mode === 'air') {
        x = side * 0.38;
        y = p.vy < -9 ? -0.3 : -0.38;
        z = -0.46;
        curl = 0.3;
      } else if (p.mode === 'slide') {
        x = side * (side > 0 ? 0.42 : 0.34);
        y = side > 0 ? -0.33 : -0.38;
        z = side > 0 ? -0.36 : -0.5;
        curl = 0.25;
      } else if (p.mode === 'wallrun') {
        const wallSide = -Math.sign(p.wallNx * rightX + p.wallNz * rightZ);
        const touching = side === wallSide;
        x = side * (touching ? 0.45 : 0.36);
        y = touching ? -0.12 + Math.sin(phase) * 0.03 : -0.4;
        z = touching ? -0.52 : -0.42;
        curl = touching ? 0 : 0.5;
      } else if (p.mode === 'scripted' && p.script) {
        const t = p.script.time / p.script.duration;
        const push = p.script.kind === 'vault' ? Math.sin(Math.min(1, t * 1.15) * Math.PI) : 1 - Math.max(0, t - 0.55) * 2;
        x = side * 0.19;
        y = -0.62 + push * 0.36;
        z = -0.5 + t * 0.12;
        curl = 0.1;
      } else if (p.mode === 'cable') {
        x = side * 0.04;
        y = 0.52;
        z = -0.44 - side * 0.05;
        curl = 1;
      }
      arm.position.x += (x - arm.position.x) * blend;
      arm.position.y += (y - arm.position.y) * blend;
      arm.position.z += (z - arm.position.z) * blend;
      arm.curl += (curl - arm.curl) * blend;

      arm.hand.position.copy(arm.position);
      // Aim the forearm back at where the elbow would be.
      const elbow = _elbow.set(side * 0.34, p.mode === 'cable' ? 0.22 : -0.72, p.mode === 'cable' ? -0.1 : 0.02);
      const dx = elbow.x - arm.position.x;
      const dy = elbow.y - arm.position.y;
      const dz = elbow.z - arm.position.z;
      arm.hand.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), side * (0.55 - 0.4 * (1 - arm.curl)), 'YXZ');
      for (const child of arm.hand.children) {
        if (child.name !== 'finger') continue;
        child.rotation.x = -0.12 - arm.curl * 1.25;
        child.children[1].rotation.x = -0.15 - arm.curl * 1.5;
      }
    }
  }

  set visible(value: boolean) {
    this.root.visible = this.viewRoot.visible = value;
  }

  dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}

const _elbow = new THREE.Vector3();
