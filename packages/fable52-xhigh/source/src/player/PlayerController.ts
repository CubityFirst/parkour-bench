import type { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem } from './ParkourSystem';
import type { LedgeHit, VaultHit, WallHit } from './ParkourSystem';
import { MoveResult, PlayerPhysics } from './PlayerPhysics';
import type { Body } from './PlayerPhysics';
import type { InputFrame, MoveState, PlayerEvent } from './PlayerState';
import { Tuning } from './PlayerTuning';

/** A short scripted move (vault or mantle) made of two straight legs. */
interface ScriptedMove {
  t: number;
  timeA: number;
  timeB: number;
  sx: number;
  sy: number;
  sz: number;
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  exitVx: number;
  exitVz: number;
  exitGrounded: boolean;
  crouch: boolean;
}

/**
 * The player's movement state machine.
 *
 * `step` advances exactly one fixed timestep. It reads an InputFrame, never
 * the keyboard, so the same code is driven by the player, by the route bot
 * and by the tests.
 */
export class PlayerController {
  readonly body: Body = { x: 0, y: 0, z: 0, height: Tuning.standHeight };
  /** Position at the start of the last step, for render interpolation. */
  prevX = 0;
  prevY = 0;
  prevZ = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  state: MoveState = 'air';
  /** Look yaw in radians. Set by the camera before each step. */
  yaw = 0;
  /** Events raised since they were last drained. */
  readonly events: PlayerEvent[] = [];

  /** -1 wall on the left, +1 on the right, 0 when not wall running. */
  wallSide = 0;
  /** 0..1 progress through the current vault or mantle. */
  moveProgress = 0;
  /** 0..1 position within the current stride. Drives head bob and footsteps. */
  stridePhase = 0;
  /** Seconds since the feet left the ground. */
  airTime = 0;
  /** Vertical position change caused by step-ups, for the camera to smooth. */
  stepOffset = 0;

  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  private readonly res = new MoveResult();

  private coyote = 0;
  private jumpBuffer = 0;
  private vaultBuffer = 0;
  private slideBuffer = 0;
  private jumpCut = false;
  private slideTime = 0;
  private slideBoostCd = 0;
  private wall: WallHit | null = null;
  private wallTime = 0;
  private wallDuration = 0;
  private wallCd = 0;
  private wallChain = 0;
  private wallBlockedKey = -1;
  private wallCoyote = 0;
  private wallDropTimer = 0;
  private mantleCd = 0;
  private readonly mv: ScriptedMove = {
    t: 0,
    timeA: 0,
    timeB: 0,
    sx: 0,
    sy: 0,
    sz: 0,
    ax: 0,
    ay: 0,
    az: 0,
    bx: 0,
    by: 0,
    bz: 0,
    exitVx: 0,
    exitVz: 0,
    exitGrounded: true,
    crouch: false,
  };
  private wishX = 0;
  private wishZ = 0;
  private wishMag = 0;

  constructor(readonly world: CollisionWorld) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.physics);
  }

  get speed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  get grounded(): boolean {
    return this.state === 'ground' || this.state === 'crouch' || this.state === 'slide';
  }

  /** Places the player and clears all velocity and movement state. */
  teleport(x: number, y: number, z: number, yaw: number): void {
    const b = this.body;
    b.x = x;
    b.y = y;
    b.z = z;
    b.height = Tuning.standHeight;
    this.prevX = x;
    this.prevY = y;
    this.prevZ = z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = yaw;
    this.state = 'air';
    this.wall = null;
    this.wallSide = 0;
    this.moveProgress = 0;
    this.stridePhase = 0;
    this.airTime = 0;
    this.stepOffset = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.vaultBuffer = 0;
    this.slideBuffer = 0;
    this.jumpCut = false;
    this.slideTime = 0;
    this.slideBoostCd = 0;
    this.wallTime = 0;
    this.wallCd = 0;
    this.wallChain = 0;
    this.wallBlockedKey = -1;
    this.wallCoyote = 0;
    this.wallDropTimer = 0;
    this.mantleCd = 0;
    this.events.length = 0;
    // Settle onto the floor right away so a respawn never starts with a fall.
    if (this.physics.snapDown(b, 0.6) >= 0) this.state = 'ground';
    this.prevY = b.y;
  }

  /** Advances the simulation by one fixed timestep. */
  step(dt: number, input: InputFrame): void {
    const b = this.body;
    this.prevX = b.x;
    this.prevY = b.y;
    this.prevZ = b.z;
    this.stepOffset = 0;

    this.jumpBuffer = input.jumpPressed ? Tuning.jumpBufferTime : Math.max(0, this.jumpBuffer - dt);
    this.vaultBuffer = input.vaultPressed
      ? Tuning.vaultBufferTime
      : Math.max(0, this.vaultBuffer - dt);
    this.slideBuffer = input.slidePressed
      ? Tuning.slideGraceTime
      : Math.max(0, this.slideBuffer - dt);
    this.slideBoostCd = Math.max(0, this.slideBoostCd - dt);
    this.wallCd = Math.max(0, this.wallCd - dt);
    this.mantleCd = Math.max(0, this.mantleCd - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.computeWish(input);

    switch (this.state) {
      case 'ground':
      case 'crouch':
        this.stepGround(dt, input);
        break;
      case 'slide':
        this.stepSlide(dt, input);
        break;
      case 'air':
        this.stepAir(dt, input);
        break;
      case 'wallrun':
        this.stepWallRun(dt, input);
        break;
      case 'vault':
      case 'mantle':
        this.stepScripted(dt);
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // Ground
  // ---------------------------------------------------------------------------

  private stepGround(dt: number, input: InputFrame): void {
    const b = this.body;

    if (this.state === 'crouch' && !input.slide && this.canStand()) {
      this.state = 'ground';
      b.height = Tuning.standHeight;
    }

    if (this.state === 'ground') {
      if (this.vaultBuffer > 0 && (this.tryVault() || this.tryClimb())) return;

      if (this.slideBuffer > 0 || input.slide) {
        if (this.speed >= Tuning.slideMinSpeed && this.slideBuffer > 0) {
          this.startSlide();
          this.stepSlide(dt, input);
          return;
        }
        if (input.slide && this.speed < Tuning.slideMinSpeed) {
          this.state = 'crouch';
          b.height = Tuning.crouchHeight;
        }
      }
    }

    if (this.jumpBuffer > 0 && (this.state === 'ground' || this.canStand())) {
      this.doJump(Tuning.jumpSpeed);
      this.stepAir(dt, input);
      return;
    }

    this.accelerateOnGround(dt, input);

    const res = this.res;
    this.physics.move(b, this.vx * dt, 0, this.vz * dt, true, res);
    if (res.hitX) this.vx = 0;
    if (res.hitZ) this.vz = 0;
    this.stepOffset += res.stepDelta;

    // Stay glued to the floor over small drops. With nothing below, start falling.
    const drop = this.physics.snapDown(b, Tuning.stepHeight + 0.05);
    if (drop < 0) {
      this.leaveGround();
      return;
    }
    this.stepOffset -= drop;
    this.advanceStride(dt, false);
  }

  /**
   * Momentum based ground movement. Velocity is split into the part along the
   * wish direction and the part across it: the across part is shed quickly
   * (and partly carried into the new heading), the along part accelerates
   * towards the target speed, or bleeds off slowly when it is above it.
   */
  private accelerateOnGround(dt: number, input: InputFrame): void {
    const crouching = this.state === 'crouch';
    const sprinting = !crouching && input.sprint && input.moveZ > 0;
    let target = crouching
      ? Tuning.crouchSpeed
      : sprinting
        ? Tuning.sprintMaxSpeed
        : Tuning.walkSpeed;
    if (input.moveZ < 0) target *= Tuning.backpedalFactor;
    target *= this.wishMag;

    if (this.wishMag > 0) {
      const wx = this.wishX;
      const wz = this.wishZ;
      let along = this.vx * wx + this.vz * wz;
      let latX = this.vx - along * wx;
      let latZ = this.vz - along * wz;
      const latLen = Math.hypot(latX, latZ);
      if (latLen > 1e-4) {
        const shed = Math.min(latLen, Tuning.turnGrip * dt);
        const keep = (latLen - shed) / latLen;
        latX *= keep;
        latZ *= keep;
        if (along > 0) along += shed * Tuning.turnRedirect;
      }
      if (along < 0) {
        along = Math.min(along + Tuning.brakeAccel * dt, target);
      } else if (along < target) {
        along = Math.min(target, along + groundAccel(along) * dt);
      } else {
        along = Math.max(target, along - Tuning.overspeedDecel * dt);
      }
      this.vx = wx * along + latX;
      this.vz = wz * along + latZ;
    } else {
      const speed = this.speed;
      if (speed > 0) {
        const next = Math.max(0, speed - Tuning.stopDecel * dt);
        const k = next / speed;
        this.vx *= k;
        this.vz *= k;
      }
    }
  }

  private leaveGround(): void {
    const wasSliding = this.state === 'slide';
    this.state = 'air';
    this.coyote = Tuning.coyoteTime;
    this.airTime = 0;
    this.jumpCut = false;
    this.vy = 0;
    if (wasSliding) this.events.push({ type: 'slideEnd' });
  }

  private doJump(speed: number): void {
    if (this.state === 'slide') this.events.push({ type: 'slideEnd' });
    this.body.height = Tuning.standHeight;
    this.vy = speed;
    this.state = 'air';
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCut = true;
    this.airTime = 0;
    this.events.push({ type: 'jump' });
  }

  // ---------------------------------------------------------------------------
  // Air
  // ---------------------------------------------------------------------------

  private stepAir(dt: number, input: InputFrame): void {
    const b = this.body;
    this.airTime += dt;
    this.coyote -= dt;

    if (this.jumpBuffer > 0) {
      if (this.coyote > 0 && this.canStand()) {
        // Coyote time: a jump pressed just after running off an edge still counts.
        this.doJump(Tuning.jumpSpeed);
      } else if (this.wallCoyote > 0 && this.wall) {
        this.wallJump(this.wall);
      }
    }

    // Variable jump height: letting go of jump early cuts the rise short.
    if (this.jumpCut) {
      if (this.vy <= 0) this.jumpCut = false;
      else if (!input.jump) {
        this.vy *= Tuning.jumpCutFactor;
        this.jumpCut = false;
      }
    }

    // Limited air control: steer, but never gain speed beyond what you took off with.
    if (this.wishMag > 0) {
      const before = this.speed;
      this.vx += this.wishX * Tuning.airAccel * this.wishMag * dt;
      this.vz += this.wishZ * Tuning.airAccel * this.wishMag * dt;
      const cap = Math.max(before, Tuning.airMinControlSpeed);
      const after = this.speed;
      if (after > cap) {
        const k = cap / after;
        this.vx *= k;
        this.vz *= k;
      }
    }

    this.vy = Math.max(this.vy - Tuning.gravity * dt, -Tuning.terminalVelocity);
    if (b.height < Tuning.standHeight && this.canStand()) b.height = Tuning.standHeight;

    const preVx = this.vx;
    const preVz = this.vz;
    const preVy = this.vy;
    const res = this.res;
    // Near the top of a jump or on the way down, a ledge at toe height is stepped onto.
    this.physics.move(b, this.vx * dt, this.vy * dt, this.vz * dt, this.vy <= 2, res);
    this.stepOffset += res.stepDelta;
    if (res.hitUp && this.vy > 0) this.vy = 0;
    if (res.hitDown) {
      this.land(input, preVy);
      return;
    }
    if (res.hitX) this.vx = 0;
    if (res.hitZ) this.vz = 0;

    if (this.mantleCd <= 0 && this.vy < 7 && this.vy > -18) {
      if (this.tryMantle(res.hitX, res.hitZ, preVx, preVz)) return;
    }
    this.tryStartWallRun(input, preVx, preVz);
  }

  private land(input: InputFrame, vyBefore: number): void {
    const impact = Math.max(0, -vyBefore);
    this.vy = 0;
    this.state = 'ground';
    this.wallChain = 0;
    this.wallBlockedKey = -1;
    this.wall = null;
    this.wallSide = 0;
    this.airTime = 0;
    this.coyote = 0;
    this.jumpCut = false;

    const hard = impact > Tuning.hardLandingSpeed;
    // Sliding out of a landing keeps the momentum a hard landing would cost.
    const wantSlide = (this.slideBuffer > 0 || input.slide) && this.speed >= Tuning.slideMinSpeed;
    if (hard && !wantSlide) {
      this.vx *= Tuning.hardLandingKeep;
      this.vz *= Tuning.hardLandingKeep;
    }
    this.events.push({ type: 'land', impact, hard: hard && !wantSlide });
    if (wantSlide) this.startSlide();
  }

  // ---------------------------------------------------------------------------
  // Slide
  // ---------------------------------------------------------------------------

  private startSlide(): void {
    let speed = this.speed;
    if (this.slideBoostCd <= 0 && speed < Tuning.slideMaxSpeed) {
      const boosted = Math.min(speed + Tuning.slideBoost, Tuning.slideMaxSpeed);
      const k = boosted / Math.max(speed, 1e-4);
      this.vx *= k;
      this.vz *= k;
      speed = boosted;
      this.slideBoostCd = Tuning.slideBoostCooldown;
    }
    this.state = 'slide';
    this.body.height = Tuning.crouchHeight;
    this.slideTime = 0;
    this.slideBuffer = 0;
    this.events.push({ type: 'slideStart' });
  }

  private stepSlide(dt: number, input: InputFrame): void {
    const b = this.body;
    this.slideTime += dt;

    if (this.vaultBuffer > 0 && this.canStand() && this.tryVault()) return;

    if (this.jumpBuffer > 0 && this.canStand()) {
      this.doJump(Tuning.jumpSpeed * Tuning.slideJumpFactor);
      this.stepAir(dt, input);
      return;
    }

    let speed = this.speed;
    if (speed > 1e-4) {
      // Friction: light at first so the slide carries, then it bites.
      const friction = this.slideTime < 0.45 ? Tuning.slideFrictionEarly : Tuning.slideFriction;
      const next = Math.max(0, speed - friction * dt);
      let dirX = this.vx / speed;
      let dirZ = this.vz / speed;
      // A little steering towards where the player is looking.
      const lookX = -Math.sin(this.yaw);
      const lookZ = -Math.cos(this.yaw);
      const cross = dirX * lookZ - dirZ * lookX;
      const dot = dirX * lookX + dirZ * lookZ;
      if (dot > -0.2) {
        const angle = Math.atan2(cross, dot);
        const turn = clamp(angle, -Tuning.slideSteerRate * dt, Tuning.slideSteerRate * dt);
        const c = Math.cos(turn);
        const s = Math.sin(turn);
        const rx = dirX * c - dirZ * s;
        const rz = dirX * s + dirZ * c;
        dirX = rx;
        dirZ = rz;
      }
      this.vx = dirX * next;
      this.vz = dirZ * next;
      speed = next;
    }

    const res = this.res;
    this.physics.move(b, this.vx * dt, 0, this.vz * dt, true, res);
    if (res.hitX) this.vx = 0;
    if (res.hitZ) this.vz = 0;
    this.stepOffset += res.stepDelta;
    const drop = this.physics.snapDown(b, Tuning.stepHeight + 0.05);
    if (drop < 0) {
      this.leaveGround();
      return;
    }
    this.stepOffset -= drop;

    speed = this.speed;
    const released = !input.slide && this.slideTime >= Tuning.slideMinTime;
    // A tapped slide keeps going when a low ceiling is just ahead, so tapping
    // a moment early does not stand the player up into the obstacle.
    const headroom = this.canStand() && !this.lowCeilingAhead();
    if (speed < Tuning.slideEndSpeed || this.slideTime > Tuning.slideMaxTime || (released && headroom)) {
      // Under a low ceiling the player stays crouched instead of getting stuck.
      this.events.push({ type: 'slideEnd' });
      if (headroom && !(input.slide && speed < Tuning.slideEndSpeed)) {
        this.state = 'ground';
        b.height = Tuning.standHeight;
      } else {
        this.state = 'crouch';
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Wall run
  // ---------------------------------------------------------------------------

  private tryStartWallRun(input: InputFrame, preVx: number, preVz: number): boolean {
    if (this.wallCd > 0 || this.airTime < Tuning.wallRunMinAirTime) return false;
    if (input.moveZ <= 0 || this.wallChain >= Tuning.wallRunMaxChain) return false;
    if (this.vy < -Tuning.wallRunMaxFallSpeed) return false;
    const speed = Math.hypot(preVx, preVz);
    if (speed < Tuning.wallRunMinSpeed) return false;

    const b = this.body;
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    const hit = this.parkour.findWall(b.x, b.y, b.z, preVx, preVz, lookX, lookZ, this.wallBlockedKey);
    if (!hit) return false;

    // Not when a floor is right under the feet: that is just running past a wall.
    const r = Tuning.radius;
    if (this.world.overlaps(b.x - r, b.y - 0.55, b.z - r, b.x + r, b.y - 0.02, b.z + r)) return false;

    this.wall = hit;
    this.wallSide = hit.side;
    this.state = 'wallrun';
    this.wallTime = 0;
    this.wallDropTimer = 0;
    this.wallChain++;
    // Each wall run in a chain is shorter than the last.
    this.wallDuration =
      Tuning.wallRunDuration * (this.wallChain === 1 ? 1 : this.wallChain === 2 ? 0.85 : 0.7);

    // Carry most of the approach speed into the run, even from an angled entry.
    const along = Math.abs(preVx * hit.tx + preVz * hit.tz);
    const carried = Math.min(Math.max(along, speed * 0.92), Tuning.wallRunMaxSpeed);
    this.vx = hit.tx * carried;
    this.vz = hit.tz * carried;
    if (this.vy > Tuning.wallRunEntryMaxVy) this.vy = Tuning.wallRunEntryMaxVy;
    else if (this.vy < Tuning.wallRunEntryMinVy) this.vy = Math.max(this.vy * 0.35, -3);

    // Close the gap to the wall.
    if (hit.gap > 0) {
      this.physics.move(b, -hit.nx * hit.gap, 0, -hit.nz * hit.gap, false, this.res);
    }
    this.jumpCut = false;
    this.events.push({ type: 'wallrunStart', side: hit.side });
    return true;
  }

  private stepWallRun(dt: number, input: InputFrame): void {
    const b = this.body;
    const wall = this.wall;
    if (!wall) {
      this.state = 'air';
      return;
    }
    this.wallTime += dt;
    this.airTime += dt;

    if (this.jumpBuffer > 0) {
      this.wallJump(wall);
      return;
    }

    this.wallDropTimer = input.moveZ > 0 ? 0 : this.wallDropTimer + dt;
    if (
      this.wallDropTimer > 0.12 ||
      input.slidePressed ||
      this.wallTime >= this.wallDuration ||
      !this.parkour.wallContinues(b.x, b.y, b.z, wall)
    ) {
      this.endWallRun(true);
      return;
    }

    let along = this.vx * wall.tx + this.vz * wall.tz;
    if (along < Tuning.wallRunSpeed) {
      along = Math.min(Tuning.wallRunSpeed, along + Tuning.wallRunAccel * dt);
    } else {
      along = Math.max(Tuning.wallRunSpeed, along - Tuning.wallRunDrag * dt);
    }

    // Light gravity for most of the run, then it ramps up so the run has to end.
    const k = this.wallTime / this.wallDuration;
    const gravity =
      k < Tuning.wallRunSustain
        ? Tuning.wallRunGravity
        : Tuning.wallRunGravity +
          ((Tuning.wallRunGravityEnd - Tuning.wallRunGravity) * (k - Tuning.wallRunSustain)) /
            (1 - Tuning.wallRunSustain);
    this.vy -= gravity * dt;

    const res = this.res;
    // A small push into the wall keeps the collider in contact with it.
    this.physics.move(
      b,
      (wall.tx * along - wall.nx) * dt,
      this.vy * dt,
      (wall.tz * along - wall.nz) * dt,
      false,
      res,
    );
    this.vx = wall.tx * along;
    this.vz = wall.tz * along;
    if (res.hitUp && this.vy > 0) this.vy = 0;
    if (res.hitDown) {
      const vyBefore = this.vy;
      this.events.push({ type: 'wallrunEnd' });
      this.land(input, vyBefore);
      return;
    }
    // Blocked along the direction of travel: the run is over.
    const blocked = wall.nx !== 0 ? res.hitZ : res.hitX;
    if (blocked) {
      this.vx = 0;
      this.vz = 0;
      this.endWallRun(false);
      return;
    }
    this.advanceStride(dt, true);
  }

  private endWallRun(allowLateJump: boolean): void {
    const wall = this.wall;
    this.state = 'air';
    this.wallSide = 0;
    this.wallCd = Tuning.wallRunCooldown;
    this.wallCoyote = allowLateJump ? Tuning.wallCoyoteTime : 0;
    this.coyote = 0;
    this.jumpCut = false;
    if (wall) {
      this.wallBlockedKey = wall.key;
      this.vx += wall.nx * 0.6;
      this.vz += wall.nz * 0.6;
    }
    this.events.push({ type: 'wallrunEnd' });
  }

  /** Kicks away from the wall. Looking away from the wall pushes further out. */
  private wallJump(wall: WallHit): void {
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    const lookOut = clamp(lookX * wall.nx + lookZ * wall.nz, 0, 1);
    const along =
      Math.max(this.vx * wall.tx + this.vz * wall.tz, Tuning.wallRunSpeed * 0.9) *
      (1 - 0.3 * lookOut);
    const out = Tuning.wallJumpOut + Tuning.wallJumpLookOut * lookOut;
    if (this.state === 'wallrun') this.events.push({ type: 'wallrunEnd' });
    this.vx = wall.tx * along + wall.nx * out;
    this.vz = wall.tz * along + wall.nz * out;
    this.vy = Tuning.wallJumpUp;
    this.state = 'air';
    this.wallSide = 0;
    this.wallCd = 0.18;
    this.wallBlockedKey = wall.key;
    this.wallCoyote = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCut = false;
    this.airTime = 0.1;
    this.events.push({ type: 'wallJump' });
  }

  // ---------------------------------------------------------------------------
  // Vault, climb and mantle
  // ---------------------------------------------------------------------------

  /** Vault over (or hop onto) a low obstacle straight ahead. */
  private tryVault(): boolean {
    const b = this.body;
    let speed = this.speed;
    let dirX: number;
    let dirZ: number;
    if (speed > 1.5) {
      dirX = this.vx / speed;
      dirZ = this.vz / speed;
    } else {
      dirX = -Math.sin(this.yaw);
      dirZ = -Math.cos(this.yaw);
    }
    const hit = this.parkour.findVault(b.x, b.y, b.z, Tuning.standHeight, dirX, dirZ, speed);
    if (!hit) return false;
    speed = clamp(speed, Tuning.vaultExitMinSpeed, Tuning.vaultMaxExitSpeed);
    this.beginVault(hit, speed);
    return true;
  }

  private beginVault(hit: VaultHit, speed: number): void {
    const b = this.body;
    const mv = this.mv;
    const feet = hit.top + 0.04;
    const lead = Math.max(0, hit.frontDist - 0.03);
    mv.t = 0;
    mv.sx = b.x;
    mv.sy = b.y;
    mv.sz = b.z;
    // Leg A: rise to the top of the obstacle while closing the distance to it.
    mv.ax = b.x + hit.dirX * lead;
    mv.ay = feet;
    mv.az = b.z + hit.dirZ * lead;
    mv.timeA = clamp(lead / speed, 0.09, 0.2);
    // Leg B: cross the top at full speed.
    mv.bx = b.x + hit.dirX * hit.endDist;
    mv.by = feet;
    mv.bz = b.z + hit.dirZ * hit.endDist;
    mv.timeB = Math.max(0.06, (hit.endDist - lead) / speed);
    mv.exitVx = hit.dirX * speed;
    mv.exitVz = hit.dirZ * speed;
    mv.exitGrounded = !hit.over;
    mv.crouch = hit.crouch;
    if (this.state === 'slide') this.events.push({ type: 'slideEnd' });
    this.state = 'vault';
    this.vaultBuffer = 0;
    this.moveProgress = 0;
    this.vx = mv.exitVx;
    this.vz = mv.exitVz;
    this.vy = 0;
    b.height = Tuning.crouchHeight;
    this.events.push({ type: 'vault', climb: !hit.over });
  }

  /** Pull up onto a ledge that is too tall to vault but within standing reach. */
  private tryClimb(): boolean {
    const b = this.body;
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    const dirX = Math.abs(lookX) >= Math.abs(lookZ) ? Math.sign(lookX) : 0;
    const dirZ = dirX === 0 ? Math.sign(lookZ) : 0;
    const ledge = this.parkour.findLedge(b.x, b.y, b.z, b.height, dirX, dirZ, Tuning.mantleReach);
    if (!ledge || ledge.top - b.y < Tuning.vaultMaxHeight) return false;
    this.vaultBuffer = 0;
    this.beginMantle(ledge, this.vx * dirX + this.vz * dirZ);
    return true;
  }

  /**
   * Ledge recovery. While airborne and pressing into (or flying into) a wall
   * whose top is within arm's reach, grab the edge and pull up.
   */
  private tryMantle(hitX: boolean, hitZ: boolean, preVx: number, preVz: number): boolean {
    const b = this.body;
    for (let axis = 0; axis < 2; axis++) {
      const hit = axis === 0 ? hitX : hitZ;
      const pre = axis === 0 ? preVx : preVz;
      const wish = (axis === 0 ? this.wishX : this.wishZ) * this.wishMag;
      let dir = 0;
      if (hit && Math.abs(pre) > 1.5 && wish * Math.sign(pre) > -0.15) dir = Math.sign(pre);
      else if (Math.abs(wish) > 0.55) dir = Math.sign(wish);
      if (dir === 0) continue;
      const dirX = axis === 0 ? dir : 0;
      const dirZ = axis === 0 ? 0 : dir;
      const ledge = this.parkour.findLedge(b.x, b.y, b.z, b.height, dirX, dirZ, Tuning.mantleReach);
      if (!ledge) continue;
      this.beginMantle(ledge, Math.abs(pre));
      return true;
    }
    return false;
  }

  private beginMantle(ledge: LedgeHit, entrySpeed: number): void {
    const b = this.body;
    const mv = this.mv;
    const feet = ledge.top + 0.02;
    const rise = Math.max(0, feet - b.y);
    mv.t = 0;
    mv.sx = b.x;
    mv.sy = b.y;
    mv.sz = b.z;
    // Leg A: straight up the face. Leg B: forward onto the ledge.
    mv.ax = b.x;
    mv.ay = feet;
    mv.az = b.z;
    mv.timeA = 0.1 + 0.24 * clamp(rise / Tuning.mantleReach, 0, 1);
    mv.bx = ledge.x;
    mv.by = feet;
    mv.bz = ledge.z;
    mv.timeB = 0.13;
    const exit = clamp(2.6 + Math.max(0, entrySpeed) * 0.5, 3.2, 6.2);
    mv.exitVx = ledge.dirX * exit;
    mv.exitVz = ledge.dirZ * exit;
    mv.exitGrounded = true;
    mv.crouch = ledge.crouch;
    if (this.state === 'wallrun') this.events.push({ type: 'wallrunEnd' });
    this.state = 'mantle';
    this.wallSide = 0;
    this.wall = null;
    this.moveProgress = 0;
    this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.events.push({ type: 'mantle', height: rise });
  }

  /**
   * Plays back a vault or mantle. The path was checked for clearance when the
   * move started, so collision is not needed until it hands back to physics.
   */
  private stepScripted(dt: number): void {
    const b = this.body;
    const mv = this.mv;
    mv.t += dt;
    const total = mv.timeA + mv.timeB;
    this.moveProgress = Math.min(1, mv.t / total);

    if (mv.t < mv.timeA) {
      const u = mv.t / mv.timeA;
      const rise = 1 - (1 - u) * (1 - u);
      b.x = mv.sx + (mv.ax - mv.sx) * u;
      b.z = mv.sz + (mv.az - mv.sz) * u;
      b.y = mv.sy + (mv.ay - mv.sy) * rise;
      return;
    }
    if (mv.t < total) {
      const u = (mv.t - mv.timeA) / mv.timeB;
      if (mv.crouch) b.height = Tuning.crouchHeight;
      b.x = mv.ax + (mv.bx - mv.ax) * u;
      b.z = mv.az + (mv.bz - mv.az) * u;
      b.y = mv.ay + (mv.by - mv.ay) * u;
      return;
    }

    b.x = mv.bx;
    b.y = mv.by;
    b.z = mv.bz;
    this.vx = mv.exitVx;
    this.vz = mv.exitVz;
    this.vy = 0;
    this.moveProgress = 0;
    this.mantleCd = Tuning.mantleCooldown;
    this.airTime = 0;
    this.coyote = 0;
    this.jumpCut = false;
    if (this.canStand()) {
      b.height = Tuning.standHeight;
      this.state = mv.exitGrounded ? 'ground' : 'air';
    } else {
      b.height = Tuning.crouchHeight;
      this.state = mv.exitGrounded ? 'crouch' : 'air';
    }
    if (mv.exitGrounded) {
      this.wallChain = 0;
      this.wallBlockedKey = -1;
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  private canStand(): boolean {
    const b = this.body;
    return (
      b.height >= Tuning.standHeight ||
      this.physics.fits(b.x, b.y + 0.001, b.z, Tuning.standHeight - 0.001)
    );
  }

  /** True when the path just ahead only fits a crouched body. */
  private lowCeilingAhead(): boolean {
    const speed = this.speed;
    if (speed < 1) return false;
    const b = this.body;
    const dirX = this.vx / speed;
    const dirZ = this.vz / speed;
    const reach = Math.max(0.6, speed * 0.3);
    for (let s = 0.3; s <= reach; s += 0.3) {
      const x = b.x + dirX * s;
      const z = b.z + dirZ * s;
      if (this.physics.fits(x, b.y + 0.05, z, Tuning.standHeight - 0.05)) continue;
      return this.physics.fits(x, b.y + 0.05, z, Tuning.crouchHeight - 0.05);
    }
    return false;
  }

  private computeWish(input: InputFrame): void {
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    // Forward is (-sin, -cos), right is (cos, -sin).
    let wx = -sin * input.moveZ + cos * input.moveX;
    let wz = -cos * input.moveZ - sin * input.moveX;
    const len = Math.hypot(wx, wz);
    if (len > 1e-4) {
      wx /= len;
      wz /= len;
      this.wishMag = Math.min(1, len);
    } else {
      wx = 0;
      wz = 0;
      this.wishMag = 0;
    }
    this.wishX = wx;
    this.wishZ = wz;
  }

  private advanceStride(dt: number, onWall: boolean): void {
    const speed = this.speed;
    if (speed < 0.6) {
      this.stridePhase = 0;
      return;
    }
    const strideLength = onWall ? 1.7 : 0.75 + 0.14 * speed;
    this.stridePhase += (speed * dt) / strideLength;
    if (this.stridePhase >= 1) {
      this.stridePhase -= Math.floor(this.stridePhase);
      if (this.state !== 'crouch') this.events.push({ type: 'step', wall: onWall, speed });
    }
  }
}

/** Fast up to a jog, steady up to sprint speed, then a slow build to top speed. */
function groundAccel(along: number): number {
  if (along < Tuning.walkSpeed) return Tuning.accelLow;
  if (along < Tuning.sprintBaseSpeed) {
    const k = (along - Tuning.walkSpeed) / (Tuning.sprintBaseSpeed - Tuning.walkSpeed);
    return Tuning.accelMidStart + (Tuning.accelMidEnd - Tuning.accelMidStart) * k;
  }
  return Tuning.accelFlow;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
