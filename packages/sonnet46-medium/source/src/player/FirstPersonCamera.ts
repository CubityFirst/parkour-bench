import * as THREE from 'three';

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private bobTime = 0;
  private bobAmt = 0;
  private rollAmt = 0;
  private fovBase = 80;
  private fovTarget = 80;
  private landShake = 0;
  private vaultLean = 0;
  private wallRunTilt = 0;
  private slideOffset = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(80, aspect, 0.05, 600);
  }

  updateAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  applyMouseDelta(dx: number, dy: number, sensitivity: number) {
    this.yaw -= dx * sensitivity;
    this.pitch -= dy * sensitivity;
    this.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.pitch));
  }

  update(
    pos: THREE.Vector3,
    dt: number,
    speed: number,
    grounded: boolean,
    sprinting: boolean,
    sliding: boolean,
    wallRunSide: 'left' | 'right' | null,
    reducedMotion: boolean,
    landVel: number
  ) {
    const motionScale = reducedMotion ? 0.1 : 1.0;

    // Head bob
    if (grounded && speed > 1) {
      const freq = sprinting ? 12 : 8;
      this.bobTime += dt * freq;
      const targetBob = Math.min(speed / 20, 1) * (sprinting ? 0.025 : 0.015) * motionScale;
      this.bobAmt += (targetBob - this.bobAmt) * Math.min(1, dt * 8);
    } else {
      this.bobAmt *= (1 - dt * 6);
      if (!grounded) this.bobTime += dt * 2;
    }

    // Strafe roll
    // (computed from yaw change — handled by callers passing strafeDelta)
    this.rollAmt *= (1 - dt * 5);

    // Land shake
    if (landVel > 3) {
      this.landShake = Math.min(landVel * 0.012, 0.08) * motionScale;
    }
    this.landShake *= (1 - dt * 14);

    // Wall run tilt
    const targetWallTilt = wallRunSide === 'right' ? -0.18 : wallRunSide === 'left' ? 0.18 : 0;
    this.wallRunTilt += (targetWallTilt * motionScale - this.wallRunTilt) * Math.min(1, dt * 7);

    // Sliding camera lower
    const targetSlide = sliding ? -0.55 : 0;
    this.slideOffset += (targetSlide - this.slideOffset) * Math.min(1, dt * 10);

    // Vault lean
    this.vaultLean *= (1 - dt * 8);

    // FOV
    this.fovTarget = this.fovBase + (sprinting ? 8 : 0) + (speed > 10 ? (speed - 10) * 0.4 : 0);
    const fovCur = this.camera.fov;
    this.camera.fov += (this.fovTarget - fovCur) * Math.min(1, dt * 6);
    this.camera.updateProjectionMatrix();

    // Build camera transform
    const bobY = Math.sin(this.bobTime) * this.bobAmt;
    const bobX = Math.cos(this.bobTime * 0.5) * this.bobAmt * 0.3;
    const eyeHeight = sliding ? 0.6 : 1.65;

    this.camera.position.set(
      pos.x + bobX,
      pos.y + eyeHeight + this.slideOffset + bobY + this.landShake,
      pos.z
    );

    const euler = new THREE.Euler(
      this.pitch + this.landShake * 0.3,
      this.yaw,
      this.rollAmt + this.wallRunTilt + this.vaultLean,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(euler);
  }

  startVault() {
    this.vaultLean = 0.12;
  }

  addRoll(amount: number) {
    this.rollAmt += amount;
  }

  getForwardXZ(): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ'));
    return dir.normalize();
  }

  getRightXZ(): THREE.Vector3 {
    const dir = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ'));
    return dir.normalize();
  }
}
