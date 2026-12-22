import * as THREE from 'three';
import { MOVE } from './MovementConfig';
import type { PlayerController } from './PlayerController';

const BASE_FOV = 82;
const SPEED_FOV = 14;
const DEG = Math.PI / 180;

function smooth(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * First-person camera rig. Turns player state into restrained procedural motion:
 * head bob, strafe lean, wall-run tilt, speed FOV, landing dip and vault dips.
 * `motionScale` (1 = full, lower = reduced motion) scales every effect.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  motionScale = 1;

  private fov = BASE_FOV;
  private roll = 0;
  private bobWeight = 0;
  private dip = 0;
  private dipVelocity = 0;
  private pitchKick = 0;
  private pitchKickVelocity = 0;
  private scriptedPitch = 0;
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.06, 2600);
  }

  /** Spring impulse when the feet hit the ground. */
  onLand(impact: number): void {
    const strength = Math.min(1, Math.max(0, (impact - 3) / 17));
    this.dipVelocity -= 0.9 + strength * 2.6;
    this.pitchKickVelocity -= strength * 0.9;
  }

  onJump(): void {
    this.dipVelocity -= 0.55;
    this.pitchKickVelocity += 0.22;
  }

  reset(): void {
    this.roll = 0;
    this.dip = 0;
    this.dipVelocity = 0;
    this.pitchKick = 0;
    this.pitchKickVelocity = 0;
    this.scriptedPitch = 0;
    this.bobWeight = 0;
    this.fov = BASE_FOV;
  }

  update(
    dt: number,
    player: PlayerController,
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    strafe: number,
  ): void {
    const m = this.motionScale;
    const speed = player.horizontalSpeed;

    // --- Landing / take-off spring (critically-ish damped)
    const stiffness = 170;
    const damping = 20;
    this.dipVelocity += (-stiffness * this.dip - damping * this.dipVelocity) * dt;
    this.dip += this.dipVelocity * dt;
    this.dip = Math.max(-0.32, Math.min(0.12, this.dip));
    this.pitchKickVelocity += (-150 * this.pitchKick - 19 * this.pitchKickVelocity) * dt;
    this.pitchKick += this.pitchKickVelocity * dt;

    // --- Head bob, driven by distance run so it always matches the footsteps
    const running = player.state === 'ground' && speed > 1.2;
    const onWall = player.state === 'wallrun';
    this.bobWeight = smooth(this.bobWeight, running ? 1 : onWall ? 0.7 : 0, 9, dt);
    const fast = speed > MOVE.walkSpeed + 0.8;
    const strideLength = onWall ? 2.1 : fast ? 2.45 : 1.85;
    const phase = (player.stride / strideLength) * Math.PI * 2;
    const amplitude = (fast ? 0.042 : 0.03) * this.bobWeight * m;
    const bobY = -Math.abs(Math.sin(phase * 0.5)) * amplitude * 1.6 + amplitude * 0.8;
    const bobX = Math.sin(phase * 0.5) * amplitude * 0.55;

    // --- Roll: lean into strafes, tilt toward a wall while running on it, bank in slides
    let rollTarget = -strafe * 1.5 * DEG;
    if (onWall) rollTarget = -player.wallSide * 9 * DEG;
    else if (player.state === 'slide') rollTarget += 2.6 * DEG;
    const move = player.scripted;
    let scriptedPitchTarget = 0;
    if (player.state === 'scripted' && move) {
      const p = move.t / move.duration;
      const arc = Math.sin(Math.PI * p);
      if (move.kind === 'vault') {
        scriptedPitchTarget = -arc * 9 * DEG;
        rollTarget += arc * 5 * DEG;
      } else {
        scriptedPitchTarget = arc * 6 * DEG - Math.sin(Math.PI * Math.min(1, p * 1.6)) * 9 * DEG;
      }
    }
    this.roll = smooth(this.roll, rollTarget * m, onWall ? 9 : 11, dt);
    this.scriptedPitch = smooth(this.scriptedPitch, scriptedPitchTarget * m, 16, dt);

    // --- Speed-dependent field of view
    const t = Math.max(0, Math.min(1, (speed - 5.5) / 7));
    const eased = t * t * (3 - 2 * t);
    const fovTarget = BASE_FOV + SPEED_FOV * eased * (0.3 + 0.7 * m) + (onWall ? 3 * m : 0);
    this.fov = smooth(this.fov, fovTarget, 5, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // --- Compose
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const eye = y + player.eyeHeight + player.stepOffset + this.dip * m + bobY;
    this.camera.position.set(x + cosYaw * bobX, eye, z - sinYaw * bobX);
    this.euler.set(pitch + this.pitchKick * m + this.scriptedPitch, yaw, this.roll);
    this.camera.quaternion.setFromEuler(this.euler);
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
