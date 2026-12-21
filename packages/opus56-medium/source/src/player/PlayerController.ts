import { Vector3 } from 'three';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import type { ZipLine } from '../world/Course.ts';
import { BODY, JUMP, LINE, MOVE, SLIDE, VAULT, WALL } from './config.ts';
import { ParkourSystem } from './ParkourSystem.ts';
import type { ScriptedMove, WallContact } from './ParkourSystem.ts';
import { PlayerPhysics } from './PlayerPhysics.ts';

/** One simulation step's worth of intent, already decoupled from the keyboard. */
export interface MoveCommand {
  forward: number;
  right: number;
  sprint: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  jumpPressed: boolean;
  slidePressed: boolean;
  usePressed: boolean;
}

export type MoveMode = 'run' | 'air' | 'slide' | 'wall' | 'vault' | 'mantle' | 'line';

export type MoveEvent =
  | 'jump' | 'walljump' | 'land' | 'roll' | 'slide' | 'wall' | 'vault' | 'mantle' | 'line' | 'lineEnd' | 'step';

/**
 * The runner. Turns intent into velocity and picks the current move;
 * PlayerPhysics resolves contacts and ParkourSystem finds opportunities.
 */
export class PlayerController {
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  mode: MoveMode = 'air';
  crouched = false;
  /** -1 wall on the left, +1 on the right, 0 none. */
  wallSide = 0;
  scripted: ScriptedMove | null = null;
  /** True when pressing the vault key now would do something. */
  vaultReady = false;
  /** Distance phase of the stride, in steps. Drives bob, limbs and footfalls. */
  stride = 0;
  onEvent: (event: MoveEvent, strength: number) => void = () => {};

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private useBuffer = 0;
  private jumping = false;
  private slideTime = 0;
  private slideCooldown = 0;
  private wall: WallContact | null = null;
  private lastWall: WallContact | null = null;
  private wallTime = 0;
  private wallChain = 0;
  private wallCoyote = 0;
  private airTime = 0;
  private steerLock = 0;
  private line: { line: ZipLine; t: number; speed: number } | null = null;
  private lineCooldown = 0;
  private readonly fwd = new Vector3();
  private readonly wish = new Vector3();

  constructor(world: CollisionWorld, lines: ZipLine[]) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, lines);
  }

  get position(): Vector3 { return this.physics.position; }
  get velocity(): Vector3 { return this.physics.velocity; }
  get speed(): number { return this.physics.speed; }

  /** Put the runner somewhere fresh with no memory of earlier movement. */
  respawn(x: number, y: number, z: number): void {
    this.physics.teleport(x, y, z);
    this.mode = 'air';
    this.crouched = false;
    this.wallSide = 0;
    this.scripted = null;
    this.vaultReady = false;
    this.stride = 0;
    this.coyote = this.jumpBuffer = this.slideBuffer = this.useBuffer = 0;
    this.jumping = false;
    this.slideTime = this.slideCooldown = 0;
    this.wall = this.lastWall = null;
    this.wallTime = this.wallChain = this.wallCoyote = 0;
    this.airTime = this.steerLock = 0;
    this.line = null;
    this.lineCooldown = 0;
  }

  step(dt: number, cmd: MoveCommand, yaw: number): void {
    this.tickTimers(dt, cmd);
    const f = this.fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    this.wish.set(f.x * cmd.forward - f.z * cmd.right, 0, f.z * cmd.forward + f.x * cmd.right);
    if (this.wish.lengthSq() > 1) this.wish.normalize();

    if (this.scripted) this.stepScripted(dt);
    else if (this.line) this.stepLine(dt, cmd);
    else if (this.wall) this.stepWall(dt, cmd);
    else this.stepFree(dt, cmd);
  }

  private tickTimers(dt: number, cmd: MoveCommand): void {
    this.coyote -= dt;
    this.jumpBuffer = cmd.jumpPressed ? JUMP.buffer : this.jumpBuffer - dt;
    this.slideBuffer = cmd.slidePressed ? 0.25 : this.slideBuffer - dt;
    this.useBuffer = cmd.usePressed ? VAULT.buffer : this.useBuffer - dt;
    this.slideCooldown -= dt;
    this.wallCoyote -= dt;
    this.steerLock -= dt;
    this.lineCooldown -= dt;
  }

  // --- Running, sliding and falling -------------------------------------

  private stepFree(dt: number, cmd: MoveCommand): void {
    const ph = this.physics;
    if (this.tryLine()) return;
    if (this.tryVault()) return;

    if (ph.grounded) {
      this.coyote = JUMP.coyote;
      this.airTime = 0;
      this.jumping = false;
      this.lastWall = null;
      this.wallChain = 0;
      this.updateStance(dt, cmd);
      if (this.mode === 'slide') this.slideMove(dt);
      else this.groundMove(dt, cmd);
    } else {
      this.airTime += dt;
      if (this.mode !== 'air') this.mode = 'air';
      // Once airborne, return to full height as soon as there is room.
      if (this.crouched && ph.fits(BODY.standHeight)) this.setCrouched(false);
      this.airMove(dt);
      if (cmd.forward > 0 && this.tryWall(cmd)) return;
      if (cmd.forward > 0 && this.tryMantle()) return;
    }

    if (this.jumpBuffer > 0 && this.tryJump()) { /* velocity set, integrate below */ }
    if (!ph.grounded || ph.velocity.y > 0) this.applyGravity(dt, cmd.jumpHeld);
    else ph.velocity.y = -2;

    const wasGrounded = ph.grounded;
    ph.integrate(dt);
    if (ph.grounded && !wasGrounded) this.handleLanding(cmd);
    else if (!ph.grounded && wasGrounded && ph.velocity.y < 0) ph.velocity.y = 0;
    if (ph.grounded && this.mode !== 'slide') this.advanceStride(dt);
  }

  private groundMove(dt: number, cmd: MoveCommand): void {
    this.mode = 'run';
    const v = this.physics.velocity;
    let speed = this.physics.speed;
    const amount = this.wish.length();
    if (amount < 0.01) {
      const k = Math.max(0, speed - MOVE.brake * dt) / (speed || 1);
      v.x *= k;
      v.z *= k;
      return;
    }
    const cap =
      this.crouched ? MOVE.crouchSpeed
      : cmd.forward < 0 ? MOVE.backSpeed
      : cmd.sprint && cmd.forward > 0 ? MOVE.sprintSpeed
      : MOVE.runSpeed;
    const wx = this.wish.x / amount, wz = this.wish.z / amount;

    if (speed > 0.5) {
      const cos = (v.x * wx + v.z * wz) / speed;
      if (cos < -0.2) {
        // Reversing: brake hard first rather than swinging round at speed.
        speed = Math.max(0, speed - MOVE.brake * 1.6 * dt);
        const len = this.physics.speed || 1;
        v.x *= speed / len;
        v.z *= speed / len;
        if (speed > 0.5) return;
      }
      // Rotate the velocity instead of blending it, so corners keep their speed.
      const angle = Math.acos(Math.min(1, Math.max(-1, cos)));
      const turn = Math.min(angle, MOVE.turnRate * dt);
      const side = v.x * wz - v.z * wx > 0 ? 1 : -1;
      const c = Math.cos(turn), s = Math.sin(turn) * side;
      const nx = v.x * c - v.z * s;
      v.z = v.x * s + v.z * c;
      v.x = nx;
    } else {
      v.x = wx * Math.max(speed, 0.6);
      v.z = wz * Math.max(speed, 0.6);
    }

    speed = this.physics.speed;
    let next: number;
    if (speed > cap) {
      const decay = this.crouched || cap < MOVE.runSpeed ? MOVE.brake : speed > MOVE.sprintSpeed ? MOVE.overspeedDecay : 9;
      next = Math.max(cap, speed - decay * dt);
    } else {
      next = Math.min(cap, speed + (speed < MOVE.runSpeed ? MOVE.startAccel : MOVE.sprintAccel) * dt);
    }
    v.x *= next / speed;
    v.z *= next / speed;
  }

  /** Enter, hold and leave slides and crouches. */
  private updateStance(dt: number, cmd: MoveCommand): void {
    const speed = this.physics.speed;
    if (this.mode === 'slide') {
      this.slideTime += dt;
      const held = cmd.slideHeld || this.slideTime < SLIDE.minTime;
      if (held && speed > SLIDE.endSpeed) return;
      const canStand = this.physics.fits(BODY.standHeight);
      if (!canStand && speed > SLIDE.endSpeed) return; // carry on until clear
      this.mode = 'run';
      this.setCrouched(cmd.slideHeld || !canStand);
      return;
    }
    if (this.slideBuffer > 0 && speed > SLIDE.minEntry) {
      this.startSlide();
      return;
    }
    if (cmd.slideHeld) this.setCrouched(true);
    else if (this.crouched && this.physics.fits(BODY.standHeight)) this.setCrouched(false);
  }

  private startSlide(): void {
    const v = this.physics.velocity;
    const speed = this.physics.speed;
    if (this.slideCooldown <= 0) {
      // Never slows an already fast runner, never boosts past the slide cap.
      const boosted = Math.max(speed, Math.min(speed + SLIDE.boost, SLIDE.maxBoosted));
      v.x *= boosted / speed;
      v.z *= boosted / speed;
    }
    this.slideCooldown = SLIDE.boostCooldown;
    this.slideBuffer = 0;
    this.slideTime = 0;
    this.mode = 'slide';
    this.setCrouched(true);
    this.onEvent('slide', Math.min(1, speed / 10));
  }

  private slideMove(dt: number): void {
    const v = this.physics.velocity;
    const speed = this.physics.speed;
    if (speed < 0.01) return;
    const friction = this.physics.fits(BODY.standHeight) ? SLIDE.friction : SLIDE.frictionLow;
    // Gentle steering that trades no speed.
    const amount = this.wish.length();
    if (amount > 0.01) {
      v.x += this.wish.x * SLIDE.steer * speed * dt;
      v.z += this.wish.z * SLIDE.steer * speed * dt;
    }
    const next = Math.max(0, speed - friction * dt) / (this.physics.speed || 1);
    v.x *= next;
    v.z *= next;
  }

  private airMove(dt: number): void {
    const v = this.physics.velocity;
    const before = this.physics.speed;
    const k = this.steerLock > 0 ? 0.25 : 1;
    v.x += this.wish.x * MOVE.airAccel * k * dt;
    v.z += this.wish.z * MOVE.airAccel * k * dt;
    // Steering may redirect speed but only build it up to a modest cap.
    const cap = Math.max(before, MOVE.airSpeed);
    const after = this.physics.speed;
    if (after > cap) {
      v.x *= cap / after;
      v.z *= cap / after;
    }
  }

  private applyGravity(dt: number, jumpHeld: boolean): void {
    const v = this.physics.velocity;
    const g = v.y <= 0 ? JUMP.gravityDown : this.jumping && !jumpHeld ? JUMP.gravityCut : JUMP.gravityUp;
    v.y = Math.max(-JUMP.terminal, v.y - g * dt);
  }

  private tryJump(): boolean {
    const ph = this.physics;
    if (this.coyote <= 0) {
      if (this.wallCoyote > 0 && this.lastWall) {
        this.jumpOffWall(this.lastWall);
        return true;
      }
      return false;
    }
    if (this.crouched && !ph.fits(BODY.standHeight)) return false; // under a duct
    this.setCrouched(false);
    ph.velocity.y = JUMP.velocity + (ph.ground?.ramp ? JUMP.rampBonus : 0);
    ph.grounded = false;
    this.jumping = true;
    this.coyote = this.jumpBuffer = 0;
    this.mode = 'air';
    this.onEvent('jump', 1);
    return true;
  }

  private handleLanding(cmd: MoveCommand): void {
    const ph = this.physics;
    const impact = ph.landingSpeed;
    this.mode = 'run';
    if (impact > JUMP.hardLanding) {
      if (cmd.slideHeld || this.slideBuffer > 0) {
        this.onEvent('roll', 1);
        this.slideBuffer = 0;
        return;
      }
      ph.velocity.x *= JUMP.hardLandingKeep;
      ph.velocity.z *= JUMP.hardLandingKeep;
    } else if (cmd.slideHeld && ph.speed > SLIDE.minEntry && impact > 1) {
      this.startSlide(); // key held in the air: land straight into a slide
    }
    if (impact > 2.5) this.onEvent('land', Math.min(1, impact / 20));
  }

  private advanceStride(dt: number): void {
    const speed = this.physics.speed;
    if (speed < 0.6) return;
    const before = Math.floor(this.stride);
    // Steps lengthen with pace: about 1.2 m jogging, 2 m at full sprint.
    this.stride += (speed / (0.75 + speed * 0.14)) * dt;
    if (Math.floor(this.stride) !== before) this.onEvent('step', Math.min(1, speed / 9));
  }

  private setCrouched(on: boolean): void {
    this.crouched = on;
    this.physics.height = on ? BODY.slideHeight : BODY.standHeight;
  }

  // --- Wall running -------------------------------------------------------

  private tryWall(cmd: MoveCommand): boolean {
    const ph = this.physics;
    const v = ph.velocity;
    if (this.airTime < 0.06 || this.wallChain >= WALL.maxChain || v.y < -11 || cmd.slideHeld) return false;
    const wall = this.parkour.findWall(ph.position);
    if (!wall) return false;
    // The wall just used stays off limits until a roof or a different wall.
    const last = this.lastWall;
    if (last && last.nx === wall.nx && last.nz === wall.nz && Math.abs(last.plane - wall.plane) < 1) return false;

    const into = -(v.x * wall.nx + v.z * wall.nz);
    const ax = v.x + wall.nx * into, az = v.z + wall.nz * into;
    const along = Math.hypot(ax, az);
    if (along < WALL.minSpeed || into < -1.2 || into > along * 1.3) return false;
    if ((this.fwd.x * ax + this.fwd.z * az) / along < 0.35) return false;
    // Not while skimming just above a roof.
    const p = ph.position;
    if (!ph.world.isFree(p.x, p.y - 0.35, p.z, BODY.radius * 0.9, 0.3)) return false;

    this.wall = wall;
    this.wallTime = 0;
    this.wallChain++;
    this.mode = 'wall';
    this.jumping = false;
    // Trade some of the approach speed into the run so entry never feels sticky.
    const speed = Math.min(Math.hypot(along, Math.max(0, into) * 0.8), Math.max(along, WALL.speed));
    v.x = (ax / along) * speed;
    v.z = (az / along) * speed;
    v.y = Math.min(4, Math.max(v.y * 0.55, WALL.entryLift));
    this.wallSide = this.sideOf(wall, v);
    this.onEvent('wall', 1);
    return true;
  }

  private sideOf(wall: WallContact, v: Vector3): number {
    // Right of travel is (-vz, vx); the wall lies opposite its normal.
    return -(wall.nx * -v.z + wall.nz * v.x) > 0 ? 1 : -1;
  }

  private stepWall(dt: number, cmd: MoveCommand): void {
    const ph = this.physics;
    const v = ph.velocity;
    const wall = this.wall!;
    this.wallTime += dt;
    if (this.jumpBuffer > 0) {
      this.leaveWall();
      this.jumpOffWall(wall);
      ph.integrate(dt);
      return;
    }
    const contact = this.parkour.findWall(ph.position, wall);
    if (!contact || this.wallTime > WALL.maxTime || cmd.forward <= 0 || cmd.slideHeld || ph.speed < 3) {
      this.leaveWall();
      v.x += wall.nx * 0.8;
      v.z += wall.nz * 0.8;
      this.wallCoyote = WALL.coyote;
      return;
    }
    this.wall = contact;
    const speed = ph.speed;
    const dirX = v.x / speed, dirZ = v.z / speed;
    const next = speed < WALL.speed ? Math.min(WALL.speed, speed + WALL.accel * dt) : speed - 1.5 * dt;
    // Lean gently into the face until touching; collision keeps us out of it.
    const pull = contact.distance > BODY.radius + 0.03 ? 3 : 0;
    const alongX = wall.nx !== 0 ? 0 : Math.sign(dirX), alongZ = wall.nz !== 0 ? 0 : Math.sign(dirZ);
    v.x = alongX * next - wall.nx * pull;
    v.z = alongZ * next - wall.nz * pull;
    // Gravity creeps back in over the run.
    v.y -= WALL.gravity * (0.6 + 0.8 * (this.wallTime / WALL.maxTime)) * dt;
    ph.integrate(dt);
    v.x = alongX === 0 ? 0 : v.x;
    v.z = alongZ === 0 ? 0 : v.z;
    this.advanceStride(dt);
    if (ph.grounded) {
      this.leaveWall();
      this.mode = 'run';
    } else if (cmd.forward > 0 && this.tryMantle()) {
      this.leaveWall();
      this.mode = 'mantle';
    }
  }

  private leaveWall(): void {
    this.lastWall = this.wall;
    this.wall = null;
    this.wallSide = 0;
    this.mode = 'air';
  }

  private jumpOffWall(wall: WallContact): void {
    const v = this.physics.velocity;
    // Remove any motion into the wall, then push out and up, keeping pace.
    const n = v.x * wall.nx + v.z * wall.nz;
    v.x += wall.nx * (WALL.jumpOut - n);
    v.z += wall.nz * (WALL.jumpOut - n);
    v.y = WALL.jumpUp;
    this.jumping = true;
    this.jumpBuffer = this.wallCoyote = 0;
    this.steerLock = 0.25;
    this.airTime = 0;
    this.onEvent('walljump', 1);
  }

  // --- Vaults and ledges --------------------------------------------------

  private tryVault(): boolean {
    const ph = this.physics;
    if (this.crouched) {
      this.vaultReady = false;
      return false;
    }
    const move = this.parkour.findVault(ph.position, this.fwd.x, this.fwd.z, ph.speed);
    this.vaultReady = move !== null;
    if (!move || this.useBuffer <= 0) return false;
    this.beginScripted(move);
    return true;
  }

  private tryMantle(): boolean {
    const v = this.physics.velocity;
    if (v.y > 6) return false;
    const gain = v.y > 0 ? (v.y * v.y) / (2 * JUMP.gravityUp) : 0;
    const move = this.parkour.findLedge(this.physics.position, v, this.fwd.x, this.fwd.z, gain);
    if (!move) return false;
    this.beginScripted(move);
    return true;
  }

  private beginScripted(move: ScriptedMove): void {
    this.scripted = move;
    this.mode = move.kind;
    this.useBuffer = 0;
    this.vaultReady = false;
    this.physics.grounded = false;
    this.physics.velocity.copy(move.exitVelocity);
    this.onEvent(move.kind, Math.min(1, move.top - move.from.y));
  }

  private stepScripted(dt: number): void {
    const move = this.scripted!;
    const ph = this.physics;
    if (!this.parkour.advance(move, dt, ph.position)) return;
    this.scripted = null;
    ph.velocity.copy(move.exitVelocity);
    this.jumping = false;
    this.lastWall = null;
    this.wallChain = 0;
    this.airTime = 0;
    this.setCrouched(!ph.fits(BODY.standHeight));
    ph.grounded = move.to.y >= move.top;
    this.mode = ph.grounded ? 'run' : 'air';
    // A jump pressed during the move fires as soon as it ends.
    this.coyote = JUMP.coyote;
  }

  // --- Cable rides ----------------------------------------------------------

  private tryLine(): boolean {
    const ph = this.physics;
    if (this.lineCooldown > 0 || (ph.grounded && this.useBuffer <= 0)) return false;
    const grab = this.parkour.findLine(ph.position);
    if (!grab) return false;
    const { a, b } = grab.line;
    const len = a.distanceTo(b);
    const v = ph.velocity;
    const along = (v.x * (b.x - a.x) + v.z * (b.z - a.z)) / len;
    this.setCrouched(false);
    this.line = { ...grab, speed: Math.max(LINE.minSpeed, along) };
    this.mode = 'line';
    this.useBuffer = 0;
    ph.grounded = false;
    this.onEvent('line', 1);
    return true;
  }

  private stepLine(dt: number, cmd: MoveCommand): void {
    const ride = this.line!;
    const ph = this.physics;
    const { a, b } = ride.line;
    const len = a.distanceTo(b);
    ride.speed = Math.min(LINE.maxSpeed, ride.speed + LINE.accel * dt);
    ride.t += (ride.speed * dt) / len;
    const p = ph.position;
    const tx = a.x + (b.x - a.x) * ride.t, ty = a.y + (b.y - a.y) * ride.t - LINE.hang, tz = a.z + (b.z - a.z) * ride.t;
    // Ease the hands onto the cable rather than snapping to it.
    const k = 1 - Math.exp(-16 * dt);
    const vx = ((b.x - a.x) / len) * ride.speed, vz = ((b.z - a.z) / len) * ride.speed;
    const vy = ((b.y - a.y) / len) * ride.speed;
    p.x += vx * dt; p.y += vy * dt; p.z += vz * dt;
    p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; p.z += (tz - p.z) * k;
    ph.velocity.set(vx, vy, vz);

    const hop = this.jumpBuffer > 0;
    if (ride.t >= 0.965 || hop || (cmd.slideHeld && this.slideBuffer > 0)) {
      this.line = null;
      this.lineCooldown = 0.7;
      this.mode = 'air';
      this.airTime = 0;
      this.jumpBuffer = this.slideBuffer = 0;
      this.lastWall = null;
      this.wallChain = 0;
      const keep = Math.min(1, 12.5 / Math.hypot(vx, vz));
      ph.velocity.set(vx * keep, hop ? 5.5 : Math.max(vy, -2), vz * keep);
      this.onEvent('lineEnd', 1);
    }
  }
}
