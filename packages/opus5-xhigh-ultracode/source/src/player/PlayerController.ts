import { Vector3 } from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';
import { CFG } from './PlayerConfig';
import { ParkourSystem } from './ParkourSystem';
import { PlayerPhysics } from './PlayerPhysics';
import { PlayerState, type InputState, type PlayerEvent } from './PlayerState';

/**
 * Glue between input, physics and parkour. Runs exactly one fixed simulation
 * step at a time so behaviour is identical at 30, 60 or 240 FPS.
 */
export class PlayerController {
  readonly state = new PlayerState();
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;

  readonly spawnPos = new Vector3();
  spawnYaw = 0;
  /** Set by respawn(); the camera picks it up and clears it. */
  pendingYaw: number | null = null;

  private stepsSinceFootstep = 0;

  constructor(world: CollisionWorld) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.physics);
  }

  setSpawn(x: number, y: number, z: number, yaw: number): void {
    this.spawnPos.set(x, y, z);
    this.spawnYaw = yaw;
  }

  respawn(silent = false): void {
    this.state.reset(this.spawnPos.x, this.spawnPos.y, this.spawnPos.z);
    this.pendingYaw = this.spawnYaw;
    this.stepsSinceFootstep = 0;
    if (!silent) this.state.emit('respawn', 1);
  }

  /** Drains the queued one-shot events (audio / HUD / camera consume these). */
  drainEvents(out: PlayerEvent[]): PlayerEvent[] {
    out.length = 0;
    for (const e of this.state.events) out.push(e);
    this.state.events.length = 0;
    return out;
  }

  fixedStep(dt: number, input: InputState): void {
    const s = this.state;
    s.prevPos.copy(s.pos);
    s.wasGrounded = s.grounded;

    // ---- timers --------------------------------------------------------
    if (s.grounded) {
      s.coyote = CFG.coyoteTime;
      s.airTime = 0;
    } else {
      s.coyote = Math.max(0, s.coyote - dt);
      s.airTime += dt;
    }
    s.jumpBuffered = Math.max(0, s.jumpBuffered - dt);
    if (input.jumpPressed) s.jumpBuffered = CFG.jumpBuffer;
    s.slideBuffered = Math.max(0, s.slideBuffered - dt);
    if (input.slidePressed) s.slideBuffered = CFG.jumpBuffer;
    s.slideCooldown = Math.max(0, s.slideCooldown - dt);
    s.wallCooldown = Math.max(0, s.wallCooldown - dt);

    const velYBefore = s.vel.y;

    // ---- simulate ------------------------------------------------------
    if (s.isAction) {
      this.parkour.updateAction(s, dt);
    } else {
      this.parkour.preMove(s, input, dt);
      if (s.isAction) {
        this.parkour.updateAction(s, dt);
      } else {
        if (s.mode === 'wallrun') {
          this.parkour.updateWallrun(s, input, dt);
        } else {
          if (s.mode !== 'slide') this.physics.move(s, input, dt);
          this.physics.applyGravity(s, dt, PlayerPhysics.gravityFor(s, input));
          this.physics.tryJump(s, input);
        }
        this.physics.integrate(s, dt);
        // A wall run that is being stopped by geometry ahead must let go, so
        // the player becomes airborne and the ledge-grab can rescue them
        // instead of them scraping down the face of the next building.
        if (s.mode === 'wallrun') {
          const moved = (s.pos.x - s.prevPos.x) * s.wallTangent.x + (s.pos.z - s.prevPos.z) * s.wallTangent.z;
          const expected = Math.abs(s.vel.x * s.wallTangent.x + s.vel.z * s.wallTangent.z) * dt;
          s.wallStall = moved < expected * 0.35 ? s.wallStall + dt : 0;
        }
        this.resolveModeAfterMove(s, input, velYBefore);
        this.parkour.postMove(s, input, dt);
      }
    }

    // ---- derived --------------------------------------------------------
    s.horizontalSpeed = PlayerPhysics.speedXZ(s);
    if (s.grounded && !s.isAction) {
      s.stride += s.horizontalSpeed * dt;
      const strideLength = s.mode === 'slide' ? 1e9 : 2.15;
      if (s.stride > strideLength && this.stepsSinceFootstep <= 0) {
        s.stride = 0;
        this.stepsSinceFootstep = 6;
        s.emit('footstep', s.horizontalSpeed);
      }
    } else if (!s.grounded) {
      s.stride = Math.min(s.stride, 1.6);
    }
    if (this.stepsSinceFootstep > 0) this.stepsSinceFootstep--;

    // Edge-triggered inputs are consumed by the first step of the frame.
    input.jumpPressed = false;
    input.slidePressed = false;
    input.vaultPressed = false;
  }

  /** Keeps `mode` consistent with what the collision pass actually found. */
  private resolveModeAfterMove(s: PlayerState, input: InputState, velYBefore: number): void {
    if (s.grounded && !s.wasGrounded) {
      const impact = Math.max(0, -velYBefore);
      s.landImpact = impact;
      s.emit('land', impact);
      s.wallChain = 0;
      s.lastWallId = -1;
      if (s.mode !== 'slide') {
        s.mode = 'ground';
        // Landing with crouch held at speed turns straight into a slide.
        if (input.slideHeld && s.slideCooldown <= 0 && PlayerPhysics.speedXZ(s) >= CFG.slideEnterSpeed) {
          s.slideBuffered = CFG.jumpBuffer;
        }
      }
    }
    if (!s.grounded && s.mode === 'ground') s.mode = 'air';
    if (s.grounded && s.mode === 'air') s.mode = 'ground';
    if (s.grounded && s.mode === 'wallrun') s.mode = 'ground';
  }

  /** Interpolated render position between the last two fixed steps. */
  getRenderPosition(alpha: number, out: Vector3): Vector3 {
    return out.copy(this.state.prevPos).lerp(this.state.pos, alpha);
  }

  get hasFallen(): boolean {
    return this.state.pos.y < CFG.killY;
  }
}
