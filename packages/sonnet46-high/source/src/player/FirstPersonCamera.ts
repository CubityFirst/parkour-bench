import * as THREE from 'three';

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;
  sensitivity = 0.002;
  reducedMotion = false;

  private bobTime = 0;
  private bobAmount = 0;
  private targetFov = 75;
  private currentFov = 75;
  private baseFov = 75;
  private rollAmount = 0;
  private targetRoll = 0;
  private landImpact = 0;
  private targetWallTilt = 0;
  private vaultPitch = 0;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  applyMouseDelta(dx: number, dy: number) {
    this.yaw -= dx * this.sensitivity;
    this.pitch -= dy * this.sensitivity;
    this.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.pitch));
  }

  update(dt: number, speed: number, maxSpeed: number, isGrounded: boolean, isSprinting: boolean,
         isSliding: boolean, wallRunDir: number, strafeDot: number) {
    // Head bob
    if (isGrounded && speed > 1 && !isSliding) {
      const bobFreq = isSprinting ? 12 : 8;
      this.bobTime += dt * bobFreq;
      this.bobAmount = THREE.MathUtils.lerp(this.bobAmount, (isSprinting ? 0.012 : 0.007) * Math.min(speed / 5, 1), dt * 8);
    } else {
      this.bobAmount = THREE.MathUtils.lerp(this.bobAmount, 0, dt * 8);
    }

    // FOV
    const speedRatio = Math.min(speed / maxSpeed, 1);
    this.targetFov = this.baseFov + speedRatio * 12;
    if (isSliding) this.targetFov = this.baseFov - 5;
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, this.targetFov, dt * 6);
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    // Roll (strafe)
    this.targetRoll = -strafeDot * 0.025;
    // Wall run tilt
    this.targetWallTilt = wallRunDir * (this.reducedMotion ? 0.03 : 0.08);
    this.targetRoll += this.targetWallTilt;
    this.rollAmount = THREE.MathUtils.lerp(this.rollAmount, this.targetRoll, dt * 8);

    // Land impact
    this.landImpact = THREE.MathUtils.lerp(this.landImpact, 0, dt * 12);

    // Vault pitch
    this.vaultPitch = THREE.MathUtils.lerp(this.vaultPitch, 0, dt * 10);
  }

  triggerLand(speed: number) {
    if (!this.reducedMotion) {
      this.landImpact = Math.min(speed * 0.004, 0.06);
    }
  }

  triggerVault() {
    if (!this.reducedMotion) this.vaultPitch = 0.08;
  }

  applyToObject(parent: THREE.Object3D, heightOffset: number) {
    const euler = new THREE.Euler(0, this.yaw, 0, 'YXZ');
    parent.quaternion.setFromEuler(euler);

    const bobY = this.reducedMotion ? 0 : Math.sin(this.bobTime) * this.bobAmount;
    const bobX = this.reducedMotion ? 0 : Math.cos(this.bobTime * 0.5) * this.bobAmount * 0.5;

    this.camera.position.set(
      bobX,
      heightOffset + bobY + this.landImpact,
      0
    );

    const camEuler = new THREE.Euler(
      this.pitch + this.vaultPitch - this.landImpact,
      0,
      this.rollAmount,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(camEuler);
  }
}
