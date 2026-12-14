import * as THREE from 'three';
import type { CollisionWorld, SurfaceKind } from '../world/CollisionWorld';
import type { Input } from '../game/Input';
import type { MoveMode, PlayerPose } from '../game/types';
import { KinematicBody, PHYS, rampRiseRate } from './PlayerPhysics';
import { ParkourSystem, type TraversalPlan, type WallContact } from './ParkourSystem';

/** Callbacks for presentation (audio, camera, HUD). All optional. */
export interface PlayerEvents {
  jump?(kind: 'ground' | 'slide' | 'wall' | 'coyote'): void;
  land?(impact01: number, kind: 'soft' | 'medium' | 'hard' | 'roll'): void;
  footstep?(surface: SurfaceKind, speed: number): void;
  slideStart?(): void;
  slideEnd?(): void;
  wallRunStart?(side: -1 | 1): void;
  wallRunEnd?(): void;
  wallStep?(): void;
  vault?(): void;
  climb?(kind: 'mantle' | 'climb'): void;
  stepUp?(height: number): void;
}

/** What the HUD can suggest to the player right now. */
export type ContextAction = 'vault' | 'climb' | null;

/**
 * First-person parkour controller.
 *
 * Runs at a fixed timestep (see Game). Owns the movement state machine:
 *   ground (run / sprint / crouch) <-> air <-> wallrun
 *   ground -> slide -> ground / air
 *   ground / air -> vault | mantle (keyframed, collision pre-validated) -> ground / air
 */
export class PlayerController {
  readonly body: KinematicBody;
  readonly parkour: ParkourSystem;
  events: PlayerEvents = {};

  /** Look angles (radians). yaw 0 faces -Z; positive yaw turns left. */
  yaw = 0;
  pitch = 0;

  mode: MoveMode = 'ground';
  modeTime = 0;
  crouched = false;
  sprinting = false;

  /** Previous fixed-step feet position (for render interpolation). */
  readonly prevPos = new THREE.Vector3();

  // Timers / buffers (seconds).
  private timeSinceGrounded = 0;
  private jumpBuffer = 0;
  private vaultBuffer = 0;
  private slideBuffer = 0;
  private jumpedThisAir = false;
  private jumpCutAllowed = false;
  private timeSinceJump = 10;
  private lastSlideEnd = -10;
  private clock = 0;
  private stun = 0;
  private stepDt = 1 / 120;

  // Slide.
  private readonly slideDir = new THREE.Vector3();
  private slideSpeed = 0;
  private slideNominal = 0.75;

  // Wall run.
  private wall: WallContact | null = null;
  private wallSpeed = 0;
  private wallRunsSinceGround = 0;
  private readonly usedWalls: string[] = [];
  private wallCooldown = 0;
  private wallStepTimer = 0;

  // Keyframed traversal.
  private plan: TraversalPlan | null = null;
  private planTime = 0;
  private planTotal = 0;

  // Ramp launch.
  private lastRampLift = 0;

  // Presentation.
  stridePhase = 0;
  private lastStepIndex = 0;
  private strafeSpeed = 0;
  contextAction: ContextAction = null;
  private contextTimer = 0;

  private readonly wish = new THREE.Vector3();
  private readonly pose: PlayerPose = {
    mode: 'ground',
    speed: 0,
    verticalSpeed: 0,
    grounded: true,
    sprinting: false,
    crouched: false,
    stridePhase: 0,
    wallSide: 0,
    actionProgress: 0,
    pitch: 0,
    strafeSpeed: 0,
    modeTime: 0,
  };

  constructor(world: CollisionWorld) {
    this.body = new KinematicBody(world);
    this.parkour = new ParkourSystem(world, this.body);
  }

  get position(): THREE.Vector3 {
    return this.body.pos;
  }

  get velocity(): THREE.Vector3 {
    return this.body.vel;
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.body.vel.x, this.body.vel.z);
  }

  /** Eye height above the feet that the camera should aim for in the current state. */
  get targetEyeHeight(): number {
    if (this.mode === 'slide') return PHYS.EYE_SLIDE;
    if (this.crouched) return PHYS.EYE_CROUCH;
    return PHYS.EYE_STAND;
  }

  /** Places the player (respawn / start). Resets every movement state. */
  teleport(x: number, y: number, z: number, yaw: number, pitch = 0): void {
    this.body.pos.set(x, y, z);
    this.prevPos.copy(this.body.pos);
    this.body.vel.set(0, 0, 0);
    this.body.height = PHYS.STAND_HEIGHT;
    this.body.grounded = false;
    this.yaw = yaw;
    this.pitch = pitch;
    this.setMode('air');
    this.crouched = false;
    this.sprinting = false;
    this.timeSinceGrounded = 1;
    this.jumpBuffer = 0;
    this.vaultBuffer = 0;
    this.slideBuffer = 0;
    this.jumpedThisAir = true;
    this.jumpCutAllowed = false;
    this.stun = 0;
    this.wall = null;
    this.wallRunsSinceGround = 0;
    this.usedWalls.length = 0;
    this.wallCooldown = 0;
    this.plan = null;
    this.lastRampLift = 0;
    this.contextAction = null;
    // Settle onto the ground immediately so a respawn never starts with a fall.
    this.body.vel.y = -0.1;
    this.body.move(1 / 120, false, true);
    if (this.body.grounded) this.setMode('ground');
    this.body.vel.set(0, 0, 0);
    this.prevPos.copy(this.body.pos);
  }

  getPose(): PlayerPose {
    const p = this.pose;
    p.mode = this.mode;
    p.speed = this.horizontalSpeed;
    p.verticalSpeed = this.body.vel.y;
    p.grounded = this.body.grounded;
    p.sprinting = this.sprinting;
    p.crouched = this.crouched;
    p.stridePhase = this.stridePhase;
    p.wallSide = this.mode === 'wallrun' && this.wall ? this.wall.side : 0;
    p.actionProgress = this.plan ? Math.min(1, this.planTime / this.planTotal) : 0;
    p.pitch = this.pitch;
    p.strafeSpeed = this.strafeSpeed;
    p.modeTime = this.modeTime;
    return p;
  }

  /** Current traversal plan kind (vault / climb / mantle) for camera animation. */
  get actionKind(): TraversalPlan['kind'] | null {
    return this.plan ? this.plan.kind : null;
  }

  // ---------------------------------------------------------------------------
  // Fixed-step update
  // ---------------------------------------------------------------------------

  update(dt: number, input: Input): void {
    this.prevPos.copy(this.body.pos);
    this.stepDt = dt;
    this.clock += dt;
    this.modeTime += dt;

    // Latch edge-triggered input into short buffers.
    if (input.consumePressed('jump')) this.jumpBuffer = PHYS.JUMP_BUFFER;
    if (input.consumePressed('vault')) this.vaultBuffer = PHYS.VAULT_BUFFER;
    if (input.consumePressed('slide')) this.slideBuffer = PHYS.ROLL_WINDOW;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.vaultBuffer = Math.max(0, this.vaultBuffer - dt);
    this.slideBuffer = Math.max(0, this.slideBuffer - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.timeSinceJump += dt;
    this.stun = Math.max(0, this.stun - dt);

    const forward = (input.isHeld('forward') ? 1 : 0) - (input.isHeld('back') ? 1 : 0);
    const strafe = (input.isHeld('right') ? 1 : 0) - (input.isHeld('left') ? 1 : 0);
    const jumpHeld = input.isHeld('jump');
    const slideHeld = input.isHeld('slide');
    const sprintHeld = input.isHeld('sprint');

    // Wish direction in world space from the look yaw.
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    this.wish.set(fx * forward + rx * strafe, 0, fz * forward + rz * strafe);
    const wishLen = this.wish.length();
    if (wishLen > 1e-4) this.wish.multiplyScalar(1 / wishLen);

    switch (this.mode) {
      case 'ground':
        this.updateGround(dt, forward, strafe, wishLen > 0, sprintHeld, slideHeld);
        break;
      case 'air':
        this.updateAir(dt, forward, wishLen > 0, jumpHeld);
        break;
      case 'slide':
        this.updateSlide(dt, strafe, slideHeld);
        break;
      case 'wallrun':
        this.updateWallRun(dt, forward);
        break;
      case 'vault':
      case 'mantle':
        this.updatePlan(dt);
        break;
    }

    // Local strafe velocity (for camera roll).
    const v = this.body.vel;
    this.strafeSpeed = v.x * rx + v.z * rz;
    this.updateContextHint(dt);
  }

  private setMode(mode: MoveMode): void {
    if (this.mode === mode) return;
    const prev = this.mode;
    this.mode = mode;
    this.modeTime = 0;
    if (prev === 'slide') {
      this.lastSlideEnd = this.clock;
      this.events.slideEnd?.();
    }
    if (prev === 'wallrun') this.events.wallRunEnd?.();
  }

  // ---------------------------------------------------------------------------
  // Ground
  // ---------------------------------------------------------------------------

  private updateGround(dt: number, forward: number, strafe: number, hasWish: boolean, sprintHeld: boolean, slideHeld: boolean): void {
    const v = this.body.vel;
    const speed = Math.hypot(v.x, v.z);

    // Crouch / stand.
    if (this.crouched && !slideHeld) this.tryStand();

    // Slide start (buffered so pressing slide just before landing still slides).
    if (this.slideBuffer > 0 && speed >= PHYS.SLIDE_MIN_SPEED && !this.crouched) {
      this.slideBuffer = 0;
      this.startSlide(speed);
      this.updateSlide(dt, strafe, slideHeld);
      return;
    }
    if (slideHeld && speed < PHYS.SLIDE_MIN_SPEED && !this.crouched) {
      this.crouched = true;
      this.body.height = PHYS.CROUCH_HEIGHT;
    }

    // Vault / climb (E, or jump while an obstacle is right in front).
    if (this.vaultBuffer > 0 || this.jumpBuffer > 0) {
      const dir = this.travelDirection(hasWish);
      const plan = this.vaultBuffer > 0 ? this.parkour.planVault(dir.x, dir.z, speed) : null;
      // Jump only turns into a vault when an obstacle is close and we are moving.
      const jumpPlan = !plan && this.jumpBuffer > 0 && speed > 2.5 && !this.crouched ? this.parkour.planVault(dir.x, dir.z, speed, 0.35 + speed * 0.08) : null;
      const chosen = plan ?? (jumpPlan && jumpPlan.kind === 'vault' ? jumpPlan : null);
      if (chosen) {
        this.vaultBuffer = 0;
        this.jumpBuffer = 0;
        this.startPlan(chosen);
        return;
      }
      if (this.vaultBuffer > 0 && !this.crouched) {
        // E against a taller ledge: climb it.
        const climb = this.parkour.planMantle(dir.x, dir.z, speed);
        if (climb) {
          this.vaultBuffer = 0;
          this.startPlan(climb);
          return;
        }
      }
    }

    // Jump.
    if (this.jumpBuffer > 0 && (!this.crouched || this.tryStand())) {
      this.jump('ground');
      return;
    }

    // Movement.
    this.sprinting = sprintHeld && forward > 0 && !this.crouched;
    let target: number;
    if (this.crouched) target = PHYS.CROUCH_SPEED;
    else if (this.sprinting) target = PHYS.SPRINT_SPEED;
    else if (forward < 0) target = PHYS.BACK_SPEED;
    else if (forward === 0 && strafe !== 0) target = PHYS.STRAFE_SPEED;
    else target = PHYS.RUN_SPEED;
    if (this.stun > 0) target *= 0.45;
    this.accelerateGround(dt, hasWish, target);

    // Ramp launch speed.
    const ramp = this.body.groundRamp;
    this.lastRampLift = ramp ? Math.max(0, rampRiseRate(ramp, v.x, v.z)) : 0;

    this.integrate(dt, true);
    if (!this.body.grounded) this.leaveGround();
  }

  private accelerateGround(dt: number, hasWish: boolean, target: number): void {
    const v = this.body.vel;
    let speed = Math.hypot(v.x, v.z);
    // Project the wish direction off walls the body is pressed against. The collision clip
    // removes velocity into a wall; without this projection the velocity would be turned back
    // into the wall every tick, paying the sharp-turn cost and bleeding speed along the wall.
    // The probe starts above step height so steps and low ledges still count as walkable.
    let wishX = this.wish.x;
    let wishZ = this.wish.z;
    if (hasWish) {
      const p = this.body.pos;
      const probeY = p.y + PHYS.STEP_HEIGHT + 0.02;
      const probeH = this.body.height - PHYS.STEP_HEIGHT - 0.04;
      if (probeH > 0.1) {
        if (Math.abs(wishX) > 1e-3 && !this.body.fits(p.x + Math.sign(wishX) * 0.01, probeY, p.z, probeH)) wishX = 0;
        if (Math.abs(wishZ) > 1e-3 && !this.body.fits(p.x, probeY, p.z + Math.sign(wishZ) * 0.01, probeH)) wishZ = 0;
      }
      const wishLen = Math.hypot(wishX, wishZ);
      if (wishLen < 0.05) {
        hasWish = false; // pushing straight into a wall: behave like no input
      } else {
        wishX /= wishLen;
        wishZ /= wishLen;
        target *= Math.min(1, wishLen);
      }
    }
    if (!hasWish) {
      speed = Math.max(0, speed - PHYS.GROUND_FRICTION * dt);
      const len = Math.hypot(v.x, v.z);
      if (len > 1e-5) {
        v.x = (v.x / len) * speed;
        v.z = (v.z / len) * speed;
      } else {
        v.x = 0;
        v.z = 0;
      }
      return;
    }
    let dx = speed > 0.05 ? v.x / speed : wishX;
    let dz = speed > 0.05 ? v.z / speed : wishZ;
    const cos = dx * wishX + dz * wishZ;
    if (cos < -0.25 && speed > 1.2) {
      // Reversing: brake hard first.
      speed = Math.max(0, speed - PHYS.REVERSE_DECEL * dt);
    } else {
      // Rotate the velocity direction toward the wish direction (keeps momentum through turns).
      const cross = dx * wishZ - dz * wishX;
      const angle = Math.atan2(cross, cos);
      const maxTurn = PHYS.TURN_RATE * dt;
      const turn = Math.max(-maxTurn, Math.min(maxTurn, angle));
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      const ndx = dx * c - dz * s;
      const ndz = dx * s + dz * c;
      dx = ndx;
      dz = ndz;
      // Small speed cost for sharp turns at speed.
      speed *= 1 - Math.min(0.5, Math.abs(turn) * 0.12);
      if (speed < target) {
        const accel = speed < PHYS.RUN_SPEED ? PHYS.GROUND_ACCEL : PHYS.SPRINT_ACCEL;
        speed = Math.min(target, speed + accel * dt);
      } else {
        speed = Math.max(target, speed - PHYS.OVERSPEED_DECEL * dt);
      }
    }
    if (speed < 0.6 && cos < 0) {
      dx = wishX;
      dz = wishZ;
    }
    speed = Math.min(speed, PHYS.MAX_SPEED);
    v.x = dx * speed;
    v.z = dz * speed;
  }

  private tryStand(): boolean {
    if (this.body.height >= PHYS.STAND_HEIGHT) {
      this.crouched = false;
      return true;
    }
    const p = this.body.pos;
    if (this.body.fits(p.x, p.y, p.z, PHYS.STAND_HEIGHT)) {
      this.body.height = PHYS.STAND_HEIGHT;
      this.crouched = false;
      return true;
    }
    return false;
  }

  private jump(kind: 'ground' | 'slide' | 'coyote'): void {
    const v = this.body.vel;
    v.y = PHYS.JUMP_VELOCITY + this.lastRampLift * 0.6;
    this.jumpBuffer = 0;
    this.jumpedThisAir = true;
    this.jumpCutAllowed = true;
    this.timeSinceJump = 0;
    this.body.grounded = false;
    this.crouched = false;
    this.setMode('air');
    this.events.jump?.(kind);
    // Move this tick too, so takeoff never stalls for a frame.
    this.integrate(this.stepDt, true);
  }

  private leaveGround(): void {
    // Walked / slid off an edge: keep ramp launch speed, start coyote time.
    const v = this.body.vel;
    if (this.lastRampLift > 0) v.y = Math.max(v.y, this.lastRampLift);
    this.jumpedThisAir = false;
    this.jumpCutAllowed = false;
    this.timeSinceGrounded = 0;
    this.setMode('air');
  }

  // ---------------------------------------------------------------------------
  // Air
  // ---------------------------------------------------------------------------

  private updateAir(dt: number, forward: number, hasWish: boolean, jumpHeld: boolean): void {
    const v = this.body.vel;
    this.timeSinceGrounded += dt;
    this.sprinting = false;

    // Restore standing height after sliding off an edge, when there is room.
    if (this.body.height < PHYS.STAND_HEIGHT) this.tryStand();

    // Coyote jump: shortly after running off an edge.
    if (this.jumpBuffer > 0 && !this.jumpedThisAir && this.timeSinceGrounded <= PHYS.COYOTE_TIME && this.tryStand()) {
      this.jump('coyote');
      return;
    }

    const speed = Math.hypot(v.x, v.z);
    const look = this.travelDirection(false, true);

    // Ledge grab: moving / facing toward a ledge within reach.
    if (v.y < 3.5 && (forward > 0 || this.vaultBuffer > 0 || this.jumpBuffer > 0)) {
      const plan = this.parkour.planMantle(look.x, look.z, speed);
      if (plan) {
        this.vaultBuffer = 0;
        this.jumpBuffer = 0;
        this.startPlan(plan);
        return;
      }
    }

    // Wall run.
    if (
      forward > 0 &&
      this.wallCooldown <= 0 &&
      speed >= PHYS.WALLRUN_MIN_SPEED &&
      v.y > -9 &&
      this.wallRunsSinceGround < PHYS.WALLRUN_MAX_CHAIN &&
      this.modeTime > 0.03
    ) {
      const contact = this.parkour.findRunnableWall(v.x / speed, v.z / speed);
      if (contact && !this.usedWalls.includes(wallKey(contact))) {
        this.startWallRun(contact, speed);
        this.updateWallRun(dt, forward);
        return;
      }
      // Assist: drift toward a red (flagged) run wall that is a little out of reach.
      const near = this.parkour.findRunnableWall(v.x / speed, v.z / speed, PHYS.WALLRUN_ASSIST_RANGE);
      if (near && near.box.flags.wallRun && !this.usedWalls.includes(wallKey(near))) {
        v.x -= near.normal.x * PHYS.WALLRUN_ASSIST_ACCEL * dt;
        v.z -= near.normal.z * PHYS.WALLRUN_ASSIST_ACCEL * dt;
      }
    }

    // Air control: steer, but never gain speed beyond what we had (or a small minimum).
    if (hasWish) {
      const maxSpeed = Math.max(speed, PHYS.AIR_MIN_SPEED);
      v.x += this.wish.x * PHYS.AIR_ACCEL * dt;
      v.z += this.wish.z * PHYS.AIR_ACCEL * dt;
      const ns = Math.hypot(v.x, v.z);
      if (ns > maxSpeed) {
        v.x *= maxSpeed / ns;
        v.z *= maxSpeed / ns;
      }
    }

    // Gravity: lighter while rising with jump held, heavier when falling (snappy, not floaty).
    let g = v.y > 0 ? PHYS.GRAVITY_UP : PHYS.GRAVITY_DOWN;
    if (v.y > 0 && this.jumpCutAllowed && !jumpHeld && this.timeSinceJump > PHYS.JUMP_CUT_MIN_TIME) g *= PHYS.JUMP_CUT_GRAVITY;
    if (v.y <= 0) this.jumpCutAllowed = false;
    v.y = Math.max(v.y - g * dt, -PHYS.TERMINAL_VELOCITY);

    this.integrate(dt, true);
  }

  // ---------------------------------------------------------------------------
  // Slide
  // ---------------------------------------------------------------------------

  private startSlide(speed: number): void {
    const v = this.body.vel;
    this.slideDir.set(v.x / speed, 0, v.z / speed);
    const boost = this.clock - this.lastSlideEnd > PHYS.SLIDE_BOOST_COOLDOWN ? PHYS.SLIDE_BOOST : 0;
    this.slideSpeed = Math.min(PHYS.SLIDE_MAX_SPEED, Math.max(speed, speed + boost));
    this.slideNominal = 0.75;
    this.body.height = PHYS.CROUCH_HEIGHT;
    this.crouched = false;
    this.sprinting = false;
    this.setMode('slide');
    this.events.slideStart?.();
  }

  private updateSlide(dt: number, strafe: number, slideHeld: boolean): void {
    const v = this.body.vel;

    // Slight steering with A / D.
    if (strafe !== 0) {
      const turn = -strafe * PHYS.SLIDE_STEER * dt;
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      const x = this.slideDir.x * c - this.slideDir.z * s;
      const z = this.slideDir.x * s + this.slideDir.z * c;
      this.slideDir.set(x, 0, z);
    }

    // Friction, plus gravity along ramps (sliding downhill speeds you up).
    let accel = -PHYS.SLIDE_FRICTION;
    const ramp = this.body.groundRamp;
    if (ramp) {
      const rise = rampRiseRate(ramp, this.slideDir.x, this.slideDir.z); // dy per meter travelled
      accel -= PHYS.GRAVITY_DOWN * rise * 0.6;
    }
    this.slideSpeed = Math.min(PHYS.SLIDE_MAX_SPEED, Math.max(0, this.slideSpeed + accel * dt));
    v.x = this.slideDir.x * this.slideSpeed;
    v.z = this.slideDir.z * this.slideSpeed;
    this.lastRampLift = ramp ? Math.max(0, rampRiseRate(ramp, v.x, v.z)) : 0;

    // Jump out of the slide (needs head room to stand up).
    if (this.jumpBuffer > 0 && this.body.fits(this.body.pos.x, this.body.pos.y, this.body.pos.z, PHYS.STAND_HEIGHT)) {
      this.body.height = PHYS.STAND_HEIGHT;
      this.jump('slide');
      return;
    }

    if (this.slideHeldExtends(slideHeld)) this.slideNominal = Math.max(this.slideNominal, Math.min(this.modeTime + dt, PHYS.SLIDE_MAX_TIME));

    this.integrate(dt, true);
    // Hitting a wall kills the slide speed on that axis.
    this.slideSpeed = Math.min(this.slideSpeed, Math.hypot(v.x, v.z) + 0.01);

    if (!this.body.grounded) {
      this.leaveGround();
      return;
    }

    const headroom = this.body.fits(this.body.pos.x, this.body.pos.y, this.body.pos.z, PHYS.STAND_HEIGHT);
    const timeUp = this.modeTime >= this.slideNominal || this.modeTime >= PHYS.SLIDE_MAX_TIME;
    const tooSlow = this.slideSpeed < PHYS.SLIDE_END_SPEED;
    // Under a low ceiling the slide keeps going (as long as there is speed) so a tap never leaves you stuck.
    if (tooSlow || (timeUp && headroom)) {
      if (headroom) {
        this.body.height = PHYS.STAND_HEIGHT;
        this.crouched = false;
      } else {
        this.crouched = true;
      }
      this.setMode('ground');
    }
  }

  private slideHeldExtends(slideHeld: boolean): boolean {
    return slideHeld && this.modeTime < PHYS.SLIDE_MAX_TIME;
  }

  // ---------------------------------------------------------------------------
  // Wall run
  // ---------------------------------------------------------------------------

  private startWallRun(contact: WallContact, speed: number): void {
    const v = this.body.vel;
    this.wall = contact;
    const along = v.x * contact.tangent.x + v.z * contact.tangent.z;
    this.wallSpeed = Math.min(PHYS.MAX_SPEED, Math.max(along, speed * 0.92, PHYS.WALLRUN_MIN_ALONG_SPEED));
    v.y = Math.min(Math.max(v.y, PHYS.WALLRUN_START_VY), 5.5);
    this.wallRunsSinceGround++;
    this.usedWalls.push(wallKey(contact));
    this.wallStepTimer = 0;
    this.jumpCutAllowed = false;
    this.setMode('wallrun');
    this.events.wallRunStart?.(contact.side);
  }

  private updateWallRun(dt: number, forward: number): void {
    const wall = this.wall;
    const v = this.body.vel;
    if (!wall) {
      this.setMode('air');
      return;
    }

    // Wall jump: kick away from the wall, keeping most of the speed along it.
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = 0;
      const lookX = -Math.sin(this.yaw);
      const lookZ = -Math.cos(this.yaw);
      // Looking away from the wall lets the player aim the kick a little.
      const awayDot = lookX * wall.normal.x + lookZ * wall.normal.z;
      const aimX = awayDot > 0.2 ? lookX : wall.tangent.x;
      const aimZ = awayDot > 0.2 ? lookZ : wall.tangent.z;
      const keep = Math.max(this.wallSpeed * 0.95, 7.5);
      v.x = aimX * keep + wall.normal.x * PHYS.WALLRUN_JUMP_OUT;
      v.z = aimZ * keep + wall.normal.z * PHYS.WALLRUN_JUMP_OUT;
      const hs = Math.hypot(v.x, v.z);
      const cap = Math.max(keep, 9);
      if (hs > cap + PHYS.WALLRUN_JUMP_OUT * 0.5) {
        const k = (cap + PHYS.WALLRUN_JUMP_OUT * 0.5) / hs;
        v.x *= k;
        v.z *= k;
      }
      v.y = PHYS.WALLRUN_JUMP_UP;
      this.wall = null;
      this.wallCooldown = 0.25;
      this.jumpedThisAir = true;
      this.timeSinceGrounded = 1;
      this.setMode('air');
      this.events.jump?.('wall');
      return;
    }

    const endRun = (push: number): void => {
      v.x += wall.normal.x * push;
      v.z += wall.normal.z * push;
      this.wall = null;
      this.wallCooldown = 0.2;
      this.jumpedThisAir = true;
      this.timeSinceGrounded = 1;
      this.setMode('air');
    };

    if (forward <= 0) {
      endRun(2.0);
      return;
    }
    if (this.modeTime > PHYS.WALLRUN_MAX_TIME) {
      endRun(1.5);
      return;
    }

    // Run along the wall: constant speed along the tangent, reduced gravity that ramps up at the end.
    this.wallSpeed = Math.max(PHYS.WALLRUN_MIN_ALONG_SPEED - 1, this.wallSpeed - 0.4 * dt);
    v.x = wall.tangent.x * this.wallSpeed;
    v.z = wall.tangent.z * this.wallSpeed;
    const g = this.modeTime > PHYS.WALLRUN_FADE_TIME ? PHYS.WALLRUN_FADE_GRAVITY : PHYS.WALLRUN_GRAVITY;
    v.y = Math.max(v.y - g * dt, -6);

    // Stick to the wall plane: pull toward it with a (collision-checked) velocity component,
    // which is removed again after the move so it never leaks into the run speed.
    const target = wall.plane + (wall.normal.x !== 0 ? wall.normal.x : wall.normal.z) * (PHYS.RADIUS + 0.03);
    const p = this.body.pos;
    const current = wall.normal.x !== 0 ? p.x : p.z;
    const pull = Math.max(-4.5, Math.min(4.5, (target - current) / dt));
    if (wall.normal.x !== 0) v.x += pull;
    else v.z += pull;

    const res = this.integrate(dt, false);
    if (wall.normal.x !== 0) v.x = wall.tangent.x * this.wallSpeed;
    else v.z = wall.tangent.z * this.wallSpeed;

    this.wallStepTimer -= dt;
    if (this.wallStepTimer <= 0) {
      this.wallStepTimer = 0.17;
      this.events.wallStep?.();
    }

    if (this.body.grounded) {
      this.wall = null;
      return; // integrate() already switched to ground
    }
    // Blocked by something ahead (corner / obstacle): drop off the wall.
    if (res.hitWall && Math.abs(res.wallNormal.x * wall.tangent.x + res.wallNormal.z * wall.tangent.z) > 0.5) {
      endRun(0.5);
      return;
    }
    const next = this.parkour.wallContinues(wall);
    if (!next) {
      // Wall ended: fly off with our momentum.
      endRun(0.3);
      return;
    }
    wall.box = next.box;
    wall.gap = next.gap;
  }

  // ---------------------------------------------------------------------------
  // Vault / climb / mantle (keyframed moves)
  // ---------------------------------------------------------------------------

  private startPlan(plan: TraversalPlan): void {
    this.plan = plan;
    this.planTime = 0;
    this.planTotal = plan.durations.reduce((a, b) => a + b, 0);
    this.body.vel.set(0, 0, 0);
    this.body.grounded = false;
    this.crouched = false;
    this.body.height = PHYS.STAND_HEIGHT;
    this.sprinting = false;
    this.setMode(plan.kind === 'vault' ? 'vault' : 'mantle');
    if (plan.kind === 'vault') this.events.vault?.();
    else this.events.climb?.(plan.kind);
  }

  private updatePlan(dt: number): void {
    const plan = this.plan;
    if (!plan) {
      this.setMode('air');
      return;
    }
    this.planTime += dt;
    let t = this.planTime;
    let seg = 0;
    while (seg < plan.durations.length - 1 && t > plan.durations[seg]) {
      t -= plan.durations[seg];
      seg++;
    }
    const u = Math.min(1, t / plan.durations[seg]);
    const a = plan.points[seg];
    const b = plan.points[seg + 1];
    const p = this.body.pos;
    const prevX = p.x;
    const prevY = p.y;
    const prevZ = p.z;
    // Horizontal motion is linear (keeps the feeling of momentum); vertical eases out on the way up
    // and eases in on the way down, which reads as a hand push.
    const uy = b.y >= a.y ? 1 - (1 - u) * (1 - u) : u * u;
    p.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * uy, a.z + (b.z - a.z) * u);
    // Expose an approximate velocity for camera / audio.
    this.body.vel.set((p.x - prevX) / dt, (p.y - prevY) / dt, (p.z - prevZ) / dt);

    if (this.planTime >= this.planTotal) {
      const end = plan.points[plan.points.length - 1];
      p.copy(end);
      this.body.vel.copy(plan.exitVelocity);
      this.plan = null;
      if (plan.exitGrounded) {
        this.body.grounded = true;
        this.timeSinceGrounded = 0;
        this.setMode('ground');
        // Re-detect the ground properly.
        this.integrate(dt, true);
      } else {
        this.jumpedThisAir = true;
        this.timeSinceGrounded = 1;
        this.setMode('air');
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Shared helpers
  // ---------------------------------------------------------------------------

  /** Runs the collision move, handles landings and footsteps. */
  private integrate(dt: number, allowStep: boolean) {
    const body = this.body;
    const wasGrounded = body.grounded;
    const before = body.pos.clone();
    const res = body.move(dt, allowStep, this.mode === 'ground' || this.mode === 'slide');

    if (res.stepped > 0.05) this.events.stepUp?.(res.stepped);

    if (body.grounded) {
      this.timeSinceGrounded = 0;
      this.wallRunsSinceGround = 0;
      this.usedWalls.length = 0;
      if (res.landed || (!wasGrounded && (this.mode === 'air' || this.mode === 'wallrun'))) this.handleLanding(res.impactVy);
    }

    // Stride phase advances with distance travelled on the ground.
    if (body.grounded && (this.mode === 'ground')) {
      const dist = Math.hypot(body.pos.x - before.x, body.pos.z - before.z);
      const speed = Math.hypot(body.vel.x, body.vel.z);
      const strideLength = 1.55 + speed * 0.075;
      this.stridePhase += (dist / strideLength) * Math.PI;
      const stepIndex = Math.floor(this.stridePhase / Math.PI);
      if (stepIndex !== this.lastStepIndex) {
        this.lastStepIndex = stepIndex;
        if (speed > 1) this.events.footstep?.(body.groundBox?.flags.surface ?? 'roof', speed);
      }
    } else if (this.mode === 'wallrun') {
      this.stridePhase += dt * 9;
    }
    return res;
  }

  private handleLanding(impactVy: number): void {
    const v = this.body.vel;
    const fall = -impactVy;
    if (this.mode === 'wallrun') {
      this.wall = null;
    }
    const wantsRoll = this.slideBuffer > 0;
    const speed = Math.hypot(v.x, v.z);
    if (fall >= PHYS.LAND_HARD) {
      if (wantsRoll) {
        // Roll: keep momentum, no stun.
        this.slideBuffer = 0;
        const keep = Math.max(speed, 6);
        if (speed > 0.1) {
          v.x *= keep / speed;
          v.z *= keep / speed;
        }
        this.events.land?.(1, 'roll');
      } else {
        v.x *= 0.35;
        v.z *= 0.35;
        this.stun = 0.45;
        this.events.land?.(1, 'hard');
      }
    } else if (fall >= 11) {
      v.x *= 0.94;
      v.z *= 0.94;
      this.events.land?.(Math.min(1, fall / PHYS.LAND_HARD), 'medium');
    } else {
      this.events.land?.(Math.min(1, fall / PHYS.LAND_HARD), 'soft');
    }
    this.setMode('ground');
  }

  /** Direction the player intends to move: wish dir, else velocity, else look direction. */
  private readonly travel = new THREE.Vector3();
  private travelDirection(hasWish: boolean, preferLook = false): THREE.Vector3 {
    const v = this.body.vel;
    const speed = Math.hypot(v.x, v.z);
    if (preferLook) {
      // In the air we grab what we look at, unless we're clearly moving elsewhere.
      const lx = -Math.sin(this.yaw);
      const lz = -Math.cos(this.yaw);
      if (speed > 2 && (lx * v.x + lz * v.z) / speed < 0.3) {
        return this.travel.set(v.x / speed, 0, v.z / speed);
      }
      return this.travel.set(lx, 0, lz);
    }
    if (hasWish && this.wish.lengthSq() > 0.5) return this.travel.copy(this.wish);
    if (speed > 1) return this.travel.set(v.x / speed, 0, v.z / speed);
    return this.travel.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  /** Cheap periodic check for the HUD prompt ("E VAULT" / "E CLIMB"). */
  private updateContextHint(dt: number): void {
    this.contextTimer -= dt;
    if (this.contextTimer > 0) return;
    this.contextTimer = 0.1;
    if (this.mode !== 'ground' || this.crouched) {
      this.contextAction = null;
      return;
    }
    const speed = this.horizontalSpeed;
    const dir = this.travelDirection(this.wish.lengthSq() > 0.5);
    const plan = this.parkour.planVault(dir.x, dir.z, speed, 0.6 + speed * 0.2);
    if (plan) {
      this.contextAction = plan.kind === 'vault' ? 'vault' : 'climb';
      return;
    }
    const climb = this.parkour.planMantle(dir.x, dir.z, speed);
    this.contextAction = climb ? 'climb' : null;
  }
}


function wallKey(c: WallContact): string {
  return `${c.normal.x},${c.normal.z},${c.plane.toFixed(2)}`;
}
