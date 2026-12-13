import * as THREE from 'three';
import { PlayerController } from './PlayerController';
import { MOVE } from './PlayerPhysics';

/**
 * Subtle first-person body: two simple stylized arms (white sleeve + red
 * glove) parented to the camera. They appear while sprinting (with a
 * procedural swing) and during vaults. Kept very close to the camera so
 * they never obstruct the view or clip through walls noticeably.
 */
export class PlayerModel {
  public group = new THREE.Group();

  private armL: THREE.Group;
  private armR: THREE.Group;
  private matSleeve: THREE.MeshLambertMaterial;
  private matGlove: THREE.MeshLambertMaterial;

  private visibility = 0; // 0 hidden, 1 shown (faded)
  private swingPhase = 0;

  constructor() {
    this.matSleeve = new THREE.MeshLambertMaterial({
      color: 0xeef1f4,
      transparent: true,
      opacity: 0,
    });
    this.matGlove = new THREE.MeshLambertMaterial({
      color: 0xd6281e,
      transparent: true,
      opacity: 0,
    });

    this.armL = this.buildArm();
    this.armR = this.buildArm();
    // mirror the right arm
    this.armR.scale.x = -1;

    this.armL.position.set(-0.3, -0.34, -0.55);
    this.armR.position.set(0.3, -0.34, -0.55);
    this.group.add(this.armL, this.armR);

    this.group.renderOrder = 999;
  }

  private buildArm(): THREE.Group {
    const g = new THREE.Group();
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.085, 0.36),
      this.matSleeve
    );
    sleeve.position.z = -0.1;
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.13), this.matGlove);
    glove.position.z = -0.32;
    sleeve.renderOrder = 999;
    glove.renderOrder = 999;
    g.add(sleeve, glove);
    return g;
  }

  /**
   * @param dt        render delta
   * @param player    controller for state
   * @param sprinting current sprint input
   */
  public update(dt: number, player: PlayerController, sprinting: boolean): void {
    const p = player.physics;

    // ---- decide target visibility ----
    let target = 0;
    if (player.parkour.vaultActive) {
      target = 1;
    } else if (
      p.grounded &&
      !player.parkour.sliding &&
      sprinting &&
      player.speed > MOVE.walkSpeed * 0.9
    ) {
      target = 0.9;
    }
    this.visibility += (target - this.visibility) * Math.min(1, dt * 10);

    const op = this.visibility;
    this.matSleeve.opacity = op;
    this.matGlove.opacity = op;
    this.group.visible = op > 0.02;

    // ---- swing animation while sprinting ----
    if (p.grounded && player.speed > 1) {
      this.swingPhase += player.speed * dt * 1.5;
    }
    const swing = Math.sin(this.swingPhase) * 0.42 * Math.min(1, player.speed / MOVE.sprintSpeed);

    if (player.parkour.vaultActive) {
      // both hands reach forward/up over the obstacle
      const t = player.parkour.vaultProgress;
      this.armL.position.set(-0.22, -0.18 - t * 0.1, -0.72);
      this.armR.position.set(0.22, -0.18 - t * 0.1, -0.72);
      this.armL.rotation.set(-0.5 + t * 0.6, 0.25, 0);
      this.armR.rotation.set(-0.5 + t * 0.6, -0.25, 0);
    } else {
      const speedK = Math.min(1, player.speed / MOVE.sprintSpeed);
      this.armL.position.set(-0.3, -0.34 + speedK * 0.05, -0.55);
      this.armR.position.set(0.3, -0.34 + speedK * 0.05, -0.55);
      this.armL.rotation.set(swing * 0.5 - 0.15, 0.06, 0.04);
      this.armR.rotation.set(-swing * 0.5 - 0.15, -0.06, -0.04);
    }
  }
}