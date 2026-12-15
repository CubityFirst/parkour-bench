import type { PerspectiveCamera } from 'three';
import { clamp } from '../game/GameState';
import type { PlayerController } from './PlayerController';

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * First-person camera with smooth mouse look, speed FOV, slide height blending,
 * head bob, landing recoil, strafe roll, wall-run tilt and a reduced-motion mode.
 */
export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;
  sensitivity = 1.0;
  reducedMotion = false;

  readonly baseFov = 76;

  private eyeHeight = 1.7;
  private bobPhase = 0;
  private roll = 0;
  private landOffset = 0;
  private jumpOffset = 0;
  private pitchOffset = 0;
  private fov = 76;
  private lastAppliedFov = 76;
  private slideClock = 0;

  constructor(readonly camera: PerspectiveCamera) {
    camera.near = 0.05;
    camera.far = 2600;
    camera.fov = this.baseFov;
    camera.rotation.order = 'YXZ';
    camera.updateProjectionMatrix();
  }

  get currentFov(): number {
    return this.fov;
  }

  applyLook(movementX: number, movementY: number): void {
    const scale = 0.0021 * this.sensitivity;
    this.yaw -= movementX * scale;
    this.pitch -= movementY * scale;
    this.pitch = clamp(this.pitch, -1.46, 1.46);
  }

  reset(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.eyeHeight = 1.7;
    this.bobPhase = 0;
    this.roll = 0;
    this.landOffset = 0;
    this.jumpOffset = 0;
    this.pitchOffset = 0;
    this.fov = this.baseFov;
    this.lastAppliedFov = this.baseFov;
    this.slideClock = 0;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  onJump(): void {
    this.jumpOffset = 0.032;
    this.pitchOffset += 0.012;
  }

  onLand(impact: number): void {
    const strength = clamp((impact - 2.5) / 13, 0, 1.15);
    this.landOffset = -Math.max(0, strength) * 0.2;
    this.pitchOffset -= strength * 0.05;
  }

  onWallJump(): void {
    this.jumpOffset = 0.025;
    this.pitchOffset += 0.018;
  }

  onVaultEnd(): void {
    this.landOffset = Math.min(this.landOffset, -0.035);
  }

  onMantleEnd(): void {
    this.landOffset = Math.min(this.landOffset, -0.02);
  }

  update(dt: number, player: PlayerController): void {
    const motionScale = this.reducedMotion ? 0.16 : 1;
    const speed = player.horizontalSpeed;
    const speedNorm = clamp((speed - 5.0) / 6.2, 0, 1);
    const sliding = player.state === 'sliding';
    const wallRunning = player.state === 'wallrun';
    const vaulting = player.state === 'vault';
    const mantling = player.state === 'mantle';

    // Eye height blends smoothly between standing and the low slide pose.
    const targetEye = sliding ? 0.68 : 1.7;
    this.eyeHeight = damp(this.eyeHeight, targetEye, 15, dt);

    // Subtle head bob while running on the ground.
    let bobX = 0;
    let bobY = 0;
    const strideActive = player.grounded && player.state === 'normal' && speed > 0.6;
    if (strideActive) {
      this.bobPhase += dt * (4.6 + speed * 0.9);
      const amp = (0.015 + 0.03 * speedNorm) * motionScale;
      bobX = Math.sin(this.bobPhase) * amp * 0.9;
      bobY = Math.sin(this.bobPhase * 2) * amp * 0.52;
    } else if (sliding && speed > 1) {
      // A very light low-frequency vibration under the slide.
      this.slideClock += dt;
      const amp = 0.008 * motionScale;
      bobY = Math.sin(this.slideClock * 42) * amp;
      bobX = Math.sin(this.slideClock * 29) * amp * 0.6;
    }

    // Recoil offsets relax back to neutral.
    this.landOffset = damp(this.landOffset, 0, 10, dt);
    this.jumpOffset = damp(this.jumpOffset, 0, 11, dt);
    this.pitchOffset = damp(this.pitchOffset, 0, 9, dt);

    let extraPitch = 0;
    let extraRoll = 0;
    let extraLift = 0;
    if (vaulting) {
      const p = player.motionProgress;
      const bell = Math.sin(Math.PI * p);
      extraLift = bell * 0.09 * motionScale;
      extraRoll = bell * 0.055 * motionScale;
      extraPitch = -bell * 0.035 * motionScale;
    } else if (mantling) {
      const p = player.motionProgress;
      const bell = Math.sin(Math.PI * p);
      extraLift = bell * 0.05 * motionScale;
      extraRoll = -bell * 0.04 * motionScale;
      extraPitch = -bell * 0.05 * motionScale;
    }

    // Strafe roll + wall-run lean toward the wall.
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const localRightVel = player.velocity.x * cosY - player.velocity.z * sinY;
    let targetRoll = -clamp(localRightVel / 10.8, -1, 1) * 0.034;
    if (wallRunning) {
      const side = player.activeWallSide;
      targetRoll += side === 'right' ? -0.15 : side === 'left' ? 0.15 : 0;
    }
    targetRoll = targetRoll * motionScale + extraRoll;
    this.roll = damp(this.roll, targetRoll, 9, dt);

    // Speed-dependent FOV with a little extra kick for wall-runs and slides.
    // Reduced-motion mode keeps most of the FOV boost dialled back for comfort.
    let fovAdd = speedNorm * 10.5;
    if (wallRunning) fovAdd += 5.5;
    if (sliding) fovAdd += 2.0;
    if (vaulting) fovAdd += 2.5 * Math.sin(Math.PI * player.motionProgress);
    if (this.reducedMotion) fovAdd *= 0.3;
    const targetFov = Math.min(100, this.baseFov + fovAdd);
    this.fov = damp(this.fov, targetFov, 5.5, dt);
    if (Math.abs(this.fov - this.lastAppliedFov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
      this.lastAppliedFov = this.fov;
    }

    // Compose final camera transform. During a wall-run the viewpoint eases slightly away
    // from the wall while still leaning toward it, keeping the route readable beside the steel.
    const rightX = cosY;
    const rightZ = -sinY;
    let wallOffsetX = 0;
    if (wallRunning) {
      const side = player.activeWallSide;
      wallOffsetX = side === 'right' ? -0.15 : side === 'left' ? 0.15 : 0;
    }
    this.camera.position.set(
      player.position.x + rightX * bobX + wallOffsetX,
      player.position.y + this.eyeHeight + bobY + this.landOffset + this.jumpOffset + extraLift,
      player.position.z + rightZ * bobX,
    );
    this.camera.rotation.set(this.pitch + this.pitchOffset + extraPitch, this.yaw, this.roll, 'YXZ');
  }
}
