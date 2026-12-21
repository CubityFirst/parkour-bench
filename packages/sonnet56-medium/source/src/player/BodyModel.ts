/** Low-poly arms and legs drawn in their own pass so they never clip into walls. */
import * as THREE from 'three';
import type { PlayerController } from './PlayerController';

const damp = THREE.MathUtils.damp;

interface Limb { root: THREE.Group; pos: THREE.Vector3; rot: THREE.Euler }

export class BodyModel {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(70, 1, 0.03, 10);
  private arms: Limb[];
  private legs: Limb[];
  private handle: THREE.Mesh;

  constructor() {
    const mat = (color: number, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });
    const sleeve = mat(0x2b3440), skin = mat(0xc98d68), red = mat(0xe5141f, 0.45), trouser = mat(0xe4e8ec), sole = mat(0x17191d);
    const part = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      return mesh;
    };
    const tube = (r0: number, r1: number, len: number, m: THREE.Material, z: number) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 8), m);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.z = z;
      return mesh;
    };

    // Arms extend from the elbow (origin) forwards along -Z.
    this.arms = [-1, 1].map((side) => {
      const root = new THREE.Group();
      root.add(tube(0.045, 0.062, 0.34, sleeve, -0.17));
      root.add(tube(0.036, 0.042, 0.08, red, -0.37));
      root.add(part(0.078, 0.042, 0.11, skin, 0, 0, -0.46));
      root.add(part(0.028, 0.032, 0.07, skin, -side * 0.052, -0.006, -0.44));
      this.camera.add(root);
      return { root, pos: new THREE.Vector3(side * 0.35, -0.7, -0.2), rot: new THREE.Euler() };
    });

    const capsule = (r: number, len: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - r, 4, 10), trouser);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.z = z;
      return mesh;
    };

    // Legs run from the hip (origin) along -Z, then are tipped to hang or reach.
    this.legs = [-1, 1].map(() => {
      const root = new THREE.Group();
      root.add(capsule(0.082, 0.46, -0.25));
      root.add(capsule(0.064, 0.44, -0.66));
      root.add(part(0.12, 0.24, 0.1, red, 0, 0.04, -0.93));
      root.add(part(0.13, 0.27, 0.035, sole, 0, 0.045, -0.995));
      this.scene.add(root);
      return { root, pos: new THREE.Vector3(0, -0.75, 0.1), rot: new THREE.Euler(-1.55, 0, 0) };
    });


    this.handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), sole);
    this.handle.rotation.z = Math.PI / 2;
    this.handle.position.set(0, 0.07, -0.8);
    this.camera.add(this.handle);
    this.scene.add(this.camera);
    this.scene.add(new THREE.HemisphereLight(0xdff0ff, 0x8a8f96, 1.8));
    const sun = new THREE.DirectionalLight(0xfff2dd, 1.6);
    sun.position.set(1, 2, 1);
    this.scene.add(sun);
  }

  update(player: PlayerController, pitch: number, phase: number, dt: number): void {
    this.camera.rotation.x = pitch;
    const speed = player.body.horizontalSpeed;
    const state = player.state;
    const swing = Math.sin(phase);
    const pump = player.body.grounded && state === 'run' ? Math.min(1, Math.max(0, (speed - 3) / 6)) : 0;
    const k = 1 - Math.exp(-16 * dt);
    const pose = (limb: Limb, x: number, y: number, z: number, rx: number, ry: number) => {
      limb.pos.set(damp(limb.pos.x, x, 16, dt), damp(limb.pos.y, y, 16, dt), damp(limb.pos.z, z, 16, dt));
      limb.rot.x += (rx - limb.rot.x) * k;
      limb.rot.y += (ry - limb.rot.y) * k;
      limb.root.position.copy(limb.pos);
      limb.root.rotation.copy(limb.rot);
    };

    this.arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      let x = side * 0.36, y = -0.62 + pump * 0.3, z = -0.12, rx = 0.25, ry = side * 0.12;
      if (pump > 0) {
        z += -side * swing * 0.17 * pump;
        y += -side * swing * 0.06 * pump;
        rx += -side * swing * 0.35 * pump + 0.25;
      }
      if (state === 'air') { x = side * 0.42; y = -0.36; rx = 0.35; ry = side * -0.1; }
      if (state === 'vault') {
        if (side < 0) { x = -0.22; y = -0.34; z = -0.2; rx = -0.45; ry = -0.2; }
        else { x = 0.45; y = -0.3; rx = 0.5; }
      }
      if (state === 'mantle') { x = side * 0.25; y = -0.3; z = -0.18; rx = player.stateTime < 0.2 ? 0.55 : -0.5; ry = 0; }
      if (state === 'wallrun') {
        if (side === player.wallSide) { x = side * 0.46; y = -0.24; z = -0.18; rx = 0.35; ry = -side * 0.55; }
        else { y = -0.42; z = -0.1 + swing * 0.1; rx = 0.5; }
      }
      if (state === 'zip') { x = side * 0.2; y = -0.23; z = -0.46; rx = 0.72; ry = side * 0.1; }
      if (state === 'slide' && side > 0) { x = 0.45; y = -0.32; rx = -0.1; ry = -0.3; }
      pose(arm, x, y, z, rx, ry);
    });

    this.legs.forEach((leg, i) => {
      const side = i === 0 ? -1 : 1;
      let x = side * 0.13, y = -0.8, z = -0.1, rx = -1.17 + side * swing * 0.45 * pump, ry = 0;
      if (state === 'air') { rx = side < 0 ? -1.05 : -1.4; z = 0.05; }
      if (state === 'slide') { x = side * 0.16; y = -0.55 - (side < 0 ? 0.05 : 0); z = -0.02; rx = side < 0 ? -0.12 : 0.04; ry = side * -0.04; }
      if (state === 'zip') { x = side * 0.17; y = -0.68; z = -0.06; rx = side < 0 ? -0.5 : -0.75; ry = -side * 0.05; }
      if (state === 'wallrun') { x = side * 0.14 + player.wallSide * 0.12; rx = -1.3 + side * swing * 0.5; }
      if (state === 'vault') { x = side * 0.14 + 0.25; rx = -0.55; }
      if (state === 'mantle') { y = -1.2; }
      pose(leg, x, y, z, rx, ry);
    });
    this.handle.visible = state === 'zip';
  }
}
