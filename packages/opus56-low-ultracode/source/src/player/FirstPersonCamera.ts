import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { PlayerController } from './PlayerController.ts';
import type { PlayerEvent } from './PlayerTypes.ts';

const EYE = 1.64;
const EYE_LOW = 0.68;
const BASE_FOV = 78;
const { damp, clamp, smoothstep } = MathUtils;

/** Turns player state into a camera pose. All effects are additive and damped. */
export class FirstPersonCamera {
  readonly camera = new PerspectiveCamera(BASE_FOV, 1, 0.06, 2600);
  /** Stride phase in radians, shared with the body animation and footsteps. */
  stride = 0;
  reduceMotion = false;

  private eye = EYE;
  private roll = 0;
  private dip = 0;
  private dipVelocity = 0;
  private stepOffset = 0;
  private bob = 0;
  private vaultTilt = 0;
  private readonly forward = new Vector3();

  reset(): void {
    this.eye = EYE;
    this.roll = this.dip = this.dipVelocity = this.stepOffset = this.bob = this.vaultTilt = 0;
    this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();
  }

  onEvent(e: PlayerEvent): void {
    if (e.type === 'jump') this.dipVelocity += 0.5;
    if (e.type === 'land') this.dipVelocity -= Math.min(3.2, e.impact * 0.2);
    if (e.type === 'mantle') this.dipVelocity -= 0.6;
  }

  /** Kerbs lift the feet at once; the eye catches up smoothly. */
  onStepLift(lift: number): void {
    this.stepOffset = clamp(this.stepOffset - lift, -0.6, 0.6);
  }

  update(dt: number, player: PlayerController, feet: Vector3, yaw: number, pitch: number, strafe: number): void {
    const { state, speed } = player;
    const motion = this.reduceMotion ? 0.2 : 1;
    const low = player.body.height < 1.5 && state !== 'vault' && state !== 'mantle';
    this.eye = damp(this.eye, low ? EYE_LOW : state === 'vault' ? 1.3 : EYE, low ? 14 : 10, dt);

    // Landing spring.
    this.dipVelocity += (-this.dip * 170 - this.dipVelocity * 21) * dt;
    this.dip += this.dipVelocity * dt;
    this.stepOffset = damp(this.stepOffset, 0, 14, dt);

    const running = state === 'ground' || state === 'wallrun';
    if (running) this.stride += speed * dt * 1.42;
    this.bob = damp(this.bob, running ? clamp(speed / 10, 0, 1) : 0, 9, dt);
    const bobY = Math.sin(this.stride * 2) * 0.034 * this.bob * motion;
    const bobX = Math.cos(this.stride) * 0.026 * this.bob * motion;

    const normal = player.wallNormal;
    const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
    let roll = -strafe * 0.017;
    // Tilt slightly towards the wall.
    if (normal) roll = (normal.x * rightX + normal.z * rightZ) * 0.12;
    if (state === 'slide') roll += 0.035;
    this.roll = damp(this.roll, roll * motion, 8, dt);
    this.vaultTilt = damp(this.vaultTilt, (state === 'vault' ? -0.07 : state === 'mantle' ? -0.05 : 0) * motion, 11, dt);

    const cam = this.camera;
    cam.position.set(
      feet.x + rightX * bobX,
      feet.y + this.eye + this.stepOffset + this.dip * motion + bobY,
      feet.z + rightZ * bobX,
    );
    cam.rotation.set(pitch + this.vaultTilt + this.dip * 0.22 * motion, yaw, this.roll + this.vaultTilt * 0.5 + Math.cos(this.stride) * 0.0035 * this.bob * motion, 'YXZ');

    const fov = BASE_FOV + smoothstep(speed, 5, 13.5) * (this.reduceMotion ? 3 : 14);
    const next = damp(cam.fov, fov, 5, dt);
    if (Math.abs(next - cam.fov) > 1e-4) {
      cam.fov = next;
      cam.updateProjectionMatrix();
    }
  }

  get direction(): Vector3 {
    return this.forward.set(-Math.sin(this.camera.rotation.y), 0, -Math.cos(this.camera.rotation.y));
  }
}
