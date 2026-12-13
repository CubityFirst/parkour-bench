/**
 * First-person parkour controller: a small explicit state machine stepped at a fixed rate.
 *
 * States
 *   ground   – running / sprinting on a surface
 *   air      – jumping or falling (limited air control)
 *   slide    – low profile, momentum-preserving slide (also crouch-walk while trapped under something)
 *   wallrun  – running along a red wall-run surface with reduced gravity
 *   vault    – scripted hop over a low obstacle (collision validated up front)
 *   mantle   – scripted climb onto a ledge
 *   zipline  – hanging from a cable
 *
 * Everything observable by the camera / audio is exposed as read-only fields and a queue
 * of one-shot events drained by the game each frame.
 */
import { CollisionWorld, boxAt } from '../world/CollisionWorld';
import { PHYS, airAccelerate, clamp, groundAccelerate, smoothstep } from './PlayerPhysics';
import { findWallRun, findZipline, planMantle, planVault, wallStillThere, type MantlePlan, type VaultPlan, type Zipline } from './ParkourSystem';

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

export interface PlayerInput {
  /** -1..1 forward (W = +1). */
  forward: number;
  /** -1..1 strafe (D = +1). */
  strafe: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'walljump' }
  | { type: 'land'; intensity: number; speed: number }
  | { type: 'footstep'; speed: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallrunStart'; side: number }
  | { type: 'wallrunEnd' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'zipStart' }
  | { type: 'zipEnd' };

export class PlayerController {
  readonly pos = { x: 0, y: 0, z: 0 };
  readonly vel = { x: 0, y: 0, z: 0 };
  /** Look angles (radians). yaw 0 looks toward -Z. */
  yaw = 0;
  pitch = 0;
  state: MoveState = 'air';
  height: number = PHYS.STAND_HEIGHT;
  grounded = false;

  /** Seconds since leaving the ground (for coyote time). */
  private airTime = 0;
  private jumpBufferTimer = 0;
  private jumpCutAvailable = false;
  /** Jump key state this step: a jump only gets the early-release cut if the key is held at takeoff. */
  private jumpHeldNow = false;
  private timeSinceJump = 0;
  private fallStartY = 0;
  private stepDistance = 0;

  private slideTime = 0;
  /** True while slide continues only because there is no headroom to stand. */
  crouchTrapped = false;

  wallSide = 0;
  wallTime = 0;
  private wall: { id: number; nx: number; nz: number; tx: number; tz: number } | null = null;
  private lastWallId = -1;
  private wallCooldown = 0;
  /** Wall-jump grace after running off the end of a wall. */
  private wallCoyote = 0;
  private wallCoyoteNormal = { x: 0, z: 0 };

  private vault: VaultPlan | null = null;
  private mantle: MantlePlan | null = null;
  /** Progress 0..1 of the current scripted move (vault / mantle), exposed for camera & arms. */
  actionT = 0;
  private actionDuration = 0;
  private actionExitSpeed = 0;

  private zip: { line: Zipline; t: number; speed: number; len: number; ox: number; oy: number; oz: number } | null = null;
  private zipCooldown = 0;

  /** Smoothed values exposed to the camera. */
  speedH = 0;
  /** Last input, for camera roll / arms. */
  lastStrafe = 0;
  lastForward = 0;
  /** A vault or mantle is currently possible (for the crosshair hint). */
  actionAvailable = false;

  readonly events: PlayerEvent[] = [];

  constructor(
    private readonly world: CollisionWorld,
    private readonly ziplines: Zipline[],
  ) {}

  /** Teleports and fully resets movement state (respawn). */
  reset(x: number, y: number, z: number, yaw: number): void {
    this.pos.x = x;
    this.pos.y = y;
    this.pos.z = z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.yaw = yaw;
    this.pitch = 0;
    this.state = 'ground';
    this.height = PHYS.STAND_HEIGHT;
    this.grounded = true;
    this.airTime = 0;
    this.jumpBufferTimer = 0;
    this.jumpCutAvailable = false;
    this.timeSinceJump = 10;
    this.fallStartY = y;
    this.slideTime = 0;
    this.crouchTrapped = false;
    this.wall = null;
    this.wallSide = 0;
    this.wallTime = 0;
    this.lastWallId = -1;
    this.wallCooldown = 0;
    this.wallCoyote = 0;
    this.vault = null;
    this.mantle = null;
    this.actionT = 0;
    this.zip = null;
    this.zipCooldown = 0;
    this.speedH = 0;
    this.events.length = 0;
    this.world.depenetrate(this.pos, PHYS.RADIUS, this.height);
  }

  get eyeHeight(): number {
    return this.height < PHYS.STAND_HEIGHT - 0.01 ? PHYS.EYE_SLIDE : PHYS.EYE_STAND;
  }

  /** Horizontal facing unit vector from yaw. */
  facing(): [number, number] {
    return [-Math.sin(this.yaw), -Math.cos(this.yaw)];
  }

  /** Converts WASD input into a world-space horizontal wish direction (unit or zero). */
  private wishDir(inp: PlayerInput): [number, number] {
    const [fx, fz] = this.facing();
    const rx = -fz;
    const rz = fx;
    let wx = fx * inp.forward + rx * inp.strafe;
    let wz = fz * inp.forward + rz * inp.strafe;
    const m = Math.hypot(wx, wz);
    if (m < 1e-4) return [0, 0];
    wx /= m;
    wz /= m;
    return [wx, wz];
  }

  private headroomFor(h: number): boolean {
    return !this.world.blocked(boxAt(this.pos.x, this.pos.y + 0.01, this.pos.z, PHYS.RADIUS, h));
  }

  step(inp: PlayerInput, dt: number): void {
    this.lastStrafe = inp.strafe;
    this.lastForward = inp.forward;
    this.jumpHeldNow = inp.jumpHeld;
    this.timeSinceJump += dt;
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    if (inp.jumpPressed) this.jumpBufferTimer = PHYS.JUMP_BUFFER;
    else this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // Variable jump height: releasing jump early on the way up cuts upward velocity once.
    if (this.jumpCutAvailable && !inp.jumpHeld && this.vel.y > 0 && this.timeSinceJump < PHYS.JUMP_CUT_WINDOW) {
      this.vel.y *= PHYS.JUMP_CUT;
      this.jumpCutAvailable = false;
    }
    if (this.timeSinceJump >= PHYS.JUMP_CUT_WINDOW) this.jumpCutAvailable = false;

    switch (this.state) {
      case 'vault':
        this.stepVault(dt);
        break;
      case 'mantle':
        this.stepMantle(inp, dt);
        break;
      case 'zipline':
        this.stepZipline(inp, dt);
        break;
      case 'wallrun':
        this.stepWallRun(inp, dt);
        break;
      case 'slide':
        this.stepSlide(inp, dt);
        break;
      default:
        this.stepFree(inp, dt);
    }
    this.speedH = Math.hypot(this.vel.x, this.vel.z);
    this.actionAvailable = this.state === 'ground' || this.state === 'air' ? this.probeAction() : false;
  }

  private probeAction(): boolean {
    const [fx, fz] = this.facing();
    return planVault(this.world, this.pos.x, this.pos.y, this.pos.z, fx, fz) !== null;
  }

  // ---------------------------------------------------------------- ground / air

  private stepFree(inp: PlayerInput, dt: number): void {
    const [wx, wz] = this.wishDir(inp);
    const onGround = this.state === 'ground';

    // E: vault (preferred) or climb.
    if (inp.vaultPressed && this.tryVaultOrMantle(true)) return;

    if (onGround) {
      // Slide start (pressed now, or held through a landing).
      if ((inp.slidePressed || (inp.slideHeld && this.airTime > 0)) && this.speedH >= PHYS.SLIDE_MIN_SPEED) {
        this.startSlide();
        this.stepSlide(inp, dt);
        return;
      }
      const sprinting = inp.sprint && inp.forward > 0;
      let max = sprinting ? PHYS.SPRINT_SPEED : PHYS.WALK_SPEED;
      if (inp.forward < 0 && inp.strafe === 0) max *= PHYS.BACK_SPEED_SCALE;
      [this.vel.x, this.vel.z] = groundAccelerate(this.vel.x, this.vel.z, wx, wz, max, dt);
      this.airTime = 0;
    } else {
      [this.vel.x, this.vel.z] = airAccelerate(this.vel.x, this.vel.z, wx, wz, dt);
      this.airTime += dt;
    }

    // Jump (with coyote time + buffering). A jump pressed right in front of a low obstacle
    // vaults it instead, which keeps sprint-jump-vault flows smooth.
    const canJump = onGround || (this.airTime <= PHYS.COYOTE_TIME && this.timeSinceJump > PHYS.COYOTE_TIME + 0.05);
    if (this.jumpBufferTimer > 0) {
      if (this.wallCoyote > 0 && !onGround) {
        this.wallJump(this.wallCoyoteNormal.x, this.wallCoyoteNormal.z);
        this.wallCoyote = 0;
      } else if (canJump) {
        if (onGround && this.speedH > 3 && this.tryVaultOrMantle(false, true)) return;
        this.jump();
      }
    }

    // Zipline grab: automatic whenever the cable is within reach of the hands.
    if (this.zipCooldown <= 0) {
      const z = findZipline(this.ziplines, this.pos.x, this.pos.y, this.pos.z);
      if (z) {
        this.startZip(z.line, z.t);
        return;
      }
    }

    // Gravity. (Re-read the state: a jump this step has already left the ground.)
    const stillGround = this.state === 'ground';
    if (!stillGround) {
      const g = this.vel.y > 0 ? PHYS.GRAVITY_UP : PHYS.GRAVITY_DOWN;
      this.vel.y = Math.max(-PHYS.TERMINAL_VELOCITY, this.vel.y - g * dt);
    } else {
      this.vel.y = Math.min(this.vel.y, 0) - 2 * dt; // tiny stick-to-ground force
    }

    const prevVy = this.vel.y;
    // While descending, allow a tiny step so a ledge the feet were just above isn't hit side-on
    // (Y is resolved before X/Z in each collision sub-step).
    this.integrate(dt, stillGround ? PHYS.STEP_HEIGHT : this.vel.y <= 0 ? 0.12 : 0);

    if (this.grounded) {
      if (this.state !== 'ground') this.land(prevVy, inp);
      else this.footsteps(dt);
    } else {
      if (this.state === 'ground') {
        this.state = 'air';
        this.fallStartY = this.pos.y;
        this.airTime = 0;
      }
      if (this.state === 'air') {
        this.fallStartY = Math.max(this.fallStartY, this.pos.y);
        // Wall run?
        if (this.wallCooldown <= 0 && inp.forward > 0 && this.speedH >= PHYS.WALLRUN_MIN_SPEED && this.vel.y > -9) {
          const c = findWallRun(this.world, this.pos.x, this.pos.y, this.pos.z, this.vel.x, this.vel.z, this.lastWallId);
          if (c) {
            this.startWallRun(c.collider.id, c.nx, c.nz, c.tx, c.tz, c.side);
            return;
          }
        }
        // Ledge grab: moving toward a ledge within reach while airborne climbs it automatically.
        if (inp.forward > 0 && this.timeSinceJump > 0.08) this.tryMantleAuto();
      }
    }
  }

  private footsteps(dt: number): void {
    if (this.speedH < 0.8) {
      this.stepDistance = 0;
      return;
    }
    this.stepDistance += this.speedH * dt;
    const stride = 1.15 + this.speedH * 0.085;
    if (this.stepDistance >= stride) {
      this.stepDistance -= stride;
      this.events.push({ type: 'footstep', speed: this.speedH });
    }
  }

  private jump(fromBuffer = false): void {
    this.vel.y = PHYS.JUMP_VELOCITY;
    this.state = 'air';
    this.grounded = false;
    this.jumpBufferTimer = 0;
    // Buffered jumps whose key was already released get full height instead of a tiny hop.
    this.jumpCutAvailable = !fromBuffer && this.jumpHeldNow;
    this.timeSinceJump = 0;
    this.airTime = PHYS.COYOTE_TIME + 1;
    this.fallStartY = this.pos.y;
    this.events.push({ type: 'jump' });
  }

  private land(prevVy: number, inp: PlayerInput): void {
    const impact = -prevVy;
    const drop = this.fallStartY - this.pos.y;
    this.state = 'ground';
    this.airTime = 0;
    this.lastWallId = -1;
    this.vel.y = 0;
    const intensity = clamp((impact - 3) / 16, 0, 1);
    if (impact > PHYS.HARD_LANDING_SPEED && !inp.slideHeld) {
      // Hard landing: lose some speed (sliding on landing — a "roll" — avoids this).
      const k = clamp(1 - (impact - PHYS.HARD_LANDING_SPEED) * 0.03, 0.6, 1);
      this.vel.x *= k;
      this.vel.z *= k;
    }
    this.events.push({ type: 'land', intensity: Math.max(intensity, clamp(drop / 8, 0, 1) * 0.6), speed: this.speedH });
    // Buffered jump pressed just before touching down.
    if (this.jumpBufferTimer > 0) this.jump(true);
    // Landing with slide held rolls straight into a slide (no extra boost, so slide-hopping can't farm speed).
    else if (inp.slideHeld && Math.hypot(this.vel.x, this.vel.z) >= PHYS.SLIDE_MIN_SPEED) this.startSlide(false);
  }

  /** Moves with collision and updates grounded flag. */
  private integrate(dt: number, stepHeight: number): void {
    const res = this.world.move(this.pos, PHYS.RADIUS, this.height, this.vel.x * dt, this.vel.y * dt, this.vel.z * dt, stepHeight);
    if (res.hitX) this.vel.x = 0;
    if (res.hitZ) this.vel.z = 0;
    if (res.ceiling && this.vel.y > 0) this.vel.y = 0;
    this.grounded = res.grounded;
    if (!res.grounded && this.state === 'ground') {
      // Walking off a small step down: snap to ground within a short distance.
      const g = this.world.groundBelow(this.pos.x - PHYS.RADIUS, this.pos.x + PHYS.RADIUS, this.pos.z - PHYS.RADIUS, this.pos.z + PHYS.RADIUS, this.pos.y, 0.3);
      if (g && this.vel.y <= 0) {
        this.pos.y = g.y + 1e-4;
        this.grounded = true;
      }
    }
    if (res.grounded && this.vel.y < 0) this.vel.y = 0;
  }

  // ---------------------------------------------------------------- slide

  private startSlide(boost = true): void {
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (sp < 0.01) return;
    const target = boost ? clamp(sp + PHYS.SLIDE_BOOST, sp, Math.max(sp, PHYS.SLIDE_MAX_ENTRY_SPEED)) : sp;
    this.vel.x *= target / sp;
    this.vel.z *= target / sp;
    this.state = 'slide';
    this.height = PHYS.SLIDE_HEIGHT;
    this.slideTime = 0;
    this.crouchTrapped = false;
    this.events.push({ type: 'slideStart' });
  }

  private endSlide(): void {
    this.height = PHYS.STAND_HEIGHT;
    this.state = this.grounded ? 'ground' : 'air';
    this.crouchTrapped = false;
    this.events.push({ type: 'slideEnd' });
  }

  private stepSlide(inp: PlayerInput, dt: number): void {
    this.slideTime += dt;
    const sp = Math.hypot(this.vel.x, this.vel.z);
    const canStand = this.headroomFor(PHYS.STAND_HEIGHT);

    // Jump out of a slide (only with room to stand up).
    if (this.jumpBufferTimer > 0 && canStand && this.grounded) {
      this.height = PHYS.STAND_HEIGHT;
      this.events.push({ type: 'slideEnd' });
      this.jump();
      this.integrate(dt, 0);
      return;
    }

    if (this.crouchTrapped) {
      // Crouch-walk until there is headroom again.
      const [wx, wz] = this.wishDir(inp);
      [this.vel.x, this.vel.z] = groundAccelerate(this.vel.x, this.vel.z, wx, wz, PHYS.CROUCH_SPEED, dt);
      if (canStand) {
        this.endSlide();
        return;
      }
    } else {
      // Friction slows the slide; slight steering only.
      const ns = Math.max(0, sp - PHYS.SLIDE_FRICTION * dt);
      if (sp > 0.001) {
        const [wx, wz] = this.wishDir(inp);
        let dx = this.vel.x / sp;
        let dz = this.vel.z / sp;
        if (wx !== 0 || wz !== 0) {
          dx += wx * 1.2 * dt;
          dz += wz * 1.2 * dt;
          const m = Math.hypot(dx, dz);
          dx /= m;
          dz /= m;
        }
        this.vel.x = dx * ns;
        this.vel.z = dz * ns;
      }
      const wantsUp = !inp.slideHeld && this.slideTime >= PHYS.SLIDE_MIN_TIME;
      if (ns < PHYS.SLIDE_END_SPEED || wantsUp) {
        if (canStand) {
          this.endSlide();
          return;
        }
        this.crouchTrapped = true;
      }
    }

    // Gravity while sliding (slide off an edge → keep sliding pose briefly then fall).
    this.vel.y = Math.max(-PHYS.TERMINAL_VELOCITY, this.vel.y - PHYS.GRAVITY_DOWN * dt);
    this.integrate(dt, PHYS.STEP_HEIGHT * 0.5);
    if (!this.grounded && !this.crouchTrapped) {
      // Slid off a ledge: stand up if possible and fall.
      if (this.headroomFor(PHYS.STAND_HEIGHT)) {
        this.height = PHYS.STAND_HEIGHT;
        this.events.push({ type: 'slideEnd' });
      }
      this.state = 'air';
      this.airTime = 0;
      this.fallStartY = this.pos.y;
    }
  }

  // ---------------------------------------------------------------- wall run

  private startWallRun(id: number, nx: number, nz: number, tx: number, tz: number, side: number): void {
    this.state = 'wallrun';
    this.wall = { id, nx, nz, tx, tz };
    this.wallSide = side;
    this.wallTime = 0;
    const along = this.vel.x * tx + this.vel.z * tz;
    const speed = clamp(Math.max(along, PHYS.WALLRUN_MIN_ALONG_SPEED), PHYS.WALLRUN_MIN_ALONG_SPEED, PHYS.WALLRUN_MAX_ALONG_SPEED);
    this.vel.x = tx * speed;
    this.vel.z = tz * speed;
    this.vel.y = clamp(this.vel.y, PHYS.WALLRUN_START_VY_MIN, PHYS.WALLRUN_START_VY_MAX);
    this.jumpCutAvailable = false;
    // A jump pressed just before touching the wall must not instantly become a wall jump.
    this.jumpBufferTimer = 0;
    this.events.push({ type: 'wallrunStart', side });
  }

  private endWallRun(pushOut: number): void {
    if (this.wall) {
      this.lastWallId = this.wall.id;
      this.vel.x += this.wall.nx * pushOut;
      this.vel.z += this.wall.nz * pushOut;
      this.wallCoyote = PHYS.WALL_COYOTE;
      this.wallCoyoteNormal.x = this.wall.nx;
      this.wallCoyoteNormal.z = this.wall.nz;
    }
    this.wall = null;
    this.wallSide = 0;
    this.state = 'air';
    this.airTime = PHYS.COYOTE_TIME + 1;
    this.fallStartY = this.pos.y;
    this.wallCooldown = 0.2;
    this.events.push({ type: 'wallrunEnd' });
  }

  private wallJump(nx: number, nz: number): void {
    const [fx, fz] = this.facing();
    // Keep momentum along the wall, add a push away from it and some of where we look.
    const sp = Math.max(Math.hypot(this.vel.x, this.vel.z), 8);
    let dx = this.vel.x / sp + nx * 0.35 + fx * 0.25;
    let dz = this.vel.z / sp + nz * 0.35 + fz * 0.25;
    const m = Math.hypot(dx, dz) || 1;
    dx /= m;
    dz /= m;
    this.vel.x = dx * sp + nx * PHYS.WALLJUMP_OUT * 0.5;
    this.vel.z = dz * sp + nz * PHYS.WALLJUMP_OUT * 0.5;
    this.vel.y = PHYS.WALLJUMP_UP;
    this.state = 'air';
    this.jumpBufferTimer = 0;
    this.jumpCutAvailable = false;
    this.timeSinceJump = 0;
    this.airTime = PHYS.COYOTE_TIME + 1;
    this.fallStartY = this.pos.y;
    this.events.push({ type: 'walljump' });
  }

  private stepWallRun(inp: PlayerInput, dt: number): void {
    const w = this.wall!;
    this.wallTime += dt;
    if (this.jumpBufferTimer > 0) {
      const id = w.id;
      this.wall = null;
      this.lastWallId = id;
      this.wallSide = 0;
      this.wallCooldown = 0.25;
      this.events.push({ type: 'wallrunEnd' });
      this.wallJump(w.nx, w.nz);
      return;
    }
    if (inp.forward <= 0 || inp.slidePressed || this.wallTime >= PHYS.WALLRUN_MAX_TIME) {
      this.endWallRun(this.wallTime >= PHYS.WALLRUN_MAX_TIME ? 2.0 : 1.5);
      return;
    }
    // Gravity is strongly reduced at first and ramps back up — no infinite wall runs.
    const k = this.wallTime < PHYS.WALLRUN_MAX_TIME * 0.55 ? PHYS.WALLRUN_GRAVITY_SCALE : PHYS.WALLRUN_GRAVITY_LATE_SCALE;
    this.vel.y = Math.max(-PHYS.WALLRUN_MAX_FALL, this.vel.y - PHYS.GRAVITY_UP * k * dt);
    // Velocity along the wall, slightly pressed into it so we stay attached.
    const along = Math.max(this.vel.x * w.tx + this.vel.z * w.tz, PHYS.WALLRUN_MIN_ALONG_SPEED * 0.9);
    this.vel.x = w.tx * along - w.nx * 0.5;
    this.vel.z = w.tz * along - w.nz * 0.5;
    this.integrate(dt, 0);
    if (this.grounded) {
      this.wall = null;
      this.wallSide = 0;
      this.events.push({ type: 'wallrunEnd' });
      this.state = 'air';
      this.land(-2, inp);
      return;
    }
    if (!wallStillThere(this.world, this.pos.x, this.pos.y, this.pos.z, w.nx, w.nz, w.id)) {
      // Ran past the end of the wall: keep momentum, short wall-jump grace window.
      this.endWallRun(0.3);
    }
  }

  // ---------------------------------------------------------------- vault / mantle

  /**
   * @param fromKey  E was pressed (allows both vault and mantle)
   * @param fromJump jump pressed near an obstacle (vault only)
   */
  private tryVaultOrMantle(fromKey: boolean, fromJump = false): boolean {
    if (this.state !== 'ground' && this.state !== 'air') return false;
    const [fx, fz] = this.facing();
    const v = planVault(this.world, this.pos.x, this.pos.y, this.pos.z, fx, fz);
    if (v) {
      this.startVault(v);
      return true;
    }
    if (fromJump) return false;
    if (fromKey) {
      const m = planMantle(this.world, this.pos.x, this.pos.y, this.pos.z, fx, fz, this.height);
      if (m) {
        this.startMantle(m);
        return true;
      }
    }
    return false;
  }

  private tryMantleAuto(): void {
    // Use movement direction when moving, else facing.
    let [dx, dz] = this.facing();
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (sp > 2) {
      const vx = this.vel.x / sp;
      const vz = this.vel.z / sp;
      if (vx * dx + vz * dz > 0.3) {
        dx = vx;
        dz = vz;
      }
    }
    const m = planMantle(this.world, this.pos.x, this.pos.y, this.pos.z, dx, dz, this.height);
    if (!m) return;
    // Don't grab if we are clearly going to clear the ledge with the current jump anyway.
    const top = m.endY;
    const apex = this.pos.y + (this.vel.y > 0 ? (this.vel.y * this.vel.y) / (2 * PHYS.GRAVITY_UP) : 0);
    if (apex > top + 0.35) return;
    this.startMantle(m);
  }

  private startVault(v: VaultPlan): void {
    this.vault = v;
    this.state = 'vault';
    this.actionT = 0;
    const sp = Math.hypot(this.vel.x, this.vel.z);
    this.actionExitSpeed = Math.max(sp, PHYS.VAULT_MIN_EXIT_SPEED);
    const dist = Math.hypot(v.endX - v.startX, v.endZ - v.startZ);
    this.actionDuration = clamp(dist / Math.max(this.actionExitSpeed, 6) + 0.12, 0.28, 0.55);
    this.height = PHYS.STAND_HEIGHT;
    this.jumpBufferTimer = 0;
    this.jumpCutAvailable = false;
    this.events.push({ type: 'vault' });
  }

  private stepVault(dt: number): void {
    const v = this.vault!;
    this.actionT = Math.min(1, this.actionT + dt / this.actionDuration);
    const t = this.actionT;
    const e = t * (2 - t) * 0.35 + t * 0.65; // slightly front-loaded horizontal motion
    const nx = v.startX + (v.endX - v.startX) * e;
    const nz = v.startZ + (v.endZ - v.startZ) * e;
    // Vertical: arc up to the obstacle top, then down to the landing height.
    let ny: number;
    if (t < 0.45) ny = v.startY + (v.peakY - v.startY) * smoothstep(t / 0.45);
    else ny = v.peakY + (v.endY - v.peakY) * smoothstep((t - 0.45) / 0.55);
    const prevX = this.pos.x;
    const prevZ = this.pos.z;
    this.pos.x = nx;
    this.pos.y = ny;
    this.pos.z = nz;
    this.vel.x = (nx - prevX) / dt;
    this.vel.z = (nz - prevZ) / dt;
    if (t >= 1) {
      this.vault = null;
      this.vel.x = v.dirX * this.actionExitSpeed;
      this.vel.z = v.dirZ * this.actionExitSpeed;
      this.vel.y = 0;
      this.world.depenetrate(this.pos, PHYS.RADIUS, this.height);
      const g = this.world.groundBelow(this.pos.x - PHYS.RADIUS, this.pos.x + PHYS.RADIUS, this.pos.z - PHYS.RADIUS, this.pos.z + PHYS.RADIUS, this.pos.y + 0.01, 0.05);
      this.state = g ? 'ground' : 'air';
      this.grounded = !!g;
      this.airTime = g ? 0 : PHYS.COYOTE_TIME * 0.5;
      this.fallStartY = this.pos.y;
      this.timeSinceJump = 10;
    }
  }

  private startMantle(m: MantlePlan): void {
    this.mantle = m;
    this.state = 'mantle';
    this.actionT = 0;
    const rise = m.endY - m.startY;
    this.actionDuration = clamp(PHYS.MANTLE_DURATION * (0.6 + rise / 3), 0.25, 0.5);
    this.actionExitSpeed = Math.max(3.5, Math.hypot(this.vel.x, this.vel.z) * 0.55);
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.jumpCutAvailable = false;
    this.events.push({ type: 'mantle' });
  }

  private stepMantle(inp: PlayerInput, dt: number): void {
    const m = this.mantle!;
    this.actionT = Math.min(1, this.actionT + dt / this.actionDuration);
    const t = this.actionT;
    // Pull up first (0..0.65), then roll forward over the edge.
    const up = smoothstep(t / 0.65);
    const fwd = smoothstep((t - 0.35) / 0.65);
    this.pos.x = m.startX + (m.endX - m.startX) * fwd;
    this.pos.z = m.startZ + (m.endZ - m.startZ) * fwd;
    this.pos.y = m.startY + (m.endY - m.startY) * up;
    if (t >= 1) {
      this.mantle = null;
      this.pos.y = m.endY;
      // Crouch if there is no room to stand on top.
      this.height = this.headroomFor(PHYS.STAND_HEIGHT) ? PHYS.STAND_HEIGHT : PHYS.SLIDE_HEIGHT;
      const exit = inp.forward > 0 ? this.actionExitSpeed : 1;
      this.vel.x = m.dirX * exit;
      this.vel.z = m.dirZ * exit;
      this.vel.y = 0;
      this.world.depenetrate(this.pos, PHYS.RADIUS, this.height);
      this.state = this.height < PHYS.STAND_HEIGHT ? 'slide' : 'ground';
      this.crouchTrapped = this.state === 'slide';
      this.grounded = true;
      this.airTime = 0;
      this.lastWallId = -1;
      this.fallStartY = this.pos.y;
      this.timeSinceJump = 10;
      this.events.push({ type: 'land', intensity: 0.15, speed: exit });
    }
  }

  // ---------------------------------------------------------------- zipline

  private startZip(line: Zipline, t: number): void {
    const len = Math.hypot(line.bx - line.ax, line.by - line.ay, line.bz - line.az);
    const dx = (line.bx - line.ax) / len;
    const dz = (line.bz - line.az) / len;
    const along = this.vel.x * dx + this.vel.z * dz;
    // Offset from the hanging point, eased out over a few frames so attaching isn't a snap.
    const ox = this.pos.x - (line.ax + (line.bx - line.ax) * t);
    const oy = this.pos.y - (line.ay + (line.by - line.ay) * t - PHYS.ZIP_HANG);
    const oz = this.pos.z - (line.az + (line.bz - line.az) * t);
    this.zip = { line, t, speed: clamp(along, 6, PHYS.ZIP_MAX_SPEED), len, ox, oy, oz };
    this.state = 'zipline';
    this.height = PHYS.STAND_HEIGHT;
    this.jumpCutAvailable = false;
    this.events.push({ type: 'zipStart' });
  }

  private endZip(jumpOff: boolean): void {
    const z = this.zip!;
    const l = z.line;
    const dx = (l.bx - l.ax) / z.len;
    const dy = (l.by - l.ay) / z.len;
    const dz = (l.bz - l.az) / z.len;
    const keep = jumpOff ? 0.75 : 0.65;
    this.vel.x = dx * z.speed * keep;
    this.vel.z = dz * z.speed * keep;
    this.vel.y = jumpOff ? 5.5 : Math.min(0, dy * z.speed * 0.3);
    this.zip = null;
    this.zipCooldown = 0.6;
    this.state = 'air';
    this.airTime = PHYS.COYOTE_TIME + 1;
    this.fallStartY = this.pos.y;
    this.timeSinceJump = jumpOff ? 0 : 10;
    this.jumpBufferTimer = 0;
    this.events.push({ type: 'zipEnd' });
  }

  private stepZipline(inp: PlayerInput, dt: number): void {
    const z = this.zip!;
    const l = z.line;
    if (this.jumpBufferTimer > 0 || inp.slidePressed) {
      this.endZip(this.jumpBufferTimer > 0);
      return;
    }
    z.speed = Math.min(PHYS.ZIP_MAX_SPEED, z.speed + PHYS.ZIP_ACCEL * dt);
    z.t += (z.speed * dt) / z.len;
    if (z.t >= 1) {
      z.t = 1;
      this.placeOnCable(l, 1);
      this.endZip(false);
      return;
    }
    const prev = { x: this.pos.x, y: this.pos.y, z: this.pos.z };
    // Move toward the cable point with collision so we never end up inside geometry.
    const ease = Math.exp(-10 * dt);
    z.ox *= ease;
    z.oy *= ease;
    z.oz *= ease;
    const tx = l.ax + (l.bx - l.ax) * z.t + z.ox;
    const ty = l.ay + (l.by - l.ay) * z.t - PHYS.ZIP_HANG + z.oy;
    const tz = l.az + (l.bz - l.az) * z.t + z.oz;
    const res = this.world.move(this.pos, PHYS.RADIUS, this.height, tx - this.pos.x, ty - this.pos.y, tz - this.pos.z, 0);
    this.vel.x = (this.pos.x - prev.x) / dt;
    this.vel.y = (this.pos.y - prev.y) / dt;
    this.vel.z = (this.pos.z - prev.z) / dt;
    if (res.grounded || res.hitX || res.hitZ) {
      // Feet touched the destination roof (or something in the way): let go.
      this.endZip(false);
    }
  }

  private placeOnCable(l: Zipline, t: number): void {
    const tx = l.ax + (l.bx - l.ax) * t;
    const ty = l.ay + (l.by - l.ay) * t - PHYS.ZIP_HANG;
    const tz = l.az + (l.bz - l.az) * t;
    this.world.move(this.pos, PHYS.RADIUS, this.height, tx - this.pos.x, ty - this.pos.y, tz - this.pos.z, 0);
  }

  /** Zipline progress for visuals, or -1. */
  get zipT(): number {
    return this.zip ? this.zip.t : -1;
  }
}
