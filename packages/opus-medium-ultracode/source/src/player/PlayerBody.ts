/**
 * Minimal low-poly first-person body: two arms (white sleeves, dark gloves with a red cuff)
 * attached to the camera, and two legs (white trousers, red-and-black shoes) on a yaw-only
 * pivot at the feet. Poses are procedural and only shown when they communicate an action:
 * sprinting, vaulting, climbing, wall running, sliding and ziplining.
 */
import * as THREE from 'three';
import type { PlayerController } from './PlayerController';
import { clamp } from './PlayerPhysics';

interface Arm {
  root: THREE.Group;
  /** Rest offset in camera space. */
  side: number;
}

export class PlayerBody {
  private arms: Arm[] = [];
  private legsRoot = new THREE.Group();
  private legs: THREE.Group[] = [];
  private runPhase = 0;
  private armBlend = 0;
  private legBlend = 0;
  private readonly materials: THREE.Material[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor(camera: THREE.Camera, scene: THREE.Scene) {
    const sleeve = new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: 0.85 });
    const glove = new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: 0.6 });
    const cuff = new THREE.MeshStandardMaterial({ color: 0xd8221c, roughness: 0.5, emissive: 0x500000, emissiveIntensity: 0.3 });
    const pants = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.9 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0xd8221c, roughness: 0.5 });
    const sole = new THREE.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.7 });
    this.materials.push(sleeve, glove, cuff, pants, shoe, sole);

    const forearmGeo = new THREE.BoxGeometry(0.06, 0.06, 0.36);
    forearmGeo.translate(0, 0, -0.18);
    const handGeo = new THREE.BoxGeometry(0.07, 0.035, 0.095);
    const cuffGeo = new THREE.BoxGeometry(0.066, 0.066, 0.035);
    this.geometries.push(forearmGeo, handGeo, cuffGeo);

    for (const side of [-1, 1]) {
      const root = new THREE.Group();
      const arm = new THREE.Mesh(forearmGeo, sleeve);
      const c = new THREE.Mesh(cuffGeo, cuff);
      c.position.z = -0.36;
      const hand = new THREE.Mesh(handGeo, glove);
      hand.position.set(0, -0.005, -0.42);
      root.add(arm, c, hand);
      root.visible = false;
      for (const o of [arm, c, hand]) {
        o.frustumCulled = false;
        o.castShadow = false;
        o.renderOrder = 10;
      }
      camera.add(root);
      this.arms.push({ root, side });
    }

    const thighGeo = new THREE.BoxGeometry(0.16, 0.5, 0.17);
    thighGeo.translate(0, -0.25, 0);
    const shinGeo = new THREE.BoxGeometry(0.13, 0.48, 0.14);
    shinGeo.translate(0, -0.24, 0);
    const shoeGeo = new THREE.BoxGeometry(0.13, 0.09, 0.28);
    const soleGeo = new THREE.BoxGeometry(0.135, 0.03, 0.29);
    this.geometries.push(thighGeo, shinGeo, shoeGeo, soleGeo);
    for (const side of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.11, 0.95, 0.05);
      const thigh = new THREE.Mesh(thighGeo, pants);
      const knee = new THREE.Group();
      knee.position.y = -0.5;
      const shin = new THREE.Mesh(shinGeo, pants);
      const foot = new THREE.Mesh(shoeGeo, shoe);
      foot.position.set(0, -0.47, -0.07);
      const s = new THREE.Mesh(soleGeo, sole);
      s.position.set(0, -0.525, -0.07);
      knee.add(shin, foot, s);
      hip.add(thigh, knee);
      for (const o of [thigh, shin, foot, s]) {
        o.frustumCulled = false;
        o.castShadow = true;
      }
      hip.userData.knee = knee;
      this.legsRoot.add(hip);
      this.legs.push(hip);
    }
    scene.add(this.legsRoot);
  }

  update(p: PlayerController, interp: { x: number; y: number; z: number }, cameraPitch: number, dt: number): void {
    const speed = p.speedH;
    if (p.state === 'ground') this.runPhase += dt * (4 + speed * 0.62);

    // ---------- arms (camera space)
    const sprintArms = p.state === 'ground' && speed > 7.5 ? clamp((speed - 7.5) / 3, 0, 1) : 0;
    const actionArms = p.state === 'vault' || p.state === 'mantle' || p.state === 'wallrun' || p.state === 'zipline' ? 1 : 0;
    const want = Math.max(sprintArms, actionArms);
    this.armBlend += (want - this.armBlend) * (1 - Math.exp(-12 * dt));
    for (const a of this.arms) {
      const r = a.root;
      r.visible = this.armBlend > 0.02;
      if (!r.visible) continue;
      const s = a.side;
      // Default: sprint pump, low in the corners of the screen.
      const swing = Math.sin(this.runPhase + (s > 0 ? Math.PI : 0));
      let px = s * 0.34;
      let py = -0.42 + swing * 0.05;
      let pz = -0.2 - swing * 0.08;
      let rx = 0.3 + swing * 0.3;
      let ry = -s * 0.18;
      let rz = 0;

      if (p.state === 'vault') {
        // Leading (left) hand plants on the obstacle, right hand trails.
        const t = Math.sin(p.actionT * Math.PI);
        if (s < 0) {
          px = -0.16;
          py = -0.3 - t * 0.12;
          pz = -0.22;
          rx = -0.75 - t * 0.3;
          ry = 0.2;
        } else {
          px = 0.3;
          py = -0.4;
          pz = -0.15;
          rx = 0.2;
        }
      } else if (p.state === 'mantle') {
        // Both hands push down on the ledge.
        const t = p.actionT;
        px = s * 0.2;
        py = -0.12 - t * 0.28;
        pz = -0.3;
        rx = -0.9 - t * 0.4;
        ry = -s * 0.1;
      } else if (p.state === 'wallrun') {
        // Wall-side hand brushes the wall, the other pumps.
        if (s === p.wallSide) {
          // Reach toward the wall, hand flat against it at the edge of the view.
          px = s * 0.42;
          py = -0.2 + Math.sin(p.wallTime * 14) * 0.015;
          pz = -0.12;
          rx = 0.25;
          ry = -s * 0.75;
          rz = s * 0.3;
        } else {
          // Off-wall arm pumps low in the corner.
          px = s * 0.36;
          py = -0.46 + swing * 0.04;
          pz = -0.15;
          rx = 0.35 + swing * 0.25;
        }
      } else if (p.state === 'zipline') {
        // Hands overhead gripping the cable (visible at the top of the view).
        px = s * 0.09;
        py = 0.16;
        pz = -0.16;
        rx = 1.1;
        ry = 0;
        rz = -s * 0.12;
      }
      // Ease in from below the screen when blending.
      const hide = (1 - this.armBlend) * 0.35;
      r.position.set(px, py - hide, pz);
      r.rotation.set(rx, ry, rz, 'YXZ');
    }

    // ---------- legs (world space, yaw only). Visible only when it helps: looking down,
    // sliding or ziplining. Hidden when looking forward so they never block the view.
    const lookDown = clamp((-cameraPitch - 0.45) / 0.35, 0, 1);
    const legWant = p.state === 'slide' || p.state === 'zipline' ? 1 : lookDown;
    this.legBlend += (legWant - this.legBlend) * (1 - Math.exp(-10 * dt));
    const visible = this.legBlend > 0.05;
    this.legsRoot.visible = visible;
    if (!visible) return;
    this.legsRoot.position.set(interp.x, interp.y, interp.z);
    this.legsRoot.rotation.set(0, p.yaw, 0);
    const sliding = p.state === 'slide' && !p.crouchTrapped;
    for (let i = 0; i < 2; i++) {
      const hip = this.legs[i];
      const knee = hip.userData.knee as THREE.Group;
      const s = i === 0 ? -1 : 1;
      if (sliding) {
        // One leg extended forward, the other tucked.
        hip.position.set(s * 0.12, 0.35, 0.25);
        hip.rotation.set(s < 0 ? 1.45 : 1.1, 0, 0);
        knee.rotation.set(s < 0 ? -0.1 : -1.2, 0, 0);
      } else if (p.state === 'zipline') {
        hip.position.set(s * 0.11, 0.95, 0.05);
        hip.rotation.set(0.55 + s * 0.08, 0, 0);
        knee.rotation.set(-0.7, 0, 0);
      } else if (p.state === 'ground') {
        const sw = Math.sin(this.runPhase + (s > 0 ? Math.PI : 0)) * clamp(speed / 8, 0, 1);
        hip.position.set(s * 0.11, 0.95, 0.12);
        hip.rotation.set(sw * 0.6, 0, 0);
        knee.rotation.set(-Math.max(0, -sw) * 1.0 - 0.05, 0, 0);
      } else {
        hip.position.set(s * 0.11, Math.min(0.95, p.height * 0.53), 0.12);
        hip.rotation.set(0.35 + s * 0.1, 0, 0);
        knee.rotation.set(-0.6, 0, 0);
      }
    }
  }

  dispose(): void {
    for (const a of this.arms) a.root.removeFromParent();
    this.legsRoot.removeFromParent();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}
