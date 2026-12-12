import * as THREE from 'three';
import { PlayerState } from './PlayerController';

// Simple low-poly hands that live in view space, parented to the camera.
export class Hands {
  group = new THREE.Group();
  private leftHand: THREE.Mesh;
  private rightHand: THREE.Mesh;
  private swing = 0;

  constructor() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xf2f0ea });
    const sleeve = new THREE.MeshLambertMaterial({ color: 0xe6ebee });
    const makeArm = (side: number) => {
      const arm = new THREE.Group();
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.42), sleeve);
      forearm.position.set(side * 0.2, -0.25, -0.26);
      forearm.rotation.y = -side * 0.2;
      forearm.castShadow = false;
      arm.add(forearm);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.14), mat);
      hand.position.set(side * 0.22, -0.3, -0.5);
      hand.rotation.y = -side * 0.2;
      hand.castShadow = false;
      arm.add(hand);
      this.group.add(arm);
      return hand;
    };
    this.leftHand = makeArm(-1);
    this.rightHand = makeArm(1);
    this.group.name = 'player-hands';
  }

  attachTo(camera: THREE.Camera) {
    camera.add(this.group);
  }

  update(state: PlayerState, dt: number) {
    const sprintT = Math.min(1, state.speed / 11);
    const freq = 5 + sprintT * 4;
    this.swing += freq * dt;
    const amt = (state.grounded ? sprintT : 0.2) * 0.12;
    const slideHide = state.sliding ? 1 : 0;
    const vaultShow = state.mantling ? 1 : 0;

    // Base positions.
    this.leftHand.position.set(-0.22, -0.3 + Math.sin(this.swing) * amt, -0.5 + Math.cos(this.swing) * amt * 0.5);
    this.rightHand.position.set(0.22, -0.3 + Math.sin(this.swing + Math.PI) * amt, -0.5 + Math.cos(this.swing + Math.PI) * amt * 0.5);

    // Hide during slide; push out during vault/mantle to suggest a reach.
    const hideY = slideHide * -0.4;
    const vaultY = vaultShow * 0.2;
    this.leftHand.position.y += hideY + vaultY;
    this.rightHand.position.y += hideY + vaultY;
    const scale = state.sliding ? 0.0 : 1.0;
    this.group.scale.setScalar(THREE.MathUtils.damp(this.group.scale.x, scale, 10, dt));
  }
}
