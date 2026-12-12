import * as THREE from 'three';
import { clamp, damp } from '../core/MathUtils';
import { MOVEMENT } from './MovementConfig';
import { MoveState, ParkourFrameEvents, WallSide } from './ParkourSystem';

const BASE_FOV = 75;
const SPRINT_FOV = 86;
const MOUSE_BASE_SENS = 0.0022;
const EYE_INSET = 0.15;

export interface CameraEffectsInput {
  grounded: boolean;
  horizontalSpeed: number;
  strafeInput: number;
  wallRunSide: WallSide;
  state: MoveState;
  scriptedType: 'vault' | 'mantle' | null;
  scriptedProgress: number | null;
  bodyHeight: number;
  events: ParkourFrameEvents;
}

/** Owns the THREE.PerspectiveCamera and all first-person feel effects layered on top of yaw/pitch mouse look. */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;
  reducedMotion = false;

  private bobTime = 0;
  private smoothedEyeHeight = 1.65;
  private currentFov = BASE_FOV;
  private currentRoll = 0;
  private currentWallTilt = 0;
  private currentExtraPitch = 0;
  private landTimer = 0;
  private takeoffTimer = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.1, 500);
    this.camera.rotation.order = 'YXZ';
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  applyMouseDelta(dx: number, dy: number): void {
    this.yaw -= dx * MOUSE_BASE_SENS;
    this.pitch -= dy * MOUSE_BASE_SENS;
    this.pitch = clamp(this.pitch, -Math.PI / 2 + 0.05, Math.PI / 2 - 0.05);
  }

  getForward(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  getRight(): THREE.Vector3 {
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  update(dt: number, bodyPosition: THREE.Vector3, input: CameraEffectsInput): void {
    const motionScale = this.reducedMotion ? 0.15 : 1;

    if (input.events.landed) this.landTimer = 0.18;
    if (input.events.jumped) this.takeoffTimer = 0.14;
    this.landTimer = Math.max(0, this.landTimer - dt);
    this.takeoffTimer = Math.max(0, this.takeoffTimer - dt);

    const targetEyeHeight = input.bodyHeight - EYE_INSET;
    this.smoothedEyeHeight = damp(this.smoothedEyeHeight, targetEyeHeight, 14, dt);

    const speedFactor01 = clamp(input.horizontalSpeed / MOVEMENT.baseSpeed, 0, 1);
    const sprintFactor = clamp(
      (input.horizontalSpeed - MOVEMENT.baseSpeed) / (MOVEMENT.sprintSpeed - MOVEMENT.baseSpeed),
      0,
      1,
    );

    const targetFov = BASE_FOV + (SPRINT_FOV - BASE_FOV) * sprintFactor;
    this.currentFov = damp(this.currentFov, targetFov, 5, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.01) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    let bobVertical = 0;
    let bobHorizontal = 0;
    if (input.grounded && input.state === 'normal') {
      this.bobTime += dt * (6 + sprintFactor * 4.5);
      const ampV = 0.045 + sprintFactor * 0.02;
      const ampH = 0.03 + sprintFactor * 0.015;
      bobVertical = Math.sin(this.bobTime) * ampV * speedFactor01 * motionScale;
      bobHorizontal = Math.cos(this.bobTime * 0.5) * ampH * speedFactor01 * motionScale;
    }

    const targetRoll = input.state === 'normal' && input.grounded ? -input.strafeInput * 0.04 * motionScale : 0;
    this.currentRoll = damp(this.currentRoll, targetRoll, 8, dt);

    const wallTiltTarget =
      input.wallRunSide === 'left' ? 0.2 * motionScale : input.wallRunSide === 'right' ? -0.2 * motionScale : 0;
    this.currentWallTilt = damp(this.currentWallTilt, wallTiltTarget, 10, dt);

    let extraPitchTarget = 0;
    if (input.scriptedType && input.scriptedProgress !== null) {
      const t = input.scriptedProgress;
      const hump = Math.sin(Math.PI * t);
      extraPitchTarget = (input.scriptedType === 'vault' ? -0.09 : -0.12) * hump * motionScale;
    }
    this.currentExtraPitch = damp(this.currentExtraPitch, extraPitchTarget, 12, dt);

    const landDip = (this.landTimer / 0.18) * 0.09 * motionScale;
    const takeoffLift = (this.takeoffTimer / 0.14) * 0.05 * motionScale;

    const right = this.getRight();
    const eyeY = bodyPosition.y + this.smoothedEyeHeight - landDip + takeoffLift + bobVertical;

    this.camera.position.set(bodyPosition.x + right.x * bobHorizontal, eyeY, bodyPosition.z + right.z * bobHorizontal);
    this.camera.rotation.set(this.pitch + this.currentExtraPitch, this.yaw, this.currentRoll + this.currentWallTilt);
  }
}
