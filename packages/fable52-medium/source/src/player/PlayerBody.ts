import * as THREE from 'three';
import type { PlayerController } from './PlayerController.ts';

/**
 * Minimal first-person body: two arms parented to the camera and a pair of legs
 * that are only shown when looking down. Everything stays near the bottom edge of the view.
 */
export class PlayerBody {
  private arms: THREE.Group[] = [];
  private legs = new THREE.Group();
  private feet: THREE.Group[] = [];
  private armLift = 0;
  private reach = 0;
  private wallLift = 0;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  constructor(camera: THREE.Camera, scene: THREE.Scene) {
    const sleeve = new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.8 });
    const glove = new THREE.MeshStandardMaterial({ color: 0xd8121d, roughness: 0.55 });
    const trouser = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.8 });
    this.materials.push(sleeve, glove, trouser);

    const armGeo = new THREE.BoxGeometry(0.07, 0.07, 0.4);
    const handGeo = new THREE.BoxGeometry(0.08, 0.065, 0.11);
    const legGeo = new THREE.BoxGeometry(0.15, 0.8, 0.17);
    const shoeGeo = new THREE.BoxGeometry(0.14, 0.11, 0.3);
    this.geometries.push(armGeo, handGeo, legGeo, shoeGeo);

    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      const fore = new THREE.Mesh(armGeo, sleeve);
      fore.position.z = -0.2;
      const hand = new THREE.Mesh(handGeo, glove);
      hand.position.z = -0.45;
      arm.add(fore, hand);
      arm.userData.side = side;
      arm.visible = false;
      camera.add(arm);
      this.arms.push(arm);

      const foot = new THREE.Group();
      const leg = new THREE.Mesh(legGeo, trouser);
      leg.position.y = 0.5;
      const shoe = new THREE.Mesh(shoeGeo, glove);
      shoe.position.set(0, 0.055, -0.07);
      foot.add(leg, shoe);
      foot.position.x = side * 0.13;
      this.legs.add(foot);
      this.feet.push(foot);
    }
    this.legs.visible = false;
    scene.add(this.legs);
  }

  hide(): void {
    this.legs.visible = false;
    for (const arm of this.arms) arm.visible = false;
  }

  update(dt: number, player: PlayerController, camera: THREE.Camera, bobPhase: number, sprinting: boolean): void {
    const k = (rate: number): number => 1 - Math.exp(-rate * dt);
    const climbing = player.state === 'climb';
    const pumping = sprinting && (player.state === 'ground' || player.state === 'air') && player.horizontalSpeed > 7;

    this.armLift += ((pumping ? 1 : 0) - this.armLift) * k(7);
    this.reach += ((climbing ? 1 : 0) - this.reach) * k(climbing ? 16 : 9);
    this.wallLift += ((player.state === 'wallrun' ? 1 : 0) - this.wallLift) * k(9);

    for (const arm of this.arms) {
      const side = arm.userData.side as number;
      const swing = Math.sin(bobPhase + (side > 0 ? 0 : Math.PI));
      const onWallSide = player.wallSide === side ? this.wallLift : 0;
      // Rest pose is below the bottom of the screen; moves raise the arms into view.
      const show = Math.max(this.armLift * 0.75, this.reach, onWallSide);
      arm.visible = show > 0.03;
      if (!arm.visible) continue;
      const y = -0.7 + this.armLift * (0.13 + swing * 0.05) + this.reach * 0.36 + onWallSide * 0.36;
      const z = -0.22 - this.armLift * swing * 0.08 - this.reach * 0.2 - onWallSide * 0.08;
      const x = side * (0.42 - this.reach * 0.18 + onWallSide * 0.06);
      arm.position.set(x, y, z);
      arm.rotation.set(
        0.22 + this.armLift * swing * 0.3 - this.reach * 0.45 + onWallSide * 0.3,
        -side * (0.1 + this.reach * 0.14 - onWallSide * 0.5),
        -side * onWallSide * 0.5,
      );
    }

    // Legs: only when looking well down, so they never block the view ahead.
    const lookingDown = player.pitch < -0.7;
    this.legs.visible = lookingDown && !climbing;
    if (this.legs.visible) {
      const forwardX = -Math.sin(player.yaw);
      const forwardZ = -Math.cos(player.yaw);
      const sliding = player.state === 'slide';
      const back = sliding ? -0.25 : 0.02;
      this.legs.position.set(camera.position.x - forwardX * back, player.y, camera.position.z - forwardZ * back);
      this.legs.rotation.set(sliding ? 1.2 : 0, player.yaw, 0);
      const stride = player.state === 'ground' ? Math.min(1, player.horizontalSpeed / 9) : 0;
      this.feet.forEach((foot, i) => {
        const s = Math.sin(bobPhase + (i === 0 ? 0 : Math.PI));
        foot.position.z = -s * 0.32 * stride;
        foot.position.y = Math.max(0, -s) * 0.1 * stride + (player.state === 'air' || player.state === 'wallrun' ? 0.12 * (i === 0 ? 1 : 0.3) : 0);
        foot.rotation.x = s * 0.35 * stride;
      });
    }
  }

  dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
