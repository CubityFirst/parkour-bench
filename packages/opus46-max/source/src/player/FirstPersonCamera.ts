import * as THREE from 'three';

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  yaw = Math.PI;
  pitch = 0;
  roll = 0;
  targetRoll = 0;
  baseFov = 75;
  currentFov = 75;
  targetFov = 75;
  sensitivity = 0.002;
  reducedMotion = false;

  private eyeHeight = 1.6;
  private currentEyeHeight = 1.6;
  private targetEyeHeight = 1.6;
  private bobPhase = 0;
  private bobAmount = 0;
  private landImpact = 0;
  private vaultTilt = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1200);
  }

  setSensitivity(val: number) {
    this.sensitivity = val;
  }

  setReducedMotion(val: boolean) {
    this.reducedMotion = val;
  }

  handleMouse(dx: number, dy: number) {
    this.yaw -= dx * this.sensitivity;
    this.pitch -= dy * this.sensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
  }

  getForward(): THREE.Vector3 {
    const f = new THREE.Vector3(
      -Math.sin(this.yaw),
      0,
      -Math.cos(this.yaw),
    );
    return f.normalize();
  }

  getRight(): THREE.Vector3 {
    const forward = this.getForward();
    return new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
  }

  getLookDirection(): THREE.Vector3 {
    return new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch),
    ).normalize();
  }

  setTargetHeight(height: number) {
    this.targetEyeHeight = height;
  }

  update(position: THREE.Vector3, speed: number, grounded: boolean, sprinting: boolean, dt: number) {
    this.currentEyeHeight += (this.targetEyeHeight - this.currentEyeHeight) * Math.min(1, 12 * dt);

    // FOV
    if (!this.reducedMotion) {
      this.targetFov = this.baseFov + Math.min(speed / 12, 1) * 10;
    } else {
      this.targetFov = this.baseFov;
    }
    this.currentFov += (this.targetFov - this.currentFov) * Math.min(1, 6 * dt);
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    // Head bob
    if (grounded && speed > 1 && !this.reducedMotion) {
      const freq = sprinting ? 10 : 7;
      const amp = sprinting ? 0.04 : 0.025;
      this.bobPhase += dt * freq;
      this.bobAmount += (amp - this.bobAmount) * Math.min(1, 8 * dt);
    } else {
      this.bobAmount *= 1 - Math.min(1, 8 * dt);
    }

    // Landing impact
    this.landImpact *= 1 - Math.min(1, 10 * dt);
    this.vaultTilt *= 1 - Math.min(1, 6 * dt);

    // Roll
    this.roll += (this.targetRoll - this.roll) * Math.min(1, 8 * dt);

    // Apply to camera
    const bobY = Math.sin(this.bobPhase) * this.bobAmount;
    const bobX = Math.cos(this.bobPhase * 0.5) * this.bobAmount * 0.5;
    const impactY = -this.landImpact * 0.1;

    this.camera.position.set(
      position.x + bobX,
      position.y + this.currentEyeHeight + bobY + impactY,
      position.z,
    );

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(
      this.pitch + this.vaultTilt,
      this.yaw,
      this.roll,
    );
  }

  triggerLandImpact(speed: number) {
    if (this.reducedMotion) return;
    this.landImpact = Math.min(Math.abs(speed) / 15, 1);
  }

  triggerVault() {
    if (this.reducedMotion) return;
    this.vaultTilt = -0.15;
  }

  setWallRunTilt(side: 'left' | 'right' | null) {
    if (this.reducedMotion || !side) {
      this.targetRoll = 0;
      return;
    }
    this.targetRoll = side === 'left' ? 0.12 : -0.12;
  }

  setStrafeTilt(inputX: number) {
    if (this.reducedMotion) return;
    this.targetRoll = -inputX * 0.03;
  }

  resize(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
