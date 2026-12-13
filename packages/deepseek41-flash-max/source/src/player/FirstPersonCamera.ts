import * as THREE from 'three';
import type { PlayerController } from './PlayerController';
import { clamp, damp } from '../utils/math';

export interface CameraOptions {
  reducedMotion: boolean;
}

/**
 * First-person camera: smooth eye-height transitions, speed FOV, strafe roll,
 * wall-run lean, landing impact and a tiny amount of sprint bob.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  private eyeY = 1.62;
  private bobPhase = 0;
  private roll = 0;
  private fov = 80;
  private initialized = false;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(80, aspect, 0.05, 1400);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(0, 31.6, 65);
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  snap(player: PlayerController): void {
    this.eyeY = player.eyeHeight;
    this.bobPhase = 0;
    this.roll = 0;
    this.fov = 80;
    this.initialized = true;
    this.camera.fov = 80;
    this.camera.updateProjectionMatrix();
    this.apply(player, 0);
  }

  update(dt: number, player: PlayerController, options: CameraOptions): void {
    if (!this.initialized) this.snap(player);
    const motion = options.reducedMotion ? 0 : 1;
    const speed = player.horizontalSpeed;
    const speedRatio = clamp(speed / 11.2, 0, 1.15);
    const groundedRun = player.grounded && !player.isSliding && player.mode !== 'vault';

    // Smooth the eye height so slides and mantles read as body motion.
    this.eyeY = damp(this.eyeY, player.eyeHeight, 16, dt);

    if (groundedRun) {
      this.bobPhase += speed * dt * 1.8;
    }

    const bobStrength = motion * (0.012 + 0.022 * speedRatio) * clamp(speed / 5, 0, 1);
    const bobY = Math.sin(this.bobPhase * 2) * bobStrength;
    const bobSide = Math.cos(this.bobPhase) * bobStrength * 1.4;

    // Landing impact and jump feedback.
    const land = motion * player.landKick;
    const jump = motion * player.jumpKick;

    // Wall lean and strafing roll are intentionally subtle.
    const lateral =
      speed > 0.1
        ? (player.velocity.x * player.rightX + player.velocity.z * player.rightZ) / Math.max(speed, 2)
        : 0;
    const strafeRoll = -clamp(lateral, -1, 1) * 0.017 * clamp(speed / 9, 0, 1);
    const wallRoll = player.isWallRunning ? (player.wallOnRight ? -0.145 : 0.145) : 0;
    const slideRoll = player.isSliding ? 0.018 : 0;
    const vaultRoll = motion * Math.sin(player.vaultProgress * Math.PI) * -0.035;
    const targetRoll = (strafeRoll + wallRoll + slideRoll + vaultRoll) * (options.reducedMotion ? 0 : 1);
    this.roll = damp(this.roll, targetRoll, 8.5, dt);

    // Vault dips the view down, mantling lifts it slightly.
    const vaultDip = Math.sin(player.vaultProgress * Math.PI) * 0.13 * motion;
    const mantleLift = Math.sin(player.mantleProgress * Math.PI) * 0.035 * motion;
    const landDip = land * 0.16;
    const jumpLift = jump * 0.025;

    const sideX = player.rightX * bobSide * 0.5;
    const sideZ = player.rightZ * bobSide * 0.5;

    this.camera.position.set(
      player.position.x + sideX,
      player.position.y + this.eyeY + bobY + jumpLift + mantleLift - landDip - vaultDip,
      player.position.z + sideZ,
    );

    const pitchOffset =
      (-land * 0.035 + jump * 0.01 - Math.sin(player.vaultProgress * Math.PI) * 0.055) * motion;
    this.camera.rotation.set(
      clamp(player.pitch + pitchOffset, -1.56, 1.56),
      player.yaw,
      this.roll,
    );

    // Speed widens the lens subtly; wall runs add a touch more.
    const targetFov =
      80 +
      clamp((speed - 6.2) / 5, 0, 1) * 8 * (options.reducedMotion ? 0.45 : 1) +
      (player.isWallRunning ? 2.5 : 0) +
      (player.isSliding ? 1.5 : 0);
    this.fov = damp(this.fov, targetFov, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.005) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  /** Directly position the camera for menu/finish cinematics. */
  apply(player: PlayerController, dt: number): void {
    this.eyeY = player.eyeHeight;
    this.camera.position.set(player.position.x, player.position.y + this.eyeY, player.position.z);
    this.camera.rotation.set(player.pitch, player.yaw, 0);
    if (dt > 0) this.camera.updateMatrixWorld();
  }
}
