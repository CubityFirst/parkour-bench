/** The movement state machine. Deterministic: advance it only with fixed `MOVE.step` steps. */
import { MOVE } from '../config.ts';
import { clamp, smooth, vec3, type Vec3 } from '../core/math.ts';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import type { Zipline } from '../world/Level.ts';
import { findCable, findMantle, findVault, findWall, type Traversal, type WallContact } from './ParkourSystem.ts';
import { PlayerPhysics } from './PlayerPhysics.ts';
import type { Intent, MoveState, PlayerEvent } from './types.ts';

export class PlayerController {
  readonly body: PlayerPhysics;
  readonly events: PlayerEvent[] = [];
  state: MoveState = 'ground';
  yaw = 0;
  pitch = 0;
  /** which side the run wall is on: -1 left, 1 right, 0 none */
  wallSide = 0;
  /** 0..1 progress through the current vault or mantle */
  traversalT = 0;
  wallTime = 0;

  private coyote = 0;
  private jumpBuffer = 0;
  private useBuffer = 0;
  private slideBuffer = 0;
  private boostCooldown = 0;
  private canCutJump = false;
  /** airborne because of a jump, wall run or cable, not by walking off an edge */
  private leapt = false;
  private slideTime = 0;
  private wall: WallContact | null = null;
  private usedWalls = new Set<string>();
  private wallLock = 0;
  private traversal: Traversal | null = null;
  private exitVel: Vec3 = vec3();
  private zip: Zipline | null = null;
  private zipT = 0;
  private zipSpeed = 0;
  private zipLock = 0;
  private stride = 0;
  private readonly ziplines: readonly Zipline[];

  constructor(world: CollisionWorld, ziplines: readonly Zipline[]) {
    this.body = new PlayerPhysics(world);
    this.ziplines = ziplines;
  }

  get pos(): Vec3 { return this.body.pos; }
  get vel(): Vec3 { return this.body.vel; }
  get speed(): number { return Math.hypot(this.body.vel.x, this.body.vel.z); }
  /** target eye height above the feet; the camera smooths it */
  get eyeHeight(): number { return this.body.height < MOVE.standHeight ? MOVE.slideEye : MOVE.standEye; }

  respawn(pos: Vec3, yaw: number): void {
    Object.assign(this.body.pos, pos);
    Object.assign(this.body.vel, vec3());
    this.body.height = MOVE.standHeight;
    this.body.grounded = true;
    this.body.ground = null;
    this.body.stepped = 0;
    this.yaw = yaw;
    this.pitch = 0;
    this.state = 'ground';
    this.wallSide = 0;
    this.wall = null;
    this.usedWalls.clear();
    this.traversal = null;
    this.traversalT = 0;
    this.zip = null;
    this.coyote = this.jumpBuffer = this.useBuffer = this.slideBuffer = 0;
    this.boostCooldown = this.wallLock = this.zipLock = this.wallTime = this.stride = 0;
    this.canCutJump = false;
    this.leapt = false;
    this.slideTime = 0;
    this.events.length = 0;
  }

  update(input: Intent, dt: number = MOVE.step): void {
    this.jumpBuffer = input.jumpPressed ? MOVE.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.useBuffer = input.usePressed ? MOVE.vaultBuffer : Math.max(0, this.useBuffer - dt);
    this.slideBuffer = input.slidePressed ? 0.3 : Math.max(0, this.slideBuffer - dt);
    this.boostCooldown = Math.max(0, this.boostCooldown - dt);
    this.wallLock = Math.max(0, this.wallLock - dt);
    this.zipLock = Math.max(0, this.zipLock - dt);
    this.body.stepped = 0;

    if (this.traversal) { this.updateTraversal(dt); return; }
    if (this.zip) { this.updateZip(input, dt); return; }
    if (this.state === 'wallrun') { this.updateWallRun(input, dt); return; }
    if (this.tryGrabCable()) return;

    if (this.body.grounded) this.coyote = MOVE.coyoteTime;
    else this.coyote = Math.max(0, this.coyote - dt);

    const [wx, wz] = this.wishDir(input);
    this.updateSlideState(input);

    if (this.useBuffer > 0 && this.tryVault(input)) return;

    if (this.state === 'slide') this.slide(input, wx, wz, dt);
    else if (this.body.grounded) this.groundMove(input, wx, wz, dt);
    else this.airMove(wx, wz, dt);

    this.tryJump();

    // variable height: letting go early trims the rise
    if (this.canCutJump && !input.jumpHeld && this.vel.y > 0) {
      this.vel.y *= MOVE.jumpCut;
      this.canCutJump = false;
    }
    if (this.vel.y <= 0) this.canCutJump = false;

    if (!this.body.grounded) this.vel.y = Math.max(-MOVE.maxFall, this.vel.y - MOVE.gravity * dt);
    else if (this.vel.y < 0) this.vel.y = 0;

    const wasGrounded = this.body.grounded;
    const fallSpeed = -this.vel.y;
    const preX = this.vel.x;
    const preZ = this.vel.z;
    this.body.integrate(dt);

    if (this.body.grounded) {
      if (!wasGrounded) this.onLand(fallSpeed);
      if (this.state !== 'slide') this.state = 'ground';
      this.footsteps(dt);
    } else {
      if (this.state === 'slide') this.endSlide();
      this.state = 'air';
      if (this.tryMantle(input, preX, preZ)) return;
      this.tryWallRun(input);
    }
  }

  // ── walking, air control, jumping ────────────────────────────────────────

  private forwardDir(): [number, number] { return [-Math.sin(this.yaw), -Math.cos(this.yaw)]; }

  private wishDir(input: Intent): [number, number] {
    const [fx, fz] = this.forwardDir();
    let x = fx * input.forward - fz * input.strafe;
    let z = fz * input.forward + fx * input.strafe;
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return [x, z];
  }

  private groundMove(input: Intent, wx: number, wz: number, dt: number): void {
    const crouched = this.body.height < MOVE.standHeight;
    const top = crouched ? MOVE.crawlSpeed : input.sprint && input.forward > 0 ? MOVE.sprintSpeed : MOVE.runSpeed;
    const wishLen = Math.hypot(wx, wz);
    const speed = this.speed;
    if (wishLen < 0.01) {
      const next = Math.max(0, speed - MOVE.groundDecel * dt);
      const k = speed > 0 ? next / speed : 0;
      this.vel.x *= k;
      this.vel.z *= k;
      return;
    }
    const ux = wx / wishLen;
    const uz = wz / wishLen;
    const along = this.vel.x * ux + this.vel.z * uz;
    // momentum above the target speed bleeds off gently instead of being clamped
    const targetSpeed = along > top ? Math.max(top, along - MOVE.overspeedDecel * dt) : top * wishLen;
    const dvx = ux * targetSpeed - this.vel.x;
    const dvz = uz * targetSpeed - this.vel.z;
    const dv = Math.hypot(dvx, dvz);
    const k = dv > 0 ? Math.min(1, (MOVE.groundAccel * dt) / dv) : 0;
    this.vel.x += dvx * k;
    this.vel.z += dvz * k;
  }

  private airMove(wx: number, wz: number, dt: number): void {
    if (Math.hypot(wx, wz) < 0.01) return;
    const before = this.speed;
    this.vel.x += wx * MOVE.airAccel * dt;
    this.vel.z += wz * MOVE.airAccel * dt;
    // air input can redirect momentum but never add speed beyond a run
    const limit = Math.max(before, MOVE.runSpeed);
    const after = this.speed;
    if (after > limit) {
      this.vel.x *= limit / after;
      this.vel.z *= limit / after;
    }
  }

  private tryJump(): void {
    if (this.jumpBuffer <= 0 || this.coyote <= 0) return;
    if (this.body.height < MOVE.standHeight) {
      if (!this.body.canStand()) return;
      this.endSlide();
      this.body.height = MOVE.standHeight;
    }
    const spring = this.body.ground?.kind === 'spring';
    this.vel.y = spring ? MOVE.springVelocity : MOVE.jumpVelocity;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.canCutJump = !spring;
    this.leapt = true;
    this.body.grounded = false;
    this.state = 'air';
    this.events.push({ type: 'jump', spring });
  }

  private onLand(fallSpeed: number): void {
    this.usedWalls.clear();
    this.leapt = false;
    this.events.push({ type: 'land', impact: fallSpeed });
    // controlled landing friction: a heavy drop costs some speed, a normal jump does not
    if (fallSpeed > 14 && this.slideBuffer <= 0) {
      this.vel.x *= 0.7;
      this.vel.z *= 0.7;
    }
  }

  private footsteps(dt: number): void {
    if (this.state !== 'ground' || this.speed < 1) return;
    this.stride += this.speed * dt;
    if (this.stride >= 2.1) {
      this.stride = 0;
      this.events.push({ type: 'step', speed: this.speed });
    }
  }

  // ── slide / crouch ───────────────────────────────────────────────────────

  private updateSlideState(input: Intent): void {
    const wants = input.slideHeld || this.slideBuffer > 0;
    if (this.state !== 'slide' && this.body.grounded && this.slideBuffer > 0 && this.speed >= MOVE.slideMinSpeed) {
      this.state = 'slide';
      this.slideTime = 0;
      this.body.height = MOVE.slideHeight;
      this.slideBuffer = 0;
      const speed = this.speed;
      if (this.boostCooldown <= 0 && speed < MOVE.slideBoostCap) {
        const k = Math.min(MOVE.slideBoostCap, speed + MOVE.slideBoost) / speed;
        this.vel.x *= k;
        this.vel.z *= k;
        this.boostCooldown = MOVE.slideBoostCooldown;
      }
      this.events.push({ type: 'slideStart' });
    } else if (this.state !== 'slide' && this.body.grounded && input.slideHeld) {
      this.body.height = MOVE.slideHeight; // crouch
    } else if (this.state !== 'slide' && this.body.height < MOVE.standHeight && !wants && this.body.canStand()) {
      this.body.height = MOVE.standHeight;
    }
  }

  private slide(input: Intent, wx: number, wz: number, dt: number): void {
    const speed = this.speed;
    const headroom = this.body.canStand();
    this.slideTime += dt;
    const released = !input.slideHeld && this.slideTime >= MOVE.slideMinTime;
    // under an obstacle the slide never stalls: it keeps at least crawl speed
    const next = Math.max(headroom ? 0 : MOVE.crawlSpeed, speed - MOVE.slideFriction * dt);
    let ux = speed > 0.01 ? this.vel.x / speed : this.forwardDir()[0];
    let uz = speed > 0.01 ? this.vel.z / speed : this.forwardDir()[1];
    ux += wx * dt * 1.2;
    uz += wz * dt * 1.2;
    const len = Math.hypot(ux, uz) || 1;
    this.vel.x = (ux / len) * next;
    this.vel.z = (uz / len) * next;
    if (headroom && (released || next < MOVE.slideEndSpeed)) {
      this.endSlide();
      if (!input.slideHeld) this.body.height = MOVE.standHeight;
    }
  }

  private endSlide(): void {
    if (this.state !== 'slide') return;
    this.state = this.body.grounded ? 'ground' : 'air';
    if (this.body.canStand()) this.body.height = MOVE.standHeight;
    this.events.push({ type: 'slideEnd' });
  }

  // ── vault and mantle ─────────────────────────────────────────────────────

  private tryVault(input: Intent): boolean {
    if (!this.body.grounded && this.vel.y > 4) return false;
    const [fx, fz] = this.forwardDir();
    const speed = this.speed;
    const move = findVault(this.body.world, this.pos, fx, fz, speed);
    if (!move) return false;
    this.useBuffer = 0;
    const exit = Math.max(speed, input.sprint ? MOVE.sprintSpeed * 0.9 : MOVE.runSpeed);
    this.startTraversal(move, 'vault', vec3(fx * exit, 0, fz * exit));
    return true;
  }

  private tryMantle(input: Intent, vx: number, vz: number): boolean {
    if (input.forward <= 0 || this.vel.y > 3) return false;
    const [fx, fz] = this.forwardDir();
    // snap to the dominant axis so a glancing approach still finds the face
    const axisX: [number, number] = [Math.sign(fx), 0];
    const axisZ: [number, number] = [0, Math.sign(fz)];
    const dirs: [number, number][] = [[fx, fz], ...(Math.abs(fx) > Math.abs(fz) ? [axisX] : [axisZ])];
    for (const [dx, dz] of dirs) {
      const move = findMantle(this.body.world, this.pos, dx, dz, this.leapt ? MOVE.mantleReach : MOVE.ledgeCatch);
      if (!move) continue;
      const carry = clamp(Math.hypot(vx, vz), 3.5, MOVE.sprintSpeed) * 0.8;
      this.startTraversal(move, 'mantle', vec3(dx * carry, 0, dz * carry));
      return true;
    }
    return false;
  }

  private startTraversal(move: Traversal, state: 'vault' | 'mantle', exit: Vec3): void {
    if (this.state === 'slide') this.events.push({ type: 'slideEnd' });
    this.traversal = move;
    this.traversalT = 0;
    this.leapt = false;
    this.exitVel = exit;
    this.state = state;
    this.wallSide = 0;
    this.body.height = MOVE.slideHeight;
    this.body.grounded = false;
    Object.assign(this.vel, vec3((move.to.x - move.from.x) / move.duration, 0, (move.to.z - move.from.z) / move.duration));
    this.events.push({ type: state });
  }

  private updateTraversal(dt: number): void {
    const m = this.traversal!;
    this.traversalT = Math.min(1, this.traversalT + dt / m.duration);
    const t = this.state === 'mantle' ? smooth(this.traversalT) : this.traversalT;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    this.pos.x = a * m.from.x + b * m.ctrl.x + c * m.to.x;
    this.pos.y = a * m.from.y + b * m.ctrl.y + c * m.to.y;
    this.pos.z = a * m.from.z + b * m.ctrl.z + c * m.to.z;
    if (this.traversalT < 1) return;

    Object.assign(this.pos, m.to);
    Object.assign(this.vel, this.exitVel);
    this.traversal = null;
    this.traversalT = 0;
    this.usedWalls.clear();
    if (this.body.canStand()) this.body.height = MOVE.standHeight;
    // settle: a vault can end over lower ground, in which case we are simply airborne
    this.body.grounded = !!this.body.world.overlap({
      minX: this.pos.x - MOVE.radius, maxX: this.pos.x + MOVE.radius,
      minY: this.pos.y - 0.05, maxY: this.pos.y,
      minZ: this.pos.z - MOVE.radius, maxZ: this.pos.z + MOVE.radius,
    });
    this.state = this.body.grounded ? 'ground' : 'air';
  }

  // ── wall running ─────────────────────────────────────────────────────────

  private wallKey(w: WallContact): string { return `${w.solid.id}:${w.nx}:${w.nz}`; }

  private tryWallRun(input: Intent): void {
    if (this.wallLock > 0 || input.forward <= 0 || this.vel.y > 6 || this.vel.y < -12) return;
    if (this.body.height < MOVE.standHeight) return;
    const wall = findWall(this.body.world, this.pos);
    if (!wall || this.usedWalls.has(this.wallKey(wall))) return;
    // speed along the wall, and the player must be looking roughly along it
    if (this.vel.x * wall.nx + this.vel.z * wall.nz > 3) return; // heading away from it
    const tx = -wall.nz;
    const tz = wall.nx;
    const along = this.vel.x * tx + this.vel.z * tz;
    if (Math.abs(along) < MOVE.wallMinSpeed) return;
    const dir = Math.sign(along);
    const [fx, fz] = this.forwardDir();
    if ((fx * tx + fz * tz) * dir < 0.5) return;

    this.wall = wall;
    this.usedWalls.add(this.wallKey(wall));
    this.state = 'wallrun';
    this.wallTime = 0;
    this.canCutJump = false;
    this.leapt = true;
    // right vector is (-fz, fx); the wall lies opposite its normal
    this.wallSide = -wall.nx * -fz + -wall.nz * fx > 0 ? 1 : -1;
    const speed = Math.max(Math.abs(along), MOVE.wallRunSpeed);
    this.vel.x = tx * dir * speed;
    this.vel.z = tz * dir * speed;
    this.vel.y = Math.max(this.vel.y * 0.3, MOVE.wallStartLift);
    this.events.push({ type: 'wallStart', side: this.wallSide });
  }

  private updateWallRun(input: Intent, dt: number): void {
    const wall = this.wall!;
    this.wallTime += dt;
    const contact = findWall(this.body.world, this.pos);
    const stillThere = contact && contact.nx === wall.nx && contact.nz === wall.nz;
    if (this.jumpBuffer > 0) { this.wallJump(); return; }
    if (!stillThere || input.forward <= 0 || input.slidePressed || this.wallTime >= MOVE.wallDuration) {
      this.endWallRun();
      return;
    }
    const k = this.wallTime / MOVE.wallDuration;
    this.vel.y -= (MOVE.wallGravityStart + (MOVE.wallGravityEnd - MOVE.wallGravityStart) * k * k) * dt;
    const vx = this.vel.x;
    const vz = this.vel.z;
    // a run can start up to wallReach away: ease the body in until it touches
    const gap = this.wallGap(wall);
    const pull = gap > 0.001 ? Math.min(MOVE.wallSnapSpeed, gap / dt) : 0;
    if (wall.nx) this.vel.x = -wall.nx * pull;
    else this.vel.z = -wall.nz * pull;
    this.body.integrate(dt);
    if (wall.nx) this.vel.x = 0;
    else this.vel.z = 0;
    if (this.body.grounded) { this.endWallRun(); this.state = 'ground'; this.onLand(0); return; }
    // head-on into something: give up the run
    if (Math.hypot(this.vel.x, this.vel.z) < Math.hypot(vx, vz) * 0.5) { this.endWallRun(); return; }
    if (this.tryMantle(input, vx, vz)) { this.wall = null; this.events.push({ type: 'wallEnd' }); }
  }

  /** clear distance between the body and the face of the run wall */
  private wallGap({ solid, nx, nz }: WallContact): number {
    const r = MOVE.radius;
    if (nx) return nx > 0 ? this.pos.x - r - solid.max.x : solid.min.x - this.pos.x - r;
    return nz > 0 ? this.pos.z - r - solid.max.z : solid.min.z - this.pos.z - r;
  }

  private endWallRun(): void {
    this.state = 'air';
    this.wall = null;
    this.wallSide = 0;
    this.wallLock = 0.2;
    this.events.push({ type: 'wallEnd' });
  }

  private wallJump(): void {
    const wall = this.wall!;
    const [fx, fz] = this.forwardDir();
    const speed = this.speed;
    // blend run direction with where the player is looking, then push off the wall
    let dx = this.vel.x / (speed || 1) + fx;
    let dz = this.vel.z / (speed || 1) + fz;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const into = dx * wall.nx + dz * wall.nz;
    if (into < 0) { dx -= wall.nx * into; dz -= wall.nz * into; }
    this.vel.x = dx * speed + wall.nx * MOVE.wallJumpOut;
    this.vel.z = dz * speed + wall.nz * MOVE.wallJumpOut;
    const total = this.speed;
    if (total > MOVE.speedCap) {
      this.vel.x *= MOVE.speedCap / total;
      this.vel.z *= MOVE.speedCap / total;
    }
    this.vel.y = MOVE.wallJumpUp;
    this.jumpBuffer = 0;
    this.endWallRun();
    this.events.push({ type: 'wallJump' });
  }

  // ── cable ride ───────────────────────────────────────────────────────────

  private tryGrabCable(): boolean {
    if (this.zipLock > 0 || this.body.grounded) return false;
    for (const zip of this.ziplines) {
      const t = findCable(zip, this.pos);
      if (t === null) continue;
      this.zip = zip;
      this.zipT = t;
      this.zipSpeed = Math.max(8, this.speed);
      this.state = 'zip';
      this.body.height = MOVE.standHeight;
      this.jumpBuffer = 0;
      this.usedWalls.clear();
      this.events.push({ type: 'zipStart' });
      return true;
    }
    return false;
  }

  private updateZip(input: Intent, dt: number): void {
    const zip = this.zip!;
    const dx = zip.end.x - zip.start.x;
    const dy = zip.end.y - zip.start.y;
    const dz = zip.end.z - zip.start.z;
    const len = Math.hypot(dx, dy, dz);
    this.zipSpeed = Math.min(MOVE.zipSpeed, this.zipSpeed + MOVE.zipAccel * dt);
    this.zipT = Math.min(1, this.zipT + (this.zipSpeed * dt) / len);
    // ease the body under the cable rather than snapping to it
    const k = 1 - Math.exp(-14 * dt);
    const prevY = this.pos.y;
    this.pos.x += (zip.start.x + dx * this.zipT - this.pos.x) * k;
    this.pos.y += (zip.start.y + dy * this.zipT - MOVE.zipHang - this.pos.y) * k;
    this.pos.z += (zip.start.z + dz * this.zipT - this.pos.z) * k;
    this.vel.x = (dx / len) * this.zipSpeed;
    this.vel.y = (this.pos.y - prevY) / dt;
    this.vel.z = (dz / len) * this.zipSpeed;

    const jumped = input.jumpPressed;
    if (this.zipT < 1 && !jumped && !input.slidePressed) return;
    this.zip = null;
    this.zipLock = 0.6;
    this.leapt = true;
    this.state = 'air';
    this.body.grounded = false;
    this.vel.y = jumped ? MOVE.jumpVelocity * 0.8 : 1.5;
    this.jumpBuffer = 0;
    const speed = this.speed;
    if (speed > MOVE.speedCap) {
      this.vel.x *= MOVE.speedCap / speed;
      this.vel.z *= MOVE.speedCap / speed;
    }
    this.events.push({ type: 'zipEnd' });
  }
}
