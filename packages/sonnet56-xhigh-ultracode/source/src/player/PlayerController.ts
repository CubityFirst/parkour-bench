/**
 * The movement state machine. Each fixed step it turns one {@link SimInput} into velocity,
 * resolves collision, and reports what happened as events.
 *
 *   ground <-> slide <-> crouch
 *     |  ^
 *     v  |
 *    air  <-> wallrun
 *     |
 *     +--> vault / mantle (short authored curves) and zip (riding a cable)
 */
import { Vector3 } from 'three';
import { approach, clamp, easeOutQuad, lerp, smoothstep } from '../core/math.ts';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import type { ZiplineDef } from '../world/types.ts';
import * as K from './constants.ts';
import {
  findMantle,
  findVault,
  findWall,
  findZipline,
  probeWall,
  zipDirection,
  zipLength,
  zipPoint,
} from './ParkourSystem.ts';
import {
  bleedSpeed,
  canStand,
  horizontalSpeed,
  moveAndCollide,
  setStance,
  steerToward,
  turnToward,
  type MoveResult,
} from './PlayerPhysics.ts';
import { createPlayerState, type PlayerState, type SimEvent, type SimInput } from './types.ts';

const point = new Vector3();
const direction = new Vector3();

export class PlayerController {
  readonly state: PlayerState = createPlayerState();
  private readonly world: CollisionWorld;
  private readonly ziplines: readonly ZiplineDef[];

  constructor(world: CollisionWorld, ziplines: readonly ZiplineDef[] = []) {
    this.world = world;
    this.ziplines = ziplines;
  }

  /** Place the player at rest. Clears every timer and move in progress. */
  spawn(x: number, y: number, z: number, yaw: number): void {
    const fresh = createPlayerState();
    const p = this.state;
    const { pos, prevPos, vel, wallNormal, zipOffset } = p;
    Object.assign(p, fresh, { pos, prevPos, vel, wallNormal, zipOffset });
    pos.set(x, y, z);
    prevPos.set(x, y, z);
    vel.set(0, 0, 0);
    wallNormal.set(0, 0, 0);
    zipOffset.set(0, 0, 0);
    p.yaw = yaw;
    p.onGround = this.world.groundBelow(x, z, y + 0.02, K.RADIUS, 0.1) !== null;
    p.mode = p.onGround ? 'ground' : 'air';
  }

  step(input: SimInput, dt: number, events: SimEvent[]): void {
    const p = this.state;
    p.prevPos.copy(p.pos);
    p.yaw = input.yaw;
    p.pitch = input.pitch;
    this.tickTimers(input, dt);
    p.canVault = false;
    p.canZip = false;

    if (p.mode === 'vault' || p.mode === 'mantle') {
      this.stepScripted(input, dt, events);
      return;
    }
    if (p.mode === 'zip') {
      this.stepZip(input, dt, events);
      return;
    }

    if (this.tryZipline(events)) return;
    if (this.tryVault(events)) return;
    if (this.tryMantle(input, events)) return;

    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    let wx = fx * input.moveZ + Math.cos(p.yaw) * input.moveX;
    let wz = fz * input.moveZ - Math.sin(p.yaw) * input.moveX;
    const wishLength = Math.hypot(wx, wz);
    if (wishLength > 1e-3) {
      wx /= wishLength;
      wz /= wishLength;
    }
    const hasWish = wishLength > 1e-3;

    if (p.mode === 'ground') this.tryStartSlide(input, events);
    if (p.mode === 'air') this.tryStartWallRun(input, events);

    switch (p.mode) {
      case 'ground':
        this.moveGround(input, hasWish, wx, wz, dt);
        break;
      case 'slide':
        this.moveSlide(input, hasWish ? wx : fx, hasWish ? wz : fz, dt, events);
        break;
      case 'crouch':
        this.moveCrouch(input, hasWish, wx, wz, dt);
        break;
      case 'air':
        if (p.height !== K.STAND_HEIGHT) setStance(p, this.world, true);
        if (hasWish) this.moveAir(wx, wz, dt);
        break;
      case 'wallrun':
        this.moveWallRun(input, dt, events);
        break;
    }

    this.handleJump(events);

    if (p.mode === 'air') {
      let gravity = K.GRAVITY;
      if (p.jumping && p.vel.y > 0 && !input.jumpHeld) gravity *= K.JUMP_CUT_GRAVITY;
      p.vel.y = Math.max(p.vel.y - gravity * dt, -K.MAX_FALL);
      if (p.vel.y <= 0) p.jumping = false;
    }

    const wasMode = p.mode;
    const result = moveAndCollide(p, this.world, dt);
    this.afterMove(input, result, wasMode, dt, events);
    this.updateFlowAndStride(input, dt, events);
  }

  // ---------------------------------------------------------------------------------------
  // Timers and contextual moves
  // ---------------------------------------------------------------------------------------

  private tickTimers(input: SimInput, dt: number): void {
    const p = this.state;
    p.jumpBuffer = input.jumpPressed ? K.JUMP_BUFFER : Math.max(0, p.jumpBuffer - dt);
    p.slideBuffer = input.slidePressed ? K.SLIDE_BUFFER : Math.max(0, p.slideBuffer - dt);
    p.actionBuffer = input.actionPressed ? K.ACTION_BUFFER : Math.max(0, p.actionBuffer - dt);
    p.coyote = Math.max(0, p.coyote - dt);
    p.boostCooldown = Math.max(0, p.boostCooldown - dt);
    p.wallCoyote = Math.max(0, p.wallCoyote - dt);
    p.wallCooldown = Math.max(0, p.wallCooldown - dt);
    p.zipCooldown = Math.max(0, p.zipCooldown - dt);
  }

  private tryZipline(events: SimEvent[]): boolean {
    const p = this.state;
    if (p.zipCooldown > 0 || !this.ziplines.length) return false;
    const found = findZipline(p, this.ziplines);
    if (!found) return false;
    // In the air the cable is caught automatically; from the ground it takes a press.
    if (p.onGround) {
      p.canZip = true;
      if (p.actionBuffer <= 0) return false;
    }
    p.actionBuffer = 0;
    const zip = this.ziplines[found.index];
    zipDirection(zip, direction);
    zipPoint(zip, found.distance, point);
    p.mode = 'zip';
    p.zipIndex = found.index;
    p.zipDistance = found.distance;
    p.zipSpeed = Math.max(K.ZIP_MIN_SPEED, p.vel.x * direction.x + p.vel.z * direction.z);
    p.zipBlend = 1;
    p.zipOffset.set(p.pos.x - point.x, p.pos.y - (point.y - K.ZIP_HANG), p.pos.z - point.z);
    p.height = K.STAND_HEIGHT;
    p.onGround = false;
    p.jumping = false;
    p.jumpBuffer = 0;
    p.wallSide = 0;
    events.push({ type: 'zip-start' });
    return true;
  }

  private tryVault(events: SimEvent[]): boolean {
    const p = this.state;
    if (p.mode !== 'ground' && p.mode !== 'air' && p.mode !== 'slide') return false;
    const plan = findVault(p, this.world);
    if (!plan) return false;
    p.canVault = true;
    if (p.actionBuffer <= 0) return false;
    p.actionBuffer = 0;
    if (p.mode === 'slide') events.push({ type: 'slide-end' });
    p.mode = 'vault';
    this.beginScripted();
    p.move = plan;
    events.push({ type: 'vault', duration: plan.duration });
    return true;
  }

  private tryMantle(input: SimInput, events: SimEvent[]): boolean {
    const p = this.state;
    if (p.mode !== 'air' || p.onGround) return false;
    if (input.moveZ <= 0 && !input.jumpHeld) return false;
    // Still rising quickly: let the jump play out first.
    if (p.vel.y > 2.5) return false;
    const plan = findMantle(p, this.world, p.jumped ? K.MANTLE_MAX_HEIGHT : K.MANTLE_FALL_HEIGHT);
    if (!plan) return false;
    // The jump is going to clear it anyway, so do not steal the momentum.
    if (p.vel.y > 0 && p.pos.y + (p.vel.y * p.vel.y) / (2 * K.GRAVITY) > plan.apexY + 0.05) return false;
    p.mode = 'mantle';
    this.beginScripted();
    p.move = plan;
    events.push({ type: 'mantle', duration: plan.duration });
    return true;
  }

  private beginScripted(): void {
    const p = this.state;
    p.height = K.STAND_HEIGHT;
    p.vel.set(0, 0, 0);
    p.onGround = false;
    p.jumping = false;
    p.jumpBuffer = 0;
    p.wallSide = 0;
    p.airTime = 0;
  }

  private stepScripted(input: SimInput, dt: number, events: SimEvent[]): void {
    const p = this.state;
    const move = p.move!;
    move.elapsed += dt;
    const t = Math.min(1, move.elapsed / move.duration);
    const { from, to } = move;
    if (p.mode === 'vault') {
      const lift = Math.max(0, move.apexY - (from.y + to.y) / 2);
      p.pos.set(lerp(from.x, to.x, t), lerp(from.y, to.y, t) + 4 * t * (1 - t) * lift, lerp(from.z, to.z, t));
    } else {
      // Pull up first, then forward over the edge.
      const rise = easeOutQuad(Math.min(1, t / 0.65));
      const forward = smoothstep((t - 0.55) / 0.45);
      p.pos.set(lerp(from.x, to.x, forward), lerp(from.y, to.y, rise), lerp(from.z, to.z, forward));
    }
    if (t < 1) return;

    p.pos.copy(to);
    p.vel.copy(move.exitVelocity);
    p.move = null;
    p.jumped = true;
    p.wallCount = 0;
    p.wallKey = -1;
    p.onGround = this.world.groundBelow(p.pos.x, p.pos.z, p.pos.y + 0.02, K.RADIUS, 0.1) !== null;
    p.mode = p.onGround ? 'ground' : 'air';
    if (!canStand(p, this.world)) {
      setStance(p, this.world, false);
      if (p.onGround) p.mode = 'crouch';
    }
    if (p.onGround) {
      p.coyote = K.COYOTE_TIME;
      if (input.slideHeld) p.slideBuffer = Math.max(p.slideBuffer, 1e-3);
      if (p.mode === 'ground') this.tryStartSlide(input, events);
    }
  }

  // ---------------------------------------------------------------------------------------
  // Zipline
  // ---------------------------------------------------------------------------------------

  private stepZip(input: SimInput, dt: number, events: SimEvent[]): void {
    const p = this.state;
    const zip = this.ziplines[p.zipIndex];
    const length = zipLength(zip);
    zipDirection(zip, direction);
    p.zipSpeed = Math.min(K.ZIP_MAX_SPEED, p.zipSpeed + K.ZIP_ACCEL * dt);
    p.zipDistance = Math.min(length, p.zipDistance + p.zipSpeed * dt);
    p.zipBlend = Math.max(0, p.zipBlend - dt / 0.22);
    zipPoint(zip, p.zipDistance, point);
    point.y -= K.ZIP_HANG;
    point.addScaledVector(p.zipOffset, p.zipBlend);
    p.vel.copy(direction).multiplyScalar(p.zipSpeed);

    const release = (vx: number, vy: number, vz: number): void => {
      p.vel.set(vx, vy, vz);
      p.mode = 'air';
      p.jumped = true;
      p.zipIndex = -1;
      p.zipCooldown = 0.6;
      p.jumpBuffer = 0;
      p.slideBuffer = 0;
      p.airTime = 0;
      p.wallKey = -1;
      p.wallCount = 0;
      events.push({ type: 'zip-end' });
      // Let go while still swinging onto the cable: finish the swing rather than end up inside something.
      if (this.world.bodyBlocked(p.pos.x, p.pos.y, p.pos.z, K.RADIUS, K.STAND_HEIGHT)) {
        zipPoint(zip, p.zipDistance, point);
        point.y -= K.ZIP_HANG;
        if (!this.world.bodyBlocked(point.x, point.y, point.z, K.RADIUS, K.STAND_HEIGHT)) p.pos.copy(point);
      }
    };

    if (p.zipBlend === 0 && this.world.bodyBlocked(point.x, point.y, point.z, K.RADIUS, K.STAND_HEIGHT)) {
      release(p.vel.x * 0.3, 0, p.vel.z * 0.3);
      return;
    }
    p.pos.copy(point);

    if (input.jumpPressed) {
      release(p.vel.x * 0.9, 5.5, p.vel.z * 0.9);
      events.push({ type: 'jump' });
    } else if (input.slidePressed) {
      release(p.vel.x, 0, p.vel.z);
    } else if (p.zipDistance >= length - 0.6) {
      release(p.vel.x * 0.75, 1.5, p.vel.z * 0.75);
    }
  }

  // ---------------------------------------------------------------------------------------
  // Ground, slide, crouch, air
  // ---------------------------------------------------------------------------------------

  private moveGround(input: SimInput, hasWish: boolean, wx: number, wz: number, dt: number): void {
    const p = this.state;
    if (!hasWish) {
      bleedSpeed(p, 0, K.GROUND_DECEL * dt);
      return;
    }
    const sprinting = input.sprint && input.moveZ > 0;
    const target = sprinting ? lerp(K.SPRINT_SPEED, K.FLOW_SPEED, p.flow) : K.WALK_SPEED;
    const speed = horizontalSpeed(p);
    const align = speed > 0.5 ? (p.vel.x * wx + p.vel.z * wz) / speed : 0;

    if (align > 0.2) {
      turnToward(p, wx, wz, K.GROUND_TURN_RATE * dt);
      if (speed > target) {
        // Momentum from a slide, a drop or a sprint fades gently.
        bleedSpeed(p, target, K.OVERSPEED_DECEL * dt);
      } else {
        const accel = speed < K.WALK_SPEED ? K.GROUND_ACCEL : K.SPRINT_ACCEL;
        const next = approach(speed, target, accel * dt);
        const now = horizontalSpeed(p);
        p.vel.x *= next / now;
        p.vel.z *= next / now;
      }
    } else {
      steerToward(p, wx * Math.min(target, K.WALK_SPEED), wz * Math.min(target, K.WALK_SPEED), K.GROUND_ACCEL * dt);
    }
  }

  private tryStartSlide(input: SimInput, events: SimEvent[]): void {
    const p = this.state;
    if (p.slideBuffer <= 0 || !p.onGround) return;
    const speed = horizontalSpeed(p);
    if (speed >= K.SLIDE_MIN_SPEED) {
      p.mode = 'slide';
      p.slideTime = 0;
      p.slideBuffer = 0;
      setStance(p, this.world, false);
      if (p.boostCooldown <= 0) {
        const boosted = Math.max(speed, Math.min(speed + K.SLIDE_BOOST, K.SLIDE_BOOST_CAP));
        p.vel.x *= boosted / speed;
        p.vel.z *= boosted / speed;
        p.boostCooldown = K.SLIDE_BOOST_COOLDOWN;
      }
      events.push({ type: 'slide-start' });
    } else if (input.slideHeld) {
      p.mode = 'crouch';
      p.slideBuffer = 0;
      setStance(p, this.world, false);
    }
  }

  private moveSlide(input: SimInput, dx: number, dz: number, dt: number, events: SimEvent[]): void {
    const p = this.state;
    p.slideTime += dt;
    bleedSpeed(p, 0, K.SLIDE_FRICTION * dt);
    if (p.vel.x * dx + p.vel.z * dz > 0) turnToward(p, dx, dz, K.SLIDE_STEER_RATE * dt);

    const speed = horizontalSpeed(p);
    const slow = speed < K.SLIDE_END_SPEED;
    if (slow || (!input.slideHeld && p.slideTime >= K.SLIDE_MIN_TIME)) {
      // Under an obstacle the slide carries on until there is headroom (or momentum is gone).
      if (setStance(p, this.world, true)) p.mode = 'ground';
      else if (slow) p.mode = 'crouch';
      else return;
      events.push({ type: 'slide-end' });
    }
  }

  private moveCrouch(input: SimInput, hasWish: boolean, wx: number, wz: number, dt: number): void {
    const p = this.state;
    const speed = hasWish ? K.CROUCH_SPEED : 0;
    steerToward(p, wx * speed, wz * speed, K.GROUND_ACCEL * dt);
    if (!input.slideHeld && setStance(p, this.world, true)) p.mode = 'ground';
  }

  private moveAir(wx: number, wz: number, dt: number): void {
    const p = this.state;
    const before = horizontalSpeed(p);
    const along = p.vel.x * wx + p.vel.z * wz;
    const add = Math.min(K.AIR_ACCEL * dt, Math.max(0, K.AIR_STEER_SPEED - along));
    p.vel.x += wx * add;
    p.vel.z += wz * add;
    // Steering bends the path but never adds speed beyond what was carried into the air.
    const limit = Math.max(before, K.AIR_STEER_SPEED);
    const after = horizontalSpeed(p);
    if (after > limit) {
      p.vel.x *= limit / after;
      p.vel.z *= limit / after;
    }
  }

  // ---------------------------------------------------------------------------------------
  // Wall running
  // ---------------------------------------------------------------------------------------

  private tryStartWallRun(input: SimInput, events: SimEvent[]): void {
    const p = this.state;
    if (p.onGround || p.airTime < 0.06 || input.moveZ <= 0) return;
    if (p.wallCooldown > 0 || p.wallCount >= K.WALLRUN_CHAIN_LIMIT) return;
    if (p.vel.y > 6.5 || horizontalSpeed(p) < K.WALLRUN_MIN_SPEED) return;
    const wall = findWall(p, this.world);
    if (!wall || wall.key === p.wallKey) return;

    const tx = -wall.nz;
    const tz = wall.nx;
    const sign = p.vel.x * tx + p.vel.z * tz >= 0 ? 1 : -1;
    const speed = Math.max(horizontalSpeed(p), K.WALLRUN_SPEED_FLOOR);
    p.vel.x = tx * sign * speed;
    p.vel.z = tz * sign * speed;
    p.vel.y = clamp(p.vel.y * 0.6, K.WALLRUN_ENTRY_LIFT, 4);
    p.mode = 'wallrun';
    p.wallNormal.set(wall.nx, 0, wall.nz);
    p.wallSide = -(Math.cos(p.yaw) * wall.nx - Math.sin(p.yaw) * wall.nz) > 0 ? 1 : -1;
    p.wallTime = 0;
    p.wallKey = wall.key;
    p.wallCount++;
    p.jumping = false;
    p.jumped = true;
    events.push({ type: 'wallrun-start', side: p.wallSide });
  }

  private moveWallRun(input: SimInput, dt: number, events: SimEvent[]): void {
    const p = this.state;
    const n = p.wallNormal;
    p.wallTime += dt;
    const tx = -n.z;
    const tz = n.x;
    const along = p.vel.x * tx + p.vel.z * tz;
    const contact = probeWall(p, this.world, n.x, n.z);

    if (
      !contact ||
      input.moveZ <= 0 ||
      p.wallTime >= K.WALLRUN_DURATION ||
      input.slidePressed ||
      Math.abs(along) < 3
    ) {
      this.endWallRun(events);
      return;
    }
    const gravity = lerp(K.WALLRUN_GRAVITY_START, K.WALLRUN_GRAVITY_END, p.wallTime / K.WALLRUN_DURATION);
    p.vel.y = Math.max(p.vel.y - gravity * dt, -K.WALLRUN_MAX_SINK);
    const speed = approach(Math.abs(along), K.WALLRUN_SPEED_FLOOR, 0.5 * dt) * Math.sign(along);
    // A little pressure into the wall keeps contact.
    p.vel.x = tx * speed - n.x * 1.5;
    p.vel.z = tz * speed - n.z * 1.5;
  }

  private endWallRun(events: SimEvent[]): void {
    const p = this.state;
    // Drop the pressure into the wall.
    const into = p.vel.x * p.wallNormal.x + p.vel.z * p.wallNormal.z;
    if (into < 0) {
      p.vel.x -= p.wallNormal.x * into;
      p.vel.z -= p.wallNormal.z * into;
    }
    p.mode = 'air';
    p.wallSide = 0;
    p.wallCoyote = K.WALL_COYOTE;
    p.wallCooldown = 0.22;
    events.push({ type: 'wallrun-end' });
  }

  private wallJump(events: SimEvent[]): void {
    const p = this.state;
    const n = p.wallNormal;
    const side = p.wallSide || (-(Math.cos(p.yaw) * n.x - Math.sin(p.yaw) * n.z) > 0 ? 1 : -1);
    if (p.mode === 'wallrun') this.endWallRun(events);

    const tx = -n.z;
    const tz = n.x;
    const along = p.vel.x * tx + p.vel.z * tz;
    p.vel.x = tx * along + n.x * K.WALLJUMP_AWAY;
    p.vel.z = tz * along + n.z * K.WALLJUMP_AWAY;
    // Looking away from the wall steers the kick toward the gaze.
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    if (fx * n.x + fz * n.z > 0.25) turnToward(p, fx, fz, 0.9);
    p.vel.y = K.WALLJUMP_UP;
    p.wallCoyote = 0;
    p.wallCooldown = 0.22;
    p.jumpBuffer = 0;
    p.coyote = 0;
    p.jumping = false;
    p.jumped = true;
    events.push({ type: 'walljump', side: side as -1 | 1 });
  }

  /** Far enough into the run to kick off, or clearly aiming away from the wall. */
  wallKickReady(): boolean {
    const p = this.state;
    const away = -Math.sin(p.yaw) * p.wallNormal.x - Math.cos(p.yaw) * p.wallNormal.z;
    return p.wallTime >= K.WALL_KICK_ARM || away > K.WALL_KICK_AIM;
  }

  // ---------------------------------------------------------------------------------------
  // Jumping and landing
  // ---------------------------------------------------------------------------------------

  private handleJump(events: SimEvent[]): void {
    const p = this.state;
    if (p.jumpBuffer <= 0) return;

    // Too early to kick: leave the press buffered so a slightly early one still counts.
    if (p.mode === 'wallrun' && !this.wallKickReady()) return;
    if (p.mode === 'wallrun' || (p.mode === 'air' && p.wallCoyote > 0)) {
      this.wallJump(events);
      return;
    }
    if (!p.onGround && p.coyote <= 0) return;
    if (p.height !== K.STAND_HEIGHT && !setStance(p, this.world, true)) return;

    if (p.mode === 'slide') events.push({ type: 'slide-end' });
    const spring = p.onGround ? p.groundSpring : 0;
    p.vel.y = K.JUMP_VELOCITY * (spring || 1);
    p.jumping = spring === 0;
    p.jumped = true;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.mode = 'air';
    p.onGround = false;
    p.airTime = 0;
    events.push({ type: spring ? 'spring' : 'jump' });
  }

  private afterMove(
    input: SimInput,
    result: MoveResult,
    wasMode: PlayerState['mode'],
    dt: number,
    events: SimEvent[],
  ): void {
    const p = this.state;
    if (result.hitCeiling) p.jumping = false;

    if (p.onGround) {
      p.coyote = K.COYOTE_TIME;
      p.airTime = 0;
      p.wallCount = 0;
      p.wallKey = -1;
      p.wallCoyote = 0;
      p.jumping = false;
      p.jumped = false;
      if (wasMode === 'air' || wasMode === 'wallrun') {
        if (wasMode === 'wallrun') {
          this.endWallRun(events);
          p.wallCoyote = 0;
        }
        p.mode = 'ground';
        this.land(input, result.landingSpeed, events);
      }
      return;
    }

    if (wasMode === 'ground' || wasMode === 'slide' || wasMode === 'crouch') {
      // Ran or slid off an edge.
      if (wasMode === 'slide') events.push({ type: 'slide-end' });
      p.mode = 'air';
      p.airTime = 0;
      p.vel.y = Math.min(p.vel.y, 0);
      setStance(p, this.world, true);
    }
    p.airTime += dt;
  }

  private land(input: SimInput, fallSpeed: number, events: SimEvent[]): void {
    const p = this.state;
    const hard = fallSpeed > K.HARD_LANDING_SPEED;
    const roll = fallSpeed > K.ROLL_LANDING_SPEED && p.slideBuffer > 0;
    if (roll) {
      p.slideBuffer = 0;
    } else if (hard) {
      p.vel.x *= 0.35;
      p.vel.z *= 0.35;
      p.flow = 0;
    }
    events.push({ type: 'land', fallSpeed, hard: hard && !roll, roll });
    if (!roll && !hard) {
      // Holding slide through a jump slides on touchdown.
      if (input.slideHeld) p.slideBuffer = Math.max(p.slideBuffer, 1e-3);
      this.tryStartSlide(input, events);
    }
  }

  private updateFlowAndStride(input: SimInput, dt: number, events: SimEvent[]): void {
    const p = this.state;
    const speed = horizontalSpeed(p);
    const driving = (p.mode === 'ground' && input.sprint && speed > K.SPRINT_SPEED * 0.92) || p.mode === 'wallrun';
    if (driving) p.flow = Math.min(1, p.flow + dt / K.FLOW_BUILD_TIME);
    else if ((p.mode === 'ground' || p.mode === 'crouch') && speed < K.WALK_SPEED + 0.3) {
      p.flow = Math.max(0, p.flow - dt * 2);
    }

    const onWall = p.mode === 'wallrun';
    if ((p.mode === 'ground' && speed > 1) || onWall) {
      const strideLength = onWall ? 2.4 : lerp(1.6, 2.8, clamp((speed - 2) / 8, 0, 1));
      const before = p.stride;
      let next = before + (speed * dt) / strideLength;
      if (Math.floor(next) !== Math.floor(before)) events.push({ type: 'step', speed, onWall });
      if (next >= 2) next -= 2;
      p.stride = next;
    }
  }
}
