/**
 * PlayerBody — very subtle first-person body feedback. Two low-poly arms
 * parented to the camera. They stay out of the way while running (a faint
 * swing at the bottom edge) and swing up into view during vaults / mantles and
 * reach toward the wall during a wall run. Purely cosmetic; never blocks sight.
 */

import * as THREE from 'three';
import { PlayerPhysics } from './PlayerPhysics';
import { GameState } from '../game/GameState';

export class PlayerBody {
  readonly group = new THREE.Group();
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private state: GameState;

  private vaultPose = 0; // 0 = resting, 1 = arms up/forward
  private swingPhase = 0;

  constructor(state: GameState) {
    this.state = state;
    this.group.renderOrder = 999;

    this.leftArm = this.makeArm();
    this.rightArm = this.makeArm();
    this.group.add(this.leftArm, this.rightArm);
    this.setRest();
  }

  private makeArm(): THREE.Group {
    const arm = new THREE.Group();
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0xf2f4f7,
      roughness: 0.8,
      metalness: 0.0,
    });
    const handMat = new THREE.MeshStandardMaterial({
      color: 0xdcae95,
      roughness: 0.85,
    });
    // Forearm
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.28, 4, 8), sleeveMat);
    forearm.rotation.x = Math.PI / 2;
    forearm.position.z = -0.17;
    arm.add(forearm);
    // Hand
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.045, 0.1), handMat);
    hand.position.set(0, 0, -0.36);
    arm.add(hand);
    arm.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).castShadow = false;
        (o as THREE.Mesh).receiveShadow = false;
        (o as THREE.Mesh).frustumCulled = false;
      }
    });
    return arm;
  }

  private setRest() {
    this.leftArm.position.set(-0.28, -0.52, -0.22);
    this.rightArm.position.set(0.28, -0.52, -0.22);
    this.leftArm.rotation.set(0.62, 0.28, 0);
    this.rightArm.rotation.set(0.62, -0.28, 0);
  }

  triggerVault() {
    this.vaultPose = 1;
  }

  update(p: PlayerPhysics, dt: number) {
    const speed = p.horizontalSpeed();
    const reduce = this.state.settings.reduceMotion ? 0.4 : 1;

    // Decay the vault pose back to rest.
    this.vaultPose = Math.max(0, this.vaultPose - dt * 3.5);

    // Running sway drives a gentle alternating swing at the view's bottom.
    if (p.onGround && speed > 1) {
      this.swingPhase += dt * (2 + speed * 0.55);
    }
    const sway = Math.sin(this.swingPhase) * 0.05 * Math.min(1, speed / 9) * reduce;

    // Resting / running pose
    const baseY = -0.52 - (p.sliding ? 0.06 : 0);
    this.leftArm.position.set(-0.28, baseY - sway, -0.22 + sway * 0.4);
    this.rightArm.position.set(0.28, baseY + sway, -0.22 - sway * 0.4);
    this.leftArm.rotation.set(0.62 - sway, 0.28, 0);
    this.rightArm.rotation.set(0.62 + sway, -0.28, 0);

    // Wall-run: reach the near hand toward the wall.
    if (p.wallRunning) {
      const arm = p.wallSide > 0 ? this.rightArm : this.leftArm;
      arm.position.set(p.wallSide * 0.3, -0.18, -0.34);
      arm.rotation.set(0.1, -p.wallSide * 0.7, 0);
    }

    // Vault pose: both hands swing forward and up into view.
    if (this.vaultPose > 0.01) {
      const t = this.vaultPose;
      this.leftArm.position.lerp(new THREE.Vector3(-0.2, -0.12, -0.5), t);
      this.rightArm.position.lerp(new THREE.Vector3(0.2, -0.12, -0.5), t);
      this.leftArm.rotation.x = 0.55 - t * 0.9;
      this.rightArm.rotation.x = 0.55 - t * 0.9;
    }
  }
}
