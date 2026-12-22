import * as THREE from 'three';
import type { PlayerController } from './PlayerController.ts';
import { TUNING } from './PlayerPhysics.ts';

const BASE_FOV = 76;
const EYE_BELOW_TOP = 0.15;

/**
 * Turns the simulated player state into a camera pose with subtle procedural feedback:
 * head bob, strafe roll, wall-run tilt, landing dip, slide height and speed FOV.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  /** Stride phase (radians); shared with the body animation and footstep sounds. */
  bobPhase = 0;

  private eyeHeight = TUNING.standHeight - EYE_BELOW_TOP;
  private roll = 0;
  private fov = BASE_FOV;
  private dip = 0;
  private dipVel = 0;
  private bobAmount = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.05, 2600);
    this.camera.rotation.order = 'YXZ';
  }

  reset(): void {
    this.eyeHeight = TUNING.standHeight - EYE_BELOW_TOP;
    this.roll = 0;
    this.dip = 0;
    this.dipVel = 0;
    this.bobAmount = 0;
  }

  onLand(impact: number, motion: number): void {
    this.dipVel -= Math.min(impact, 22) * 0.075 * motion;
  }

  onJump(motion: number): void {
    this.dipVel -= 0.5 * motion;
  }

  /**
   * @param alpha  interpolation factor between the last two physics steps
   * @param strafe current strafe input (-1..1)
   * @param motion camera motion scale: 1 = full, ~0.25 = reduced
   */
  update(dt: number, player: PlayerController, alpha: number, strafe: number, motion: number): void {
    const cam = this.camera;
    const speed = player.horizontalSpeed;
    const k = (rate: number): number => 1 - Math.exp(-rate * dt);

    // Eye height follows the collision height (lower while sliding).
    this.eyeHeight += (player.height - EYE_BELOW_TOP - this.eyeHeight) * k(14);

    // Landing dip: a damped spring kicked by impacts.
    this.dipVel += (-190 * this.dip - 24 * this.dipVel) * dt;
    this.dip += this.dipVel * dt;

    // Head bob only while running on the ground.
    const running = player.state === 'ground' && speed > 1;
    if (running) this.bobPhase += speed * dt * 1.85;
    this.bobAmount += ((running ? Math.min(1, speed / TUNING.sprintSpeed) : 0) - this.bobAmount) * k(10);
    const full = motion >= 1 ? 1 : 0; // bob is dropped entirely in reduced-motion mode
    const bobY = Math.sin(this.bobPhase * 2) * 0.035 * this.bobAmount * full;
    const bobX = Math.cos(this.bobPhase) * 0.025 * this.bobAmount * full;

    // Roll: lean into strafes, tilt toward the wall while wall-running, twist during a vault.
    let rollTarget = -strafe * 0.022 * motion;
    if (player.state === 'wallrun') rollTarget = -player.wallSide * 0.14 * (0.4 + 0.6 * motion);
    let pitchOffset = 0;
    if (player.state === 'climb') {
      const arc = Math.sin(player.climbProgress * Math.PI);
      pitchOffset = -arc * (player.climbKind === 'vault' ? 0.14 : 0.2) * motion;
      rollTarget = arc * 0.06 * motion * (player.climbKind === 'vault' ? 1 : 0);
    }
    this.roll += (rollTarget - this.roll) * k(9);

    // Speed-dependent field of view.
    const fast = Math.min(1, Math.max(0, (speed - TUNING.walkSpeed) / (TUNING.slideMaxSpeed - TUNING.walkSpeed)));
    const fovTarget = BASE_FOV + fast * 16 * (0.3 + 0.7 * motion);
    this.fov += (fovTarget - this.fov) * k(5);
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }

    const x = player.prevX + (player.x - player.prevX) * alpha;
    const y = player.prevY + (player.y - player.prevY) * alpha;
    const z = player.prevZ + (player.z - player.prevZ) * alpha;
    const cos = Math.cos(player.yaw);
    const sin = Math.sin(player.yaw);
    cam.position.set(x + bobX * cos, y + this.eyeHeight + this.dip + bobY, z - bobX * sin);
    cam.rotation.set(player.pitch + pitchOffset, player.yaw, this.roll);
  }
}
