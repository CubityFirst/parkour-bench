import * as THREE from 'three';
import type { Materials } from '../world/Materials';
import { clamp01, damp, lerp } from '../core/mathUtils';

export interface BodyContext {
  speed: number;
  grounded: boolean;
  sliding: boolean;
  wallSide: number;
  vaulting: boolean;
  vaultT: number; // 0..1 progress
}

/**
 * Subtle first-person body: white-sleeved forearms (pump while sprinting, swing
 * on a vault) and legs with red shoes visible when looking down. Parented to the
 * camera and kept low so it never obstructs the view. Lower-priority polish.
 */
export class PlayerBody {
  readonly group = new THREE.Group();

  private readonly armL: THREE.Group;
  private readonly armR: THREE.Group;
  private readonly legL: THREE.Group;
  private readonly legR: THREE.Group;
  private stride = 0;
  private readonly skin: THREE.MeshStandardMaterial;
  private readonly pants: THREE.MeshStandardMaterial;
  private readonly disposables: Array<{ dispose(): void }> = [];

  constructor(materials: Materials) {
    this.group.name = 'playerBody';
    this.group.renderOrder = 10;

    this.skin = new THREE.MeshStandardMaterial({ color: '#d9a07a', roughness: 0.7, metalness: 0 });
    this.pants = new THREE.MeshStandardMaterial({ color: '#3a3f47', roughness: 0.85, metalness: 0 });
    this.disposables.push(this.skin, this.pants);

    this.armL = this.makeArm(materials, -1);
    this.armR = this.makeArm(materials, 1);
    this.legL = this.makeLeg(materials, -1);
    this.legR = this.makeLeg(materials, 1);
    this.group.add(this.armL, this.armR, this.legL, this.legR);
  }

  private makeArm(materials: Materials, side: number): THREE.Group {
    const g = new THREE.Group();
    // Forearm sleeve (white) angled toward the view centre.
    const sleeveGeo = new THREE.CylinderGeometry(0.052, 0.062, 0.34, 8);
    sleeveGeo.translate(0, -0.17, 0);
    const sleeve = new THREE.Mesh(sleeveGeo, materials.whiteRoof);
    const handGeo = new THREE.BoxGeometry(0.075, 0.09, 0.1);
    handGeo.translate(0, -0.37, 0);
    const hand = new THREE.Mesh(handGeo, this.skin);
    g.add(sleeve, hand);
    this.disposables.push(sleeveGeo, handGeo);
    // Rest pose: hands low and forward, just under the frame.
    g.position.set(side * 0.21, -0.32, -0.5);
    g.rotation.set(-1.15, side * 0.12, side * 0.1);
    return g;
  }

  private makeLeg(materials: Materials, side: number): THREE.Group {
    const g = new THREE.Group();
    const thighGeo = new THREE.CylinderGeometry(0.1, 0.085, 0.5, 8);
    thighGeo.translate(0, -0.25, 0);
    const thigh = new THREE.Mesh(thighGeo, this.pants);
    const shinGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.5, 8);
    shinGeo.translate(0, -0.72, 0.02);
    const shin = new THREE.Mesh(shinGeo, this.pants);
    const shoeGeo = new THREE.BoxGeometry(0.13, 0.1, 0.28);
    shoeGeo.translate(0, -1.0, 0.08);
    const shoe = new THREE.Mesh(shoeGeo, materials.redRunner);
    g.add(thigh, shin, shoe);
    this.disposables.push(thighGeo, shinGeo, shoeGeo);
    g.position.set(side * 0.16, -0.95, 0.12);
    return g;
  }

  setVisible(v: boolean): void {
    this.group.visible = v;
  }

  update(dt: number, ctx: BodyContext): void {
    // Advance stride phase with ground speed.
    if (ctx.grounded && ctx.speed > 0.5 && !ctx.sliding) {
      this.stride += dt * lerp(7, 11, clamp01((ctx.speed - 5) / 4.5));
    }
    const amt = clamp01((ctx.speed - 2) / 7.5); // how strongly to animate by speed
    const swing = Math.sin(this.stride) * 0.5 * amt;

    if (ctx.vaulting) {
      // Both arms swing up/forward during a vault.
      const v = Math.sin(ctx.vaultT * Math.PI);
      this.armL.rotation.x = -1.15 + v * 1.0;
      this.armR.rotation.x = -1.15 + v * 1.0;
      this.armL.position.y = this.armR.position.y = -0.32 + v * 0.12;
    } else {
      // Pumping arms while sprinting; otherwise ease to rest.
      this.armL.rotation.x = damp(this.armL.rotation.x, -1.15 + swing, 14, dt);
      this.armR.rotation.x = damp(this.armR.rotation.x, -1.15 - swing, 14, dt);
      this.armL.position.y = damp(this.armL.position.y, -0.32, 12, dt);
      this.armR.position.y = damp(this.armR.position.y, -0.32, 12, dt);
      // Tuck the inner arm during a wall-run.
      const tuck = ctx.wallSide !== 0 ? 0.08 : 0;
      this.armL.position.x = damp(this.armL.position.x, -0.21 + (ctx.wallSide < 0 ? tuck : 0), 10, dt);
      this.armR.position.x = damp(this.armR.position.x, 0.21 - (ctx.wallSide > 0 ? tuck : 0), 10, dt);
    }

    // Legs stride opposite the arms.
    this.legL.rotation.x = -swing * 0.9;
    this.legR.rotation.x = swing * 0.9;
    const crouch = ctx.sliding ? 0.5 : 0;
    this.legL.position.z = damp(this.legL.position.z, 0.12 + crouch, 10, dt);
    this.legR.position.z = damp(this.legR.position.z, 0.12 + crouch, 10, dt);
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
