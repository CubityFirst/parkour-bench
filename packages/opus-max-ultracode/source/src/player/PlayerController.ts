/**
 * The player's movement state machine.
 *
 *   ground ──jump──▶ air ──touch wall while running──▶ wallrun ──jump──▶ air (wall jump)
 *     │  ▲            │ ▲                                   │
 *     │  └──land──────┘ └──────────── wall ends / timeout ──┘
 *     ├──slide key at speed──▶ slide ──jump──▶ air
 *     ├──E at a low obstacle──▶ vault (scripted) ──▶ ground / air
 *     └──E at a chest-high ledge / airborne into a ledge──▶ mantle (scripted) ──▶ ground
 *
 * step() runs at a fixed rate. Inputs arrive as an InputFrame (one per step); one-shot
 * presses are buffered for a few frames so slightly early presses still count.
 * Gameplay events (jump, land, footstep, ...) are queued in `events` for the camera,
 * audio and body animation; the owner drains the queue once per rendered frame.
 */
import * as THREE from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';
import {
  copyWallInfo,
  createLedgeInfo,
  createVaultInfo,
  createWallInfo,
  findLedge,
  findRunnableWall,
  findVault,
  pathClear,
  TraversalMove,
  Zipline,
  type LedgeInfo,
  type VaultInfo,
} from './ParkourSystem';
import { fitsAt, KinematicBody, moveBody, resolvePenetration, TUNING as T } from './PlayerPhysics';

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

/** Input sampled for one physics step. */
export interface InputFrame {
  /** Strafe axis, -1 (left) … +1 (right). */
  moveX: number;
  /** Forward axis, -1 (back) … +1 (forward). */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  /** Edge: jump key went down since the previous step. */
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  /** View yaw (rad, 0 = facing -Z) and pitch (rad). */
  yaw: number;
  pitch: number;
}

export function createInputFrame(): InputFrame {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    slidePressed: false,
    vaultPressed: false,
    yaw: 0,
    pitch: 0,
  };
}

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number; hard: boolean }
  | { type: 'footstep'; speed: number }
  | { type: 'wallstep' }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: -1 | 1 }
  | { type: 'wallRunEnd' }
  | { type: 'wallJump' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'zipStart' }
  | { type: 'zipEnd'; jumped: boolean }
  | { type: 'stepUp'; height: number };

export class PlayerController {
  readonly body = new KinematicBody();
  state: MoveState = 'air';
  /** Seconds in the current state. */
  stateTime = 0;
  /** Simulation clock (s). */
  time = 0;
  readonly events: PlayerEvent[] = [];

  /** Walking crouched (slide ended under something, or slide key held at low speed). */
  crouched = false;
  sprinting = false;
  /** Running cycle: advances by PI per footstep. */
  stridePhase = 0;
  /** -1 / +1 while wall-running on a left / right wall. */
  wallSide: -1 | 0 | 1 = 0;
  /** Feet height of the last solid ground (for fall-respawn). */
  lastGroundY = 0;

  readonly move = new TraversalMove();
  readonly wall = createWallInfo();
  /** Cables the runner can ride (set from the level). */
  ziplines: Zipline[] = [];
  /** The cable being ridden (state 'zipline'). */
  zip: Zipline | null = null;
  /** Distance along the ridden cable (m) and speed along it (m/s). */
  zipS = 0;
  zipSpeed = 0;

  private coyote = 0;
  private jumpBuffer = 0;
  /** The current airborne phase began with a jump (ground, wall or zipline let-go). */
  private jumpedThisAir = false;
  /** Time since the feet last stood on solid ground (s). */
  private sinceGrounded = 0;
  private slideBuffer = 0;
  private vaultBuffer = 0;
  /** Rising from a jump: releasing the key cuts the jump short. */
  private jumpCut = false;
  private stumble = 0;
  private slideSpeed = 0;
  private lastSlideEnd = -10;
  private wallSpeed = 0;
  private wallCooldown = 0;
  private wallCoyote = 0;
  private wallRelease = 0;
  private wallRunsThisAir = 0;
  private readonly lockedWalls = new Set<string>();
  private readonly lastWall = createWallInfo();
  private readonly probeWall = createWallInfo();
  private readonly ledge: LedgeInfo = createLedgeInfo();
  private readonly vaultInfo: VaultInfo = createVaultInfo();
  private queuedJump = false;
  private zipCooldown = 0;
  /** Let go of a zipline on purpose: no re-grab until the runner is back on their feet. */
  private zipRegrabBlocked = false;
  private readonly zipOffset = new THREE.Vector3();
  private moveStartY = 0;
  private readonly prevPos = new THREE.Vector3();
  /** Horizontal velocity at the start of the step, before any wall contact zeroed part of it. */
  private stepStartVx = 0;
  private stepStartVz = 0;

  // Per-step derived input.
  private wishX = 0;
  private wishZ = 0;
  private wishLen = 0;
  private fwdX = 0;
  private fwdZ = -1;

  constructor(private readonly world: CollisionWorld) {}

  /** Registers the level's ziplines ([start, end] pairs, start = high end). */
  setZiplines(lines: ReadonlyArray<{ start: readonly [number, number, number]; end: readonly [number, number, number] }>): void {
    this.ziplines = lines.map((l) => new Zipline(l.start, l.end));
  }

  /** Teleports the player and clears every movement state (respawn / restart). */
  reset(x: number, y: number, z: number): void {
    const b = this.body;
    b.pos.set(x, y + 0.02, z);
    b.vel.set(0, 0, 0);
    b.height = T.standHeight;
    b.grounded = false;
    this.state = 'air';
    this.stateTime = 0;
    this.events.length = 0;
    this.crouched = false;
    this.sprinting = false;
    this.stridePhase = 0;
    this.wallSide = 0;
    this.lastGroundY = y;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpedThisAir = false;
    this.sinceGrounded = 0;
    this.slideBuffer = 0;
    this.vaultBuffer = 0;
    this.jumpCut = false;
    this.stumble = 0;
    this.slideSpeed = 0;
    this.lastSlideEnd = -10;
    this.wallSpeed = 0;
    this.wallCooldown = 0;
    this.wallCoyote = 0;
    this.wallRelease = 0;
    this.wallRunsThisAir = 0;
    this.lockedWalls.clear();
    this.queuedJump = false;
    this.zip = null;
    this.zipS = 0;
    this.zipSpeed = 0;
    this.zipCooldown = 0;
    this.zipRegrabBlocked = false;
    this.zipOffset.set(0, 0, 0);
    this.stepStartVx = 0;
    this.stepStartVz = 0;
    resolvePenetration(this.world, b);
  }

  /** Camera eye height above the feet wanted for the current state. */
  eyeHeightTarget(): number {
    switch (this.state) {
      case 'slide':
        return T.eyeSlide;
      case 'vault':
        // Tuck: the head rises only a fraction of what the feet do.
        return T.eyeStand - Math.max(0, this.body.pos.y - this.moveStartY) * 0.72;
      case 'mantle':
        return T.eyeStand - 0.3 * Math.sin(Math.PI * this.move.progress);
      default:
        return this.crouched || this.body.height < T.standHeight - 0.01 ? T.eyeCrouch : T.eyeStand;
    }
  }

  /** 0–1 progress of a scripted move (vault / mantle), else 0. */
  moveProgress(): number {
    return this.state === 'vault' || this.state === 'mantle' ? this.move.progress : 0;
  }

  step(input: InputFrame, dt: number): void {
    this.time += dt;
    this.stateTime += dt;

    // Input buffers: a press stays "live" for a short window.
    this.jumpBuffer = input.jumpPressed ? T.jumpBufferTime : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = input.slidePressed ? T.slideBufferTime : Math.max(0, this.slideBuffer - dt);
    this.vaultBuffer = input.vaultPressed ? T.vaultBufferTime : Math.max(0, this.vaultBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.stumble = Math.max(0, this.stumble - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);

    // World-space wish direction from WASD and yaw. Facing = (-sin yaw, -cos yaw).
    const sy = Math.sin(input.yaw);
    const cy = Math.cos(input.yaw);
    this.fwdX = -sy;
    this.fwdZ = -cy;
    let wx = this.fwdX * input.moveZ + cy * input.moveX;
    let wz = this.fwdZ * input.moveZ - sy * input.moveX;
    const wl = Math.hypot(wx, wz);
    if (wl > 1e-4) {
      wx /= wl;
      wz /= wl;
    }
    this.wishX = wx;
    this.wishZ = wz;
    this.wishLen = Math.min(1, wl);

    const b = this.body;
    this.prevPos.copy(b.pos);
    this.stepStartVx = b.vel.x;
    this.stepStartVz = b.vel.z;
    this.sinceGrounded = b.grounded ? 0 : this.sinceGrounded + dt;

    switch (this.state) {
      case 'ground':
        this.updateGround(input, dt);
        break;
      case 'air':
        this.updateAir(input, dt);
        break;
      case 'slide':
        this.updateSlide(input, dt);
        break;
      case 'wallrun':
        this.updateWallRun(input, dt);
        break;
      case 'vault':
      case 'mantle':
        this.updateTraversal(input, dt);
        break;
      case 'zipline':
        this.updateZipline(dt);
        break;
    }

    const speed = b.speedH();
    this.sprinting = input.sprint && input.moveZ > 0.1 && speed > T.runSpeed * 0.92 && this.state === 'ground';
    this.updateStride(speed, dt);
  }

  /* -------------------------------------------------------------------- */
  /* States                                                               */
  /* -------------------------------------------------------------------- */

  private setState(s: MoveState): void {
    this.state = s;
    this.stateTime = 0;
  }

  private canStand(): boolean {
    const p = this.body.pos;
    return fitsAt(this.world, p.x, p.y, p.z, this.body.radius, T.standHeight);
  }

  private updateGround(input: InputFrame, dt: number): void {
    const b = this.body;

    // Vault / climb (E), checked first so a buffered press fires as soon as it is in range.
    if (this.vaultBuffer > 0 && this.tryVaultOrClimb(true)) return;
    // E under a zipline: hop up and grab it.
    if (this.vaultBuffer > 0 && this.zipWithin(1.4)) {
      this.vaultBuffer = 0;
      this.doJump();
      this.updateAir(input, dt);
      return;
    }

    if (this.jumpBuffer > 0 && (!this.crouched || this.canStand())) {
      this.doJump();
      this.updateAir(input, dt);
      return;
    }

    const speed = b.speedH();
    if (this.slideBuffer > 0 && speed >= T.slideMinStartSpeed) {
      this.startSlide(true);
      this.updateSlide(input, dt);
      return;
    }

    // Crouch-walk: slide key held while slow, or no headroom to stand.
    if (input.slideHeld && speed < T.slideMinStartSpeed && !this.crouched) {
      this.crouched = true;
      b.height = T.crouchHeight;
    } else if (this.crouched && !input.slideHeld && this.canStand()) {
      this.crouched = false;
      b.height = T.standHeight;
    }

    this.groundMove(input, dt);
    b.vel.y -= T.gravity * dt;
    moveBody(this.world, b, dt, 'ground');
    if (b.steppedUp > 0.01) this.events.push({ type: 'stepUp', height: b.steppedUp });

    if (!b.grounded) {
      // Ran off an edge: coyote time keeps the jump available briefly.
      this.coyote = T.coyoteTime;
      this.jumpCut = false;
      this.setState('air');
    } else {
      this.lastGroundY = b.pos.y;
    }
  }

  private groundMove(input: InputFrame, dt: number): void {
    const v = this.body.vel;
    const speed = Math.hypot(v.x, v.z);
    if (this.wishLen > 0.01) {
      let target = this.crouched
        ? T.crouchSpeed
        : input.sprint && input.moveZ > 0.1
          ? T.sprintSpeed
          : T.runSpeed;
      if (input.moveZ < -0.1) target *= T.backwardScale;
      if (this.stumble > 0) target *= 0.6;
      target *= this.wishLen;
      // Momentum: faster than the target but still pushing the same way -> bleed off gently.
      let eff = target;
      if (speed > target && speed > 0.01) {
        const align = (v.x * this.wishX + v.z * this.wishZ) / speed;
        if (align > 0.6) eff = Math.max(target, speed - T.overspeedDecay * dt);
      }
      let dvx = this.wishX * eff - v.x;
      let dvz = this.wishZ * eff - v.z;
      const dvLen = Math.hypot(dvx, dvz);
      const maxDv = T.groundAccel * dt;
      if (dvLen > maxDv) {
        dvx *= maxDv / dvLen;
        dvz *= maxDv / dvLen;
      }
      let nx = v.x + dvx;
      let nz = v.z + dvz;
      // Speed above a run builds up more slowly (sprint wind-up).
      const ns = Math.hypot(nx, nz);
      if (ns > speed && ns > T.runSpeed) {
        const cap = Math.max(T.runSpeed, speed + T.sprintBuildUp * dt);
        if (ns > cap) {
          nx *= cap / ns;
          nz *= cap / ns;
        }
      }
      v.x = nx;
      v.z = nz;
    } else {
      const drop = T.groundFriction * dt;
      if (speed <= drop) {
        v.x = 0;
        v.z = 0;
      } else {
        const k = (speed - drop) / speed;
        v.x *= k;
        v.z *= k;
      }
    }
    const s = Math.hypot(v.x, v.z);
    if (s > T.maxGroundSpeed) {
      v.x *= T.maxGroundSpeed / s;
      v.z *= T.maxGroundSpeed / s;
    }
  }

  private doJump(): void {
    const b = this.body;
    if (this.crouched || b.height < T.standHeight) {
      if (this.canStand()) {
        this.crouched = false;
        b.height = T.standHeight;
      }
    }
    b.vel.y = T.jumpVelocity;
    b.grounded = false;
    this.jumpCut = true;
    this.jumpedThisAir = true;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.setState('air');
    this.events.push({ type: 'jump' });
  }

  private updateAir(input: InputFrame, dt: number): void {
    const b = this.body;

    // Late jump just after running off an edge.
    if (this.jumpBuffer > 0 && this.coyote > 0) this.doJump();
    // Late wall jump just after a wall-run ended.
    if (this.jumpBuffer > 0 && this.wallCoyote > 0) {
      copyWallInfo(this.lastWall, this.wall);
      this.wallJump();
    }

    if (this.vaultBuffer > 0 && this.tryVaultOrClimb(false)) return;

    // Starting a wall-run (or a ledge grab preferred over it) takes over this step.
    if (this.tryStartWallRun(input)) {
      if (this.state === 'wallrun') this.updateWallRun(input, dt);
      return;
    }

    // Gravity; heavier while rising once the jump key is released (variable jump height).
    let g = T.gravity;
    if (this.jumpCut && b.vel.y > 0 && !input.jumpHeld) g *= T.jumpCutGravity;
    if (b.vel.y <= 0) this.jumpCut = false;
    const preVy = b.vel.y - g * dt;
    b.vel.y = Math.max(preVy, -T.maxFallSpeed);

    this.airControl(dt);

    if (b.height < T.standHeight && this.canStand()) b.height = T.standHeight;

    // Toes catching the top of a low obstacle (a pipe jumped a little late, a roof edge just
    // missed) hop onto it instead of killing the run's speed, unless the body is falling fast.
    moveBody(this.world, b, dt, b.vel.y > -T.airStepMaxFall ? 'air' : 'none');
    if (b.steppedUp > 0) {
      if (b.steppedUp > 0.01) this.events.push({ type: 'stepUp', height: b.steppedUp });
      // Still rising: keep flying over the obstacle. The height gained is paid for with upward
      // speed, so the jump's apex stays where it was: a lip step never adds reach or stacks into a
      // climb. Otherwise the body lands on top, with the real impact (see below).
      const vy2 = preVy * preVy - 2 * g * b.steppedUp;
      if (preVy > 0 && vy2 > 0) {
        b.vel.y = Math.sqrt(vy2);
        b.grounded = false;
      }
    }

    if (b.grounded) {
      this.land(input, -preVy);
      return;
    }

    if (this.tryGrabZipline()) return;

    // Ledge recovery: pressing into a wall with a reachable ledge pulls the player up.
    if ((b.hitX || b.hitZ || this.vaultBuffer > 0) && (input.moveZ > 0.2 || this.vaultBuffer > 0)) {
      if (
        findLedge(this.world, b, this.fwdX, this.fwdZ, T.mantleMinRise, T.mantleMaxRiseAir, T.mantleReach, this.ledge)
      ) {
        this.startMantle(this.ledge);
      }
    }
  }

  private airControl(dt: number): void {
    if (this.wishLen < 0.01) return;
    const v = this.body.vel;
    const speed = Math.hypot(v.x, v.z);
    const limit = Math.max(speed, T.airSpeedFloor);
    const a = T.airAccel * dt * this.wishLen;
    let nx = v.x + this.wishX * a;
    let nz = v.z + this.wishZ * a;
    const ns = Math.hypot(nx, nz);
    if (ns > limit) {
      nx *= limit / ns;
      nz *= limit / ns;
    }
    v.x = nx;
    v.z = nz;
  }

  private land(input: InputFrame, impact: number): void {
    const b = this.body;
    impact = Math.max(0, impact);
    this.lockedWalls.clear();
    this.wallRunsThisAir = 0;
    this.jumpCut = false;
    this.jumpedThisAir = false;
    this.zipRegrabBlocked = false;
    this.wallSide = 0;
    this.lastGroundY = b.pos.y;
    const hard = impact >= T.hardLandingSpeed;
    if (impact > 1.5) this.events.push({ type: 'land', impact, hard });
    // The touchdown is a footfall: restart the gait just past it, so the next footstep comes a
    // full step later (at least ~0.2 s) instead of flamming with the landing thud.
    this.stridePhase = (Math.round(this.stridePhase / Math.PI) + 0.01) * Math.PI;

    // Landing with the slide key held turns the fall into a slide (keeps momentum, no stumble).
    const speed = b.speedH();
    if ((input.slideHeld || this.slideBuffer > 0) && speed >= T.slideMinStartSpeed) {
      this.startSlide(false);
      return;
    }
    if (hard) {
      b.vel.x *= T.hardLandingKeep;
      b.vel.z *= T.hardLandingKeep;
      this.stumble = T.hardLandingStumble;
    }
    this.setState('ground');
  }

  /* -------------------------------------------------------------------- */
  /* Zipline                                                              */
  /* -------------------------------------------------------------------- */

  /** True if a cable passes within reach of the hands raised `extraUp` metres higher. */
  private zipWithin(extraUp: number): boolean {
    const p = this.body.pos;
    const hy = p.y + T.standHeight + 0.4 + extraUp;
    for (const z of this.ziplines) {
      const s = z.closestParam(p.x, hy, p.z);
      if (s < T.zipEndClear || s > z.length - T.zipEndClear) continue;
      const d = Math.hypot(z.pointX(s) - p.x, z.pointY(s) - hy, z.pointZ(s) - p.z);
      if (d <= T.zipReach + extraUp) return true;
    }
    return false;
  }

  /** Airborne and the hands reach a cable: grab it (returns true when riding). */
  private tryGrabZipline(): boolean {
    if (this.zipCooldown > 0 || this.zipRegrabBlocked || this.ziplines.length === 0) return false;
    const b = this.body;
    const p = b.pos;
    const hy = p.y + T.standHeight + 0.4;
    for (const z of this.ziplines) {
      const s = z.closestParam(p.x, hy, p.z);
      if (s < T.zipEndClear || s > z.length - T.zipEndClear) continue;
      const cx = z.pointX(s);
      const cy = z.pointY(s);
      const cz = z.pointZ(s);
      if (Math.hypot(cx - p.x, cy - hy, cz - p.z) > T.zipReach) continue;
      // Hanging position must be free.
      if (!fitsAt(this.world, cx, cy - T.zipHang, cz, b.radius, T.standHeight)) continue;
      this.zip = z;
      this.zipS = s;
      // Keep the momentum that points along the cable.
      const along = b.vel.x * z.dx + b.vel.y * z.dy + b.vel.z * z.dz;
      this.zipSpeed = Math.min(T.zipMaxSpeed, Math.max(T.zipMinSpeed, along));
      // The body is pulled onto the cable smoothly instead of snapping.
      this.zipOffset.set(p.x - cx, p.y - (cy - T.zipHang), p.z - cz);
      if (b.height < T.standHeight) b.height = T.standHeight;
      this.crouched = false;
      this.wallSide = 0;
      this.jumpCut = false;
      this.jumpedThisAir = false;
      this.setState('zipline');
      this.events.push({ type: 'zipStart' });
      return true;
    }
    return false;
  }

  private updateZipline(dt: number): void {
    const b = this.body;
    const z = this.zip;
    if (!z) {
      this.setState('air');
      return;
    }
    if (this.jumpBuffer > 0 && this.stateTime > 0.15) {
      this.jumpBuffer = 0;
      this.releaseZipline(true);
      return;
    }
    // Gravity along the slope against quadratic drag.
    const v = this.zipSpeed;
    this.zipSpeed = Math.min(T.zipMaxSpeed, Math.max(0, v + (T.gravity * z.slopeSin - T.zipDrag * v * v) * dt));
    this.zipS += this.zipSpeed * dt;
    if (this.zipS >= z.length - T.zipEndMargin) {
      this.zipS = z.length - T.zipEndMargin;
      this.releaseZipline(false);
      return;
    }
    this.zipOffset.multiplyScalar(Math.exp(-T.zipSnapRate * dt));
    const x = z.pointX(this.zipS) + this.zipOffset.x;
    const y = z.pointY(this.zipS) - T.zipHang + this.zipOffset.y;
    const zz = z.pointZ(this.zipS) + this.zipOffset.z;
    if (!fitsAt(this.world, x, y, zz, b.radius, b.height)) {
      this.releaseZipline(false);
      return;
    }
    b.pos.set(x, y, zz);
    b.vel.set(z.dx * this.zipSpeed, z.dy * this.zipSpeed, z.dz * this.zipSpeed);
    b.grounded = false;
  }

  private releaseZipline(jumped: boolean): void {
    const b = this.body;
    const z = this.zip;
    if (z) b.vel.set(z.dx * this.zipSpeed, z.dy * this.zipSpeed, z.dz * this.zipSpeed);
    // Letting go hops up off the cable, except close to the end anchor, where the hop would carry
    // the head into the end gantry: there it is a plain drop onto the roof below.
    if (jumped && (!z || z.length - this.zipS > T.zipHopMinRemaining)) {
      b.vel.y = Math.max(b.vel.y, 0) + T.zipJumpUp;
      this.events.push({ type: 'jump' });
    }
    this.zip = null;
    this.zipCooldown = T.zipCooldown;
    // Letting go on purpose is final until the next landing (else the cable, still within reach
    // of the hands, would catch the runner again a moment later).
    this.zipRegrabBlocked = jumped;
    this.jumpedThisAir = jumped;
    this.coyote = 0;
    this.jumpCut = false;
    this.events.push({ type: 'zipEnd', jumped });
    this.setState('air');
  }

  /* -------------------------------------------------------------------- */
  /* Slide                                                                */
  /* -------------------------------------------------------------------- */

  private startSlide(boost: boolean): void {
    const b = this.body;
    let speed = b.speedH();
    let dx = this.fwdX;
    let dz = this.fwdZ;
    if (speed > 0.01) {
      dx = b.vel.x / speed;
      dz = b.vel.z / speed;
    }
    if (boost && this.time - this.lastSlideEnd >= T.slideBoostCooldown) {
      speed = Math.min(speed + T.slideBoost, T.slideMaxSpeed);
    } else {
      speed = Math.min(speed, T.slideMaxSpeed);
    }
    this.slideSpeed = speed;
    b.vel.x = dx * speed;
    b.vel.z = dz * speed;
    b.height = T.crouchHeight;
    this.crouched = false;
    this.slideBuffer = 0;
    this.setState('slide');
    this.events.push({ type: 'slideStart' });
  }

  private endSlide(): void {
    this.lastSlideEnd = this.time;
    this.events.push({ type: 'slideEnd' });
  }

  private updateSlide(input: InputFrame, dt: number): void {
    const b = this.body;

    if (this.jumpBuffer > 0 && this.canStand()) {
      this.endSlide();
      this.doJump();
      this.updateAir(input, dt);
      return;
    }

    this.slideSpeed = Math.max(0, this.slideSpeed - T.slideFriction * dt);
    let speed = b.speedH();
    let dx = this.fwdX;
    let dz = this.fwdZ;
    if (speed > 0.01) {
      dx = b.vel.x / speed;
      dz = b.vel.z / speed;
    }
    // Gentle steering toward the wished direction.
    if (this.wishLen > 0.1) {
      const cross = dx * this.wishZ - dz * this.wishX;
      const dot = dx * this.wishX + dz * this.wishZ;
      const angle = Math.atan2(cross, dot);
      const turn = Math.max(-T.slideTurnRate * dt, Math.min(T.slideTurnRate * dt, angle));
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      const ndx = dx * c - dz * s;
      const ndz = dx * s + dz * c;
      dx = ndx;
      dz = ndz;
    }
    b.vel.x = dx * this.slideSpeed;
    b.vel.z = dz * this.slideSpeed;
    b.vel.y -= T.gravity * dt;
    moveBody(this.world, b, dt, 'ground');
    if (b.hitX || b.hitZ) this.slideSpeed = b.speedH();

    if (!b.grounded) {
      // Slid off an edge: still allow a late jump.
      this.endSlide();
      this.coyote = T.coyoteTime;
      this.jumpCut = false;
      this.setState('air');
      return;
    }
    this.lastGroundY = b.pos.y;

    speed = this.slideSpeed;
    const t = this.stateTime;
    if ((t >= T.slideMinTime && !input.slideHeld) || speed < T.slideEndSpeed || t >= T.slideMaxTime) {
      this.endSlide();
      if (this.canStand()) {
        b.height = T.standHeight;
        this.crouched = false;
      } else {
        this.crouched = true;
      }
      this.setState('ground');
    }
  }

  /* -------------------------------------------------------------------- */
  /* Wall-run                                                             */
  /* -------------------------------------------------------------------- */

  private tryStartWallRun(input: InputFrame): boolean {
    if (this.wallCooldown > 0 || this.wallRunsThisAir >= T.wallRunMaxPerAir) return false;
    if (input.moveZ < 0.3) return false;
    const b = this.body;
    const speed = b.speedH();
    if (speed < T.wallRunMinEntrySpeed || b.vel.y < -T.wallRunMaxEntryFall) return false;
    const dx = b.vel.x / speed;
    const dz = b.vel.z / speed;
    if (!findRunnableWall(this.world, b, dx, dz, this.probeWall, this.lockedWalls)) return false;
    // Not when practically standing on something (avoids micro wall-runs on the flat).
    const p = b.pos;
    if (this.world.floorBelow(p.x, p.z, b.radius * 0.9, p.y + 0.001, 0.35) !== null) return false;
    // Looking straight at a reachable ledge: prefer climbing it (returns true: step handled).
    if (findLedge(this.world, b, this.fwdX, this.fwdZ, T.mantleMinRise, T.mantleMaxRiseAir, T.mantleReach, this.ledge)) {
      const facing = this.fwdX * -this.probeWall.nx + this.fwdZ * -this.probeWall.nz;
      if (facing > 0.55) {
        this.startMantle(this.ledge);
        return true;
      }
    }

    copyWallInfo(this.probeWall, this.wall);
    const w = this.wall;
    const along = speed * (0.75 + 0.25 * w.alignment);
    this.wallSpeed = Math.min(T.wallRunMaxSpeed, Math.max(T.wallRunMinSpeed, along));
    b.vel.y = this.wallRunEntryLift(b.vel.y);
    if (b.height < T.standHeight && this.canStand()) b.height = T.standHeight;
    this.wallRunsThisAir++;
    this.wallSide = w.side;
    this.wallRelease = 0;
    this.jumpCut = false;
    this.setState('wallrun');
    this.events.push({ type: 'wallRunStart', side: w.side });
    return true;
  }

  /** Upward speed at the start of a wall-run for a vertical speed `vy` at the moment of contact. */
  private wallRunEntryLift(vy: number): number {
    return Math.min(Math.max(vy, 0), T.wallRunMaxUpCarry) * T.wallRunUpCarry + T.wallRunUpBoost;
  }

  private updateWallRun(input: InputFrame, dt: number): void {
    const b = this.body;
    const w = this.wall;

    if (this.jumpBuffer > 0) {
      if (this.stateTime >= T.wallRunJumpGrace && this.sinceGrounded >= T.wallRunTakeoffGrace) {
        this.wallJump();
        return;
      }
      // Too early for a wall jump: this press belongs to the take-off (a jump pressed a moment
      // too late at the edge, or a second tap toward the wall). Throwing the runner off the wall
      // here would drop them into the gap they are crossing. A run that started without a jump
      // gets the lift that jump would have given, once; after a jump the press is absorbed.
      // The windows cover the ground coyote window (0.12 s after leaving the edge) and the first
      // half second after take-off, when the wall was caught right at the edge.
      this.jumpBuffer = 0;
      if (!this.jumpedThisAir) {
        b.vel.y = Math.max(b.vel.y, this.wallRunEntryLift(T.jumpVelocity));
        this.jumpedThisAir = true;
        this.coyote = 0;
        this.events.push({ type: 'jump' });
      }
    }
    if (input.moveZ < 0.2) {
      this.wallRelease += dt;
      if (this.wallRelease > T.wallRunReleaseGrace) {
        this.endWallRun(true);
        return;
      }
    } else {
      this.wallRelease = 0;
    }
    if (this.stateTime >= T.wallRunMaxTime) {
      this.endWallRun(true);
      return;
    }

    // Reduced gravity along the wall, speed carried along the tangent.
    b.vel.y = Math.max(b.vel.y - T.wallRunGravity * dt, -T.wallRunMaxSink);
    const sinkVy = b.vel.y;
    this.wallSpeed = Math.max(0, this.wallSpeed - T.wallRunDecay * dt);
    // Stick to the wall; a wall caught from a distance (run-wall magnet) pulls the runner in smoothly.
    const pull = Math.min(T.wallMagnetMaxPull, Math.max(T.wallRunStick, w.distance * T.wallMagnetPull));
    b.vel.x = w.tx * this.wallSpeed - w.nx * pull;
    b.vel.z = w.tz * this.wallSpeed - w.nz * pull;
    moveBody(this.world, b, dt, 'none');

    if (b.grounded) {
      // Ran down onto a roof while still on the wall: a real touchdown at the sink speed.
      this.events.push({ type: 'wallRunEnd' });
      this.land(input, -sinkVy);
      return;
    }
    // Ran into something ahead along the wall.
    const blockedAhead = (w.tx !== 0 && b.hitX !== null) || (w.tz !== 0 && b.hitZ !== null);
    const stillOnWall = findRunnableWall(this.world, b, w.tx, w.tz, this.probeWall, null, w);
    if (blockedAhead || !stillOnWall || this.wallSpeed < T.wallRunMinKeepSpeed) {
      this.endWallRun(!blockedAhead);
      // Ran into a block with a reachable ledge: climb it now, while the run's speed is still known
      // (the air-state ledge recovery a step later would only see the stopped body).
      if (
        blockedAhead &&
        input.moveZ > 0.2 &&
        findLedge(this.world, b, this.fwdX, this.fwdZ, T.mantleMinRise, T.mantleMaxRiseAir, T.mantleReach, this.ledge)
      ) {
        this.startMantle(this.ledge);
      }
      return;
    }
    w.collider = this.probeWall.collider;
    w.distance = this.probeWall.distance;
  }

  private endWallRun(pushOff: boolean): void {
    const b = this.body;
    const w = this.wall;
    if (pushOff) {
      b.vel.x += w.nx * 1.2;
      b.vel.z += w.nz * 1.2;
    }
    this.lockedWalls.add(w.planeKey);
    copyWallInfo(w, this.lastWall);
    this.wallCoyote = T.wallCoyoteTime;
    this.wallCooldown = T.wallRunCooldown;
    this.wallSide = 0;
    this.events.push({ type: 'wallRunEnd' });
    this.setState('air');
  }

  private wallJump(): void {
    const b = this.body;
    const w = this.wall;
    // Jump where the player looks if that points away from the wall, else diagonally off it.
    let dx: number;
    let dz: number;
    const lookOut = this.fwdX * w.nx + this.fwdZ * w.nz;
    if (lookOut > 0.15) {
      dx = this.fwdX;
      dz = this.fwdZ;
    } else {
      dx = w.tx + w.nx * 0.6;
      dz = w.tz + w.nz * 0.6;
      const l = Math.hypot(dx, dz);
      dx /= l;
      dz /= l;
    }
    const speed = Math.max(this.wallSpeed, b.speedH() * 0.9, T.wallJumpMinSpeed);
    let vx = dx * speed;
    let vz = dz * speed;
    const out = vx * w.nx + vz * w.nz;
    if (out < T.wallJumpOut) {
      vx += w.nx * (T.wallJumpOut - out);
      vz += w.nz * (T.wallJumpOut - out);
    }
    const s = Math.hypot(vx, vz);
    if (s > T.wallRunMaxSpeed) {
      vx *= T.wallRunMaxSpeed / s;
      vz *= T.wallRunMaxSpeed / s;
    }
    b.vel.set(vx, T.wallJumpUp, vz);
    this.jumpCut = true;
    this.jumpedThisAir = true;
    this.jumpBuffer = 0;
    this.wallCoyote = 0;
    this.lockedWalls.add(w.planeKey);
    this.wallCooldown = T.wallRunCooldown;
    this.wallSide = 0;
    if (this.state === 'wallrun') this.events.push({ type: 'wallRunEnd' });
    this.setState('air');
    this.events.push({ type: 'wallJump' });
  }

  /* -------------------------------------------------------------------- */
  /* Vault & mantle                                                       */
  /* -------------------------------------------------------------------- */

  private tryVaultOrClimb(grounded: boolean): boolean {
    const b = this.body;
    const v = this.vaultInfo;
    if (findVault(this.world, b, this.fwdX, this.fwdZ, v)) {
      if (this.startVault(v)) return true;
      // Rejected (something in the way, such as a parapet on a deck's edge): another vaultable face
      // within reach, such as that parapet, may still work.
      if (findVault(this.world, b, this.fwdX, this.fwdZ, v, v.collider) && this.startVault(v)) return true;
    }
    const minRise = grounded ? T.vaultMaxRise - 0.05 : T.mantleMinRise;
    const maxRise = grounded ? T.mantleMaxRiseGround : T.mantleMaxRiseAir;
    const reach = grounded ? T.mantleReach + 0.25 : T.mantleReach;
    if (findLedge(this.world, b, this.fwdX, this.fwdZ, minRise, maxRise, reach, this.ledge)) {
      this.startMantle(this.ledge);
      return true;
    }
    return false;
  }

  /**
   * Plays a vault as a scripted path that keeps the run's horizontal speed:
   *  1. rise to clearance height just before the near face (see below for late presses),
   *  2. cross the top (or step down onto a deep one),
   *  3. drop to the floor behind, travelling on at running speed while falling.
   * findVault checked the start, top and exit points; here every segment is checked along the
   * curve it plays (pathClear): the rise (where only the vaulted obstacle may be overlapped, see
   * below), the crossing or the step onto a deck, and the drop. Returns false (nothing started)
   * when the rise in front of the face, the crossing or the step onto a deck is blocked, e.g. by a
   * railing in between or a parapet on the deck's edge.
   */
  private startVault(v: VaultInfo): boolean {
    const b = this.body;
    const p = b.pos;
    const r = b.radius;
    const entry = b.speedH();
    const speed = Math.max(entry, T.vaultMinSpeed);
    const ax = v.axis === 0 ? v.sign : 0;
    const az = v.axis === 2 ? v.sign : 0;
    // Exit direction: keep the run direction if it is close to the vault axis.
    let ex = ax;
    let ez = az;
    if (entry > 1) {
      const dx = b.vel.x / entry;
      const dz = b.vel.z / entry;
      if (dx * ax + dz * az > 0.7) {
        ex = dx;
        ez = dz;
      }
    }
    const along = v.axis === 0 ? p.x : p.z;
    const at = (a: number): [number, number] => (v.axis === 0 ? [a, p.z] : [p.x, a]);
    const clearY = v.topY + 0.06;

    // Segment end points along the vault axis: p1 just before the near face, p2 at the end of
    // the top crossing ('over') or on the deck ('onto').
    const p1 = v.near - v.sign * (r + 0.02);
    const p2 =
      v.kind === 'over'
        ? v.far + v.sign * (r + 0.05)
        : v.near + v.sign * Math.min(r + 0.35, Math.abs(v.far - v.near) * 0.5);
    // 1. Rise, at running speed. vaultRiseSpeed caps how fast the body pops up, so a late press
    //    (little run-up left before the face) needs more time than the run-up takes. Instead of
    //    slowing down, the rise then keeps going forward at the speed the body brings and finishes
    //    over the front edge; the brief overlap with that edge is hidden, as the camera rides well
    //    above the feet (and the legs are tucked). It never goes past p2. Only the vaulted obstacle
    //    may be in the rise's way: if anything else is (a low box right behind a thin hurdle, the
    //    building under a parapet), the rise keeps as much of the overshoot as is clear, and if
    //    even the rise in front of the face is blocked (a railing in between) there is no vault.
    //    Pressed while already stopped at the face, there is no run to keep and the body rises
    //    straight up.
    const riseStart = v.sign * (p1 - along) > 0 ? p1 : along;
    const runUp = Math.abs(riseStart - along);
    const t1 = Math.max(runUp / speed, (clearY - p.y) / T.vaultRiseSpeed, 0.07);
    const room = Math.max(0, v.sign * (p2 - riseStart));
    let overshoot = Math.min(Math.max(0, Math.min(entry, speed) * t1 - runUp), room);
    const riseTo = { x: 0, y: clearY, z: 0 };
    const riseClear = (o: number): boolean => {
      [riseTo.x, riseTo.z] = at(riseStart + v.sign * o);
      return pathClear(this.world, p, riseTo, r, T.crouchHeight, 'out', v.collider);
    };
    if (overshoot > 0 && !riseClear(overshoot)) {
      // Keep the longest clear overshoot (bisection; possibly none).
      let lo = 0;
      let hi = overshoot;
      for (let i = 0; i < 4; i++) {
        const mid = 0.5 * (lo + hi);
        if (riseClear(mid)) lo = mid;
        else hi = mid;
      }
      overshoot = lo;
    }
    if (overshoot === 0 && !riseClear(0)) return false;
    const riseEnd = riseStart + v.sign * overshoot;
    const [x1, z1] = at(riseEnd);
    const [x2, z2] = at(p2);
    const crossFrom = { x: x1, y: clearY, z: z1 };
    // 2. The crossing hops a little at clearance height, or runs level when a low ceiling leaves no
    //    room for the hop; findVault only checked points along it, so a bump on top of a deep
    //    obstacle could still be in the way. Onto a deck, the step down from the rise's end to the
    //    landing point must be clear: it is not when a parapet or railing stands on the deck's edge
    //    (that parapet may then be vaulted, or a mantle may apply).
    let crossEase: 'arch' | 'linear' = 'arch';
    if (v.kind === 'over') {
      const crossTo = { x: x2, y: clearY, z: z2 };
      if (!pathClear(this.world, crossFrom, crossTo, r, T.crouchHeight, 'arch')) {
        if (!pathClear(this.world, crossFrom, crossTo, r, T.crouchHeight, 'linear')) return false;
        crossEase = 'linear';
      }
    } else if (!pathClear(this.world, crossFrom, { x: x2, y: v.topY + 0.002, z: z2 }, r, T.crouchHeight, 'linear')) {
      return false;
    }

    const m = this.move;
    m.begin(p.x, p.y, p.z);
    this.moveStartY = p.y;
    m.to(x1, clearY, z1, t1, 'out');

    if (v.kind === 'over') {
      // 2. Over the top at running speed.
      m.to(x2, clearY, z2, Math.abs(p2 - riseEnd) / speed, crossEase);
      let dropped = false;
      if (v.landY !== null) {
        // 3. Drop. Falling at running speed carries the body a couple of metres past the obstacle.
        //    When that whole fall is clear it lands there at full speed. If the floor there is lower
        //    than the one right behind the obstacle (by more than a step) or missing, the vault ends
        //    mid-fall at that height and physics finishes the fall. If the fall is blocked (a wall
        //    close behind), the body drops just behind the obstacle instead, slowing down for it,
        //    onto a floor at the landing height, or else straight down where the crossing ends
        //    (where findVault found that floor).
        const drop = clearY - v.landY;
        const tDrop = Math.sqrt((2 * drop) / T.vaultDropAccel);
        const landY = v.landY + 0.002;
        const crossEnd = { x: x2, y: clearY, z: z2 };
        const land = { x: 0, y: landY, z: 0 };
        [land.x, land.z] = at(p2 + v.sign * speed * tDrop);
        let duration = tDrop;
        let endGrounded = true;
        if (pathClear(this.world, crossEnd, land, r, T.crouchHeight, 'in')) {
          // A floor up to a step lower is reached by the ground snap, as when running down a step.
          endGrounded = this.world.floorBelow(land.x, land.z, r * 0.95, v.landY + 0.01, T.stepHeight) !== null;
          dropped = true;
        } else {
          const p3 = p2 + v.sign * Math.min(0.9, 0.25 + drop * 0.45);
          [land.x, land.z] = at(p3);
          if (
            fitsAt(this.world, land.x, landY, land.z, r, T.crouchHeight) &&
            this.world.floorBelow(land.x, land.z, r * 0.95, v.landY + 0.01, T.stepHeight) !== null &&
            pathClear(this.world, crossEnd, land, r, T.crouchHeight, 'in')
          ) {
            duration = Math.max(Math.abs(p3 - p2) / speed, tDrop);
            dropped = true;
          } else {
            land.x = x2;
            land.z = z2;
            dropped = pathClear(this.world, crossEnd, land, r, T.crouchHeight, 'in');
          }
        }
        if (dropped) {
          m.to(land.x, landY, land.z, duration, 'in');
          m.endGrounded = endGrounded;
          m.exitVel.x = ex * speed;
          // Leaving mid-fall keeps the vertical speed the eased drop has at its end.
          m.exitVel.y = endGrounded ? 0 : (-2 * drop) / duration;
          m.exitVel.z = ez * speed;
        }
      }
      if (!dropped) {
        // Nothing to land on close behind (a drop into a gap), or no clear way down to it: hand back
        // to physics in the air where the crossing ends.
        m.endGrounded = false;
        m.exitVel.x = ex * speed;
        m.exitVel.y = 0.5;
        m.exitVel.z = ez * speed;
      }
    } else {
      // Onto a deep obstacle: finish standing on top, keep most of the speed.
      m.to(x2, v.topY + 0.002, z2, Math.max(Math.abs(p2 - riseEnd) / speed, 0.06), 'linear');
      m.endGrounded = true;
      m.exitVel.x = ex * speed * 0.9;
      m.exitVel.y = 0;
      m.exitVel.z = ez * speed * 0.9;
    }
    b.height = T.crouchHeight;
    this.vaultBuffer = 0;
    this.jumpBuffer = 0;
    this.queuedJump = false;
    this.wallSide = 0;
    this.setState('vault');
    this.events.push({ type: 'vault' });
    return true;
  }

  private startMantle(l: LedgeInfo): void {
    const b = this.body;
    const p = b.pos;
    const r = b.radius;
    const climbX = l.axis === 0 ? l.sign : 0;
    const climbZ = l.axis === 2 ? l.sign : 0;
    // Approach speed toward the ledge, taken from before this step's wall contact zeroed it.
    const entry = Math.max(b.speedH(), this.stepStartVx * climbX + this.stepStartVz * climbZ);
    const rise = l.topY - p.y;
    const m = this.move;
    m.begin(p.x, p.y, p.z);
    this.moveStartY = p.y;
    const hang = l.face - l.sign * (r + 0.01);
    const hx = l.axis === 0 ? hang : p.x;
    const hz = l.axis === 0 ? p.z : hang;
    m.to(hx, l.topY + 0.03, hz, 0.12 + Math.max(0, rise) * 0.1, 'out');
    m.to(l.targetX, l.topY + 0.002, l.targetZ, 0.13, 'linear');
    m.endGrounded = true;
    const out = Math.max(T.mantleMinExitSpeed, entry * T.mantleSpeedCarry);
    m.exitVel.x = climbX * out;
    m.exitVel.y = 0;
    m.exitVel.z = climbZ * out;
    b.height = T.crouchHeight;
    this.vaultBuffer = 0;
    this.jumpBuffer = 0;
    this.queuedJump = false;
    this.wallSide = 0;
    this.setState('mantle');
    this.events.push({ type: 'mantle' });
  }

  private updateTraversal(input: InputFrame, dt: number): void {
    const b = this.body;
    const m = this.move;
    m.time += dt;
    // A jump pressed during the second half of a vault chains into a jump at the end.
    if (input.jumpPressed && m.time > m.duration * 0.35) this.queuedJump = true;
    m.sample(Math.min(m.time, m.duration), b.pos);
    if (dt > 0) {
      b.vel.set((b.pos.x - this.prevPos.x) / dt, (b.pos.y - this.prevPos.y) / dt, (b.pos.z - this.prevPos.z) / dt);
    }
    if (m.time < m.duration) return;

    b.vel.set(m.exitVel.x, m.exitVel.y, m.exitVel.z);
    if (this.canStand()) {
      b.height = T.standHeight;
      this.crouched = false;
    } else {
      b.height = T.crouchHeight;
      this.crouched = true;
    }
    resolvePenetration(this.world, b);
    // A new take-off point: a later wall-run may still get its take-off lift.
    this.jumpedThisAir = false;
    if (m.endGrounded) {
      b.grounded = true;
      this.lastGroundY = b.pos.y;
      this.lockedWalls.clear();
      this.wallRunsThisAir = 0;
      this.zipRegrabBlocked = false;
      this.setState('ground');
    } else {
      b.grounded = false;
      this.coyote = 0.1;
      this.setState('air');
    }
    if (this.queuedJump) {
      this.queuedJump = false;
      this.doJump();
    }
  }

  /* -------------------------------------------------------------------- */
  /* Footsteps                                                            */
  /* -------------------------------------------------------------------- */

  private updateStride(speed: number, dt: number): void {
    const before = this.stridePhase;
    if (this.state === 'ground' && this.body.grounded && speed > 0.4) {
      const stepLength = 0.95 + 0.14 * speed;
      this.stridePhase += ((speed * dt) / stepLength) * Math.PI;
      if (Math.floor(this.stridePhase / Math.PI) !== Math.floor(before / Math.PI)) {
        this.events.push({ type: 'footstep', speed });
      }
    } else if (this.state === 'wallrun') {
      this.stridePhase += ((this.wallSpeed * dt) / 1.7) * Math.PI;
      if (Math.floor(this.stridePhase / Math.PI) !== Math.floor(before / Math.PI)) {
        this.events.push({ type: 'wallstep' });
      }
    } else if (this.state === 'air') {
      // Let the legs keep cycling slowly in the air.
      this.stridePhase += dt * 2;
    }
  }
}
