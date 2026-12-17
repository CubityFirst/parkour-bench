/**
 * First-person camera rig. Reads the player's snapshot and events and drives a
 * PerspectiveCamera with subtle, framerate-independent feedback: head bob, speed FOV,
 * strafe / wall-run roll, landing dip, takeoff kick, vault / mantle motion.
 *
 * Orientation matches the physics convention exactly: rotation order 'YXZ' with
 * rotation.y = yaw and rotation.x = pitch gives forward = (-sin yaw, 0, -cos yaw) at
 * pitch 0, and positive pitch looks up.
 */
import * as THREE from 'three';
import type { PlayerEventMap, PlayerEventName, PlayerSnapshot } from '../core/types';
import { MovementConfig } from './MovementConfig';

/** The part of PlayerController the camera needs. */
export interface CameraPlayerSource {
  readonly snapshot: PlayerSnapshot;
  on<K extends PlayerEventName>(name: K, cb: (e: PlayerEventMap[K]) => void): () => void;
}

export const CAMERA_BASE_FOV = 80;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 2000;

const FOV_SPEED_BONUS = 14;
const FOV_RATE = 5;

const BOB_VERTICAL = 0.045; // metres peak-to-peak at sprint speed
const BOB_LATERAL = 0.02;
const BOB_RATE = 9;
const MIN_STRIDE_SPEED = 1.2;

const STRAFE_ROLL = THREE.MathUtils.degToRad(1.5);
const WALL_ROLL = THREE.MathUtils.degToRad(9);
const ROLL_RATE = 9;

/** Shared stiffness / damping of the dip and pitch-kick springs (damping ratio ~0.65). */
const SPRING_K = 170;
const SPRING_C = 17;
const SPRING_MAX_STEP = 1 / 120;
const MAX_IMPACT = 24;

const ACTION_RATE = 18;
const PITCH_LIMIT = Math.PI / 2 - 0.01;

/** Exponential smoothing factor that behaves the same at any frame rate. */
function damp(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

class Spring {
  x = 0;
  v = 0;

  step(dt: number): void {
    let remaining = dt;
    while (remaining > 1e-6) {
      const h = remaining > SPRING_MAX_STEP ? SPRING_MAX_STEP : remaining;
      this.v += (-SPRING_K * this.x - SPRING_C * this.v) * h;
      this.x += this.v * h;
      remaining -= h;
    }
  }

  reset(): void {
    this.x = 0;
    this.v = 0;
  }
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  /** Interpolated feet position used for the last rendered frame (read by the body rig). */
  readonly feet = new THREE.Vector3();
  /** Removes bob, roll and kicks, halves the FOV change and keeps a third of the wall tilt. */
  reduceMotion = false;

  /** Stride phase in radians: one footfall every PI. Shared with the body so limbs match the bob. */
  stridePhase = 0;
  /** 0..1 (slightly above 1 at slide speeds): how strongly the run cycle is playing. */
  strideWeight = 0;

  private readonly player: CameraPlayerSource;
  private readonly unsubscribe: Array<() => void> = [];

  private readonly prev = new THREE.Vector3();
  private readonly curr = new THREE.Vector3();
  private prevEye: number = MovementConfig.standEye;
  private currEye: number = MovementConfig.standEye;

  private readonly dip = new Spring();
  private readonly kick = new Spring();
  private fovBonus = 0;
  private roll = 0;
  private actionDip = 0;
  private actionPitch = 0;
  private actionRoll = 0;

  constructor(player: CameraPlayerSource, aspect = 16 / 9) {
    this.player = player;
    this.camera = new THREE.PerspectiveCamera(CAMERA_BASE_FOV, aspect, CAMERA_NEAR, CAMERA_FAR);
    this.camera.rotation.order = 'YXZ';

    const on = <K extends PlayerEventName>(name: K, cb: (e: PlayerEventMap[K]) => void): void => {
      this.unsubscribe.push(player.on(name, cb));
    };
    on('land', (e) => {
      if (this.reduceMotion) return;
      const impact = Math.min(Math.max(e.impact, 0), MAX_IMPACT);
      this.dip.v -= impact * 0.11;
      this.kick.v -= impact * 0.05;
    });
    on('jump', () => {
      if (this.reduceMotion) return;
      this.dip.v -= 0.5;
      this.kick.v += 0.25;
    });
    on('wallJump', () => {
      if (this.reduceMotion) return;
      this.dip.v -= 0.4;
      this.kick.v += 0.3;
    });
    on('slideStart', () => {
      if (this.reduceMotion) return;
      this.kick.v -= 0.9;
    });
    on('footstep', () => {
      // Pull the bob toward the nearest footfall so it stays in step with the footstep sounds.
      const nearest = Math.round(this.stridePhase / Math.PI) * Math.PI;
      this.stridePhase += (nearest - this.stridePhase) * 0.6;
    });
    on('respawn', () => this.snap());

    this.snap();
  }

  setAspect(aspect: number): void {
    if (!(aspect > 0) || this.camera.aspect === aspect) return;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Call after every fixed physics step: remembers the previous and current feet positions
   * so `update` can interpolate between them.
   */
  postStep(): void {
    const s = this.player.snapshot;
    this.prev.copy(this.curr);
    this.prevEye = this.currEye;
    this.curr.set(s.position.x, s.position.y, s.position.z);
    this.currEye = s.eyeHeight;
  }

  /** Teleport: drops interpolation history and every running effect, then places the camera. */
  snap(): void {
    const s = this.player.snapshot;
    this.curr.set(s.position.x, s.position.y, s.position.z);
    this.prev.copy(this.curr);
    this.currEye = s.eyeHeight;
    this.prevEye = s.eyeHeight;
    this.dip.reset();
    this.kick.reset();
    this.roll = 0;
    this.fovBonus = 0;
    this.actionDip = 0;
    this.actionPitch = 0;
    this.actionRoll = 0;
    this.strideWeight = 0;
    this.stridePhase = 0;
    this.setFov(CAMERA_BASE_FOV);
    this.update(0, 1);
  }

  /**
   * Once per rendered frame.
   * @param dt    frame time in seconds
   * @param alpha 0..1 fraction of a fixed step left in the accumulator (render interpolation)
   */
  update(dt: number, alpha: number): void {
    const s = this.player.snapshot;
    const cfg = MovementConfig;
    const reduce = this.reduceMotion;
    const a = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;

    this.feet.lerpVectors(this.prev, this.curr, a);
    const eye = this.prevEye + (this.currEye - this.prevEye) * a;

    const sin = Math.sin(s.yaw);
    const cos = Math.cos(s.yaw);
    const speed = s.speed;
    const grounded = s.state === 'ground' && s.onGround;
    const crouched = s.height < cfg.standHeight - 0.01;

    // --- Stride / head bob ------------------------------------------------
    const striding = (grounded && speed > MIN_STRIDE_SPEED) || s.state === 'wallrun';
    if (striding) {
      // Same stride length the controller uses for footstep events.
      const strideLength = crouched ? 0.9 : 1.2 + speed * 0.11;
      this.stridePhase += ((speed * dt) / strideLength) * Math.PI;
      if (this.stridePhase > Math.PI * 64) this.stridePhase -= Math.PI * 64;
    }
    const strideTarget = striding ? Math.min(speed / cfg.sprintSpeed, 1.25) : 0;
    this.strideWeight += (strideTarget - this.strideWeight) * damp(BOB_RATE, dt);
    const bobWeight = reduce || !grounded ? 0 : this.strideWeight * (crouched ? 0.6 : 1);
    // Lowest point of the bob coincides with each footfall (phase = k * PI).
    const bobY = -Math.cos(this.stridePhase * 2) * 0.5 * BOB_VERTICAL * bobWeight;
    const bobX = Math.sin(this.stridePhase) * BOB_LATERAL * bobWeight;

    // --- Speed FOV ---------------------------------------------------------
    let t = (speed - cfg.walkSpeed) / (cfg.slideMaxSpeed - cfg.walkSpeed);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    t = t * t * (3 - 2 * t);
    const fovTarget = FOV_SPEED_BONUS * t * (reduce ? 0.5 : 1);
    this.fovBonus += (fovTarget - this.fovBonus) * damp(FOV_RATE, dt);
    this.setFov(CAMERA_BASE_FOV + this.fovBonus);

    // --- Vault / mantle motion ----------------------------------------------
    let dipTarget = 0;
    let pitchTarget = 0;
    let actionRollTarget = 0;
    if (!reduce && (s.state === 'vault' || s.state === 'mantle')) {
      const arc = Math.sin(Math.PI * Math.min(Math.max(s.actionProgress, 0), 1));
      if (s.state === 'vault') {
        dipTarget = -0.1 * arc;
        pitchTarget = -0.09 * arc;
        actionRollTarget = 0.045 * arc;
      } else {
        dipTarget = -0.06 * arc;
        pitchTarget = -0.12 * arc;
        actionRollTarget = -0.03 * arc;
      }
    }
    const actionK = damp(ACTION_RATE, dt);
    this.actionDip += (dipTarget - this.actionDip) * actionK;
    this.actionPitch += (pitchTarget - this.actionPitch) * actionK;
    this.actionRoll += (actionRollTarget - this.actionRoll) * actionK;

    // --- Roll ----------------------------------------------------------------
    // Negative rotation.z tips the top of the head to the right. The view leans INTO the
    // wall during a wall run (same rule on both sides) and into the direction of a strafe.
    let rollTarget = 0;
    if (s.wallSide !== 0) {
      rollTarget = -s.wallSide * WALL_ROLL * (reduce ? 1 / 3 : 1);
    } else if (!reduce && (s.state === 'ground' || s.state === 'air')) {
      const lateral = s.velocity.x * cos - s.velocity.z * sin;
      const k = lateral / cfg.sprintSpeed;
      rollTarget = -(k < -1 ? -1 : k > 1 ? 1 : k) * STRAFE_ROLL;
    }
    this.roll += (rollTarget - this.roll) * damp(ROLL_RATE, dt);

    // --- Springs ---------------------------------------------------------------
    this.dip.step(dt);
    this.kick.step(dt);

    // --- Compose ---------------------------------------------------------------
    const cam = this.camera;
    cam.position.set(
      this.feet.x + cos * bobX,
      this.feet.y + eye + bobY + this.dip.x + this.actionDip,
      this.feet.z - sin * bobX,
    );
    let pitch = s.pitch + this.kick.x + this.actionPitch;
    if (pitch > PITCH_LIMIT) pitch = PITCH_LIMIT;
    else if (pitch < -PITCH_LIMIT) pitch = -PITCH_LIMIT;
    cam.rotation.set(pitch, s.yaw, this.roll + this.actionRoll, 'YXZ');
  }

  dispose(): void {
    for (const off of this.unsubscribe) off();
    this.unsubscribe.length = 0;
    this.camera.removeFromParent();
  }

  private setFov(fov: number): void {
    if (Math.abs(this.camera.fov - fov) < 0.005) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }
}
