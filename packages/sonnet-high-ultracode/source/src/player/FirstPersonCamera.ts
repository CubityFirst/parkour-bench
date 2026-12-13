import * as THREE from 'three';
import { TUNING as T } from './PlayerPhysics';
import type { PlayerState } from './PlayerState';

const BASE_FOV = 76;

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * Turns the player's simulation state into the rendered first-person view.
 * All the "feel" lives here: head bob, speed FOV, strafe roll, wall-run tilt,
 * landing impact, slide height and the dip while vaulting. Everything is
 * scaled by `motion` (0..1) so the "reduce camera motion" option can calm it.
 */
export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.05, 3200);

  /** Eye height above the feet, smoothed (m). Read by the body renderer. */
  eyeHeight: number = T.standEye;
  /** Phase of the running cycle (radians). Read by the body renderer. */
  bobPhase = 0;
  /** Current roll in radians (positive = lean right). */
  roll = 0;

  private fov = BASE_FOV;
  private landOffset = 0;
  private landVel = 0;
  private strafeRoll = 0;
  private wallRoll = 0;
  private bobAmp = 0;
  private bobSide = 0;
  private climbDip = 0;
  private climbPitch = 0;
  private slideRoll = 0;

  /** Called on a takeoff: a tiny lift of the eye. */
  onJump(motion: number): void {
    this.landVel += 0.9 * motion;
  }

  /** Called on landing with the downward speed at impact (m/s). */
  onLand(impact: number, motion: number): void {
    const k = Math.min(22, impact) * 0.1;
    this.landVel -= k * (0.35 + 0.65 * motion);
  }

  /** Re-snap after a teleport or respawn so nothing eases across the map. */
  snap(s: PlayerState): void {
    this.eyeHeight = s.height < T.standHeight ? T.slideEye : T.standEye;
    this.landOffset = 0;
    this.landVel = 0;
    this.roll = 0;
    this.wallRoll = 0;
    this.strafeRoll = 0;
    this.fov = BASE_FOV;
  }

  update(dt: number, s: PlayerState, alpha: number, motion: number): void {
    const speed = s.speed;
    const sprintRatio = Math.min(1, speed / T.sprintSpeed);
    const crouched = s.mode === 'slide' || s.height < T.standHeight;

    // ---- eye height ------------------------------------------------------
    const eyeTarget = crouched ? T.slideEye : T.standEye;
    this.eyeHeight = damp(this.eyeHeight, eyeTarget, crouched ? 16 : 9, dt);

    // ---- landing / takeoff spring ---------------------------------------
    // Substepped at the fixed rate so a slow frame can never destabilise the spring.
    const k = 190;
    const c = 17;
    const subSteps = Math.max(1, Math.ceil(dt / T.fixedDt));
    const sub = dt / subSteps;
    for (let i = 0; i < subSteps; i++) {
      this.landVel += (-k * this.landOffset - c * this.landVel) * sub;
      this.landOffset += this.landVel * sub;
    }
    this.landOffset = Math.max(-0.35, Math.min(0.25, this.landOffset));
    this.landVel = Math.max(-6, Math.min(6, this.landVel));

    // ---- head bob (on foot only) ----------------------------------------
    const onFoot = s.mode === 'ground' && s.grounded && speed > 0.8;
    if (onFoot) this.bobPhase += speed * dt * 1.3;
    const ampTarget = onFoot ? (0.012 + 0.026 * sprintRatio) * motion : 0;
    this.bobAmp = damp(this.bobAmp, ampTarget, 8, dt);
    const bobY = Math.sin(this.bobPhase * 2) * this.bobAmp;
    this.bobSide = Math.cos(this.bobPhase) * this.bobAmp * 0.7;

    // ---- roll: strafing + wall-run tilt ---------------------------------
    const strafeTarget = s.strafeInput * 0.028 * (s.grounded ? 1 : 0.6) * motion * Math.min(1, speed / 4);
    this.strafeRoll = damp(this.strafeRoll, strafeTarget, 8, dt);
    const wallTarget = s.mode === 'wallrun' && s.wall ? s.wall.side * 0.2 * (0.35 + 0.65 * motion) : 0;
    this.wallRoll = damp(this.wallRoll, wallTarget, 7, dt);
    const slideTarget = s.mode === 'slide' ? 0.035 * motion : 0;
    this.slideRoll = damp(this.slideRoll, slideTarget, 8, dt);
    this.roll = this.strafeRoll + this.wallRoll + this.slideRoll;

    // ---- vault / mantle dip ---------------------------------------------
    let dipTarget = 0;
    let pitchTarget = 0;
    if (s.climb) {
      const u = Math.min(1, s.climb.t / s.climb.duration);
      const bell = Math.sin(Math.PI * u);
      dipTarget = -0.16 * bell * motion;
      pitchTarget = (s.climb.kind === 'vault' ? -0.14 : 0.05) * bell * motion;
    }
    this.climbDip = damp(this.climbDip, dipTarget, 18, dt);
    this.climbPitch = damp(this.climbPitch, pitchTarget, 14, dt);

    // ---- field of view ---------------------------------------------------
    const fovTarget = BASE_FOV + sprintRatio * sprintRatio * 15 * motion + (s.mode === 'wallrun' ? 3 * motion : 0);
    this.fov = damp(this.fov, fovTarget, 5, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // ---- final pose ------------------------------------------------------
    const p = s.pos;
    const q = s.prevPos;
    const x = q.x + (p.x - q.x) * alpha;
    const y = q.y + (p.y - q.y) * alpha;
    const z = q.z + (p.z - q.z) * alpha;
    const sin = Math.sin(s.yaw);
    const cos = Math.cos(s.yaw);
    // Sideways bob along the camera's right vector (cos, 0, -sin).
    this.camera.position.set(
      x + cos * this.bobSide,
      y + this.eyeHeight + bobY + this.landOffset + this.climbDip,
      z - sin * this.bobSide,
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(s.pitch + this.climbPitch, s.yaw, -this.roll);
  }
}
