import * as THREE from 'three';

export class FirstPersonCamera {
  public camera: THREE.PerspectiveCamera;
  public euler = new THREE.Euler(0, 0, 0, 'YXZ');

  private lookSensitivity = 1.0;
  private baseFieldOfView = 70;
  private maxFieldOfView = 85;
  private motionIntensity = 1.0;

  // Head bob
  private bobCycle = 0;
  private bobAmount = 0.015;
  private bobFrequency = 7;

  // Landing
  private landingImpact = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.camera = new THREE.PerspectiveCamera(
      this.baseFieldOfView,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      1000
    );
  }

  public update(
    playerPos: THREE.Vector3,
    playerVel: THREE.Vector3,
    isGrounded: boolean,
    deltaTime: number
  ): void {
    this.camera.position.copy(playerPos);

    // Speed-based FOV
    const speed = new THREE.Vector2(playerVel.x, playerVel.z).length();
    const targetFOV = this.baseFieldOfView + (speed / 15) * (this.maxFieldOfView - this.baseFieldOfView);
    this.camera.fov += (targetFOV - this.camera.fov) * 5 * deltaTime;

    // Head bob
    if (isGrounded && speed > 2) {
      this.bobCycle += deltaTime * this.bobFrequency;
      const bobY = Math.sin(this.bobCycle) * this.bobAmount * this.motionIntensity * (speed / 10);
      const bobX = Math.cos(this.bobCycle * 0.5) * this.bobAmount * 0.5 * this.motionIntensity;

      this.camera.position.y += bobY;
      this.euler.z = bobX * this.motionIntensity;
    } else {
      this.bobCycle = 0;
      this.euler.z += (0 - this.euler.z) * 5 * deltaTime;
    }

    // Landing impact
    if (this.landingImpact > 0) {
      this.camera.position.y -= this.landingImpact * 0.1 * this.motionIntensity;
      this.landingImpact -= deltaTime * 10;
    }

    this.camera.updateProjectionMatrix();
    this.camera.quaternion.setFromEuler(this.euler);
  }

  public setLookSensitivity(sensitivity: number): void {
    this.lookSensitivity = sensitivity;
  }

  public setMotionIntensity(intensity: number): void {
    this.motionIntensity = intensity;
  }

  public rotate(deltaX: number, deltaY: number): void {
    this.euler.setFromQuaternion(this.camera.quaternion);
    this.euler.y -= deltaX * this.lookSensitivity * 0.001;
    this.euler.x -= deltaY * this.lookSensitivity * 0.001;
    this.euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.euler.x));
  }

  public triggerLanding(): void {
    this.landingImpact = 0.5;
  }

  public onWindowResize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
