import { CollisionWorld, Box } from '../world/CollisionWorld';

/** All movement tuning in one place. Units are metres and seconds. */
export const TUNING = {
  walkSpeed: 6.5,
  sprintSpeed: 10.5,
  groundAccel: 46,        // how quickly we reach target speed on the ground
  groundBrake: 24,        // deceleration when no input (friction)
  airAccel: 7,            // limited air steering
  gravity: 26,
  maxFall: 45,
  jumpVel: 7.8,           // apex ~1.17m, airtime ~0.6s
  jumpCut: 0.45,          // vertical velocity kept when jump is released early
  coyoteTime: 0.1,
  jumpBuffer: 0.12,
  radius: 0.35,
  standH: 1.7,
  slideH: 0.8,
  stepH: 0.6,
  slideEntrySpeed: 8.5,   // need roughly sprint speed to start a slide
  slideMinSpeed: 3.0,     // slide ends below this speed
  slideMaxTime: 1.1,
  slideFriction: 3.0,     // slow decay: slides keep momentum
  wallMinSpeed: 7.0,
  wallSpeed: 10.0,
  wallGravity: 0.18,      // fraction of gravity while wall running
  wallMaxTime: 1.35,
  wallStick: 1.3,         // gentle push toward the wall to keep contact
  wallJumpVel: 7.4,
  wallJumpPush: 6.5,
  climbMinH: 0.15,        // ledges/obstacles higher than this can be climbed
  climbMaxVault: 1.3,     // up to this height is a vault
  climbMaxMantle: 1.6,    // up to this height is a mantle
  landFriction: 0.9,      // horizontal speed kept on hard landing
};

export interface InputState {
  forward: boolean; back: boolean; left: boolean; right: boolean;
  sprint: boolean; jumpHeld: boolean; slideHeld: boolean;
}

/** Events raised by the player since the last takeEvents() call. */
export interface PlayerEvents {
  jumped: boolean;
  wallJumped: boolean;
  landedImpact: number;   // 0 = no landing, otherwise 0..1 impact strength
  slideStarted: boolean;
  vaulted: boolean;
  mantled: boolean;
  wallRunStarted: boolean;
}

export type ActionKind = 'vault' | 'mantle' | null;

interface ClimbAction {
  kind: 'vault' | 'mantle';
  t: number;
  dur: number;
  sx: number; sy: number; sz: number;
  tx: number; ty: number; tz: number;
}

const smooth = (u: number) => u * u * (3 - 2 * u);
const clamp01 = (u: number) => Math.min(1, Math.max(0, u));

export class PlayerController {
  // Position is the centre of the bottom face (feet).
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  yaw = 0;      // 0 faces -Z (the direction of the course)
  pitch = 0;

  grounded = false;
  sliding = false;
  slideT = 0;
  slideDirX = 0; slideDirZ = 0;

  wallActive = false;
  wallSide = 0;          // -1: wall on +X side of the player, +1: wall on -X side
  wallT = 0;
  wallUsed = false;      // one wall run per airtime; reset on landing

  action: ClimbAction | null = null;

  /** Current collision height (changes instantly with slide state). */
  get height(): number { return this.sliding ? TUNING.slideH : TUNING.standH; }

  /** Horizontal speed in m/s. */
  get speed(): number { return Math.hypot(this.vx, this.vz); }

  /** Forward (XZ) direction the player is looking. */
  get forwardX(): number { return -Math.sin(this.yaw); }
  get forwardZ(): number { return -Math.cos(this.yaw); }
  get rightX(): number { return Math.cos(this.yaw); }
  get rightZ(): number { return -Math.sin(this.yaw); }

  get actionKind(): ActionKind { return this.action ? this.action.kind : null; }
  /** 0..1 progress through the vault or mantle, 0 when idle. */
  get actionProgress(): number { return this.action ? clamp01(this.action.t / this.action.dur) : 0; }

  private jumpBufT = 0;
  private coyoteT = 0;
  private climbBufT = 0;
  private jumpCutDone = false;
  private events: PlayerEvents = emptyEvents();
  private wasGrounded = false;
  private preLandVy = 0;

  constructor(private world: CollisionWorld) {}

  /** Teleport to a spawn point and clear all movement state. */
  reset(x: number, y: number, z: number, yaw: number): void {
    this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.pitch = 0;
    this.vx = this.vy = this.vz = 0;
    this.grounded = false; this.wasGrounded = false;
    this.sliding = false; this.slideT = 0;
    this.wallActive = false; this.wallUsed = false; this.wallT = 0;
    this.action = null;
    this.jumpBufT = 0; this.coyoteT = 0; this.climbBufT = 0; this.jumpCutDone = false;
    this.events = emptyEvents();
  }

  /** Buffered jump: pressing jump shortly before landing still jumps. */
  queueJump(): void { this.jumpBufT = TUNING.jumpBuffer; }
  /** Buffered vault/mantle request (E). */
  queueClimb(): void { this.climbBufT = 0.15; }

  takeEvents(): PlayerEvents {
    const e = this.events;
    this.events = emptyEvents();
    return e;
  }

  /** Advance the simulation by one fixed timestep. */
  step(dt: number, input: InputState): void {
    if (this.action) {
      this.stepAction(dt);
      return;
    }

    this.jumpBufT = Math.max(0, this.jumpBufT - dt);
    this.climbBufT = Math.max(0, this.climbBufT - dt);
    this.coyoteT = this.grounded ? TUNING.coyoteTime : Math.max(0, this.coyoteT - dt);

    // Wish direction from input, relative to yaw.
    let wx = 0, wz = 0;
    if (input.forward) { wx += this.forwardX; wz += this.forwardZ; }
    if (input.back) { wx -= this.forwardX; wz -= this.forwardZ; }
    if (input.right) { wx += this.rightX; wz += this.rightZ; }
    if (input.left) { wx -= this.rightX; wz -= this.rightZ; }
    const wl = Math.hypot(wx, wz);
    if (wl > 0) { wx /= wl; wz /= wl; }
    const maxSpeed = input.sprint ? TUNING.sprintSpeed : TUNING.walkSpeed;

    // ---- Slide ----
    if (this.sliding) {
      this.slideT += dt;
      const sp = this.speed;
      const decel = TUNING.slideFriction * dt;
      const newSp = Math.max(0, sp - decel);
      this.vx = this.slideDirX * newSp;
      this.vz = this.slideDirZ * newSp;
      const canStand = !this.world.overlaps(this.x, this.y, this.z, TUNING.radius, TUNING.standH);
      if (!this.grounded) {
        this.endSlide();
      } else if ((newSp < TUNING.slideMinSpeed || this.slideT > TUNING.slideMaxTime) && canStand) {
        this.endSlide();
      } else if (this.slideT > TUNING.slideMaxTime + 1.5) {
        this.endSlide(); // hard cap so a blocked slide can never soft-lock
      }
    } else if (input.slideHeld && this.grounded && this.speed >= TUNING.slideEntrySpeed) {
      this.startSlide();
    }

    // ---- Horizontal acceleration ----
    if (!this.sliding) {
      if (this.grounded) {
        if (wl > 0) {
          this.accelerate(wx * maxSpeed, wz * maxSpeed, TUNING.groundAccel * dt, maxSpeed);
        } else {
          this.decelerate(TUNING.groundBrake * dt);
        }
      } else if (wl > 0) {
        // Air: steer only. Never add speed beyond the current momentum limit.
        this.accelerate(wx * maxSpeed, wz * maxSpeed, TUNING.airAccel * dt, Math.max(maxSpeed, this.speed));
      }
    }

    // ---- Jump, wall jump and variable height ----
    if (this.jumpBufT > 0) {
      if (this.wallActive) {
        this.wallJump();
      } else if (this.grounded || this.coyoteT > 0) {
        this.doJump();
      }
    }
    if (!input.jumpHeld && this.vy > 0 && !this.jumpCutDone) {
      this.vy *= TUNING.jumpCut;
      this.jumpCutDone = true;
    }

    // ---- Wall run ----
    if (!this.grounded && !this.wallActive && !this.wallUsed && this.speed >= TUNING.wallMinSpeed) {
      this.tryStartWallRun();
    }
    if (this.wallActive) {
      this.wallT += dt;
      const contact = this.detectWall();
      if (!contact || this.wallT > TUNING.wallMaxTime || this.grounded) {
        this.wallActive = false;
      } else {
        this.wallSide = contact.side;
        const dirZ = this.vz < 0 ? -1 : (this.vz > 0 ? 1 : -1);
        this.vz = dirZ * TUNING.wallSpeed;
        this.vx = -contact.side * TUNING.wallStick;
      }
    }

    // ---- Gravity ----
    if (!this.grounded || this.vy > 0) {
      const g = this.wallActive ? TUNING.gravity * TUNING.wallGravity : TUNING.gravity;
      this.vy = Math.max(-TUNING.maxFall, this.vy - g * dt);
    } else {
      this.vy = 0;
    }

    // ---- Ledge recovery: auto-mantle a reachable edge while airborne ----
    if (!this.grounded && this.vy <= 0 && this.climbBufT <= 0 && this.speed > 1.5) {
      if (this.tryClimb(true)) { return; }
    }
    if (this.climbBufT > 0 && this.tryClimb(false)) {
      this.climbBufT = 0;
      return;
    }

    // ---- Move with collisions ----
    // Record the fall speed before collision zeroes vy, so landing impact can be measured.
    if (!this.grounded) this.preLandVy = Math.min(this.preLandVy, this.vy);
    this.moveAxis('x', this.vx * dt);
    this.moveAxis('z', this.vz * dt);
    this.moveAxis('y', this.vy * dt);
    this.updateGrounded();
    this.handleLanding();
  }

  // ----------------------------------------------------------------- helpers

  private accelerate(tx: number, tz: number, amount: number, cap: number): void {
    const dx = tx - this.vx, dz = tz - this.vz;
    const d = Math.hypot(dx, dz);
    if (d === 0) return;
    const step = Math.min(d, amount);
    this.vx += (dx / d) * step;
    this.vz += (dz / d) * step;
    // Clamp so we never exceed the cap through steering alone.
    const sp = this.speed;
    if (sp > cap && sp > 0) { this.vx *= cap / sp; this.vz *= cap / sp; }
  }

  private decelerate(amount: number): void {
    const sp = this.speed;
    if (sp <= 0) return;
    const ns = Math.max(0, sp - amount);
    this.vx *= ns / sp;
    this.vz *= ns / sp;
  }

  private doJump(): void {
    this.vy = TUNING.jumpVel;
    this.grounded = false;
    this.coyoteT = 0;
    this.jumpBufT = 0;
    this.jumpCutDone = false;
    this.events.jumped = true;
    this.wasGrounded = false;
    if (this.sliding) this.endSlide(); // jumping out of a slide
  }

  private wallJump(): void {
    const side = this.wallSide;
    this.vx = side * TUNING.wallJumpPush;
    this.vy = TUNING.wallJumpVel;
    this.wallActive = false;
    this.jumpBufT = 0;
    this.jumpCutDone = false;
    this.events.wallJumped = true;
  }

  private startSlide(): void {
    this.sliding = true;
    this.slideT = 0;
    const sp = Math.max(this.speed, TUNING.slideEntrySpeed); // preserve/boost momentum
    const dir = this.speed > 0.01 ? { x: this.vx / this.speed, z: this.vz / this.speed } : { x: this.forwardX, z: this.forwardZ };
    this.slideDirX = dir.x; this.slideDirZ = dir.z;
    this.vx = dir.x * sp; this.vz = dir.z * sp;
    this.events.slideStarted = true;
  }

  private endSlide(): void {
    this.sliding = false;
    this.slideT = 0;
  }

  private tryStartWallRun(): void {
    const contact = this.detectWall();
    if (!contact) return;
    this.wallActive = true;
    this.wallSide = contact.side;
    this.wallT = 0;
    this.wallUsed = true;
    this.vy = Math.max(this.vy, -1.5);
    this.events.wallRunStarted = true;
  }

  /** Returns the wall-run surface beside the player, if any. side: -1 wall on +X side, +1 wall on -X side. */
  private detectWall(): { box: Box; side: number } | null {
    const r = TUNING.radius;
    const minX = this.x - r, maxX = this.x + r;
    const minZ = this.z - r, maxZ = this.z + r;
    const minY = this.y, maxY = this.y + this.height;
    const reach = 0.15;
    for (const b of this.world.solids) {
      if (b.tag !== 'wallrun') continue;
      if (maxZ <= b.min.z || minZ >= b.max.z) continue;
      if (maxY <= b.min.y + 0.2 || minY >= b.max.y) continue;
      if (Math.abs(maxX - b.min.x) < reach) return { box: b, side: -1 };
      if (Math.abs(minX - b.max.x) < reach) return { box: b, side: 1 };
    }
    return null;
  }

  private moveAxis(axis: 'x' | 'y' | 'z', d: number): void {
    if (d === 0) return;
    const r = TUNING.radius, h = this.height;
    if (axis === 'y') {
      const ny = this.y + d;
      if (!this.world.overlaps(this.x, ny, this.z, r, h)) { this.y = ny; return; }
      // Binary search for the closest free height.
      let lo = this.y, hi = ny;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        if (this.world.overlaps(this.x, mid, this.z, r, h)) hi = mid; else lo = mid;
      }
      this.y = lo;
      this.vy = 0;
      return;
    }

    const target = axis === 'x' ? this.x + d : this.z + d;
    const nx = axis === 'x' ? target : this.x;
    const nz = axis === 'z' ? target : this.z;
    if (!this.world.overlaps(nx, this.y, nz, r, h)) {
      this.x = nx; this.z = nz; return;
    }
    // Auto step-up for small ledges (curbs, roof steps) while on the ground.
    if (this.grounded && !this.world.overlaps(nx, this.y + TUNING.stepH, nz, r, h)) {
      this.x = nx; this.z = nz; this.y += TUNING.stepH;
      return;
    }
    // Blocked: slide up to the wall and stop this axis.
    let lo = axis === 'x' ? this.x : this.z, hi = target;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      const tx = axis === 'x' ? mid : this.x, tz = axis === 'z' ? mid : this.z;
      if (this.world.overlaps(tx, this.y, tz, r, h)) hi = mid; else lo = mid;
    }
    if (axis === 'x') this.x = lo; else this.z = lo;
    if (axis === 'x') this.vx = 0; else this.vz = 0;
  }

  private updateGrounded(): void {
    const wasAir = !this.grounded;
    if (this.vy > 0) { this.grounded = false; return; }
    // Probe a hair below the feet. Touching the floor exactly is not overlap, so this checks support.
    this.grounded = this.world.overlaps(this.x, this.y - 0.05, this.z, TUNING.radius * 0.95, this.height);
    if (this.grounded && wasAir) this.wallUsed = false;
    if (this.grounded) { this.wallUsed = false; this.wallActive = false; }
  }

  private handleLanding(): void {
    if (this.grounded && !this.wasGrounded) {
      const impact = clamp01(-this.preLandVy / 18);
      this.events.landedImpact = Math.max(this.events.landedImpact, impact);
      // Controlled friction on landing: keep momentum, lose a little speed.
      this.vx *= TUNING.landFriction;
      this.vz *= TUNING.landFriction;
      this.preLandVy = 0;
      this.jumpCutDone = false;
    }
    this.wasGrounded = this.grounded;
  }

  // ------------------------------------------------------- vault and mantle

  /**
   * Looks for a climbable top in front of the player. Returns true if an action started.
   * auto=true is ledge recovery while airborne and needs the player to be touching the face.
   */
  private tryClimb(auto: boolean): boolean {
    const fx = this.forwardX, fz = this.forwardZ;
    const r = TUNING.radius;
    const feet = this.y;
    let best: { box: Box; top: number; proj: number } | null = null;

    for (const b of this.world.solids) {
      if (b.tag === 'wallrun' || b.tag === 'deco') continue;
      const top = b.max.y;
      const rel = top - feet;
      if (rel < TUNING.climbMinH) continue;
      if (rel > TUNING.climbMaxMantle) continue;
      // Only the face directly in front of the player, close enough to grab.
      const near = 0.5;
      const bx0 = b.min.x - r - near, bx1 = b.max.x + r + near;
      const bz0 = b.min.z - r - near, bz1 = b.max.z + r + near;
      if (this.x < bx0 || this.x > bx1 || this.z < bz0 || this.z > bz1) continue;
      // Must be facing the box.
      const cx = (b.min.x + b.max.x) / 2 - this.x, cz = (b.min.z + b.max.z) / 2 - this.z;
      const d = Math.hypot(cx, cz);
      if (d < 1e-4 || (cx * fx + cz * fz) / d < 0.5) continue;
      // The box must be nearby in the facing direction (not behind a wall).
      const proj = this.frontProjection(b);
      if (proj > r + 0.6 || proj < -0.2) continue;
      if (!best || top > best.top) best = { box: b, top, proj };
    }
    if (!best) return false;

    if (auto) {
      // Only auto-grab when we are actually falling toward the edge, not rising past it.
      if (this.vy > 0) return false;
    }
    const rel = best.top - feet;
    if (!auto && rel > TUNING.climbMaxMantle) return false;
    const kind: 'vault' | 'mantle' = rel <= TUNING.climbMaxVault ? 'vault' : 'mantle';
    return this.startClimb(kind, best.box, best.top);
  }

  /** Distance from the player's centre to the box's far face along the forward direction (approx). */
  private frontProjection(b: Box): number {
    const fx = this.forwardX, fz = this.forwardZ;
    // Nearest point of the box to the player's centre, projected forward.
    const px = Math.min(Math.max(this.x, b.min.x), b.max.x) - this.x;
    const pz = Math.min(Math.max(this.z, b.min.z), b.max.z) - this.z;
    return px * fx + pz * fz;
  }

  private startClimb(kind: 'vault' | 'mantle', box: Box, top: number): boolean {
    const fx = this.forwardX, fz = this.forwardZ;
    const r = TUNING.radius;
    // Farthest corner of the box along forward gives the landing distance past the obstacle.
    let far = 0;
    for (const cx of [box.min.x, box.max.x]) {
      for (const cz of [box.min.z, box.max.z]) {
        far = Math.max(far, (cx - this.x) * fx + (cz - this.z) * fz);
      }
    }
    const reach = far + r + 0.35;
    const tx = this.x + fx * reach, tz = this.z + fz * reach, ty = top;
    // Landing spot must be clear at standing height.
    if (this.world.overlaps(tx, ty + 0.02, tz, r, TUNING.standH)) return false;

    this.sliding = false;
    this.wallActive = false;
    this.action = {
      kind,
      t: 0,
      dur: kind === 'vault' ? 0.34 : 0.42,
      sx: this.x, sy: this.y, sz: this.z,
      tx, ty: ty, tz,
    };
    this.vx = this.vy = this.vz = 0;
    if (kind === 'vault') this.events.vaulted = true; else this.events.mantled = true;
    return true;
  }

  private stepAction(dt: number): void {
    const a = this.action!;
    a.t += dt;
    const u = clamp01(a.t / a.dur);
    // Rise first (0..0.35 of the action), then travel forward over the top.
    const rise = smooth(clamp01(u / 0.35));
    const travel = smooth(clamp01((u - 0.2) / 0.8));
    this.x = a.sx + (a.tx - a.sx) * travel;
    this.z = a.sz + (a.tz - a.sz) * travel;
    const top = Math.max(a.ty, a.sy) + 0.02;
    this.y = a.sy + (top - a.sy) * rise;
    if (u >= 1) {
      this.x = a.tx; this.z = a.tz; this.y = top;
      const fx = this.forwardX, fz = this.forwardZ;
      const carry = Math.max(7, this.speed);
      this.vx = fx * carry; this.vz = fz * carry; this.vy = 0;
      this.action = null;
      this.grounded = true;
      this.wallUsed = false;
      this.wasGrounded = true;
    }
  }

  /** Respawn/reset helpers exposed for the game loop. */
  hasFallen(killY: number): boolean { return this.y < killY; }
}

function emptyEvents(): PlayerEvents {
  return { jumped: false, wallJumped: false, landedImpact: 0, slideStarted: false, vaulted: false, mantled: false, wallRunStarted: false };
}
