import { TUNING, sprintSpeedFor } from './tuning.ts';
import { PlayerPhysics } from './PlayerPhysics.ts';
import { ParkourSystem } from './ParkourSystem.ts';
import type { WallRunState } from './ParkourSystem.ts';
import { slopeOf } from '../world/CollisionWorld.ts';
import type { CollisionWorld, Surface } from '../world/CollisionWorld.ts';

const T = TUNING;

/** What the runner is being asked to do during one fixed step. */
export interface PlayerInput {
  /** -1 to 1; positive is forward / right. */
  forward: number;
  strafe: number;
  /** Look direction in radians. Yaw 0 faces -Z and grows to the left. */
  yaw: number;
  sprint: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  /** Key-down edges: true for one step only. */
  jumpPressed: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export type MoveState = 'ground' | 'air' | 'slide' | 'wall' | 'vault' | 'mantle' | 'zip';

/** Things that happened, for camera, body, sound and HUD to react to. */
export type PlayerEvent =
  | { type: 'jump'; from: 'ground' | 'slide' | 'wall' }
  | { type: 'land'; impact: number; surface: Surface; intoSlide: boolean }
  | { type: 'step'; foot: 0 | 1; speed: number; surface: Surface; onWall: boolean }
  | { type: 'slide' }
  | { type: 'wall'; side: 1 | -1 }
  | { type: 'vault'; size: number }
  | { type: 'mantle'; size: number }
  | { type: 'zip' }
  | { type: 'zipEnd' }
  | { type: 'crash'; impact: number };

export class PlayerController {
  readonly body: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly events: PlayerEvent[] = [];

  state: MoveState = 'air';
  /** 0 to 1. Grows while moving well and raises the top sprint speed. */
  momentum = 0;
  /** Counts strides; whole numbers are footfalls. Drives bob, legs and sound. */
  stride = 0;
  crouching = false;
  /** Seconds spent in the current state. */
  stateTime = 0;
  airTime = 0;

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private vaultBuffer = 0;
  private slideQueued = false;
  private boostCooldown = 0;
  private jumpCuttable = false;
  private wallCoyote = 0;
  private lastWall: WallRunState | null = null;
  private wallLock = 0;
  private zipLock = 0;

  constructor(world: CollisionWorld) {
    this.body = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(this.body);
  }

  get speed(): number {
    return this.body.speed;
  }

  /** Puts the runner at a spot with all movement state cleared. */
  respawn(x: number, y: number, z: number): void {
    this.body.teleport(x, y, z);
    this.parkour.reset();
    this.events.length = 0;
    this.state = 'air';
    this.stateTime = 0;
    this.airTime = 0;
    this.momentum = 0;
    this.stride = 0;
    this.crouching = false;
    this.coyote = this.jumpBuffer = this.slideBuffer = this.vaultBuffer = 0;
    this.slideQueued = false;
    this.boostCooldown = 0;
    this.jumpCuttable = false;
    this.wallCoyote = 0;
    this.lastWall = null;
    this.wallLock = 0;
    this.zipLock = 0;
  }

  /** Advances the simulation by one fixed step. */
  step(dt: number, input: PlayerInput): void {
    const { body } = this;
    body.prev.x = body.pos.x;
    body.prev.y = body.pos.y;
    body.prev.z = body.pos.z;
    this.stateTime += dt;
    this.tickTimers(dt, input);

    switch (this.state) {
      case 'ground':
        this.stepGround(dt, input);
        break;
      case 'slide':
        this.stepSlide(dt, input);
        break;
      case 'air':
        this.stepAir(dt, input);
        break;
      case 'wall':
        this.stepWall(dt, input);
        break;
      case 'vault':
      case 'mantle':
        this.stepScripted(dt, input);
        break;
      case 'zip':
        this.stepZip(dt);
        break;
    }
    this.updateMomentum(dt, input);
  }

  // ------------------------------------------------------------------ helpers

  private tickTimers(dt: number, input: PlayerInput): void {
    this.coyote -= dt;
    this.wallCoyote -= dt;
    this.wallLock -= dt;
    this.zipLock -= dt;
    this.boostCooldown -= dt;
    this.jumpBuffer = input.jumpPressed ? T.jump.bufferTime : this.jumpBuffer - dt;
    this.slideBuffer = input.slidePressed ? T.slide.bufferTime : this.slideBuffer - dt;
    this.vaultBuffer = input.vaultPressed ? T.vault.bufferTime : this.vaultBuffer - dt;
    if (input.slidePressed) this.slideQueued = true;
    if (!input.slideHeld && this.slideBuffer <= 0) this.slideQueued = false;
  }

  private enter(state: MoveState): void {
    this.state = state;
    this.stateTime = 0;
    if (state === 'air') this.airTime = 0;
  }

  /** Input direction on the ground plane, at most unit length. */
  private wish(input: PlayerInput): { x: number; z: number; length: number } {
    const sin = Math.sin(input.yaw);
    const cos = Math.cos(input.yaw);
    let x = -sin * input.forward + cos * input.strafe;
    let z = -cos * input.forward - sin * input.strafe;
    const length = Math.hypot(x, z);
    if (length > 1) {
      x /= length;
      z /= length;
    }
    return { x, z, length: Math.min(1, length) };
  }

  private gainMomentum(amount: number): void {
    this.momentum = Math.max(0, Math.min(1, this.momentum + amount));
  }

  private updateMomentum(dt: number, input: PlayerInput): void {
    const m = T.momentum;
    if (this.speed < m.lossBelowSpeed && this.state !== 'mantle') this.gainMomentum(-m.lossPerSecond * dt);
    else if (input.sprint && this.state === 'ground' && this.speed > T.ground.sprintSpeed * 0.9) {
      this.gainMomentum(m.gainPerSecond * dt);
    }
  }

  /** Advances the stride and reports each footfall. */
  private advanceStride(dt: number, onWall: boolean): void {
    const speed = this.speed;
    if (speed < 0.8) return;
    const stepLength = 0.85 + speed * 0.14;
    const before = Math.floor(this.stride);
    this.stride += (speed / stepLength) * dt;
    const after = Math.floor(this.stride);
    if (after !== before) {
      this.events.push({
        type: 'step',
        foot: (after & 1) as 0 | 1,
        speed,
        surface: onWall ? 'panel' : (this.body.ground?.surface ?? 'roof'),
        onWall,
      });
    }
  }

  // ------------------------------------------------------------------- ground

  private stepGround(dt: number, input: PlayerInput): void {
    const { body, parkour } = this;
    const wish = this.wish(input);

    if (this.vaultBuffer > 0 && this.beginVault(input)) return;
    if (this.slideQueued && this.slideBuffer > 0 && body.speed >= T.slide.minEntrySpeed) {
      this.startSlide();
      return;
    }

    // Crouch while the key is held, and stay down until there is headroom.
    if (input.slideHeld) {
      body.height = T.body.crouchHeight;
      this.crouching = true;
    } else if (this.crouching && body.tryStand()) {
      this.crouching = false;
    }

    if (this.jumpBuffer > 0 && this.jumpFromGround('ground')) return;

    const top = this.topSpeed(input);
    this.accelerate(dt, wish, top);
    body.move(dt);
    this.advanceStride(dt, false);
    if (!body.grounded) {
      this.coyote = T.jump.coyoteTime;
      this.jumpCuttable = false;
      this.enter('air');
    }
    parkour.refreshWalls();
  }

  private topSpeed(input: PlayerInput): number {
    const g = T.ground;
    if (this.crouching) return g.crouchSpeed;
    const forwardish = input.forward > 0;
    let top: number = input.sprint && forwardish ? sprintSpeedFor(this.momentum) : g.runSpeed;
    if (input.forward < 0) top *= g.backwardFactor;
    else if (!forwardish) top *= g.strafeFactor;
    return top;
  }

  /**
   * Steers velocity towards the wished velocity. Forward and sideways parts are
   * treated separately: sideways correction is strong, so turning feels
   * instant, while forward acceleration tapers off, so top speed is earned.
   * Speed above the limit is only bled away slowly, which is what carries
   * momentum out of slides, vaults and wall jumps.
   */
  private accelerate(dt: number, wish: { x: number; z: number; length: number }, top: number): void {
    const { vel } = this.body;
    const g = T.ground;
    const speed = this.body.speed;

    if (wish.length < 0.05) {
      const next = Math.max(0, speed - g.brake * dt);
      const scale = speed > 0 ? next / speed : 0;
      vel.x *= scale;
      vel.z *= scale;
      return;
    }

    const allowed = Math.max(top * wish.length, speed - g.overspeedFriction * dt);
    const inv = 1 / wish.length;
    const dirX = wish.x * inv;
    const dirZ = wish.z * inv;
    const goal = speed > top * wish.length ? allowed : top * wish.length;

    const along = vel.x * dirX + vel.z * dirZ;
    let sideX = vel.x - dirX * along;
    let sideZ = vel.z - dirZ * along;
    const side = Math.hypot(sideX, sideZ);
    const sideCut = Math.min(side, g.turnAccel * dt);
    if (side > 1e-6) {
      sideX *= 1 - sideCut / side;
      sideZ *= 1 - sideCut / side;
    }
    let forward = along;
    if (forward < goal) {
      const ratio = Math.max(0, Math.min(1, forward / Math.max(top, 0.1)));
      const accel = forward < 0 ? g.brake + g.accelLow : g.accelLow + (g.accelHigh - g.accelLow) * ratio * ratio;
      // Part of the sideways speed that was just removed is turned into forward
      // speed, so carving round a corner does not feel like hitting the brakes.
      forward = Math.min(goal, forward + accel * dt + sideCut * 0.45);
    } else {
      forward = Math.max(goal, forward - g.overspeedFriction * dt);
    }
    vel.x = dirX * forward + sideX;
    vel.z = dirZ * forward + sideZ;
  }

  private jumpFromGround(from: 'ground' | 'slide'): boolean {
    const { body } = this;
    if (!body.tryStand()) return false;
    const lift = body.climbRate() * 0.7;
    body.grounded = false;
    body.ground = null;
    body.vel.y = T.jump.speed + lift;
    this.crouching = false;
    this.afterJump(from);
    this.jumpCuttable = true;
    return true;
  }

  private afterJump(from: 'ground' | 'slide' | 'wall'): void {
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.wallCoyote = 0;
    this.enter('air');
    this.events.push({ type: 'jump', from });
  }

  // -------------------------------------------------------------------- slide

  private startSlide(): void {
    const { body } = this;
    const speed = body.speed;
    if (this.boostCooldown <= 0 && speed > 0) {
      const boosted = Math.max(speed, Math.min(T.slide.boostMax, speed + T.slide.boost));
      body.vel.x *= boosted / speed;
      body.vel.z *= boosted / speed;
      this.boostCooldown = T.slide.boostCooldown;
      this.gainMomentum(T.momentum.slide);
    }
    body.height = T.body.crouchHeight;
    this.crouching = true;
    this.slideBuffer = 0;
    this.slideQueued = false;
    this.enter('slide');
    this.events.push({ type: 'slide' });
  }

  private stepSlide(dt: number, input: PlayerInput): void {
    const { body } = this;
    const s = T.slide;
    if (this.vaultBuffer > 0 && this.beginVault(input)) return;
    if (this.jumpBuffer > 0 && this.jumpFromGround('slide')) return;

    const friction = this.stateTime > s.lateAfter ? s.lateFriction : s.friction;
    let speed = body.speed;
    if (speed > 0.01) {
      // Steering swings the direction of travel without adding speed.
      const wish = this.wish(input);
      if (wish.length > 0.1) {
        const angle = Math.atan2(body.vel.x, body.vel.z);
        let delta = Math.atan2(wish.x, wish.z) - angle;
        delta = Math.atan2(Math.sin(delta), Math.cos(delta));
        // Pulling back means "stop", not "turn round".
        if (Math.abs(delta) < 1.9) {
          const turned = angle + Math.max(-s.steer * dt, Math.min(s.steer * dt, delta));
          body.vel.x = Math.sin(turned) * speed;
          body.vel.z = Math.cos(turned) * speed;
        }
      }
      const next = Math.max(0, speed - friction * dt);
      body.vel.x *= next / speed;
      body.vel.z *= next / speed;
    }
    if (body.ground && body.ground.topA !== body.ground.topB) {
      const slope = slopeOf(body.ground);
      body.vel.x -= slope.x * s.slopeAccel * dt;
      body.vel.z -= slope.z * s.slopeAccel * dt;
    }

    body.move(dt);
    speed = body.speed;
    if (!body.grounded) {
      this.coyote = T.jump.coyoteTime;
      this.jumpCuttable = false;
      this.enter('air');
      return;
    }
    const released = !input.slideHeld && this.stateTime > s.minTime;
    if (released || speed < s.endSpeed) {
      this.enter('ground');
      if (!input.slideHeld && body.tryStand()) this.crouching = false;
    }
  }

  // ---------------------------------------------------------------------- air

  private stepAir(dt: number, input: PlayerInput): void {
    const { body, parkour } = this;
    const { vel } = body;
    this.airTime += dt;
    if (body.height !== T.body.standHeight && body.tryStand()) this.crouching = false;

    if (this.jumpBuffer > 0) {
      if (this.coyote > 0 && this.jumpFromGround('ground')) return;
      if (this.wallCoyote > 0 && this.lastWall) {
        this.jumpOffWall(this.lastWall, input);
        return;
      }
    }
    if (this.zipLock <= 0 && parkour.tryZipline()) {
      this.beginZip();
      return;
    }
    if (this.vaultBuffer > 0 && this.beginVault(input)) return;

    const wish = this.wish(input);
    if (wish.length > 0.3 && input.forward > 0) {
      if (parkour.tryMantle(wish.x / wish.length, wish.z / wish.length)) {
        body.height = T.body.standHeight;
        this.enter('mantle');
        this.events.push({ type: 'mantle', size: parkour.move?.size ?? 1 });
        return;
      }
      if (this.wallLock <= 0 && this.airTime > 0.05 && !input.slideHeld && this.clearOfGround() && parkour.tryWallRun()) {
        this.enter('wall');
        this.gainMomentum(T.momentum.wallRun);
        this.events.push({ type: 'wall', side: parkour.wall?.side ?? 1 });
        return;
      }
    }

    const a = T.air;
    let gravity: number = vel.y > 0 ? a.gravityRise : a.gravityFall;
    if (vel.y > 0 && this.jumpCuttable && !input.jumpHeld) gravity = a.gravityCut;
    vel.y = Math.max(-a.terminalSpeed, vel.y - gravity * dt);

    if (wish.length > 0.05) {
      // Air control bends the flight path but cannot push past the speed the
      // runner took off with.
      const limit = Math.max(body.speed, a.controlMaxSpeed);
      vel.x += wish.x * a.control * dt;
      vel.z += wish.z * a.control * dt;
      const now = body.speed;
      if (now > limit) {
        vel.x *= limit / now;
        vel.z *= limit / now;
      }
    }

    const { impact } = body.move(dt);
    if (body.grounded) this.land(impact);
  }

  private clearOfGround(): boolean {
    const { pos, world } = this.body;
    const below = world.support(pos.x, pos.z, T.body.radius * 0.8, pos.y + 0.1);
    return !below || pos.y - below.y > 0.4;
  }

  private land(impact: number): void {
    const { body, parkour } = this;
    const l = T.landing;
    parkour.refreshWalls();
    this.lastWall = null;
    if (impact >= l.fatalSpeed) {
      this.enter('ground');
      this.events.push({ type: 'crash', impact });
      return;
    }
    const intoSlide = this.slideQueued && body.speed >= T.slide.minEntrySpeed;
    const hardness = Math.max(0, Math.min(1, (impact - l.softSpeed) / (l.hardSpeed - l.softSpeed)));
    // Sliding out of a drop spreads the impact, so it costs far less speed.
    const loss = hardness * l.hardLoss * (intoSlide ? 0.2 : 1);
    body.vel.x *= 1 - loss;
    body.vel.z *= 1 - loss;
    if (hardness > 0.5 && !intoSlide) this.gainMomentum(T.momentum.hardLanding * hardness);
    this.events.push({ type: 'land', impact, surface: body.ground?.surface ?? 'roof', intoSlide });
    this.enter('ground');
    if (intoSlide) this.startSlide();
  }

  // --------------------------------------------------------------- wall runs

  private stepWall(dt: number, input: PlayerInput): void {
    const { body, parkour } = this;
    const wall = parkour.wall;
    if (!wall) {
      this.enter('air');
      return;
    }
    if (this.jumpBuffer > 0) {
      this.jumpOffWall(wall, input);
      return;
    }
    const letGo = input.forward <= 0 || input.slidePressed;
    if (letGo || !parkour.stepWallRun(dt, this.momentum)) {
      this.dropFromWall(wall);
      return;
    }
    const { impact } = body.move(dt);
    this.advanceStride(dt * 1.1, true);
    if (body.grounded) {
      parkour.wall = null;
      this.land(impact);
    }
  }

  private dropFromWall(wall: WallRunState): void {
    this.lastWall = wall;
    this.wallCoyote = T.wallRun.coyoteTime;
    this.parkour.wall = null;
    this.jumpCuttable = false;
    this.enter('air');
  }

  private jumpOffWall(wall: WallRunState, input: PlayerInput): void {
    this.parkour.jumpFromWall(wall, -Math.sin(input.yaw), -Math.cos(input.yaw));
    this.lastWall = null;
    this.wallLock = 0.22;
    this.jumpCuttable = false;
    this.afterJump('wall');
  }

  // ----------------------------------------------------------- scripted moves

  /** Vaults along the direction of travel, or where the runner looks when slow. */
  private vaultDirection(input: PlayerInput): { x: number; z: number } {
    const { vel, speed } = this.body;
    if (speed > 2.5) return { x: vel.x / speed, z: vel.z / speed };
    return { x: -Math.sin(input.yaw), z: -Math.cos(input.yaw) };
  }

  private beginVault(input: PlayerInput): boolean {
    const { body, parkour } = this;
    if (this.zipLock <= 0 && parkour.tryZipline(TUNING.zip.grabRadius * 1.4)) {
      this.vaultBuffer = 0;
      this.beginZip();
      return true;
    }
    const dir = this.vaultDirection(input);
    if (!parkour.tryVault(dir.x, dir.z)) return false;
    const move = parkour.move;
    this.vaultBuffer = 0;
    body.grounded = false;
    body.ground = null;
    body.height = T.body.standHeight;
    this.crouching = false;
    if (move?.kind === 'mantle') {
      this.enter('mantle');
      this.events.push({ type: 'mantle', size: move.size });
    } else {
      this.enter('vault');
      this.gainMomentum(T.momentum.vault);
      this.events.push({ type: 'vault', size: move?.size ?? 1 });
    }
    return true;
  }

  /** True when pressing the vault key right now would do something. */
  canVault(input: PlayerInput): boolean {
    if (this.state !== 'ground' && this.state !== 'air' && this.state !== 'slide') return false;
    const dir = this.vaultDirection(input);
    return this.parkour.findVault(dir.x, dir.z) !== null;
  }

  private stepScripted(dt: number, input: PlayerInput): void {
    const { body, parkour } = this;
    const mantling = this.state === 'mantle';
    if (!parkour.stepMove(dt)) return;
    // Climbed into a low space: stay crouched.
    if (!body.fits(T.body.standHeight)) {
      body.height = T.body.crouchHeight;
      this.crouching = true;
    }
    if (mantling) {
      body.grounded = true;
      body.move(0);
      // Without forward input there is no reason to run on from the edge.
      if (input.forward <= 0) body.vel.x = body.vel.z = 0;
      parkour.refreshWalls();
      this.enter(body.grounded ? 'ground' : 'air');
    } else {
      body.grounded = false;
      this.jumpCuttable = false;
      this.enter('air');
      // A jump pressed during the vault fires as the feet come down.
      this.coyote = 0.05;
    }
  }

  private beginZip(): void {
    const { body } = this;
    body.grounded = false;
    body.ground = null;
    body.height = T.body.standHeight;
    this.crouching = false;
    this.parkour.wall = null;
    this.gainMomentum(T.momentum.zip);
    this.enter('zip');
    this.events.push({ type: 'zip' });
  }

  private stepZip(dt: number): void {
    const { parkour } = this;
    const riding = parkour.stepZipline(dt);
    const letGo = this.jumpBuffer > 0 && this.stateTime > 0.35;
    if (riding && !letGo) return;
    parkour.leaveZipline();
    parkour.refreshWalls();
    this.jumpBuffer = 0;
    this.zipLock = 0.8;
    this.jumpCuttable = false;
    this.enter('air');
    this.events.push({ type: 'zipEnd' });
  }
}
