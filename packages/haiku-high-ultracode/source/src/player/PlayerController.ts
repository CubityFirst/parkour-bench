import { type CollisionWorld, type Vec3 } from '../world/CollisionWorld';
import { type CameraSource } from './FirstPersonCamera';
import { ParkourSystem } from './ParkourSystem';
import { PlayerPhysics, type PlayerEvent } from './PlayerPhysics';

/** One frame of player intent, produced by InputManager. */
export interface Command {
  /** Strafe: -1 left .. +1 right. */
  moveX: number;
  /** Forward: -1 back .. +1 forward. */
  moveZ: number;
  sprint: boolean;
  slideHeld: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  vaultPressed: boolean;
}

const PITCH_LIMIT = 1.45;
const LOOK_RADIANS_PER_PIXEL = 0.0022;

/**
 * Connects input, physics and parkour. Owns the view angles and collects events for audio and
 * camera feedback. The fixed-step update is the only place where the player's position changes.
 */
export class PlayerController {
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  /** Yaw 0 faces -Z, the direction of the route. */
  yaw = 0;
  pitch = 0;
  readonly events: PlayerEvent[] = [];

  private stepDistance = 0;

  constructor(world: CollisionWorld) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.physics);
  }

  spawn(p: Vec3): void {
    this.physics.reset(p.x, p.y, p.z);
    this.parkour.reset();
    this.yaw = 0;
    this.pitch = 0;
    this.stepDistance = 0;
    this.events.length = 0;
  }

  look(dx: number, dy: number, sensitivity: number): void {
    const k = LOOK_RADIANS_PER_PIXEL * sensitivity;
    this.yaw -= dx * k;
    this.pitch = Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, this.pitch - dy * k));
  }

  forward(): { x: number; z: number } {
    return { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
  }

  right(): { x: number; z: number } {
    return { x: Math.cos(this.yaw), z: -Math.sin(this.yaw) };
  }

  fixedStep(dt: number, cmd: Command): void {
    const fwd = this.forward();
    const right = this.right();
    let wishX = fwd.x * cmd.moveZ + right.x * cmd.moveX;
    let wishZ = fwd.z * cmd.moveZ + right.z * cmd.moveX;
    const len = Math.hypot(wishX, wishZ);
    if (len > 1) {
      wishX /= len;
      wishZ /= len;
    }

    const animating = this.parkour.update(dt, {
      vaultPressed: cmd.vaultPressed,
      jumpPressed: cmd.jumpPressed,
      forwardX: fwd.x,
      forwardZ: fwd.z,
      wishX,
      wishZ,
    });

    if (!animating) {
      const p = this.physics;
      p.step(dt, {
        wishX,
        wishZ,
        sprint: cmd.sprint,
        slideHeld: cmd.slideHeld,
        jumpHeld: cmd.jumpHeld,
        jumpPressed: cmd.jumpPressed && !this.parkour.consumedJump,
      });
      if (p.jumped) this.events.push({ type: 'jump' });
      if (p.landedImpact > 0) this.events.push({ type: 'land', impact: p.landedImpact });
      if (p.slideStarted) this.events.push({ type: 'slide' });
      const hs = p.horizontalSpeed();
      if (p.onGround && hs > 1) {
        this.stepDistance += hs * dt;
        const stride = cmd.sprint ? 2.6 : 2.0;
        if (this.stepDistance >= stride) {
          this.stepDistance -= stride;
          this.events.push({ type: 'footstep', sprint: cmd.sprint });
        }
      }
    }

    if (this.parkour.events.length > 0) {
      this.events.push(...this.parkour.events);
      this.parkour.events.length = 0;
    }
  }

  snapshot(): CameraSource {
    const p = this.physics;
    return {
      position: p.pos,
      height: p.shape.height,
      velocity: p.vel,
      onGround: p.onGround,
      yaw: this.yaw,
      pitch: this.pitch,
      wallNormal: this.parkour.wallNormal,
      wallRunning: this.parkour.mode === 'wallrun',
      vaultProgress: this.parkour.animProgress,
    };
  }
}
