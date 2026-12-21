import { PerspectiveCamera } from 'three';
import { TUNING } from './tuning.ts';
import type { PlayerController, PlayerEvent } from './PlayerController.ts';

const BODY = TUNING.body;
const DEG = Math.PI / 180;
const approach = (from: number, to: number, rate: number, dt: number): number => from + (to - from) * (1 - Math.exp(-rate * dt));

export interface CameraOptions {
  fov: number;
  reduceMotion: boolean;
}

/**
 * Turns the runner's state into a view. All effects are small offsets on top of
 * the true eye position and look direction, so aim never drifts, and the
 * reduced-motion option simply scales them down.
 */
export class FirstPersonCamera {
  readonly camera = new PerspectiveCamera(68, 1, 0.06, 5200);
  /** Interpolated feet position, shared with the body and the sun. */
  readonly feet = { x: 0, y: 0, z: 0 };
  eyeHeight: number = BODY.eyeStand;

  private bob = 0;
  private roll = 0;
  private strafeRoll = 0;
  private dip = 0;
  private dipSpeed = 0;
  private fovExtra = 0;
  private slideLean = 0;
  private pitchKick = 0;
  private hang = 0;

  /** Forgets all motion, for respawns. */
  reset(): void {
    this.eyeHeight = BODY.eyeStand;
    this.bob = this.roll = this.strafeRoll = this.dip = this.dipSpeed = this.fovExtra = this.slideLean = this.pitchKick = this.hang = 0;
  }

  onEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
        this.dipSpeed += 0.5;
        this.pitchKick += 0.012;
        break;
      case 'land':
        this.dipSpeed -= Math.min(2.6, 0.35 + event.impact * 0.13);
        break;
      case 'mantle':
        this.dipSpeed -= 0.5;
        break;
      case 'zip':
        this.dipSpeed -= 1.6;
        break;
      default:
        break;
    }
  }

  update(dt: number, alpha: number, player: PlayerController, yaw: number, pitch: number, strafe: number, options: CameraOptions): void {
    const { body } = player;
    const amount = options.reduceMotion ? 0.22 : 1;
    const { feet, camera } = this;
    feet.x = body.prev.x + (body.pos.x - body.prev.x) * alpha;
    feet.y = body.prev.y + (body.pos.y - body.prev.y) * alpha;
    feet.z = body.prev.z + (body.pos.z - body.prev.z) * alpha;

    // Steps and lips: the body snaps up, the eye glides.
    body.stepOffset *= Math.exp(-13 * dt);

    const low = body.height < BODY.standHeight;
    this.eyeHeight = approach(this.eyeHeight, low ? BODY.eyeCrouch : BODY.eyeStand, low ? 15 : 11, dt);

    // Head bob follows the stride, so the low point is the footfall you hear.
    const speed = player.speed;
    const running = player.state === 'ground' || player.state === 'wall';
    const bobGoal = running && speed > 0.8 ? 0.35 + 0.65 * Math.min(1, speed / 9) : 0;
    this.bob = approach(this.bob, bobGoal, 9, dt);
    const beat = player.stride * Math.PI * 2;
    const bobY = -Math.cos(beat) * 0.030 * this.bob * amount;
    const bobX = Math.sin(beat * 0.5) * 0.021 * this.bob * amount;
    const bobRoll = Math.sin(beat * 0.5) * 0.0045 * this.bob * amount;

    // Landings and take-offs drive one damped spring.
    const stiffness = 190;
    const damping = 19;
    this.dipSpeed += (-stiffness * this.dip - damping * this.dipSpeed) * dt;
    this.dip = Math.max(-0.42, this.dip + this.dipSpeed * dt);
    this.pitchKick = approach(this.pitchKick, 0, 9, dt);

    // The view tips towards the wall during a wall run.
    const wall = player.parkour.wall;
    const wallRoll = wall ? -wall.side * 7.5 * DEG : 0;
    this.roll = approach(this.roll, wallRoll, wall ? 8 : 6, dt);
    this.strafeRoll = approach(this.strafeRoll, -strafe * 1.1 * DEG * Math.min(1, speed / 5), 7, dt);
    this.slideLean = approach(this.slideLean, player.state === 'slide' ? 1 : 0, 10, dt);

    // Vaults roll over the leading hand; mantles nod down, then up.
    let movePitch = 0;
    let moveRoll = 0;
    const move = player.parkour.move;
    if (move) {
      const t = Math.min(1, move.time / move.duration);
      const arc = Math.sin(t * Math.PI);
      if (move.kind === 'vault') {
        moveRoll = arc * 4.2 * DEG;
        movePitch = -arc * 4.5 * DEG;
      } else {
        movePitch = -arc * 7 * DEG * Math.min(1, move.size / 1.6);
        moveRoll = Math.sin(t * Math.PI * 2) * 1.4 * DEG;
      }
    }

    // On the cable the body hangs off to one side, which clears the view ahead.
    this.hang = approach(this.hang, player.state === 'zip' ? 1 : 0, player.state === 'zip' ? 9 : 7, dt);

    // Speed widens the view.
    const rush = Math.max(0, Math.min(1, (speed - 5.5) / 5.5));
    const zip = player.state === 'zip' ? 5 : 0;
    this.fovExtra = approach(this.fovExtra, rush * 8.5 + zip + this.slideLean * 2, 5, dt);

    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const side = bobX + this.hang * 0.2;
    const ahead = 0.07;
    camera.position.set(
      feet.x + cos * side - sin * ahead,
      feet.y + this.eyeHeight + body.stepOffset + bobY + this.dip * amount - this.hang * 0.06,
      feet.z - sin * side - cos * ahead,
    );
    camera.rotation.set(
      pitch + (this.dip * 0.10 + movePitch + this.pitchKick) * amount,
      yaw,
      (this.roll + this.strafeRoll + moveRoll + this.slideLean * 1.6 * DEG - this.hang * 2.2 * DEG) * amount + bobRoll,
      'YXZ',
    );
    const fov = options.fov + this.fovExtra * (options.reduceMotion ? 0.25 : 1);
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }

  /** Strength of the speed streaks at the edge of the picture. */
  streaks(player: PlayerController, reduceMotion: boolean): number {
    if (reduceMotion) return 0;
    const over = (player.speed - 7.5) / 9;
    return Math.max(0, Math.min(1, over)) * 0.06;
  }
}
