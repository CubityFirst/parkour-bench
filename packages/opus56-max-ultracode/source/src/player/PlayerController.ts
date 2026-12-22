import { TUNING } from './tuning';
import { ParkourSystem, sampleScript, type Motion } from './ParkourSystem';
import { Swing } from './Swing';
import { PlayerPhysics, type MoveResult } from './PlayerPhysics';
import { PlayerState, type MoveMode, type PlayerEvent, type PlayerIntent, type ScriptedMove } from './PlayerState';
import type { CollisionWorld, SurfaceKind, WallFace } from '../world/CollisionWorld';
import type { Zipline } from '../world/Zipline';

const { body: BODY, run: RUN, jump: JUMP, air: AIR, land: LAND, slide: SLIDE, momentum: MOMENTUM } = TUNING;
const { wallRun: WALL, vault: VAULT, zipline: ZIP } = TUNING;

/** Contextual action the runner could take right now, for on-screen hints. */
export type ActionPrompt = 'vault' | 'zipline' | null;

/**
 * Turns player intent into movement, one fixed step at a time.
 *
 * Each step: refresh input buffers, let the current mode react to them, apply
 * its forces, then move through the world and handle what was hit.
 */
export class PlayerController {
  readonly body = new PlayerState();
  /** Events since the last time the game drained this list. */
  readonly events: PlayerEvent[] = [];

  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;

  /** Seconds left in which a recent key press still counts. */
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private useBuffer = 0;

  /** Seconds left in which a jump is still allowed after leaving a surface. */
  private coyote = 0;
  private wallCoyote = 0;
  /** Seconds until steering is back in full after a kick off a wall. */
  private kickLeft = 0;

  /** True in the air after simply running off an edge. */
  private ranOff = false;
  /** Seconds left in which Space on a wall is the jump that should have come before it. */
  private lateJump = 0;

  /** True while rising from a jump that can still be cut short by releasing the button. */
  private cuttableJump = false;
  private slideBoostCooldown = 0;
  private lastWallKey = -1;
  private wallChain = 0;
  /** How the runner was moving at their fastest just now, remembered briefly so that hitting a ledge does not erase it. */
  private readonly approach: Motion = { x: 0, z: 0 };
  private launchSolid: { up: number; forward: number } | null = null;
  private readonly swing = new Swing();
  /** Seconds left in which a cable that was let go is not caught again by itself. */
  private cableRest = 0;
  /** The hand that takes the weight in vaults and climbs. They take turns. */
  private supportSide: -1 | 1 = 1;

  private wishX = 0;
  private wishZ = 0;
  private hasWish = false;

  constructor(private readonly world: CollisionWorld, private readonly ziplines: readonly Zipline[]) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, ziplines);
  }

  /** Puts the runner at a spot, standing still, with all movement state cleared. */
  spawn(x: number, y: number, z: number): void {
    this.body.reset(x, y, z);
    this.events.length = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.useBuffer = 0;
    this.coyote = 0;
    this.wallCoyote = 0;
    this.kickLeft = 0;
    this.ranOff = false;
    this.lateJump = 0;
    this.cuttableJump = false;
    this.slideBoostCooldown = 0;
    this.lastWallKey = -1;
    this.wallChain = 0;
    this.approach.x = 0;
    this.approach.z = 0;
    this.launchSolid = null;
    this.cableRest = 0;
    const ground = this.world.ground(x, z, BODY.radius, y - 0.5, y + 0.1);
    if (ground) {
      this.body.y = ground.height;
      this.body.ground = ground.solid;
      this.body.mode = 'ground';
    }
  }

  step(intent: PlayerIntent, dt: number): void {
    const body = this.body;
    body.modeTime += dt;
    this.updateTimers(intent, dt);
    this.updateWish(intent);

    // Taking off, grabbing hold and so on take no time themselves: the new move carries on
    // with what is left of the step, so no change of move ever shows as a hitch.
    let left = dt;
    for (let changes = 0; changes < 4 && left > 0; changes++) left = this.advance(intent, left);

    this.updateMomentum(dt);
    this.updateApproach(dt);
  }

  /** Moves for up to `dt` in the current mode. Returns the time left over if that ended in a different one. */
  private advance(intent: PlayerIntent, dt: number): number {
    switch (this.body.mode) {
      case 'ground':
      case 'crouch':
        return this.stepGround(intent, dt);
      case 'slide':
        return this.stepSlide(intent, dt);
      case 'air':
        return this.stepAir(intent, dt);
      case 'wallrun':
        return this.stepWallRun(intent, dt);
      case 'vault':
      case 'mantle':
        return this.stepScript(intent, dt);
      case 'zipline':
        return this.stepZipline(dt);
    }
  }

  /** Lets a jump already under way rise to its full height, whatever happens to the button from now on. */
  commitJump(): void {
    this.cuttableJump = false;
  }

  /** What pressing E would do right now. */
  prompt(yaw: number): ActionPrompt {
    const body = this.body;
    if (body.mode === 'vault' || body.mode === 'mantle' || body.mode === 'zipline') return null;
    if (this.parkour.findZipline(body, ZIP.useRadius)) return 'zipline';
    return this.lookAhead(yaw, (x, z) => this.parkour.planVault(body, x, z, this.approach)) ? 'vault' : null;
  }

  // --- Input ---------------------------------------------------------------

  private updateTimers(intent: PlayerIntent, dt: number): void {
    this.jumpBuffer = intent.jumpPressed ? JUMP.bufferTime : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = intent.slidePressed ? SLIDE.bufferTime : Math.max(0, this.slideBuffer - dt);
    this.useBuffer = intent.usePressed ? ZIP.bufferTime : Math.max(0, this.useBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.kickLeft = Math.max(0, this.kickLeft - dt);
    this.lateJump = Math.max(0, this.lateJump - dt);
    this.slideBoostCooldown = Math.max(0, this.slideBoostCooldown - dt);
    this.cableRest = Math.max(0, this.cableRest - dt);
  }

  private updateApproach(dt: number): void {
    const { body, approach } = this;
    const before = Math.hypot(approach.x, approach.z);
    const remembered = before - 24 * dt;
    if (body.speed >= remembered) {
      approach.x = body.vx;
      approach.z = body.vz;
    } else {
      approach.x *= remembered / before;
      approach.z *= remembered / before;
    }
  }

  /** World-space direction the movement keys are asking for. */
  private updateWish(intent: PlayerIntent): void {
    const sin = Math.sin(intent.yaw);
    const cos = Math.cos(intent.yaw);
    const x = intent.strafe * cos - intent.forward * sin;
    const z = -intent.strafe * sin - intent.forward * cos;
    const length = Math.hypot(x, z);
    this.hasWish = length > 0.01;
    this.wishX = this.hasWish ? x / length : 0;
    this.wishZ = this.hasWish ? z / length : 0;
  }

  /** Looks for a move the way the runner is going, if that is more or less where they look, and then exactly there. */
  private lookAhead(yaw: number, plan: (x: number, z: number) => ScriptedMove | null): ScriptedMove | null {
    const body = this.body;
    const speed = body.speed;
    const lookX = -Math.sin(yaw);
    const lookZ = -Math.cos(yaw);
    // Whoever has run into something moves along it, but means to get past it.
    const open = this.physics.openDirection(body, lookX, lookZ);
    const blocked = Math.hypot(open.x, open.z) < 0.95;
    const going = !blocked && speed > 2.5 && (body.vx * lookX + body.vz * lookZ) / speed > 0.5;
    return (going ? plan(body.vx / speed, body.vz / speed) : null) ?? plan(lookX, lookZ);
  }

  // --- Ground --------------------------------------------------------------

  private stepGround(intent: PlayerIntent, dt: number): number {
    const body = this.body;

    if (this.tryUse(intent)) return dt;
    if (this.jumpBuffer > 0 && this.tryGroundJump()) return dt;

    if (body.mode === 'crouch') {
      if (!intent.slideHeld && this.physics.canStand(body)) this.standUp();
    } else if (this.slideBuffer > 0) {
      if (this.wantsSlide(intent)) {
        this.startSlide();
        return dt;
      }
      this.slideBuffer = 0;
      this.crouch();
    }

    this.accelerateOnGround(intent, dt);
    this.advanceStride(dt);
    const result = this.moveOnGround(dt);
    if (result.wallImpact > 5) this.events.push({ type: 'bump', impact: result.wallImpact });
    return 0;
  }

  private accelerateOnGround(intent: PlayerIntent, dt: number): void {
    const body = this.body;
    const speed = body.speed;

    if (!this.hasWish) {
      this.setSpeed(Math.max(0, speed - RUN.brakeDecel * dt));
      return;
    }

    const sprinting = intent.sprint && intent.forward > 0.1 && body.mode === 'ground';
    let limit: number = RUN.jogSpeed;
    if (body.mode === 'crouch') limit = RUN.crouchSpeed;
    else if (sprinting) limit = RUN.sprintSpeed + (RUN.flowSpeed - RUN.sprintSpeed) * body.momentum;
    else if (intent.forward < -0.1) limit *= 0.75;

    // Against a wall the runner goes along it: at full speed for a brush with it, slower the harder they push into it.
    const open = this.physics.openDirection(body, this.wishX, this.wishZ);
    const openness = Math.hypot(open.x, open.z);
    const goX = openness > 0 ? open.x / openness : 0;
    const goZ = openness > 0 ? open.z / openness : 0;
    limit *= Math.min(1, openness * RUN.wallEase);

    if (speed < 0.4) {
      const next = Math.min(limit, speed + RUN.launchAccel * dt);
      body.vx = goX * next;
      body.vz = goZ * next;
      return;
    }

    const headingX = body.vx / speed;
    const headingZ = body.vz / speed;
    const alignment = headingX * goX + headingZ * goZ;
    if (alignment < -0.35) {
      // Reversing: plant and push off instead of swinging round in an arc.
      const push = (RUN.brakeDecel + RUN.launchAccel) * dt;
      body.vx += goX * push;
      body.vz += goZ * push;
      return;
    }

    // Turn the heading towards the input at a limited rate, paying a little speed for it.
    const angle = Math.acos(Math.min(1, Math.max(-1, alignment)));
    const pace = Math.min(1, speed / RUN.sprintSpeed);
    const turnRate = RUN.turnRateSlow + (RUN.turnRateFast - RUN.turnRateSlow) * pace;
    const turn = Math.min(angle, turnRate * dt);
    const side = headingX * goZ - headingZ * goX >= 0 ? 1 : -1;
    const sin = Math.sin(turn) * side;
    const cos = Math.cos(turn);
    let next = speed * (1 - RUN.turnScrub * turn);

    if (next > limit) {
      const decel = speed > limit + 2.5 || !sprinting ? RUN.brakeDecel * 0.4 : RUN.overspeedDecel;
      next = Math.max(limit, next - decel * dt);
    } else {
      const accel = next < RUN.jogSpeed
        ? RUN.launchAccel
        : next < RUN.sprintSpeed ? RUN.sprintAccel : RUN.flowAccel;
      next = Math.min(limit, next + accel * dt);
    }
    body.vx = (headingX * cos - headingZ * sin) * next;
    body.vz = (headingX * sin + headingZ * cos) * next;
  }

  /** Moves along the floor and handles running off an edge. */
  private moveOnGround(dt: number): MoveResult {
    const body = this.body;
    body.vy = 0;
    const result = this.physics.move(body, dt, true);
    if (result.grounded) {
      this.touchGround();
    } else {
      this.leaveGround();
      this.ranOff = true;
      this.coyote = JUMP.coyoteTime;
    }
    return result;
  }

  private touchGround(): void {
    this.lastWallKey = -1;
    this.wallChain = 0;
    this.launchSolid = this.body.ground?.launch ?? null;
  }

  private leaveGround(): void {
    this.setMode('air');
    this.body.ground = null;
    this.body.airTime = 0;
    this.ranOff = false;
    this.cuttableJump = false;
  }

  private tryGroundJump(): boolean {
    const body = this.body;
    // Ducking under something: no room to jump.
    if (body.height < BODY.standHeight && !this.physics.canStand(body)) return false;
    const launch = this.launchSolid;
    this.jumpBuffer = 0;
    this.coyote = 0;
    if (body.mode === 'slide') this.events.push({ type: 'slideEnd' });
    body.height = BODY.standHeight;
    this.leaveGround();
    if (launch) {
      body.vy = launch.up;
      if (body.speed > 1) this.setSpeed(Math.max(body.speed, launch.forward));
      this.launchSolid = null;
      this.gainMomentum();
      this.events.push({ type: 'jump', kind: 'launch' });
    } else {
      body.vy = JUMP.speed;
      this.cuttableJump = true;
      this.events.push({ type: 'jump', kind: 'ground' });
    }
    return true;
  }

  private crouch(): void {
    this.setMode('crouch');
    this.body.height = BODY.lowHeight;
  }

  private standUp(): void {
    this.setMode('ground');
    this.body.height = BODY.standHeight;
  }

  /** Advances the running cycle and emits a footstep each time a foot lands. */
  private advanceStride(dt: number): void {
    const body = this.body;
    const speed = body.speed;
    if (speed < 0.6) {
      body.stride = 0;
      return;
    }
    // Strides lengthen with speed: about 2.3 steps/s at a walk, 4.1 at a sprint.
    const stepsPerSecond = 1.55 + speed * 0.29;
    const before = Math.floor(body.stride / Math.PI);
    body.stride += stepsPerSecond * Math.PI * dt;
    const after = Math.floor(body.stride / Math.PI);
    if (after !== before) this.footstep(after % 2 === 0 ? -1 : 1, false);
  }

  private footstep(side: -1 | 1, onWall: boolean): void {
    this.events.push({
      type: 'footstep', side, speed: this.body.speed, surface: this.surface(), onWall,
    });
  }

  private surface(): SurfaceKind {
    return this.body.ground?.surface ?? 'concrete';
  }

  // --- Slide ---------------------------------------------------------------

  private wantsSlide(intent: PlayerIntent): boolean {
    return (intent.slideHeld || this.slideBuffer > 0) && this.body.speed >= SLIDE.minSpeed;
  }

  private startSlide(): void {
    const body = this.body;
    this.slideBuffer = 0;
    this.setMode('slide');
    body.height = BODY.lowHeight;
    if (this.slideBoostCooldown <= 0) {
      const boosted = Math.min(body.speed + SLIDE.boost, SLIDE.maxBoostSpeed);
      this.setSpeed(Math.max(body.speed, boosted));
      this.gainMomentum();
    }
    this.slideBoostCooldown = SLIDE.boostCooldown;
    this.events.push({ type: 'slideStart', speed: body.speed });
  }

  private stepSlide(intent: PlayerIntent, dt: number): number {
    const body = this.body;
    if (this.tryUse(intent)) return dt;
    if (this.jumpBuffer > 0 && this.tryGroundJump()) return dt;

    // Friction starts low so a slide carries speed, then builds up.
    const ramp = Math.min(1, Math.max(0, (body.modeTime - SLIDE.glideTime) / (SLIDE.rampTime - SLIDE.glideTime)));
    const friction = SLIDE.frictionStart + (SLIDE.frictionEnd - SLIDE.frictionStart) * ramp;
    const downhill = this.downhillAccel();
    if (downhill > 0.5) {
      this.setSpeed(Math.max(body.speed, Math.min(SLIDE.maxDownhillSpeed, body.speed + downhill * dt)));
      body.modeTime = Math.min(body.modeTime, SLIDE.minTime);
    } else {
      this.setSpeed(Math.max(0, body.speed + (downhill - friction) * dt));
    }
    this.steer(SLIDE.turnRate * dt);

    const result = this.moveOnGround(dt);
    if (result.wallImpact > 5) this.events.push({ type: 'bump', impact: result.wallImpact });
    if (body.mode !== 'slide') {
      this.events.push({ type: 'slideEnd' });
      return 0;
    }

    const released = !intent.slideHeld && body.modeTime >= SLIDE.minTime;
    const spent = body.speed < SLIDE.exitSpeed;
    if (!released && !spent && result.wallImpact < 3) return 0;
    if (this.physics.canStand(body)) {
      this.events.push({ type: 'slideEnd' });
      if (spent && intent.slideHeld) this.crouch();
      else this.standUp();
    } else if (spent) {
      // Out of speed under something low: crawl out rather than getting stuck.
      this.events.push({ type: 'slideEnd' });
      this.crouch();
    }
    return 0;
  }

  /** Acceleration along the direction of travel from the slope underfoot. */
  private downhillAccel(): number {
    const body = this.body;
    const ground = body.ground;
    const speed = body.speed;
    if (!ground || ground.shape !== 'ramp' || speed < 0.1) return 0;
    const ahead = 0.2;
    const drop = ground.topAt(body.x, body.z)
      - ground.topAt(body.x + (body.vx / speed) * ahead, body.z + (body.vz / speed) * ahead);
    return (drop / ahead) * JUMP.gravityRise * 0.8;
  }

  // --- Air -----------------------------------------------------------------

  private stepAir(intent: PlayerIntent, dt: number): number {
    const body = this.body;

    if (this.tryUse(intent)) return dt;
    if (this.jumpBuffer > 0) {
      if (this.coyote > 0 && this.tryGroundJump()) return dt;
      if (this.wallCoyote > 0) {
        this.wallJump(intent);
        return dt;
      }
    }
    if (this.cableRest === 0 && this.tryGrabZipline(ZIP.grabRadius)) return dt;
    body.airTime += dt;

    // Unfold to full height as soon as there is room.
    if (body.height < BODY.standHeight && this.physics.canStand(body)) body.height = BODY.standHeight;

    let gravity: number = JUMP.gravityFall;
    if (body.vy > 0) {
      const cut = this.cuttableJump && !intent.jumpHeld;
      gravity = cut ? JUMP.gravityCut : JUMP.gravityRise;
    }
    body.vy = Math.max(-JUMP.maxFallSpeed, body.vy - gravity * dt);
    this.steerInAir(dt);
    if (body.speed > AIR.dragSpeed) this.setSpeed(Math.max(AIR.dragSpeed, body.speed - AIR.drag * dt));

    if (this.tryStartWallRun(intent)) return dt;

    const fallSpeed = -body.vy;
    const result = this.physics.move(body, dt, false);
    if (result.grounded) {
      this.land(Math.max(fallSpeed, result.landingSpeed), intent);
      return 0;
    }
    if (result.wallImpact > 6) this.events.push({ type: 'bump', impact: result.wallImpact });
    this.tryMantle(intent);
    return 0;
  }

  /** Steering can bend and brake a jump, but never speeds it up past its take-off speed. */
  private steerInAir(dt: number): void {
    if (!this.hasWish) return;
    const body = this.body;
    const before = body.speed;
    const accel = AIR.accel * (1 - this.kickLeft / WALL.kickTime);
    body.vx += this.wishX * accel * dt;
    body.vz += this.wishZ * accel * dt;
    const cap = Math.max(before, AIR.freeSpeed);
    if (body.speed > cap) this.setSpeed(cap);
  }

  private land(impact: number, intent: PlayerIntent): void {
    const body = this.body;
    this.touchGround();
    this.coyote = 0;
    this.wallCoyote = 0;
    this.cuttableJump = false;
    const wantsSlide = this.wantsSlide(intent);
    const severity = Math.min(1, Math.max(0, (impact - LAND.soft) / (LAND.hard - LAND.soft)));
    const hard = impact >= LAND.hard && !wantsSlide;
    this.events.push({ type: 'land', impact, hard, surface: this.surface() });
    // The runner comes down on the leading foot and the running cycle carries on from there.
    if (body.airTime > 0.2) body.stride = (Math.floor(body.stride / Math.PI) + 1) * Math.PI;

    if (wantsSlide) {
      // Dropping into a slide absorbs the landing, so it costs no speed at all.
      this.startSlide();
      return;
    }
    if (severity > 0) {
      this.setSpeed(body.speed * (1 - (LAND.softLoss + (LAND.hardLoss - LAND.softLoss) * severity)));
      if (hard) body.momentum *= 0.4;
    }
    if (intent.slideHeld || (body.height < BODY.standHeight && !this.physics.canStand(body))) this.crouch();
    else this.standUp();
  }

  private tryMantle(intent: PlayerIntent): boolean {
    if (intent.forward <= 0 || !this.hasWish) return false;
    const move = this.parkour.planMantle(this.body, this.wishX, this.wishZ, this.approach);
    if (!move) return false;
    this.startScript('mantle', move);
    this.events.push({ type: 'mantle', duration: move.duration, height: move.endY - move.startY, side: this.supportSide });
    return true;
  }

  // --- Wall running ----------------------------------------------------------

  private tryStartWallRun(intent: PlayerIntent): boolean {
    const body = this.body;
    if (body.airTime < 0.05 || intent.forward <= 0 || this.wallChain >= WALL.maxChain) return false;
    // Close to the floor it would only ever be a stumble.
    if (this.world.ground(body.x, body.z, BODY.radius * 0.8, body.y - 0.5, body.y)) return false;
    const face = this.parkour.findWallRun(body, this.lastWallKey);
    if (!face) return false;

    const entrySpeed = body.speed;
    this.attachToWall(face);
    // The turn into the wall is free up to the speed it carries anyone at. Beyond that only the part already
    // going along it counts, or kicking off the same wall over and over would build up speed without end.
    const along = body.vx * body.wallTx + body.vz * body.wallTz;
    const speed = Math.max(along, Math.min(entrySpeed, WALL.carrySpeed));
    const falloff = WALL.chainFalloff ** this.wallChain;
    const lift = body.vy < 0
      ? WALL.liftSpeed * falloff + body.vy * 0.35
      : Math.min(WALL.maxEntryRise, Math.max(body.vy * 0.8, WALL.liftSpeed * falloff));
    this.setMode('wallrun');
    this.wallChain++;
    body.vx = body.wallTx * speed;
    body.vz = body.wallTz * speed;
    body.vy = lift;
    body.stride = 0;
    this.cuttableJump = false;
    // Space hit a moment too soon would throw the runner straight off again. Only a press on the wall is a kick,
    // unless there was no jump before it: then either one is that jump.
    if (!this.ranOff) this.jumpBuffer = 0;
    this.lateJump = this.ranOff ? WALL.lateJump : 0;
    this.ranOff = false;
    this.gainMomentum();
    this.events.push({ type: 'wallRunStart', side: body.wallSide === -1 ? -1 : 1 });
    return true;
  }

  private attachToWall(face: WallFace): void {
    const body = this.body;
    // Of the wall's two directions, take the one we are already travelling in.
    let tx = -face.nz;
    let tz = face.nx;
    if (body.vx * tx + body.vz * tz < 0) {
      tx = -tx;
      tz = -tz;
    }
    body.wallNx = face.nx;
    body.wallNz = face.nz;
    body.wallTx = tx;
    body.wallTz = tz;
    // The runner's right is (-tz, tx) when travelling along (tx, tz).
    body.wallSide = -(face.nx * -tz + face.nz * tx) > 0 ? 1 : -1;
    body.wallDistance = face.distance;
    this.lastWallKey = face.key;
  }

  private stepWallRun(intent: PlayerIntent, dt: number): number {
    const body = this.body;
    if (this.jumpBuffer > 0 && this.lateJump > 0) {
      this.jumpBuffer = 0;
      this.lateJump = 0;
      body.vy = Math.max(body.vy, WALL.maxEntryRise);
      this.events.push({ type: 'jump', kind: 'ground' });
    } else if (this.jumpBuffer > 0) {
      this.wallJump(intent);
      return dt;
    }
    const face = this.parkour.continueWallRun(body);
    const along = body.vx * body.wallTx + body.vz * body.wallTz;
    const steeringAway = this.hasWish && this.wishX * body.wallNx + this.wishZ * body.wallNz > 0.8;
    if (
      !face || body.modeTime > WALL.maxTime || along < WALL.minSpeed * 0.6
      || this.slideBuffer > 0 || intent.forward < 0 || steeringAway
    ) {
      this.slideBuffer = 0;
      this.leaveWall();
      return dt;
    }
    this.lastWallKey = face.key;
    body.wallDistance = face.distance;

    const pace = along < WALL.carrySpeed
      ? Math.min(WALL.carrySpeed, along + WALL.accel * dt)
      : Math.max(WALL.carrySpeed, along - 0.6 * dt);
    // Ease in to the wall instead of snapping to it.
    const gap = face.distance - BODY.radius - 0.03;
    const pull = Math.min(4, Math.max(-2, gap * 14));
    body.vx = body.wallTx * pace - face.nx * pull;
    body.vz = body.wallTz * pace - face.nz * pull;

    const fade = Math.min(1, Math.max(0, (body.modeTime - WALL.gripTime) / (WALL.maxTime - WALL.gripTime)));
    body.vy -= (WALL.gravity + (WALL.fadeGravity - WALL.gravity) * fade) * dt;

    const strideBefore = Math.floor(body.stride / Math.PI);
    body.stride += 4.3 * Math.PI * dt;
    const strideAfter = Math.floor(body.stride / Math.PI);
    if (strideAfter !== strideBefore) this.footstep(strideAfter % 2 === 0 ? -1 : 1, true);

    const result = this.physics.move(body, dt, false);
    if (result.grounded) {
      this.events.push({ type: 'wallRunEnd' });
      this.land(result.landingSpeed, intent);
      return 0;
    }
    this.tryMantle(intent);
    return 0;
  }

  private leaveWall(): void {
    this.setMode('air');
    this.body.airTime = 0;
    this.wallCoyote = WALL.coyoteTime;
    this.events.push({ type: 'wallRunEnd' });
  }

  /** Kicks off the wall, further out the more the runner looks away from it. */
  private wallJump(intent: PlayerIntent): void {
    const body = this.body;
    if (body.mode === 'wallrun') this.events.push({ type: 'wallRunEnd' });
    this.jumpBuffer = 0;
    this.wallCoyote = 0;
    this.coyote = 0;

    const lookAway = Math.max(0, -Math.sin(intent.yaw) * body.wallNx - Math.cos(intent.yaw) * body.wallNz);
    const out = WALL.jumpOut + 2.4 * lookAway;
    const running = Math.max(WALL.minSpeed, body.vx * body.wallTx + body.vz * body.wallTz);
    const limit = Math.max(WALL.maxKickSpeed, running);
    const along = Math.min(running * (1 - 0.3 * lookAway), Math.sqrt(limit * limit - out * out));
    body.vx = body.wallTx * along + body.wallNx * out;
    body.vz = body.wallTz * along + body.wallNz * out;
    body.vy = WALL.jumpUp * WALL.chainFalloff ** Math.max(0, this.wallChain - 1);
    this.setMode('air');
    body.airTime = 0;
    this.kickLeft = WALL.kickTime;
    this.cuttableJump = false;
    this.gainMomentum();
    this.events.push({ type: 'jump', kind: 'wall' });
  }

  // --- Vaulting and climbing ---------------------------------------------------

  /** E: grab a cable, vault an obstacle, or climb a ledge, whichever applies. */
  private tryUse(intent: PlayerIntent): boolean {
    if (this.useBuffer <= 0) return false;
    if (this.tryGrabZipline(ZIP.useRadius)) return true;
    // Everything else has to be closer by when E goes down.
    if (this.useBuffer <= ZIP.bufferTime - VAULT.bufferTime) return false;

    const body = this.body;
    const vault = this.lookAhead(intent.yaw, (x, z) => this.parkour.planVault(body, x, z, this.approach));
    if (vault) {
      this.startScript('vault', vault);
      this.events.push({ type: 'vault', duration: vault.duration, side: this.supportSide });
      return true;
    }
    const climb = this.lookAhead(intent.yaw, (x, z) => this.parkour.planMantle(body, x, z, this.approach));
    if (climb) {
      this.startScript('mantle', climb);
      this.events.push({ type: 'mantle', duration: climb.duration, height: climb.endY - climb.startY, side: this.supportSide });
      return true;
    }
    return false;
  }

  private startScript(mode: 'vault' | 'mantle', move: ScriptedMove): void {
    const body = this.body;
    if (body.mode === 'slide') this.events.push({ type: 'slideEnd' });
    if (body.mode === 'wallrun') this.events.push({ type: 'wallRunEnd' });
    this.setMode(mode);
    this.useBuffer = 0;
    this.slideBuffer = 0;
    body.ground = null;
    body.height = BODY.lowHeight;
    body.script = move;
    this.supportSide = this.supportSide === 1 ? -1 : 1;
    this.lastWallKey = -1;
    this.wallChain = 0;
    this.gainMomentum();
  }

  private stepScript(intent: PlayerIntent, dt: number): number {
    const body = this.body;
    const move = body.script;
    if (!move) {
      this.leaveGround();
      return dt;
    }
    move.time += dt;
    const t = Math.min(1, move.time / move.duration);
    const fromX = body.x;
    const fromY = body.y;
    const fromZ = body.z;
    sampleScript(move, t, body);
    // The feet come up faster than the head does.
    body.stepOffset -= body.y - fromY;
    if (t < 1) {
      body.vx = (body.x - fromX) / dt;
      body.vy = (body.y - fromY) / dt;
      body.vz = (body.z - fromZ) / dt;
      return 0;
    }

    const vaulted = body.mode === 'vault';
    body.script = null;
    body.vx = move.exitVx;
    body.vy = move.exitVy;
    body.vz = move.exitVz;
    if (this.physics.canStand(body)) body.height = BODY.standHeight;
    this.leaveGround();
    // Allow springing off the obstacle, and jumping straight out of a climb.
    this.coyote = JUMP.coyoteTime;
    this.launchSolid = null;
    if (!vaulted) {
      const ground = this.world.ground(body.x, body.z, BODY.radius * 0.9, body.y - 0.3, body.y + 0.1);
      if (ground) {
        body.y = ground.height;
        body.ground = ground.solid;
        body.vy = 0;
        this.touchGround();
        if (this.wantsSlide(intent)) this.startSlide();
        else if (intent.slideHeld || body.height < BODY.standHeight) this.crouch();
        else this.standUp();
      }
    }
    return move.time - move.duration;
  }

  // --- Ziplines ----------------------------------------------------------------

  private tryGrabZipline(radius: number): boolean {
    const body = this.body;
    const grab = this.parkour.findZipline(body, radius);
    if (!grab) return false;
    const line = this.ziplines[grab.index]!;
    if (body.mode === 'slide') this.events.push({ type: 'slideEnd' });
    this.setMode('zipline');
    this.useBuffer = 0;
    this.jumpBuffer = 0;
    this.lastWallKey = -1;
    this.wallChain = 0;
    body.ground = null;
    body.height = BODY.standHeight;
    body.ziplineIndex = grab.index;
    body.ziplineDistance = grab.distance;
    this.swing.start(body, line, grab.distance, grab.speed);
    this.setVelocityAlong(line, grab.speed);
    this.gainMomentum();
    this.events.push({ type: 'ziplineStart' });
    return true;
  }

  private stepZipline(dt: number): number {
    const body = this.body;
    const line = this.ziplines[body.ziplineIndex];
    if (!line) {
      this.leaveGround();
      return dt;
    }
    const left = line.length - 1.2 - body.ziplineDistance;
    const pull = 3 - line.dy * JUMP.gravityRise * 0.8;
    const speed = Math.min(
      body.vx * line.dx + body.vy * line.dy + body.vz * line.dz + pull * dt,
      ZIP.maxSpeed,
      Math.sqrt(ZIP.exitSpeed ** 2 + 2 * ZIP.brake * Math.max(0, left)),
    );
    body.ziplineDistance += speed * dt;
    this.setVelocityAlong(line, speed);

    this.swing.update(dt);
    this.swing.offset(body.swing);
    this.swing.feetAt(line, body.ziplineDistance, body);
    const floor = this.world.ground(body.x, body.z, BODY.radius * 0.9, body.y, body.y + ZIP.brush);
    if (floor) body.y = floor.height;

    const jumpedOff = this.jumpBuffer > 0 && body.modeTime > 0.25;
    const arrived = body.ziplineDistance >= line.length - 1.2;
    if (!jumpedOff && !arrived) return 0;
    this.jumpBuffer = 0;
    this.useBuffer = 0;
    this.cableRest = ZIP.restTime;
    this.leaveGround();
    body.vy = jumpedOff ? JUMP.speed * 0.75 : 1.5;
    this.events.push({ type: 'ziplineEnd' });
    if (jumpedOff) this.events.push({ type: 'jump', kind: 'zipline' });
    return 0;
  }

  private setVelocityAlong(line: Zipline, speed: number): void {
    this.body.vx = line.dx * speed;
    this.body.vy = line.dy * speed;
    this.body.vz = line.dz * speed;
  }

  // --- Shared helpers ------------------------------------------------------------

  private setMode(mode: MoveMode): void {
    this.body.mode = mode;
    this.body.modeTime = 0;
    if (mode !== 'wallrun') this.body.wallSide = 0;
    if (mode !== 'zipline') this.body.ziplineIndex = -1;
  }

  /** Rescales horizontal velocity, keeping its direction. */
  private setSpeed(target: number): void {
    const body = this.body;
    const speed = body.speed;
    if (speed < 1e-4) return;
    body.vx *= target / speed;
    body.vz *= target / speed;
  }

  /** Bends horizontal velocity towards the input by at most `maxTurn` radians. */
  private steer(maxTurn: number): void {
    if (!this.hasWish) return;
    const body = this.body;
    const speed = body.speed;
    if (speed < 0.1) return;
    const cross = (body.vx * this.wishZ - body.vz * this.wishX) / speed;
    const dot = (body.vx * this.wishX + body.vz * this.wishZ) / speed;
    if (dot < -0.2) return;
    const turn = Math.min(maxTurn, Math.max(-maxTurn, Math.atan2(cross, dot)));
    const { vx, vz } = body;
    body.vx = vx * Math.cos(turn) - vz * Math.sin(turn);
    body.vz = vx * Math.sin(turn) + vz * Math.cos(turn);
  }

  private gainMomentum(): void {
    this.body.momentum = Math.min(1, this.body.momentum + MOMENTUM.move);
  }

  /** Momentum builds while moving fast by any means and drains when that stops. */
  private updateMomentum(dt: number): void {
    const body = this.body;
    const speed = body.speed;
    if (body.mode === 'vault' || body.mode === 'mantle' || body.mode === 'zipline') return;
    if (speed > RUN.sprintSpeed * 0.92) {
      body.momentum = Math.min(1, body.momentum + dt / MOMENTUM.fillTime);
    } else if (speed < RUN.jogSpeed) {
      body.momentum = Math.max(0, body.momentum - dt / MOMENTUM.drainTime);
    }
  }
}
