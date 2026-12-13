import { Euler, MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { CFG } from './PlayerConfig';
import type { PlayerEvent, PlayerState } from './PlayerState';

const HALF_PI = Math.PI / 2;

export interface CameraSettings {
  sensitivity: number;
  /** 0 = no procedural motion at all, 1 = full. */
  motion: number;
  fov: number;
}

/**
 * All of the first-person camera feel lives here: mouse look plus the layer of
 * procedural motion that communicates speed and impact. Every effect is scaled
 * by `settings.motion` so players who dislike camera movement can turn it off
 * without changing the gameplay at all.
 */
/** Longest step the camera springs may be integrated with, for stability. */
const SPRING_MAX_DT = 1 / 90;

export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;

  private eyeSmooth = CFG.eyeStand;
  private bobPhase = 0;
  private bobOffset = new Vector3();
  private landOffset = 0;
  private landVel = 0;
  private roll = 0;
  private kickPitch = 0;
  private kickPitchVel = 0;
  private dip = 0;
  private dipVel = 0;
  private fov = CFG.fovBase;
  private lastY = 0;
  private stepOffset = 0;
  private euler = new Euler(0, 0, 0, 'YXZ');
  private tmp = new Vector3();

  constructor(readonly camera: PerspectiveCamera) {}

  reset(yaw: number, eye: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.eyeSmooth = eye;
    this.bobPhase = 0;
    this.bobOffset.set(0, 0, 0);
    this.landOffset = 0;
    this.landVel = 0;
    this.roll = 0;
    this.kickPitch = 0;
    this.kickPitchVel = 0;
    this.dip = 0;
    this.dipVel = 0;
    this.lastY = 0;
    this.stepOffset = 0;
  }

  /** Raw mouse delta from a pointer-lock move event. */
  applyMouse(dx: number, dy: number, sensitivity: number): void {
    const scale = 0.00135 * sensitivity;
    this.yaw -= dx * scale;
    this.pitch -= dy * scale;
    this.pitch = MathUtils.clamp(this.pitch, -HALF_PI + 0.02, HALF_PI - 0.02);
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  /** Reacts to one-shot movement events (landings, vaults, wall jumps). */
  handleEvents(events: PlayerEvent[], motion: number): void {
    for (const e of events) {
      switch (e.type) {
        case 'land': {
          const impact = Math.min(e.strength, 26);
          this.landVel -= Math.min(impact * 0.26, 3.4) * motion;
          break;
        }
        case 'vault':
          this.kickPitchVel += 2.6 * motion;
          this.dipVel -= 2.4 * motion;
          break;
        case 'mantle':
          this.kickPitchVel -= 3.4 * motion;
          this.dipVel -= 1.6 * motion;
          break;
        case 'jump':
          // Slight downward pitch and a small dip as the legs extend: the
          // mirror of the landing spring, so take-off reads as deliberate.
          this.kickPitchVel += Math.min(e.strength * 0.07, 0.9) * motion;
          this.dipVel -= Math.min(e.strength * 0.05, 0.7) * motion;
          break;
        case 'wallJump':
          this.kickPitchVel += 1.2 * motion;
          break;
        case 'slideStart':
          this.dipVel -= 1.4 * motion;
          break;
        default:
          break;
      }
    }
  }

  update(dt: number, state: PlayerState, strafeInput: number, renderPos: Vector3, settings: CameraSettings): void {
    const motion = settings.motion;
    const speed = state.horizontalSpeed;

    // --- eye height (smoothed so sliding is a glide, not a snap) ----------
    const targetEye = state.eyeHeight;
    this.eyeSmooth += (targetEye - this.eyeSmooth) * (1 - Math.exp(-dt * 15));

    // --- head bob ---------------------------------------------------------
    const bobAmount = MathUtils.clamp(speed / CFG.sprintSpeed, 0, 1.15);
    if (state.grounded && state.mode !== 'slide' && speed > 0.7) {
      this.bobPhase += speed * dt * 1.25;
    } else {
      // Settle the bob out smoothly while airborne instead of freezing it.
      this.bobPhase += dt * 0.6;
    }
    const bobTarget = state.grounded && state.mode !== 'slide' ? bobAmount : 0;
    const vertical = Math.sin(this.bobPhase * 2) * 0.042 * bobTarget * motion;
    const lateral = Math.sin(this.bobPhase) * 0.034 * bobTarget * motion;
    this.bobOffset.x += (lateral - this.bobOffset.x) * (1 - Math.exp(-dt * 18));
    this.bobOffset.y += (vertical - this.bobOffset.y) * (1 - Math.exp(-dt * 18));

    // --- step smoothing ----------------------------------------------------
    // The collision pass can lift the body instantly when it steps over a lip
    // or climbs a ledge. Absorb that jump and pay it back over ~0.1 s so the
    // view glides up instead of snapping.
    const dy = renderPos.y - this.lastY;
    this.lastY = renderPos.y;
    if (state.grounded && dy > 0.015 && dy < 0.7) {
      this.stepOffset = Math.max(-0.5, this.stepOffset - dy);
    }
    this.stepOffset = Math.min(0, this.stepOffset + 5 * dt);

    // --- springs: landing, vault/mantle kick, dip ---------------------------
    // Semi-implicit Euler on these stiffnesses (k up to 160) goes unstable once
    // dt approaches 2/sqrt(k) ~ 0.158 s, and the kick springs even earlier, so
    // a 10 fps frame would make the view oscillate between its clamps forever
    // instead of settling. Sub-step to keep every spring inside its stable
    // region no matter how long the rendered frame was.
    const springSteps = Math.min(8, Math.max(1, Math.ceil(dt / SPRING_MAX_DT)));
    const sdt = dt / springSteps;
    for (let i = 0; i < springSteps; i++) {
      this.landVel += (-this.landOffset * 160 - this.landVel * 14) * sdt;
      this.landOffset += this.landVel * sdt;
      this.landOffset = MathUtils.clamp(this.landOffset, -0.34, 0.12);

      this.kickPitchVel += (-this.kickPitch * 150 - this.kickPitchVel * 16) * sdt;
      this.kickPitch += this.kickPitchVel * sdt;
      this.kickPitch = MathUtils.clamp(this.kickPitch, -0.3, 0.3);

      this.dipVel += (-this.dip * 150 - this.dipVel * 16) * sdt;
      this.dip += this.dipVel * sdt;
      this.dip = MathUtils.clamp(this.dip, -0.26, 0.18);
    }

    // --- roll: strafing, wall running, sliding ------------------------------
    let targetRoll = -strafeInput * 0.028;
    if (state.mode === 'wallrun') targetRoll = state.wallSide * 0.2;
    else if (state.mode === 'slide') targetRoll += 0.03;
    this.roll += (targetRoll * motion - this.roll) * (1 - Math.exp(-dt * 9));

    // --- speed FOV ----------------------------------------------------------
    const t = MathUtils.clamp((speed - CFG.walkSpeed) / (CFG.sprintSpeed - CFG.walkSpeed), 0, 1.25);
    let targetFov = settings.fov + t * (CFG.fovMax - CFG.fovBase);
    if (state.mode === 'wallrun') targetFov += 4;
    if (state.mode === 'slide') targetFov += 3;
    // FOV is halved rather than removed on reduced motion: it is the clearest
    // speed cue and far less uncomfortable than bob or roll.
    targetFov = settings.fov + (targetFov - settings.fov) * (0.45 + 0.55 * motion);
    this.fov += (targetFov - this.fov) * (1 - Math.exp(-dt * 7));
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // --- compose ------------------------------------------------------------
    this.euler.set(this.pitch + this.kickPitch, this.yaw, this.roll);
    this.camera.quaternion.setFromEuler(this.euler);

    this.camera.position.set(
      renderPos.x,
      renderPos.y + this.eyeSmooth + this.bobOffset.y + this.landOffset + this.dip * 0.5 + this.stepOffset,
      renderPos.z,
    );
    // Lateral bob and the vault dip are applied along the camera's own axes.
    this.tmp.set(1, 0, 0).applyQuaternion(this.camera.quaternion).multiplyScalar(this.bobOffset.x);
    this.camera.position.add(this.tmp);
    this.tmp.set(0, 0, -1).applyQuaternion(this.camera.quaternion).multiplyScalar(this.dip * 0.35);
    this.camera.position.add(this.tmp);
  }
}
