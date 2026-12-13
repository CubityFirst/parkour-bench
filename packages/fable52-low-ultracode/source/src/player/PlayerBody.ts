import * as THREE from 'three';
import { TUNING } from '../config';
import type { IPlayerBody, PlayerEvent, PlayerState, Settings } from '../types';

const TWO_PI = Math.PI * 2;

/**
 * The arms are modelled at roughly real size and then scaled down and kept
 * very close to the camera. Everything stays inside the player's collision
 * radius (0.35 m), so the arms can never poke into world geometry even with
 * normal depth testing. Requires camera.near <= ~0.1.
 */
const ARM_SCALE = 0.4;

const HIP_HEIGHT = 0.94;
const HIP_HALF_WIDTH = 0.11;
const THIGH_LENGTH = 0.45;
const SHIN_LENGTH = 0.44;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

interface Leg {
  hip: THREE.Group;
  knee: THREE.Group;
}

/**
 * Low-poly runner body: camera-attached arms and world-space legs.
 * Entirely procedural; reads PlayerState only.
 */
export class PlayerBody implements IPlayerBody {
  private readonly camera: THREE.PerspectiveCamera;

  private readonly armRoot = new THREE.Group();
  private readonly arms: THREE.Group[] = []; // [left, right]
  /** x, y, z, rx, ry, rz for each arm (left then right). */
  private readonly armCur = new Float32Array(12);
  private readonly armTgt = new Float32Array(12);

  private readonly legRoot = new THREE.Group();
  private readonly hips = new THREE.Group();
  private readonly legs: Leg[] = []; // [left, right]
  /** thigh, knee angle for each leg (left then right). */
  private readonly legCur = new Float32Array(4);
  private readonly legTgt = new Float32Array(4);

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private phase = 0;
  private sprintWeight = 0;
  private slideWeight = 0;
  private visible = true;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    // Camera children only render if the camera itself is in the scene graph.
    if (!camera.parent) scene.add(camera);

    const sleeve = this.mat(0xf2f3f5, 0.85);
    const glove = this.mat(0xd9261c, 0.6);
    const skin = this.mat(0xd9a27e, 0.7);
    const trousers = this.mat(0x2b2f36, 0.9);
    const shirt = this.mat(0xf2f3f5, 0.85);
    const shoe = this.mat(0xd9261c, 0.6);
    const sole = this.mat(0xf5f5f5, 0.8);

    // ------------------------------------------------------------- arms
    // Each arm group has its origin at the wrist; the forearm trails along
    // local +Z (back towards the elbow) and the hand points along local -Z.
    const forearmGeo = this.geo(new THREE.CylinderGeometry(0.052, 0.036, 0.38, 7).rotateX(Math.PI / 2));
    const cuffGeo = this.geo(new THREE.BoxGeometry(0.086, 0.072, 0.04));
    const palmGeo = this.geo(new THREE.BoxGeometry(0.09, 0.04, 0.1));
    const fingersGeo = this.geo(new THREE.BoxGeometry(0.084, 0.03, 0.065));
    const thumbGeo = this.geo(new THREE.BoxGeometry(0.028, 0.03, 0.065));

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const arm = new THREE.Group();

      const forearm = new THREE.Mesh(forearmGeo, sleeve);
      forearm.position.z = 0.23;
      const cuff = new THREE.Mesh(cuffGeo, glove);
      cuff.position.z = 0.03;
      const palm = new THREE.Mesh(palmGeo, glove);
      palm.position.z = -0.045;
      const fingers = new THREE.Mesh(fingersGeo, skin);
      fingers.position.set(0, -0.008, -0.122);
      fingers.rotation.x = -0.25;
      const thumb = new THREE.Mesh(thumbGeo, skin);
      thumb.position.set(-side * 0.056, -0.006, -0.06);
      thumb.rotation.y = -side * 0.5;

      arm.add(forearm, cuff, palm, fingers, thumb);
      this.arms.push(arm);
      this.armRoot.add(arm);
    }
    this.armRoot.scale.setScalar(ARM_SCALE);
    this.armRoot.traverse((o) => {
      o.castShadow = false;
      o.receiveShadow = false;
    });
    camera.add(this.armRoot);

    // ------------------------------------------------------------- legs
    const thighGeo = this.geo(new THREE.BoxGeometry(0.14, THIGH_LENGTH, 0.15));
    const shinGeo = this.geo(new THREE.BoxGeometry(0.11, SHIN_LENGTH, 0.12));
    const shoeGeo = this.geo(new THREE.BoxGeometry(0.11, 0.07, 0.28));
    const soleGeo = this.geo(new THREE.BoxGeometry(0.118, 0.03, 0.29));
    const toeGeo = this.geo(new THREE.BoxGeometry(0.112, 0.03, 0.08));
    const pelvisGeo = this.geo(new THREE.BoxGeometry(0.34, 0.14, 0.2));
    const torsoGeo = this.geo(new THREE.BoxGeometry(0.36, 0.2, 0.2));

    const pelvis = new THREE.Mesh(pelvisGeo, trousers);
    pelvis.position.set(0, 0.03, 0.04);
    const torso = new THREE.Mesh(torsoGeo, shirt);
    torso.position.set(0, 0.2, 0.06);
    this.hips.add(pelvis, torso);

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const hip = new THREE.Group();
      hip.position.set(side * HIP_HALF_WIDTH, 0, 0);
      const thigh = new THREE.Mesh(thighGeo, trousers);
      thigh.position.y = -THIGH_LENGTH / 2;
      const knee = new THREE.Group();
      knee.position.y = -THIGH_LENGTH;
      const shin = new THREE.Mesh(shinGeo, trousers);
      shin.position.y = -SHIN_LENGTH / 2;
      const shoeMesh = new THREE.Mesh(shoeGeo, shoe);
      shoeMesh.position.set(0, -SHIN_LENGTH + 0.005, -0.07);
      const soleMesh = new THREE.Mesh(soleGeo, sole);
      soleMesh.position.set(0, -SHIN_LENGTH - 0.04, -0.07);
      const toeMesh = new THREE.Mesh(toeGeo, sole);
      toeMesh.position.set(0, -SHIN_LENGTH + 0.03, -0.175);
      knee.add(shin, shoeMesh, soleMesh, toeMesh);
      hip.add(thigh, knee);
      this.hips.add(hip);
      this.legs.push({ hip, knee });
    }
    this.hips.position.y = HIP_HEIGHT;
    this.legRoot.add(this.hips);
    this.legRoot.traverse((o) => {
      o.castShadow = true;
      o.receiveShadow = false;
    });
    scene.add(this.legRoot);

    // Start in the idle pose.
    this.setArmTarget(0, 0.3, -0.64, -0.3, 0.35, 0.25, 0);
    this.setArmTarget(1, 0.3, -0.64, -0.3, 0.35, 0.25, 0);
    this.armCur.set(this.armTgt);
    this.applyArms();
  }

  update(dt: number, state: PlayerState, events: readonly PlayerEvent[], _settings: Settings): void {
    if (dt > 0.05) dt = 0.05;
    const mode = state.mode;
    const speed = state.speed;

    let snap = false;
    for (let i = 0; i < events.length; i++) {
      if (events[i].type === 'respawn') snap = true;
    }

    // Shared stride phase, advanced by distance travelled on a surface.
    const sprintFrac = clamp((speed - TUNING.walkSpeed) / (TUNING.sprintSpeed - TUNING.walkSpeed), 0, 1);
    if (mode === 'ground' || mode === 'wallrun') {
      const strideLength = 3.2 + 1.4 * sprintFrac;
      this.phase = (this.phase + (speed * dt * TWO_PI) / strideLength) % TWO_PI;
    }
    const swing = Math.sin(this.phase);

    // ---------------------------------------------------------------- arms
    const p = clamp(state.actionProgress, 0, 1);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      switch (mode) {
        case 'vault':
          // Hands plant ahead, then travel down/back as the body passes over.
          this.setArmTarget(i, 0.2, -0.36 - 0.22 * p, -0.56 + 0.28 * p, 0.45, 0.15, 0);
          break;
        case 'mantle':
          // Hands grab the ledge above, then push down past the hips.
          this.setArmTarget(i, 0.22, -0.2 - 0.46 * p, -0.5 + 0.12 * p, 0.75 - 0.5 * p, 0.12, 0);
          break;
        case 'wallrun':
          if (state.wallSide === side) {
            // Wall-side hand reaches out, palm turned to the wall.
            this.setArmTarget(i, 0.52, -0.22, -0.5, 0.25, 0.75, 1.1);
          } else {
            this.setArmTarget(i, 0.36, -0.6, -0.34, 0.5, 0.3, 0);
          }
          break;
        case 'slide':
          this.setArmTarget(i, 0.46, -0.52, -0.2, -0.25, 0.5, 0);
          break;
        case 'air': {
          const lift = clamp(Math.abs(state.velocity.y) * 0.008, 0, 0.13);
          this.setArmTarget(i, 0.38, -0.56 + lift, -0.4, 0.55, 0.35, 0);
          break;
        }
        default:
          this.setArmTarget(i, 0.3, -0.64, -0.3, 0.35, 0.25, 0);
      }
    }
    let sprintTarget = 0;
    if (mode === 'ground') {
      if (state.sprinting && speed > TUNING.walkSpeed * 0.9) sprintTarget = 1;
      else if (speed > 1) sprintTarget = 0.2;
    }
    this.sprintWeight = damp(this.sprintWeight, sprintTarget, 8, dt);

    const armRate = snap ? 1 : 1 - Math.exp(-16 * dt);
    for (let k = 0; k < 12; k++) {
      this.armCur[k] += (this.armTgt[k] - this.armCur[k]) * armRate;
    }
    this.applyArms();
    // Sprint pump layered on top: each arm swings opposite to its leg, the
    // forward hand just entering the bottom of the view.
    const w = this.sprintWeight;
    if (w > 0.001) {
      for (let i = 0; i < 2; i++) {
        const s = (i === 0 ? 1 : -1) * swing;
        const arm = this.arms[i];
        arm.position.y += w * (0.13 + 0.15 * s);
        arm.position.z += w * (-0.1 - 0.12 * s);
        arm.rotation.x += w * (0.3 + 0.35 * s);
      }
    }

    // ---------------------------------------------------------------- legs
    // Follow the camera's interpolated feet position when it is published
    // (FirstPersonCamera), so legs and view never judder against each other.
    const feet = this.camera.userData.feet as THREE.Vector3 | undefined;
    if (feet && feet.isVector3) this.legRoot.position.copy(feet);
    else this.legRoot.position.copy(state.position);
    this.legRoot.rotation.y = state.yaw;

    this.slideWeight = snap ? (mode === 'slide' ? 1 : 0) : damp(this.slideWeight, mode === 'slide' ? 1 : 0, 12, dt);
    const sw = this.slideWeight;
    this.hips.position.y = HIP_HEIGHT + (0.26 - HIP_HEIGHT) * sw;
    this.hips.position.z = 0.1 * sw;

    const t = this.legTgt;
    switch (mode) {
      case 'slide':
        // Left leg stretched out ahead, right knee raised.
        t[0] = 1.35; t[1] = -0.15;
        t[2] = 1.9; t[3] = -1.1;
        break;
      case 'air':
        t[0] = 0.5; t[1] = -0.9;
        t[2] = -0.15; t[3] = -0.5;
        break;
      case 'vault':
        t[0] = 1.1; t[1] = -1.3;
        t[2] = 0.9; t[3] = -1.0;
        break;
      case 'mantle':
        t[0] = 0.8; t[1] = -1.2;
        t[2] = 0.1; t[3] = -0.3;
        break;
      default: {
        // Run cycle: thigh swings with the stride, knee folds on the back swing.
        const amp = clamp(speed / TUNING.sprintSpeed, 0, 1) * 0.8;
        const c = Math.cos(this.phase);
        t[0] = -swing * amp; t[1] = -amp * 0.75 * (1 + c);
        t[2] = swing * amp; t[3] = -amp * 0.75 * (1 - c);
      }
    }
    const legRate = snap ? 1 : 1 - Math.exp(-20 * dt);
    for (let k = 0; k < 4; k++) {
      this.legCur[k] += (t[k] - this.legCur[k]) * legRate;
    }
    for (let i = 0; i < 2; i++) {
      // Positive rotation.x swings the leg forward (-Z); negative knee bends back.
      this.legs[i].hip.rotation.x = this.legCur[i * 2];
      this.legs[i].knee.rotation.x = this.legCur[i * 2 + 1];
    }
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.armRoot.visible = visible;
    this.legRoot.visible = visible;
  }

  dispose(): void {
    this.armRoot.removeFromParent();
    this.legRoot.removeFromParent();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.visible = false;
  }

  /** Pose is given for the right arm; it is mirrored for the left (index 0). */
  private setArmTarget(index: number, x: number, y: number, z: number, rx: number, ry: number, rz: number): void {
    const side = index === 0 ? -1 : 1;
    const o = index * 6;
    const t = this.armTgt;
    t[o] = x * side;
    t[o + 1] = y;
    t[o + 2] = z;
    t[o + 3] = rx;
    t[o + 4] = ry * side;
    t[o + 5] = rz * side;
  }

  private applyArms(): void {
    const c = this.armCur;
    for (let i = 0; i < 2; i++) {
      const o = i * 6;
      const arm = this.arms[i];
      arm.position.set(c[o], c[o + 1], c[o + 2]);
      arm.rotation.set(c[o + 3], c[o + 4], c[o + 5]);
    }
  }

  private mat(color: number, roughness: number): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, flatShading: true });
    this.materials.push(m);
    return m;
  }

  private geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }
}
