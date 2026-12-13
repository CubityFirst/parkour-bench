import * as THREE from 'three';
import { MOVE, PLAYER } from './Config';
import type { PlayerController } from './PlayerController';

/**
 * PlayerBody - simple low-poly arms and legs.
 *
 * They live in their own "view" scene that is drawn after the world with a
 * cleared depth buffer, so they can never poke into walls or hide the route.
 * Arms hang at the bottom corners of the screen and only come into view during
 * sprinting, jumping, sliding, wall-running, vaulting and mantling. Legs follow
 * the player's feet and become visible when looking down.
 */

const Z_AXIS = new THREE.Vector3(0, 0, 1);

class Limb {
  readonly upper: THREE.Mesh;
  readonly lower: THREE.Mesh;
  readonly end: THREE.Mesh;
  private readonly tmp = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();
  private readonly pole = new THREE.Vector3();
  private readonly mid = new THREE.Vector3();

  constructor(
    parent: THREE.Object3D,
    private readonly l1: number,
    private readonly l2: number,
    thickness: number,
    segMat: THREE.Material,
    endMat: THREE.Material,
    endSize: [number, number, number],
    geo: { seg: THREE.BufferGeometry; end: THREE.BufferGeometry },
  ) {
    this.upper = new THREE.Mesh(geo.seg, segMat);
    this.lower = new THREE.Mesh(geo.seg, segMat);
    this.end = new THREE.Mesh(geo.end, endMat);
    this.upper.scale.set(thickness, thickness, 1);
    this.lower.scale.set(thickness * 0.88, thickness * 0.88, 1);
    this.end.scale.set(endSize[0], endSize[1], endSize[2]);
    parent.add(this.upper, this.lower, this.end);
  }

  setVisible(v: boolean): void {
    this.upper.visible = this.lower.visible = this.end.visible = v;
  }

  /** Two-bone IK in the parent's local space. */
  solve(root: THREE.Vector3, target: THREE.Vector3, poleHint: THREE.Vector3): void {
    this.dir.subVectors(target, root);
    let dist = this.dir.length();
    const maxD = this.l1 + this.l2 - 0.001;
    const minD = Math.abs(this.l1 - this.l2) + 0.001;
    dist = Math.min(maxD, Math.max(minD, dist));
    this.dir.normalize();
    const a = (this.l1 * this.l1 - this.l2 * this.l2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, this.l1 * this.l1 - a * a));
    // knee / elbow direction: pole hint made perpendicular to the limb axis
    this.pole.copy(poleHint).addScaledVector(this.dir, -poleHint.dot(this.dir));
    if (this.pole.lengthSq() < 1e-6) this.pole.set(0, 1, 0);
    this.pole.normalize();
    this.mid.copy(root).addScaledVector(this.dir, a).addScaledVector(this.pole, h);
    const end = this.tmp.copy(root).addScaledVector(this.dir, dist);

    this.place(this.upper, root, this.mid);
    this.place(this.lower, this.mid, end);
    this.end.position.copy(end);
    this.end.quaternion.setFromUnitVectors(Z_AXIS, this.dir.subVectors(end, this.mid).normalize());
  }

  private place(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3): void {
    this.dir.subVectors(b, a);
    const len = this.dir.length();
    m.position.copy(a).addScaledVector(this.dir, 0.5);
    m.quaternion.setFromUnitVectors(Z_AXIS, this.dir.normalize());
    m.scale.z = len;
  }
}

export class PlayerBody {
  readonly scene = new THREE.Scene();
  private readonly armsRoot = new THREE.Group(); // follows the camera
  private readonly legsRoot = new THREE.Group(); // follows the feet, rotates with yaw
  private readonly arms: Limb[] = [];
  private readonly legs: Limb[] = [];
  private readonly hips: THREE.Mesh;
  private readonly disposables: Array<{ dispose(): void }> = [];

  private readonly armPos = [new THREE.Vector3(-0.3, -0.9, -0.3), new THREE.Vector3(0.3, -0.9, -0.3)];
  private readonly armGoal = new THREE.Vector3();
  private readonly shoulder = [new THREE.Vector3(-0.2, -0.3, 0.05), new THREE.Vector3(0.2, -0.3, 0.05)];
  private readonly elbowHint = [new THREE.Vector3(-0.8, -0.8, 0.5), new THREE.Vector3(0.8, -0.8, 0.5)];
  private readonly tmpA = new THREE.Vector3();
  private readonly tmpB = new THREE.Vector3();
  private readonly legPose: Array<{ hip: THREE.Vector3; foot: THREE.Vector3 }>;
  private readonly kneeHint = new THREE.Vector3(0, 0.25, -1);
  private sprintAmt = 0;
  private slideAmt = 0;

  constructor(envMap: THREE.Texture | null) {
    this.scene.environment = envMap;
    this.scene.environmentIntensity = 0.5;
    const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
    sun.position.set(0.52, 0.66, 0.54).multiplyScalar(10);
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight('#bcd9ff', '#e9e6e0', 1.1));
    this.scene.add(this.armsRoot, this.legsRoot);

    const segGeo = new THREE.BoxGeometry(1, 1, 1);
    const handGeo = new THREE.BoxGeometry(1, 1, 1);
    this.disposables.push(segGeo, handGeo);
    const sleeve = new THREE.MeshStandardMaterial({ color: '#eceff2', roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: '#e8b997', roughness: 0.7 });
    const trousers = new THREE.MeshStandardMaterial({ color: '#dfe2e6', roughness: 0.85 });
    const shoe = new THREE.MeshStandardMaterial({ color: '#d92029', roughness: 0.6 });
    this.disposables.push(sleeve, skin, trousers, shoe);

    for (let i = 0; i < 2; i++) {
      this.arms.push(new Limb(this.armsRoot, 0.3, 0.27, 0.085, sleeve, skin, [0.085, 0.045, 0.12], { seg: segGeo, end: handGeo }));
      this.legs.push(new Limb(this.legsRoot, 0.46, 0.46, 0.15, trousers, shoe, [0.12, 0.09, 0.3], { seg: segGeo, end: handGeo }));
    }
    const hipGeo = new THREE.BoxGeometry(0.36, 0.22, 0.2);
    this.hips = new THREE.Mesh(hipGeo, trousers);
    this.legsRoot.add(this.hips);
    this.disposables.push(hipGeo);

    this.legPose = [
      { hip: new THREE.Vector3(-0.1, 0.92, 0), foot: new THREE.Vector3(-0.1, 0.06, 0) },
      { hip: new THREE.Vector3(0.1, 0.92, 0), foot: new THREE.Vector3(0.1, 0.06, 0) },
    ];
  }

  update(dt: number, player: PlayerController, camera: THREE.PerspectiveCamera, alpha: number): void {
    const p = player.physics;
    const mode = player.mode;
    const speed01 = Math.min(1, player.speed / MOVE.sprintSpeed);
    const ground = p.grounded && mode === 'normal';
    const lerpK = 1 - Math.exp(-14 * dt);

    // ---------------------------------------------------------------- arms (camera space)
    this.armsRoot.position.copy(camera.position);
    this.armsRoot.quaternion.copy(camera.quaternion);

    this.sprintAmt += ((ground && player.sprinting && speed01 > 0.6 ? 1 : 0) - this.sprintAmt) * (1 - Math.exp(-6 * dt));
    this.slideAmt += ((mode === 'slide' ? 1 : 0) - this.slideAmt) * (1 - Math.exp(-10 * dt));
    const phase = player.stridePhase;
    const u = player.scriptProgress;
    const airborne = !p.grounded && mode === 'normal';

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1; // left / right
      const g = this.armGoal.set(side * 0.3, -0.95, -0.3); // hidden below the screen by default
      let show = 0;
      if (mode === 'vault') {
        // reach to the obstacle, push off, tuck
        const reach = Math.sin(Math.PI * Math.min(1, u * 1.15));
        g.set(side * 0.22, -0.42 - 0.08 * reach, -0.5 - 0.22 * reach);
        show = 1;
      } else if (mode === 'mantle') {
        const reach = Math.sin(Math.PI * Math.min(1, u * 1.1));
        g.set(side * 0.24, -0.5 + 0.34 * reach - 0.35 * Math.max(0, u - 0.6), -0.46 - 0.12 * reach);
        show = 1;
      } else if (mode === 'wallrun') {
        // wall-side hand slaps the wall, the other swings
        const wallSide = player.wallSide;
        if (side === wallSide) g.set(side * 0.62, -0.2 + Math.sin(phase * 2) * 0.03, -0.42);
        else g.set(side * 0.28, -0.4 + Math.sin(phase * 2) * 0.05, -0.42 - Math.sin(phase * 2) * 0.1);
        show = 1;
      } else if (this.slideAmt > 0.05) {
        g.set(side * 0.3, -0.5 + (side > 0 ? 0.05 : -0.02), -0.55);
        show = this.slideAmt;
      } else if (airborne) {
        g.set(side * 0.3, -0.42, -0.4);
        show = 0.85;
      } else if (this.sprintAmt > 0.05) {
        // opposing arm swing, small forward/back + vertical pump
        const sw = Math.sin(phase + (side > 0 ? 0 : Math.PI));
        g.set(side * 0.29, -0.4 + sw * 0.045, -0.42 - sw * 0.14);
        show = this.sprintAmt * 0.95;
      }
      // amount "peeks in": mix between hidden pose and goal
      const hidden = this.tmpA.set(side * 0.3, -0.95, -0.3);
      const aim = this.tmpB.copy(hidden).lerp(g, show);
      this.armPos[i].lerp(aim, lerpK);
      this.arms[i].solve(this.shoulder[i], this.armPos[i], this.elbowHint[i]);
    }

    // ---------------------------------------------------------------- legs (world space)
    const x = player.prevX + (p.x - player.prevX) * alpha;
    const y = player.prevY + (p.y - player.prevY) * alpha;
    const z = player.prevZ + (p.z - player.prevZ) * alpha;
    // legs follow the body yaw, which trails the camera slightly while looking around
    this.legsRoot.position.set(x, y, z);
    this.legsRoot.rotation.set(0, this.bodyYaw(camera), 0);

    const stride = Math.min(1, player.speed / 7);
    const sliding = mode === 'slide';
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const pose = this.legPose[i];
      let hipY = PLAYER.standHeight * 0.52;
      let fx = side * 0.11, fy = 0.07, fz = 0;
      if (sliding) {
        hipY = 0.5;
        fx = side * 0.13; fy = 0.24 + (side > 0 ? 0.03 : 0); fz = -0.82 - (side > 0 ? 0.08 : 0);
      } else if (mode === 'vault') {
        hipY = 0.82;
        fx = side * 0.12; fy = 0.55 + Math.sin(Math.PI * u) * 0.25; fz = -0.28 + side * 0.12;
      } else if (mode === 'mantle') {
        hipY = 0.8;
        fx = side * 0.12; fy = 0.3 + (side > 0 ? 0.25 : 0); fz = -0.2;
      } else if (airborne || mode === 'wallrun') {
        // legs tucked / running in mid air
        const sw = Math.sin(phase + (side > 0 ? 0 : Math.PI));
        const tuck = mode === 'wallrun' ? 0.5 : 1;
        fx = side * 0.12; fy = 0.38 + 0.18 * sw * tuck; fz = -0.18 - 0.38 * sw * tuck;
      } else if (stride > 0.05) {
        const sw = Math.sin(phase + (side > 0 ? 0 : Math.PI));
        const lift = Math.max(0, Math.cos(phase + (side > 0 ? 0 : Math.PI)));
        fz = -sw * 0.42 * stride;
        fy = 0.07 + lift * 0.26 * stride * (0.6 + speed01 * 0.6);
      }
      pose.hip.set(side * 0.1, hipY, 0.0);
      pose.foot.lerp(this.tmpA.set(fx, fy, fz), 1 - Math.exp(-22 * dt));
      this.legs[i].solve(pose.hip, pose.foot, this.kneeHint);
    }
    this.hips.position.set(0, (sliding ? 0.5 : mode === 'vault' || mode === 'mantle' ? 0.82 : PLAYER.standHeight * 0.52) + 0.06, 0);
    // legs only matter when looking down; when the camera looks up they are skipped to save work
    const lookingDown = camera.rotation.x < 0.35;
    this.legsRoot.visible = lookingDown;
  }

  private bodyYawValue = 0;
  private bodyYaw(camera: THREE.PerspectiveCamera): number {
    // legs face the camera heading (smoothed a touch so quick flicks do not whip the feet around)
    let d = camera.rotation.y - this.bodyYawValue;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.bodyYawValue += d * 0.4;
    return this.bodyYawValue;
  }

  dispose(): void {
    this.disposables.forEach(d => d.dispose());
  }
}
