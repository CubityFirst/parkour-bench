import * as THREE from 'three';
import type { MovementAction } from '../game/GameState';
import { PHYSICS } from './PlayerPhysics';

export interface CameraFrameInput {
  position: THREE.Vector3;
  height: number;
  yaw: number;
  pitch: number;
  horizSpeed: number;
  grounded: boolean;
  strafeInput: number;
  wallRunSide: -1 | 0 | 1;
  action: MovementAction;
}

export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private reducedMotion = false;

  private currentEyeHeight = 1.62;
  private currentFov = 78;
  private currentRoll = 0;
  private bobPhase = 0;

  private verticalImpulse = 0;
  private verticalOffset = 0;
  private vaultKick = 0;

  // Stylized first-person runner limbs (attached to camera, kept unobtrusive)
  private readonly bodyGroup: THREE.Group;
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly slideLegs: THREE.Group;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(78, aspect, 0.08, 1200);
    this.camera.rotation.order = 'YXZ';

    this.bodyGroup = new THREE.Group();
    const { leftArm, rightArm, slideLegs } = this.buildRunnerLimbs();
    this.leftArm = leftArm;
    this.rightArm = rightArm;
    this.slideLegs = slideLegs;

    this.bodyGroup.add(this.leftArm, this.rightArm, this.slideLegs);
    this.camera.add(this.bodyGroup);
  }

  public setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  public resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public snapTo(pos: THREE.Vector3, yaw: number, pitch: number, height: number): void {
    this.currentEyeHeight = height - 0.16;
    this.currentRoll = 0;
    this.currentFov = 78;
    this.verticalImpulse = 0;
    this.verticalOffset = 0;
    this.vaultKick = 0;
    this.camera.position.set(pos.x, pos.y + this.currentEyeHeight, pos.z);
    this.camera.rotation.set(pitch, yaw, 0, 'YXZ');
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
  }

  public triggerJumpImpulse(): void {
    this.verticalImpulse = this.reducedMotion ? 0.35 : 0.9;
  }

  public triggerLandImpulse(impactSpeed: number): void {
    const strength = Math.min(1.0, impactSpeed / 14.0);
    this.verticalImpulse = -(this.reducedMotion ? 0.6 : 1.75) * strength;
  }

  public triggerVaultImpulse(kind: 'vault' | 'mantle'): void {
    this.vaultKick = kind === 'vault' ? 1.0 : 0.75;
  }

  public update(dt: number, frame: CameraFrameInput): void {
    const motionScale = this.reducedMotion ? 0.25 : 1.0;

    // Smooth eye height transition (standing <-> sliding)
    const targetEye = frame.height - 0.16;
    const heightLerp = 1 - Math.exp(-15 * dt);
    this.currentEyeHeight += (targetEye - this.currentEyeHeight) * heightLerp;

    // Spring-damped vertical landing/jump impulse
    const springK = 140;
    const damp = 18;
    const accel = -springK * this.verticalOffset - damp * this.verticalImpulse;
    this.verticalImpulse += accel * dt;
    this.verticalOffset += this.verticalImpulse * dt;
    this.verticalOffset = Math.max(-0.24, Math.min(0.16, this.verticalOffset));

    // Decay vault animation kick
    this.vaultKick = Math.max(0, this.vaultKick - dt * 3.1);

    // Subtle head bob when grounded & running
    let bobY = 0;
    let bobX = 0;
    if (
      frame.grounded &&
      frame.action !== 'slide' &&
      frame.horizSpeed > 1.2 &&
      !this.reducedMotion
    ) {
      const speedNorm = Math.min(1.2, frame.horizSpeed / PHYSICS.SPRINT_SPEED);
      this.bobPhase += dt * (7.2 + speedNorm * 4.4);
      bobY = Math.sin(this.bobPhase * 2) * 0.036 * speedNorm;
      bobX = Math.cos(this.bobPhase) * 0.022 * speedNorm;
    } else {
      this.bobPhase *= Math.exp(-6 * dt);
    }

    // Target roll: wall-run tilt + subtle strafe lean + slide tilt
    let targetRoll = -frame.strafeInput * 0.034 * motionScale;
    if (frame.wallRunSide === -1) {
      targetRoll = -0.19 * (this.reducedMotion ? 0.45 : 1.0);
    } else if (frame.wallRunSide === 1) {
      targetRoll = 0.19 * (this.reducedMotion ? 0.45 : 1.0);
    } else if (frame.action === 'slide') {
      targetRoll = -0.065 * motionScale;
    } else if (this.vaultKick > 0.01) {
      targetRoll += Math.sin(this.vaultKick * Math.PI) * 0.08 * motionScale;
    }

    const rollLerp = 1 - Math.exp(-12 * dt);
    this.currentRoll += (targetRoll - this.currentRoll) * rollLerp;

    // Speed-dependent FOV
    const speedRatio = Math.max(0, Math.min(1.3, (frame.horizSpeed - 5.5) / 7.5));
    const fovBonus =
      (frame.action === 'zipline' ? 12 : speedRatio * 11) * (this.reducedMotion ? 0.35 : 1.0);
    const targetFov = 78 + fovBonus;
    this.currentFov += (targetFov - this.currentFov) * (1 - Math.exp(-8 * dt));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Apply final camera transform
    const rightX = Math.cos(frame.yaw);
    const rightZ = -Math.sin(frame.yaw);
    this.camera.position.set(
      frame.position.x + rightX * bobX,
      frame.position.y + this.currentEyeHeight + this.verticalOffset + bobY,
      frame.position.z + rightZ * bobX
    );
    const vaultPitch = Math.sin(this.vaultKick * Math.PI) * -0.09 * motionScale;
    this.camera.rotation.set(frame.pitch + vaultPitch, frame.yaw, this.currentRoll, 'YXZ');

    // Animate subtle first-person limbs
    this.updateLimbs(dt, frame);
  }

  private buildRunnerLimbs(): {
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    slideLegs: THREE.Group;
  } {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.75 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.6 });
    const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xe81e25, roughness: 0.45 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0xe8edf3, roughness: 0.85 });

    const makeArm = (side: -1 | 1): THREE.Group => {
      const g = new THREE.Group();
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.36), sleeveMat);
      forearm.position.set(0, 0, -0.14);
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.045), redAccentMat);
      cuff.position.set(0, 0, -0.32);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.12), gloveMat);
      hand.position.set(0, -0.005, -0.39);
      g.add(forearm, cuff, hand);
      g.position.set(side * 0.32, -0.45, -0.2);
      return g;
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    // Stylized sliding/zipline legs & red-black sneakers
    const slideLegs = new THREE.Group();
    const makeLeg = (side: -1 | 1): THREE.Group => {
      const lg = new THREE.Group();
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.52), pantsMat);
      shin.position.set(0, 0, -0.26);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.24), gloveMat);
      shoe.position.set(0, 0.02, -0.58);
      const shoeRed = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.055, 0.14), redAccentMat);
      shoeRed.position.set(0, 0.05, -0.55);
      lg.add(shin, shoe, shoeRed);
      lg.position.set(side * 0.16, 0, 0);
      return lg;
    };
    slideLegs.add(makeLeg(-1), makeLeg(1));
    slideLegs.position.set(0, -0.55, -0.35);
    slideLegs.visible = false;

    return { leftArm, rightArm, slideLegs };
  }

  private updateLimbs(dt: number, frame: CameraFrameInput): void {
    const lerp = 1 - Math.exp(-14 * dt);

    // Default tucked-out-of-sight resting position
    let leftTarget = new THREE.Vector3(-0.34, -0.52, -0.18);
    let rightTarget = new THREE.Vector3(0.34, -0.52, -0.18);
    let leftRotX = 0.2;
    let rightRotX = 0.2;

    if (frame.action === 'sprint' && frame.grounded) {
      const swing = Math.sin(this.bobPhase);
      leftTarget.set(-0.31, -0.33 + swing * 0.055, -0.16 - swing * 0.09);
      rightTarget.set(0.31, -0.33 - swing * 0.055, -0.16 + swing * 0.09);
      leftRotX = 0.35 + swing * 0.28;
      rightRotX = 0.35 - swing * 0.28;
    } else if (frame.action === 'vault' || frame.action === 'mantle' || this.vaultKick > 0.1) {
      leftTarget.set(-0.24, -0.22, -0.26);
      rightTarget.set(0.24, -0.28, -0.22);
      leftRotX = -0.18;
      rightRotX = -0.1;
    } else if (frame.action === 'zipline') {
      leftTarget.set(-0.14, 0.22, -0.22);
      rightTarget.set(0.14, 0.22, -0.22);
      leftRotX = 0.95;
      rightRotX = 0.95;
    } else if (frame.action === 'wallrun-left') {
      leftTarget.set(-0.28, -0.18, -0.22);
      rightTarget.set(0.34, -0.46, -0.18);
      leftRotX = 0.15;
    } else if (frame.action === 'wallrun-right') {
      rightTarget.set(0.28, -0.18, -0.22);
      leftTarget.set(-0.34, -0.46, -0.18);
      rightRotX = 0.15;
    }

    this.leftArm.position.lerp(leftTarget, lerp);
    this.rightArm.position.lerp(rightTarget, lerp);
    this.leftArm.rotation.x += (leftRotX - this.leftArm.rotation.x) * lerp;
    this.rightArm.rotation.x += (rightRotX - this.rightArm.rotation.x) * lerp;

    // Show stylized legs when sliding or ziplining
    const showLegs = frame.action === 'slide' || frame.action === 'zipline';
    this.slideLegs.visible = showLegs;
    if (showLegs) {
      const targetLegY = frame.action === 'slide' ? -0.36 : -0.46;
      const targetLegZ = frame.action === 'slide' ? -0.35 : -0.28;
      this.slideLegs.position.y += (targetLegY - this.slideLegs.position.y) * lerp;
      this.slideLegs.position.z += (targetLegZ - this.slideLegs.position.z) * lerp;
      this.slideLegs.rotation.x = frame.action === 'slide' ? 0.16 : -0.38;
    }
  }
}
