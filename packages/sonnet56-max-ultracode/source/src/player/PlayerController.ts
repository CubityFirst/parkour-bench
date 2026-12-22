/**
 * The movement state machine. Deterministic: the same inputs, yaw and dt always give the same result,
 * which is what lets the tests play the whole course headlessly.
 *
 * States
 *   ground  running / walking on a surface
 *   air     jumping or falling (limited air control)
 *   slide   low, fast, decaying speed
 *   crouch  low and slow, used when there is no headroom to stand
 *   wallrun attached to a runnable wall
 *   vault   scripted hop over (or onto) a low obstacle
 *   mantle  scripted pull-up onto a ledge
 *   zipline hanging from a cable
 */
import { type Vec3, vec3, copyVec, setVec, clamp, lerp, easeInQuad, easeOutQuad, easeInOutSine, yawForward, yawRight } from '../core/math.ts';
import type { PlayerEvent, JumpKind } from '../game/events.ts';
import type { InputFrame } from '../input/InputFrame.ts';
import { type CollisionWorld, rayBox } from '../world/CollisionWorld.ts';
import type { LevelDefinition, Zipline } from '../world/types.ts';
import { PlayerPhysics, type Contacts } from './PlayerPhysics.ts';
import { findWalls, findVault, findMantle, findZipline, wallKey, type VaultPlan, type MantlePlan, type WallContact } from './ParkourSystem.ts';
import { TUNING } from './tuning.ts';

export type MoveState = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

/** Contextual "press E" hint for the HUD. */
export type ActionPrompt = 'vault' | 'climb' | 'zipline' | null;

interface ScriptedMove {
  kind: 'vault' | 'mantle';
  time: number;
  duration: number;
  from: Vec3;
  to: Vec3;
  apexY: number;
  exitX: number;
  exitZ: number;
  grounded: boolean;
  crouched: boolean;
}

interface ZipRide {
  line: Zipline;
  s: number;
  length: number;
  speed: number;
  dir: Vec3;
  /** Initial offset from the cable, eased to zero so the grab is not a teleport. */
  offset: Vec3;
  blend: number;
}

export class PlayerController {
  readonly physics: PlayerPhysics;
  private readonly level: LevelDefinition;

  state: MoveState = 'air';
  /** 0..1 momentum bonus: raises sprint top speed while the player keeps flowing. */
  flow = 0;
  /** -1 wall on the left, 1 wall on the right, 0 not wall running. */
  wallSide: -1 | 0 | 1 = 0;
  /** 0..1 through a vault or mantle. */
  actionProgress = 0;
  /** 0..1 through the current stride; drives head bob. */
  stridePhase = 0;
  foot: -1 | 1 = 1;
  /** Set once the player has fallen off the route; the game respawns them. */
  dead = false;
  prompt: ActionPrompt = null;

  private events: PlayerEvent[] = [];

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private useBuffer = 0;
  private slideTime = 0;
  private sinceSlide = 10;
  private stun = 0;
  private airTime = 0;
  private jumpActive = false;
  private springboardGrace = 0;
  /** Seconds since Space was last pressed. */
  private sincePress = 10;
  /** Ran off an edge without jumping: only a ledge that was nearly cleared is caught. */
  private steppedOff = false;

  private wallTime = 0;
  private wallRunCount = 0;
  private wallCoyote = 0;
  private releasedForward = 0;
  private readonly usedWalls = new Set<string>();
  private wallNormal = { x: 0, z: 0 };
  private wallTangent = { x: 0, z: 0 };
  private wallPlane = 0;

  private scripted: ScriptedMove | null = null;
  private zip: ZipRide | null = null;
  private zipCooldown = 0;

  private lastGroundY = 0;
  private strideDistance = 0;
  private promptTimer = 0;

  constructor(world: CollisionWorld, level: LevelDefinition) {
    this.physics = new PlayerPhysics(world);
    this.level = level;
  }

  get position(): Vec3 {
    return this.physics.position;
  }

  get velocity(): Vec3 {
    return this.physics.velocity;
  }

  get speed(): number {
    return Math.hypot(this.physics.velocity.x, this.physics.velocity.z);
  }

  /** Current sprint top speed including the momentum bonus. */
  get topSpeed(): number {
    return TUNING.sprintSpeed + this.flow * TUNING.flowBonus;
  }

  /** How much of the swing onto a cable is still to come: 1 at the grab, 0 once hanging or off it. */
  get boarding(): number {
    return this.state === 'zipline' && this.zip !== null ? this.zip.blend : 0;
  }

  /**
   * True on a zipline while letting go would put the runner down on something survivable, so the
   * HUD can offer the drop only then. The drop key itself works at any time.
   */
  get dropSafe(): boolean {
    const zip = this.zip;
    // Not while the grab is still easing onto the cable.
    if (!zip || zip.blend > 0) return false;
    // The fall is rehearsed coasting and steering back or to either side, since any of those may be
    // held, and without counting on a ledge grab.
    const length = Math.hypot(zip.dir.x, zip.dir.z) || 1;
    const x = zip.dir.x / length;
    const z = zip.dir.z / length;
    return [null, { x: -x, z: -z }, { x: -z, z: x }, { x: z, z: -x }].every((wish) => this.dropLands(wish));
  }

  drainEvents(): PlayerEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  respawn(spawn: Vec3): void {
    this.physics.reset(spawn);
    this.state = this.physics.grounded ? 'ground' : 'air';
    this.flow = 0;
    this.wallSide = 0;
    this.actionProgress = 0;
    this.stridePhase = 0;
    this.strideDistance = 0;
    this.dead = false;
    this.prompt = null;
    this.coyote = this.jumpBuffer = this.slideBuffer = this.useBuffer = 0;
    this.slideTime = this.stun = this.airTime = this.springboardGrace = 0;
    this.sinceSlide = this.sincePress = 10;
    this.jumpActive = false;
    this.steppedOff = false;
    this.wallTime = this.wallRunCount = this.wallCoyote = this.releasedForward = 0;
    this.usedWalls.clear();
    this.scripted = null;
    this.zip = null;
    this.zipCooldown = 0;
    this.lastGroundY = spawn.y;
    this.events = [{ type: 'respawn' }];
  }

  step(input: InputFrame, yaw: number, dt: number): void {
    if (this.dead) return;
    this.tickTimers(dt);
    if (input.jumpPressed) {
      this.jumpBuffer = TUNING.jumpBufferTime;
      this.sincePress = 0;
      this.steppedOff = false;
    }
    if (input.slidePressed) this.slideBuffer = TUNING.slideBufferTime;
    if (input.usePressed) this.useBuffer = 0.2;

    switch (this.state) {
      case 'ground':
        this.stepGround(input, yaw, dt);
        break;
      case 'air':
        this.stepAir(input, yaw, dt);
        break;
      case 'slide':
        this.stepSlide(input, yaw, dt);
        break;
      case 'crouch':
        this.stepCrouch(input, yaw, dt);
        break;
      case 'wallrun':
        this.stepWallRun(input, yaw, dt);
        break;
      case 'vault':
      case 'mantle':
        this.stepScripted(input, dt);
        break;
      case 'zipline':
        this.stepZip(dt);
        break;
    }

    this.updateFlow(input, dt);
    this.updateStride(dt);
    this.updatePrompt(yaw, dt);
    this.checkFall();
  }

  // ---------------------------------------------------------------------------------------------
  // Free movement states
  // ---------------------------------------------------------------------------------------------

  private stepGround(input: InputFrame, yaw: number, dt: number): void {
    if (this.useBuffer > 0 && this.tryInteract(input, yaw)) return;

    if (this.slideBuffer > 0) {
      this.slideBuffer = 0;
      if (this.speed >= TUNING.slideMinSpeed) {
        this.startSlide();
        this.stepSlide(input, yaw, dt);
      } else {
        this.enterCrouch();
        this.stepCrouch(input, yaw, dt);
      }
      return;
    }

    this.applyGroundControl(input, yaw, dt);
    if (this.inSpringboard()) this.springboardGrace = 0.18;
    if (this.jumpBuffer > 0 && this.onSpringboardRunUp()) this.jumpBuffer = 0;

    if (this.tryJump('ground')) {
      this.moveAirborne(input, yaw, dt);
      return;
    }

    this.physics.velocity.y = 0;
    this.moveAndReact(dt);
    if (!this.physics.grounded) this.leaveGround();
  }

  private launch(): void {
    this.physics.velocity.y = TUNING.springboardVelocity;
    this.coyote = 0;
    this.springboardGrace = 0;
    this.steppedOff = false;
    this.events.push({ type: 'jump', kind: 'springboard' });
  }

  private stepAir(input: InputFrame, yaw: number, dt: number): void {
    this.airTime += dt;
    if (this.useBuffer > 0 && this.tryInteract(input, yaw)) return;

    if (this.jumpBuffer > 0) {
      if (this.coyote > 0) this.tryJump('coyote');
      else if (this.wallCoyote > 0) this.wallJump(yaw);
    }

    // Stand back up as soon as there is room (after sliding off an edge under something).
    if (this.physics.height < TUNING.standHeight && this.canStand()) this.physics.height = TUNING.standHeight;

    this.applyAirControl(input, yaw, dt);
    this.moveAirborne(input, yaw, dt);
  }

  /** Gravity, collision and the things that can catch a falling player. */
  private moveAirborne(input: InputFrame, yaw: number, dt: number): void {
    const v = this.physics.velocity;
    const cut = this.jumpActive && !input.jumpHeld;
    const gravity = v.y > 0 ? TUNING.gravityRise * (cut ? TUNING.jumpCutScale : 1) : TUNING.gravityFall;
    v.y = Math.max(v.y - gravity * dt, -TUNING.terminalVelocity);

    // Grab before colliding so the approach speed is still known.
    if (this.airTime > 0.08 && this.tryMantle(input, yaw, dt)) return;

    // Taken before moving: a touchdown caught by the ground probe or a step-up reports no contact.
    const falling = Math.max(0, -v.y);
    const contacts = this.moveAndReact(dt, gravity);
    if (this.physics.grounded) {
      this.land(Math.max(contacts.impactSpeed, falling), input);
      return;
    }
    if (this.tryWallRun(input)) return;
    this.tryZip(false);
  }

  /**
   * True when the rest of a rising jump will carry the feet above whatever was just touched, so the
   * run should keep its speed and ride up the face instead of stopping.
   */
  private jumpWillClear(vx: number, vz: number, gravity: number): boolean {
    const v = this.physics.velocity;
    if (v.y <= 0) return false;
    const p = this.physics.position;
    const apex = p.y + (v.y * v.y) / (2 * gravity);
    const speed = Math.hypot(vx, vz) || 1;
    return this.physics.isFree(p.x + (vx / speed) * 0.08, apex, p.z + (vz / speed) * 0.08);
  }

  private stepSlide(input: InputFrame, yaw: number, dt: number): void {
    this.slideTime += dt;
    if (this.useBuffer > 0 && this.canStand() && this.tryInteract(input, yaw)) return;

    const v = this.physics.velocity;
    let speed = this.speed;
    if (speed > 0.1) {
      const forward = yawForward(yaw);
      const right = yawRight(yaw);
      // Looking around steers the slide a little; strafe keys steer it more.
      const wx = forward.x + right.x * input.moveStrafe * 0.8;
      const wz = forward.z + right.z * input.moveStrafe * 0.8;
      const length = Math.hypot(wx, wz) || 1;
      let dx = v.x / speed;
      let dz = v.z / speed;
      if (dx * (wx / length) + dz * (wz / length) > 0) {
        [dx, dz] = rotateToward(dx, dz, wx / length, wz / length, TUNING.slideTurnRate * dt);
      }
      speed = Math.max(0, speed - TUNING.slideFriction * dt);
      v.x = dx * speed;
      v.z = dz * speed;
    }

    if (this.inSpringboard()) this.springboardGrace = 0.18;
    if (this.jumpBuffer > 0 && this.onSpringboardRunUp()) this.jumpBuffer = 0;
    if (this.tryJump('slide')) {
      this.moveAirborne(input, yaw, dt);
      return;
    }

    v.y = 0;
    this.moveAndReact(dt);
    if (!this.physics.grounded) {
      this.events.push({ type: 'slideEnd' });
      this.sinceSlide = 0;
      this.leaveGround();
      return;
    }

    const headroom = this.canStand();
    const worn = headroom && (this.slideTime > TUNING.slideMaxTime || (!input.slideHeld && this.slideTime > TUNING.slideMinTime));
    if (this.speed < TUNING.slideEndSpeed || worn) this.endSlide(input);
  }

  private stepCrouch(input: InputFrame, yaw: number, dt: number): void {
    if (this.jumpBuffer > 0 && this.canStand()) {
      this.tryJump('ground');
      this.moveAirborne(input, yaw, dt);
      return;
    }
    this.applyGroundControl(input, yaw, dt, TUNING.crouchSpeed);
    this.physics.velocity.y = 0;
    this.moveAndReact(dt);
    if (!this.physics.grounded) {
      this.leaveGround();
      return;
    }
    if (!input.slideHeld && this.canStand()) {
      this.physics.height = TUNING.standHeight;
      this.state = 'ground';
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Ground and air steering
  // ---------------------------------------------------------------------------------------------

  private wishDirection(input: InputFrame, yaw: number): { x: number; z: number } | null {
    const forward = yawForward(yaw);
    const right = yawRight(yaw);
    const x = forward.x * input.moveForward + right.x * input.moveStrafe;
    const z = forward.z * input.moveForward + right.z * input.moveStrafe;
    const length = Math.hypot(x, z);
    return length < 1e-3 ? null : { x: x / length, z: z / length };
  }

  private applyGroundControl(input: InputFrame, yaw: number, dt: number, fixedTarget?: number): void {
    const v = this.physics.velocity;
    const wish = this.wishDirection(input, yaw);
    let speed = this.speed;
    if (!wish) {
      const next = Math.max(0, speed - TUNING.friction * dt);
      const k = speed > 0 ? next / speed : 0;
      v.x *= k;
      v.z *= k;
      return;
    }

    const sprinting = input.sprint && input.moveForward > 0;
    let target = sprinting ? this.topSpeed : TUNING.walkSpeed;
    if (input.moveForward < 0) target *= TUNING.backpedalScale;
    if (fixedTarget !== undefined) target = fixedTarget;
    if (this.stun > 0) target = Math.min(target, TUNING.walkSpeed * 0.6);

    // Pushing into a face keeps only the part of the run that points along it. Otherwise the sliver
    // of speed left by the collision is steered and rebuilt into a full-speed sideways slide, however
    // nearly head on the runner arrived.
    const share = this.alongFaceShare(wish);
    if (share < 1) {
      target *= share;
      speed = Math.min(speed, target);
    }

    let dx = wish.x;
    let dz = wish.z;
    if (speed > 0.5) {
      const cx = v.x / speed;
      const cz = v.z / speed;
      if (cx * wish.x + cz * wish.z < -0.35) {
        const next = Math.max(0, speed - TUNING.reverseBrake * dt);
        v.x = cx * next;
        v.z = cz * next;
        return;
      }
      [dx, dz] = rotateToward(cx, cz, wish.x, wish.z, TUNING.turnRate * dt);
    }

    if (speed < target) {
      const accel = speed < TUNING.walkSpeed ? TUNING.accelLow : TUNING.accelHigh;
      speed = Math.min(target, speed + accel * dt);
    } else {
      const decel = sprinting ? TUNING.overspeedFriction : TUNING.friction * 0.6;
      speed = Math.max(target, speed - decel * dt);
    }
    v.x = dx * speed;
    v.z = dz * speed;
  }

  /** 1 in the open; pressed into a face, the share of the wished direction that runs along it. */
  private alongFaceShare(wish: { x: number; z: number }): number {
    const v = this.physics.velocity;
    let share = 1;
    // A collision leaves that velocity component at exactly zero, as does standing still.
    if (v.x === 0 && wish.x !== 0 && this.isAgainstFace(Math.sign(wish.x), 0)) share *= Math.abs(wish.z);
    if (v.z === 0 && wish.z !== 0 && this.isAgainstFace(0, Math.sign(wish.z))) share *= Math.abs(wish.x);
    return share;
  }

  /**
   * Is something too tall to step onto touching the body on the given side? Red running walls do not
   * count: runners hug them on the way in, and need their full speed there.
   */
  private isAgainstFace(dx: number, dz: number): boolean {
    const p = this.physics.position;
    const r = TUNING.halfWidth;
    const x = p.x + dx * 0.002;
    const z = p.z + dz * 0.002;
    const faces = this.physics.world.query(x - r, p.y + TUNING.stepHeight, z - r, x + r, p.y + this.physics.height, z + r);
    return faces.some((solid) => !solid.runnable);
  }

  private applyAirControl(input: InputFrame, yaw: number, dt: number): void {
    const wish = this.wishDirection(input, yaw);
    if (wish) steerInAir(this.physics.velocity, wish, dt);
  }

  /**
   * Move with collisions and handle running head first into something.
   * `risingGravity` is given while airborne so a jump that will clear the obstacle keeps its speed.
   */
  private moveAndReact(dt: number, risingGravity = 0): Contacts {
    const v = this.physics.velocity;
    const vx = v.x;
    const vz = v.z;
    const contacts = this.physics.move(dt, true);
    if (risingGravity > 0 && (contacts.hitX !== 0 || contacts.hitZ !== 0) && this.jumpWillClear(vx, vz, risingGravity)) {
      if (contacts.hitX !== 0) v.x = vx;
      if (contacts.hitZ !== 0) v.z = vz;
      return contacts;
    }
    const headOn =
      (contacts.hitX !== 0 && Math.abs(vx) > 6.5 && Math.abs(vx) > Math.abs(vz) * 1.5) ||
      (contacts.hitZ !== 0 && Math.abs(vz) > 6.5 && Math.abs(vz) > Math.abs(vx) * 1.5);
    if (headOn) {
      this.events.push({ type: 'bonk', speed: Math.hypot(vx, vz) });
      this.flow = 0;
    }
    return contacts;
  }

  // ---------------------------------------------------------------------------------------------
  // Jumping and landing
  // ---------------------------------------------------------------------------------------------

  private tryJump(kind: 'ground' | 'slide' | 'coyote'): boolean {
    if (this.jumpBuffer <= 0) return false;
    // Never stand up into a ceiling (sliding, crouching, or just slid off a ledge under something).
    if (this.physics.height < TUNING.standHeight && !this.canStand()) return false;
    const fromSlide = this.state === 'slide';
    const launched = this.springboardGrace > 0;
    const v = this.physics.velocity;
    v.y = launched ? TUNING.springboardVelocity : TUNING.jumpVelocity;
    if (fromSlide) {
      this.events.push({ type: 'slideEnd' });
      this.sinceSlide = 0;
    }
    this.physics.height = TUNING.standHeight;
    this.physics.grounded = false;
    this.physics.ground = null;
    this.state = 'air';
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.springboardGrace = 0;
    this.airTime = 0;
    this.jumpActive = !launched;
    const jump: JumpKind = launched ? 'springboard' : fromSlide ? 'slide' : kind;
    this.events.push({ type: 'jump', kind: jump });
    return true;
  }

  private leaveGround(): void {
    this.state = 'air';
    this.airTime = 0;
    this.coyote = TUNING.coyoteTime;
    this.jumpActive = false;
    // Otherwise the ledge grab would carry a runner over any gap without a jump.
    this.steppedOff = this.sincePress > TUNING.walkOffGrace;
    // Running or sliding off the lip of a springboard launches without needing the jump key.
    if (this.springboardGrace > 0 && this.speed > TUNING.slideMinSpeed) this.launch();
  }

  private land(impact: number, input: InputFrame): void {
    const v = this.physics.velocity;
    const airborne = this.airTime;
    this.jumpActive = false;
    this.coyote = 0;
    this.wallCoyote = 0;
    this.airTime = 0;
    this.wallRunCount = 0;
    this.usedWalls.clear();

    let kind: 'soft' | 'medium' | 'hard' | 'roll' = 'soft';
    if (impact > TUNING.hardLandingSpeed) {
      if (this.slideBuffer > 0 || input.slideHeld) {
        kind = 'roll';
        this.slideBuffer = 0;
        this.flow = Math.min(1, this.flow + 0.1);
      } else {
        kind = 'hard';
        v.x *= 0.45;
        v.z *= 0.45;
        this.flow = 0;
        this.stun = TUNING.hardLandingStun;
      }
    } else if (impact > 10) {
      kind = 'medium';
      v.x *= 0.96;
      v.z *= 0.96;
    }

    this.state = 'ground';
    if (this.canStand()) this.physics.height = TUNING.standHeight;
    else this.enterCrouch();
    if (airborne > 0.12 || impact > 4) this.events.push({ type: 'land', impact, kind });

    const wantsSlide = input.slideHeld || this.slideBuffer > 0;
    if (kind !== 'roll' && kind !== 'hard' && wantsSlide && this.speed >= TUNING.slideMinSpeed && this.state === 'ground') {
      this.slideBuffer = 0;
      this.startSlide();
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Slide and crouch
  // ---------------------------------------------------------------------------------------------

  private canStand(): boolean {
    const p = this.physics.position;
    return this.physics.isFree(p.x, p.y, p.z, TUNING.standHeight);
  }

  private startSlide(): void {
    const v = this.physics.velocity;
    const speed = this.speed;
    const boost = this.sinceSlide > TUNING.slideBoostCooldown ? TUNING.slideBoost : 0;
    const cap = TUNING.sprintSpeed + TUNING.flowBonus + TUNING.slideBoost;
    const next = speed >= cap ? speed : Math.min(cap, speed + boost);
    if (speed > 0.01) {
      v.x *= next / speed;
      v.z *= next / speed;
    }
    this.state = 'slide';
    this.slideTime = 0;
    this.physics.height = TUNING.crouchHeight;
    this.events.push({ type: 'slideStart' });
  }

  private endSlide(input: InputFrame): void {
    this.sinceSlide = 0;
    this.events.push({ type: 'slideEnd' });
    if (!input.slideHeld && this.canStand()) {
      this.physics.height = TUNING.standHeight;
      this.state = 'ground';
    } else {
      this.enterCrouch();
    }
  }

  private enterCrouch(): void {
    this.state = 'crouch';
    this.physics.height = TUNING.crouchHeight;
  }

  private inSpringboard(): boolean {
    const p = this.physics.position;
    return this.level.springboards.some(
      (s) => p.x >= s.min.x && p.x <= s.max.x && p.z >= s.min.z && p.z <= s.max.z && p.y >= s.min.y - 0.05 && p.y <= s.max.y,
    );
  }

  /**
   * Running at launch speed over, or just short of, a ramp that ends in a drop. A jump from here
   * comes down short of what the lip itself gives, so the press is dropped and the lip launches.
   */
  private onSpringboardRunUp(): boolean {
    const speed = this.speed;
    if (speed <= TUNING.slideMinSpeed) return false;
    const p = this.physics.position;
    const dx = this.physics.velocity.x / speed;
    const dz = this.physics.velocity.z / speed;
    return this.level.springboards.some((s) => {
      if (p.y < s.min.y - 0.05 || p.y > s.max.y) return false;
      const hit = rayBox(p.x, 0, p.z, dx, 0, dz, { x: s.min.x, y: -1, z: s.min.z }, { x: s.max.x, y: 1, z: s.max.z });
      if (!hit || hit.exit < 0 || hit.enter > TUNING.springboardRunUp) return false;
      // Only a heading that carries on over the edge: no floor just past where it leaves the ramp.
      const past = hit.exit + TUNING.halfWidth + 0.1;
      return this.physics.findGround(p.x + dx * past, p.y, p.z + dz * past, 1) === null;
    });
  }

  // ---------------------------------------------------------------------------------------------
  // Wall running
  // ---------------------------------------------------------------------------------------------

  private tryWallRun(input: InputFrame): boolean {
    if (input.moveForward <= 0 || this.wallRunCount >= TUNING.wallRunLimit || this.airTime < 0.07) return false;
    if (this.physics.height < TUNING.standHeight) return false;
    const v = this.physics.velocity;
    if (this.speed < TUNING.wallRunMinSpeed || v.y < -13) return false;

    for (const wall of findWalls(this.physics)) {
      if (this.usedWalls.has(wallKey(wall))) continue;
      let tx = -wall.nz;
      let tz = wall.nx;
      let along = v.x * tx + v.z * tz;
      if (along < 0) {
        tx = -tx;
        tz = -tz;
        along = -along;
      }
      if (along < TUNING.wallRunMinSpeed - 0.5) continue;
      if (v.x * wall.nx + v.z * wall.nz > 2) continue; // moving away from the wall
      if (!this.wallContinues(wall, tx, tz, 0.8)) continue;
      this.startWallRun(wall, tx, tz, along);
      return true;
    }
    return false;
  }

  private wallContinues(wall: WallContact, tx: number, tz: number, distance: number): boolean {
    const p = this.physics.position;
    const x = wall.nx !== 0 ? wall.plane - wall.nx * 0.05 : p.x + tx * distance;
    const z = wall.nz !== 0 ? wall.plane - wall.nz * 0.05 : p.z + tz * distance;
    return this.physics.world.containsPoint(x, p.y + 1.0, z);
  }

  private startWallRun(wall: WallContact, tx: number, tz: number, along: number): void {
    const v = this.physics.velocity;
    const speed = clamp(along, 8, TUNING.sprintSpeed + TUNING.flowBonus + 1);
    v.x = tx * speed;
    v.z = tz * speed;
    v.y = clamp(v.y, 1.6, 3.2);

    // Right of the running direction is (-tz, tx); the wall sits opposite its normal.
    this.wallSide = -wall.nx * -tz + -wall.nz * tx > 0 ? 1 : -1;
    this.wallNormal = { x: wall.nx, z: wall.nz };
    this.wallPlane = wall.plane;
    this.wallTangent = { x: tx, z: tz };
    this.state = 'wallrun';
    this.wallTime = 0;
    this.releasedForward = 0;
    // Kicking off needs a fresh press, not one still buffered from before the wall was reached.
    this.jumpBuffer = 0;
    this.steppedOff = false;
    this.wallRunCount += 1;
    this.usedWalls.add(wallKey(wall));
    this.flow = Math.min(1, this.flow + 0.15);
    this.jumpActive = false;
    this.events.push({ type: 'wallRunStart', side: this.wallSide });
  }

  private stepWallRun(input: InputFrame, yaw: number, dt: number): void {
    this.wallTime += dt;
    this.releasedForward = input.moveForward <= 0 ? this.releasedForward + dt : 0;

    // An earlier press stays buffered for a moment and then expires without kicking off.
    if (this.jumpBuffer > 0 && this.wallTime > TUNING.wallJumpDelay) {
      this.wallJump(yaw);
      this.moveAirborne(input, yaw, dt);
      return;
    }

    const v = this.physics.velocity;
    const t = this.wallTangent;
    const n = this.wallNormal;
    let speed = v.x * t.x + v.z * t.z;
    if (speed < this.topSpeed) speed = Math.min(this.topSpeed, speed + 5 * dt);
    v.y -= (this.wallTime < TUNING.wallRunLateAfter ? TUNING.wallRunEarlyGravity : TUNING.wallRunLateGravity) * dt;
    // Draw the runner in if they latched on from a little way out, then just keep contact.
    const p = this.physics.position;
    const gap = (n.x !== 0 ? (p.x - this.wallPlane) * n.x : (p.z - this.wallPlane) * n.z) - TUNING.halfWidth;
    const pull = gap > 0.05 ? 5.5 : 1.5;
    v.x = t.x * speed - n.x * pull;
    v.z = t.z * speed - n.z * pull;

    // A ledge ahead (the far rooftop) is grabbed straight from the wall.
    if (this.tryMantle(input, yaw, dt)) {
      this.wallSide = 0;
      this.events.push({ type: 'wallRunEnd' });
      return;
    }

    const falling = Math.max(0, -v.y);
    const contacts = this.physics.move(dt, false);
    // Pressing into the wall is only a contact aid; it must not carry over into the next state.
    v.x = t.x !== 0 ? v.x : 0;
    v.z = t.z !== 0 ? v.z : 0;

    if (this.physics.grounded) {
      this.wallSide = 0;
      this.events.push({ type: 'wallRunEnd' });
      this.land(Math.max(contacts.impactSpeed, falling), input);
      return;
    }

    const blocked = (t.x !== 0 && contacts.hitX !== 0) || (t.z !== 0 && contacts.hitZ !== 0);
    const attached = findWalls(this.physics, TUNING.wallRunReach + 0.1).some((w) => w.nx === n.x && w.nz === n.z);
    if (
      blocked ||
      !attached ||
      this.wallTime > TUNING.wallRunDuration ||
      speed < 4 ||
      this.releasedForward > 0.25 ||
      input.slidePressed
    ) {
      this.wallSide = 0;
      this.state = 'air';
      this.airTime = 0.1;
      this.wallCoyote = blocked ? 0 : TUNING.wallCoyoteTime;
      this.events.push({ type: 'wallRunEnd' });
    }
  }

  private wallJump(yaw: number): void {
    const v = this.physics.velocity;
    const t = this.wallTangent;
    const n = this.wallNormal;
    const along = Math.max(0, v.x * t.x + v.z * t.z);
    let hx = t.x * along + n.x * TUNING.wallJumpPush;
    let hz = t.z * along + n.z * TUNING.wallJumpPush;

    // Looking away from the wall aims the jump that way.
    const look = yawForward(yaw);
    const away = look.x * n.x + look.z * n.z;
    if (away > 0.2) {
      const magnitude = Math.hypot(hx, hz);
      const blend = Math.min(0.6, away * 0.6);
      hx = lerp(hx, look.x * magnitude, blend);
      hz = lerp(hz, look.z * magnitude, blend);
      const length = Math.hypot(hx, hz) || 1;
      hx *= magnitude / length;
      hz *= magnitude / length;
    }

    v.x = hx;
    v.z = hz;
    v.y = TUNING.wallJumpUp;
    if (this.state === 'wallrun') this.events.push({ type: 'wallRunEnd' });
    this.state = 'air';
    this.wallSide = 0;
    this.wallCoyote = 0;
    this.jumpBuffer = 0;
    this.airTime = 0;
    this.jumpActive = false;
    this.events.push({ type: 'jump', kind: 'wall' });
  }

  // ---------------------------------------------------------------------------------------------
  // Vault, mantle and interaction
  // ---------------------------------------------------------------------------------------------

  private tryInteract(input: InputFrame, yaw: number): boolean {
    if (this.tryZip(true)) {
      this.useBuffer = 0;
      return true;
    }
    // [E] must not do what running off an edge may not: reach across the gap to the far roof.
    if (this.state === 'air' && this.steppedOff) return false;
    const forward = yawForward(yaw);
    const vault = findVault(this.physics, forward.x, forward.z, this.speed);
    if (vault) {
      this.useBuffer = 0;
      this.startVault(vault, forward.x, forward.z);
      return true;
    }
    const mantle = findMantle(this.physics, forward.x, forward.z);
    if (mantle && (input.moveForward >= 0 || this.state === 'air')) {
      this.useBuffer = 0;
      this.startMantle(mantle, forward.x, forward.z);
      return true;
    }
    return false;
  }

  /** Automatic ledge recovery while airborne. */
  private tryMantle(input: InputFrame, yaw: number, dt: number): boolean {
    if (input.moveForward < 0 || this.steppedOff) return false;
    const v = this.physics.velocity;
    const speed = this.speed;
    const headings: { x: number; z: number }[] = [];
    if (this.state === 'wallrun') {
      headings.push(this.wallTangent);
    } else {
      if (speed > 2) headings.push({ x: v.x / speed, z: v.z / speed });
      // Holding forward also grabs what the runner faces: pressed flat against a ledge, or scraping
      // along it after arriving at an angle, the movement no longer points at it.
      if (input.moveForward > 0) headings.push(yawForward(yaw));
    }
    for (const { x: fx, z: fz } of headings) {
      const plan = findMantle(this.physics, fx, fz);
      if (!plan) continue;
      const approach = Math.max(0, v.x * fx + v.z * fz);
      // If the jump itself will carry the feet onto the ledge, let it, unless the face is about to
      // stop the run dead.
      const clears = v.y > 0 && this.physics.position.y + (v.y * v.y) / (2 * TUNING.gravityRise) >= plan.to.y;
      if (clears && (approach <= 2 || plan.distance > approach * dt * 2 + 0.03)) return false;
      this.startMantle(plan, fx, fz, approach);
      return true;
    }
    return false;
  }

  private startVault(plan: VaultPlan, fx: number, fz: number): void {
    const speed = this.speed;
    const exit = plan.onto ? clamp(speed * 0.8, 4.5, 9) : Math.max(speed, 6.5);
    this.beginScripted({
      kind: 'vault',
      time: 0,
      duration: clamp(0.5 - speed * 0.018, 0.28, 0.45),
      from: copyVec(this.physics.position),
      to: copyVec(plan.to),
      apexY: plan.apexY,
      exitX: fx * exit,
      exitZ: fz * exit,
      grounded: plan.grounded,
      crouched: plan.onto && !this.physics.isFree(plan.to.x, plan.to.y, plan.to.z, TUNING.standHeight),
    });
  }

  private startMantle(plan: MantlePlan, fx: number, fz: number, approach = this.speed): void {
    const exit = clamp(approach * 0.75, 3.5, 8);
    this.beginScripted({
      kind: 'mantle',
      time: 0,
      duration: 0.24 + plan.height * 0.09,
      from: copyVec(this.physics.position),
      to: copyVec(plan.to),
      apexY: plan.to.y + 0.05,
      exitX: fx * exit,
      exitZ: fz * exit,
      grounded: true,
      crouched: plan.crouched,
    });
  }

  private beginScripted(move: ScriptedMove): void {
    if (this.state === 'slide') {
      this.sinceSlide = 0;
      this.events.push({ type: 'slideEnd' });
    }
    this.scripted = move;
    this.state = move.kind;
    this.actionProgress = 0;
    this.physics.height = TUNING.crouchHeight;
    this.physics.grounded = false;
    this.physics.ground = null;
    this.jumpActive = false;
    this.wallSide = 0;
    this.flow = Math.min(1, this.flow + 0.12);
    this.events.push({ type: move.kind, duration: move.duration });
  }

  private stepScripted(input: InputFrame, dt: number): void {
    const move = this.scripted!;
    move.time += dt;
    const u = Math.min(1, move.time / move.duration);
    this.actionProgress = u;
    const p = this.physics.position;
    const { from, to } = move;

    if (move.kind === 'vault') {
      const split = 0.45;
      p.x = lerp(from.x, to.x, u);
      p.z = lerp(from.z, to.z, u);
      p.y = u < split ? lerp(from.y, move.apexY, easeOutQuad(u / split)) : lerp(move.apexY, to.y, easeInQuad((u - split) / (1 - split)));
    } else {
      // Pull up first, then swing forward onto the ledge.
      const split = 0.6;
      const across = u < split ? 0.15 * (u / split) : 0.15 + 0.85 * easeInOutSine((u - split) / (1 - split));
      p.x = lerp(from.x, to.x, across);
      p.z = lerp(from.z, to.z, across);
      p.y = u < split ? lerp(from.y, move.apexY, easeOutQuad(u / split)) : lerp(move.apexY, to.y, (u - split) / (1 - split));
    }

    const v = this.physics.velocity;
    v.x = move.exitX;
    v.y = 0;
    v.z = move.exitZ;
    if (u < 1) return;

    p.x = to.x;
    p.y = to.y;
    p.z = to.z;
    this.scripted = null;
    this.actionProgress = 0;
    this.physics.height = move.crouched ? TUNING.crouchHeight : TUNING.standHeight;
    this.airTime = 0.1;
    this.steppedOff = false;
    this.physics.refreshGround();
    if (this.physics.grounded) {
      this.state = move.crouched ? 'crouch' : 'ground';
      this.wallRunCount = 0;
      this.usedWalls.clear();
      this.lastGroundY = p.y;
      if (this.state === 'ground' && (input.slideHeld || this.slideBuffer > 0) && this.speed >= TUNING.slideMinSpeed) {
        this.slideBuffer = 0;
        this.startSlide();
      }
    } else {
      this.state = 'air';
      this.coyote = TUNING.coyoteTime;
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Zipline
  // ---------------------------------------------------------------------------------------------

  private tryZip(manual: boolean): boolean {
    if (this.zipCooldown > 0) return false;
    if (!manual && this.state !== 'air') return false;
    const contact = findZipline(this.physics, this.level.ziplines);
    if (!contact) return false;

    const { line, s, length } = contact;
    const dir = vec3((line.to.x - line.from.x) / length, (line.to.y - line.from.y) / length, (line.to.z - line.from.z) / length);
    const v = this.physics.velocity;
    const p = this.physics.position;
    const speed = clamp(v.x * dir.x + v.z * dir.z, TUNING.zipMinSpeed, TUNING.zipMaxSpeed);
    const offset = vec3(
      p.x - (line.from.x + dir.x * s),
      p.y - (line.from.y + dir.y * s - TUNING.zipHang),
      p.z - (line.from.z + dir.z * s),
    );
    if (this.state === 'slide') this.events.push({ type: 'slideEnd' });
    this.zip = { line, s, length, speed, dir, offset, blend: 1 };
    this.state = 'zipline';
    this.physics.height = TUNING.standHeight;
    this.physics.grounded = false;
    this.physics.ground = null;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.wallSide = 0;
    this.flow = Math.min(1, this.flow + 0.1);
    this.events.push({ type: 'zipStart' });
    return true;
  }

  private stepZip(dt: number): void {
    const zip = this.zip!;
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = 0;
      this.releaseZip('jump');
      return;
    }
    if (this.slideBuffer > 0) {
      this.slideBuffer = 0;
      this.releaseZip('drop');
      return;
    }

    const acceleration = TUNING.gravityFall * Math.max(0, -zip.dir.y) * 0.7 + TUNING.zipBoost;
    zip.speed = Math.min(TUNING.zipMaxSpeed, zip.speed + acceleration * dt);
    zip.s += zip.speed * dt;
    zip.blend = Math.max(0, zip.blend - dt / 0.22);

    const k = zip.blend * zip.blend;
    const x = zip.line.from.x + zip.dir.x * zip.s + zip.offset.x * k;
    const y = zip.line.from.y + zip.dir.y * zip.s - TUNING.zipHang + zip.offset.y * k;
    const z = zip.line.from.z + zip.dir.z * zip.s + zip.offset.z * k;
    // Never drag the body through geometry.
    if (!this.physics.isFree(x, y + 0.05, z, TUNING.crouchHeight)) {
      this.releaseZip('drop');
      return;
    }
    const p = this.physics.position;
    p.x = x;
    p.y = y;
    p.z = z;
    const v = this.physics.velocity;
    v.x = zip.dir.x * zip.speed;
    v.y = zip.dir.y * zip.speed;
    v.z = zip.dir.z * zip.speed;
    this.lastGroundY = y;

    if (zip.s >= zip.length - 0.7) this.releaseZip('end');
  }

  /** The velocity the runner leaves the cable with. */
  private zipExitVelocity(how: 'end' | 'jump' | 'drop'): Vec3 {
    const zip = this.zip!;
    const horizontal = how === 'jump' ? 1 : how === 'end' ? 0.6 : 0.55;
    const up = how === 'jump' ? 6.5 : how === 'end' ? 3 : 0;
    return vec3(zip.dir.x * zip.speed * horizontal, up, zip.dir.z * zip.speed * horizontal);
  }

  /** Would a drop from here, steering toward `wish`, reach a surface before it counted as a fall? */
  private dropLands(wish: { x: number; z: number } | null): boolean {
    const body = new PlayerPhysics(this.physics.world);
    body.position = copyVec(this.physics.position);
    body.velocity = this.zipExitVelocity('drop');
    const lowest = Math.max(body.position.y - TUNING.killFall, this.level.streetY + 2);
    const dt = 1 / 120;
    const v = body.velocity;
    while (body.position.y >= lowest) {
      if (wish) steerInAir(v, wish, dt);
      v.y = Math.max(v.y - TUNING.gravityFall * dt, -TUNING.terminalVelocity);
      body.move(dt);
      if (!body.grounded) continue;
      // Touching the last sliver of a roof at speed is no safe landing: floor has to carry on a way.
      const p = body.position;
      return body.findGround(p.x + v.x * 0.3, p.y, p.z + v.z * 0.3, 0.5) !== null;
    }
    return false;
  }

  private releaseZip(how: 'end' | 'jump' | 'drop'): void {
    setVec(this.physics.velocity, this.zipExitVelocity(how));
    this.zip = null;
    this.zipCooldown = 0.7;
    this.state = 'air';
    this.airTime = 0.1;
    this.jumpActive = false;
    this.steppedOff = false;
    this.wallRunCount = 0;
    this.usedWalls.clear();
    this.events.push({ type: 'zipEnd' });
    if (how === 'jump') this.events.push({ type: 'jump', kind: 'zip' });
  }

  // ---------------------------------------------------------------------------------------------
  // Bookkeeping
  // ---------------------------------------------------------------------------------------------

  private tickTimers(dt: number): void {
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = Math.max(0, this.slideBuffer - dt);
    this.useBuffer = Math.max(0, this.useBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.springboardGrace = Math.max(0, this.springboardGrace - dt);
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    this.stun = Math.max(0, this.stun - dt);
    this.sinceSlide += dt;
    this.sincePress += dt;
  }

  private updateFlow(input: InputFrame, dt: number): void {
    if (this.state === 'ground') {
      if (input.sprint && input.moveForward > 0 && this.speed > TUNING.sprintSpeed - 0.8) {
        this.flow = Math.min(1, this.flow + dt * 0.3);
      } else {
        this.flow = Math.max(0, this.flow - dt * (this.speed < 4 ? 1.6 : 0.5));
      }
    } else if (this.state === 'crouch') {
      this.flow = Math.max(0, this.flow - dt * 1.2);
    }
  }

  private updateStride(dt: number): void {
    const running = this.state === 'ground' || this.state === 'wallrun' || this.state === 'crouch';
    const speed = this.speed;
    if (!running || speed < 0.8) {
      this.stridePhase *= Math.max(0, 1 - dt * 8);
      this.strideDistance = this.stridePhase;
      return;
    }
    const stride = clamp(1.35 + speed * 0.12, 1.55, 2.6);
    this.strideDistance += speed * dt;
    if (this.strideDistance >= stride) {
      this.strideDistance %= stride;
      this.foot = this.foot === 1 ? -1 : 1;
      const kind = this.physics.ground?.kind;
      const surface =
        this.state === 'wallrun' ? 'wall' : kind === 'duct' || kind === 'gate' || kind === 'unit' || kind === 'barrier' ? 'metal' : 'roof';
      this.events.push({ type: 'step', speed, foot: this.foot, surface });
    }
    this.stridePhase = this.strideDistance / stride;
  }

  private updatePrompt(yaw: number, dt: number): void {
    this.promptTimer -= dt;
    if (this.promptTimer > 0) return;
    this.promptTimer = 0.1;
    this.prompt = null;
    if (this.state !== 'ground' && this.state !== 'air') return;
    if (this.zipCooldown <= 0 && findZipline(this.physics, this.level.ziplines)) {
      this.prompt = 'zipline';
      return;
    }
    if (this.state !== 'ground') return;
    const forward = yawForward(yaw);
    const vault = findVault(this.physics, forward.x, forward.z, this.speed);
    if (vault) this.prompt = vault.onto ? 'climb' : 'vault';
  }

  private checkFall(): void {
    const y = this.physics.position.y;
    if (this.physics.grounded || this.state === 'mantle' || this.state === 'vault') {
      this.lastGroundY = y;
      return;
    }
    // Hanging from a cable (which tracks its own height) or running a wall is not falling.
    if (this.state === 'wallrun' || this.state === 'zipline') return;
    if (y < this.lastGroundY - TUNING.killFall || y < this.level.streetY + 2) {
      this.dead = true;
      this.events.push({ type: 'fall' });
    }
  }
}

/** Limited steering of an airborne body toward the unit vector `wish`. */
function steerInAir(v: Vec3, wish: { x: number; z: number }, dt: number): void {
  let speed = Math.hypot(v.x, v.z);
  if (speed > 0.5) {
    const cx = v.x / speed;
    const cz = v.z / speed;
    if (cx * wish.x + cz * wish.z < -0.5) {
      speed = Math.max(0, speed - TUNING.airBrake * dt);
      v.x = cx * speed;
      v.z = cz * speed;
      return;
    }
    const [dx, dz] = rotateToward(cx, cz, wish.x, wish.z, TUNING.airTurnRate * dt);
    v.x = dx * speed;
    v.z = dz * speed;
  }
  const along = v.x * wish.x + v.z * wish.z;
  if (along < TUNING.airControlSpeed) {
    const add = Math.min(TUNING.airAccel * dt, TUNING.airControlSpeed - along);
    v.x += wish.x * add;
    v.z += wish.z * add;
    // Steering never adds speed beyond the existing momentum (no air strafing exploit).
    const cap = Math.max(speed, TUNING.airControlSpeed);
    const now = Math.hypot(v.x, v.z);
    if (now > cap) {
      v.x *= cap / now;
      v.z *= cap / now;
    }
  }
}

/** Rotate unit vector (x, z) toward unit vector (tx, tz) by at most `maxAngle` radians. */
function rotateToward(x: number, z: number, tx: number, tz: number, maxAngle: number): [number, number] {
  const angle = Math.atan2(x * tz - z * tx, x * tx + z * tz);
  const turn = clamp(angle, -maxAngle, maxAngle);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return [x * cos - z * sin, x * sin + z * cos];
}
