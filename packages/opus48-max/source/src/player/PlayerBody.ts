import * as THREE from 'three';
import { COLORS } from '../config';
import type { PlayerMode } from './Player';

export interface BodyState {
  speed: number;
  grounded: boolean;
  sprinting: boolean;
  mode: PlayerMode;
  armReach: number; // 0..1 vault/mantle reach
  wallSide: number; // -1,0,1
}

/**
 * Minimal stylised first-person arms. They stay low and out of the way,
 * rising into view only during sprinting, vaulting/mantling and wall-running
 * so they add feedback without obscuring the player's sightline.
 */
export class PlayerBody {
  readonly group = new THREE.Group();
  private leftArm = new THREE.Group();
  private rightArm = new THREE.Group();
  private phase = 0;
  private sleeveMat: THREE.MeshStandardMaterial;
  private gloveMat: THREE.MeshStandardMaterial;

  // smoothed drivers
  private sprintAmt = 0;
  private reachAmt = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    this.sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf0f2f5, roughness: 0.85 });
    this.gloveMat = new THREE.MeshStandardMaterial({ color: COLORS.RED_DARK, roughness: 0.6 });

    this.buildArm(this.leftArm, -1);
    this.buildArm(this.rightArm, 1);
    this.group.add(this.leftArm, this.rightArm);

    // Render arms slightly after the world; keep them from casting shadows.
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
    camera.add(this.group);
  }

  private buildArm(arm: THREE.Group, side: number): void {
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.34, 4, 8), this.sleeveMat);
    forearm.rotation.x = Math.PI / 2;
    forearm.position.z = -0.2;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.12), this.gloveMat);
    hand.position.z = -0.4;
    arm.add(forearm, hand);
    // base rest pose: tucked at the lower corners of the view
    arm.position.set(side * 0.26, -0.42, -0.32);
    arm.rotation.set(-0.5, side * 0.12, side * -0.15);
  }

  update(dt: number, s: BodyState): void {
    const targetSprint = s.grounded && s.sprinting && s.mode !== 'slide' ? 1 : 0;
    this.sprintAmt = THREE.MathUtils.damp(this.sprintAmt, targetSprint, 8, dt);
    this.reachAmt = THREE.MathUtils.damp(this.reachAmt, s.armReach, 16, dt);

    if (s.grounded && s.speed > 1) this.phase += s.speed * dt * 1.9;

    const pump = Math.sin(this.phase);

    // Left/right base poses with running pump (arms alternate).
    this.poseArm(this.leftArm, -1, pump, s);
    this.poseArm(this.rightArm, 1, -pump, s);
  }

  private poseArm(arm: THREE.Group, side: number, pump: number, s: BodyState): void {
    const sp = this.sprintAmt;
    // rest — kept low at the edge of view so arms never block the sightline
    let px = side * 0.28;
    let py = -0.5 - sp * 0.015;
    let pz = -0.3 + sp * 0.05;
    let rx = -0.72 - sp * 0.08 + pump * sp * 0.12;
    let ry = side * 0.12;
    let rz = side * -0.15;

    // vault / mantle reach: both arms stretch up and forward
    const r = this.reachAmt;
    if (r > 0.001) {
      py = THREE.MathUtils.lerp(py, -0.12, r);
      pz = THREE.MathUtils.lerp(pz, -0.52, r);
      rx = THREE.MathUtils.lerp(rx, -1.15, r);
      rz = THREE.MathUtils.lerp(rz, side * -0.05, r);
    }

    // wall-run: the wall-side arm reaches outward toward the wall
    if (s.wallSide === side && s.mode === 'wallrun') {
      px = THREE.MathUtils.lerp(px, side * 0.34, 0.7);
      py = THREE.MathUtils.lerp(py, -0.18, 0.7);
      rz = THREE.MathUtils.lerp(rz, side * 0.6, 0.7);
      rx = THREE.MathUtils.lerp(rx, -0.3, 0.7);
    }

    arm.position.set(px, py, pz);
    arm.rotation.set(rx, ry, rz);
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    this.sleeveMat.dispose();
    this.gloveMat.dispose();
  }
}
