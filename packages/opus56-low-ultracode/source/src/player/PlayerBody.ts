import { BoxGeometry, CapsuleGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type PerspectiveCamera, type Scene } from 'three';
import type { PlayerController } from './PlayerController.ts';

const { damp } = MathUtils;

interface Limb { root: Group; tip: Group }
/** Hand target in camera space: x right, y up, z back, plus forearm pitch / roll. */
type Pose = [x: number, y: number, z: number, pitch: number, roll: number];

const REST: Pose = [0.34, -0.62, -0.28, 0.5, 0];

/**
 * Low-poly runner: red gloves and white sleeves fixed to the camera, legs with
 * red shoes standing in the world so they show when looking down.
 */
export class PlayerBody {
  private readonly arms: [Limb, Limb];
  private readonly legs: [Limb, Limb];
  private readonly armRig = new Group();
  private readonly legRig = new Group();
  private readonly pose: [Pose, Pose] = [[...REST], [...REST]];
  private legLift = 0;

  constructor(scene: Scene, camera: PerspectiveCamera) {
    const cloth = new MeshStandardMaterial({ color: 0xe9ecf0, roughness: 0.95 });
    const glove = new MeshStandardMaterial({ color: 0xc8150d, roughness: 0.7 });
    const skin = new MeshStandardMaterial({ color: 0xb98362, roughness: 0.8 });
    const dark = new MeshStandardMaterial({ color: 0x20252d, roughness: 0.8 });
    const mesh = (geometry: Mesh['geometry'], material: MeshStandardMaterial, parent: Group, x = 0, y = 0, z = 0): Mesh => {
      const m = new Mesh(geometry, material);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    const makeArm = (side: number): Limb => {
      const root = new Group(), tip = new Group();
      root.add(tip);
      mesh(new CapsuleGeometry(0.05, 0.34, 4, 10).rotateX(Math.PI / 2), cloth, tip, 0, 0, 0.27);
      mesh(new CapsuleGeometry(0.036, 0.06, 4, 10).rotateX(Math.PI / 2), skin, tip, 0, 0, 0.05);
      mesh(new BoxGeometry(0.085, 0.045, 0.1), glove, tip, 0, 0, -0.03);
      for (let i = 0; i < 4; i++) {
        const f = mesh(new CapsuleGeometry(0.0115, 0.045, 3, 6).rotateX(Math.PI / 2), i % 2 ? glove : skin, tip, -0.032 + i * 0.0215, -0.008, -0.1);
        f.rotation.x = -0.35;
      }
      const thumb = mesh(new CapsuleGeometry(0.013, 0.04, 3, 6).rotateX(Math.PI / 2), glove, tip, -side * 0.052, -0.005, -0.045);
      thumb.rotation.y = side * 0.6;
      this.armRig.add(root);
      return { root, tip };
    };
    this.arms = [makeArm(-1), makeArm(1)];
    camera.add(this.armRig);
    scene.add(camera);

    const makeLeg = (side: number): Limb => {
      const root = new Group(), tip = new Group();
      root.position.set(side * 0.12, 0.9, 0.06);
      mesh(new CapsuleGeometry(0.085, 0.3, 4, 10), cloth, root, 0, -0.2, 0);
      tip.position.y = -0.43;
      mesh(new CapsuleGeometry(0.065, 0.28, 4, 10), cloth, tip, 0, -0.17, 0);
      mesh(new BoxGeometry(0.1, 0.09, 0.27), glove, tip, 0, -0.4, -0.06);
      mesh(new SphereGeometry(0.052, 10, 8), glove, tip, 0, -0.4, -0.19);
      mesh(new BoxGeometry(0.108, 0.03, 0.31), dark, tip, 0, -0.448, -0.07);
      root.add(tip);
      this.legRig.add(root);
      return { root, tip };
    };
    this.legs = [makeLeg(-1), makeLeg(1)];
    scene.add(this.legRig);
  }

  set visible(v: boolean) {
    this.armRig.visible = this.legRig.visible = v;
  }

  update(dt: number, player: PlayerController, feet: Vector3, yaw: number, stride: number): void {
    const { state, speed } = player;
    const pace = Math.min(1, speed / 10);
    const normal = player.wallNormal;
    // -1 wall on the left, 1 wall on the right.
    const wallSide = normal ? -Math.sign(normal.x * Math.cos(yaw) - normal.z * Math.sin(yaw)) : 0;

    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      const swing = Math.sin(stride + (i ? Math.PI : 0));
      let t: Pose;
      switch (state) {
        case 'vault': t = [0.2, -0.3, -0.42, -0.25, 0.1]; break;
        case 'mantle': t = [0.24, -0.2, -0.44, 0.15, 0]; break;
        case 'cable': t = [0.1, 0.44, -0.62, 1.4, 0]; break;
        case 'slide': t = i ? [0.36, -0.34, -0.42, 0.1, 0.5] : [0.3, -0.5, -0.32, 0.5, 0]; break;
        case 'wallrun': t = side === wallSide ? [0.4, -0.12, -0.4, 0.5, 0.7] : [0.36, -0.4, -0.36, 0.45, 0.2]; break;
        case 'air': t = [0.4, -0.37, -0.4, 0.35, 0.35]; break;
        default: t = [
          0.31 - Math.max(0, swing) * 0.07 * pace, -0.62 + (0.13 + swing * 0.13) * pace, -0.32 - swing * 0.13 * pace, 0.55 + swing * 0.3 * pace, 0,
        ];
      }
      const p = this.pose[i];
      const rate = state === 'vault' || state === 'mantle' || state === 'cable' ? 20 : 12;
      for (let k = 0; k < 5; k++) p[k] = damp(p[k], t[k], rate, dt);
      arm.root.position.set(p[0] * side, p[1], p[2]);
      arm.tip.rotation.set(p[3], side * 0.22, p[4] * side);
    });

    this.legRig.position.copy(feet);
    this.legRig.rotation.set(0, yaw, 0);
    const forwardLegs = state === 'slide' ? 1 : state === 'cable' ? 0.85 : 0;
    this.legLift = damp(this.legLift, forwardLegs, 12, dt);
    this.legRig.position.y -= this.legLift * (state === 'cable' ? 0 : 0.45);
    this.legs.forEach((leg, i) => {
      const swing = Math.sin(stride + (i ? 0 : Math.PI));
      const running = state === 'ground' || state === 'wallrun';
      const amp = running ? 0.75 * pace : 0;
      const tuck = state === 'air' || state === 'vault' || state === 'mantle' ? (i ? 0.75 : 0.25) : 0;
      const hip = swing * amp + tuck;
      const knee = -(running ? Math.max(0, -Math.cos(stride + (i ? 0 : Math.PI))) * 1.2 * pace : 0) - tuck * 1.1;
      const seated = 1.35 - i * 0.14;
      leg.root.rotation.x = hip * (1 - this.legLift) + seated * this.legLift;
      leg.tip.rotation.x = knee * (1 - this.legLift) - (i ? 0.35 : 0.08) * this.legLift;
    });
    // Reach the legs ahead of the camera when they swing forward.
    const ahead = 0.1 - this.legLift * 0.05;
    this.legRig.position.x += Math.sin(yaw) * ahead;
    this.legRig.position.z += Math.cos(yaw) * ahead;
  }
}
