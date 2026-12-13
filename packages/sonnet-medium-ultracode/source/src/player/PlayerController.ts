import { CollisionWorld } from '../world/CollisionWorld';
import { FIXED_STEP, MANTLE, MOVE, PLAYER, SLIDE, VAULT, WALL } from './Config';
import { ParkourSystem, ScriptedMove, WallInfo } from './ParkourSystem';
import { PlayerPhysics } from './PlayerPhysics';

export type Mode = 'normal' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** One physics step worth of player intent (already converted from raw keys). */
export interface MoveInput {
  /** -1..1, +1 = right */
  moveX: number;
  /** -1..1, +1 = forward */
  moveZ: number;
  yaw: number;
  sprint: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  /** edge-triggered: true only on the step the key went down */
  jumpPressed: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export interface PlayerEvents {
  onJump?(): void;
  onLand?(impact: number, hard: boolean): void;
  onSlideStart?(): void;
  onSlideEnd?(): void;
  onVault?(): void;
  onMantle?(): void;
  onWallRunStart?(side: number): void;
  onWallRunEnd?(): void;
  onWallJump?(): void;
  onFootstep?(sprint: boolean, wall: boolean): void;
}

export function emptyInput(): MoveInput {
  return { moveX: 0, moveZ: 0, yaw: 0, sprint: false, jumpHeld: false, slideHeld: false, jumpPressed: false, slidePressed: false, vaultPressed: false };
}

/**
 * PlayerController - the player state machine.
 *
 * Modes: normal (ground + air), slide, wallrun, vault and mantle (the last two
 * are short scripted moves that were validated against the world before they
 * started). Everything runs on a fixed timestep (FIXED_STEP) so jumps and
 * landings behave identically at every frame rate; `advance(dt)` accumulates
 * real time and the previous/current positions are kept for render
 * interpolation.
 */
export class PlayerController {
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  events: PlayerEvents = {};

  mode: Mode = 'normal';
  /** +1 wall on the right, -1 on the left, 0 none (drives camera tilt) */
  wallSide = 0;
  /** 0..1 progress through the current scripted vault / mantle */
  scriptProgress = 0;
  /** bumps whenever a footstep-sized stride completes (body animation phase) */
  stridePhase = 0;
  sprinting = false;
  /** seconds since the last landing (camera / audio can read it) */
  sinceLanding = 10;
  lastLandImpact = 0;
  /** true once the player did anything - starts the run timer */
  hasMoved = false;

  // interpolation snapshot
  prevX = 0; prevY = 0; prevZ = 0;

  private coyote = 0;
  private jumpBuf = 0;
  private vaultBuf = 0;
  private slideBuf = 0;
  private airTime = 0;
  private jumping = false;

  private wall: WallInfo | null = null;
  private wallTimeLeft: number = WALL.maxTime;
  private wallRuns = 0;
  private wallCooldown = 0;
  private wallCooldownBox = -1;
  private wallDirX = 0;
  private wallDirZ = 0;
  private wallSpeed = 0;

  private slideDirX = 0;
  private slideDirZ = 0;
  private slideSpeed = 0;
  private slideAir = 0;
  private slideTime = 0;

  private script: ScriptedMove | null = null;
  private scriptT = 0;
  private scriptExitSpeed = 0;

  private strideDist = 0;
  private accumulator = 0;

  constructor(world: CollisionWorld) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world);
  }

  // ----------------------------------------------------------------- public API

  get speed(): number { return this.physics.horizontalSpeed; }
  get grounded(): boolean { return this.physics.grounded; }

  /** Eye height above the feet for the current stance. */
  get targetEyeHeight(): number {
    return this.physics.height <= PLAYER.slideHeight + 0.01 ? PLAYER.eyeSlide : PLAYER.eyeStand;
  }

  respawn(x: number, y: number, z: number): void {
    const p = this.physics;
    p.setPosition(x, y, z);
    p.vx = p.vy = p.vz = 0;
    p.height = PLAYER.standHeight;
    p.grounded = false;
    this.mode = 'normal';
    this.wallSide = 0;
    this.wall = null;
    this.script = null;
    this.scriptProgress = 0;
    this.coyote = this.jumpBuf = this.vaultBuf = this.slideBuf = this.airTime = 0;
    this.jumping = false;
    this.wallTimeLeft = WALL.maxTime;
    this.wallRuns = 0;
    this.wallCooldown = 0;
    this.slideSpeed = 0;
    this.slideAir = 0;
    this.strideDist = 0;
    this.accumulator = 0;
    this.sinceLanding = 10;
    this.prevX = x; this.prevY = y; this.prevZ = z;
    p.unstick();
  }

  /**
   * Runs as many fixed steps as the elapsed real time allows. `getInput` is
   * called once per step; edge flags are only honoured on the first step of a
   * frame so a single key press never fires twice.
   */
  advance(dt: number, getInput: (firstStepOfFrame: boolean) => MoveInput): number {
    this.accumulator += Math.min(dt, 0.1);
    let first = true;
    while (this.accumulator >= FIXED_STEP) {
      this.prevX = this.physics.x; this.prevY = this.physics.y; this.prevZ = this.physics.z;
      this.step(FIXED_STEP, getInput(first));
      first = false;
      this.accumulator -= FIXED_STEP;
    }
    return this.accumulator / FIXED_STEP;
  }

  // ----------------------------------------------------------------- fixed step

  step(dt: number, inp: MoveInput): void {
    const p = this.physics;
    if (inp.moveX !== 0 || inp.moveZ !== 0 || inp.jumpPressed) this.hasMoved = true;
    this.sinceLanding += dt;

    // timers ---------------------------------------------------------------
    if (p.grounded) {
      this.coyote = MOVE.coyoteTime;
      this.airTime = 0;
      this.jumping = false;
      this.wallTimeLeft = WALL.maxTime;
      this.wallRuns = 0;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
      this.airTime += dt;
    }
    this.jumpBuf = inp.jumpPressed ? MOVE.jumpBuffer : Math.max(0, this.jumpBuf - dt);
    this.vaultBuf = inp.vaultPressed ? VAULT.buffer : Math.max(0, this.vaultBuf - dt);
    this.slideBuf = inp.slidePressed ? SLIDE.landBuffer : Math.max(0, this.slideBuf - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);

    switch (this.mode) {
      case 'vault':
      case 'mantle':
        this.updateScripted(dt);
        return;
      case 'slide':
        this.updateSlide(dt, inp);
        break;
      case 'wallrun':
        this.updateWallRun(dt, inp);
        break;
      default:
        this.updateNormal(dt, inp);
        break;
    }
    this.updateStride(dt);
  }

  // ----------------------------------------------------------------- normal movement

  private wishDirection(inp: MoveInput): { x: number; z: number; len: number } {
    const fx = -Math.sin(inp.yaw), fz = -Math.cos(inp.yaw);
    const rx = Math.cos(inp.yaw), rz = -Math.sin(inp.yaw);
    const x = fx * inp.moveZ + rx * inp.moveX;
    const z = fz * inp.moveZ + rz * inp.moveX;
    const len = Math.hypot(x, z);
    if (len < 1e-6) return { x: 0, z: 0, len: 0 };
    return { x: x / len, z: z / len, len: Math.min(1, len) };
  }

  private targetSpeed(inp: MoveInput): number {
    this.sprinting = inp.sprint && inp.moveZ > 0.1;
    let s = this.sprinting ? MOVE.sprintSpeed : MOVE.runSpeed;
    if (inp.moveZ < -0.1) s *= MOVE.backSpeedScale;
    else if (inp.moveZ <= 0.1 && Math.abs(inp.moveX) > 0.1) s *= MOVE.strafeSpeedScale;
    return s;
  }

  private updateNormal(dt: number, inp: MoveInput): void {
    const p = this.physics;
    const wish = this.wishDirection(inp);
    const target = this.targetSpeed(inp) * wish.len;
    const wasGrounded = p.grounded;

    if (p.grounded) this.groundMove(wish, target, dt);
    else this.airMove(wish, this.targetSpeed(inp), dt);

    // jump (buffered + coyote)
    if (this.jumpBuf > 0 && this.coyote > 0) this.doJump();

    // gravity with variable jump height
    let g = MOVE.gravityFall;
    if (p.vy > 0) g = this.jumping && inp.jumpHeld ? MOVE.gravityRise : MOVE.gravityRiseReleased;
    p.vy = Math.max(p.vy - g * dt, -MOVE.terminalVelocity);

    // slide start from the ground
    if (p.grounded && inp.slidePressed && p.horizontalSpeed >= SLIDE.minSpeed && this.jumpBuf <= 0) {
      this.startSlide();
      return this.finishSlideStartStep(dt);
    }

    const res = p.move(dt);

    // landing
    if (!wasGrounded && p.grounded) {
      const impact = res.landImpact;
      this.onLanded(impact, inp);
    }

    if (this.mode !== 'normal') return;

    // airborne parkour: wall-run latch, ledge mantle
    if (!p.grounded) {
      if (this.tryStartWallRun(inp)) return;
      this.tryAutoMantle(inp);
      if (this.mode !== 'normal') return;
    }
    // E: vault / climb
    if (this.vaultBuf > 0) this.tryVault(inp);
  }

  private groundMove(wish: { x: number; z: number; len: number }, target: number, dt: number): void {
    const p = this.physics;
    if (wish.len > 1e-3) {
      const along = p.vx * wish.x + p.vz * wish.z;
      let px = p.vx - wish.x * along, pz = p.vz - wish.z * along;
      const perp = Math.hypot(px, pz);
      if (perp > 1e-6) {
        const k = Math.max(0, perp - MOVE.groundTurnAccel * dt) / perp;
        px *= k; pz *= k;
      }
      let a = along;
      if (a < 0) a = Math.min(target, a + MOVE.groundDecel * dt);
      else if (a < target) a = Math.min(target, a + MOVE.groundAccel * dt);
      else a = Math.max(target, a - MOVE.overspeedFriction * dt); // keeps landing/slide momentum for a while
      p.vx = wish.x * a + px;
      p.vz = wish.z * a + pz;
    } else {
      const s = p.horizontalSpeed;
      if (s > 1e-6) {
        const k = Math.max(0, s - MOVE.groundDecel * dt) / s;
        p.vx *= k; p.vz *= k;
      }
    }
  }

  /** Limited air steering: you can bend your trajectory but never gain speed along it. */
  private airMove(wish: { x: number; z: number; len: number }, wishSpeed: number, dt: number): void {
    const p = this.physics;
    if (wish.len > 1e-3) {
      const cur = p.vx * wish.x + p.vz * wish.z;
      const add = Math.min(MOVE.airAccel * dt * wish.len, wishSpeed * wish.len - cur);
      if (add > 0) { p.vx += wish.x * add; p.vz += wish.z * add; }
    }
    const s = p.horizontalSpeed;
    if (s > MOVE.airMaxSpeed) { const k = MOVE.airMaxSpeed / s; p.vx *= k; p.vz *= k; }
  }

  private doJump(): void {
    const p = this.physics;
    p.vy = MOVE.jumpVelocity;
    p.grounded = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.jumping = true;
    this.events.onJump?.();
  }

  private onLanded(impact: number, inp: MoveInput): void {
    const p = this.physics;
    const hard = impact > MOVE.hardLandSpeed;
    this.sinceLanding = 0;
    this.lastLandImpact = impact;
    const rolling = (inp.slideHeld || this.slideBuf > 0) && p.horizontalSpeed >= SLIDE.minSpeed;
    if (hard && !rolling) {
      // a big drop costs some momentum, a roll (slide on landing) keeps it
      const k = 1 - Math.min(0.45, (impact - MOVE.hardLandSpeed) / 25);
      p.vx *= k; p.vz *= k;
    }
    this.events.onLand?.(impact, hard);
    if (rolling && this.mode === 'normal') this.startSlide();
  }

  // ----------------------------------------------------------------- sliding

  private startSlide(): void {
    const p = this.physics;
    const s = p.horizontalSpeed;
    if (s > 1e-3) { this.slideDirX = p.vx / s; this.slideDirZ = p.vz / s; }
    else { this.slideDirX = 0; this.slideDirZ = -1; }
    this.slideSpeed = Math.min(s * SLIDE.boost, SLIDE.maxStartSpeed);
    p.height = PLAYER.slideHeight;
    p.vx = this.slideDirX * this.slideSpeed;
    p.vz = this.slideDirZ * this.slideSpeed;
    this.mode = 'slide';
    this.slideAir = 0;
    this.slideTime = 0;
    this.events.onSlideStart?.();
  }

  /** the step in which a slide starts still has to move the player */
  private finishSlideStartStep(dt: number): void {
    this.physics.move(dt);
  }

  private endSlide(force: boolean): boolean {
    const p = this.physics;
    if (!force && !p.hasHeadroom(PLAYER.standHeight)) return false;
    p.height = PLAYER.standHeight;
    this.mode = 'normal';
    this.events.onSlideEnd?.();
    return true;
  }

  private updateSlide(dt: number, inp: MoveInput): void {
    const p = this.physics;
    // jump out of the slide (needs room to stand up)
    if (this.jumpBuf > 0 && (p.grounded || this.coyote > 0) && p.hasHeadroom(PLAYER.standHeight)) {
      this.endSlide(true);
      this.doJump();
      this.slideSpeed = 0;
      p.vy = Math.max(p.vy - MOVE.gravityRise * dt, -MOVE.terminalVelocity);
      p.move(dt);
      return;
    }

    if (p.grounded) {
      this.slideAir = 0;
      // gentle steering + friction
      const wish = this.wishDirection(inp);
      if (wish.len > 0.1) {
        this.slideDirX += wish.x * SLIDE.steer * dt;
        this.slideDirZ += wish.z * SLIDE.steer * dt;
        const l = Math.hypot(this.slideDirX, this.slideDirZ);
        this.slideDirX /= l; this.slideDirZ /= l;
      }
      this.slideSpeed = Math.max(0, this.slideSpeed - SLIDE.friction * dt);
      this.slideTime += dt;
      // a tap still commits to a short slide; holding keeps it going until friction wins
      const wantsEnd = (!inp.slideHeld && this.slideTime > SLIDE.minTime) || this.slideSpeed < SLIDE.endSpeed;
      if (wantsEnd && this.endSlide(false)) {
        // stand up carrying the leftover momentum
        p.vx = this.slideDirX * this.slideSpeed;
        p.vz = this.slideDirZ * this.slideSpeed;
        this.runNormalMove(dt);
        return;
      }
      if (wantsEnd) this.slideSpeed = Math.max(this.slideSpeed, SLIDE.crawlSpeed); // trapped under a low obstacle: crawl out
      p.vx = this.slideDirX * this.slideSpeed;
      p.vz = this.slideDirZ * this.slideSpeed;
    } else {
      this.slideAir += dt;
      if (this.slideAir > SLIDE.airGrace && this.endSlide(false)) {
        this.runNormalMove(dt);
        return;
      }
    }

    p.vy = Math.max(p.vy - MOVE.gravityFall * dt, -MOVE.terminalVelocity);
    const was = p.grounded;
    const res = p.move(dt);
    if (!was && p.grounded) { this.sinceLanding = 0; this.lastLandImpact = res.landImpact; this.events.onLand?.(res.landImpact, false); }
    if (res.hitWallX || res.hitWallZ) {
      // slammed into something: keep whatever speed survived the collision
      this.slideSpeed = p.horizontalSpeed;
      if (this.slideSpeed > 0.1) { this.slideDirX = p.vx / this.slideSpeed; this.slideDirZ = p.vz / this.slideSpeed; }
      else if (this.endSlide(false)) return;
    }
  }

  /** helper: do the normal gravity + move for a step in which a mode just ended */
  private runNormalMove(dt: number): void {
    const p = this.physics;
    p.vy = Math.max(p.vy - MOVE.gravityFall * dt, -MOVE.terminalVelocity);
    p.move(dt);
  }

  // ----------------------------------------------------------------- wall running

  private tryStartWallRun(inp: MoveInput): boolean {
    const p = this.physics;
    if (this.wallRuns >= WALL.maxRuns || this.wallTimeLeft <= 0 || this.airTime < WALL.minAirTime) return false;
    if (inp.moveZ < 0.2) return false;
    if (p.horizontalSpeed < WALL.minSpeed) return false;
    const w = this.parkour.findWall(p);
    if (!w) return false;
    if (w.box.id === this.wallCooldownBox && this.wallCooldown > 0) return false;
    // velocity component towards the wall (wall normal points at the player)
    const vn = -(p.vx * w.nx + p.vz * w.nz);
    if (vn < -2) return false; // already peeling away
    const tvx = p.vx + w.nx * vn, tvz = p.vz + w.nz * vn;
    const ts = Math.hypot(tvx, tvz);
    if (ts < WALL.minSpeed) return false;
    // the player must be looking roughly along the wall
    const fx = -Math.sin(inp.yaw), fz = -Math.cos(inp.yaw);
    if ((fx * tvx + fz * tvz) / ts < 0.15) return false;

    this.mode = 'wallrun';
    this.wall = w;
    this.wallDirX = tvx / ts; this.wallDirZ = tvz / ts;
    this.wallSpeed = Math.min(Math.max(ts, WALL.runSpeed), WALL.maxSpeed);
    // which side is the wall on relative to the run direction? (+1 = right)
    const crossY = this.wallDirZ * (-w.nx) - this.wallDirX * (-w.nz);
    this.wallSide = crossY < 0 ? 1 : -1;
    this.wallRuns++;
    p.vy = Math.min(p.vy, 2.0);
    this.events.onWallRunStart?.(this.wallSide);
    return true;
  }

  private endWallRun(cooldown: boolean): void {
    if (this.wall && cooldown) { this.wallCooldownBox = this.wall.box.id; this.wallCooldown = WALL.cooldown; }
    this.mode = 'normal';
    this.wall = null;
    this.wallSide = 0;
    this.events.onWallRunEnd?.();
  }

  private updateWallRun(dt: number, inp: MoveInput): void {
    const p = this.physics;
    this.wallTimeLeft -= dt;
    const w = this.parkour.findWall(p);

    // jump away from the wall
    if (w && this.jumpBuf > 0) {
      p.vx = w.nx * WALL.jumpAway + this.wallDirX * Math.max(this.wallSpeed * 0.95, 8);
      p.vz = w.nz * WALL.jumpAway + this.wallDirZ * Math.max(this.wallSpeed * 0.95, 8);
      p.vy = WALL.jumpUp;
      this.jumpBuf = 0;
      this.jumping = true;
      this.endWallRun(true);
      this.events.onWallJump?.();
      p.move(dt);
      return;
    }
    if (!w || this.wallTimeLeft <= 0 || inp.moveZ < 0.1 || p.grounded) {
      // keep the run's momentum when leaving the wall (end of wall, timeout or released W)
      p.vx = this.wallDirX * this.wallSpeed;
      p.vz = this.wallDirZ * this.wallSpeed;
      this.endWallRun(!!w);
      this.runNormalMove(dt);
      return;
    }
    this.wall = w;
    // run along the wall, pressed lightly into it so we stay latched
    p.vx = this.wallDirX * this.wallSpeed - w.nx * WALL.stick;
    p.vz = this.wallDirZ * this.wallSpeed - w.nz * WALL.stick;
    p.vy = Math.max(p.vy - WALL.gravity * dt, -WALL.maxFall);
    const res = p.move(dt);
    if (res.hitWallX && Math.abs(w.nx) < 0.5) {
      // ran into a wall head-on: stop the run
      this.endWallRun(true);
      return;
    }
    if (res.hitWallZ && Math.abs(w.nz) < 0.5) { this.endWallRun(true); return; }
    if (p.grounded) { this.endWallRun(false); this.onLanded(res.landImpact, inp); }
  }

  // ----------------------------------------------------------------- vault + mantle (scripted)

  private facing(inp: MoveInput): { x: number; z: number } {
    return { x: -Math.sin(inp.yaw), z: -Math.cos(inp.yaw) };
  }

  private tryVault(inp: MoveInput): void {
    const p = this.physics;
    const f = this.facing(inp);
    const speed = p.horizontalSpeed;
    const vault = this.parkour.planVault(p, f.x, f.z, speed);
    if (vault) { this.beginScript(vault, speed); this.vaultBuf = 0; this.events.onVault?.(); return; }
    // not vaultable: if it is a tall ledge, climb it instead
    const mantle = this.parkour.planMantle(p, f.x, f.z, 0.7);
    if (mantle) { this.beginScript(mantle, speed); this.vaultBuf = 0; this.events.onMantle?.(); }
  }

  private tryAutoMantle(inp: MoveInput): void {
    const p = this.physics;
    if (p.vy < MANTLE.minFallSpeed || this.airTime < 0.05) return;
    const s = p.horizontalSpeed;
    if (s < 2 && inp.moveZ < 0.2) return;
    const f = this.facing(inp);
    let dx = f.x, dz = f.z;
    if (s > 2) { dx = p.vx / s; dz = p.vz / s; }
    const plan = this.parkour.planMantle(p, dx, dz);
    if (plan) { this.beginScript(plan, s); this.events.onMantle?.(); }
  }

  private beginScript(plan: ScriptedMove, speedBefore: number): void {
    const p = this.physics;
    this.script = plan;
    this.scriptT = 0;
    this.scriptProgress = 0;
    this.mode = plan.kind;
    p.height = PLAYER.standHeight;
    p.vx = p.vy = p.vz = 0;
    this.scriptExitSpeed = plan.kind === 'vault'
      ? Math.min(MOVE.sprintSpeed + 1, Math.max(speedBefore * 0.97, 6.5))
      : Math.min(7, Math.max(4.5, speedBefore * 0.55));
  }

  private updateScripted(dt: number): void {
    const s = this.script;
    const p = this.physics;
    if (!s) { this.mode = 'normal'; return; }
    this.scriptT += dt / s.duration;
    const u = Math.min(1, this.scriptT);
    this.scriptProgress = u;
    const ease = (t: number) => t * t * (3 - 2 * t);
    if (s.kind === 'vault') {
      const h = 0.35 * u + 0.65 * ease(u);
      p.x = s.sx + (s.ex - s.sx) * h;
      p.z = s.sz + (s.ez - s.sz) * h;
      const climb = ease(Math.min(1, u / 0.45));
      p.y = s.sy + (s.ey - s.sy) * climb;
    } else {
      const rise = Math.min(1, u / 0.6);
      p.y = s.sy + (s.ey - s.sy) * (1 - (1 - rise) * (1 - rise));
      const fwd = ease(Math.max(0, (u - 0.5) / 0.5));
      p.x = s.sx + (s.ex - s.sx) * fwd;
      p.z = s.sz + (s.ez - s.sz) * fwd;
    }
    if (this.scriptT >= 1) {
      p.x = s.ex; p.y = s.ey; p.z = s.ez;
      p.vx = s.dirX * this.scriptExitSpeed;
      p.vz = s.dirZ * this.scriptExitSpeed;
      p.vy = 0;
      this.mode = 'normal';
      this.script = null;
      this.scriptProgress = 0;
      p.unstick();
      this.coyote = 0;
    }
  }

  // ----------------------------------------------------------------- footsteps / body phase

  private updateStride(dt: number): void {
    const p = this.physics;
    const s = p.horizontalSpeed;
    const onGround = p.grounded && this.mode === 'normal';
    const onWall = this.mode === 'wallrun';
    if ((onGround && s > 1.2) || onWall) {
      const stride = onWall ? 1.5 : this.sprinting ? 2.5 : 1.9;
      this.strideDist += s * dt;
      this.stridePhase += (s * dt) / stride * Math.PI;
      if (this.strideDist >= stride) {
        this.strideDist -= stride;
        this.events.onFootstep?.(this.sprinting, onWall);
      }
    } else if (!onGround && !onWall) {
      this.strideDist = 0;
    }
  }
}
