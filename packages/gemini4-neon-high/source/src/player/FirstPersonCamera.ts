import * as THREE from 'three';
import { PHYSICS_CONFIG as CFG, PhysicsEvents, PlayerInputState, PlayerPhysicsState } from './PlayerPhysics';

export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public sensitivity = 1.0;
  public reducedMotion = false;

  private readonly baseFov = 78;
  private currentFov = 78;
  private currentEyeHeight: number = CFG.STAND_EYE_HEIGHT;
  private currentRoll = 0;
  private bobPhase = 0;
  private bobOffsetY = 0;
  private bobOffsetX = 0;

  // Spring impulse offsets for landings, jumps, vaults, and mantles
  private impactY = 0;
  private impactVelY = 0;
  private pitchKick = 0;
  private pitchKickVel = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.08, 1200);
    this.camera.rotation.order = 'YXZ';
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public applyMouseDelta(state: PlayerPhysicsState, dx: number, dy: number): void {
    const sens = 0.0021 * this.sensitivity;
    state.yaw -= dx * sens;
    state.pitch = THREE.MathUtils.clamp(state.pitch - dy * sens, -Math.PI * 0.47, Math.PI * 0.47);
  }

  public triggerEvents(events: PhysicsEvents): void {
    const m = this.reducedMotion ? 0.3 : 1.0;

    if (events.jumped || events.wallJumped) {
      this.pitchKickVel += 0.35 * m;
      this.impactVelY += 0.45 * m;
    }

    if (events.landed) {
      const strength = THREE.MathUtils.clamp(events.landingSpeed / 14, 0.25, 1.25);
      this.impactVelY -= 2.3 * strength * m;
      this.pitchKickVel -= 0.65 * strength * m;
    }

    if (events.vaultStarted) {
      this.pitchKickVel -= 0.85 * m;
      this.impactVelY -= 0.6 * m;
    }

    if (events.mantleStarted) {
      this.pitchKickVel += 0.9 * m;
      this.impactVelY -= 0.75 * m;
    }
  }

  public reset(state: PlayerPhysicsState): void {
    this.currentFov = this.baseFov;
    this.currentEyeHeight = CFG.STAND_EYE_HEIGHT;
    this.currentRoll = 0;
    this.bobPhase = 0;
    this.bobOffsetY = 0;
    this.bobOffsetX = 0;
    this.impactY = 0;
    this.impactVelY = 0;
    this.pitchKick = 0;
    this.pitchKickVel = 0;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(state.position.x, state.position.y + CFG.STAND_EYE_HEIGHT, state.position.z);
    this.camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ');
  }

  public update(state: PlayerPhysicsState, input: PlayerInputState, dt: number): void {
    const motionScale = this.reducedMotion ? 0.25 : 1.0;

    // 1. Smooth eye height transition (standing <-> sliding/crouching)
    const targetEye = state.isSliding || state.isCrouching ? CFG.SLIDE_EYE_HEIGHT : CFG.STAND_EYE_HEIGHT;
    this.currentEyeHeight = THREE.MathUtils.lerp(this.currentEyeHeight, targetEye, Math.min(1, dt * 15));

    // 2. Speed-dependent FOV kick (communicates athletic flow)
    const speedRatio = THREE.MathUtils.clamp((state.horizontalSpeed - 5.5) / 8.0, 0, 1);
    let targetFov = this.baseFov + speedRatio * (this.reducedMotion ? 4.5 : 11.5);
    if (state.isSliding) targetFov += this.reducedMotion ? 2 : 5;
    if (state.isWallRunning) targetFov += this.reducedMotion ? 2 : 4.5;
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, dt * 8));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 3. Subtle athletic head bob when walking/sprinting
    if (state.grounded && !state.isSliding && state.horizontalSpeed > 1.2) {
      const freq = state.actionState === 'sprint' ? 11.4 : 8.2;
      const amp = (state.actionState === 'sprint' ? 0.052 : 0.026) * motionScale;
      this.bobPhase += dt * freq;
      const targetBobY = Math.sin(this.bobPhase * 2) * amp;
      const targetBobX = Math.cos(this.bobPhase) * amp * 0.55;
      this.bobOffsetY = THREE.MathUtils.lerp(this.bobOffsetY, targetBobY, Math.min(1, dt * 14));
      this.bobOffsetX = THREE.MathUtils.lerp(this.bobOffsetX, targetBobX, Math.min(1, dt * 14));
    } else {
      this.bobOffsetY = THREE.MathUtils.lerp(this.bobOffsetY, 0, Math.min(1, dt * 10));
      this.bobOffsetX = THREE.MathUtils.lerp(this.bobOffsetX, 0, Math.min(1, dt * 10));
    }

    // 4. Camera roll (wall-run tilt, strafe bank, slide lean, vault tilt)
    let targetRoll = -input.right * 0.024 * motionScale;
    if (state.isWallRunning) {
      // Tilt slightly toward the wall (left wall -> +roll tilts top left; right wall -> -roll tilts top right)
      const wallRoll = THREE.MathUtils.degToRad(this.reducedMotion ? 3.2 : 10.5);
      targetRoll = state.wallRunSide === 'left' ? wallRoll : -wallRoll;
    } else if (state.isSliding) {
      targetRoll = THREE.MathUtils.degToRad(this.reducedMotion ? -1.2 : -3.8);
    } else if (state.isVaulting) {
      const vaultArc = Math.sin((state.transitionTimer / state.transitionDuration) * Math.PI);
      targetRoll = -vaultArc * THREE.MathUtils.degToRad(this.reducedMotion ? 2 : 7.5);
    }
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, Math.min(1, dt * 10));

    // 5. Damped springs for landing impact & pitch response
    const springK = 140;
    const damping = 18;
    this.impactVelY += (-springK * this.impactY - damping * this.impactVelY) * dt;
    this.impactY = THREE.MathUtils.clamp(this.impactY + this.impactVelY * dt, -0.28, 0.18);

    this.pitchKickVel += (-120 * this.pitchKick - 16 * this.pitchKickVel) * dt;
    this.pitchKick = THREE.MathUtils.clamp(this.pitchKick + this.pitchKickVel * dt, -0.14, 0.14);

    // 6. Apply final world transform
    const rightVec = state.getRightVector();
    this.camera.position.set(
      state.position.x + rightVec.x * this.bobOffsetX,
      state.position.y + this.currentEyeHeight + this.bobOffsetY + this.impactY,
      state.position.z + rightVec.z * this.bobOffsetX
    );

    const finalPitch = THREE.MathUtils.clamp(state.pitch + this.pitchKick, -Math.PI * 0.48, Math.PI * 0.48);
    this.camera.rotation.set(finalPitch, state.yaw, this.currentRoll, 'YXZ');
  }
}
