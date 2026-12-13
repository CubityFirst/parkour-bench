/* ============================================================================
   PlayerBody — minimal first-person arms for physical feedback. Parented to the
   camera so they track the view. Deliberately subtle and kept to the lower
   corners so they never obstruct the crosshair.
   ========================================================================== */

import * as THREE from 'three';

export class PlayerBody {
  readonly group = new THREE.Group();
  private left = new THREE.Group();
  private right = new THREE.Group();
  private sleeve: THREE.MeshStandardMaterial;
  private skin: THREE.MeshStandardMaterial;
  private geos: THREE.BufferGeometry[] = [];
  private swing = 0;

  constructor() {
    this.sleeve = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.8 });
    this.skin = new THREE.MeshStandardMaterial({ color: 0xe3ad83, roughness: 0.7 });

    this.left.add(this.buildArm());
    this.right.add(this.buildArm());

    // base resting poses: forearms reaching forward from the lower corners
    this.left.position.set(-0.2, -0.34, -0.22);
    this.left.rotation.set(0.12, 0.24, 0.05);
    this.right.position.set(0.2, -0.34, -0.22);
    this.right.rotation.set(0.12, -0.24, -0.05);

    this.group.add(this.left, this.right);
    this.group.renderOrder = 10;
  }

  private buildArm(): THREE.Group {
    const g = new THREE.Group();
    const forearmGeo = new THREE.CapsuleGeometry(0.05, 0.3, 4, 8);
    const handGeo = new THREE.BoxGeometry(0.095, 0.075, 0.12);
    this.geos.push(forearmGeo, handGeo);
    const forearm = new THREE.Mesh(forearmGeo, this.sleeve);
    forearm.rotation.x = Math.PI / 2; // lie the capsule along -Z (reaching forward)
    forearm.position.set(0, 0, -0.16);
    const hand = new THREE.Mesh(handGeo, this.skin);
    hand.position.set(0, 0, -0.36);
    g.add(forearm, hand);
    g.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; });
    return g;
  }

  setVisible(v: boolean): void {
    this.group.visible = v;
  }

  /**
   * @param speed horizontal speed
   * @param moving whether the player is actively moving on the ground
   * @param vault  0..1 vault/mantle cue amount
   * @param reduce reduced-motion factor (0 = full motion, 1 = none)
   */
  update(dt: number, speed: number, moving: boolean, vault: number, reduce: number): void {
    const motion = 1 - reduce;
    const targetRate = moving ? Math.min(speed, 12) * 0.9 : 0;
    this.swing += targetRate * dt;

    const spd01 = Math.min(1, speed / 6);
    const sway = Math.sin(this.swing) * 0.18 * motion * spd01;      // pump back/forth
    const lift = Math.abs(Math.sin(this.swing)) * 0.02 * motion * spd01;

    // running pump (arms out of phase) + a forward reach during vaults
    this.left.rotation.x = 0.12 + sway - vault * 0.55;
    this.left.position.z = -0.22 - vault * 0.2;
    this.left.position.y = -0.34 + lift;

    this.right.rotation.x = 0.12 - sway - vault * 0.55;
    this.right.position.z = -0.22 - vault * 0.2;
    this.right.position.y = -0.34 + lift;
  }

  dispose(): void {
    for (const g of this.geos) g.dispose();
    this.sleeve.dispose();
    this.skin.dispose();
  }
}
