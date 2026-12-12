import * as THREE from 'three';
import { PlayerController } from './PlayerController';
import { damp } from './PlayerPhysics';

/**
 * Minimal stylized arms/hands parented to the camera: swing while sprinting,
 * reach forward on vaults and mantles, tuck while sliding, lean on wall runs.
 * Kept low and to the sides so they never block the view.
 */
export class PlayerBody {
  readonly group = new THREE.Group();
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private phase = 0;

  // smoothed pose parameters
  private swing = 0;
  private raise = 0;
  private tuck = 0;
  private lean = 0;

  constructor() {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.8 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.7 });
    const sleeveGeo = new THREE.BoxGeometry(0.07, 0.07, 0.24);
    const gloveGeo = new THREE.BoxGeometry(0.075, 0.075, 0.11);

    this.leftArm = this.makeArm(sleeveGeo, gloveGeo, sleeveMat, gloveMat, -1);
    this.rightArm = this.makeArm(sleeveGeo, gloveGeo, sleeveMat, gloveMat, 1);
    this.group.add(this.leftArm, this.rightArm);
    this.group.renderOrder = 5;
  }

  private makeArm(
    sleeveGeo: THREE.BoxGeometry,
    gloveGeo: THREE.BoxGeometry,
    sleeveMat: THREE.Material,
    gloveMat: THREE.Material,
    side: number
  ): THREE.Group {
    const arm = new THREE.Group();
    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.position.set(0, 0, -0.09);
    const glove = new THREE.Mesh(gloveGeo, gloveMat);
    glove.position.set(0, 0, -0.25);
    arm.add(sleeve, glove);
    arm.position.set(side * 0.34, -0.38, -0.3);
    arm.rotation.set(-0.42, side * 0.1, side * -0.06);
    return arm;
  }

  update(dt: number, player: PlayerController, bobPhase: number): void {
    this.phase = bobPhase;
    const speedFactor = Math.min(1, player.speed / 9.6);

    // pose targets per state
    let swingTarget = player.grounded && player.mode !== 'slide' ? speedFactor : 0;
    let raiseTarget = 0;
    let tuckTarget = 0;
    let leanTarget = 0;
    if (player.mode === 'slide') tuckTarget = 1;
    if (player.mode === 'vault' || player.mode === 'ledge') raiseTarget = 1;
    if (player.mode === 'wallrun') {
      leanTarget = player.wallSide;
      swingTarget = 0.4;
    }
    this.swing = damp(this.swing, swingTarget, 8, dt);
    this.raise = damp(this.raise, raiseTarget, 14, dt);
    this.tuck = damp(this.tuck, tuckTarget, 12, dt);
    this.lean = damp(this.lean, leanTarget, 10, dt);

    const s = Math.sin(this.phase) * 0.55 * this.swing;
    const c = Math.cos(this.phase) * 0.55 * this.swing;

    this.poseArm(this.leftArm, -1, s, c);
    this.poseArm(this.rightArm, 1, -s, -c);

    this.group.rotation.z = this.lean * 0.16;
    this.group.position.y = -this.tuck * 0.12 + this.raise * 0.04;
  }

  private poseArm(arm: THREE.Group, side: number, swingX: number, swingY: number): void {
    const baseX = -0.42 - this.raise * 1.0 - this.tuck * 0.3 + swingX * 0.8;
    const baseY = side * 0.1 + swingY * 0.3 + this.lean * side * -0.12;
    const baseZ = side * -0.06 + this.lean * 0.1;
    arm.rotation.set(baseX, baseY, baseZ);
    arm.position.set(
      side * (0.34 - this.raise * 0.1),
      -0.38 + this.raise * 0.08 - this.tuck * 0.05,
      -0.3 - this.raise * 0.14
    );
  }
}
