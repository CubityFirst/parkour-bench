import * as THREE from 'three';
import { PlayerState, SPRINT_SPEED } from './PlayerPhysics';

/**
 * Low-poly first-person arms & legs for subtle Mirror's Edge-style movement feedback.
 * Attached to the camera so they never clip awkwardly or obstruct vision.
 */
export class PlayerBody {
  public group = new THREE.Group();
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private slideLeg: THREE.Group;
  private swingPhase = 0;

  constructor() {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.75 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0xe21c1c, roughness: 0.45 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xd91a1a, roughness: 0.5 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.8 });

    const makeArm = () => {
      const arm = new THREE.Group();
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.34), sleeveMat);
      forearm.position.set(0, 0, -0.17);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.068, 0.11), gloveMat);
      hand.position.set(0, 0, -0.37);
      arm.add(forearm, hand);
      return arm;
    };

    this.leftArm = makeArm();
    this.rightArm = makeArm();
    this.leftArm.position.set(-0.34, -0.34, -0.18);
    this.rightArm.position.set(0.34, -0.34, -0.18);

    // Stylized leg/shoe visible during slides (inspired by reference image 1)
    this.slideLeg = new THREE.Group();
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.55), sleeveMat);
    shin.position.set(0, 0, -0.28);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.22), shoeMat);
    shoe.position.set(0, 0.04, -0.62);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.23), darkMat);
    sole.position.set(0, -0.05, -0.62);
    this.slideLeg.add(shin, shoe, sole);
    this.slideLeg.position.set(-0.14, -0.42, -0.15);
    this.slideLeg.visible = false;

    this.group.add(this.leftArm, this.rightArm, this.slideLeg);
  }

  public update(state: PlayerState, dt: number): void {
    const sprinting = state.grounded && !state.sliding && state.horizontalSpeed > 7.2;

    if (state.vaulting || state.mantling) {
      // Arms reach forward briefly to vault/mantle
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      this.leftArm.position.lerp(new THREE.Vector3(-0.24, -0.18, -0.24), Math.min(1, 18 * dt));
      this.rightArm.position.lerp(new THREE.Vector3(0.24, -0.18, -0.24), Math.min(1, 18 * dt));
      this.leftArm.rotation.set(-0.25, 0.2, 0);
      this.rightArm.rotation.set(-0.25, -0.2, 0);
    } else if (sprinting) {
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      const speedRatio = Math.min(1.2, state.horizontalSpeed / SPRINT_SPEED);
      this.swingPhase += dt * (11.5 * speedRatio);
      const s = Math.sin(this.swingPhase);

      this.leftArm.position.lerp(
        new THREE.Vector3(-0.34, -0.34 + Math.max(0, s) * 0.1, -0.15 - s * 0.12),
        Math.min(1, 16 * dt)
      );
      this.rightArm.position.lerp(
        new THREE.Vector3(0.34, -0.34 + Math.max(0, -s) * 0.1, -0.15 + s * 0.12),
        Math.min(1, 16 * dt)
      );
      this.leftArm.rotation.set(0.18 + s * 0.25, -0.15, 0);
      this.rightArm.rotation.set(0.18 - s * 0.25, 0.15, 0);
    } else {
      // Tuck arms away cleanly when idle/walking
      this.leftArm.position.lerp(new THREE.Vector3(-0.38, -0.58, -0.12), Math.min(1, 10 * dt));
      this.rightArm.position.lerp(new THREE.Vector3(0.38, -0.58, -0.12), Math.min(1, 10 * dt));
      this.leftArm.visible = this.leftArm.position.y > -0.54;
      this.rightArm.visible = this.rightArm.position.y > -0.54;
    }

    // Show outstretched leg during slides
    if (state.sliding) {
      this.slideLeg.visible = true;
      this.slideLeg.position.lerp(new THREE.Vector3(-0.14, -0.32, -0.28), Math.min(1, 14 * dt));
      this.slideLeg.rotation.set(0.18, -0.12, 0.08);
    } else {
      this.slideLeg.position.lerp(new THREE.Vector3(-0.14, -0.68, -0.05), Math.min(1, 14 * dt));
      this.slideLeg.visible = this.slideLeg.position.y > -0.6;
    }
  }
}
