/**
 * PlayerBody - low-poly first-person arms and legs.
 *
 * The body lives in its own scene that is rendered after the world with the
 * depth buffer cleared, so it never clips into walls and can be kept strictly
 * to the lower edge of the view. Poses are procedural: arms pump while
 * sprinting, reach forward when vaulting or mantling, touch the wall during a
 * wall run, and the legs extend forward in a slide (or appear when looking down).
 */

import * as THREE from 'three';
import { MOVE } from './PlayerController.ts';
import type { PlayerController } from './PlayerController.ts';

interface Limb {
  group: THREE.Group;
  weight: number;
}

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function makeArm(mats: { sleeve: THREE.Material; glove: THREE.Material }): THREE.Group {
  const g = new THREE.Group();
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.34, 10), mats.sleeve);
  forearm.position.y = -0.17;
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.07, 0.13), mats.glove);
  hand.position.set(0, -0.37, -0.01);
  g.add(forearm, hand);
  return g;
}

function makeLeg(mats: { pants: THREE.Material; shoe: THREE.Material; sole: THREE.Material }): THREE.Group {
  const g = new THREE.Group();
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.78, 10), mats.pants);
  leg.position.y = -0.39;
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.27), mats.shoe);
  shoe.position.set(0, -0.8, -0.06);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.03, 0.28), mats.sole);
  sole.position.set(0, -0.855, -0.06);
  g.add(leg, shoe, sole);
  return g;
}

export class PlayerBody {
  readonly scene = new THREE.Scene();
  private readonly root = new THREE.Group();
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly standLegs = new THREE.Group();
  private readonly slideLegs = new THREE.Group();
  private readonly standWeight: Limb = { group: new THREE.Group(), weight: 0 };
  private readonly slideWeight: Limb = { group: new THREE.Group(), weight: 0 };
  private readonly disposables: { dispose: () => void }[] = [];
  private phase = 0;

  constructor(sunDirection: THREE.Vector3) {
    const sleeve = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.85 });
    const glove = new THREE.MeshStandardMaterial({ color: 0xe3262a, roughness: 0.6 });
    const pants = new THREE.MeshStandardMaterial({ color: 0xf6f7f8, roughness: 0.9 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0xd92328, roughness: 0.55 });
    const sole = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.7 });
    this.disposables.push(sleeve, glove, pants, shoe, sole);

    this.leftArm = makeArm({ sleeve, glove });
    this.rightArm = makeArm({ sleeve, glove });
    this.root.add(this.leftArm, this.rightArm);

    for (const [container, x] of [
      [this.standLegs, -0.13],
      [this.standLegs, 0.13],
    ] as Array<[THREE.Group, number]>) {
      const leg = makeLeg({ pants, shoe, sole });
      leg.position.set(x, -0.55, -0.1);
      container.add(leg);
    }
    for (const x of [-0.15, 0.15]) {
      const leg = makeLeg({ pants, shoe, sole });
      leg.position.set(x, -0.52, -0.22);
      leg.rotation.x = -1.42;
      this.slideLegs.add(leg);
    }
    this.standWeight.group = this.standLegs;
    this.slideWeight.group = this.slideLegs;
    this.standLegs.visible = false;
    this.slideLegs.visible = false;
    this.root.add(this.standLegs, this.slideLegs);

    this.root.matrixAutoUpdate = false;
    this.scene.add(this.root);

    const sun = new THREE.DirectionalLight(0xfff6ea, 2.6);
    sun.position.copy(sunDirection).multiplyScalar(100);
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0xbcd9ff, 0x8a8f94, 1.1));
  }

  update(player: PlayerController, camera: THREE.PerspectiveCamera, pitch: number, dt: number): void {
    const state = player.state;
    const speed = player.speed;
    const sprinting = (state === 'ground' || state === 'air') && speed > MOVE.WALK_SPEED + 0.4;
    const grounded = player.physics.grounded;

    // Copy the camera transform into the body scene.
    this.root.matrix.copy(camera.matrixWorld);

    if (sprinting && grounded) this.phase += dt * ((speed / 3.0) * Math.PI * 2);
    const swing = Math.sin(this.phase) * 0.07 * (sprinting ? 1 : 0);
    const swingZ = Math.cos(this.phase) * 0.06 * (sprinting ? 1 : 0);

    // Default arm pose: low and mostly out of view.
    const pose = { x: 0.27, y: -0.4, z: -0.26, rx: -0.95, rz: 0 };
    if (sprinting) {
      pose.y = -0.31;
      pose.z = -0.3;
      pose.rx = -1.25;
    } else if (state === 'air') {
      pose.y = -0.34;
      pose.z = -0.28;
      pose.rx = -1.05;
      pose.rz = 0.35;
    }
    let leftTarget = { ...pose };
    let rightTarget = { ...pose };

    if (state === 'vault') {
      leftTarget = { x: 0.2, y: -0.16, z: -0.46, rx: -1.75, rz: 0.1 };
      rightTarget = { x: -0.2, y: -0.16, z: -0.46, rx: -1.75, rz: -0.1 };
    } else if (state === 'mantle') {
      leftTarget = { x: 0.22, y: -0.04, z: -0.5, rx: -1.55, rz: 0.15 };
      rightTarget = { x: -0.22, y: -0.04, z: -0.5, rx: -1.55, rz: -0.15 };
    } else if (state === 'wallrun' && player.wall) {
      const side = player.wallSide;
      const touch = { x: side * 0.42, y: -0.2, z: -0.3, rx: -1.3, rz: -side * 1.1 };
      const pump = { x: -side * 0.27, y: -0.31, z: -0.3, rx: -1.25, rz: 0 };
      if (side > 0) {
        rightTarget = touch;
        leftTarget = pump;
      } else {
        leftTarget = touch;
        rightTarget = pump;
      }
    } else if (state === 'slide') {
      leftTarget = { x: 0.3, y: -0.5, z: -0.3, rx: -0.5, rz: 0.4 };
      rightTarget = { x: -0.3, y: -0.5, z: -0.3, rx: -0.5, rz: -0.4 };
    } else if (sprinting) {
      leftTarget.y += swing;
      leftTarget.z += swingZ;
      rightTarget.y -= swing;
      rightTarget.z -= swingZ;
    }

    const rate = state === 'vault' || state === 'mantle' ? 18 : 11;
    this.poseArm(this.leftArm, leftTarget, rate, dt, 1);
    this.poseArm(this.rightArm, rightTarget, rate, dt, -1);

    // Legs: extended forward while sliding; hanging down when looking at them.
    const slideTarget = state === 'slide' ? 1 : 0;
    const standTarget = grounded && pitch < -0.55 && state !== 'slide' ? Math.min(1, (-pitch - 0.55) / 0.25) : 0;
    this.updateWeight(this.slideWeight, slideTarget, dt);
    this.updateWeight(this.standWeight, standTarget, dt);
    this.standLegs.rotation.x = pitch * 0.5;
  }

  private poseArm(arm: THREE.Group, target: { x: number; y: number; z: number; rx: number; rz: number }, rate: number, dt: number, side: number): void {
    arm.position.x = damp(arm.position.x, target.x * side, rate, dt);
    arm.position.y = damp(arm.position.y, target.y, rate, dt);
    arm.position.z = damp(arm.position.z, target.z, rate, dt);
    arm.rotation.x = damp(arm.rotation.x, target.rx, rate, dt);
    arm.rotation.z = damp(arm.rotation.z, target.rz * side, rate, dt);
  }

  private updateWeight(limb: Limb, target: number, dt: number): void {
    limb.weight = damp(limb.weight, target, 12, dt);
    const w = limb.weight;
    limb.group.visible = w > 0.02;
    limb.group.scale.setScalar(Math.max(0.001, w));
  }

  dispose(): void {
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    for (const d of this.disposables) d.dispose();
  }
}
