/**
 * Low-poly first-person body.
 *
 * Arms are parented to the camera and drawn on top of the scene (the usual
 * view-model trick) so they never clip into walls. Legs live in world space at
 * the player's feet, which means they are only visible when looking down — and
 * they cast a real shadow onto the rooftop.
 */

import * as THREE from 'three';
import { PlayerController, MoveState, MOVE } from './PlayerController';
import { clamp, damp } from '../core/MathUtils';

// Kept deliberately darker than the architecture: the arms sit right against
// the near plane, so bright materials there bloom across the whole frame.
const SLEEVE = 0xbcc6d2;
const GLOVE = 0x363c45;
const DARK = 0x2b3038;
const RED = 0xb81818;

function limb(w: number, h: number, d: number, color: number, depthTest: boolean): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(0, 0, -d / 2); // pivot at the joint
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.85, metalness: 0.0, depthTest, depthWrite: depthTest,
    envMapIntensity: depthTest ? 0.3 : 0.08,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = depthTest ? 0 : 999;
  return mesh;
}

class Arm {
  readonly root = new THREE.Group();
  private readonly elbow = new THREE.Group();
  private readonly materials: THREE.Material[] = [];

  constructor(readonly sign: number) {
    const upper = limb(0.082, 0.082, 0.26, SLEEVE, false);
    const fore = limb(0.072, 0.072, 0.24, SLEEVE, false);
    const hand = limb(0.078, 0.058, 0.11, GLOVE, false);
    const band = limb(0.085, 0.085, 0.035, RED, false);
    band.position.z = -0.235;

    this.elbow.position.z = -0.26;
    this.elbow.add(fore);
    fore.add(hand);
    hand.position.z = -0.24;

    this.root.add(upper, band, this.elbow);
    for (const m of [upper, fore, hand, band]) this.materials.push(m.material as THREE.Material);
  }

  /** `bend` 0 = straight, 1 = fully folded. */
  pose(pitch: number, yaw: number, bend: number): void {
    this.root.rotation.x = pitch;
    this.root.rotation.y = yaw;
    this.elbow.rotation.x = bend;
  }

  dispose(): void {
    this.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
    });
    for (const m of this.materials) m.dispose();
  }
}

class Leg {
  readonly root = new THREE.Group();
  private readonly knee = new THREE.Group();
  private readonly meshes: THREE.Mesh[] = [];

  constructor() {
    const thigh = limb(0.15, 0.16, 0.46, DARK, true);
    const shin = limb(0.13, 0.13, 0.44, DARK, true);
    const shoe = limb(0.15, 0.1, 0.26, 0xf0f2f5, true);
    const stripe = limb(0.155, 0.04, 0.2, RED, true);
    stripe.position.set(0, -0.03, -0.04);

    thigh.rotation.x = -Math.PI / 2;     // -Z becomes -Y: hangs downwards
    this.knee.position.y = -0.46;
    this.knee.add(shin);
    shin.rotation.x = -Math.PI / 2;
    shin.add(shoe);
    shoe.position.set(0, -0.02, -0.46);
    shoe.rotation.x = Math.PI / 2;       // cancels the shin: the foot points forward
    shoe.add(stripe);

    this.root.add(thigh, this.knee);
    this.meshes.push(thigh, shin, shoe, stripe);
    for (const m of this.meshes) { m.castShadow = true; m.receiveShadow = false; }
  }

  pose(hip: number, knee: number): void {
    this.root.rotation.x = hip;
    this.knee.rotation.x = knee;
  }

  dispose(): void {
    for (const m of this.meshes) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  }
}

export class PlayerBody {
  private readonly armRoot = new THREE.Group();
  private readonly legRoot = new THREE.Group();
  private readonly left = new Arm(-1);
  private readonly right = new Arm(1);
  private readonly legL = new Leg();
  private readonly legR = new Leg();
  private phase = 0;
  private swing = 0;
  private reach = 0;
  private wallReach = 0;
  private readonly eye = new THREE.Vector3();

  constructor(
    private readonly player: PlayerController,
    camera: THREE.Camera,
    scene: THREE.Scene,
  ) {
    this.left.root.position.set(-0.33, -0.27, 0.04);
    this.right.root.position.set(0.33, -0.27, 0.04);
    this.armRoot.add(this.left.root, this.right.root);
    camera.add(this.armRoot);

    this.legL.root.position.set(-0.13, 0, 0);
    this.legR.root.position.set(0.13, 0, 0);
    this.legRoot.add(this.legL.root, this.legR.root);
    scene.add(this.legRoot);
  }

  update(dt: number, alpha: number): void {
    const p = this.player;
    const running = p.grounded && p.speed > 1.4 && p.state !== MoveState.Slide;
    const speedN = clamp(p.speed / MOVE.sprintSpeed, 0, 1.2);

    if (running) this.phase += dt * (5.4 + speedN * 5.0);
    this.swing = damp(this.swing, running ? 0.35 + speedN * 0.75 : 0.12, 8, dt);

    // Reach forward during vaults / mantles, and towards the wall when running one.
    const scripted = p.state === MoveState.Vault || p.state === MoveState.Mantle;
    this.reach = damp(this.reach, scripted ? 1 : 0, scripted ? 22 : 8, dt);
    this.wallReach = damp(this.wallReach, p.state === MoveState.WallRun ? 1 : 0, 12, dt);

    const s = Math.sin(this.phase);
    const airborne = !p.grounded && p.state === MoveState.Air;
    const fall = clamp(-p.velocity.y / 16, 0, 1);

    // ---- arms ------------------------------------------------------------
    const base = -0.3 - speedN * 0.12;
    for (const arm of [this.left, this.right]) {
      const dir = arm.sign;
      let pitch = base + s * dir * 0.45 * this.swing;
      let yaw = dir * (0.26 - speedN * 0.07);
      let bend = 0.45 + s * dir * 0.22 * this.swing + speedN * 0.2;

      if (airborne) {
        pitch += fall * 0.5;
        bend += fall * 0.35;
      }
      if (p.state === MoveState.Slide) {
        pitch += 0.55;
        bend += 0.5;
      }
      // Vault / mantle: both hands punch forward and down.
      pitch = THREE.MathUtils.lerp(pitch, -0.5, this.reach);
      bend = THREE.MathUtils.lerp(bend, 0.3, this.reach);
      yaw = THREE.MathUtils.lerp(yaw, dir * 0.1, this.reach);
      // Wall run: the inside arm swings out towards the wall.
      if (this.wallReach > 0.01 && dir === Math.sign(p.wallSide || 1)) {
        pitch = THREE.MathUtils.lerp(pitch, -0.25, this.wallReach);
        yaw = THREE.MathUtils.lerp(yaw, dir * 1.0, this.wallReach);
        bend = THREE.MathUtils.lerp(bend, 0.35, this.wallReach);
      }
      arm.pose(pitch, yaw, bend);
    }
    this.armRoot.position.y = -0.02 - this.reach * 0.06;

    // ---- legs ------------------------------------------------------------
    p.getEyePosition(alpha, this.eye);
    this.legRoot.position.set(this.eye.x, this.eye.y - p.eyeHeight + (p.crouching ? 0.36 : 0.92), this.eye.z);
    this.legRoot.rotation.y = p.yaw;
    const legSwing = this.swing * 0.9;
    const crouch = p.crouching || p.state === MoveState.Slide ? 1 : 0;
    this.legL.pose(-s * legSwing + crouch * 0.9, -Math.max(0, s) * legSwing * 0.9 - crouch * 1.3);
    this.legR.pose(s * legSwing + crouch * 0.9, -Math.max(0, -s) * legSwing * 0.9 - crouch * 1.3);
    this.legRoot.visible = p.state !== MoveState.Mantle;
  }

  setVisible(v: boolean): void {
    this.armRoot.visible = v;
    this.legRoot.visible = v;
  }

  dispose(): void {
    this.left.dispose();
    this.right.dispose();
    this.legL.dispose();
    this.legR.dispose();
    this.armRoot.removeFromParent();
    this.legRoot.removeFromParent();
  }
}
