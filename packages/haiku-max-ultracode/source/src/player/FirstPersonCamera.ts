import * as THREE from 'three';
import type { PlayerController, PlayerEvent } from './PlayerController.js';

const BASE_FOV = 72;
const SPRINT_FOV_GAIN = 9;
const LOOK_RATE = 0.0022;
const PITCH_LIMIT = 1.45;
/** Scale applied to every camera effect when the player picks reduced camera motion. */
const REDUCED_SCALE = 0.3;

/** Frame-rate independent exponential smoothing toward a target value. */
export function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * First-person camera. It reads the controller's interpolated state and adds the feedback effects:
 * head bob, speed-based FOV, strafe and wall-run roll, landing dip, takeoff kick and a vault pose.
 * The controller owns yaw (it drives movement); pitch is owned here.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  pitch = 0;

  private eyeHeight = 1.62;
  private bobPhase = 0;
  private bobStrength = 0;
  private roll = 0;
  private fov = BASE_FOV;
  private landDip = 0;
  private jumpKick = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.05, 1800);
    this.camera.rotation.order = 'YXZ';
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Applies a mouse delta. Positive dx turns right; positive dy (mouse down) looks down. */
  look(controller: PlayerController, dx: number, dy: number, sensitivity: number): void {
    controller.yaw -= dx * LOOK_RATE * sensitivity;
    this.pitch = Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, this.pitch - dy * LOOK_RATE * sensitivity));
  }

  /** Reacts to controller events that need a camera response. */
  onEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
        this.jumpKick = 0.035;
        break;
      case 'land':
        this.landDip = Math.max(this.landDip, Math.min(0.22, event.impact * 0.012));
        break;
      case 'respawn':
        this.landDip = 0;
        this.jumpKick = 0;
        break;
      default:
        break;
    }
  }

  update(controller: PlayerController, dt: number, alpha: number, strafe: number, reducedMotion: boolean): void {
    const motion = reducedMotion ? REDUCED_SCALE : 1;
    const body = controller.body;
    const x = controller.prevX + (body.x - controller.prevX) * alpha;
    const y = controller.prevY + (body.y - controller.prevY) * alpha;
    const z = controller.prevZ + (body.z - controller.prevZ) * alpha;

    // Eye height eases through slides and returns to standing height when there is headroom.
    this.eyeHeight = damp(this.eyeHeight, controller.eyeHeight, 16, dt);

    // Head bob: a stride-driven dip that is only active while running on the ground.
    const speed = controller.horizontalSpeed;
    const onGround = controller.grounded && controller.state === 'ground';
    const targetBob = onGround ? Math.min(1, speed / 9.8) * 0.035 * motion : 0;
    this.bobStrength = damp(this.bobStrength, targetBob, 10, dt);
    if (onGround) this.bobPhase += speed * dt * 0.96;
    const bobY = -Math.abs(Math.cos(this.bobPhase)) * this.bobStrength;
    const bobSide = Math.sin(this.bobPhase) * this.bobStrength * 0.5;

    // Roll: a small lean into strafing, or a tilt toward the wall during a wall run.
    let targetRoll = -strafe * 0.018 * motion;
    if (controller.state === 'wallrun') {
      const right = controller.rightVector();
      const towardWallX = -controller.wallNormalX;
      const towardWallZ = -controller.wallNormalZ;
      const side = towardWallX * right.x + towardWallZ * right.z;
      targetRoll = -side * 0.14 * motion;
    }
    this.roll = damp(this.roll, targetRoll, 8, dt);

    // Speed-based FOV gives a sense of pace without shaking the view.
    const sprintT = Math.min(1, Math.max(0, (speed - 7) / 3));
    const targetFov = BASE_FOV + sprintT * SPRINT_FOV_GAIN * (reducedMotion ? 0.5 : 1);
    this.fov = damp(this.fov, targetFov, 4, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // Landing dip and takeoff kick decay back to neutral.
    this.landDip = damp(this.landDip, 0, 9, dt);
    this.jumpKick = damp(this.jumpKick, 0, 8, dt);

    // Vault and mantle: the view dips toward the obstacle while the body moves over it.
    const progress = controller.kinematicProgress;
    const kinematic = progress >= 0 ? Math.sin(progress * Math.PI) : 0;
    const vaultLook = kinematic * 0.16 * motion;

    const right = controller.rightVector();
    const sideways = bobSide;
    this.camera.position.set(
      x + right.x * sideways,
      y + this.eyeHeight + bobY - this.landDip * motion - kinematic * 0.05 * motion,
      z + right.z * sideways,
    );
    this.camera.rotation.set(this.pitch + this.jumpKick * motion - vaultLook, controller.yaw, this.roll, 'YXZ');
  }
}
