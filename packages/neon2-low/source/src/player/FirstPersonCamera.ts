import * as THREE from 'three';
import { PHYSICS } from './PlayerPhysics';

export interface CameraMotionState {
  speed: number;
  grounded: boolean;
  sprinting: boolean;
  sliding: boolean;
  wallRunning: boolean;
  wallSide: -1 | 1;
  strafeInput: number; // -1 left, +1 right
  vaulting: boolean;
  mantling: boolean;
  reducedMotion: boolean;
}

export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public yaw = 0;
  public pitch = 0;

  private currentEyeHeight: number = PHYSICS.STAND_EYE;
  private currentFov = 78;
  private currentRoll = 0;
  private bobTimer = 0;
  private landingDip = 0;
  private vaultKick = 0;

  // Stylized low-poly first-person body rig (arms + sliding legs)
  private readonly bodyRig: THREE.Group;
  private readonly leftArm: THREE.Mesh;
  private readonly rightArm: THREE.Mesh;
  private readonly slideLegs: THREE.Group;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(78, aspect, 0.08, 900);
    this.camera.rotation.order = 'YXZ';

    // Build lightweight stylized first-person arms & legs
    this.bodyRig = new THREE.Group();
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0xf2f4f8,
      roughness: 0.6,
      metalness: 0.05,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0x1b222c,
      roughness: 0.5,
      metalness: 0.15,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0xe81729,
      roughness: 0.4,
      metalness: 0.1,
    });

    const armGeo = new THREE.BoxGeometry(0.11, 0.11, 0.46);
    this.leftArm = new THREE.Mesh(armGeo, sleeveMat);
    const leftGlove = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.115, 0.14), gloveMat);
    leftGlove.position.set(0, 0, -0.25);
    this.leftArm.add(leftGlove);
    this.leftArm.position.set(-0.34, -0.36, -0.35);

    this.rightArm = new THREE.Mesh(armGeo, sleeveMat);
    const rightGlove = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.115, 0.14), gloveMat);
    rightGlove.position.set(0, 0, -0.25);
    this.rightArm.add(rightGlove);
    this.rightArm.position.set(0.34, -0.36, -0.35);

    // Legs visible when sliding
    this.slideLegs = new THREE.Group();
    const legGeo = new THREE.BoxGeometry(0.16, 0.16, 0.72);
    const shoeGeo = new THREE.BoxGeometry(0.17, 0.19, 0.24);

    const leftLeg = new THREE.Mesh(legGeo, sleeveMat);
    leftLeg.position.set(-0.14, -0.38, -0.68);
    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(0, 0.04, -0.38);
    leftLeg.add(leftShoe);

    const rightLeg = new THREE.Mesh(legGeo, sleeveMat);
    rightLeg.position.set(0.14, -0.44, -0.56);
    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0, 0.04, -0.38);
    rightLeg.add(rightShoe);

    this.slideLegs.add(leftLeg, rightLeg);
    this.slideLegs.visible = false;

    this.bodyRig.add(this.leftArm, this.rightArm, this.slideLegs);
    this.camera.add(this.bodyRig);
  }

  public addLookDelta(dx: number, dy: number, sensitivity: number): void {
    const scale = 0.0021 * sensitivity;
    this.yaw -= dx * scale;
    this.pitch -= dy * scale;
    const maxPitch = Math.PI * 0.47;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
  }

  public triggerLandingImpact(impactSpeed: number): void {
    this.landingDip = Math.min(0.22, Math.max(this.landingDip, impactSpeed * 0.015));
  }

  public triggerVaultKick(): void {
    this.vaultKick = 1.0;
  }

  public setOrientation(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.currentRoll = 0;
    this.landingDip = 0;
    this.vaultKick = 0;
  }

  public update(playerPos: THREE.Vector3, state: CameraMotionState, dt: number): void {
    const motionScale = state.reducedMotion ? 0.2 : 1.0;

    // 1. Eye height transition (standing vs sliding)
    const targetEye = state.sliding ? PHYSICS.SLIDE_EYE : PHYSICS.STAND_EYE;
    this.currentEyeHeight += (targetEye - this.currentEyeHeight) * Math.min(1, dt * 14);

    // 2. Landing impact recovery
    this.landingDip += (0 - this.landingDip) * Math.min(1, dt * 12);
    this.vaultKick += (0 - this.vaultKick) * Math.min(1, dt * 9);

    // 3. Head bob when grounded & moving
    let bobY = 0;
    let bobX = 0;
    if (state.grounded && !state.sliding && state.speed > 0.8) {
      const freq = state.sprinting ? 13.5 : 9.2;
      this.bobTimer += dt * freq;
      const amp = (state.sprinting ? 0.048 : 0.025) * motionScale;
      bobY = Math.sin(this.bobTimer) * amp;
      bobX = Math.cos(this.bobTimer * 0.5) * amp * 0.65;
    } else {
      this.bobTimer = 0;
    }

    // 4. Dynamic FOV
    const speedRatio = Math.min(1, Math.max(0, (state.speed - PHYSICS.WALK_SPEED) / 7.0));
    const targetFov = 78 + speedRatio * (state.reducedMotion ? 3.5 : 11.5);
    this.currentFov += (targetFov - this.currentFov) * Math.min(1, dt * 8);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 5. Camera roll (wall-run tilt + subtle strafe roll)
    let targetRoll = 0;
    if (state.wallRunning) {
      targetRoll = state.wallSide * 0.19 * (state.reducedMotion ? 0.45 : 1.0);
    } else if (!state.sliding) {
      targetRoll = -state.strafeInput * 0.028 * motionScale;
    }
    this.currentRoll += (targetRoll - this.currentRoll) * Math.min(1, dt * 10);

    // Apply transform
    this.camera.position.set(
      playerPos.x + bobX,
      playerPos.y + this.currentEyeHeight + bobY - this.landingDip * motionScale,
      playerPos.z
    );

    const vaultPitchOffset = -this.vaultKick * 0.09 * motionScale;
    this.camera.rotation.set(this.pitch + vaultPitchOffset, this.yaw, this.currentRoll, 'YXZ');

    // 6. Animate stylized first-person arms & slide legs
    this.slideLegs.visible = state.sliding;
    if (state.vaulting || state.mantling) {
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      this.leftArm.position.set(-0.24, -0.22, -0.45);
      this.rightArm.position.set(0.24, -0.22, -0.45);
      this.leftArm.rotation.set(0.35, 0, 0);
      this.rightArm.rotation.set(0.35, 0, 0);
    } else if (state.sprinting && state.grounded && !state.sliding) {
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      const swing = Math.sin(this.bobTimer) * 0.14 * motionScale;
      this.leftArm.position.set(-0.34, -0.36 + swing * 0.35, -0.32 - swing);
      this.rightArm.position.set(0.34, -0.36 - swing * 0.35, -0.32 + swing);
      this.leftArm.rotation.set(0.18, 0.1, 0);
      this.rightArm.rotation.set(0.18, -0.1, 0);
    } else {
      this.leftArm.visible = false;
      this.rightArm.visible = false;
    }
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
