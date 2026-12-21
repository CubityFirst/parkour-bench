import { MathUtils, PerspectiveCamera } from 'three';
import { type PlayerEvent, type PlayerState, TUNING } from './PlayerState';

const damp = MathUtils.damp;

/** Places the camera at the player's eyes and layers on motion feedback. */
export class FirstPersonCamera {
  readonly camera = new PerspectiveCamera(80, 1, 0.08, 1700);
  yaw = 0;
  pitch = 0;
  /** Removes bob, roll, dips and most of the FOV change. */
  reducedMotion = false;
  /** Advances with ground covered; the body animation shares it so arms and bob stay in step. */
  stridePhase = 0;

  private eye: number = TUNING.standHeight - 0.14;
  private roll = 0;
  private bob = 0;
  private fov = 80;
  private snap = 0;
  private dip = 0;
  private dipVel = 0;
  private nod = 0;

  look(dx: number, dy: number, sensitivity: number): void {
    this.yaw -= dx * sensitivity * 0.0022;
    this.pitch = MathUtils.clamp(this.pitch - dy * sensitivity * 0.0022, -1.5, 1.5);
  }

  reset(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.roll = this.bob = this.snap = this.dip = this.dipVel = this.nod = 0;
    this.eye = TUNING.standHeight - 0.14;
  }

  /** Hides a vertical snap (stair step, ramp) by easing it in over a few frames. */
  addSnap(dy: number): void {
    this.snap = MathUtils.clamp(this.snap - dy, -0.6, 0.6);
  }

  onEvent(e: PlayerEvent): void {
    if (e.type === 'land') this.dipVel -= Math.min(3.4, e.impact * 0.2);
    if (e.type === 'jump' || e.type === 'wallJump') this.dipVel += 0.7;
  }

  update(s: PlayerState, alpha: number, strafe: number, dt: number): void {
    const { camera } = this;
    const motion = this.reducedMotion ? 0 : 1;
    const speed = s.speed;

    const low = s.mode === 'slide' || s.height < TUNING.standHeight;
    const targetEye = s.mode === 'vault' ? 1.12 : low ? 0.68 : s.height - 0.14;
    this.eye = damp(this.eye, targetEye, low ? 15 : 11, dt);
    this.snap = damp(this.snap, 0, 14, dt);

    // Landing: a stiff, slightly under-damped spring.
    this.dipVel += (-150 * this.dip - 19 * this.dipVel) * dt;
    this.dip = MathUtils.clamp(this.dip + this.dipVel * dt, -0.32, 0.12);

    const stepping = s.mode === 'ground' || s.mode === 'wall';
    if (stepping) this.stridePhase += speed * dt * (1.55 - speed * 0.045);
    this.bob = damp(this.bob, stepping ? Math.min(1, speed / 9) : 0, 8, dt);

    let roll = -strafe * Math.min(1, speed / 6) * 0.014;
    if (s.mode === 'wall') {
      // Lean toward the wall; the sign depends on which side it is.
      const side = s.wallNormal.x * Math.cos(this.yaw) - s.wallNormal.z * Math.sin(this.yaw);
      roll = Math.sign(side) * 0.14;
    } else if (s.mode === 'slide') roll = 0.035;
    else if (s.mode === 'vault') roll = -Math.sin(s.actionProgress * Math.PI) * 0.075;
    this.roll = damp(this.roll, roll * motion, 9, dt);
    const nod = s.mode === 'vault' ? -Math.sin(s.actionProgress * Math.PI) * 0.09 : s.mode === 'mantle' ? Math.sin(s.actionProgress * Math.PI) * -0.13 : 0;
    this.nod = damp(this.nod, nod * motion, 14, dt);

    const boost = MathUtils.smoothstep(speed, 5, 16);
    this.fov = damp(this.fov, 80 + boost * (this.reducedMotion ? 4 : 17), 6, dt);
    if (Math.abs(camera.fov - this.fov) > 0.01) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
    }

    const bobY = Math.sin(this.stridePhase * 2) * 0.032 * this.bob * motion;
    const bobX = Math.cos(this.stridePhase) * 0.024 * this.bob * motion;
    camera.position.lerpVectors(s.prevPos, s.pos, alpha);
    camera.position.y += this.eye + this.snap + bobY + this.dip * motion;
    camera.position.x += Math.cos(this.yaw) * bobX;
    camera.position.z -= Math.sin(this.yaw) * bobX;
    camera.rotation.set(this.pitch + this.nod + this.dip * 0.14 * motion, this.yaw, this.roll + bobX * 0.12, 'YXZ');
  }
}
