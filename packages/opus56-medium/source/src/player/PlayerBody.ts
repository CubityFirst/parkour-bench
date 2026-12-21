import * as THREE from 'three';
import type { PlayerController } from './PlayerController.ts';

const damp = (a: number, b: number, k: number): number => a + (b - a) * k;

interface Arm { root: THREE.Group; pose: number[] }
interface Leg { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group; pose: number[] }

/** Low-poly arms and legs, posed procedurally from the runner's state. */
export class PlayerBody {
  /** Legs live in the world, under the runner. Arms hang off the camera. */
  readonly legs = new THREE.Group();
  readonly arms = new THREE.Group();
  private readonly armL: Arm;
  private readonly armR: Arm;
  private readonly legL: Leg;
  private readonly legR: Leg;
  private readonly cloth = new THREE.MeshStandardMaterial({ color: 0xb4bfc9, roughness: 0.9 });
  private readonly glove = new THREE.MeshStandardMaterial({ color: 0xc90c1d, roughness: 0.6 });
  private readonly skin = new THREE.MeshStandardMaterial({ color: 0xc98f6d, roughness: 0.75 });
  private readonly dark = new THREE.MeshStandardMaterial({ color: 0x20262d, roughness: 0.7 });
  private hipHeight = 0.92;

  constructor() {
    this.legs.name = this.arms.name = 'moving';
    this.armL = this.makeArm(-1);
    this.armR = this.makeArm(1);
    this.legL = this.makeLeg(-1);
    this.legR = this.makeLeg(1);
    this.legs.traverse((o) => { o.name = 'moving'; });
    this.arms.traverse((o) => { o.name = 'moving'; });
  }

  private mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number, rx = 0, rz = 0): THREE.Mesh {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    parent.add(m);
    return m;
  }

  /** Forearm along -Z from the elbow, ending in a gloved hand. */
  private makeArm(side: number): Arm {
    const root = new THREE.Group();
    const lie = -Math.PI / 2;
    this.mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.34, 10), this.cloth, root, 0, 0, -0.13, lie);
    // Upper sleeve runs back past the elbow so no pose shows a cut end.
    this.mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.5, 10), this.cloth, root, 0, 0, 0.29, lie);
    this.mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.03, 10), this.dark, root, 0, 0, -0.3, lie);
    this.mesh(new THREE.CapsuleGeometry(0.033, 0.045, 3, 8), this.glove, root, 0, 0, -0.355, lie).scale.x = 1.25;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.019;
      this.mesh(new THREE.CapsuleGeometry(0.0095, 0.028, 2, 6), this.glove, root, x, 0.004, -0.408, lie - 0.35);
      this.mesh(new THREE.CapsuleGeometry(0.0088, 0.022, 2, 6), this.skin, root, x, -0.016, -0.432, lie - 1.25);
    }
    this.mesh(new THREE.CapsuleGeometry(0.011, 0.034, 2, 6), this.glove, root, -side * 0.044, -0.006, -0.37, lie, side * 0.5);
    this.arms.add(root);
    return { root, pose: [side * 0.3, -0.8, -0.3, 0, 0, 0] };
  }

  private makeLeg(side: number): Leg {
    const hip = new THREE.Group(), knee = new THREE.Group(), ankle = new THREE.Group();
    hip.position.set(side * 0.115, 0, 0);
    this.mesh(new THREE.CylinderGeometry(0.088, 0.066, 0.44, 10), this.cloth, hip, 0, -0.21, 0);
    knee.position.y = -0.43;
    this.mesh(new THREE.SphereGeometry(0.067, 10, 8), this.cloth, knee, 0, 0, 0);
    this.mesh(new THREE.CylinderGeometry(0.066, 0.05, 0.38, 10), this.cloth, knee, 0, -0.19, 0);
    ankle.position.y = -0.41;
    this.mesh(new THREE.CapsuleGeometry(0.047, 0.15, 3, 8), this.glove, ankle, 0, -0.025, -0.07, Math.PI / 2);
    this.mesh(new THREE.BoxGeometry(0.098, 0.028, 0.27), this.dark, ankle, 0, -0.07, -0.065);
    this.mesh(new THREE.CylinderGeometry(0.052, 0.05, 0.05, 10), this.dark, ankle, 0, 0.035, 0);
    knee.add(ankle);
    hip.add(knee);
    this.legs.add(hip);
    return { hip, knee, ankle, pose: [0, 0, 0] };
  }

  snap(): void {
    this.armL.pose[1] = this.armR.pose[1] = -0.8;
  }

  update(p: PlayerController, feet: THREE.Vector3, yaw: number, dt: number, elapsed: number): void {
    const k = 1 - Math.exp(-14 * dt);
    const phase = p.stride * Math.PI;
    const pace = Math.min(1, p.speed / 9);
    const swing = Math.sin(phase);

    // Arms: [x, y, z, pitch, yaw, roll] of the elbow in camera space.
    const arm = (a: Arm, side: number, s: number): void => {
      let t: number[];
      switch (p.mode) {
        case 'vault':
          t = side < 0 ? [-0.2, -0.27, -0.3, -0.25, -0.15, 0] : [0.24, -0.34, -0.26, -0.2, 0.2, 0];
          break;
        case 'mantle':
          t = [side * 0.2, -0.32, -0.26, 0.12, side * -0.12, 0];
          break;
        case 'wall':
          t = side === p.wallSide ? [side * 0.17, -0.3, -0.24, 0.35, side * -0.32, 0] : [side * 0.34, -0.5, -0.24, 0.1, 0, 0];
          break;
        case 'line':
          t = [side * 0.27, 0.05, -0.27, 1.1, side * 0.55, 0];
          break;
        case 'slide':
          t = side < 0 ? [-0.36, -0.38, -0.3, 0.15, 0.25, 0] : [0.34, -0.62, -0.2, 0, 0, 0];
          break;
        case 'air':
          t = [side * 0.36, -0.44 + Math.sin(elapsed * 5 + side) * 0.01, -0.28, 0.3, side * -0.1, side * -0.3];
          break;
        default: {
          const show = Math.max(0, (pace - 0.62) / 0.38);
          const pump = swing * s;
          t = [side * (0.27 - 0.03 * pump), -0.86 + show * 0.4 + pump * 0.08, -0.2 - pump * 0.13 * show, 0.55 + pump * 0.3, side * 0.22, 0];
        }
      }
      for (let i = 0; i < 6; i++) a.pose[i] = damp(a.pose[i]!, t[i]!, k);
      const [x, y, z, rx, ry, rz] = a.pose as [number, number, number, number, number, number];
      a.root.position.set(x, y, z);
      a.root.rotation.set(rx, ry, rz);
      a.root.visible = y > -0.78;
    };
    arm(this.armL, -1, 1);
    arm(this.armR, 1, -1);

    // Legs: hip and knee bend. Positive hip pitch swings the thigh forward.
    let hip = 0.92;
    const leg = (l: Leg, s: number): void => {
      let t: number[];
      switch (p.mode) {
        case 'slide': t = s > 0 ? [1.5, -0.12, 0.1] : [1.62, -0.75, 0.1]; hip = 0.2; break;
        case 'line': t = s > 0 ? [1.2, -0.5, -0.3] : [0.95, -0.7, -0.3]; break;
        case 'vault': t = s > 0 ? [1.5, -0.9, 0] : [1.2, -1.2, 0]; break;
        case 'mantle': t = s > 0 ? [1.3, -1.6, 0] : [0.2, -0.5, 0]; break;
        case 'air': t = s > 0 ? [0.75, -0.8, -0.2] : [-0.1, -0.7, -0.4]; break;
        default: {
          const sw = swing * s;
          const lift = Math.max(0, Math.cos(phase) * s);
          t = p.crouched ? [1.1 + sw * 0.4, -1.7, 0.4] : [sw * 0.75 * pace + 0.12 * pace, -(0.12 + lift * 1.3) * pace, 0.1];
          hip = p.crouched ? 0.45 : 0.9;
        }
      }
      for (let i = 0; i < 3; i++) l.pose[i] = damp(l.pose[i]!, t[i]!, p.mode === 'run' || p.mode === 'wall' ? 1 - Math.exp(-26 * dt) : k);
      l.hip.rotation.x = l.pose[0]!;
      l.knee.rotation.x = l.pose[1]!;
      l.ankle.rotation.x = l.pose[2]!;
    };
    leg(this.legL, 1);
    leg(this.legR, -1);
    this.hipHeight = damp(this.hipHeight, hip, k);
    this.legs.position.copy(feet);
    this.legs.position.y += this.hipHeight;
    // Hips sit a little behind the eyes so looking down shows the feet.
    this.legs.position.x += Math.sin(yaw) * 0.16;
    this.legs.position.z += Math.cos(yaw) * 0.16;
    this.legs.rotation.y = yaw;
  }
}
