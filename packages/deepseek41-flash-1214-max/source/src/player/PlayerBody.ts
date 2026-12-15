import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type PerspectiveCamera,
  type Scene,
} from 'three';
import { clamp } from '../game/GameState';
import type { PlayerController } from './PlayerController';

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

interface ArmPose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

/**
 * Subtle first-person body feedback:
 *  - viewmodel arms in the lower corners that pump while sprinting, spread in a slide,
 *    reach forward during vaults and grab upward during ledges;
 *  - world-space low-poly shoes/legs that become visible when looking down.
 */
export class PlayerBody {
  readonly armsRoot = new Group();
  readonly feetGroup = new Group();

  private readonly armGroups: [Group, Group] = [new Group(), new Group()];
  private readonly armPose: [ArmPose, ArmPose] = [
    { x: -0.41, y: -0.6, z: -0.11, rx: 0.42, ry: -0.1, rz: 0.05 },
    { x: 0.41, y: -0.6, z: -0.11, rx: 0.42, ry: 0.1, rz: -0.05 },
  ];
  private readonly shoes: [Group, Group] = [new Group(), new Group()];
  private readonly shoeBase = { x: 0.16, z: -0.17 };
  private shoePose: [{ x: number; y: number; z: number; rx: number; rz: number }, { x: number; y: number; z: number; rx: number; rz: number }] = [
    { x: -0.16, y: 0.1, z: -0.17, rx: 0, rz: 0 },
    { x: 0.16, y: 0.1, z: -0.17, rx: 0, rz: 0 },
  ];
  private active = false;
  private stepClock = 0;

  constructor(
    camera: PerspectiveCamera,
    scene: Scene,
  ) {
    this.buildArms();
    camera.add(this.armsRoot);
    this.buildFeet();
    scene.add(this.feetGroup);
    this.setActive(false);
  }

  setActive(active: boolean): void {
    this.active = active;
    this.armsRoot.visible = active;
    this.feetGroup.visible = active;
  }

  private buildArms(): void {
    const jacket = new MeshStandardMaterial({ color: 0xdfe6ec, roughness: 0.82, metalness: 0.0 });
    const jacketShade = new MeshStandardMaterial({ color: 0xb9c4ce, roughness: 0.85, metalness: 0.0 });
    const glove = new MeshStandardMaterial({ color: 0x18212a, roughness: 0.78, metalness: 0.02 });
    const cuff = new MeshStandardMaterial({ color: 0xe1252c, roughness: 0.55, metalness: 0.08 });
    const detail = new MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.7 });

    for (let i = 0; i < 2; i++) {
      const group = this.armGroups[i];
      const side = i === 0 ? -1 : 1;

      // Sleeve (local -Z points from shoulder toward the hand)
      const sleeve = new Mesh(new BoxGeometry(0.078, 0.086, 0.33), jacket);
      sleeve.position.set(0, 0, -0.165);
      sleeve.castShadow = false;
      group.add(sleeve);

      // Under-arm panel adds some shape
      const under = new Mesh(new BoxGeometry(0.068, 0.026, 0.28), jacketShade);
      under.position.set(0, -0.049, -0.155);
      group.add(under);

      // White stripe on the outside of the sleeve
      const stripe = new Mesh(new BoxGeometry(0.014, 0.024, 0.22), detail);
      stripe.position.set(side * 0.041, 0.016, -0.17);
      group.add(stripe);

      // Red cuff band
      const cuffMesh = new Mesh(new BoxGeometry(0.084, 0.092, 0.032), cuff);
      cuffMesh.position.set(0, 0, -0.346);
      group.add(cuffMesh);

      // Glove / hand
      const hand = new Mesh(new BoxGeometry(0.064, 0.058, 0.105), glove);
      hand.position.set(-side * 0.004, -0.004, -0.415);
      group.add(hand);

      const thumb = new Mesh(new BoxGeometry(0.028, 0.04, 0.052), glove);
      thumb.position.set(-side * 0.042, 0.004, -0.408);
      group.add(thumb);

      this.armsRoot.add(group);
    }
  }

  private buildFeet(): void {
    const shoeMat = new MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.72, metalness: 0.03 });
    const soleMat = new MeshStandardMaterial({ color: 0x1a232c, roughness: 0.85, metalness: 0.02 });
    const accentMat = new MeshStandardMaterial({ color: 0xe1252c, roughness: 0.5, metalness: 0.08 });
    const pantsMat = new MeshStandardMaterial({ color: 0x27323d, roughness: 0.88, metalness: 0.0 });

    for (let i = 0; i < 2; i++) {
      const group = this.shoes[i];
      const side = i === 0 ? -1 : 1;

      const shoe = new Mesh(new BoxGeometry(0.14, 0.11, 0.33), shoeMat);
      shoe.position.set(0, 0.065, -0.05);
      group.add(shoe);

      const toe = new Mesh(new BoxGeometry(0.13, 0.075, 0.1), accentMat);
      toe.position.set(0, 0.055, -0.205);
      group.add(toe);

      const sole = new Mesh(new BoxGeometry(0.155, 0.04, 0.36), soleMat);
      sole.position.set(0, -0.002, -0.05);
      group.add(sole);

      const heelAccent = new Mesh(new BoxGeometry(0.145, 0.06, 0.06), accentMat);
      heelAccent.position.set(0, 0.065, 0.12);
      group.add(heelAccent);

      // Lower leg / trouser (kept compact so it never rises into the low slide camera)
      const leg = new Mesh(new BoxGeometry(0.12, 0.32, 0.13), pantsMat);
      leg.position.set(side * 0.005, 0.275, 0.07);
      group.add(leg);

      const legStripe = new Mesh(new BoxGeometry(0.02, 0.22, 0.015), accentMat);
      legStripe.position.set(side * 0.063, 0.285, 0.07);
      group.add(legStripe);

      this.shoes[i].position.set(this.shoeBase.x * side, 0.1, this.shoeBase.z);
      this.feetGroup.add(group);
    }
  }

  update(dt: number, player: PlayerController, yaw: number, elapsed: number): void {
    if (!this.active) return;
    this.updateArms(dt, player, elapsed);
    this.updateFeet(dt, player, yaw, elapsed);
  }

  private updateArms(dt: number, player: PlayerController, elapsed: number): void {
    const speed = player.horizontalSpeed;
    const speedNorm = clamp(speed / 10.8, 0, 1.2);
    const state = player.state;

    // A continuous stride clock that freezes in the air.
    if (state === 'normal' && player.grounded && speed > 0.4) {
      this.stepClock = player.footstepClock * 2.15 + elapsed * 0.2;
    }
    const phase = this.stepClock;
    const swing = Math.sin(phase);
    const idleBreath = Math.sin(elapsed * 1.7) * 0.008;

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const pose = this.armPose[i];
      const target: ArmPose = {
        x: side * 0.41,
        y: -0.6 + idleBreath,
        z: -0.11,
        rx: 0.42,
        ry: side * 0.1,
        rz: -side * 0.05,
      };

      if (state === 'normal' && player.grounded) {
        // Classic opposite-arm run pump, confined to the lower corners.
        const amp = 0.1 + 0.27 * speedNorm;
        const sideSwing = side === -1 ? swing : -swing;
        const bob = Math.cos(phase * 2) * 0.3 + 0.55;
        target.rx = 0.42 + sideSwing * amp * 0.85;
        target.y = -0.6 + Math.abs(swing) * 0.012 * (0.5 + speedNorm) + idleBreath;
        target.z = -0.11 + sideSwing * 0.025 * speedNorm;
        target.x = side * (0.41 - bob * 0.008);
        target.ry = side * (0.1 + sideSwing * 0.03);
      } else if (state === 'normal' && !player.grounded) {
        const rising = player.velocity.y > 0;
        target.rx = rising ? 0.56 : 0.32;
        target.y = -0.57;
        target.z = -0.1;
        target.ry = side * 0.14;
        target.x = side * 0.43;
      } else if (state === 'sliding') {
        // Palms spread low and wide for balance, barely peeking into the bottom corners.
        target.x = side * 0.45;
        target.y = -0.6;
        target.z = -0.08;
        target.rx = 0.27 + Math.sin(elapsed * 24 + i) * 0.007;
        target.ry = side * -0.15; // angles hands outward
        target.rz = side * 0.15;
      } else if (state === 'wallrun') {
        const wallSide = player.activeWallSide;
        const nearWall = (wallSide === 'right' && side === 1) || (wallSide === 'left' && side === -1);
        const sideSwing = side === -1 ? swing : -swing;
        target.rx = 0.46 + (nearWall ? 0.2 : 0.04) + sideSwing * 0.08;
        target.y = -0.58 + (nearWall ? 0.03 : 0) + idleBreath;
        target.x = side * (nearWall ? 0.44 : 0.41);
        target.ry = side * (nearWall ? 0.02 : 0.18);
        target.rz = side * (nearWall ? 0.2 : -0.1);
      } else if (state === 'vault') {
        const p = clamp(player.motionProgress, 0, 1);
        const reach = Math.pow(Math.sin(Math.PI * p), 0.65);
        target.x = side * (0.41 - 0.16 * reach);
        target.y = -0.6 - 0.04 * reach;
        target.z = -0.11 - 0.05 * reach;
        target.rx = 0.42 + 0.44 * reach;
        target.ry = side * (0.1 + 0.18 * reach); // both hands reach toward the lower centre
        target.rz = -side * (0.05 - 0.12 * reach);
      } else if (state === 'mantle') {
        const p = clamp(player.motionProgress, 0, 1);
        const reach = Math.pow(Math.sin(Math.PI * p), 0.6);
        target.x = side * (0.41 - 0.13 * reach);
        target.y = -0.6 - 0.02 * reach;
        target.z = -0.11 - 0.05 * reach;
        target.rx = 0.42 + 0.56 * reach;
        target.ry = side * (0.1 + 0.16 * reach);
        target.rz = -side * (0.05 - 0.1 * reach);
      }

      const lambda = state === 'vault' || state === 'mantle' ? 24 : 14;
      pose.x = damp(pose.x, target.x, lambda, dt);
      pose.y = damp(pose.y, target.y, lambda, dt);
      pose.z = damp(pose.z, target.z, lambda, dt);
      pose.rx = damp(pose.rx, target.rx, lambda, dt);
      pose.ry = damp(pose.ry, target.ry, lambda, dt);
      pose.rz = damp(pose.rz, target.rz, lambda, dt);

      const group = this.armGroups[i];
      group.position.set(pose.x, pose.y, pose.z);
      group.rotation.set(pose.rx, pose.ry, pose.rz, 'YXZ');
    }
  }

  private updateFeet(dt: number, player: PlayerController, yaw: number, elapsed: number): void {
    this.feetGroup.position.copy(player.position);
    this.feetGroup.rotation.set(0, yaw, 0);

    const state = player.state;
    const speed = player.horizontalSpeed;
    const speedNorm = clamp(speed / 10.8, 0, 1.1);
    const running = state === 'normal' && player.grounded && speed > 0.6;
    const phase = this.stepClock;
    const bob = Math.sin(elapsed * 1.4) * 0.004;

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const target = { x: side * 0.16, y: 0.1 + bob, z: -0.17, rx: 0, rz: 0 };

      if (running) {
        const s = side === -1 ? Math.sin(phase) : Math.sin(phase + Math.PI);
        const lift = Math.max(0, Math.cos(phase + (side === -1 ? 0 : Math.PI)));
        target.z = -0.17 - s * (0.16 + 0.12 * speedNorm);
        target.y = 0.1 + Math.max(0, s) * 0.12 * speedNorm + lift * 0.03;
        target.rx = -s * 0.25 * speedNorm;
      } else if (state === 'sliding') {
        // During the low slide the view belongs to the open path ahead, not to the legs:
        // keep the world-space shoes tucked below the camera view so they never block it.
        target.z = side === 1 ? -0.85 : -0.42;
        target.x = side * (side === 1 ? 0.18 : 0.2);
        target.y = -0.5;
        target.rx = side === 1 ? 0.35 : 0.2;
        target.rz = side === 1 ? -0.14 : 0.1;
      } else if (state === 'normal' && !player.grounded) {
        target.y = 0.16;
        target.z = -0.12;
        target.rx = player.velocity.y > 0 ? -0.22 : 0.12;
      } else if (state === 'wallrun') {
        const wallSide = player.activeWallSide;
        const tilt = wallSide === 'right' ? -0.4 : 0.4;
        target.rz = tilt;
        target.x = side * 0.15 + (wallSide === 'right' ? 0.08 : -0.08);
        target.y = 0.18;
        target.rx = 0.22 + Math.sin(elapsed * 16 + i) * 0.04;
      } else if (state === 'vault' || state === 'mantle') {
        const p = player.motionProgress;
        const tuck = Math.sin(Math.PI * clamp(p, 0, 1));
        target.y = 0.1 + tuck * 0.15;
        target.z = -0.17 - tuck * 0.06;
        target.rx = -tuck * 0.35;
      }

      const pose = this.shoePose[i];
      const lambda = running ? 22 : 12;
      pose.x = damp(pose.x, target.x, lambda, dt);
      pose.y = damp(pose.y, target.y, lambda, dt);
      pose.z = damp(pose.z, target.z, lambda, dt);
      pose.rx = damp(pose.rx, target.rx, lambda, dt);
      pose.rz = damp(pose.rz, target.rz, lambda, dt);

      this.shoes[i].position.set(pose.x, pose.y, pose.z);
      this.shoes[i].rotation.set(pose.rx, 0, pose.rz, 'YXZ');
    }
  }
}
