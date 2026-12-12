import * as THREE from 'three';

export interface CameraFeedEvents {
  takeoff: boolean;
  landingImpact: number; // 0..1
  vaultPulse: number; // 0..1, decays externally
}

/**
 * Owns the perspective camera and all first-person feedback effects
 * (bob, FOV, roll, wall-run tilt, landing dip). Pure presentation layer —
 * it reads physics state but never mutates it.
 */
export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  reduceMotion = false;

  bobTime = 0;
  bobAmount = 0;
  private landingDip = 0;
  vaultBob = 0;
  private currentFov = 75;
  private currentRoll = 0;
  private currentWallTilt = 0;
  private eyeHeightOffset = 0; // negative when sliding

  readonly baseFov = 75;
  readonly sprintFov = 84;
  readonly minPitch = -Math.PI / 2 + 0.01;
  readonly maxPitch = Math.PI / 2 - 0.01;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.05, 500);
  }

  handleMouseMove(dx: number, dy: number) {
    const s = 0.0022 * this.sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch, this.minPitch, this.maxPitch);
  }

  onResize(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(
    dt: number,
    opts: {
      feetPos: THREE.Vector3;
      eyeHeight: number;
      targetEyeHeight: number;
      speed: number;
      maxSpeed: number;
      onGround: boolean;
      isSliding: boolean;
      isWallRunning: boolean;
      wallRunTiltSign: number; // -1, 0, 1
      strafeInput: number; // -1..1
      events: CameraFeedEvents;
    }
  ) {
    const motionScale = this.reduceMotion ? 0.35 : 1;

    // Smooth crouch/slide height transition.
    this.eyeHeightOffset = THREE.MathUtils.damp(this.eyeHeightOffset, 0, 8, dt);
    const heightDiff = opts.targetEyeHeight - opts.eyeHeight;

    // Head bob, amplitude scales with speed.
    const speedT = THREE.MathUtils.clamp(opts.speed / opts.maxSpeed, 0, 1);
    if (opts.onGround && !opts.isSliding && opts.speed > 0.5) {
      this.bobTime += dt * (6 + speedT * 5);
      this.bobAmount = THREE.MathUtils.damp(this.bobAmount, 1, 10, dt);
    } else {
      this.bobAmount = THREE.MathUtils.damp(this.bobAmount, 0, 8, dt);
    }
    const bobY = Math.sin(this.bobTime) * 0.045 * this.bobAmount * motionScale;
    const bobX = Math.cos(this.bobTime * 0.5) * 0.03 * this.bobAmount * motionScale;

    // Landing dip.
    this.landingDip = Math.max(this.landingDip, opts.events.landingImpact);
    this.landingDip = THREE.MathUtils.damp(this.landingDip, 0, 9, dt);

    // Vault pulse (small dip + forward push, decays).
    this.vaultBob = Math.max(this.vaultBob, opts.events.vaultPulse);
    this.vaultBob = THREE.MathUtils.damp(this.vaultBob, 0, 7, dt);

    // Takeoff pop.
    if (opts.events.takeoff) {
      this.landingDip = Math.min(1, this.landingDip + 0.25);
    }

    // FOV ramps with speed.
    const targetFov = this.baseFov + (this.sprintFov - this.baseFov) * speedT * motionScale;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 6, dt);

    // Roll while strafing.
    const targetRoll = -opts.strafeInput * 0.035 * motionScale;
    this.currentRoll = THREE.MathUtils.damp(this.currentRoll, targetRoll, 10, dt);

    // Wall-run tilt.
    const targetWallTilt = opts.wallRunTiltSign * 0.12 * motionScale;
    this.currentWallTilt = THREE.MathUtils.damp(this.currentWallTilt, targetWallTilt, 9, dt);

    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    this.camera.position.set(
      opts.feetPos.x + bobX,
      opts.feetPos.y +
        opts.eyeHeight -
        this.landingDip * 0.18 * motionScale -
        this.vaultBob * 0.12 * motionScale +
        bobY +
        heightDiff * 0, // eyeHeight already reflects slide/stand transitions via physics
      opts.feetPos.z
    );

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch + this.landingDip * 0.04 * motionScale - this.vaultBob * 0.03 * motionScale;
    this.camera.rotation.z = this.currentRoll + this.currentWallTilt;
  }
}
