import * as THREE from 'three';
import { MovementTelemetry, PLAYER_CONSTANTS } from './PlayerPhysics';

export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private readonly handsGroup: THREE.Group;
  private readonly leftArm: THREE.Mesh;
  private readonly rightArm: THREE.Mesh;
  private readonly legsGroup: THREE.Group;

  private currentEyeHeight: number = PLAYER_CONSTANTS.STAND_EYE_HEIGHT;
  private currentFov = 78;
  private currentRoll = 0;
  private landingOffset = 0;
  private vaultKick = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(78, aspect, 0.08, 900);
    this.camera.rotation.order = 'YXZ';

    // Subtle low-poly stylized hands/sleeves (white sleeves + red gloves)
    this.handsGroup = new THREE.Group();
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f8,
      roughness: 0.75,
      metalness: 0.05,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0xd92121,
      roughness: 0.55,
      metalness: 0.1,
    });

    const armGeo = new THREE.BoxGeometry(0.11, 0.11, 0.42);
    const handGeo = new THREE.BoxGeometry(0.1, 0.08, 0.13);

    this.leftArm = new THREE.Mesh(armGeo, sleeveMat);
    this.leftArm.position.set(-0.32, -0.34, -0.42);
    const leftHand = new THREE.Mesh(handGeo, gloveMat);
    leftHand.position.set(0, 0, -0.24);
    this.leftArm.add(leftHand);

    this.rightArm = new THREE.Mesh(armGeo, sleeveMat);
    this.rightArm.position.set(0.32, -0.34, -0.42);
    const rightHand = new THREE.Mesh(handGeo, gloveMat);
    rightHand.position.set(0, 0, -0.24);
    this.rightArm.add(rightHand);

    this.handsGroup.add(this.leftArm, this.rightArm);
    this.camera.add(this.handsGroup);

    // Subtle legs visible during slides / looking down
    this.legsGroup = new THREE.Group();
    const legGeo = new THREE.BoxGeometry(0.16, 0.14, 0.72);
    const shoeGeo = new THREE.BoxGeometry(0.17, 0.16, 0.24);
    const legL = new THREE.Mesh(legGeo, sleeveMat);
    legL.position.set(-0.14, -0.22, -0.58);
    const shoeL = new THREE.Mesh(shoeGeo, gloveMat);
    shoeL.position.set(0, 0.02, -0.36);
    legL.add(shoeL);

    const legR = new THREE.Mesh(legGeo, sleeveMat);
    legR.position.set(0.14, -0.28, -0.48);
    const shoeR = new THREE.Mesh(shoeGeo, gloveMat);
    shoeR.position.set(0, 0.02, -0.36);
    legR.add(shoeR);

    this.legsGroup.add(legL, legR);
    this.legsGroup.visible = false;
    this.camera.add(this.legsGroup);
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  public triggerLanding(strength: number): void {
    this.landingOffset = Math.max(this.landingOffset, Math.min(0.28, strength * 0.22));
  }

  public triggerVault(): void {
    this.vaultKick = 1.0;
  }

  public update(
    pos: THREE.Vector3,
    yaw: number,
    pitch: number,
    telemetry: MovementTelemetry,
    reduceMotion: boolean,
    dt: number
  ): void {
    const motionScale = reduceMotion ? 0.22 : 1.0;

    // Smooth eye height (stand <-> slide)
    const targetEye = telemetry.sliding
      ? PLAYER_CONSTANTS.SLIDE_EYE_HEIGHT
      : PLAYER_CONSTANTS.STAND_EYE_HEIGHT;
    this.currentEyeHeight = THREE.MathUtils.lerp(
      this.currentEyeHeight,
      targetEye,
      1 - Math.exp(-16 * dt)
    );

    // Decay landing impact & vault kick
    this.landingOffset = THREE.MathUtils.lerp(this.landingOffset, 0, 1 - Math.exp(-14 * dt));
    this.vaultKick = Math.max(0, this.vaultKick - dt * 3.8);

    // Head bob while running
    let bobY = 0;
    let bobX = 0;
    if (telemetry.grounded && !telemetry.sliding && telemetry.speed > 1.2) {
      const bobAmp = telemetry.sprinting ? 0.055 : 0.028;
      bobY = Math.sin(telemetry.stepPhase * 2) * bobAmp * motionScale;
      bobX = Math.cos(telemetry.stepPhase) * bobAmp * 0.5 * motionScale;
    }

    // Dynamic FOV for speed sensation
    const speedRatio = Math.min(1, Math.max(0, (telemetry.speed - 5) / 9.5));
    const targetFov = 78 + speedRatio * (reduceMotion ? 3.5 : 11);
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, 1 - Math.exp(-8 * dt));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Camera roll (strafing + wall running)
    let targetRoll = -telemetry.strafing * 0.032 * motionScale;
    if (telemetry.wallRunning) {
      targetRoll = telemetry.wallRunSide * 0.16 * (reduceMotion ? 0.45 : 1.0);
    } else if (telemetry.sliding) {
      targetRoll += 0.05 * motionScale;
    }
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, 1 - Math.exp(-11 * dt));

    const vaultDip = Math.sin(this.vaultKick * Math.PI) * 0.18 * motionScale;

    this.camera.position.set(
      pos.x + Math.cos(yaw) * bobX,
      pos.y + this.currentEyeHeight + bobY - this.landingOffset * motionScale + vaultDip * 0.35,
      pos.z - Math.sin(yaw) * bobX
    );
    this.camera.rotation.set(pitch + vaultDip * 0.15, yaw, this.currentRoll);

    // Procedural arm sway & visibility
    const showArms = telemetry.sprinting || telemetry.vaulting || telemetry.wallRunning || telemetry.sliding;
    this.handsGroup.visible = showArms;
    if (showArms) {
      const swing = Math.sin(telemetry.stepPhase) * (telemetry.sprinting ? 0.16 : 0.05) * motionScale;
      this.leftArm.position.set(-0.34, -0.34 - Math.abs(swing) * 0.25, -0.38 - swing * 0.35);
      this.rightArm.position.set(0.34, -0.34 - Math.abs(swing) * 0.25, -0.38 + swing * 0.35);

      if (telemetry.vaulting || this.vaultKick > 0.05) {
        this.leftArm.position.set(-0.24, -0.22, -0.46);
        this.rightArm.position.set(0.24, -0.22, -0.46);
      } else if (telemetry.wallRunning) {
        this.leftArm.position.set(-0.38, -0.28, -0.42);
        this.rightArm.position.set(0.38, -0.28, -0.42);
      }
    }

    // Show outstretched leg during slides for Mirror's Edge feel
    this.legsGroup.visible = telemetry.sliding;
  }
}
