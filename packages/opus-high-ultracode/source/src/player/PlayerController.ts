/**
 * PlayerController – the movement state machine.
 *
 * Runs at a fixed timestep (see Game). Owns the PlayerPhysics body and decides,
 * each step, which movement mode applies:
 *
 *   ground  – running / walking / crouch-walking (when a low ceiling stops us standing)
 *   air     – jumping / falling, limited air control
 *   slide   – low-friction slide with a reduced collider
 *   wallrun – reduced gravity run along a red wall, kick off with jump
 *   vault   – scripted hop over a low obstacle (momentum preserved)
 *   mantle  – scripted climb onto a ledge
 *
 * It never touches rendering. Feedback (audio, camera, HUD) is published as
 * events that Game drains every frame.
 */
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics, SLIDE_HEIGHT, STAND_HEIGHT } from './PlayerPhysics';
import { ActionPlan, WallContact, evalAction, findWall, planLedge, planVault } from './ParkourSystem';
import { Solid } from '../world/CollisionWorld';

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Movement tuning. Units: metres, seconds. */
export const MOVE = {
  walkSpeed: 5.2,
  sprintSpeed: 9.4,
  crouchSpeed: 2.8,
  backSpeedFactor: 0.7,
  /** Acceleration up to walking speed. */
  groundAccel: 42,
  /** Acceleration from walking to sprint speed (momentum build-up). */
  sprintAccel: 11,
  /** Deceleration with no input. */
  groundFriction: 26,
  /** Deceleration when pushing against the current velocity. */
  brakeAccel: 48,
  airAccel: 10,
  gravity: 24,
  /** Extra gravity multiplier when the jump key is released while rising (variable jump height). */
  jumpCutGravity: 2.6,
  /** Slightly heavier fall for a snappy, non-floaty arc. */
  fallGravity: 1.12,
  maxFallSpeed: 42,
  jumpVelocity: 8.1,
  coyoteTime: 0.12,
  jumpBuffer: 0.16,
  /** Speed above which a hard landing is fine (no slowdown) when moving fast. */
  landFrictionImpact: 13,
  slideMinSpeed: 4.2,
  slideBoost: 1.5,
  slideMaxSpeed: 12.5,
  slideFriction: 3.4,
  slideEndSpeed: 2.6,
  slideSteer: 1.4,
  wallrunMinSpeed: 5.2,
  wallrunMaxTime: 1.55,
  wallrunGravity: 4.2,
  wallrunLateGravity: 16,
  wallrunSpeed: 8.6,
  wallJumpUp: 7.4,
  wallJumpAway: 5.2,
  maxSpeed: 14,
} as const;

export type PlayerEventType =
  | 'jump'
  | 'land'
  | 'footstep'
  | 'slideStart'
  | 'slideEnd'
  | 'wallrunStart'
  | 'wallrunEnd'
  | 'wallStep'
  | 'wallJump'
  | 'vault'
  | 'mantle';

export interface PlayerEvent {
  type: PlayerEventType;
  /** Generic magnitude (landing impact 0..1, footstep intensity, ...). */
  value: number;
}

/** Per-step input snapshot (already resolved from keyboard state). */
export interface InputFrame {
  forward: number; // -1..1
  right: number; // -1..1
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export class PlayerController {
  readonly phys: PlayerPhysics;
  state: MoveState = 'ground';
  yaw = 0;
  pitch = 0;
  /** Player is crouch-walking because there is no headroom to stand. */
  crouched = false;

  // Timers
  private coyote = 0;
  private jumpBuffer = 0;
  private vaultBuffer = 0;
  private slideTime = 0;
  private stateTime = 0;
  private airTime = 0;
  /** Set when we jumped (so coyote time can't trigger a double jump). */
  private jumpedSinceGround = false;
  private jumpHeldSinceJump = false;

  // Wall run
  wall: WallContact | null = null;
  wallSide: -1 | 0 | 1 = 0;
  /** Walls already used since last touching the ground (anti-infinite wallrun). */
  private usedWalls = new Set<Solid>();
  private wallCooldown = 0;
  private wallStepDist = 0;

  // Scripted actions
  action: ActionPlan | null = null;
  actionT = 0;
  private actionExitSpeed = 0;
  private actionPos = { x: 0, y: 0, z: 0 };

  // Feedback
  readonly events: PlayerEvent[] = [];
  /** Distance-driven stride phase (radians); one full cycle = two steps. */
  stridePhase = 0;
  private stepAccum = 0;
  /** Last landing impact 0..1 (read by camera, decays there). */
  lastImpact = 0;
  /** Last vertical velocity before landing. */
  lastFallSpeed = 0;
  /** Horizontal speed (for HUD/camera). */
  speed = 0;
  /** Accumulated playtime spent wall running etc. – used by the hint system. */
  readonly stats = { jumps: 0, slides: 0, wallruns: 0, vaults: 0, mantles: 0 };

  constructor(world: CollisionWorld) {
    this.phys = new PlayerPhysics(world);
  }

  /** Respawn: resets position, velocity and every movement state. */
  respawn(x: number, y: number, z: number, yaw: number): void {
    this.phys.teleport(x, y, z);
    this.phys.height = STAND_HEIGHT;
    this.phys.updateGround(0.3);
    this.state = this.phys.grounded ? 'ground' : 'air';
    this.yaw = yaw;
    this.pitch = 0;
    this.crouched = false;
    this.coyote = this.jumpBuffer = this.vaultBuffer = 0;
    this.slideTime = this.stateTime = this.airTime = 0;
    this.jumpedSinceGround = false;
    this.jumpHeldSinceJump = false;
    this.wall = null;
    this.wallSide = 0;
    this.usedWalls.clear();
    this.wallCooldown = 0;
    this.action = null;
    this.actionT = 0;
    this.events.length = 0;
    this.lastImpact = 0;
    this.speed = 0;
  }

  get eyeHeightTarget(): number {
    if (this.state === 'slide' || this.crouched) return SLIDE_HEIGHT - 0.14;
    if (this.state === 'vault') return 1.25;
    if (this.state === 'mantle') return 1.15;
    return STAND_HEIGHT - 0.16;
  }

  /** Horizontal forward / right vectors from yaw (yaw 0 looks toward -Z). */
  forwardVec(): { x: number; z: number } {
    return { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
  }

  private emit(type: PlayerEventType, value = 1): void {
    if (this.events.length < 64) this.events.push({ type, value });
  }

  private setState(s: MoveState): void {
    if (s === this.state) return;
    const prev = this.state;
    if (prev === 'wallrun') {
      this.emit('wallrunEnd');
      this.wall = null;
      this.wallSide = 0;
    }
    if (prev === 'slide') this.emit('slideEnd');
    this.state = s;
    this.stateTime = 0;
  }

  /** One fixed simulation step. */
  update(dt: number, inp: InputFrame): void {
    const phys = this.phys;
    this.stateTime += dt;
    this.coyote = Math.max(0, this.coyote - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.vaultBuffer = Math.max(0, this.vaultBuffer - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    if (inp.jumpPressed) this.jumpBuffer = MOVE.jumpBuffer;
    if (inp.vaultPressed) this.vaultBuffer = 0.2;
    if (!inp.jumpHeld) this.jumpHeldSinceJump = false;

    // Wish direction in world space.
    const f = this.forwardVec();
    const rx = -f.z;
    const rz = f.x;
    let wx = f.x * inp.forward + rx * inp.right;
    let wz = f.z * inp.forward + rz * inp.right;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) {
      wx /= wl;
      wz /= wl;
    }
    const hasInput = wl > 0.01;

    switch (this.state) {
      case 'vault':
      case 'mantle':
        this.updateAction(dt, inp);
        break;
      case 'wallrun':
        this.updateWallrun(dt, inp);
        break;
      case 'slide':
        this.updateSlide(dt, inp, wx, wz);
        break;
      default:
        this.updateMove(dt, inp, wx, wz, hasInput);
        break;
    }

    this.speed = Math.hypot(phys.vel.x, phys.vel.z);
  }

  // ---------------------------------------------------------------- ground/air

  private updateMove(dt: number, inp: InputFrame, wx: number, wz: number, hasInput: boolean): void {
    const phys = this.phys;
    const v = phys.vel;
    const grounded = this.state === 'ground';

    // ---- Parkour triggers that take priority over normal movement
    if (this.tryVaultOrLedge(inp, grounded)) return;

    if (grounded) {
      // Slide start: needs speed and a fresh press (or holding while landing fast).
      if ((inp.slidePressed || (inp.slideHeld && this.stateTime < 0.05 && this.speed > MOVE.sprintSpeed * 0.8)) && this.speed >= MOVE.slideMinSpeed && !this.crouched) {
        this.startSlide();
        this.updateSlide(dt, inp, wx, wz);
        return;
      }

      // Crouch handling: stay crouched under low ceilings, stand when there is room.
      if (this.crouched && phys.fits(STAND_HEIGHT)) {
        this.crouched = false;
        phys.height = STAND_HEIGHT;
      }

      // Target speed
      const sprinting = inp.sprint && inp.forward > 0.1 && !this.crouched;
      let maxSpeed = this.crouched ? MOVE.crouchSpeed : sprinting ? MOVE.sprintSpeed : MOVE.walkSpeed;
      if (inp.forward < -0.1) maxSpeed *= MOVE.backSpeedFactor;
      const tx = wx * maxSpeed;
      const tz = wz * maxSpeed;

      // Accelerate toward the target velocity. Above walking speed we gain speed
      // slowly (sprint build-up), below it quickly (responsive starts).
      const cur = Math.hypot(v.x, v.z);
      const dx = tx - v.x;
      const dz = tz - v.z;
      const dl = Math.hypot(dx, dz);
      if (dl > 1e-5) {
        let accel: number;
        if (!hasInput) accel = MOVE.groundFriction;
        else {
          // Component of the change that opposes current motion counts as braking.
          const opposing = cur > 0.1 ? -(dx * v.x + dz * v.z) / (dl * cur) : 0;
          if (opposing > 0.3) accel = MOVE.brakeAccel;
          else accel = cur < MOVE.walkSpeed ? MOVE.groundAccel : MOVE.sprintAccel;
          // Allow fast direction changes without losing momentum: rotate velocity toward wish dir.
          if (cur > MOVE.walkSpeed && opposing <= 0.3) {
            const tl = Math.hypot(tx, tz) || 1;
            const keep = Math.max(cur, 0);
            const turnRate = 9 * dt; // radians-ish per step
            const nx = v.x / cur + ((tx / tl) - v.x / cur) * Math.min(1, turnRate);
            const nz = v.z / cur + ((tz / tl) - v.z / cur) * Math.min(1, turnRate);
            const nl = Math.hypot(nx, nz) || 1;
            v.x = (nx / nl) * keep;
            v.z = (nz / nl) * keep;
            // Speed above the target bleeds off gently (momentum conservation).
            const target = Math.hypot(tx, tz);
            const sp = Math.hypot(v.x, v.z);
            let ns = sp;
            if (sp < target) ns = Math.min(target, sp + accel * dt);
            else ns = Math.max(target, sp - 6 * dt);
            v.x = (v.x / (sp || 1)) * ns;
            v.z = (v.z / (sp || 1)) * ns;
            accel = 0;
          }
        }
        if (accel > 0) {
          const step = Math.min(dl, accel * dt);
          v.x += (dx / dl) * step;
          v.z += (dz / dl) * step;
        }
      }

      // Jump (buffered). Needs headroom: under a low ceiling the press stays buffered.
      if (this.jumpBuffer > 0 && !this.crouched && phys.fits(phys.height + 0.15)) {
        this.doJump();
      } else {
        v.y = 0;
      }
    } else {
      // ---- Air: limited steering. We can redirect velocity, but never gain
      // horizontal speed beyond max(current, walk speed).
      const before = Math.hypot(v.x, v.z);
      if (hasInput) {
        v.x += wx * MOVE.airAccel * dt;
        v.z += wz * MOVE.airAccel * dt;
        const after = Math.hypot(v.x, v.z);
        const cap = Math.max(before, MOVE.walkSpeed * 0.9);
        if (after > cap) {
          v.x *= cap / after;
          v.z *= cap / after;
        }
      }
      // Gravity with variable jump height and a snappier fall.
      let g = MOVE.gravity;
      if (v.y > 0 && !this.jumpHeldSinceJump && this.jumpedSinceGround) g *= MOVE.jumpCutGravity;
      else if (v.y < 0) g *= MOVE.fallGravity;
      v.y = Math.max(-MOVE.maxFallSpeed, v.y - g * dt);
      this.airTime += dt;

      // Coyote jump
      if (this.jumpBuffer > 0 && this.coyote > 0 && !this.jumpedSinceGround) {
        this.doJump();
      }

      // Wall run attach
      if (this.tryStartWallrun(inp)) return;
    }

    this.integrate(dt, grounded);
  }

  /** Moves the body and handles ground/air transitions + footsteps. */
  private integrate(dt: number, wasGroundedState: boolean): void {
    const phys = this.phys;
    const v = phys.vel;
    const prevX = phys.pos.x;
    const prevZ = phys.pos.z;
    const res = phys.move(dt, wasGroundedState ? 0.35 : 0, wasGroundedState);

    if (phys.grounded) {
      if (this.state === 'air') {
        // Landing
        const impactSpeed = -Math.min(0, res.impactVelocity || this.lastFallSpeed);
        const impact = Math.min(1, Math.max(0, (impactSpeed - 2) / 14));
        this.lastImpact = impact;
        this.emit('land', impact);
        // Controlled landing friction: only heavy drops cost speed.
        if (impactSpeed > MOVE.landFrictionImpact) {
          const k = 0.82;
          v.x *= k;
          v.z *= k;
        }
        this.setState('ground');
        this.onGrounded();
      }
      if (this.state !== 'air') {
        this.jumpedSinceGround = false;
        this.coyote = MOVE.coyoteTime;
      }
    } else if (this.state === 'ground' || this.state === 'slide') {
      // Walked / slid off an edge
      this.setState('air');
      this.lastFallSpeed = 0;
    }
    if (!phys.grounded) this.lastFallSpeed = v.y;

    // Stride / footsteps
    if (this.state === 'ground') {
      const moved = Math.hypot(phys.pos.x - prevX, phys.pos.z - prevZ);
      const sp = Math.hypot(v.x, v.z);
      if (sp > 0.6) {
        const stepLen = 0.75 + sp * 0.125;
        this.stepAccum += moved;
        this.stridePhase += (moved / stepLen) * Math.PI;
        if (this.stepAccum >= stepLen) {
          this.stepAccum -= stepLen;
          this.emit('footstep', Math.min(1, sp / MOVE.sprintSpeed));
        }
      } else {
        this.stepAccum = Math.min(this.stepAccum, 0.3);
      }
    }
  }

  /** Resets per-airtime limits whenever the player gets solid ground under their feet. */
  private onGrounded(): void {
    this.usedWalls.clear();
    this.airTime = 0;
    this.jumpedSinceGround = false;
    this.coyote = MOVE.coyoteTime;
  }

  private doJump(): void {
    const v = this.phys.vel;
    v.y = MOVE.jumpVelocity;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.jumpedSinceGround = true;
    this.jumpHeldSinceJump = true;
    this.stats.jumps++;
    this.setState('air');
    this.phys.grounded = false;
    this.emit('jump', Math.min(1, this.speed / MOVE.sprintSpeed));
  }

  // ---------------------------------------------------------------- parkour

  private tryVaultOrLedge(inp: InputFrame, grounded: boolean): boolean {
    const phys = this.phys;
    const f = this.forwardVec();
    // Vault direction: where we look, provided we are not moving away from it.
    const sp = Math.hypot(phys.vel.x, phys.vel.z);
    const movingDot = sp > 0.5 ? (phys.vel.x * f.x + phys.vel.z * f.z) / sp : 1;
    if (movingDot < -0.2) return false;

    const wantsVault = this.vaultBuffer > 0;
    // Space right in front of a low obstacle also vaults (smoother than a jump).
    const jumpVault = grounded && this.jumpBuffer > 0 && inp.forward > 0.1;
    if (wantsVault || jumpVault) {
      const plan = planVault(phys, f.x, f.z, sp);
      if (plan && (wantsVault || plan.reach <= phys.radius + 0.9)) {
        this.startAction(plan, Math.max(sp, plan.kind === 'vault' ? MOVE.walkSpeed : 3));
        return true;
      }
    }

    // Ledge grab: in the air while pushing forward toward a ledge, or a climb from
    // the ground (jump / E) for ledges too high to simply jump onto.
    const airborne = !grounded;
    const groundClimb = grounded && (wantsVault || this.jumpBuffer > 0) && inp.forward > 0.1;
    if ((airborne && (inp.forward > 0.1 || inp.jumpHeld)) || groundClimb) {
      // While still rising fast, let the jump arc do its work first.
      if (airborne && phys.vel.y > 5.5) return false;
      const plan = planLedge(phys, f.x, f.z);
      if (!plan) return false;
      const rise = plan.ey - phys.pos.y;
      // Ground climbs are for waist-to-chest high ledges; higher ones need a jump first.
      if (grounded && (rise < 1.05 || rise > 1.6)) return false;
      if (airborne && phys.vel.y > 0) {
        // Skip grabs on ledges the current jump will clear anyway.
        const apex = phys.pos.y + (phys.vel.y * phys.vel.y) / (2 * MOVE.gravity);
        if (apex > plan.ey + 0.15) return false;
      }
      this.startAction(plan, Math.min(Math.max(sp, 3), 5));
      return true;
    }
    return false;
  }

  private startAction(plan: ActionPlan, exitSpeed: number): void {
    const phys = this.phys;
    this.action = plan;
    this.actionT = 0;
    this.actionExitSpeed = Math.min(MOVE.maxSpeed, exitSpeed);
    this.jumpBuffer = 0;
    this.vaultBuffer = 0;
    this.crouched = false;
    phys.height = plan.kind === 'vault' ? 1.0 : 1.1;
    this.setState(plan.kind);
    if (plan.kind === 'vault') {
      this.stats.vaults++;
      this.emit('vault');
    } else {
      this.stats.mantles++;
      this.emit('mantle');
    }
  }

  private updateAction(dt: number, inp: InputFrame): void {
    const plan = this.action;
    const phys = this.phys;
    if (!plan) {
      this.setState('air');
      return;
    }
    this.actionT = Math.min(1, this.actionT + dt / plan.duration);
    evalAction(plan, this.actionT, this.actionPos);
    // Velocity is derived from the scripted path so camera/body effects stay consistent.
    phys.vel.x = (this.actionPos.x - phys.pos.x) / dt;
    phys.vel.y = (this.actionPos.y - phys.pos.y) / dt;
    phys.vel.z = (this.actionPos.z - phys.pos.z) / dt;
    phys.pos.x = this.actionPos.x;
    phys.pos.y = this.actionPos.y;
    phys.pos.z = this.actionPos.z;

    if (this.actionT >= 1) {
      // Exit: restore the collider and hand control back with preserved momentum.
      phys.height = STAND_HEIGHT;
      if (!phys.fits(STAND_HEIGHT)) {
        phys.height = SLIDE_HEIGHT;
        this.crouched = true;
        if (!phys.fits(SLIDE_HEIGHT)) phys.depenetrate();
      }
      const keepForward = inp.forward > -0.1;
      const s = keepForward ? this.actionExitSpeed : 0;
      phys.vel.x = plan.dirX * s;
      phys.vel.z = plan.dirZ * s;
      phys.vel.y = 0;
      this.action = null;
      this.actionT = 0;
      phys.updateGround(0.05);
      this.setState(phys.grounded ? 'ground' : 'air');
      if (phys.grounded) {
        this.onGrounded();
      } else {
        // Vaulting off an edge: give a short coyote window to chain a jump.
        this.jumpedSinceGround = false;
        this.coyote = MOVE.coyoteTime;
      }
    }
  }

  private tryStartWallrun(inp: InputFrame): boolean {
    const phys = this.phys;
    const v = phys.vel;
    if (this.wallCooldown > 0) return false;
    if (inp.forward < 0.1) return false;
    const sp = Math.hypot(v.x, v.z);
    if (sp < MOVE.wallrunMinSpeed) return false;
    if (v.y < -7) return false; // falling too fast to catch a wall
    if (this.airTime < 0.04) return false;
    const dx = v.x / sp;
    const dz = v.z / sp;
    const wall = findWall(phys, dx, dz, 0.72);
    if (!wall || this.usedWalls.has(wall.solid)) return false;
    if (wall.distance > 1.3) return false;
    // Not while the roof is still under us: an early attach would burn the whole
    // wall run over the roof and drop the player into the gap. Keep flying; we
    // attach automatically once past the edge.
    const rr = phys.radius;
    const p = phys.pos;
    if (phys.world.groundHeight(p.x - rr, p.x + rr, p.z - rr, p.z + rr, p.y + 0.01, 1.6) > -Infinity) return false;
    // Also require looking roughly along the wall (not straight away from it).
    const f = this.forwardVec();
    if (f.x * wall.nx + f.z * wall.nz > 0.75) return false;

    this.usedWalls.add(wall.solid);
    this.wall = wall;
    this.wallSide = wall.side;
    this.stats.wallruns++;
    // Project velocity onto the wall plane and keep a healthy running speed along it.
    const tx = -wall.nz;
    const tz = wall.nx;
    const along = v.x * tx + v.z * tz;
    const dir = along >= 0 ? 1 : -1;
    const speed = Math.min(MOVE.maxSpeed, Math.max(Math.abs(along), MOVE.wallrunSpeed));
    v.x = tx * dir * speed;
    v.z = tz * dir * speed;
    v.y = Math.min(3.2, Math.max(1.6, v.y * 0.4));
    this.wallStepDist = 0;
    this.setState('wallrun');
    this.wall = wall;
    this.wallSide = wall.side;
    this.emit('wallrunStart');
    return true;
  }

  private updateWallrun(dt: number, inp: InputFrame): void {
    const phys = this.phys;
    const v = phys.vel;
    const wall = this.wall;
    if (!wall) {
      this.setState('air');
      return;
    }

    // Kick off the wall.
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = 0;
      v.x += wall.nx * MOVE.wallJumpAway;
      v.z += wall.nz * MOVE.wallJumpAway;
      // Bias the kick toward where the player is looking (helps aiming the landing).
      const f = this.forwardVec();
      const sp = Math.hypot(v.x, v.z);
      v.x = v.x * 0.75 + f.x * sp * 0.25;
      v.z = v.z * 0.75 + f.z * sp * 0.25;
      v.y = MOVE.wallJumpUp;
      this.jumpedSinceGround = true;
      this.jumpHeldSinceJump = true;
      this.wallCooldown = 0.3;
      this.emit('wallJump');
      this.setState('air');
      this.integrate(dt, false);
      return;
    }

    // Gravity: light at first, ramping up near the end so the run arcs down naturally.
    const t = this.stateTime / MOVE.wallrunMaxTime;
    const g = t < 0.6 ? MOVE.wallrunGravity : MOVE.wallrunGravity + (MOVE.wallrunLateGravity - MOVE.wallrunGravity) * ((t - 0.6) / 0.4);
    v.y -= g * dt;
    // Small pull into the wall keeps contact on uneven faces.
    const pull = 1.2;
    v.x -= wall.nx * pull * dt;
    v.z -= wall.nz * pull * dt;
    // Remove any velocity pointing away from the wall, keep along-wall speed.
    const away = v.x * wall.nx + v.z * wall.nz;
    if (away > 0) {
      v.x -= wall.nx * away;
      v.z -= wall.nz * away;
    }
    const tx = -wall.nz;
    const tz = wall.nx;
    let along = v.x * tx + v.z * tz;
    const dir = along >= 0 ? 1 : -1;
    along = Math.abs(along);
    // Holding forward maintains speed; otherwise it bleeds.
    const target = MOVE.wallrunSpeed;
    if (inp.forward > 0.1 && along < target) along = Math.min(target, along + 6 * dt);
    else along = Math.max(0, along - 1.0 * dt);
    // Draw the player onto the wall quickly (attach is forgiving: up to ~1 m away).
    const pullIn = Math.min(6, 0.5 + wall.distance * 9);
    v.x = tx * dir * along - wall.nx * pullIn;
    v.z = tz * dir * along - wall.nz * pullIn;

    const prevX = phys.pos.x;
    const prevZ = phys.pos.z;
    phys.move(dt, 0, false);
    this.wallStepDist += Math.hypot(phys.pos.x - prevX, phys.pos.z - prevZ);
    if (this.wallStepDist > 1.6) {
      this.wallStepDist = 0;
      this.emit('wallStep', 0.8);
    }
    this.stridePhase += (Math.hypot(phys.pos.x - prevX, phys.pos.z - prevZ) / 1.6) * Math.PI;

    // End conditions
    if (phys.grounded) {
      this.setState('ground');
      this.emit('land', 0.15);
      this.onGrounded();
      this.lastImpact = 0.15;
      return;
    }
    const still = findWall(phys, tx * dir, tz * dir, 0.9, { nx: wall.nx, nz: wall.nz });
    const tooSlow = along < 3.5;
    if (!still || still.distance > 1.35 || this.stateTime > MOVE.wallrunMaxTime || tooSlow || inp.forward < 0.1) {
      // Detach: small push away so we don't instantly re-stick.
      v.x += wall.nx * 1.2;
      v.z += wall.nz * 1.2;
      this.wallCooldown = 0.25;
      this.jumpedSinceGround = true; // no coyote jump off a wall end
      this.setState('air');
      return;
    }
    if (still) {
      this.wall = still;
      this.wallSide = (still.side as -1 | 1) ?? this.wallSide;
    }
  }

  // ---------------------------------------------------------------- slide

  private startSlide(): void {
    const phys = this.phys;
    const v = phys.vel;
    const sp = Math.hypot(v.x, v.z);
    const ns = Math.min(MOVE.slideMaxSpeed, sp + MOVE.slideBoost);
    if (sp > 0.01) {
      v.x = (v.x / sp) * ns;
      v.z = (v.z / sp) * ns;
    }
    phys.height = SLIDE_HEIGHT;
    this.slideTime = 0;
    this.stats.slides++;
    this.setState('slide');
    this.emit('slideStart', Math.min(1, ns / MOVE.slideMaxSpeed));
  }

  private updateSlide(dt: number, inp: InputFrame, wx: number, wz: number): void {
    const phys = this.phys;
    const v = phys.vel;
    this.slideTime += dt;

    // Jump out of a slide (only if there is room to stand).
    if (this.jumpBuffer > 0 && phys.fits(STAND_HEIGHT)) {
      phys.height = STAND_HEIGHT;
      this.doJump();
      this.integrate(dt, false);
      return;
    }

    let sp = Math.hypot(v.x, v.z);
    // Friction (momentum slowly bleeds away).
    sp = Math.max(0, sp - MOVE.slideFriction * dt);
    // Gentle steering toward the wish direction.
    if (sp > 0.1 && (wx !== 0 || wz !== 0)) {
      const cx = v.x / (Math.hypot(v.x, v.z) || 1);
      const cz = v.z / (Math.hypot(v.x, v.z) || 1);
      const k = Math.min(1, MOVE.slideSteer * dt);
      let nx = cx + (wx - cx) * k;
      let nz = cz + (wz - cz) * k;
      const nl = Math.hypot(nx, nz) || 1;
      nx /= nl;
      nz /= nl;
      // Never steer backwards
      if (nx * cx + nz * cz > 0.5) {
        v.x = nx * sp;
        v.z = nz * sp;
      } else {
        v.x = cx * sp;
        v.z = cz * sp;
      }
    } else if (sp > 0) {
      const l = Math.hypot(v.x, v.z) || 1;
      v.x = (v.x / l) * sp;
      v.z = (v.z / l) * sp;
    }

    this.integrate(dt, true);
    if (this.state !== 'slide') {
      // We slid off an edge.
      if (this.state === 'air') {
        if (phys.fits(STAND_HEIGHT)) phys.height = STAND_HEIGHT;
        else this.crouched = true;
      }
      return;
    }

    // Exit the slide when slow or released (after a minimum duration), if there is headroom.
    // Under a low ceiling the slide keeps going (no crouch-walk crawl) until it runs out of speed.
    const headroom = phys.fits(STAND_HEIGHT);
    const wantsEnd = sp < MOVE.slideEndSpeed || (headroom && ((!inp.slideHeld && this.slideTime > 0.35) || this.slideTime > 1.6));
    if (wantsEnd) {
      if (phys.fits(STAND_HEIGHT)) {
        phys.height = STAND_HEIGHT;
        this.crouched = false;
      } else {
        // Stuck under something: crouch-walk out instead of getting stuck.
        this.crouched = true;
      }
      this.setState('ground');
    }
  }

  /** Debug/telemetry snapshot. */
  snapshot(): Record<string, number | string | boolean> {
    const p = this.phys.pos;
    const v = this.phys.vel;
    return {
      state: this.state,
      x: +p.x.toFixed(3),
      y: +p.y.toFixed(3),
      z: +p.z.toFixed(3),
      vx: +v.x.toFixed(3),
      vy: +v.y.toFixed(3),
      vz: +v.z.toFixed(3),
      speed: +this.speed.toFixed(3),
      grounded: this.phys.grounded,
      crouched: this.crouched,
      height: this.phys.height,
      yaw: +this.yaw.toFixed(3),
      pitch: +this.pitch.toFixed(3),
      wallSide: this.wallSide,
    };
  }
}
