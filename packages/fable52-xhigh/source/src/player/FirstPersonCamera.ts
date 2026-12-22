import { PerspectiveCamera } from 'three';
import type { PlayerController } from './PlayerController';
import type { PlayerEvent } from './PlayerState';
import { Tuning } from './PlayerTuning';

const DEG = Math.PI / 180;

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * First-person view. Mouse look is applied directly (no smoothing lag); the
 * body position is interpolated between physics steps, and a set of small
 * procedural offsets communicates what the body is doing: stride bob, lean
 * into strafes and walls, a dip on landing, a tuck through vaults, and a
 * wider field of view at speed. `motion` scales all of them down for players
 * who prefer a steadier camera.
 */
export class FirstPersonCamera {
  readonly camera: PerspectiveCamera;
  yaw = 0;
  pitch = 0;
  /** 1 = full camera motion, lower values are calmer. */
  motion = 1;
  baseFov = 80;

  private eyeHeight = Tuning.standHeight - Tuning.eyeDrop;
  private stepSmooth = 0;
  private bobWeight = 0;
  private foot = 1;
  private fov = 80;
  private roll = 0;
  private dip = 0;
  private dipVelocity = 0;
  private kick = 0;
  private kickVelocity = 0;
  private movePitch = 0;
  private moveRoll = 0;
  private vaulting = false;

  constructor(aspect: number) {
    this.camera = new PerspectiveCamera(this.baseFov, aspect, 0.06, 2600);
    this.camera.rotation.order = 'YXZ';
  }

  /** Applies mouse movement in pixels. */
  look(dx: number, dy: number, radiansPerPixel: number): void {
    this.yaw -= dx * radiansPerPixel;
    this.pitch -= dy * radiansPerPixel;
    const limit = 88 * DEG;
    if (this.pitch > limit) this.pitch = limit;
    if (this.pitch < -limit) this.pitch = -limit;
    // Keep yaw small so precision never degrades over a long session.
    if (this.yaw > Math.PI * 4 || this.yaw < -Math.PI * 4) this.yaw %= Math.PI * 2;
  }

  /** Points the camera and clears every transient offset. Used on spawn. */
  snap(yaw: number, pitch: number, player: PlayerController): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.eyeHeight = player.body.height - Tuning.eyeDrop;
    this.stepSmooth = 0;
    this.bobWeight = 0;
    this.roll = 0;
    this.dip = 0;
    this.dipVelocity = 0;
    this.kick = 0;
    this.kickVelocity = 0;
    this.movePitch = 0;
    this.moveRoll = 0;
    this.fov = this.baseFov;
  }

  /** Reacts to things the body did during a physics step. */
  onEvent(e: PlayerEvent): void {
    switch (e.type) {
      case 'land': {
        const strength = Math.min(1.9, e.impact * 0.075) * (e.hard ? 1.5 : 1);
        this.dipVelocity -= strength;
        this.kickVelocity -= Math.min(0.5, e.impact * 0.022);
        break;
      }
      case 'jump':
      case 'wallJump':
        this.dipVelocity += 0.45;
        this.kickVelocity += 0.16;
        break;
      case 'step':
        this.foot = -this.foot;
        break;
      case 'vault':
        this.vaulting = true;
        break;
      case 'mantle':
        this.vaulting = false;
        this.kickVelocity -= 0.25;
        break;
      case 'slideStart':
        this.kickVelocity += 0.2;
        break;
      default:
        break;
    }
  }

  /** Called after every physics step so automatic step-ups do not pop the view. */
  afterStep(player: PlayerController): void {
    this.stepSmooth -= player.stepOffset;
    if (this.stepSmooth > 0.6) this.stepSmooth = 0.6;
    if (this.stepSmooth < -0.6) this.stepSmooth = -0.6;
  }

  /**
   * Positions the camera for rendering.
   * @param alpha  how far between the last two physics states this frame is
   * @param strafe current strafe input, -1..1
   */
  update(dt: number, alpha: number, player: PlayerController, strafe: number): void {
    const m = this.motion;
    const b = player.body;
    const x = player.prevX + (b.x - player.prevX) * alpha;
    const y = player.prevY + (b.y - player.prevY) * alpha;
    const z = player.prevZ + (b.z - player.prevZ) * alpha;
    const speed = player.speed;
    const state = player.state;

    // Eye height follows the collider smoothly (slide, crouch, vault tuck).
    this.eyeHeight = damp(this.eyeHeight, b.height - Tuning.eyeDrop, state === 'slide' ? 13 : 11, dt);
    this.stepSmooth = damp(this.stepSmooth, 0, 15, dt);

    // Stride bob, only while the feet are actually working.
    const striding = (state === 'ground' || state === 'wallrun') && speed > 1.2;
    this.bobWeight = damp(this.bobWeight, striding ? 1 : 0, 9, dt);
    const sprint = smoothstep(5, 9.5, speed);
    const phase = player.stridePhase * Math.PI;
    const bobY = (Math.sin(phase) - 0.5) * (0.022 + 0.02 * sprint) * this.bobWeight * m;
    const bobX = Math.sin(phase) * this.foot * (0.012 + 0.008 * sprint) * this.bobWeight * m;

    // Landing dip: a damped spring that takes impulses from landings and jumps.
    this.dipVelocity += (-170 * this.dip - 19 * this.dipVelocity) * dt;
    this.dip += this.dipVelocity * dt;
    if (this.dip < -0.5) this.dip = -0.5;
    this.kickVelocity += (-120 * this.kick - 16 * this.kickVelocity) * dt;
    this.kick += this.kickVelocity * dt;

    // Vault and mantle: nod forward through the move.
    let movePitch = 0;
    let moveRoll = 0;
    if (state === 'vault' || state === 'mantle') {
      const arc = Math.sin(player.moveProgress * Math.PI);
      movePitch = (this.vaulting && state === 'vault' ? -0.13 : -0.2) * arc;
      moveRoll = state === 'vault' ? 0.06 * arc : 0;
    }
    this.movePitch = damp(this.movePitch, movePitch, 18, dt);
    this.moveRoll = damp(this.moveRoll, moveRoll, 18, dt);

    // Roll: lean into strafes, tilt with the wall during a wall run.
    let rollTarget = -strafe * 1.7 * DEG * Math.min(1, speed / 6);
    if (state === 'wallrun') rollTarget += player.wallSide * 10.5 * DEG;
    else if (state === 'slide') rollTarget += 2.4 * DEG;
    this.roll = damp(this.roll, rollTarget * m, state === 'wallrun' ? 8 : 10, dt);

    // Field of view widens with speed.
    let fovTarget = this.baseFov + smoothstep(5.5, 12.5, speed) * 14 * (0.3 + 0.7 * m);
    if (state === 'wallrun') fovTarget += 3 * m;
    if (state === 'slide') fovTarget += 3 * m;
    this.fov = damp(this.fov, fovTarget, 5.5, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    this.camera.position.set(
      x + cos * bobX,
      y + this.eyeHeight + this.stepSmooth + bobY + this.dip * 0.16 * m,
      z - sin * bobX,
    );
    this.camera.rotation.set(
      this.pitch + (this.kick * 0.07 + this.movePitch) * m,
      this.yaw,
      this.roll + this.moveRoll * m,
    );
  }
}
