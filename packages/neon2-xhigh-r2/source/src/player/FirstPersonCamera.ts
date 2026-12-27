import * as THREE from 'three';
import { ParkourAction } from '../game/GameState';
import { PHYSICS } from './PlayerPhysics';

export interface CameraFeedbackState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  grounded: boolean;
  action: ParkourAction;
  wallSide: 'left' | 'right' | null;
  vaultProgress: number;
  mantleProgress: number;
  strafeInput: number; // -1 left, +1 right
  reducedMotion: boolean;
}

export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public yaw = 0; // Radians; 0 faces -Z
  public pitch = 0; // Radians; clamped to [-1.46, 1.46]

  private currentEyeHeight: number = PHYSICS.STAND_EYE_HEIGHT;
  private currentRoll = 0;
  private currentFov = 78;
  private landingDip = 0;
  private landingDipVel = 0;
  private bobPhase = 0;
  private prevSinBob = 0;
  private bobOffsetX = 0;
  private bobOffsetY = 0;
  private extraPitch = 0;

  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(78, aspect, 0.08, 1200);
    this.camera.rotation.order = 'YXZ';
  }

  public setOrientation(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = Math.max(-1.46, Math.min(1.46, pitch));
  }

  public reset(yaw: number, pitch = 0): void {
    this.setOrientation(yaw, pitch);
    this.currentEyeHeight = PHYSICS.STAND_EYE_HEIGHT;
    this.currentRoll = 0;
    this.currentFov = 78;
    this.landingDip = 0;
    this.landingDipVel = 0;
    this.bobPhase = 0;
    this.prevSinBob = 0;
    this.bobOffsetX = 0;
    this.bobOffsetY = 0;
    this.extraPitch = 0;
  }

  public addLookDelta(dx: number, dy: number, sensitivity: number): void {
    const scale = 0.0021 * sensitivity;
    this.yaw -= dx * scale;
    this.pitch = Math.max(-1.46, Math.min(1.46, this.pitch - dy * scale));
  }

  public triggerLandingImpact(impactSpeed: number, reducedMotion: boolean): void {
    const mult = reducedMotion ? 0.25 : 1.0;
    const strength = Math.min(1.0, (impactSpeed - 2.0) / 14.0);
    if (strength > 0) {
      this.landingDipVel -= (2.8 + strength * 4.2) * mult;
    }
  }

  public triggerJumpKick(reducedMotion: boolean): void {
    const mult = reducedMotion ? 0.25 : 1.0;
    this.landingDipVel += 1.5 * mult;
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  /**
   * Updates camera transform, FOV, roll, head bob, and returns true on footstep cadence troughs.
   */
  public update(state: CameraFeedbackState, dt: number): boolean {
    const motionScale = state.reducedMotion ? 0.24 : 1.0;
    const horizSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    let footstepTriggered = false;

    // 1. Eye height transition (smooth slide/crouch lowering & rising)
    const targetEye =
      state.action === 'slide' || state.action === 'crouch'
        ? PHYSICS.SLIDE_EYE_HEIGHT
        : PHYSICS.STAND_EYE_HEIGHT;
    this.currentEyeHeight = THREE.MathUtils.lerp(
      this.currentEyeHeight,
      targetEye,
      1 - Math.exp(-15 * dt)
    );

    // 2. Landing compression spring damper
    const springK = 155;
    const damping = 18;
    const springAcc = -springK * this.landingDip - damping * this.landingDipVel;
    this.landingDipVel += springAcc * dt;
    this.landingDip += this.landingDipVel * dt;
    this.landingDip = Math.max(-0.26, Math.min(0.14, this.landingDip));

    // 3. Head bob & footstep cadence
    const isRunningOnSurface =
      (state.grounded && (state.action === 'walk' || state.action === 'sprint')) ||
      state.action === 'wallrun-left' ||
      state.action === 'wallrun-right';

    if (isRunningOnSurface && horizSpeed > 1.2) {
      const strideFreq =
        state.action === 'wallrun-left' || state.action === 'wallrun-right'
          ? 14.2
          : THREE.MathUtils.clamp(horizSpeed * 1.16, 6.0, 14.0);
      this.bobPhase += strideFreq * dt;

      const sinVal = Math.sin(this.bobPhase);
      // Trigger footstep at each downward stride trough
      if (this.prevSinBob >= -0.75 && sinVal < -0.75) {
        footstepTriggered = true;
      }
      this.prevSinBob = sinVal;

      const speedFactor = Math.min(1, horizSpeed / 11.5);
      const targetBobY = sinVal * 0.042 * speedFactor * motionScale;
      const targetBobX = Math.cos(this.bobPhase * 0.5) * 0.026 * speedFactor * motionScale;
      this.bobOffsetY = THREE.MathUtils.lerp(this.bobOffsetY, targetBobY, 1 - Math.exp(-18 * dt));
      this.bobOffsetX = THREE.MathUtils.lerp(this.bobOffsetX, targetBobX, 1 - Math.exp(-18 * dt));
    } else {
      this.bobOffsetY = THREE.MathUtils.lerp(this.bobOffsetY, 0, 1 - Math.exp(-12 * dt));
      this.bobOffsetX = THREE.MathUtils.lerp(this.bobOffsetX, 0, 1 - Math.exp(-12 * dt));
    }

    // 4. Camera roll (strafe, wall-run tilt, slide tilt, vault banking)
    let targetRoll = -state.strafeInput * 0.032 * motionScale;
    let targetExtraPitch = 0;

    if (state.wallSide === 'right') {
      // Tilts subtly toward the right wall to anchor spatial contact
      targetRoll = -0.185 * (state.reducedMotion ? 0.3 : 1.0);
    } else if (state.wallSide === 'left') {
      targetRoll = 0.185 * (state.reducedMotion ? 0.3 : 1.0);
    } else if (state.action === 'slide') {
      targetRoll = -0.08 * motionScale;
      targetExtraPitch = 0.04 * motionScale;
    } else if (state.action === 'vault') {
      const arc = Math.sin(state.vaultProgress * Math.PI);
      targetRoll = 0.09 * arc * motionScale;
      targetExtraPitch = -0.11 * arc * motionScale;
    } else if (state.action === 'mantle') {
      const arc = Math.sin(state.mantleProgress * Math.PI);
      targetExtraPitch = 0.09 * arc * motionScale;
    } else if (state.action === 'zipline') {
      targetRoll = Math.sin(performance.now() * 0.004) * 0.025 * motionScale;
    }

    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, 1 - Math.exp(-11 * dt));
    this.extraPitch = THREE.MathUtils.lerp(
      this.extraPitch,
      targetExtraPitch,
      1 - Math.exp(-13 * dt)
    );

    // 5. Speed-dependent dynamic FOV
    const speedBoostFov =
      state.action === 'zipline'
        ? 13.0
        : THREE.MathUtils.clamp((horizSpeed - 6.0) * 1.45, 0, 12.5);
    const targetFov = 78 + speedBoostFov * (state.reducedMotion ? 0.25 : 1.0);
    if (Math.abs(targetFov - this.currentFov) > 0.02) {
      this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, 1 - Math.exp(-7.5 * dt));
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 6. Compose final camera position & rotation
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    this.camera.position.set(
      state.position.x + rightX * this.bobOffsetX,
      state.position.y + this.currentEyeHeight + this.landingDip + this.bobOffsetY,
      state.position.z + rightZ * this.bobOffsetX
    );

    this.euler.set(
      THREE.MathUtils.clamp(this.pitch + this.extraPitch, -1.49, 1.49),
      this.yaw,
      this.currentRoll,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(this.euler);

    return footstepTriggered;
  }
}
