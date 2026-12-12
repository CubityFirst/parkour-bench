import * as THREE from "three";
import { Player, SPRINT_SPEED } from "./PlayerPhysics";

/**
 * Very subtle first-person body feedback: two small white sleeve tips at the
 * bottom corners of the view. They are tiny by default so they do not obstruct
 * the view, and sweep forward only when vaulting / mantling / wall-running.
 */
export class PlayerBody {
  readonly group = new THREE.Group();
  private leftArm: THREE.Mesh;
  private rightArm: THREE.Mesh;
  private handL: THREE.Mesh;
  private handR: THREE.Mesh;
  private sprintPhase = 0;
  private visibility = 0;

  constructor() {
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0xf2f3f6, roughness: 0.88, transparent: true, opacity: 1,
    });
    const handMat = new THREE.MeshStandardMaterial({
      color: 0xe0dcd2, roughness: 0.85, transparent: true, opacity: 1,
    });

    // Small sleeves, oriented so the long axis points forward along -Z
    const armGeom = new THREE.BoxGeometry(0.055, 0.055, 0.18);
    const handGeom = new THREE.BoxGeometry(0.058, 0.058, 0.06);

    this.leftArm = new THREE.Mesh(armGeom, sleeveMat);
    this.leftArm.castShadow = false;
    this.leftArm.receiveShadow = false;
    this.handL = new THREE.Mesh(handGeom, handMat);
    this.handL.position.set(0, 0, -0.12);
    this.leftArm.add(this.handL);

    this.rightArm = new THREE.Mesh(armGeom, sleeveMat);
    this.rightArm.castShadow = false;
    this.rightArm.receiveShadow = false;
    this.handR = new THREE.Mesh(handGeom, handMat);
    this.handR.position.set(0, 0, -0.12);
    this.rightArm.add(this.handR);

    this.restPose();

    this.group.add(this.leftArm);
    this.group.add(this.rightArm);
    this.group.renderOrder = 10;
  }

  private restPose(): void {
    this.leftArm.position.set(-0.22, -0.34, -0.42);
    this.rightArm.position.set(0.22, -0.34, -0.42);
    this.leftArm.rotation.set(0, 0.1, 0);
    this.rightArm.rotation.set(0, -0.1, 0);
  }

  attachToCamera(cam: THREE.Camera): void {
    cam.add(this.group);
  }

  update(dt: number, player: Player): void {
    // Default (sprint/walk) rest positions - tucked low in corners
    let lx = -0.22, ly = -0.34, lz = -0.42;
    let rx = 0.22, ry = -0.34, rz = -0.42;
    let lrx = 0, lry = 0.1, lrz = 0;
    let rrx = 0, rry = -0.1, rrz = 0;

    const sp = player.horizontalSpeed();

    // By default, hands are hidden (first-person view stays unobstructed).
    let targetVis = 0;

    // Vault/mantle: arms stay in the lower corners, briefly tilt forward
    // (never crossing the horizon so they don't block the landing view).
    if (player.state === "vault" || player.state === "mantle") {
      const t = Math.min(1, player.stateTime / (player.vaultDuration || 0.4));
      const forward = Math.sin(t * Math.PI);
      lx = -0.3;
      rx = 0.3;
      ly = -0.44 + forward * 0.08;
      ry = -0.44 + forward * 0.08;
      lz = -0.42 - forward * 0.14;
      rz = -0.42 - forward * 0.14;
      lrx = -0.25 - forward * 0.25;
      rrx = -0.25 - forward * 0.25;
      lry = 0.25;
      rry = -0.25;
      targetVis = 0.9;
    }

    // Wall-run: one arm reaches toward the wall
    if (player.state === "wallrun") {
      const side = player.wallSide;
      if (side > 0) {
        rx = 0.32; ry = -0.38; rz = -0.5; rry = -0.55; targetVis = 0.85;
      } else {
        lx = -0.32; ly = -0.38; lz = -0.5; lry = 0.55; targetVis = 0.85;
      }
    }

    // Sprint pump is subtle — only when running fast enough and no other state owns the arms.
    if (sp > 2 && player.grounded && player.standing && targetVis < 0.1) {
      const freq = 2.0 + Math.min(1, sp / SPRINT_SPEED) * 3.3;
      this.sprintPhase += dt * freq * Math.PI * 2;
      // No visibility bump — just prime the pose so if we DO become visible, pose is right
    } else {
      this.sprintPhase *= 0.9;
    }

    // Smooth
    const k = Math.min(1, dt * 14);
    this.leftArm.position.set(
      this.leftArm.position.x + (lx - this.leftArm.position.x) * k,
      this.leftArm.position.y + (ly - this.leftArm.position.y) * k,
      this.leftArm.position.z + (lz - this.leftArm.position.z) * k,
    );
    this.rightArm.position.set(
      this.rightArm.position.x + (rx - this.rightArm.position.x) * k,
      this.rightArm.position.y + (ry - this.rightArm.position.y) * k,
      this.rightArm.position.z + (rz - this.rightArm.position.z) * k,
    );
    this.leftArm.rotation.set(
      this.leftArm.rotation.x + (lrx - this.leftArm.rotation.x) * k,
      this.leftArm.rotation.y + (lry - this.leftArm.rotation.y) * k,
      this.leftArm.rotation.z + (lrz - this.leftArm.rotation.z) * k,
    );
    this.rightArm.rotation.set(
      this.rightArm.rotation.x + (rrx - this.rightArm.rotation.x) * k,
      this.rightArm.rotation.y + (rry - this.rightArm.rotation.y) * k,
      this.rightArm.rotation.z + (rrz - this.rightArm.rotation.z) * k,
    );

    // Smooth visibility (fast fade out so hands don't linger between state transitions)
    const rate = targetVis > this.visibility ? 10 : 18;
    this.visibility += (targetVis - this.visibility) * Math.min(1, dt * rate);
    const sleeveMat = this.leftArm.material as THREE.MeshStandardMaterial;
    const handMat = this.handL.material as THREE.MeshStandardMaterial;
    sleeveMat.opacity = this.visibility;
    handMat.opacity = this.visibility;
    // Toggle visible flag to allow Three's internal sort to skip rendering
    const vis = this.visibility > 0.01;
    this.leftArm.visible = vis;
    this.rightArm.visible = vis;
  }
}
