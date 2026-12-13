import * as THREE from 'three';
import type { PlayerController } from './PlayerController';

/**
 * Very light first-person body: gloved forearms that pump while sprinting and
 * appear during vaults / wall runs, plus sneakers you can catch when looking
 * down. Everything stays out of the centre of the view.
 */
export class PlayerBody {
  readonly group = new THREE.Group();

  private armL: THREE.Group;
  private armR: THREE.Group;
  private footL: THREE.Mesh;
  private footR: THREE.Mesh;
  private armMats: THREE.MeshStandardMaterial[] = [];
  private footMats: THREE.MeshStandardMaterial[] = [];
  private armOpacity = 0;
  private swing = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    this.group.name = 'player-body';
    camera.add(this.group);

    const sleeve = this.material(0xeef1f4);
    const glove = this.material(0xd6243a);
    const skin = this.material(0xe6b48f);
    const shoe = this.material(0x22262c);
    const sole = this.material(0xf2f4f6);

    this.armL = this.buildArm(-1, sleeve, glove, skin);
    this.armR = this.buildArm(1, sleeve, glove, skin);
    this.group.add(this.armL, this.armR);

    this.footL = this.buildFoot(-0.16, shoe, sole, 0);
    this.footR = this.buildFoot(0.16, shoe, sole, 1);
    this.group.add(this.footL, this.footR);

    this.group.visible = false;
  }

  private material(color: number): THREE.MeshStandardMaterial {
    // opaque on purpose: blending FP arms over bright geometry tints them pink
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.7,
      metalness: 0.02,
    });
  }

  private buildArm(side: number, sleeve: THREE.MeshStandardMaterial, glove: THREE.MeshStandardMaterial, skin: THREE.MeshStandardMaterial): THREE.Group {
    const arm = new THREE.Group();
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.48), sleeve);
    fore.position.set(0, 0, -0.22);
    arm.add(fore);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.085, 0.15), glove);
    hand.position.set(0, -0.004, -0.53);
    arm.add(hand);
    const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), skin);
    wrist.position.set(0, 0, -0.45);
    arm.add(wrist);

    arm.position.set(side * 0.34, -0.46, -0.06);
    arm.rotation.set(-0.5, side * -0.1, side * 0.06);
    this.armMats.push(sleeve, glove, skin);
    return arm;
  }

  private buildFoot(x: number, shoeMat: THREE.MeshStandardMaterial, soleMat: THREE.MeshStandardMaterial, side: number): THREE.Mesh {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.34), shoeMat);
    foot.position.set(x, -1.44, -0.24);
    foot.rotation.y = side === 0 ? 0.08 : -0.08;
    const soleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.35), soleMat);
    soleMesh.position.y = -0.06;
    foot.add(soleMesh);
    this.footMats.push(shoeMat, soleMat);
    return foot;
  }

  update(dt: number, player: PlayerController, pitch: number): void {
    const speed = player.speed;
    const busy = player.wallRunning || player.scripted;

    // Arms only appear during parkour moves so the view stays clean.
    const want = busy ? 1 : 0;
    this.armOpacity = THREE.MathUtils.damp(this.armOpacity, want, 10, dt);

    // swing
    const phase = player.bob;
    this.swing = THREE.MathUtils.damp(
      this.swing,
      player.grounded && speed > 0.8 ? 1 : 0.25,
      6,
      dt,
    );
    const amp = 0.14 + Math.min(1, speed / 11) * 0.3;
    const s = Math.sin(phase);
    const c = Math.cos(phase);

    let vaultLift = 0;
    if (player.action) {
      const p = player.actionProgress;
      vaultLift = Math.sin(Math.PI * p);
    }

    this.armL.rotation.x = -0.5 + s * amp * this.swing + vaultLift * 0.5;
    this.armR.rotation.x = -0.5 - s * amp * this.swing + vaultLift * 0.5;
    this.armL.position.y = -0.46 - c * 0.02 + vaultLift * 0.3;
    this.armR.position.y = -0.46 + c * 0.02 + vaultLift * 0.3;
    this.armL.position.z = -0.06 - Math.abs(s) * 0.05 * this.swing;
    this.armR.position.z = -0.06 - Math.abs(s) * 0.05 * this.swing;
    // wall run: reach the wall side
    if (player.wallRunning) {
      const side = player.wallSide >= 0 ? this.armR : this.armL;
      side.rotation.z = THREE.MathUtils.damp(side.rotation.z, 0.5, 6, dt);
    } else {
      this.armL.rotation.z = THREE.MathUtils.damp(this.armL.rotation.z, 0.06, 6, dt);
      this.armR.rotation.z = THREE.MathUtils.damp(this.armR.rotation.z, -0.06, 6, dt);
    }

    // opaque parts: show / hide instead of alpha fading
    const armsVisible = this.armOpacity > 0.35;
    this.armL.visible = armsVisible;
    this.armR.visible = armsVisible;

    // Feet: only meaningful when looking down.
    const lookDown = THREE.MathUtils.clamp((-pitch - 0.55) / 0.5, 0, 1);
    const feetVisible = lookDown > 0.25;
    this.footL.visible = feetVisible;
    this.footR.visible = feetVisible;
    if (player.sliding) {
      this.footL.position.z = -0.5;
      this.footR.position.z = -0.62;
      this.footL.position.y = -1.2;
      this.footR.position.y = -1.18;
    } else {
      const step = Math.sin(phase) * 0.09;
      this.footL.position.z = -0.24 + step;
      this.footR.position.z = -0.24 - step;
      this.footL.position.y = -1.44 + Math.max(0, step) * 0.4;
      this.footR.position.y = -1.44 + Math.max(0, -step) * 0.4;
    }

    this.group.visible = armsVisible || feetVisible;
  }
}
