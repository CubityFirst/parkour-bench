/**
 * The player state machine. Call `step` at a fixed rate with one frame of input; it moves
 * the player and records events for sound, camera and HUD. Pure simulation: no rendering.
 */
import type { CollisionWorld } from '../world/CollisionWorld';
import type { Vec3, Zipline } from '../world/types';
import {
  findWalls,
  findZipline,
  planMantle,
  planVault,
  sampleMove,
  zipLength,
  type ScriptedMove,
  type WallContact,
} from './ParkourSystem';
import {
  applyAirMovement,
  applyGroundMovement,
  bodyBox,
  hasHeadroom,
  horizontalSpeed,
  moveAndCollide,
  setHorizontalSpeed,
  steerToward,
} from './PlayerPhysics';
import { TUNING } from './tuning';
import { createPlayerState, type PlayerEvent, type PlayerInput, type PlayerState } from './types';

interface WallRun {
  contact: WallContact;
  tx: number;
  tz: number;
  speed: number;
  time: number;
}

interface ZipRide {
  zipline: Zipline;
  t: number;
  speed: number;
  time: number;
  /** Eases the body from where it grabbed to where it hangs. */
  offset: Vec3;
}

export class PlayerController {
  readonly state: PlayerState = createPlayerState();
  /** Events since the last drain. */
  events: PlayerEvent[] = [];

  private coyote = 0;
  private jumpBuffer = 0;
  private interactBuffer = 0;
  private slideBuffer = 0;
  private airTime = 0;
  private jumpCuttable = false;
  /** True while airborne because of a jump, wall move or ramp, rather than running off an edge. */
  private jumped = false;
  private slideTime = 0;
  private slideCooldown = 0;
  private slideDirX = 0;
  private slideDirZ = -1;
  private wall: WallRun | null = null;
  /** Forward speed a wall kick holds until the next landing or move. */
  private kick: { tx: number; tz: number; speed: number } | null = null;
  private wallGrace: WallRun | null = null;
  private wallGraceTime = 0;
  private readonly spentWalls = new Set<string>();
  private move: ScriptedMove | null = null;
  private zip: ZipRide | null = null;
  private zipCooldown = 0;
  private stride = 0;

  constructor(
    private readonly world: CollisionWorld,
    private readonly ziplines: readonly Zipline[] = [],
  ) {}

  /** Places the player and clears all movement state. */
  reset(position: Vec3, yaw: number): void {
    const s = this.state;
    s.pos = { ...position };
    s.vel = { x: 0, y: 0, z: 0 };
    s.yaw = yaw;
    s.pitch = 0;
    s.mode = 'ground';
    s.height = TUNING.standHeight;
    s.wallSide = 0;
    s.moveProgress = 0;
    this.events = [];
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.interactBuffer = 0;
    this.slideBuffer = 0;
    this.airTime = 0;
    this.jumpCuttable = false;
    this.jumped = false;
    this.slideTime = 0;
    this.slideCooldown = 0;
    this.wall = null;
    this.kick = null;
    this.wallGrace = null;
    this.wallGraceTime = 0;
    this.spentWalls.clear();
    this.move = null;
    this.zip = null;
    this.zipCooldown = 0;
    this.stride = 0;
  }

  drainEvents(): PlayerEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  step(input: PlayerInput, dt: number): void {
    this.coyote = Math.max(0, this.coyote - dt);
    this.jumpBuffer = input.jumpPressed ? TUNING.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.interactBuffer = input.interactPressed
      ? TUNING.interactBuffer
      : Math.max(0, this.interactBuffer - dt);
    this.slideBuffer = input.slidePressed ? 0.3 : Math.max(0, this.slideBuffer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    this.wallGraceTime = Math.max(0, this.wallGraceTime - dt);

    switch (this.state.mode) {
      case 'vault':
      case 'mantle':
        this.stepScripted(input, dt);
        break;
      case 'zipline':
        this.stepZipline(input, dt);
        break;
      case 'wallrun':
        this.stepWallRun(input, dt);
        break;
      default:
        this.stepLocomotion(input, dt);
    }
  }

  // ---------------------------------------------------------------- helpers

  private forward(): { x: number; z: number } {
    return { x: -Math.sin(this.state.yaw), z: -Math.cos(this.state.yaw) };
  }

  private wishDirection(input: PlayerInput): { x: number; z: number } {
    const sin = Math.sin(this.state.yaw);
    const cos = Math.cos(this.state.yaw);
    const x = -sin * input.moveZ + cos * input.moveX;
    const z = -cos * input.moveZ - sin * input.moveX;
    const length = Math.hypot(x, z);
    return length < 1e-3 ? { x: 0, z: 0 } : { x: x / length, z: z / length };
  }

  /** The direction parkour probes should search: where you're heading, else where you're looking. */
  private actionDirection(): { x: number; z: number } {
    const look = this.forward();
    const { vel } = this.state;
    const speed = horizontalSpeed(vel);
    if (speed > 2 && (vel.x * look.x + vel.z * look.z) / speed > 0.5) {
      return { x: vel.x / speed, z: vel.z / speed };
    }
    return look;
  }

  private standIfPossible(): boolean {
    const s = this.state;
    if (s.height >= TUNING.standHeight) return true;
    if (!hasHeadroom(this.world, s.pos)) return false;
    s.height = TUNING.standHeight;
    return true;
  }

  private onPad(): boolean {
    const box = bodyBox(this.state.pos, 0.02);
    box.minY -= 0.12;
    return this.world.query(box).some((solid) => solid.style === 'pad');
  }

  private jump(): void {
    const s = this.state;
    if (s.mode === 'slide') {
      this.events.push({ type: 'slideEnd' });
    }
    s.height = TUNING.standHeight;
    s.mode = 'air';
    if (this.onPad()) {
      s.vel.y = TUNING.padVelocity;
      this.jumpCuttable = false;
      this.events.push({ type: 'pad' });
    } else {
      s.vel.y = TUNING.jumpVelocity;
      this.jumpCuttable = true;
      this.events.push({ type: 'jump' });
    }
    this.jumped = true;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.airTime = 0;
  }

  private startMove(move: ScriptedMove): void {
    const s = this.state;
    if (s.mode === 'slide') this.events.push({ type: 'slideEnd' });
    this.move = move;
    this.kick = null;
    s.mode = move.kind;
    s.height = TUNING.crouchHeight;
    s.moveProgress = 0;
    s.wallSide = 0;
    this.wall = null;
    this.wallGrace = null;
    this.spentWalls.clear();
    this.interactBuffer = 0;
    this.jumpBuffer = 0;
    this.events.push({ type: move.kind });
  }

  private tryVault(): boolean {
    const s = this.state;
    // Reaching for a far ledge takes a real jump, the same rule as the automatic catch.
    if (s.mode === 'air' && !this.jumped) return false;
    const dir = this.actionDirection();
    const speed = horizontalSpeed(s.vel);
    const move =
      planVault(this.world, s.pos, dir.x, dir.z, speed) ??
      planMantle(this.world, s.pos, 0, dir.x, dir.z, speed);
    if (!move) return false;
    this.startMove(move);
    return true;
  }

  private tryZipline(reach: number): boolean {
    if (this.zipCooldown > 0) return false;
    const grab = findZipline(this.ziplines, this.state.pos, reach);
    if (!grab) return false;
    const s = this.state;
    const { from, to } = grab.zipline;
    const hang = {
      x: from.x + (to.x - from.x) * grab.t,
      y: from.y + (to.y - from.y) * grab.t - TUNING.zipHang,
      z: from.z + (to.z - from.z) * grab.t,
    };
    this.zip = {
      zipline: grab.zipline,
      t: grab.t,
      speed: Math.max(8, horizontalSpeed(s.vel)),
      time: 0,
      offset: { x: s.pos.x - hang.x, y: s.pos.y - hang.y, z: s.pos.z - hang.z },
    };
    if (s.mode === 'slide') this.events.push({ type: 'slideEnd' });
    this.kick = null;
    s.mode = 'zipline';
    s.height = TUNING.standHeight;
    this.interactBuffer = 0;
    this.jumpBuffer = 0;
    this.spentWalls.clear();
    this.events.push({ type: 'zipStart' });
    return true;
  }

  private footsteps(distance: number, speed: number, onWall: boolean): void {
    this.stride += distance;
    const length = speed > 8 ? 2.5 : 2.0;
    if (this.stride >= length) {
      this.stride -= length;
      this.events.push({ type: 'footstep', speed, onWall });
    }
  }

  // ---------------------------------------------------------------- ground / air / slide

  private stepLocomotion(input: PlayerInput, dt: number): void {
    const s = this.state;
    const wish = this.wishDirection(input);
    const grounded = s.mode === 'ground' || s.mode === 'slide';

    if (this.interactBuffer > 0) {
      if (this.tryVault()) return;
      if (this.tryZipline(2.4)) return;
    }

    if (this.jumpBuffer > 0) {
      if ((grounded || this.coyote > 0) && hasHeadroom(this.world, s.pos)) {
        this.jump();
      } else if (!grounded && this.wallGraceTime > 0 && this.wallGrace) {
        this.wallJump(this.wallGrace);
      }
    }

    if (s.mode === 'ground' && input.slideHeld) this.enterSlide(wish);

    if (s.mode === 'slide') {
      this.slideVelocity(input, wish, dt);
    } else if (s.mode === 'ground') {
      this.standIfPossible();
      const back = input.moveZ < 0 ? TUNING.backwardFactor : 1;
      const target = (input.sprint && input.moveZ > 0 ? TUNING.sprintSpeed : TUNING.runSpeed) * back;
      applyGroundMovement(s.vel, wish.x, wish.z, target, dt);
    } else {
      applyAirMovement(s.vel, wish.x, wish.z, dt);
      this.holdKickSpeed();
      this.standIfPossible();
    }

    const horizontal = horizontalSpeed(s.vel);
    if (horizontal > TUNING.maxHorizontalSpeed) setHorizontalSpeed(s.vel, TUNING.maxHorizontalSpeed);

    let gravity: number = TUNING.gravity;
    if (s.mode === 'air' && s.vel.y > 0 && this.jumpCuttable && !input.jumpHeld) {
      gravity *= TUNING.jumpCutGravity;
    }
    s.vel.y = Math.max(-TUNING.maxFallSpeed, s.vel.y - gravity * dt);

    const fallSpeed = -s.vel.y;
    const wasGrounded = s.mode === 'ground' || s.mode === 'slide';
    const beforeX = s.pos.x;
    const beforeZ = s.pos.z;
    const result = moveAndCollide(this.world, s.pos, s.vel, s.height, dt, wasGrounded);

    if (result.grounded) {
      if (!wasGrounded) this.land(input, wish, fallSpeed);
      this.coyote = TUNING.coyoteTime;
      this.airTime = 0;
      this.spentWalls.clear();
      this.wallGrace = null;
      if (s.mode === 'ground') {
        const moved = Math.hypot(s.pos.x - beforeX, s.pos.z - beforeZ);
        const speed = horizontalSpeed(s.vel);
        if (speed > 1.2) this.footsteps(moved, speed, false);
      }
      return;
    }

    if (wasGrounded) {
      // Ran off an edge.
      if (s.mode === 'slide') this.events.push({ type: 'slideEnd' });
      s.mode = 'air';
      this.coyote = TUNING.coyoteTime;
      this.jumpCuttable = false;
      this.airTime = 0;
      this.standIfPossible();
      return;
    }

    this.airTime += dt;
    this.airActions(input);
  }

  private airActions(input: PlayerInput): void {
    const s = this.state;
    if (this.tryZipline(TUNING.zipGrabRadius)) return;
    if (this.tryWallRun(input)) return;
    if ((input.moveZ > 0 || input.jumpHeld) && s.vel.y < 4.5) {
      const dir = this.actionDirection();
      const speed = Math.max(horizontalSpeed(s.vel), input.moveZ > 0 ? TUNING.runSpeed : 0);
      // Without a real jump, only a player who is reaching for it (holding Space) is caught.
      const maxRise = this.jumped ? TUNING.mantleMaxRise : input.jumpHeld ? TUNING.scrambleMaxRise : 0;
      const move = planMantle(this.world, s.pos, s.vel.y, dir.x, dir.z, speed, maxRise);
      if (move) this.startMove(move);
    }
  }

  /** Air steering may add to a wall kick's forward speed but not turn it away. */
  private holdKickSpeed(): void {
    if (!this.kick) return;
    const { vel } = this.state;
    const { tx, tz, speed } = this.kick;
    const short = speed - (vel.x * tx + vel.z * tz);
    if (short <= 0) return;
    vel.x += tx * short;
    vel.z += tz * short;
  }

  private land(input: PlayerInput, wish: { x: number; z: number }, impact: number): void {
    const s = this.state;
    this.kick = null;
    const hard = impact >= TUNING.hardLandingSpeed;
    s.mode = 'ground';
    this.jumped = false;
    if (hard) {
      if (input.slideHeld || this.slideBuffer > 0) {
        this.events.push({ type: 'roll' });
      } else {
        setHorizontalSpeed(s.vel, horizontalSpeed(s.vel) * TUNING.hardLandingKeep);
      }
    }
    if (impact > 2) this.events.push({ type: 'land', impact, hard });
    if (input.slideHeld) this.enterSlide(wish);
  }

  private enterSlide(wish: { x: number; z: number }): void {
    const s = this.state;
    const speed = horizontalSpeed(s.vel);
    s.mode = 'slide';
    s.height = TUNING.crouchHeight;
    this.slideTime = 0;
    if (speed > 0.5) {
      this.slideDirX = s.vel.x / speed;
      this.slideDirZ = s.vel.z / speed;
    } else {
      const dir = wish.x || wish.z ? wish : this.forward();
      this.slideDirX = dir.x;
      this.slideDirZ = dir.z;
    }
    if (speed >= TUNING.slideMinSpeed) {
      if (this.slideCooldown <= 0) {
        setHorizontalSpeed(s.vel, Math.max(speed, Math.min(TUNING.slideBoostCap, speed + TUNING.slideBoost)));
      }
      this.slideCooldown = TUNING.slideBoostCooldown;
      this.events.push({ type: 'slideStart' });
    }
  }

  private slideVelocity(input: PlayerInput, wish: { x: number; z: number }, dt: number): void {
    const s = this.state;
    this.slideTime += dt;
    let speed = horizontalSpeed(s.vel);
    const blocked = !hasHeadroom(this.world, s.pos);
    const sliding = speed > TUNING.crawlSpeed + 0.05;

    if (sliding) {
      if (wish.x || wish.z) {
        const ahead = (wish.x * s.vel.x + wish.z * s.vel.z) / speed;
        if (ahead > 0) steerToward(s.vel, wish.x, wish.z, TUNING.slideSteer * dt);
      }
      speed = Math.max(TUNING.crawlSpeed, speed - TUNING.slideFriction * dt);
      setHorizontalSpeed(s.vel, speed);
      this.slideDirX = s.vel.x / speed;
      this.slideDirZ = s.vel.z / speed;
    } else if (wish.x || wish.z) {
      // Crouch walking.
      s.vel.x = wish.x * TUNING.crawlSpeed;
      s.vel.z = wish.z * TUNING.crawlSpeed;
      this.slideDirX = wish.x;
      this.slideDirZ = wish.z;
    } else if (blocked) {
      // Never leave the player stranded under a duct.
      s.vel.x = this.slideDirX * TUNING.crawlSpeed;
      s.vel.z = this.slideDirZ * TUNING.crawlSpeed;
    } else {
      applyGroundMovement(s.vel, 0, 0, 0, dt);
    }

    const finished =
      !input.slideHeld && (this.slideTime >= TUNING.slideMinTime || speed <= TUNING.slideEndSpeed);
    if (finished && this.standIfPossible()) {
      s.mode = 'ground';
      this.events.push({ type: 'slideEnd' });
    }
  }

  // ---------------------------------------------------------------- wall running

  private tryWallRun(input: PlayerInput): boolean {
    const s = this.state;
    if (input.moveZ <= 0 || this.airTime < 0.06 || s.vel.y > 7 || s.vel.y < -12) return false;
    const speed = horizontalSpeed(s.vel);
    if (speed < TUNING.wallMinSpeed) return false;
    const look = this.forward();

    for (const contact of findWalls(this.world, s.pos, TUNING.wallReach)) {
      if (this.spentWalls.has(contact.key)) continue;
      const into = s.vel.x * contact.nx + s.vel.z * contact.nz;
      if (into > 2.5) continue; // leaving the wall
      if (-into / speed > 0.86) continue; // head-on
      const tx = s.vel.x - contact.nx * into;
      const tz = s.vel.z - contact.nz * into;
      const tangent = Math.hypot(tx, tz);
      if (tangent < TUNING.wallMinSpeed) continue;
      const dirX = tx / tangent;
      const dirZ = tz / tangent;
      if (look.x * dirX + look.z * dirZ < 0.35) continue;
      // The wall must carry on ahead of us, not end right here.
      const ahead = { x: s.pos.x + dirX * 1.2, y: s.pos.y, z: s.pos.z + dirZ * 1.2 };
      if (!findWalls(this.world, ahead, TUNING.wallReach).some((c) => c.key === contact.key)) continue;

      this.kick = null;
      this.wall = { contact, tx: dirX, tz: dirZ, speed: Math.min(TUNING.wallMaxSpeed, tangent), time: 0 };
      s.mode = 'wallrun';
      s.wallSide = -contact.nx * -dirZ + -contact.nz * dirX > 0 ? 1 : -1;
      s.vel.y = Math.max(TUNING.wallStartLift, Math.min(4.5, s.vel.y * 0.55));
      this.jumpCuttable = false;
      this.jumped = true;
      this.stride = 0;
      this.events.push({ type: 'wallrunStart', side: s.wallSide as -1 | 1 });
      return true;
    }
    return false;
  }

  private endWallRun(allowGraceJump: boolean): void {
    const run = this.wall;
    if (!run) return;
    this.spentWalls.add(run.contact.key);
    if (allowGraceJump) {
      this.wallGrace = run;
      this.wallGraceTime = TUNING.wallCoyote;
    }
    this.wall = null;
    this.state.mode = 'air';
    this.state.wallSide = 0;
    this.airTime = 0;
    this.events.push({ type: 'wallrunEnd' });
  }

  private wallJump(run: WallRun): void {
    const s = this.state;
    const { nx, nz, key } = run.contact;
    const look = this.forward();
    // Looking away from the wall pushes off harder; forward speed is never traded away for it.
    const away = Math.max(TUNING.wallJumpAway, (look.x * nx + look.z * nz) * TUNING.wallJumpAim);
    const vx = run.tx * run.speed * 0.94 + nx * away;
    const vz = run.tz * run.speed * 0.94 + nz * away;
    s.vel.x = vx;
    s.vel.z = vz;
    s.vel.y = TUNING.wallJumpUp;
    s.mode = 'air';
    s.wallSide = 0;
    this.spentWalls.add(key);
    this.wall = null;
    this.kick = { tx: run.tx, tz: run.tz, speed: run.speed * 0.94 };
    this.wallGrace = null;
    this.wallGraceTime = 0;
    this.jumpBuffer = 0;
    this.jumpCuttable = false;
    this.airTime = 0;
    this.events.push({ type: 'walljump' });
  }

  private stepWallRun(input: PlayerInput, dt: number): void {
    const s = this.state;
    const run = this.wall!;
    run.time += dt;

    // A press just after the run starts is a late take-off jump, not a request to kick off.
    if (run.time < TUNING.wallKickDelay) this.jumpBuffer = 0;
    if (this.jumpBuffer > 0) {
      this.wallJump(run);
      return;
    }
    if (input.moveZ <= 0 || input.slidePressed || run.time >= TUNING.wallMaxTime) {
      this.endWallRun(true);
      return;
    }

    if (run.speed < TUNING.wallRunSpeed) run.speed = Math.min(TUNING.wallRunSpeed, run.speed + 14 * dt);
    else run.speed = Math.max(TUNING.wallRunSpeed, run.speed - 1.0 * dt);
    const gravity = run.time < TUNING.wallLateAfter ? TUNING.wallGravityEarly : TUNING.wallGravityLate;
    s.vel.y -= gravity * dt;
    // A slight pull keeps the body flush against the wall.
    const offset = run.contact.flush - s.pos[run.contact.axis];
    s.vel.x = run.tx * run.speed;
    s.vel.z = run.tz * run.speed;
    s.vel[run.contact.axis] = Math.max(-TUNING.wallPull, Math.min(TUNING.wallPull, offset * 14));

    const beforeX = s.pos.x;
    const beforeZ = s.pos.z;
    const fallSpeed = -s.vel.y;
    const result = moveAndCollide(this.world, s.pos, s.vel, s.height, dt, false);
    s.vel[run.contact.axis] = 0;
    this.footsteps(Math.hypot(s.pos.x - beforeX, s.pos.z - beforeZ), run.speed, true);

    if (result.grounded) {
      this.endWallRun(false);
      this.land(input, this.wishDirection(input), fallSpeed);
      return;
    }

    // A ledge at the end of the run can be caught directly.
    const blocked = run.contact.axis === 'x' ? result.hitZ : result.hitX;
    if (s.vel.y <= 1 || blocked) {
      const move = planMantle(this.world, s.pos, Math.min(0, s.vel.y), run.tx, run.tz, run.speed);
      if (move) {
        this.events.push({ type: 'wallrunEnd' });
        this.startMove(move);
        return;
      }
    }

    // Same reach as the grab, so a run that starts a little wide isn't dropped while pulling in.
    const stillThere = findWalls(this.world, s.pos, TUNING.wallReach).some((c) => c.key === run.contact.key);
    if (blocked || !stillThere) this.endWallRun(!blocked);
  }

  // ---------------------------------------------------------------- vault / climb / zipline

  private stepScripted(input: PlayerInput, dt: number): void {
    const s = this.state;
    const move = this.move!;
    move.elapsed += dt;
    s.moveProgress = Math.min(1, move.elapsed / move.duration);
    const previous = { ...s.pos };
    sampleMove(move, s.pos);
    s.vel.x = (s.pos.x - previous.x) / dt;
    s.vel.y = (s.pos.y - previous.y) / dt;
    s.vel.z = (s.pos.z - previous.z) / dt;
    if (move.elapsed < move.duration) return;

    s.pos = { ...move.end };
    s.vel = { x: move.exitX, y: 0, z: move.exitZ };
    this.move = null;
    s.moveProgress = 0;
    const support = this.world.sweep(bodyBox(s.pos, TUNING.crouchHeight), 'y', -0.1);
    const standing = hasHeadroom(this.world, s.pos);
    if (support.hit) {
      s.pos.y += support.moved;
      s.mode = standing && !input.slideHeld ? 'ground' : 'slide';
      this.coyote = TUNING.coyoteTime;
      if (s.mode === 'slide') {
        this.enterSlide(this.wishDirection(input));
        return;
      }
    } else {
      s.mode = 'air';
      this.airTime = 0;
      this.jumpCuttable = false;
      this.jumped = false;
      this.coyote = 0;
    }
    s.height = standing ? TUNING.standHeight : TUNING.crouchHeight;
  }

  private stepZipline(input: PlayerInput, dt: number): void {
    const s = this.state;
    const ride = this.zip!;
    const { from, to } = ride.zipline;
    const length = zipLength(ride.zipline);
    const dx = (to.x - from.x) / length;
    const dy = (to.y - from.y) / length;
    const dz = (to.z - from.z) / length;
    ride.time += dt;
    ride.speed = Math.min(TUNING.zipMaxSpeed, ride.speed + TUNING.zipAccel * dt);
    ride.t = Math.min(1, ride.t + (ride.speed * dt) / length);

    const ease = Math.exp(-14 * dt);
    ride.offset.x *= ease;
    ride.offset.y *= ease;
    ride.offset.z *= ease;
    s.pos.x = from.x + (to.x - from.x) * ride.t + ride.offset.x;
    s.pos.y = from.y + (to.y - from.y) * ride.t + ride.offset.y - TUNING.zipHang;
    s.pos.z = from.z + (to.z - from.z) * ride.t + ride.offset.z;
    s.vel.x = dx * ride.speed;
    s.vel.y = dy * ride.speed;
    s.vel.z = dz * ride.speed;

    // Letting go is only honoured near the bottom or with a roof close below, so a stray
    // key press halfway across the street can't drop the rider.
    const canDrop = ride.t > 0.85 || this.world.sweep(bodyBox(s.pos, s.height), 'y', -4).hit !== null;
    const letGo = ride.time > 0.3 && canDrop && (this.jumpBuffer > 0 || input.slidePressed);
    if (ride.t < 1 && !letGo) return;

    const jumped = this.jumpBuffer > 0;
    s.vel.y = jumped ? 5 : 0;
    s.mode = 'air';
    this.zip = null;
    this.zipCooldown = 1.0;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.airTime = 0;
    this.jumpCuttable = false;
    this.jumped = jumped;
    this.events.push({ type: 'zipEnd' });
  }
}
