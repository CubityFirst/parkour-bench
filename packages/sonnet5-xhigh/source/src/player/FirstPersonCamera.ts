import * as THREE from 'three';
import { PlayerPhysics, PHYSICS } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import { clamp, damp } from '../utils/math';

export interface CameraFrameInput {
  forward: number;
  right: number;
  sprint: boolean;
}

/** Owns the FPS camera (mouse look, head bob, FOV, roll, landing/takeoff/vault feedback) and a
 *  minimal low-poly view-model (arms) for subtle first-person body presence. */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  readonly armsGroup: THREE.Group;

  yaw = 0;
  pitch = 0;

  private readonly baseFov: number;
  private fovCurrent: number;
  private rollCurrent = 0;
  private bobPhase = 0;
  private landingDip = 0;
  private actionDip = 0;
  private leftArm!: THREE.Mesh;
  private rightArm!: THREE.Mesh;

  constructor(aspect: number, baseFov = 72) {
    this.baseFov = baseFov;
    this.fovCurrent = baseFov;
    this.camera = new THREE.PerspectiveCamera(baseFov, aspect, 0.05, 500);
    this.camera.rotation.order = 'YXZ';

    this.armsGroup = new THREE.Group();
    this.buildArms();
    this.camera.add(this.armsGroup);
  }

  private buildArms(): void {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b48a, roughness: 0.75, metalness: 0.0 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.8, metalness: 0.0 });
    const armGeo = new THREE.CapsuleGeometry(0.045, 0.22, 3, 6);
    const handGeo = new THREE.SphereGeometry(0.05, 8, 6);

    const makeArm = (side: number): THREE.Mesh => {
      const arm = new THREE.Mesh(armGeo, sleeveMat);
      arm.position.set(side * 0.16, -0.22, -0.32);
      arm.rotation.set(0.9, 0, side * 0.12);
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.set(0, -0.14, 0);
      arm.add(hand);
      arm.castShadow = false;
      arm.receiveShadow = false;
      return arm;
    };

    this.leftArm = makeArm(-1);
    this.rightArm = makeArm(1);
    this.armsGroup.add(this.leftArm, this.rightArm);
  }

  handleMouseMove(dx: number, dy: number, sensitivity: number): void {
    const s = 0.0022 * sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = clamp(this.pitch, -Math.PI / 2 + 0.04, Math.PI / 2 - 0.04);
  }

  notifyLanded(impactSpeed: number): void {
    this.landingDip = Math.min(0.4, this.landingDip + impactSpeed * 0.014);
  }

  notifyJumped(): void {
    this.actionDip = Math.max(this.actionDip, 0.1);
  }

  notifyVault(): void {
    this.actionDip = Math.max(this.actionDip, 0.16);
  }

  notifyMantle(): void {
    this.actionDip = Math.max(this.actionDip, 0.12);
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number, physics: PlayerPhysics, parkour: ParkourSystem, input: CameraFrameInput, reducedMotion: boolean): void {
    const eye = physics.eyeHeight;
    const horizSpeed = physics.horizontalSpeed;
    const moving = horizSpeed > 0.4 && physics.grounded && parkour.action === 'none';

    this.bobPhase += dt * (moving ? 3.2 + horizSpeed * 0.55 : 1.2);
    const bobAmp = reducedMotion ? 0 : moving ? (input.sprint ? 0.05 : 0.032) : 0.008;
    const bobY = Math.sin(this.bobPhase * 2) * bobAmp;
    const bobX = Math.sin(this.bobPhase) * bobAmp * 0.6;

    this.landingDip = damp(this.landingDip, 0, 9, dt);
    this.actionDip = damp(this.actionDip, 0, 7, dt);

    const speedT = clamp((horizSpeed - PHYSICS.WALK_SPEED) / (PHYSICS.SPRINT_SPEED * 1.25 - PHYSICS.WALK_SPEED), 0, 1);
    const wallRunFovBoost = parkour.action === 'wallrun' ? 5 : 0;
    const targetFov = reducedMotion ? this.baseFov : this.baseFov + speedT * 11 + wallRunFovBoost;
    this.fovCurrent = damp(this.fovCurrent, targetFov, 5, dt);
    if (Math.abs(this.camera.fov - this.fovCurrent) > 0.01) {
      this.camera.fov = this.fovCurrent;
      this.camera.updateProjectionMatrix();
    }

    const targetRoll = reducedMotion ? 0 : -input.right * 0.03 - (parkour.action === 'wallrun' ? parkour.wallRunSide * 0.1 : 0);
    this.rollCurrent = damp(this.rollCurrent, targetRoll, 7, dt);

    const wallTilt = parkour.action === 'wallrun' && !reducedMotion ? parkour.wallRunSide * 0.14 : 0;
    const dipPitch = reducedMotion ? 0 : this.actionDip * 0.5;

    this.camera.position.set(
      physics.position.x + bobX,
      physics.position.y + eye + bobY - this.landingDip - this.actionDip * 0.25,
      physics.position.z,
    );
    this.camera.rotation.set(this.pitch + dipPitch, this.yaw, this.rollCurrent + wallTilt, 'YXZ');

    this.updateArms(dt, physics, parkour, moving, input);
  }

  private updateArms(dt: number, physics: PlayerPhysics, parkour: ParkourSystem, moving: boolean, input: CameraFrameInput): void {
    const swing = moving ? Math.sin(this.bobPhase * 2) * (input.sprint ? 0.16 : 0.08) : Math.sin(this.bobPhase * 0.6) * 0.015;
    let liftL = 0;
    let liftR = 0;

    if (parkour.action === 'vault' || parkour.action === 'mantle') {
      liftL = 0.22;
      liftR = 0.22;
    } else if (physics.sliding) {
      liftL = -0.05;
      liftR = -0.05;
    }

    this.leftArm.rotation.x = 0.9 - swing + liftL;
    this.rightArm.rotation.x = 0.9 + swing + liftR;
    this.leftArm.position.y = -0.22 + Math.max(0, liftL) * 0.3;
    this.rightArm.position.y = -0.22 + Math.max(0, liftR) * 0.3;
  }
}
