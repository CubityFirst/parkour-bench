import * as THREE from 'three';
import { MaterialLibrary } from '../world/materials';
import { clamp, damp } from '../utils/math';
import { PlayerController } from './PlayerController';

interface ArmPose {
  rx: number;
  ry: number;
  rz: number;
}

function overlayMat(base: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const m = base.clone();
  m.depthTest = true;
  m.depthWrite = true;
  m.fog = false;
  return m;
}

/**
 * Subtle first-person body feedback:
 *  - low-poly arms/hands rendered in a dedicated camera-space overlay pass
 *    (sprinting pump, slide tuck, wall reach, vault push, mantle pull)
 *  - a world-space torso/legs rig that only appears when looking straight down
 */
export class PlayerBody {
  /** Camera-space scene rendered over the main world with a cleared depth buffer. */
  readonly overlayScene = new THREE.Scene();
  private readonly overlayCamera = new THREE.PerspectiveCamera(78, 16 / 9, 0.02, 6);

  private readonly rig: THREE.Group;
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;

  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly leftPose: ArmPose = { rx: -1.28, ry: 0.12, rz: 0 };
  private readonly rightPose: ArmPose = { rx: -1.28, ry: -0.12, rz: 0 };
  private armPhase = 0;
  private elapsed = 0;
  private visibleBlend = 0;
  private armsVisible = false;

  constructor(scene: THREE.Scene, mats: MaterialLibrary) {
    this.overlayScene.name = 'ViewModel';
    this.overlayScene.add(new THREE.HemisphereLight(0xf2f8ff, 0x7f8b99, 2.2));
    const key = new THREE.DirectionalLight(0xfff5e8, 2.4);
    key.position.set(-0.8, 1.4, 0.6);
    this.overlayScene.add(key);
    const rim = new THREE.DirectionalLight(0xbfe2ff, 0.9);
    rim.position.set(0.9, 0.5, -0.4);
    this.overlayScene.add(rim);

    // ---------------- View-model arms ----------------
    const sleeve = overlayMat(mats.sleeve);
    const skin = overlayMat(mats.skin);
    const red = overlayMat(mats.red);
    const dark = overlayMat(mats.charcoal);

    const sleeveGeo = new THREE.BoxGeometry(0.096, 0.096, 0.38);
    const stripeGeo = new THREE.BoxGeometry(0.1, 0.1, 0.024);
    const cuffGeo = new THREE.BoxGeometry(0.104, 0.104, 0.04);
    const handGeo = new THREE.BoxGeometry(0.088, 0.068, 0.13);
    const knuckleGeo = new THREE.BoxGeometry(0.092, 0.028, 0.05);

    const makeArm = (side: -1 | 1): THREE.Group => {
      const g = new THREE.Group();
      // Shoulders sit low and wide so sleeves enter from the bottom corners, not mid-screen.
      g.position.set(side * 0.39, -0.46, -0.28);
      const add = (geo: THREE.BufferGeometry, mat: THREE.Material, z: number): void => {
        const m = new THREE.Mesh(geo, mat);
        m.position.z = z;
        g.add(m);
      };
      add(sleeveGeo, sleeve, -0.19);
      add(stripeGeo, red, -0.35);
      add(cuffGeo, dark, -0.39);
      add(handGeo, skin, -0.47);
      add(knuckleGeo, dark, -0.52);
      g.visible = false;
      this.overlayScene.add(g);
      return g;
    };
    this.leftArm = makeArm(-1);
    this.rightArm = makeArm(1);
    this.leftArm.rotation.set(this.leftPose.rx, this.leftPose.ry, this.leftPose.rz);
    this.rightArm.rotation.set(this.rightPose.rx, this.rightPose.ry, this.rightPose.rz);

    // ---------------- World-space torso / legs ----------------
    this.rig = new THREE.Group();
    this.rig.name = 'PlayerTorso';
    this.rig.visible = false;

    const matSuit = mats.offWhite;
    const matPants = mats.charcoal;
    const matShoe = mats.red;
    const matSole = mats.sleeve;

    // Waist-down rig: a cropped jacket hem, dark runner pants and red trainers.
    // Keeping the upper torso out of view lets players glance down at their feet
    // without a blocky chest filling the middle of the screen.
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.22), matSuit);
    hem.position.set(0, 0.965, 0.01);
    this.rig.add(hem);
    const hemStripe = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.17, 0.02), mats.red);
    hemStripe.position.set(0, 0.965, -0.102);
    this.rig.add(hemStripe);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.072, 0.235), mats.charcoal);
    belt.position.set(0, 0.855, 0.01);
    this.rig.add(belt);
    for (const side of [-1, 1]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.02), mats.offWhite);
      pocket.position.set(side * 0.11, 0.94, -0.103);
      this.rig.add(pocket);
    }

    const makeLeg = (side: -1 | 1): THREE.Group => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.1, 0.86, 0.01);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.6, 0.17), matPants);
      thigh.position.set(0, -0.3, 0);
      leg.add(thigh);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.115, 0.3), matShoe);
      shoe.position.set(0, -0.68, -0.065);
      leg.add(shoe);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.04, 0.31), matSole);
      sole.position.set(0, -0.755, -0.065);
      leg.add(sole);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.06), matSole);
      stripe.position.set(0, -0.63, -0.16);
      leg.add(stripe);
      this.rig.add(leg);
      return leg;
    };
    this.leftLeg = makeLeg(-1);
    this.rightLeg = makeLeg(1);

    this.rig.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
    scene.add(this.rig);
  }

  hide(): void {
    this.rig.visible = false;
    this.setArmsVisible(false);
  }

  setArmsVisible(visible: boolean): void {
    this.armsVisible = visible;
    this.leftArm.visible = visible;
    this.rightArm.visible = visible;
  }

  /** Point the world-space rig at a pose without running the full animation step. */
  snapRigTo(x: number, y: number, z: number, yaw: number): void {
    this.rig.position.set(x, y, z);
    this.rig.rotation.y = yaw;
  }

  /** Instantly hide the look-down rig (used when teleporting/respawning). */
  resetRig(): void {
    this.visibleBlend = 0;
    this.rig.visible = false;
  }

  /** Render the first-person arms over the already-rendered world. */
  renderOverlay(renderer: THREE.WebGLRenderer, mainCamera: THREE.PerspectiveCamera): void {
    if (!this.armsVisible) return;
    this.overlayCamera.fov = mainCamera.fov;
    this.overlayCamera.aspect = mainCamera.aspect;
    this.overlayCamera.updateProjectionMatrix();
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.overlayScene, this.overlayCamera);
    renderer.autoClear = prevAutoClear;
  }

  update(dt: number, player: PlayerController, cameraYaw: number, cameraPitch: number, active: boolean): void {
    this.elapsed += dt;
    this.armPhase += dt * Math.max(0, player.speed) * 1.5;

    const b = player.body;
    const mode = player.motionState;
    const sliding = player.sliding;
    const wall = player.isWallRunning;
    const speed = player.speed;
    const grounded = b.grounded;

    // ---------------- World rig visibility & placement ----------------
    const showRig = active && !sliding && !wall && mode === 'normal' && cameraPitch < -0.72;
    this.visibleBlend = damp(this.visibleBlend, showRig ? 1 : 0, 16, dt);
    this.rig.visible = this.visibleBlend > 0.04;
    if (this.rig.visible) {
      // Place the waist-down rig slightly ahead of the camera so a steep glance
      // down shows the jacket hem, legs and red trainers near the bottom of the view.
      const forwardX = -Math.sin(cameraYaw);
      const forwardZ = -Math.cos(cameraYaw);
      this.rig.position.set(b.x + forwardX * 0.34, b.y, b.z + forwardZ * 0.34);
      this.rig.rotation.y = cameraYaw;
      const swing = grounded && speed > 0.6 ? Math.sin(this.armPhase) * clamp(speed / 9.9, 0.25, 1) * 0.42 : 0;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.rig.scale.setScalar(0.55 + 0.45 * this.visibleBlend);
    }

    // ---------------- Arm poses ----------------
    // Local arm points along -Z. Positive ry swings the left arm outward (-X),
    // negative ry swings the right arm outward (+X); opposite signs reach inward.
    const lTarget: ArmPose = { rx: -1.28, ry: 0.12, rz: 0 };
    const rTarget: ArmPose = { rx: -1.28, ry: -0.12, rz: 0 };

    const sprinting = player.sprintingNow;
    const moving = grounded && speed > 0.9 && mode === 'normal' && !sliding;
    const swing = Math.sin(this.armPhase);
    const breath = Math.sin(this.elapsed * 1.7) * 0.015;

    if (mode === 'vault') {
      // Both hands plant forward and slightly inward as the runner clears the barrier.
      const lift = 1 - Math.abs(player.actionProgress - 0.45) * 1.2;
      const k = clamp(lift, 0, 1);
      lTarget.rx = -0.12 - 0.06 * (1 - k);
      lTarget.ry = -0.24;
      lTarget.rz = 0.1;
      rTarget.rx = -0.12 - 0.06 * (1 - k);
      rTarget.ry = 0.24;
      rTarget.rz = -0.1;
    } else if (mode === 'mantle') {
      // Reach up and pull over the ledge.
      const p = player.actionProgress;
      const reach = 1 - p * 0.55;
      lTarget.rx = 0.18 - 0.34 * (1 - reach);
      lTarget.ry = -0.24;
      lTarget.rz = 0.06;
      rTarget.rx = 0.18 - 0.34 * (1 - reach);
      rTarget.ry = 0.24;
      rTarget.rz = -0.06;
    } else if (wall) {
      // The wall-side arm reaches toward the red surface; the free arm stays tucked for balance.
      if (player.wallRunSide > 0) {
        rTarget.rx = 0.08;
        rTarget.ry = -0.82;
        rTarget.rz = 0.1;
        lTarget.rx = -1.08 + swing * 0.12;
        lTarget.ry = 0.16;
      } else {
        lTarget.rx = 0.08;
        lTarget.ry = 0.82;
        lTarget.rz = -0.1;
        rTarget.rx = -1.08 - swing * 0.12;
        rTarget.ry = -0.16;
      }
    } else if (sliding) {
      // Tuck both hands low and out of the way while sliding under obstacles.
      lTarget.rx = -1.34;
      lTarget.ry = 0.14;
      rTarget.rx = -1.26;
      rTarget.ry = -0.14;
    } else if (moving) {
      const amp = sprinting ? 0.38 : 0.24;
      const base = sprinting ? -0.46 : -0.62;
      const sway = Math.sin(this.armPhase * 0.5) * 0.03;
      lTarget.rx = base + swing * amp + sway;
      lTarget.ry = 0.12;
      lTarget.rz = -0.05;
      rTarget.rx = base - swing * amp + sway;
      rTarget.ry = -0.12;
      rTarget.rz = 0.05;
    } else {
      // Idle: hands hang just outside the frame; breathing keeps them alive.
      lTarget.rx = -1.28 + breath;
      rTarget.rx = -1.28 - breath;
    }

    const rate = mode === 'vault' || mode === 'mantle' ? 18 : 12;
    this.leftPose.rx = damp(this.leftPose.rx, lTarget.rx, rate, dt);
    this.leftPose.ry = damp(this.leftPose.ry, lTarget.ry, rate, dt);
    this.leftPose.rz = damp(this.leftPose.rz, lTarget.rz, rate, dt);
    this.rightPose.rx = damp(this.rightPose.rx, rTarget.rx, rate, dt);
    this.rightPose.ry = damp(this.rightPose.ry, rTarget.ry, rate, dt);
    this.rightPose.rz = damp(this.rightPose.rz, rTarget.rz, rate, dt);

    this.leftArm.rotation.set(this.leftPose.rx, this.leftPose.ry, this.leftPose.rz);
    this.rightArm.rotation.set(this.rightPose.rx, this.rightPose.ry, this.rightPose.rz);
  }
}
