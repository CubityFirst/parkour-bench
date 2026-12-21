import {
  BoxGeometry, CapsuleGeometry, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial, type PerspectiveCamera, Scene, Vector3,
} from 'three';
import type { PlayerState } from './PlayerState';
import { SUN_DIR } from '../world/Sky';

const damp = MathUtils.damp;
const UP = new Vector3(0, 1, 0);

interface Arm { root: Group; hand: Group; side: 1 | -1; at: Vector3; target: Vector3; }
interface Leg { thigh: Mesh; shin: Mesh; shoe: Group; side: 1 | -1; foot: Vector3; target: Vector3; }

/**
 * Low-poly arms and legs, drawn in their own pass so they never poke through walls.
 * Arms live in camera space; legs only follow the view's heading, so looking down reveals them.
 */
export class PlayerBody {
  readonly scene = new Scene();
  private readonly arms: Arm[];
  private readonly legs: Leg[];
  private readonly armRig = new Group();
  private readonly legRig = new Group();
  private lean = 0;

  constructor() {
    const sleeve = new MeshStandardMaterial({ color: '#eef1f5', roughness: 0.85, flatShading: true });
    const skin = new MeshStandardMaterial({ color: '#c98d68', roughness: 0.7, flatShading: true });
    const glove = new MeshStandardMaterial({ color: '#d9111c', roughness: 0.55, flatShading: true });
    const dark = new MeshStandardMaterial({ color: '#20262e', roughness: 0.6, flatShading: true });

    this.scene.add(new HemisphereLight('#cfe6ff', '#aab4c0', 1.9));
    const sun = new DirectionalLight('#fff4e2', 2.6);
    sun.position.copy(SUN_DIR);
    this.scene.add(sun, this.armRig, this.legRig);

    const makeArm = (side: 1 | -1): Arm => {
      const root = new Group(), hand = new Group();
      const forearm = new Mesh(new CapsuleGeometry(0.046, 0.8, 3, 8), sleeve);
      // Long enough that the elbow end always stays out of view.
      forearm.position.y = -0.45;
      forearm.scale.set(1, 1, 0.9);
      const cuff = new Mesh(new CapsuleGeometry(0.043, 0.03, 2, 8), dark);
      cuff.position.y = -0.015;
      const palm = new Mesh(new BoxGeometry(0.078, 0.09, 0.036), glove);
      palm.position.y = 0.075;
      hand.add(palm);
      for (let i = 0; i < 4; i++) {
        const finger = new Mesh(new CapsuleGeometry(0.0095, 0.045 - Math.abs(i - 1.4) * 0.006, 2, 6), skin);
        finger.position.set(-0.029 + i * 0.0193, 0.142, -0.011);
        finger.rotation.x = -0.5;
        hand.add(finger);
      }
      const thumb = new Mesh(new CapsuleGeometry(0.011, 0.035, 2, 6), skin);
      thumb.position.set(-side * 0.05, 0.085, -0.012);
      thumb.rotation.z = side * 0.7;
      hand.add(thumb);
      root.add(forearm, cuff, hand);
      this.armRig.add(root);
      const at = new Vector3(side * 0.3, -0.75, -0.3);
      return { root, hand, side, at, target: at.clone() };
    };
    this.arms = [makeArm(1), makeArm(-1)];

    const makeLeg = (side: 1 | -1): Leg => {
      const thigh = new Mesh(new CapsuleGeometry(0.085, 0.34, 3, 8), sleeve);
      const shin = new Mesh(new CapsuleGeometry(0.062, 0.34, 3, 8), sleeve);
      const shoe = new Group();
      const upper = new Mesh(new BoxGeometry(0.1, 0.085, 0.25), glove);
      upper.position.set(0, 0.02, -0.06);
      const sole = new Mesh(new BoxGeometry(0.108, 0.032, 0.275), dark);
      sole.position.set(0, -0.035, -0.06);
      const toe = new Mesh(new BoxGeometry(0.092, 0.05, 0.05), dark);
      toe.position.set(0, 0, -0.19);
      shoe.add(upper, sole, toe);
      this.legRig.add(thigh, shin, shoe);
      const foot = new Vector3(side * 0.12, -1.6, 0);
      return { thigh, shin, shoe, side, foot, target: foot.clone() };
    };
    this.legs = [makeLeg(1), makeLeg(-1)];
  }

  update(s: PlayerState, camera: PerspectiveCamera, yaw: number, phase: number, dt: number): void {
    this.armRig.position.copy(camera.position);
    this.armRig.quaternion.copy(camera.quaternion);
    this.legRig.position.copy(camera.position);
    this.legRig.rotation.set(0, yaw, 0);
    this.poseArms(s, yaw, phase, dt);
    this.poseLegs(s, phase, dt);
  }

  private poseArms(s: PlayerState, yaw: number, phase: number, dt: number): void {
    const p = s.actionProgress;
    const run = MathUtils.smoothstep(s.speed, 5.5, 9);
    const wallSide = Math.sign(s.wallNormal.x * Math.cos(yaw) - s.wallNormal.z * Math.sin(yaw));
    for (const arm of this.arms) {
      const { side, target, at } = arm;
      let curl = 0.7;
      let rate = 14;
      switch (s.mode) {
        case 'vault': {
          // Both palms plant on the obstacle, then are left behind.
          const plant = Math.sin(Math.min(1, p * 1.25) * Math.PI);
          target.set(side * (0.24 + p * 0.1), -0.62 + plant * 0.3, -0.5 + p * 0.24);
          curl = -0.9;
          break;
        }
        case 'mantle':
          target.set(side * 0.27, p < 0.4 ? -0.06 - p * 0.3 : -0.18 - (p - 0.4) * 1.0, -0.5 + p * 0.12);
          curl = -0.7;
          rate = 24;
          break;
        case 'wall':
          // The hand next to the wall (opposite its normal) trails along it.
          if (side !== wallSide) target.set(side * 0.44, -0.1 + Math.sin(phase * 2) * 0.02, -0.46);
          else target.set(side * 0.36, -0.38 + Math.sin(phase) * 0.05, -0.42);
          curl = -0.3;
          break;
        case 'zip':
          target.set(side * 0.075, 0.25, -0.46);
          curl = 1.2;
          rate = 20;
          break;
        case 'slide':
          target.set(side * 0.42, side > 0 ? -0.36 : -0.27, -0.42);
          curl = -0.2;
          break;
        case 'air':
          target.set(side * 0.44, -0.4 + MathUtils.clamp(-s.vel.y * 0.014, -0.05, 0.12), -0.46);
          curl = 0.2;
          break;
        default: {
          const swing = Math.sin(phase + (side > 0 ? 0 : Math.PI));
          target.set(side * (0.31 - Math.max(0, swing) * 0.07), -0.72 + run * (0.3 + swing * 0.12), -0.4 - swing * 0.1 * run);
        }
      }
      at.x = damp(at.x, target.x, rate, dt);
      at.y = damp(at.y, target.y, rate, dt);
      at.z = damp(at.z, target.z, rate, dt);
      arm.root.position.copy(at);
      // Point the forearm from an imagined elbow, low and outside the view, to the wrist.
      const elbow = s.mode === 'zip' ? new Vector3(side * 0.24, -0.12, -0.2) : new Vector3(side * 0.42, at.y - 0.26, at.z + 0.26);
      arm.root.quaternion.setFromUnitVectors(UP, at.clone().sub(elbow).normalize());
      arm.hand.rotation.x = damp(arm.hand.rotation.x, -curl * 0.6, 14, dt);
    }
  }

  private poseLegs(s: PlayerState, phase: number, dt: number): void {
    this.lean = damp(this.lean, s.mode === 'slide' ? 1 : s.mode === 'zip' ? 0.75 : 0, 12, dt);
    const hipY = -0.78 + this.lean * 0.3;
    // Hips sit behind the eyes, so looking straight ahead never shows the legs.
    const hip = new Vector3(0, hipY, 0.16);
    const floor = -(s.height - 0.14) + 0.06;
    for (const leg of this.legs) {
      const { side, target, foot } = leg;
      const swing = Math.sin(phase + (side > 0 ? Math.PI : 0));
      const lift = Math.max(0, Math.cos(phase + (side > 0 ? Math.PI : 0)));
      const go = Math.min(1, s.speed / 8);
      if (s.mode === 'slide') target.set(side * 0.15, side > 0 ? -0.5 : -0.57, side > 0 ? -1.0 : -0.72);
      else if (s.mode === 'zip') target.set(side * 0.13 + Math.sin(phase + side) * 0.02, side > 0 ? -0.92 : -1.05, side > 0 ? -0.82 : -0.62);
      else if (s.mode === 'air') target.set(side * 0.13, floor + 0.28, side > 0 ? -0.42 : 0.14);
      else if (s.mode === 'vault' || s.mode === 'mantle') target.set(side * 0.2, -0.95, -0.12);
      else target.set(side * 0.12, floor + lift * 0.24 * go, -0.06 - swing * 0.42 * go);
      foot.x = damp(foot.x, target.x, 18, dt);
      foot.y = damp(foot.y, target.y, 18, dt);
      foot.z = damp(foot.z, target.z, 18, dt);

      const h = hip.clone();
      h.x = side * 0.11;
      // Two-bone solve with the knee bending forward.
      const reach = foot.clone().sub(h);
      const bone = 0.46;
      const len = Math.min(reach.length(), bone * 1.98);
      const bend = Math.sqrt(Math.max(0, bone * bone - (len * len) / 4));
      const dir = reach.normalize();
      const end = h.clone().addScaledVector(dir, len);
      const fwd = new Vector3(0, dir.z, -dir.y).normalize();
      if (fwd.z > 0) fwd.negate();
      const knee = h.clone().addScaledVector(dir, len / 2).addScaledVector(fwd, bend);
      this.bone(leg.thigh, h, knee);
      this.bone(leg.shin, knee, end);
      leg.shoe.position.copy(end);
      leg.shoe.rotation.x = s.mode === 'slide' || s.mode === 'zip' ? 0.75 : s.mode === 'air' ? -0.3 : swing * 0.25 * go;
    }
  }

  private bone(mesh: Mesh, a: Vector3, b: Vector3): void {
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  }
}
