import * as THREE from 'three';
import { PlayerController } from './PlayerController';
import { PHYS } from './PlayerPhysics';

/**
 * Stylised first-person body: white sleeves with red gloves that swing while
 * sprinting and reach forward during vaults, plus legs/shoes visible when
 * looking down. Kept at the bottom corners of the view so they never block
 * the crosshair.
 */
export class BodyView {
  readonly group = new THREE.Group();
  private armL = new THREE.Group();
  private armR = new THREE.Group();
  private legs = new THREE.Group();
  private visibility = 0;

  constructor() {
    const cloth = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.85 });
    const glove = new THREE.MeshStandardMaterial({ color: 0xd92b26, roughness: 0.6 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0xc9201c, roughness: 0.55 });

    const sleeveGeo = new THREE.BoxGeometry(0.11, 0.11, 0.36);
    const gloveGeo = new THREE.BoxGeometry(0.1, 0.09, 0.16);
    for (const [arm, side] of [
      [this.armL, -1],
      [this.armR, 1],
    ] as const) {
      const sleeve = new THREE.Mesh(sleeveGeo, cloth);
      sleeve.position.set(0, 0, -0.22);
      const hand = new THREE.Mesh(gloveGeo, glove);
      hand.position.set(0, -0.005, -0.46);
      arm.add(sleeve, hand);
      arm.position.set(side * 0.32, -0.42, -0.35);
      arm.rotation.set(0.18, -side * 0.22, side * 0.06);
      this.group.add(arm);
    }

    const legGeo = new THREE.BoxGeometry(0.13, 0.52, 0.16);
    const shoeGeo = new THREE.BoxGeometry(0.13, 0.1, 0.28);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, cloth);
      leg.position.set(side * 0.14, -0.26, 0);
      const foot = new THREE.Mesh(shoeGeo, shoe);
      foot.position.set(side * 0.14, -0.55, -0.06);
      this.legs.add(leg, foot);
    }
    this.legs.position.set(0, -0.5, -0.22);
    this.group.add(this.legs);

    this.group.traverse((o) => {
      o.frustumCulled = false;
      if (o instanceof THREE.Mesh) o.castShadow = false;
    });
    this.group.visible = false;
  }

  /** Diagnostics for the headless harness. */
  debugInfo(): Record<string, unknown> {
    return {
      groupVisible: this.group.visible,
      armL: this.armL.visible,
      armR: this.armR.visible,
      legs: this.legs.visible,
      visibility: this.visibility,
      parentType: this.group.parent?.type ?? null,
      armWorldZ: this.armL.getWorldPosition(new THREE.Vector3()).z,
    };
  }

  update(dt: number, player: PlayerController, bobPhase: number, active: boolean): void {
    this.group.visible = active;
    if (!active) return;

    const sprinting = player.onGround && player.speed > PHYS.walkSpeed + 0.8;
    const moving = player.state === 'vault' || player.state === 'mantle' || player.state === 'wallrun';
    const target = player.state === 'slide' ? 0 : sprinting || moving ? 1 : 0;
    this.visibility += (target - this.visibility) * Math.min(1, 8 * dt);
    const v = this.visibility;

    const swing = Math.sin(bobPhase) * 0.3 * v * (sprinting ? 1 : 0.3);
    const reach = player.state === 'vault' || player.state === 'mantle' ? Math.sin(Math.PI * player.animProgress) : 0;

    for (const [arm, side] of [
      [this.armL, -1],
      [this.armR, 1],
    ] as const) {
      arm.position.y = -0.42 - (1 - v) * 0.3 + reach * 0.16;
      arm.position.z = -0.35 - reach * 0.16;
      arm.rotation.x = 0.18 + swing * side - reach * 0.85;
      arm.visible = v > 0.05;
    }

    // Legs hang world-vertical; only visible when looking down.
    this.legs.visible = player.pitch < -0.42;
    this.legs.rotation.x = -player.pitch + (player.onGround ? Math.sin(bobPhase) * 0.12 : 0.45);
  }
}
