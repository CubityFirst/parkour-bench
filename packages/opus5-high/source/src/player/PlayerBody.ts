/**
 * Procedural first-person body.
 *
 * Two parts:
 *  - `arms`  : a view-model parented to the camera. Normally out of frame; it
 *              swings in while sprinting and reaches during vaults, mantles
 *              and wall runs.
 *  - `body`  : legs and shoes living in world space at the player's feet,
 *              yaw-aligned only, so looking down shows your own legs running.
 *
 * Nothing here affects gameplay.
 */

import * as THREE from 'three';
import { PlayerState } from './PlayerState';
import { damp, lerp, clamp } from '../core/Util';

interface Pose {
  px: number; py: number; pz: number;
  rx: number; ry: number; rz: number;
}

/**
 * Poses are shoulder transforms in camera space; the arm itself points along
 * local -Z, so `rx = 0` is straight ahead and `rx = -PI/2` hangs straight
 * down. At the default FOV the hands only enter frame once the arm swings
 * above about -0.6 rad, which is what makes them appear and disappear with
 * the sprint cycle instead of sitting in the way.
 */
const idlePose: Pose = { px: 0.29, py: -0.19, pz: -0.22, rx: -1.45, ry: 0.20, rz: 0.10 };
const reachPose: Pose = { px: 0.29, py: -0.17, pz: -0.26, rx: -0.26, ry: 0.12, rz: 0.04 };
const mantlePose: Pose = { px: 0.26, py: -0.24, pz: -0.24, rx: 0.10, ry: 0.08, rz: 0.0 };
const wallPose: Pose = { px: 0.33, py: -0.20, pz: -0.22, rx: -0.50, ry: 0.95, rz: 0.0 };

export class PlayerBody {
  readonly arms = new THREE.Group();
  readonly body = new THREE.Group();

  private left = new THREE.Group();
  private right = new THREE.Group();
  private legL = new THREE.Group();
  private legR = new THREE.Group();
  private stride = 0;
  private cur: Pose[] = [{ ...idlePose }, { ...idlePose }];
  private visible = true;

  constructor() {
    const sleeve = new THREE.MeshStandardMaterial({ color: 0xd2d8de, roughness: 0.82, metalness: 0.0 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xe0ac92, roughness: 0.74, metalness: 0.0 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x3e454e, roughness: 0.85, metalness: 0.0 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0xe8382b, roughness: 0.5, metalness: 0.05 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.7 });

    // ---------- arms (view model) ----------
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const g = i === 0 ? this.left : this.right;

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.28), sleeve);
      upper.position.set(0, 0, -0.13);
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.088, 0.26), sleeve);
      fore.position.set(0, 0.004, -0.38);
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.094, 0.035), shoe);
      cuff.position.set(0, 0.004, -0.5);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.05, 0.13), skin);
      hand.position.set(0, 0.004, -0.56);
      for (const m of [upper, fore, cuff, hand]) {
        m.castShadow = false;
        m.receiveShadow = false;
        g.add(m);
      }
      g.scale.x = side;
      this.arms.add(g);
    }
    this.arms.renderOrder = 10;

    // ---------- legs (world space) ----------
    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.19, 0.2), pants);
    hips.position.set(0, 0.92, 0);
    this.body.add(hips);
    // There is deliberately no chest mesh: it would sit exactly where the eye
    // is and blank the screen the moment you looked down. Hips and legs are
    // all you can actually see of yourself, and they stay clear of the view.

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const g = i === 0 ? this.legL : this.legR;
      g.position.set(side * 0.12, 0.9, 0);

      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.16), pants);
      thigh.position.set(0, -0.23, 0);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.42, 0.14), pants);
      shin.position.set(0, -0.66, 0);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.3), shoe);
      foot.position.set(0, -0.86, -0.06);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.035, 0.305), soleMat);
      sole.position.set(0, -0.915, -0.06);
      for (const m of [thigh, shin, foot, sole]) {
        m.castShadow = true;
        g.add(m);
      }
      this.body.add(g);
    }
    hips.castShadow = true;
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.arms.visible = v;
    this.body.visible = v;
  }

  update(s: PlayerState, dt: number): void {
    if (!this.visible) return;

    // ---------- stride phase ----------
    const grounded = s.mode === 'ground';
    if (grounded && s.speed > 0.5) this.stride += (s.speed / 2.1) * Math.PI * dt * 2;
    else if (s.mode === 'wallrun') this.stride += 9 * dt;
    const swing = Math.sin(this.stride);
    const runBlend = clamp((s.speed - 2.2) / 8, 0, 1) * (grounded ? 1 : 0.35);

    // ---------- arm poses ----------
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const target: Pose = { ...idlePose };

      if (s.mode === 'vault') {
        Object.assign(target, reachPose);
      } else if (s.mode === 'mantle') {
        Object.assign(target, mantlePose);
      } else if (s.mode === 'wallrun' && side === s.wallSide) {
        Object.assign(target, wallPose);
      } else if (s.mode === 'slide') {
        target.px = 0.3;
        target.py = -0.2;
        target.pz = -0.1;
        target.rx = -0.75;
        target.ry = 0.5;
      } else {
        // running arm swing: the forward half of the cycle lifts the hand
        // into the bottom of the frame, the back half takes it out again
        const ph = swing * side;
        target.rx = lerp(idlePose.rx, -1.02 + ph * 0.48, runBlend);
        target.pz = idlePose.pz - 0.05 * runBlend;
        target.py = idlePose.py + 0.02 * runBlend;
        target.px = lerp(idlePose.px, 0.225, runBlend);
        target.ry = lerp(idlePose.ry, 0.1, runBlend);
      }

      const rate = s.mode === 'vault' || s.mode === 'mantle' ? 18 : 11;
      const c = this.cur[i];
      c.px = damp(c.px, target.px, rate, dt);
      c.py = damp(c.py, target.py, rate, dt);
      c.pz = damp(c.pz, target.pz, rate, dt);
      c.rx = damp(c.rx, target.rx, rate, dt);
      c.ry = damp(c.ry, target.ry, rate, dt);
      c.rz = damp(c.rz, target.rz, rate, dt);

      const g = i === 0 ? this.left : this.right;
      g.position.set(c.px * side, c.py, c.pz);
      g.rotation.set(c.rx, c.ry * side, c.rz * side);
    }

    // ---------- legs ----------
    this.body.position.set(s.position.x, s.position.y, s.position.z);
    this.body.rotation.y = s.yaw;
    const crouch = clamp(1 - (s.height - 0.95) / 0.87, 0, 1);
    this.body.scale.y = lerp(1, 0.56, crouch);

    let la = swing * 0.85 * runBlend;
    let ra = -swing * 0.85 * runBlend;
    if (s.mode === 'air') {
      la = damp(la, -0.35, 6, dt);
      ra = damp(ra, 0.5, 6, dt);
    } else if (s.mode === 'slide') {
      la = ra = -1.15;
    }
    this.legL.rotation.x = la;
    this.legR.rotation.x = ra;
  }
}
