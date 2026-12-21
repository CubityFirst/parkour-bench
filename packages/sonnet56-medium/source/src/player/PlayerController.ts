/**
 * Movement state machine. Runs on the fixed timestep and only reads an InputState,
 * so the same code drives the real game and the headless course test.
 */
import type { LevelData } from '../world/Level';
import { TUNE, PlayerBody, moveBody } from './PlayerPhysics';
import { findMantle, findVault, findWall, findZip, type Traversal, type WallContact } from './ParkourSystem';

export interface InputState {
  forward: number;
  right: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  crouchHeld: boolean;
  crouchPressed: boolean;
  actionPressed: boolean;
  yaw: number;
}

export type MoveState = 'run' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zip';

export type PlayerEvent =
  | { type: 'jump' | 'walljump' | 'wallrun' | 'slide' | 'vault' | 'mantle' | 'zip' | 'zipend' | 'spring' }
  | { type: 'land'; speed: number };

export class PlayerController {
  readonly body = new PlayerBody();
  state: MoveState = 'air';
  /** -1 wall on the left, +1 wall on the right. */
  wallSide = 0;
  stateTime = 0;
  events: PlayerEvent[] = [];
  traversal: Traversal | null = null;
  zipIndex = -1;

  private zipT = 0;
  private zipSpeed = 0;
  private zipOffset = { x: 0, y: 0, z: 0 };
  private zipCooldown = 0;
  private coyote = 0;
  private buffer = 0;
  private vaultBuffer = 0;
  private crouchBuffer = 0;
  private jumpCuttable = false;
  private wall: WallContact | null = null;
  private lastWallKey = '';
  private wallDir = { x: 0, z: 0 };
  private wallSpeed = 0;
  private wallCoyote = 0;
  private airTime = 0;

  constructor(private level: LevelData) {}

  reset(x: number, y: number, z: number): void {
    const b = this.body;
    b.pos = { x, y, z };
    b.vel = { x: 0, y: 0, z: 0 };
    b.height = TUNE.standHeight;
    b.grounded = true;
    this.state = 'run';
    this.stateTime = 0;
    this.traversal = null;
    this.wall = null;
    this.lastWallKey = '';
    this.wallSide = 0;
    this.zipIndex = -1;
    this.coyote = this.buffer = this.vaultBuffer = this.crouchBuffer = 0;
    this.zipCooldown = this.wallCoyote = this.airTime = 0;
    this.events = [];
  }

  private setState(state: MoveState): void {
    if (this.state !== state) this.stateTime = 0;
    this.state = state;
  }

  update(input: InputState, dt: number): void {
    const b = this.body;
    this.stateTime += dt;
    this.buffer = input.jumpPressed ? TUNE.jumpBuffer : Math.max(0, this.buffer - dt);
    this.vaultBuffer = input.actionPressed ? 0.25 : Math.max(0, this.vaultBuffer - dt);
    this.crouchBuffer = input.crouchPressed ? 0.3 : Math.max(0, this.crouchBuffer - dt);
    this.coyote = b.grounded ? TUNE.coyoteTime : Math.max(0, this.coyote - dt);
    this.airTime = b.grounded ? 0 : this.airTime + dt;
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);

    if (this.state === 'vault' || this.state === 'mantle') return this.updateTraversal();
    if (this.state === 'zip') return this.updateZip(input, dt);

    const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
    const fx = -sin, fz = -cos;
    let wx = fx * input.forward + cos * input.right;
    let wz = fz * input.forward - sin * input.right;
    const wl = Math.hypot(wx, wz);
    if (wl > 0) { wx /= wl; wz /= wl; }

    if (this.tryZip()) return;
    if (this.vaultBuffer > 0 && this.state !== 'wallrun' && this.tryVault(fx, fz)) return;

    if (this.state === 'wallrun') this.updateWallRun(input, dt);
    else if (this.state === 'slide') this.updateSlide(input, wx, wz, dt);
    else if (b.grounded) this.updateGround(input, wx, wz, dt);
    else this.updateAir(input, wx, wz, dt);

    this.handleJump(fx, fz);

    const wasGrounded = b.grounded;
    const speedBefore = b.horizontalSpeed;
    const move = moveBody(this.level.world, b, dt);

    if (b.grounded && !wasGrounded) this.land(input, move.landedSpeed, speedBefore);
    else if (!b.grounded && this.state === 'run') this.setState('air');
    else if (b.grounded && this.state === 'air') this.setState('run');

    this.trySpring();

    if (!b.grounded && this.state !== 'wallrun') {
      // Ledge grab: only while actively heading into the edge.
      const pushing = input.forward > 0 || input.jumpHeld;
      if (pushing && b.vel.y < 4 && this.tryMantle(wl > 0 ? wx : fx, wl > 0 ? wz : fz)) return;
      this.tryWallRun(input);
    }
  }

  private updateGround(input: InputState, wx: number, wz: number, dt: number): void {
    const b = this.body;
    this.lastWallKey = '';
    this.setState('run');
    const crouched = b.height < TUNE.standHeight;

    if ((input.crouchPressed || this.crouchBuffer > 0) && input.crouchHeld && b.horizontalSpeed >= TUNE.slideMinStart) {
      this.startSlide();
      return;
    }
    if (input.crouchHeld) b.height = TUNE.slideHeight;
    else if (crouched && this.level.world.isFree(b.pos.x, b.pos.y, b.pos.z, TUNE.halfWidth, TUNE.standHeight)) {
      b.height = TUNE.standHeight;
    }

    const low = b.height < TUNE.standHeight;
    const target = low ? 3.2 : input.sprint && input.forward > 0 ? TUNE.sprintSpeed : TUNE.walkSpeed;
    let speed = b.horizontalSpeed;

    if (wx === 0 && wz === 0) {
      b.setHorizontalSpeed(Math.max(0, speed - TUNE.stopDecel * dt));
      if (b.horizontalSpeed < 0.05) b.vel.x = b.vel.z = 0;
    } else if (speed < 0.5 || (b.vel.x * wx + b.vel.z * wz) / speed < -0.2) {
      // Standing start or reversing: accelerate straight along the wish direction.
      b.vel.x += wx * TUNE.groundAccel * dt;
      b.vel.z += wz * TUNE.groundAccel * dt;
      if (b.horizontalSpeed > target) b.setHorizontalSpeed(target);
    } else {
      const k = 1 - Math.exp(-TUNE.turnRate * dt);
      let dx = b.vel.x / speed, dz = b.vel.z / speed;
      dx += (wx - dx) * k;
      dz += (wz - dz) * k;
      const dl = Math.hypot(dx, dz) || 1;
      if (speed < target) {
        const accel = speed < TUNE.walkSpeed ? TUNE.groundAccel : TUNE.sprintAccel;
        speed = Math.min(target, speed + accel * dt);
      } else {
        speed = Math.max(target, speed - TUNE.overspeedDecel * dt);
      }
      b.vel.x = (dx / dl) * speed;
      b.vel.z = (dz / dl) * speed;
    }
    b.vel.y = -1;
  }

  private startSlide(): void {
    const b = this.body;
    b.height = TUNE.slideHeight;
    const speed = b.horizontalSpeed;
    b.setHorizontalSpeed(Math.max(speed, Math.min(TUNE.slideMaxSpeed, speed + TUNE.slideBoost)));
    this.crouchBuffer = 0;
    this.setState('slide');
    this.events.push({ type: 'slide' });
  }

  private updateSlide(input: InputState, wx: number, wz: number, dt: number): void {
    const b = this.body;
    const world = this.level.world;
    const canStand = world.isFree(b.pos.x, b.pos.y, b.pos.z, TUNE.halfWidth, TUNE.standHeight);
    let speed = b.horizontalSpeed;
    speed = Math.max(0, speed - TUNE.slideFriction * dt);
    // Keep a crawl going under obstacles so a slide can never strand the player.
    if (!canStand) speed = Math.max(speed, 3.2);
    if (speed > 0.01) {
      let dx = b.vel.x, dz = b.vel.z;
      const l = Math.hypot(dx, dz) || 1;
      dx = dx / l + wx * dt * 1.2;
      dz = dz / l + wz * dt * 1.2;
      const nl = Math.hypot(dx, dz) || 1;
      b.vel.x = (dx / nl) * speed;
      b.vel.z = (dz / nl) * speed;
    }
    b.vel.y = -1;
    const done = speed < 3 || (!input.crouchHeld && this.stateTime > 0.35);
    if (!b.grounded) this.setState('air');
    else if (done && canStand) {
      if (!input.crouchHeld) b.height = TUNE.standHeight;
      this.setState('run');
    }
  }

  private updateAir(input: InputState, wx: number, wz: number, dt: number): void {
    const b = this.body;
    this.setState('air');
    if (b.height < TUNE.standHeight && !input.crouchHeld &&
      this.level.world.isFree(b.pos.x, b.pos.y, b.pos.z, TUNE.halfWidth, TUNE.standHeight)) {
      b.height = TUNE.standHeight;
    }
    if (wx !== 0 || wz !== 0) {
      // Limited air control: steer freely but never gain speed past the cap.
      const limit = Math.max(b.horizontalSpeed, TUNE.airMaxSpeed);
      b.vel.x += wx * TUNE.airAccel * dt;
      b.vel.z += wz * TUNE.airAccel * dt;
      if (b.horizontalSpeed > limit) b.setHorizontalSpeed(limit);
    }
    const cut = this.jumpCuttable && b.vel.y > 0 && !input.jumpHeld;
    b.vel.y = Math.max(-TUNE.terminalSpeed, b.vel.y - TUNE.gravity * (cut ? TUNE.jumpCutGravity : 1) * dt);
  }

  private handleJump(fx: number, fz: number): void {
    if (this.buffer <= 0) return;
    const b = this.body;
    if (this.state === 'wallrun' || this.wallCoyote > 0) {
      if (this.wall) this.wallJump(fx, fz);
      return;
    }
    if (this.coyote <= 0) return;
    if (b.height < TUNE.standHeight) {
      if (!this.level.world.isFree(b.pos.x, b.pos.y, b.pos.z, TUNE.halfWidth, TUNE.standHeight)) return;
      b.height = TUNE.standHeight;
    }
    b.vel.y = TUNE.jumpSpeed;
    b.grounded = false;
    this.jumpCuttable = true;
    this.coyote = this.buffer = 0;
    this.setState('air');
    this.events.push({ type: 'jump' });
  }

  private wallJump(fx: number, fz: number): void {
    const b = this.body;
    const wall = this.wall!;
    let ax = this.wallDir.x, az = this.wallDir.z;
    // Looking away from the wall redirects the jump towards the view.
    if (fx * wall.nx + fz * wall.nz > 0.35) { ax = fx; az = fz; }
    const speed = Math.max(this.wallSpeed, 8);
    b.vel.x = ax * speed + wall.nx * TUNE.wallJumpOut;
    b.vel.z = az * speed + wall.nz * TUNE.wallJumpOut;
    b.vel.y = TUNE.wallJumpUp;
    this.jumpCuttable = false;
    this.buffer = this.wallCoyote = 0;
    this.wallSide = 0;
    this.setState('air');
    this.events.push({ type: 'walljump' });
  }

  private tryWallRun(input: InputState): void {
    const b = this.body;
    if (input.forward <= 0 || input.crouchHeld || this.airTime < 0.08 || b.vel.y < -10) return;
    const wall = findWall(this.level.world, b);
    if (!wall || wall.key === this.lastWallKey) return;
    const tx = Math.abs(wall.nz), tz = Math.abs(wall.nx);
    const along = b.vel.x * tx + b.vel.z * tz;
    const away = b.vel.x * wall.nx + b.vel.z * wall.nz;
    if (Math.abs(along) < TUNE.wallRunMinSpeed || away > 2.5) return;
    this.wall = wall;
    this.lastWallKey = wall.key;
    this.wallDir = { x: tx * Math.sign(along), z: tz * Math.sign(along) };
    this.wallSpeed = Math.min(11, Math.max(TUNE.wallRunSpeed, Math.abs(along)));
    b.vel.y = Math.min(3, Math.max(b.vel.y, 2.2));
    // Right-hand vector of the travel direction is (-dz, dx).
    this.wallSide = -this.wallDir.z * -wall.nx + this.wallDir.x * -wall.nz > 0 ? 1 : -1;
    this.buffer = 0;
    this.setState('wallrun');
    this.events.push({ type: 'wallrun' });
  }

  private updateWallRun(input: InputState, dt: number): void {
    const b = this.body;
    const contact = findWall(this.level.world, b, 0.7);
    if (!contact || contact.key !== this.wall!.key || input.forward <= 0 || input.crouchPressed ||
      this.stateTime > TUNE.wallRunMaxTime || b.grounded) {
      this.wallCoyote = 0.16;
      this.wallSide = 0;
      this.jumpCuttable = false;
      this.setState('air');
      return;
    }
    // Ease in flush against the face.
    const wall = this.wall!;
    const gap = wall.nx !== 0
      ? (b.pos.x - wall.face) * wall.nx - TUNE.halfWidth
      : (b.pos.z - wall.face) * wall.nz - TUNE.halfWidth;
    const pull = Math.max(0, gap - 0.005) * 12;
    b.vel.x = this.wallDir.x * this.wallSpeed - wall.nx * pull;
    b.vel.z = this.wallDir.z * this.wallSpeed - wall.nz * pull;
    b.vel.y -= TUNE.wallRunGravity * dt;
  }

  private land(input: InputState, fallSpeed: number, speedBefore: number): void {
    const b = this.body;
    this.events.push({ type: 'land', speed: fallSpeed });
    this.wallSide = 0;
    this.lastWallKey = '';
    if (input.crouchHeld && speedBefore >= TUNE.slideMinStart) {
      this.startSlide();
      return;
    }
    // Hard landings cost momentum unless rolled into a slide.
    if (fallSpeed > 14) b.setHorizontalSpeed(b.horizontalSpeed * 0.65);
    this.setState('run');
  }

  private tryVault(fx: number, fz: number): boolean {
    const plan = findVault(this.level.world, this.body, fx, fz);
    if (!plan) return false;
    this.beginTraversal('vault', plan);
    return true;
  }

  private tryMantle(dx: number, dz: number): boolean {
    const plan = findMantle(this.level.world, this.body, dx, dz);
    if (!plan) return false;
    this.beginTraversal('mantle', plan);
    return true;
  }

  private beginTraversal(kind: 'vault' | 'mantle', plan: Traversal): void {
    this.traversal = plan;
    this.vaultBuffer = this.buffer = 0;
    this.body.height = TUNE.slideHeight;
    this.body.grounded = false;
    this.wallSide = 0;
    this.setState(kind);
    this.events.push({ type: kind });
  }

  private updateTraversal(): void {
    const b = this.body;
    const tr = this.traversal!;
    const t = Math.min(1, this.stateTime / tr.duration);
    if (this.state === 'vault') {
      // Rise onto the obstacle, ride across, drop off the far side.
      b.pos.x = tr.from.x + (tr.to.x - tr.from.x) * t;
      b.pos.z = tr.from.z + (tr.to.z - tr.from.z) * t;
      const rise = Math.min(1, t / 0.3), fall = Math.max(0, (t - 0.7) / 0.3);
      b.pos.y = tr.from.y + (tr.via.y - tr.from.y) * (1 - (1 - rise) * (1 - rise)) -
        (tr.via.y - tr.to.y) * fall * fall;
    } else {
      // Pull up first, then swing over the edge.
      if (t < 0.6) {
        const k = t / 0.6;
        b.pos.y = tr.from.y + (tr.via.y - tr.from.y) * (1 - (1 - k) * (1 - k));
      } else {
        const k = (t - 0.6) / 0.4;
        b.pos.x = tr.via.x + (tr.to.x - tr.via.x) * k;
        b.pos.y = tr.via.y;
        b.pos.z = tr.via.z + (tr.to.z - tr.via.z) * k;
      }
    }
    b.vel.x = tr.dirX * tr.exitSpeed;
    b.vel.z = tr.dirZ * tr.exitSpeed;
    b.vel.y = 0;
    if (t >= 1) {
      b.pos = { ...tr.to };
      if (this.level.world.isFree(b.pos.x, b.pos.y, b.pos.z, TUNE.halfWidth, TUNE.standHeight)) {
        b.height = TUNE.standHeight;
      }
      b.grounded = !this.level.world.isFree(b.pos.x, b.pos.y - 0.05, b.pos.z, TUNE.halfWidth, b.height);
      this.coyote = TUNE.coyoteTime;
      this.traversal = null;
      this.setState(b.grounded ? 'run' : 'air');
    }
  }

  private tryZip(): boolean {
    if (this.zipCooldown > 0) return false;
    const found = findZip(this.level.zips, this.body);
    if (!found) return false;
    const b = this.body;
    const { a, b: end } = this.level.zips[found.index];
    this.zipIndex = found.index;
    this.zipT = found.t;
    this.zipSpeed = Math.max(6, b.horizontalSpeed);
    this.zipOffset = {
      x: b.pos.x - (a.x + (end.x - a.x) * found.t),
      y: b.pos.y - (a.y + (end.y - a.y) * found.t - TUNE.hangHeight),
      z: b.pos.z - (a.z + (end.z - a.z) * found.t),
    };
    b.height = TUNE.standHeight;
    b.grounded = false;
    this.wallSide = 0;
    this.buffer = 0;
    this.setState('zip');
    this.events.push({ type: 'zip' });
    return true;
  }

  private updateZip(input: InputState, dt: number): void {
    const b = this.body;
    const { a, b: end } = this.level.zips[this.zipIndex];
    const dx = end.x - a.x, dy = end.y - a.y, dz = end.z - a.z;
    const len = Math.hypot(dx, dy, dz);
    this.zipSpeed = Math.min(TUNE.zipMaxSpeed, this.zipSpeed + 8 * dt);
    this.zipT = Math.min(1, this.zipT + (this.zipSpeed * dt) / len);
    const blend = Math.max(0, 1 - this.stateTime / 0.25);
    b.pos.x = a.x + dx * this.zipT + this.zipOffset.x * blend;
    b.pos.y = a.y + dy * this.zipT - TUNE.hangHeight + this.zipOffset.y * blend;
    b.pos.z = a.z + dz * this.zipT + this.zipOffset.z * blend;
    b.vel.x = (dx / len) * this.zipSpeed;
    b.vel.y = (dy / len) * this.zipSpeed;
    b.vel.z = (dz / len) * this.zipSpeed;

    const jump = input.jumpPressed;
    if (this.zipT >= 1 || (this.stateTime > 0.3 && (jump || input.crouchPressed))) {
      if (jump) b.vel.y = 5.5;
      this.zipCooldown = 0.8;
      this.zipIndex = -1;
      this.jumpCuttable = false;
      this.buffer = 0;
      this.setState('air');
      this.events.push({ type: 'zipend' });
    }
  }

  private trySpring(): void {
    const b = this.body;
    if (!b.grounded || b.horizontalSpeed < 4) return;
    for (const s of this.level.springs) {
      if (b.pos.x < s.minX || b.pos.x > s.maxX || b.pos.z < s.minZ || b.pos.z > s.maxZ) continue;
      if (Math.abs(b.pos.y - s.y) > 0.3) continue;
      b.vel.y = s.power;
      if (b.horizontalSpeed < TUNE.sprintSpeed) b.setHorizontalSpeed(TUNE.sprintSpeed);
      b.height = TUNE.standHeight;
      b.grounded = false;
      this.jumpCuttable = false;
      this.coyote = this.buffer = 0;
      this.setState('air');
      this.events.push({ type: 'spring' });
      return;
    }
  }
}
