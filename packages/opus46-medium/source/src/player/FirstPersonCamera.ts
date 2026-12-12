import * as THREE from 'three';

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;
  baseFov = 75;
  currentFov = 75;
  targetFov = 75;
  headBobTime = 0;
  headBobAmount = 0;
  cameraMotionScale = 0.7;
  rollAngle = 0;
  targetRoll = 0;
  landingOffset = 0;
  slideHeightOffset = 0;
  targetSlideOffset = 0;
  vaultOffset = 0;
  standingEyeHeight = 1.6;
  currentEyeHeight = 1.6;

  constructor(canvas: HTMLCanvasElement) {
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });
  }

  handleMouseMove(dx: number, dy: number, sensitivity: number) {
    this.yaw -= dx * sensitivity;
    this.pitch -= dy * sensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
  }

  getForward(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  getRight(): THREE.Vector3 {
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  update(
    dt: number,
    playerPos: THREE.Vector3,
    speed: number,
    isGrounded: boolean,
    isSprinting: boolean,
    isSliding: boolean,
    wallRunSide: number,
    strafeDir: number
  ) {
    const motion = this.cameraMotionScale;

    // FOV
    const speedFov = this.baseFov + Math.min(speed * 0.4, 12);
    this.targetFov = speedFov;
    this.currentFov += (this.targetFov - this.currentFov) * Math.min(dt * 6, 1);
    this.camera.fov = this.currentFov;

    // Head bob
    if (isGrounded && speed > 1 && !isSliding) {
      const bobSpeed = isSprinting ? 14 : 10;
      const bobMag = (isSprinting ? 0.04 : 0.025) * motion;
      this.headBobTime += dt * bobSpeed;
      this.headBobAmount += (bobMag - this.headBobAmount) * Math.min(dt * 8, 1);
    } else {
      this.headBobAmount *= (1 - Math.min(dt * 5, 1));
    }

    // Slide height
    this.targetSlideOffset = isSliding ? -0.7 : 0;
    this.slideHeightOffset += (this.targetSlideOffset - this.slideHeightOffset) * Math.min(dt * 8, 1);

    // Camera roll (strafe + wall run)
    let targetRoll = 0;
    if (wallRunSide !== 0) {
      targetRoll = wallRunSide * 0.12 * motion;
    } else if (Math.abs(strafeDir) > 0.1) {
      targetRoll = strafeDir * 0.015 * motion;
    }
    this.targetRoll = targetRoll;
    this.rollAngle += (this.targetRoll - this.rollAngle) * Math.min(dt * 6, 1);

    // Landing impact
    this.landingOffset *= (1 - Math.min(dt * 10, 1));

    // Vault offset
    this.vaultOffset *= (1 - Math.min(dt * 6, 1));

    // Eye height
    this.currentEyeHeight = this.standingEyeHeight + this.slideHeightOffset;

    // Apply to camera
    const bobY = Math.sin(this.headBobTime) * this.headBobAmount;
    const bobX = Math.cos(this.headBobTime * 0.5) * this.headBobAmount * 0.5;

    this.camera.position.set(
      playerPos.x + bobX * motion,
      playerPos.y + this.currentEyeHeight + bobY * motion + this.landingOffset + this.vaultOffset,
      playerPos.z
    );

    const euler = new THREE.Euler(this.pitch, this.yaw, this.rollAngle, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
    this.camera.updateProjectionMatrix();
  }

  applyLandingImpact(impactSpeed: number) {
    this.landingOffset = -Math.min(Math.abs(impactSpeed) * 0.015, 0.15) * this.cameraMotionScale;
  }

  applyVaultBob() {
    this.vaultOffset = 0.2 * this.cameraMotionScale;
  }
}
