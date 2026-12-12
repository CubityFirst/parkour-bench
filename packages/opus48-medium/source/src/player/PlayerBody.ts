import * as THREE from "three";
import { PlayerMode } from "./types";

/**
 * Minimal first-person body: two gloved forearms parented to the camera.
 * They sway subtly while sprinting and swing forward during vault/mantle,
 * giving physical feedback without ever blocking the view.
 */
export class PlayerBody {
  readonly group = new THREE.Group();
  private left: THREE.Mesh;
  private right: THREE.Mesh;
  private t = 0;
  private reach = 0; // 0..1 vault/mantle reach amount

  private baseY = -0.52;
  private baseZ = -0.8;

  constructor(camera: THREE.Camera) {
    const geo = new THREE.BoxGeometry(0.1, 0.1, 0.42);
    const mat = new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.8 });
    const cuff = new THREE.MeshStandardMaterial({ color: 0xe8352c, roughness: 0.6 });

    this.left = new THREE.Mesh(geo, mat);
    this.right = new THREE.Mesh(geo, mat);
    const cuffGeo = new THREE.BoxGeometry(0.12, 0.12, 0.08);
    const lc = new THREE.Mesh(cuffGeo, cuff);
    const rc = new THREE.Mesh(cuffGeo, cuff);
    lc.position.z = 0.17;
    rc.position.z = 0.17;
    this.left.add(lc);
    this.right.add(rc);

    this.left.position.set(-0.26, this.baseY, this.baseZ);
    this.right.position.set(0.26, this.baseY, this.baseZ);
    this.left.rotation.x = -0.32;
    this.right.rotation.x = -0.32;

    this.group.add(this.left, this.right);
    this.group.renderOrder = 999;
    camera.add(this.group);
  }

  setVisible(v: boolean) {
    this.group.visible = v;
  }

  update(speed: number, grounded: boolean, mode: PlayerMode, dt: number) {
    const sprintAmt = THREE.MathUtils.clamp(speed / 10.6, 0, 1);
    this.t += dt * (4 + sprintAmt * 10);

    const scripted = mode === PlayerMode.Vault || mode === PlayerMode.Mantle;
    const targetReach = scripted ? 1 : 0;
    this.reach = THREE.MathUtils.damp(this.reach, targetReach, 12, dt);

    const bob = grounded ? Math.sin(this.t) * 0.025 * sprintAmt : 0;
    const swing = grounded ? Math.sin(this.t) * 0.06 * sprintAmt : 0.02;

    // Base pose + sprint sway, blended toward a forward reach for parkour moves.
    const reachZ = this.baseZ + this.reach * 0.34;
    const reachY = this.baseY + this.reach * 0.26;
    this.left.position.set(-0.26, reachY + bob, reachZ);
    this.right.position.set(0.26, reachY - bob, reachZ);
    this.left.rotation.x = -0.32 - swing - this.reach * 0.55;
    this.right.rotation.x = -0.32 + swing - this.reach * 0.55;
  }
}
