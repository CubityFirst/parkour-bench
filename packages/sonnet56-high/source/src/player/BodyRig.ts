// The courier's arms and legs. They live in their own small scene drawn over the world,
// so they can never poke through a wall or block the view of the route.

import * as THREE from 'three';

import type { PlayerController } from './PlayerController.ts';

interface Pose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

const pose = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Pose => ({ x, y, z, rx, ry, rz });

export class BodyRig {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(68, 1, 0.02, 10);

  private arms: [THREE.Group, THREE.Group];
  private lower = new THREE.Group();
  private legs: [THREE.Group, THREE.Group];
  private handle: THREE.Mesh;
  private visible = 0;

  constructor() {
    this.scene.add(new THREE.HemisphereLight(0xdcecff, 0x6b7686, 1.5));
    const sun = new THREE.DirectionalLight(0xfff2de, 1.6);
    sun.position.set(-0.5, 1, 0.4);
    this.scene.add(sun);

    const material = (color: number, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
    const jacket = material(0x3d5a86);
    const stripe = material(0xe4281b, 0.5);
    const glove = material(0x2b323d);
    const skin = material(0xc58c6a);
    const trousers = material(0x76849a);
    const shoe = material(0xf2f4f6, 0.5);

    const box = (parent: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    const limb = (parent: THREE.Object3D, m: THREE.Material, top: number, bottom: number, length: number) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, length, 9), m);
      parent.add(mesh);
      return mesh;
    };

    // An arm points along -Z from its origin at the wrist; the sleeve trails back.
    const arm = (side: number) => {
      const group = new THREE.Group();
      const sleeve = limb(group, jacket, 0.034, 0.05, 0.76);
      sleeve.rotation.x = -Math.PI / 2;
      sleeve.position.z = 0.4;
      const cuff = limb(group, stripe, 0.04, 0.042, 0.04);
      cuff.rotation.x = -Math.PI / 2;
      cuff.position.z = 0.035;
      box(group, glove, 0.084, 0.05, 0.1, 0, 0, -0.04);
      for (let i = 0; i < 4; i++) box(group, skin, 0.018, 0.026, 0.055, (i - 1.5) * 0.021, -0.006, -0.112);
      box(group, skin, 0.022, 0.024, 0.06, -side * 0.052, -0.01, -0.055).rotation.y = side * 0.5;
      group.scale.setScalar(0.86);
      this.scene.add(group);
      return group;
    };
    this.arms = [arm(-1), arm(1)];

    const leg = (side: number) => {
      const group = new THREE.Group();
      const thigh = new THREE.Group();
      thigh.name = 'thigh';
      group.add(thigh);
      limb(thigh, trousers, 0.075, 0.064, 0.46).position.y = -0.23;
      const shin = new THREE.Group();
      shin.name = 'shin';
      shin.position.y = -0.46;
      thigh.add(shin);
      limb(shin, trousers, 0.062, 0.05, 0.44).position.y = -0.22;
      const foot = new THREE.Group();
      foot.name = 'foot';
      foot.position.y = -0.45;
      shin.add(foot);
      box(foot, shoe, 0.13, 0.085, 0.27, 0, 0, -0.06);
      box(foot, stripe, 0.14, 0.035, 0.29, 0, -0.055, -0.06);
      box(foot, stripe, 0.015, 0.045, 0.16, side * 0.067, 0, -0.05);
      group.position.x = side * 0.13;
      this.lower.add(group);
      return group;
    };
    this.legs = [leg(-1), leg(1)];
    this.scene.add(this.lower);

    this.handle = box(this.scene, stripe, 0.46, 0.04, 0.04, 0, 0.31, -0.75);
    this.handle.visible = false;
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number, player: PlayerController, pitch: number, phase: number, run: number): void {
    const mode = player.mode;
    const t = player.moveProgress;
    const swing = Math.sin(phase * Math.PI * 2);
    const speed = player.body.speed;

    // ---- arms
    const hidden = [pose(-0.34, -0.85, -0.3, 0.5), pose(0.34, -0.85, -0.3, 0.5)];
    let target = hidden;
    if (mode === 'ground' && speed > 6) {
      const k = Math.min(1, (speed - 6) / 3) * run;
      target = [
        pose(-0.33, -0.56 + k * 0.2 + swing * 0.11, -0.52 - swing * 0.1, 0.55 + swing * 0.3, -0.12, 0.3),
        pose(0.33, -0.56 + k * 0.2 - swing * 0.11, -0.52 + swing * 0.1, 0.55 - swing * 0.3, 0.12, -0.3),
      ];
    } else if (mode === 'air') {
      target = [pose(-0.44, -0.34, -0.55, 0.45, -0.25, 0.4), pose(0.44, -0.34, -0.55, 0.45, 0.25, -0.4)];
    } else if (mode === 'vault') {
      const reach = Math.sin(Math.PI * t);
      target = [pose(-0.2, -0.3 - reach * 0.05, -0.45 - (1 - t) * 0.25, -0.15, -0.15, 0.1), pose(0.46, -0.3, -0.5, 0.3, 0.3, -0.5)];
    } else if (mode === 'mantle') {
      const down = Math.max(0, t - 0.45) * 0.8;
      target = [pose(-0.24, -0.08 - down, -0.48, 0.55 - t, -0.1, 0), pose(0.24, -0.08 - down, -0.48, 0.55 - t, 0.1, 0)];
    } else if (mode === 'wallrun') {
      const side = player.wallSide;
      const reach = pose(side * 0.46, -0.13 + swing * 0.03, -0.55, 0.35, -side * 0.5, -side * 1.3);
      const free = pose(-side * 0.34, -0.36 + swing * 0.08, -0.5, 0.5, -side * 0.15, side * 0.3);
      target = side < 0 ? [reach, free] : [free, reach];
    } else if (mode === 'zip') {
      target = [pose(-0.19, 0.3, -0.72, 0.95, -0.22, 0), pose(0.19, 0.3, -0.72, 0.95, 0.22, 0)];
    } else if (mode === 'slide') {
      target = [pose(-0.46, -0.42, -0.45, 0.2, -0.3, 0.3), hidden[1]];
    }
    const k = Math.min(1, dt * 16);
    this.arms.forEach((arm, i) => {
      const p = target[i];
      arm.position.x += (p.x - arm.position.x) * k;
      arm.position.y += (p.y - arm.position.y) * k;
      arm.position.z += (p.z - arm.position.z) * k;
      arm.rotation.x += (p.rx - arm.rotation.x) * k;
      arm.rotation.y += (p.ry - arm.rotation.y) * k;
      arm.rotation.z += (p.rz - arm.rotation.z) * k;
      arm.visible = arm.position.y > -0.8;
    });
    this.handle.visible = mode === 'zip';

    // ---- legs: kept level with the world by undoing the camera pitch.
    this.lower.rotation.x = -pitch;
    const extended = mode === 'slide' || mode === 'zip';
    this.visible += ((extended ? 1 : 0) - this.visible) * Math.min(1, dt * 10);
    this.lower.visible = extended || mode === 'vault' || pitch < -0.55;

    this.legs.forEach((leg, i) => {
      const side = i === 0 ? -1 : 1;
      const s = swing * side;
      const thigh = leg.getObjectByName('thigh')!;
      const shin = leg.getObjectByName('shin')!;
      const foot = leg.getObjectByName('foot')!;
      // At rest the hips sit behind the eye and the feet slightly ahead, so looking
      // down shows the length of the legs.
      let hipY = -0.74;
      let hipZ = 0.14;
      let hip = 0.24 + s * 0.7 * run;
      let knee = -Math.max(0, -s) * 1.1 * run - 0.08;
      let ankle = 0;
      if (mode === 'slide') {
        hipY = -0.42;
        hipZ = -0.12;
        hip = side < 0 ? 1.52 : 1.4;
        knee = side < 0 ? -0.05 : -0.3;
        ankle = -0.5;
      } else if (mode === 'zip') {
        hipY = -0.46;
        hipZ = -0.14;
        hip = 1.66 + side * 0.08;
        knee = -0.15 - (side > 0 ? 0.3 : 0);
        ankle = -0.3;
      } else if (mode === 'vault') {
        hipY = -0.55;
        hip = 1.2 * Math.sin(Math.PI * t);
        knee = -0.8;
        leg.position.x = side * 0.13 + Math.sin(Math.PI * t) * 0.25;
      } else if (mode === 'air' || mode === 'mantle') {
        hip = 0.35 + side * 0.25;
        knee = -0.6;
      } else if (mode === 'wallrun') {
        hip = s * 0.8;
        knee = -Math.max(0, -s) * 1.2 - 0.1;
      }
      if (mode !== 'vault') leg.position.x = side * (mode === 'slide' || mode === 'zip' ? 0.2 : 0.13);
      leg.position.y = hipY;
      leg.position.z = hipZ;
      thigh.rotation.x = hip;
      shin.rotation.x = knee;
      foot.rotation.x = ankle;
    });
  }

  render(renderer: THREE.WebGLRenderer): void {
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
  }
}
