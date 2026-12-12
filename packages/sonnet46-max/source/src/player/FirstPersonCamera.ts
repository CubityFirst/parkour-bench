import * as THREE from 'three';

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private bobTime = 0;
  private bobAmt = 0;
  private rollAmt = 0;
  private fovBase = 75;
  private fovCurrent = 75;
  private landShake = 0;
  private vaultTilt = 0;
  private wallRollDir = 0; // -1 or 1

  constructor() {
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 2000);
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  look(dx: number, dy: number, sensitivity: number) {
    this.yaw -= dx * sensitivity;
    this.pitch -= dy * sensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
  }

  triggerLand(hard: boolean) {
    this.landShake = hard ? 0.06 : 0.025;
  }

  triggerVault() {
    this.vaultTilt = 0.12;
  }

  setWallRun(dir: number) { // 0 = none, -1 = left, 1 = right
    this.wallRollDir = dir;
  }

  update(
    playerPos: THREE.Vector3,
    eyeHeight: number,
    dt: number,
    speed: number,
    grounded: boolean,
    strafing: number,
    reducedMotion: boolean
  ) {
    const motionScale = reducedMotion ? 0.2 : 1.0;

    // Head bob
    if (grounded && speed > 1.5) {
      this.bobTime += dt * (speed > 7 ? 2.4 : 1.6);
      this.bobAmt = THREE.MathUtils.lerp(this.bobAmt, Math.min(speed * 0.0025, 0.012) * motionScale, 0.1);
    } else {
      this.bobAmt = THREE.MathUtils.lerp(this.bobAmt, 0, 0.1);
    }
    const bobY = Math.sin(this.bobTime) * this.bobAmt;
    const bobX = Math.sin(this.bobTime * 0.5) * this.bobAmt * 0.5;

    // Landing shake
    this.landShake = THREE.MathUtils.lerp(this.landShake, 0, 0.18);
    const shakeY = Math.sin(Date.now() * 0.04) * this.landShake * motionScale;

    // Vault tilt
    this.vaultTilt = THREE.MathUtils.lerp(this.vaultTilt, 0, 0.12);

    // Camera roll (strafe + wall run)
    const targetRoll = (strafing * -0.025 + this.wallRollDir * 0.12) * motionScale;
    this.rollAmt = THREE.MathUtils.lerp(this.rollAmt, targetRoll, 0.08);

    // FOV
    const targetFov = this.fovBase + Math.min(speed * 0.4, 12);
    this.fovCurrent = THREE.MathUtils.lerp(this.fovCurrent, targetFov, 0.08);
    this.camera.fov = this.fovCurrent;
    this.camera.updateProjectionMatrix();

    // Position
    this.camera.position.set(
      playerPos.x + bobX,
      playerPos.y + eyeHeight + bobY + shakeY,
      playerPos.z
    );

    // Rotation: yaw (Y), pitch (X), roll (Z)
    const euler = new THREE.Euler(
      this.pitch + this.vaultTilt,
      this.yaw,
      this.rollAmt,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(euler);
  }

  getForwardDir(): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ'));
    return dir.normalize();
  }

  getRightDir(): THREE.Vector3 {
    const dir = new THREE.Vector3(1, 0, 0);
    dir.applyEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ'));
    return dir.normalize();
  }
}
