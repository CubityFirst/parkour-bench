import * as THREE from 'three';
import { MoveState } from './ParkourSystem';
import { MOVEMENT } from './MovementConfig';

export interface PlayerBodyState {
  grounded: boolean;
  horizontalSpeed: number;
  state: MoveState;
  scriptedType: 'vault' | 'mantle' | null;
  scriptedProgress: number | null;
  cameraYaw: number;
  cameraPitch: number;
  bodyPosition: THREE.Vector3;
  bodyHeight: number;
}

/**
 * Low-poly first-person body: arms ride with the camera (view-model), legs/torso sit in
 * world space under the player so they read correctly when the camera looks down, without
 * ever crossing into the camera's near view where they'd obstruct play.
 */
export class PlayerBody {
  readonly armsGroup = new THREE.Group();
  readonly legsGroup = new THREE.Group();

  private readonly leftArm: THREE.Mesh;
  private readonly rightArm: THREE.Mesh;
  private readonly leftLeg: THREE.Mesh;
  private readonly rightLeg: THREE.Mesh;
  private bobTime = 0;

  constructor() {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.85 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0xd9a98c, roughness: 0.8 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.9 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xd4291f, roughness: 0.6 });

    const armGeo = new THREE.BoxGeometry(0.1, 0.1, 0.4);
    const handGeo = new THREE.BoxGeometry(0.1, 0.1, 0.12);

    this.leftArm = new THREE.Mesh(armGeo, sleeveMat);
    this.leftArm.position.set(-0.2, -0.24, -0.32);
    this.leftArm.rotation.x = 0.35;
    const leftHand = new THREE.Mesh(handGeo, gloveMat);
    leftHand.position.set(0, 0, -0.26);
    this.leftArm.add(leftHand);

    this.rightArm = new THREE.Mesh(armGeo, sleeveMat);
    this.rightArm.position.set(0.2, -0.24, -0.32);
    this.rightArm.rotation.x = 0.35;
    const rightHand = new THREE.Mesh(handGeo, gloveMat);
    rightHand.position.set(0, 0, -0.26);
    this.rightArm.add(rightHand);

    this.armsGroup.add(this.leftArm, this.rightArm);
    this.armsGroup.traverse((obj) => {
      obj.frustumCulled = false;
      if (obj instanceof THREE.Mesh) obj.castShadow = false;
    });

    const legGeo = new THREE.BoxGeometry(0.16, 0.55, 0.16);
    const shoeGeo = new THREE.BoxGeometry(0.17, 0.08, 0.24);

    this.leftLeg = new THREE.Mesh(legGeo, legMat);
    this.leftLeg.position.set(-0.13, -0.28, 0);
    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(0, -0.3, 0.05);
    this.leftLeg.add(leftShoe);

    this.rightLeg = new THREE.Mesh(legGeo, legMat);
    this.rightLeg.position.set(0.13, -0.28, 0);
    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0, -0.3, 0.05);
    this.rightLeg.add(rightShoe);

    this.legsGroup.add(this.leftLeg, this.rightLeg);
    this.legsGroup.castShadow = true;
    this.legsGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.castShadow = true;
    });
  }

  update(dt: number, state: PlayerBodyState): void {
    const speedFactor = Math.min(1, state.horizontalSpeed / MOVEMENT.sprintSpeed);

    this.legsGroup.position.set(state.bodyPosition.x, state.bodyPosition.y, state.bodyPosition.z);
    this.legsGroup.rotation.y = state.cameraYaw;

    if (state.grounded && state.horizontalSpeed > 0.3) {
      this.bobTime += dt * (5 + speedFactor * 5);
    }
    const stride = state.grounded ? Math.sin(this.bobTime) * speedFactor * 0.4 : 0;
    this.leftLeg.rotation.x = stride;
    this.rightLeg.rotation.x = -stride;

    let armSwingL = Math.sin(this.bobTime) * speedFactor * 0.25;
    let armSwingR = -Math.sin(this.bobTime) * speedFactor * 0.25;
    let liftL = 0;
    let liftR = 0;

    if (state.scriptedType && state.scriptedProgress !== null) {
      const hump = Math.sin(Math.PI * state.scriptedProgress);
      liftL = hump * 0.7;
      liftR = hump * 0.7;
      armSwingL = -hump * 0.5;
      armSwingR = -hump * 0.5;
    } else if (state.state === 'wallrun') {
      liftL = 0.15;
      liftR = 0.15;
    }

    this.leftArm.rotation.x = 0.35 + armSwingL - liftL;
    this.rightArm.rotation.x = 0.35 + armSwingR - liftR;
  }
}
