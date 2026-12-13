import * as THREE from 'three';
import { TUNING } from '../config';
import type { IFirstPersonCamera, PlayerEvent, PlayerState, Settings } from '../types';

const DEG = Math.PI / 180;
const TWO_PI = Math.PI * 2;

const MAX_ROLL = 14 * DEG;
const WALL_ROLL = 11 * DEG;
const STRAFE_ROLL = 1.6 * DEG;
const SLIDE_ROLL = 2.5 * DEG;
const MAX_PITCH = Math.PI / 2 - 0.01;

/** A jump in feet position larger than this within one frame is a teleport. */
const TELEPORT_DISTANCE_SQ = 3 * 3;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Frame-rate independent exponential approach. */
function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * Pure presentation camera. Reads PlayerState, never writes it.
 *
 * The interpolated feet position used for rendering is published on
 * camera.userData.feet (THREE.Vector3) so the body meshes can follow the
 * exact same smoothed position.
 */
export class FirstPersonCamera implements IFirstPersonCamera {
  private readonly camera: THREE.PerspectiveCamera;

  // Fixed-step interpolation
  private readonly lastPos = new THREE.Vector3();
  private readonly stepDelta = new THREE.Vector3();
  private readonly feet = new THREE.Vector3();
  private initialised = false;

  // Eye height (critically damped spring)
  private eyeHeight: number = TUNING.standHeight - TUNING.eyeOffset;
  private eyeVel = 0;

  // Head bob
  private bobPhase = 0;
  private bobAmount = 0;

  // Landing / take-off spring (vertical offset in metres)
  private dip = 0;
  private dipVel = 0;

  private roll = 0;
  private pitchOffset = 0;
  private actionY = 0;
  private fov: number = TUNING.baseFov;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    camera.rotation.order = 'YXZ';
    camera.fov = TUNING.baseFov;
    camera.updateProjectionMatrix();
    camera.userData.feet = this.feet;
  }

  reset(state: PlayerState): void {
    this.initialised = true;
    this.lastPos.copy(state.position);
    this.stepDelta.set(0, 0, 0);
    this.feet.copy(state.position);
    this.eyeHeight = state.height - TUNING.eyeOffset;
    this.eyeVel = 0;
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.dip = 0;
    this.dipVel = 0;
    this.roll = 0;
    this.pitchOffset = 0;
    this.actionY = 0;
    this.fov = TUNING.baseFov;
    this.applyFov();
    this.camera.position.set(state.position.x, state.position.y + this.eyeHeight, state.position.z);
    this.camera.rotation.set(clamp(state.pitch, -MAX_PITCH, MAX_PITCH), state.yaw, 0, 'YXZ');
  }

  update(dt: number, state: PlayerState, events: readonly PlayerEvent[], settings: Settings, alpha: number): void {
    const p = state.position;
    const v = state.velocity;
    const reduced = settings.reducedMotion;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;

    // ---- teleport / respawn detection
    let respawned = !this.initialised;
    for (let i = 0; i < events.length; i++) {
      if (events[i].type === 'respawn') respawned = true;
    }
    const mx = p.x - this.lastPos.x;
    const my = p.y - this.lastPos.y;
    const mz = p.z - this.lastPos.z;
    const movedSq = mx * mx + my * my + mz * mz;
    if (respawned || movedSq > TELEPORT_DISTANCE_SQ) {
      this.reset(state);
      return;
    }

    // ---- interpolation between the previous and the current fixed step.
    // The camera only sees the state once per rendered frame (0..n physics
    // steps may have happened), so the previous step position is
    // reconstructed: for free movement it is position - velocity * fixedDt;
    // for scripted moves (vault / mantle), where velocity does not describe
    // the motion, it is estimated from the observed displacement.
    if (state.mode === 'vault' || state.mode === 'mantle') {
      if (movedSq > 1e-12 && dt > 0) {
        const steps = Math.max(1, Math.round(dt / TUNING.fixedDt));
        this.stepDelta.set(mx / steps, my / steps, mz / steps);
      }
    } else {
      this.stepDelta.set(v.x * TUNING.fixedDt, v.y * TUNING.fixedDt, v.z * TUNING.fixedDt);
    }
    this.lastPos.copy(p);
    const back = 1 - clamp(alpha, 0, 1);
    this.feet.set(p.x - this.stepDelta.x * back, p.y - this.stepDelta.y * back, p.z - this.stepDelta.z * back);

    // ---- eye height: exact critically damped spring towards the collider height
    {
      const target = state.height - TUNING.eyeOffset;
      const omega = 16;
      const x = this.eyeHeight - target;
      const temp = (this.eyeVel + omega * x) * dt;
      const e = Math.exp(-omega * dt);
      this.eyeVel = (this.eyeVel - omega * temp) * e;
      this.eyeHeight = target + (x + temp) * e;
    }

    // ---- events: landing dip and take-off nudge feed one spring
    if (!reduced) {
      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        if (ev.type === 'land') {
          if (ev.impact > 2) this.dipVel -= Math.min(ev.impact, 18) * 0.2;
        } else if (ev.type === 'jump' || ev.type === 'wallJump') {
          this.dipVel -= 0.4;
        }
      }
      // Slightly under-damped spring, sub-stepped so it is stable at any frame rate.
      const n = Math.max(1, Math.ceil(dt * 120));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        this.dipVel += (-170 * this.dip - 17 * this.dipVel) * h;
        this.dip += this.dipVel * h;
      }
      this.dip = clamp(this.dip, -0.22, 0.08);
    } else {
      this.dip = 0;
      this.dipVel = 0;
    }

    // ---- head bob, driven by distance travelled on the ground
    const sprintFrac = clamp((state.speed - TUNING.walkSpeed) / (TUNING.sprintSpeed - TUNING.walkSpeed), 0, 1);
    const grounded = state.onGround && state.mode === 'ground';
    const bobTarget = grounded && !reduced ? clamp(state.speed / TUNING.walkSpeed, 0, 1) : 0;
    this.bobAmount = damp(this.bobAmount, bobTarget, 10, dt);
    if (grounded) {
      const strideLength = 3.2 + 1.4 * sprintFrac; // metres per two steps
      this.bobPhase = (this.bobPhase + (state.speed * dt * TWO_PI) / strideLength) % TWO_PI;
    }
    const bobY = Math.sin(this.bobPhase * 2) * (0.018 + 0.014 * sprintFrac) * this.bobAmount;
    const bobX = Math.cos(this.bobPhase) * 0.012 * this.bobAmount;

    // ---- roll. Positive rotation.z leans the head to the LEFT.
    const cosY = Math.cos(state.yaw);
    const sinY = Math.sin(state.yaw);
    let rollTarget = 0;
    if (state.mode === 'wallrun') {
      // Lean away from the wall: wall on the right (+1) -> lean left (+roll).
      rollTarget = state.wallSide * WALL_ROLL * (reduced ? 0.5 : 1);
    } else if (!reduced) {
      if (state.mode === 'slide') {
        rollTarget = SLIDE_ROLL;
      } else if (state.mode === 'ground' || state.mode === 'air') {
        const lateral = v.x * cosY - v.z * sinY; // velocity along the player's right
        rollTarget = -clamp(lateral / TUNING.sprintSpeed, -1, 1) * STRAFE_ROLL;
      }
    }
    this.roll = clamp(damp(this.roll, rollTarget, 9, dt), -MAX_ROLL, MAX_ROLL);

    // ---- action pitch / height offsets (vault, mantle, slide)
    const actionScale = reduced ? 0.4 : 1;
    let pitchTarget = 0;
    let yTarget = 0;
    if (state.mode === 'vault') {
      const arc = Math.sin(Math.PI * clamp(state.actionProgress, 0, 1));
      pitchTarget = -0.11 * arc * actionScale;
      yTarget = -0.07 * arc * actionScale;
    } else if (state.mode === 'mantle') {
      const arc = Math.sin(Math.PI * clamp(state.actionProgress, 0, 1));
      pitchTarget = -0.09 * arc * actionScale;
      yTarget = -0.04 * arc * actionScale;
    } else if (state.mode === 'slide' && !reduced) {
      pitchTarget = 0.03;
    }
    this.pitchOffset = damp(this.pitchOffset, pitchTarget, 14, dt);
    this.actionY = damp(this.actionY, yTarget, 14, dt);

    // ---- speed dependent field of view
    let fovTarget: number = TUNING.baseFov;
    if (!reduced) {
      let t = clamp((state.speed - TUNING.walkSpeed) / (TUNING.slideMaxSpeed - TUNING.walkSpeed), 0, 1);
      t = t * t * (3 - 2 * t);
      fovTarget += TUNING.maxFovBoost * t;
    }
    this.fov = damp(this.fov, fovTarget, 5, dt);
    this.applyFov();

    // ---- apply
    this.camera.position.set(
      this.feet.x + cosY * bobX,
      this.feet.y + this.eyeHeight + bobY + this.dip + this.actionY,
      this.feet.z - sinY * bobX,
    );
    const pitch = clamp(state.pitch + this.pitchOffset + this.dip * 0.3, -MAX_PITCH, MAX_PITCH);
    this.camera.rotation.set(pitch, state.yaw, this.roll, 'YXZ');
  }

  private applyFov(): void {
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }
  }
}
