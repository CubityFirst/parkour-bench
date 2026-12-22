import * as THREE from 'three';
import { MOVE } from './MovementConfig';
import type { PlayerController } from './PlayerController';

interface Pose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

const HIDDEN: Pose = { x: 0.34, y: -0.86, z: -0.3, rx: 0.2, ry: 0, rz: 0 };

function ease(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * Low-poly runner body: two arms drawn in a camera-space overlay (so they never clip
 * into walls), legs in the world that show when looking down or sliding, and an
 * invisible proxy that casts the runner's shadow.
 */
export class PlayerBody {
  /** Rendered after the world with a cleared depth buffer. */
  readonly overlayScene = new THREE.Scene();
  /** Lives in the world scene. */
  readonly worldGroup = new THREE.Group();

  private readonly armRoot = new THREE.Group();
  private readonly arms: THREE.Group[] = [];
  private readonly armPose: Pose[] = [{ ...HIDDEN }, { ...HIDDEN }];
  private readonly hips: THREE.Group[] = [];
  private readonly knees: THREE.Group[] = [];
  private readonly legRoot = new THREE.Group();
  private readonly shadowTorso: THREE.Mesh;
  private readonly shadowHead: THREE.Mesh;
  private readonly disposables: { dispose(): void }[] = [];

  constructor() {
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x232b38, roughness: 0.85 });
    const glove = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.6 });
    const band = new THREE.MeshStandardMaterial({ color: 0xe0121d, roughness: 0.5, emissive: 0x5a0407, emissiveIntensity: 0.4 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x2a313c, roughness: 0.9 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.6 });
    this.disposables.push(sleeve, glove, band, cloth, shoe);

    const geo = (w: number, h: number, d: number): THREE.BoxGeometry => {
      const g = new THREE.BoxGeometry(w, h, d);
      this.disposables.push(g);
      return g;
    };

    // ---- Arms (camera space)
    const forearmGeo = geo(0.086, 0.082, 0.4);
    const bandGeo = geo(0.094, 0.09, 0.05);
    const handGeo = geo(0.084, 0.046, 0.12);
    const fingerGeo = geo(0.08, 0.034, 0.07);
    const thumbGeo = geo(0.03, 0.034, 0.075);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1; // 0 = right, 1 = left
      const arm = new THREE.Group();
      const forearm = new THREE.Mesh(forearmGeo, sleeve);
      forearm.position.set(0, -0.012, 0.25);
      const wrist = new THREE.Mesh(bandGeo, band);
      wrist.position.set(0, -0.012, 0.045);
      const hand = new THREE.Mesh(handGeo, glove);
      hand.position.set(0, 0, -0.04);
      const fingers = new THREE.Mesh(fingerGeo, glove);
      fingers.position.set(0, -0.012, -0.125);
      fingers.rotation.x = -0.35;
      const thumb = new THREE.Mesh(thumbGeo, glove);
      thumb.position.set(-side * 0.052, -0.004, -0.06);
      thumb.rotation.y = side * 0.5;
      arm.add(forearm, wrist, hand, fingers, thumb);
      this.arms.push(arm);
      this.armRoot.add(arm);
    }
    this.overlayScene.add(this.armRoot);
    this.overlayScene.add(new THREE.HemisphereLight(0xcfe4ff, 0xe8e2d8, 1.7));
    const key = new THREE.DirectionalLight(0xfff3df, 2.4);
    key.position.set(-0.6, 1, 0.5);
    this.overlayScene.add(key);

    // ---- Legs (world space, follow the body yaw)
    const thighGeo = geo(0.125, 0.44, 0.145);
    const shinGeo = geo(0.1, 0.44, 0.115);
    const shoeGeo = geo(0.115, 0.085, 0.29);
    const toeGeo = geo(0.117, 0.03, 0.1);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const hip = new THREE.Group();
      hip.position.set(side * 0.105, 0.93, 0.12);
      const thigh = new THREE.Mesh(thighGeo, cloth);
      thigh.position.set(0, -0.22, 0);
      const knee = new THREE.Group();
      knee.position.set(0, -0.44, 0);
      const shin = new THREE.Mesh(shinGeo, cloth);
      shin.position.set(0, -0.22, 0);
      const foot = new THREE.Mesh(shoeGeo, shoe);
      foot.position.set(0, -0.445, -0.07);
      const toe = new THREE.Mesh(toeGeo, band);
      toe.position.set(0, -0.475, -0.17);
      knee.add(shin, foot, toe);
      hip.add(thigh, knee);
      for (const m of [thigh, shin, foot]) m.castShadow = true;
      this.hips.push(hip);
      this.knees.push(knee);
      this.legRoot.add(hip);
    }
    this.worldGroup.add(this.legRoot);

    // ---- Shadow proxy: writes nothing to the colour or depth buffers, only to the shadow map
    const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.disposables.push(ghost);
    this.shadowTorso = new THREE.Mesh(geo(0.42, 0.62, 0.24), ghost);
    this.shadowTorso.castShadow = true;
    this.shadowHead = new THREE.Mesh(geo(0.2, 0.23, 0.2), ghost);
    this.shadowHead.castShadow = true;
    this.worldGroup.add(this.shadowTorso, this.shadowHead);
  }

  /** Attach the arm rig to the camera transform (the overlay shares the main camera). */
  update(dt: number, player: PlayerController, camera: THREE.PerspectiveCamera, x: number, y: number, z: number, yaw: number): void {
    this.armRoot.position.copy(camera.position);
    this.armRoot.quaternion.copy(camera.quaternion);

    const speed = player.horizontalSpeed;
    const state = player.state;
    const phase = (player.stride / 2.45) * Math.PI;
    const swing = Math.sin(phase);
    const sprinting = state === 'ground' && speed > MOVE.walkSpeed + 1.2;
    const move = player.scripted;

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const s = i === 0 ? swing : -swing;
      let target: Pose = HIDDEN;
      if (state === 'scripted' && move) {
        const p = move.t / move.duration;
        const arc = Math.sin(Math.PI * p);
        if (move.kind === 'vault') {
          // Hands plant on the obstacle, then sweep back past the hips.
          target = { x: 0.2 + i * 0.04, y: -0.3 - p * 0.16, z: -0.5 + p * 0.22, rx: 0.15 - arc * 0.2, ry: 0, rz: -0.25 };
        } else {
          // Hands grab the ledge above, then press down as the body rises.
          target = { x: 0.23, y: -0.1 - p * 0.42, z: -0.46, rx: -0.55 + p * 0.9, ry: 0, rz: -0.12 };
        }
      } else if (state === 'wallrun') {
        const wallArm = (player.wallSide > 0 && i === 0) || (player.wallSide < 0 && i === 1);
        target = wallArm
          ? { x: 0.44, y: -0.2 + s * 0.025, z: -0.46, rx: 0.5, ry: -0.55, rz: -0.75 }
          : { x: 0.34, y: -0.46 + s * 0.03, z: -0.42, rx: 0.75, ry: 0, rz: 0.1 };
      } else if (state === 'slide') {
        target = i === 1
          ? { x: 0.42, y: -0.4, z: -0.3, rx: 0.1, ry: 0.2, rz: 0.55 }
          : { x: 0.36, y: -0.5, z: -0.5, rx: 0.85, ry: 0, rz: -0.1 };
      } else if (state === 'air') {
        target = { x: 0.4, y: -0.5, z: -0.44, rx: 0.78, ry: 0, rz: 0.24 };
      } else if (sprinting) {
        // Pumping arms flick through the lower corners of the view.
        target = { x: 0.31, y: -0.47 + s * 0.085, z: -0.4 - s * 0.07, rx: 0.95 + s * 0.4, ry: 0, rz: 0.06 };
      }
      const pose = this.armPose[i];
      const rate = state === 'scripted' ? 18 : 11;
      pose.x = ease(pose.x, target.x, rate, dt);
      pose.y = ease(pose.y, target.y, rate, dt);
      pose.z = ease(pose.z, target.z, rate, dt);
      pose.rx = ease(pose.rx, target.rx, rate, dt);
      pose.ry = ease(pose.ry, target.ry, rate, dt);
      pose.rz = ease(pose.rz, target.rz, rate, dt);
      const arm = this.arms[i];
      arm.position.set(pose.x * side, pose.y, pose.z);
      arm.rotation.set(pose.rx, pose.ry * side, pose.rz * side);
      arm.visible = pose.y > -0.8;
    }

    // ---- Legs
    this.worldGroup.position.set(x, y, z);
    this.worldGroup.rotation.y = yaw;
    const sliding = state === 'slide' || (player.ducked && state === 'ground');
    const legPhase = phase;
    const hipY = sliding ? 0.3 : 0.93;
    for (let i = 0; i < 2; i++) {
      const s = Math.sin(legPhase + (i === 0 ? 0 : Math.PI));
      const hip = this.hips[i];
      const knee = this.knees[i];
      let hipAngle: number;
      let kneeAngle: number;
      if (sliding) {
        hipAngle = i === 0 ? 1.42 : 1.2;
        kneeAngle = i === 0 ? -0.08 : -0.5;
      } else if (state === 'air' || state === 'scripted') {
        hipAngle = i === 0 ? 0.55 : -0.15;
        kneeAngle = i === 0 ? -0.9 : -0.6;
      } else {
        const stride = Math.min(1, speed / 9);
        hipAngle = s * 0.78 * stride;
        kneeAngle = -Math.max(0, -Math.cos(legPhase + (i === 0 ? 0 : Math.PI))) * 1.2 * stride - 0.08;
      }
      hip.position.y = ease(hip.position.y, hipY, 14, dt);
      hip.position.z = ease(hip.position.z, sliding ? -0.1 : 0.12, 14, dt);
      hip.rotation.x = ease(hip.rotation.x, hipAngle, 16, dt);
      knee.rotation.x = ease(knee.rotation.x, kneeAngle, 16, dt);
    }
    this.legRoot.visible = state !== 'scripted';

    // ---- Shadow proxy follows the stance
    const torsoY = sliding ? 0.5 : 1.22;
    this.shadowTorso.position.set(0, ease(this.shadowTorso.position.y, torsoY, 14, dt), sliding ? 0.25 : 0.02);
    this.shadowTorso.rotation.x = ease(this.shadowTorso.rotation.x, sliding ? -1.0 : 0, 14, dt);
    this.shadowHead.position.set(0, this.shadowTorso.position.y + (sliding ? 0.2 : 0.44), sliding ? 0.56 : 0.02);
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
