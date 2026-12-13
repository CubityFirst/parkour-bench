import * as THREE from 'three';
import { GameSettings, ParkourAction } from '../game/GameState';
import { PHYSICS } from './PlayerPhysics';

export interface CameraMotionInput {
  position: THREE.Vector3;
  eyeHeight: number;
  horizontalSpeed: number;
  strafeInput: number; // -1..1
  grounded: boolean;
  action: ParkourAction;
  wallSide: -1 | 0 | 1;
  vaultProgress: number;
  mantleProgress: number;
  dt: number;
}

/**
 * First-person camera rig with smooth mouse look, speed-dependent FOV,
 * subtle athletic head bob, strafe roll, wall-run tilt, slide dip, and landing/vault impacts.
 */
export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public yaw = 0;
  public pitch = 0;

  private smoothedEyeHeight: number = PHYSICS.EYE_STAND;
  private currentFov = 78;
  private currentRoll = 0;
  private bobPhase = 0;
  private bobAmount = 0;

  // Spring-damped vertical landing/takeoff & pitch impulses
  private impactY = 0;
  private impactVelY = 0;
  private pitchKick = 0;
  private pitchKickVel = 0;

  private settings: GameSettings;

  constructor(camera: THREE.PerspectiveCamera, settings: GameSettings) {
    this.camera = camera;
    this.camera.rotation.order = 'YXZ';
    this.settings = settings;
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
  }

  public reset(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.smoothedEyeHeight = PHYSICS.EYE_STAND;
    this.currentFov = 78;
    this.currentRoll = 0;
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.impactY = 0;
    this.impactVelY = 0;
    this.pitchKick = 0;
    this.pitchKickVel = 0;
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
  }

  public applyMouseDelta(movementX: number, movementY: number): void {
    const sens = 0.0021 * this.settings.mouseSensitivity;
    // Clamp abnormal single-frame pointer-lock spikes
    const dx = Math.max(-180, Math.min(180, movementX));
    const dy = Math.max(-180, Math.min(180, movementY));

    this.yaw -= dx * sens;
    this.pitch -= dy * sens;
    const maxPitch = Math.PI * 0.47; // ~84.6 degrees
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
  }

  public triggerJumpImpulse(): void {
    const mult = this.settings.reducedCameraMotion ? 0.25 : 1.0;
    this.impactVelY += 0.65 * mult;
    this.pitchKickVel += 0.32 * mult;
  }

  public triggerLandingImpact(fallSpeed: number): void {
    const mult = this.settings.reducedCameraMotion ? 0.22 : 1.0;
    const severity = Math.min(1.0, Math.max(0.18, (fallSpeed - 3.5) / 14.0));
    this.impactVelY -= 2.4 * severity * mult;
    this.pitchKickVel -= 0.55 * severity * mult;
  }

  public triggerVaultKick(): void {
    const mult = this.settings.reducedCameraMotion ? 0.25 : 1.0;
    this.pitchKickVel -= 0.42 * mult;
  }

  public triggerMantleKick(): void {
    const mult = this.settings.reducedCameraMotion ? 0.25 : 1.0;
    this.impactVelY -= 1.2 * mult;
    this.pitchKickVel -= 0.48 * mult;
  }

  public update(input: CameraMotionInput): void {
    const { dt } = input;
    const reduced = this.settings.reducedCameraMotion;
    const bobScale = reduced ? 0.1 : 1.0;
    const rollScale = reduced ? 0.22 : 1.0;
    const wallRollScale = reduced ? 0.4 : 1.0;

    // 1. Smooth eye height transition (standing <-> sliding)
    const eyeAlpha = 1 - Math.exp(-16 * dt);
    this.smoothedEyeHeight += (input.eyeHeight - this.smoothedEyeHeight) * eyeAlpha;

    // 2. Spring-damper for landing dip & pitch kick
    const stiffnessY = 140;
    const dampingY = 18;
    this.impactVelY += (-stiffnessY * this.impactY - dampingY * this.impactVelY) * dt;
    this.impactY += this.impactVelY * dt;
    this.impactY = Math.max(-0.24, Math.min(0.14, this.impactY));

    const stiffnessP = 120;
    const dampingP = 17;
    this.pitchKickVel += (-stiffnessP * this.pitchKick - dampingP * this.pitchKickVel) * dt;
    this.pitchKick += this.pitchKickVel * dt;
    this.pitchKick = Math.max(-0.08, Math.min(0.06, this.pitchKick));

    // 3. Subtle athletic head bob when moving on ground or wall-running
    const movingFastOnSurface =
      (input.grounded && input.action !== 'slide' && input.horizontalSpeed > 1.2) ||
      input.action === 'wallrun';

    const targetBob = movingFastOnSurface
      ? Math.min(1, input.horizontalSpeed / PHYSICS.SPRINT_SPEED)
      : 0;
    const bobAlpha = 1 - Math.exp(-10 * dt);
    this.bobAmount += (targetBob - this.bobAmount) * bobAlpha;

    const bobFreq = input.action === 'wallrun' ? 14.5 : 8.5 + targetBob * 4.5;
    if (this.bobAmount > 0.01) {
      this.bobPhase += dt * bobFreq;
    }

    const bobY = Math.sin(this.bobPhase * 2) * 0.036 * this.bobAmount * bobScale;
    const bobX = Math.cos(this.bobPhase) * 0.022 * this.bobAmount * bobScale;

    // 4. Procedural camera motion during vault & mantle
    let actionPitchOffset = 0;
    let actionRollOffset = 0;
    let actionYOffset = 0;
    if (input.action === 'vault') {
      const arc = Math.sin(input.vaultProgress * Math.PI);
      actionPitchOffset = -0.065 * arc * (reduced ? 0.25 : 1.0);
      actionRollOffset = 0.07 * arc * (reduced ? 0.2 : 1.0);
      actionYOffset = 0.07 * arc * (reduced ? 0.3 : 1.0);
    } else if (input.action === 'mantle') {
      const arc = Math.sin(input.mantleProgress * Math.PI);
      actionPitchOffset = -0.09 * arc * (reduced ? 0.25 : 1.0);
      actionYOffset = -0.06 * arc * (reduced ? 0.3 : 1.0);
    } else if (input.action === 'zipline') {
      actionRollOffset = Math.sin(performance.now() * 0.005) * 0.022 * (reduced ? 0.15 : 1.0);
    }

    // 5. Target camera roll (strafe tilt, slide tilt, wall-run tilt)
    let targetRoll = -input.strafeInput * 0.028 * rollScale;
    if (input.action === 'slide') {
      targetRoll = -0.055 * rollScale;
    } else if (input.action === 'wallrun' && input.wallSide !== 0) {
      // Tilt slightly toward the wall surface as specified
      targetRoll = -input.wallSide * 0.165 * wallRollScale;
    }
    targetRoll += actionRollOffset;

    const rollAlpha = 1 - Math.exp(-11 * dt);
    this.currentRoll += (targetRoll - this.currentRoll) * rollAlpha;

    // 6. Speed-dependent FOV (communicates acceleration & parkour flow cleanly)
    const speedRatio = Math.max(0, Math.min(1.25, (input.horizontalSpeed - 5.5) / 8.0));
    const maxFovBoost = reduced ? 4.5 : 12.0;
    let targetFov = 78 + speedRatio * maxFovBoost;
    if (input.action === 'zipline') targetFov = 78 + (reduced ? 5.5 : 14.5);
    if (input.action === 'slide') targetFov += reduced ? 1.0 : 2.5;

    const fovAlpha = 1 - Math.exp(-8 * dt);
    this.currentFov += (targetFov - this.currentFov) * fovAlpha;
    if (Math.abs(this.camera.fov - this.currentFov) > 0.03) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 7. Apply world-space camera transform
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    this.camera.position.set(
      input.position.x + rightX * bobX,
      input.position.y + this.smoothedEyeHeight + bobY + this.impactY + actionYOffset,
      input.position.z + rightZ * bobX
    );

    this.camera.rotation.set(
      this.pitch + this.pitchKick + actionPitchOffset,
      this.yaw,
      this.currentRoll,
      'YXZ'
    );
  }
}
