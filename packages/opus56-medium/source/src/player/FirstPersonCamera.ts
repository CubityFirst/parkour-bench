import { PerspectiveCamera, Vector3 } from 'three';
import { BODY, MOVE } from './config.ts';
import type { MoveEvent, PlayerController } from './PlayerController.ts';

const LIMIT = Math.PI / 2 - 0.02;
const damp = (from: number, to: number, rate: number, dt: number): number => to + (from - to) * Math.exp(-rate * dt);

/** A damped spring, used for landing dips and other one-off nudges. */
class Spring {
  value = 0;
  private speed = 0;
  private readonly stiffness: number;
  private readonly damping: number;
  constructor(stiffness: number, damping: number) {
    this.stiffness = stiffness;
    this.damping = damping;
  }
  kick(v: number): void { this.speed += v; }
  reset(): void { this.value = this.speed = 0; }
  update(dt: number): void {
    // Two substeps keep it stable on slow frames.
    for (let i = 0; i < 2; i++) {
      this.speed += (-this.stiffness * this.value - this.damping * this.speed) * (dt / 2);
      this.value += this.speed * (dt / 2);
    }
  }
}

/** Turns runner state into a view: look, bob, lean, field of view and impacts. */
export class FirstPersonCamera {
  readonly camera = new PerspectiveCamera(74, 1, 0.06, 1500);
  yaw = 0;
  pitch = 0;
  reducedMotion = false;
  private eye: number = BODY.standEye;
  private roll = 0;
  private fov = 74;
  private step = 0;
  private bob = 0;
  private tilt = 0;
  private readonly dip = new Spring(170, 19);
  private readonly nod = new Spring(150, 17);
  private readonly right = new Vector3();

  constructor() {
    this.camera.rotation.order = 'YXZ';
  }

  reset(yaw: number): void {
    this.yaw = yaw;
    this.pitch = -0.03;
    this.eye = BODY.standEye;
    this.roll = this.step = this.bob = this.tilt = 0;
    this.dip.reset();
    this.nod.reset();
  }

  look(dx: number, dy: number, sensitivity: number): void {
    const k = 0.0021 * sensitivity;
    this.yaw -= dx * k;
    this.pitch = Math.min(LIMIT, Math.max(-LIMIT, this.pitch - dy * k));
  }

  react(event: MoveEvent, strength: number): void {
    const k = this.reducedMotion ? 0.25 : 1;
    if (event === 'jump') { this.dip.kick(0.5 * k); this.nod.kick(0.18 * k); }
    if (event === 'land') { this.dip.kick(-3.4 * strength * k); this.nod.kick(-0.9 * strength * k); }
    if (event === 'roll') { this.dip.kick(-5 * k); this.nod.kick(-2.4 * k); }
    if (event === 'vault') { this.dip.kick(-0.9 * k); this.nod.kick(-0.7 * k); }
    if (event === 'mantle') { this.dip.kick(-1.2 * k); this.nod.kick(-1 * k); }
    if (event === 'walljump') this.nod.kick(0.4 * k);
    if (event === 'line') this.dip.kick(-1.4 * k);
  }

  /** `position` is the interpolated feet position for this frame. */
  update(player: PlayerController, position: Vector3, stepped: number, dt: number): void {
    const motion = this.reducedMotion ? 0 : 1;
    const speed = player.speed;
    this.dip.update(dt);
    this.nod.update(dt);

    // Stairs and ramp treads move the feet in jumps; the eye follows smoothly.
    this.step = damp(this.step + stepped, 0, 16, dt);
    this.eye = damp(this.eye, player.crouched ? BODY.slideEye : BODY.standEye, 13, dt);

    const striding = player.mode === 'run' || player.mode === 'wall';
    const pace = Math.min(1, speed / MOVE.sprintSpeed);
    this.bob = damp(this.bob, striding ? pace : 0, 9, dt);
    const phase = player.stride * Math.PI;
    const bobY = -Math.abs(Math.sin(phase)) * 0.055 * this.bob * motion;
    const bobX = Math.cos(phase) * 0.028 * this.bob * motion;

    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const strafe = player.velocity.dot(this.right) / MOVE.sprintSpeed;
    // Reduced motion keeps a hint of wall lean because it carries information.
    const lean = player.mode === 'wall' ? -player.wallSide * (motion ? 0.15 : 0.05) : 0;
    const slide = player.mode === 'slide' ? 0.035 * motion : 0;
    this.roll = damp(this.roll, lean - Math.max(-1, Math.min(1, strafe)) * 0.028 * motion + slide, 9, dt);
    this.tilt = damp(this.tilt, player.scripted?.kind === 'vault' ? 0.075 * motion : 0, 11, dt);

    const boost = Math.min(1.35, Math.max(0, (speed - 4) / (MOVE.sprintSpeed - 4)));
    this.fov = damp(this.fov, 74 + boost * (motion ? 11 : 3), 6, dt);

    const cam = this.camera;
    cam.position.copy(position);
    cam.position.y += this.eye + bobY + this.dip.value - this.step;
    cam.position.addScaledVector(this.right, bobX);
    cam.rotation.set(
      Math.max(-LIMIT, Math.min(LIMIT, this.pitch + this.nod.value * 0.5 - this.tilt * 0.6)),
      this.yaw,
      this.roll + this.tilt + Math.cos(phase) * 0.004 * this.bob * motion,
    );
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
  }
}
