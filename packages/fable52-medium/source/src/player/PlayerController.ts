import type { Box, CollisionWorld } from '../world/CollisionWorld.ts';
import { TUNING as T, bodyFits, moveAndCollide } from './PlayerPhysics.ts';
import type { Body } from './PlayerPhysics.ts';
import { findClimb, findWall, wallGap } from './ParkourSystem.ts';

export interface PlayerInput {
  /** Strafe, -1 (left) .. 1 (right). */
  moveX: number;
  /** Forward, -1 (back) .. 1 (forward). */
  moveZ: number;
  sprint: boolean;
  jump: boolean;
  slide: boolean;
  interact: boolean;
}

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'climb';

export type PlayerEventType =
  | 'jump' | 'land' | 'slideStart' | 'slideEnd' | 'wallStart' | 'wallEnd' | 'wallJump' | 'vault' | 'mantle';

export interface PlayerEvent {
  type: PlayerEventType;
  value: number;
}

/**
 * First-person movement state machine. Advanced with a fixed timestep by the game loop;
 * contains no rendering or DOM code.
 */
export class PlayerController implements Body {
  x = 0; y = 0; z = 0;
  prevX = 0; prevY = 0; prevZ = 0;
  vx = 0; vy = 0; vz = 0;
  yaw = 0;
  pitch = 0;
  height = T.standHeight;
  state: MoveState = 'air';

  /** -1 = wall on the left, 1 = wall on the right, 0 = not wall-running. */
  wallSide = 0;
  wallTime = 0;
  /** 0..1 progress through a vault / mantle. */
  climbProgress = 0;
  climbKind: 'vault' | 'mantle' = 'vault';
  /** True while forced to stay low under a ceiling. */
  crouched = false;
  readonly events: PlayerEvent[] = [];

  private world: CollisionWorld;
  private coyote = 0;
  private jumpBuffer = 0;
  private jumpCut = true;
  private airTime = 0;
  private slideTime = 0;
  private sinceSlide = 10;
  private wallCooldown = 0;
  private lastWallId = -1;
  private wallBox: Box | null = null;
  private wallNx = 0;
  private wallNz = 0;
  private wallTx = 0;
  private wallTz = 0;
  private wallSpeed = 0;
  private climbDuration = 0.3;
  private climbExitSpeed = 0;
  private climbFx = 0;
  private climbFz = 0;
  private cx0 = 0; private cy0 = 0; private cz0 = 0;
  private cx1 = 0; private cy1 = 0; private cz1 = 0;
  private prevJump = false;
  private prevSlide = false;
  private prevInteract = false;
  private interactBuffer = 0;

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  get grounded(): boolean {
    return this.state === 'ground' || this.state === 'slide';
  }

  /** Teleports to a spawn point and clears every bit of movement state. */
  respawn(x: number, y: number, z: number, yaw: number): void {
    this.x = this.prevX = x;
    this.y = this.prevY = y + 0.02;
    this.z = this.prevZ = z;
    this.vx = this.vy = this.vz = 0;
    this.yaw = yaw;
    this.pitch = 0;
    this.height = T.standHeight;
    this.state = 'air';
    this.wallSide = 0;
    this.wallBox = null;
    this.lastWallId = -1;
    this.crouched = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCut = true;
    this.airTime = 0;
    this.wallCooldown = 0;
    this.sinceSlide = 10;
    this.interactBuffer = 0;
    this.climbProgress = 0;
    this.events.length = 0;
  }

  step(dt: number, input: PlayerInput): void {
    this.prevX = this.x; this.prevY = this.y; this.prevZ = this.z;

    const jumpPressed = input.jump && !this.prevJump;
    const slidePressed = input.slide && !this.prevSlide;
    const interactPressed = input.interact && !this.prevInteract;
    this.prevJump = input.jump;
    this.prevSlide = input.slide;
    this.prevInteract = input.interact;

    this.jumpBuffer = jumpPressed ? T.jumpBufferTime : this.jumpBuffer - dt;
    // A short buffer makes vaulting forgiving: press E slightly early and it still triggers.
    this.interactBuffer = interactPressed ? 0.22 : this.interactBuffer - dt;
    this.coyote -= dt;
    this.wallCooldown -= dt;
    this.sinceSlide += dt;

    if (this.state === 'climb') {
      this.stepClimb(dt);
      return;
    }

    // Wish direction in world space from the camera yaw.
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    let wx = input.moveX * cos - input.moveZ * sin;
    let wz = -input.moveX * sin - input.moveZ * cos;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; }

    if (this.interactBuffer > 0 && this.tryClimb(true)) {
      this.interactBuffer = 0;
      return;
    }

    switch (this.state) {
      case 'ground':
        this.groundMove(dt, input, wx, wz);
        if ((slidePressed || (input.slide && this.sinceSlide > 0.4)) && this.horizontalSpeed > T.slideEnterSpeed) {
          this.startSlide();
        }
        this.tryGroundJump();
        break;
      case 'slide':
        this.slideMove(dt, input, wx, wz);
        this.tryGroundJump();
        break;
      case 'air':
        this.airMove(dt, input, wx, wz);
        break;
      case 'wallrun':
        this.wallMove(dt, input);
        break;
    }
    if ((this.state as MoveState) === 'climb') return;

    this.integrate(dt, input);
  }

  // ---------------------------------------------------------------- ground

  private groundMove(dt: number, input: PlayerInput, wx: number, wz: number): void {
    const speed = this.horizontalSpeed;
    const max = input.sprint && input.moveZ > 0 ? T.sprintSpeed : T.walkSpeed;
    const hasWish = wx !== 0 || wz !== 0;

    if (hasWish && speed > max + 0.3 && this.vx * wx + this.vz * wz > 0.5 * speed) {
      // Carrying more speed than we can run (e.g. out of a slide): bleed it off slowly
      // instead of snapping to the run cap, while still letting the player steer.
      const ns = Math.max(max, speed - T.overspeedDecay * dt);
      const k = Math.min(1, 7 * dt);
      let dx = this.vx / speed + (wx - this.vx / speed) * k;
      let dz = this.vz / speed + (wz - this.vz / speed) * k;
      const dl = Math.hypot(dx, dz) || 1;
      dx /= dl; dz /= dl;
      this.vx = dx * ns;
      this.vz = dz * ns;
      return;
    }
    const rate = (hasWish ? T.groundAccel : T.groundFriction) * dt;
    this.approachVelocity(wx * max, wz * max, rate);
  }

  private approachVelocity(tx: number, tz: number, maxDelta: number): void {
    const dx = tx - this.vx;
    const dz = tz - this.vz;
    const len = Math.hypot(dx, dz);
    if (len <= maxDelta || len === 0) { this.vx = tx; this.vz = tz; return; }
    this.vx += (dx / len) * maxDelta;
    this.vz += (dz / len) * maxDelta;
  }

  private tryGroundJump(): void {
    if (this.jumpBuffer <= 0) return;
    if (this.height < T.standHeight) {
      // Jumping out of a slide needs headroom to stand.
      if (!bodyFits(this.world, this.x, this.y, this.z, T.standHeight)) return;
      this.endSlide();
    }
    this.doJump();
  }

  private doJump(): void {
    this.vy = T.jumpSpeed;
    this.state = 'air';
    this.airTime = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCut = false;
    this.events.push({ type: 'jump', value: 1 });
  }

  // ----------------------------------------------------------------- slide

  private startSlide(): void {
    const speed = this.horizontalSpeed;
    // A fresh slide gives a small burst; the cooldown stops slide-spam from building speed forever.
    if (this.sinceSlide > 1.0 && speed < T.slideMaxSpeed && speed > 0) {
      const ns = Math.min(speed + T.slideBoost, T.slideMaxSpeed);
      this.vx *= ns / speed;
      this.vz *= ns / speed;
    }
    this.state = 'slide';
    this.height = T.slideHeight;
    this.slideTime = 0;
    this.crouched = false;
    this.events.push({ type: 'slideStart', value: speed });
  }

  private endSlide(): void {
    this.height = T.standHeight;
    this.state = 'ground';
    this.crouched = false;
    this.sinceSlide = 0;
    this.events.push({ type: 'slideEnd', value: 0 });
  }

  private slideMove(dt: number, input: PlayerInput, wx: number, wz: number): void {
    this.slideTime += dt;
    let speed = this.horizontalSpeed;
    if (this.crouched) {
      // Slide ran out under a low ceiling: shuffle along crouched until there is room to stand.
      this.approachVelocity(wx * T.crouchSpeed, wz * T.crouchSpeed, 30 * dt);
    } else if (speed > 0) {
      const ns = Math.max(0, speed - T.slideFriction * dt);
      let dx = this.vx / speed;
      let dz = this.vz / speed;
      if (wx !== 0 || wz !== 0) {
        // Slight steering while sliding; the slide never gains speed from it.
        const k = Math.min(1, 1.6 * dt);
        dx += (wx - dx) * k;
        dz += (wz - dz) * k;
        const dl = Math.hypot(dx, dz) || 1;
        dx /= dl; dz /= dl;
      }
      this.vx = dx * ns;
      this.vz = dz * ns;
      speed = ns;
    }
    const wantsUp = this.crouched || speed < T.slideMinSpeed || (!input.slide && this.slideTime > 0.2);
    if (wantsUp) {
      if (bodyFits(this.world, this.x, this.y, this.z, T.standHeight)) this.endSlide();
      else this.crouched = true;
    }
  }

  // ------------------------------------------------------------------- air

  private airMove(dt: number, input: PlayerInput, wx: number, wz: number): void {
    this.airTime += dt;
    if (this.height < T.standHeight && bodyFits(this.world, this.x, this.y, this.z, T.standHeight)) {
      this.height = T.standHeight;
    }

    // Coyote time: a jump pressed just after running off an edge still counts.
    if (this.jumpBuffer > 0 && this.coyote > 0 && this.height === T.standHeight) {
      this.doJump();
    }

    const g = this.vy < 0 ? T.gravity * T.fallGravityMul : T.gravity;
    this.vy = Math.max(-T.terminalSpeed, this.vy - g * dt);

    // Variable jump height: releasing the button early cuts the rise short.
    if (!this.jumpCut && !input.jump && this.vy > 0) {
      this.vy *= T.jumpCutMul;
      this.jumpCut = true;
    }

    // Limited air control: steer, but never gain speed beyond what was carried into the air.
    const speed = this.horizontalSpeed;
    let nvx = this.vx + wx * T.airAccel * dt;
    let nvz = this.vz + wz * T.airAccel * dt;
    const ns = Math.hypot(nvx, nvz);
    const cap = Math.max(speed, T.airMaxSpeed);
    if (ns > cap) { nvx *= cap / ns; nvz *= cap / ns; }
    this.vx = nvx;
    this.vz = nvz;

    if (input.moveZ > 0 && this.wallCooldown <= 0 && this.airTime > 0.06) {
      const hit = findWall(this.world, this, this.vx, this.vz, this.lastWallId);
      if (hit) {
        this.startWallRun(hit.box, hit.nx, hit.nz);
        return;
      }
    }
    // Ledge recovery: pushing into a ledge at chest height pulls the player up.
    if (input.moveZ > 0 && this.vy < 5 && this.airTime > 0.05) this.tryClimb(false);
  }

  // -------------------------------------------------------------- wall run

  private startWallRun(box: Box, nx: number, nz: number): void {
    this.state = 'wallrun';
    this.wallBox = box;
    this.wallNx = nx;
    this.wallNz = nz;
    this.wallTime = 0;
    if (nx !== 0) { this.wallTx = 0; this.wallTz = Math.sign(this.vz) || 1; }
    else { this.wallTx = Math.sign(this.vx) || 1; this.wallTz = 0; }
    this.wallSpeed = Math.min(T.slideMaxSpeed, Math.max(this.horizontalSpeed, T.wallSpeed));
    // Entering gives a gentle upward arc rather than the full jump velocity.
    this.vy = Math.max(-2, Math.min(3.8, this.vy));
    // Right-hand vector of the travel direction decides which way the camera leans.
    const rx = -this.wallTz;
    const rz = this.wallTx;
    this.wallSide = -nx * rx + -nz * rz > 0 ? 1 : -1;
    this.jumpBuffer = 0;
    this.events.push({ type: 'wallStart', value: this.wallSide });
  }

  private endWallRun(): void {
    this.state = 'air';
    this.airTime = 0.1;
    this.jumpCut = true;
    this.lastWallId = this.wallBox ? this.wallBox.id : -1;
    this.wallCooldown = T.wallCooldown;
    this.wallSide = 0;
    this.vx = this.wallTx * this.wallSpeed;
    this.vz = this.wallTz * this.wallSpeed;
    this.events.push({ type: 'wallEnd', value: 0 });
  }

  private wallMove(dt: number, input: PlayerInput): void {
    this.wallTime += dt;
    const box = this.wallBox as Box;
    const stillThere = wallGap(box, this, this.wallNx, this.wallNz) !== null;
    if (!stillThere || input.moveZ <= 0 || this.wallTime > T.wallMaxTime) {
      this.endWallRun();
      return;
    }
    if (this.jumpBuffer > 0) {
      // Leap away from the wall, keeping the speed built along it.
      const s = this.wallSpeed;
      const nx = this.wallNx;
      const nz = this.wallNz;
      this.endWallRun();
      this.vx = this.wallTx * s + nx * T.wallJumpOut;
      this.vz = this.wallTz * s + nz * T.wallJumpOut;
      this.vy = T.wallJumpUp;
      this.jumpBuffer = 0;
      this.events.push({ type: 'wallJump', value: 1 });
      return;
    }
    this.wallSpeed = Math.max(T.wallSpeed, this.wallSpeed - 1.0 * dt);
    // Small push into the wall keeps the player glued to it.
    this.vx = this.wallTx * this.wallSpeed - this.wallNx * 1.5;
    this.vz = this.wallTz * this.wallSpeed - this.wallNz * 1.5;
    // Reduced gravity, ramping up near the end so the run visibly runs out.
    const g = T.wallGravity + Math.max(0, this.wallTime - 1.2) * 30;
    this.vy -= g * dt;
  }

  // -------------------------------------------------------- vault / mantle

  private tryClimb(manual: boolean): boolean {
    if (this.state === 'wallrun') return false;
    const grounded = this.grounded;
    if (!manual && grounded) return false;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const target = findClimb(this.world, this, fx, fz, grounded ? 0.25 : 0.04, T.mantleMaxHeight);
    if (!target) return false;

    const speed = this.horizontalSpeed;
    const wasSliding = this.state === 'slide';
    this.climbKind = grounded && target.rise <= T.vaultMaxHeight ? 'vault' : 'mantle';
    if (this.climbKind === 'vault') {
      this.climbDuration = 0.28;
      this.climbExitSpeed = Math.max(speed, 6.5);
    } else {
      this.climbDuration = 0.28 + 0.14 * target.rise;
      this.climbExitSpeed = Math.max(3.5, Math.min(speed, 6));
    }
    this.cx0 = this.x; this.cy0 = this.y; this.cz0 = this.z;
    this.cx1 = target.x; this.cy1 = target.y; this.cz1 = target.z;
    this.climbFx = fx;
    this.climbFz = fz;
    this.climbProgress = 0;
    this.state = 'climb';
    this.height = T.standHeight;
    this.crouched = false;
    this.wallSide = 0;
    this.vx = this.vy = this.vz = 0;
    if (wasSliding) this.events.push({ type: 'slideEnd', value: 0 });
    this.events.push({ type: this.climbKind, value: target.rise });
    return true;
  }

  /** Scripted move: rise first, then travel over the ledge. The target was verified clear. */
  private stepClimb(dt: number): void {
    this.climbProgress = Math.min(1, this.climbProgress + dt / this.climbDuration);
    const k = this.climbProgress;
    const ky = 1 - Math.pow(1 - Math.min(1, k / 0.65), 2);
    const h = Math.max(0, (k - 0.25) / 0.75);
    const kh = h * h * (3 - 2 * h);
    this.x = this.cx0 + (this.cx1 - this.cx0) * kh;
    this.z = this.cz0 + (this.cz1 - this.cz0) * kh;
    this.y = this.cy0 + (this.cy1 - this.cy0) * ky;
    if (k >= 1) {
      this.state = 'air';
      this.airTime = 0;
      this.jumpCut = true;
      this.vx = this.climbFx * this.climbExitSpeed;
      this.vz = this.climbFz * this.climbExitSpeed;
      this.vy = 0;
    }
  }

  // ------------------------------------------------------------- integrate

  private integrate(dt: number, input: PlayerInput): void {
    const wasGrounded = this.grounded;
    // A small downward velocity keeps the ground probe honest while running.
    if (wasGrounded) this.vy = -2;
    const fallSpeed = -this.vy;
    const res = moveAndCollide(this.world, this, this.vx * dt, this.vy * dt, this.vz * dt);
    if (res.hitX !== 0) this.vx = 0;
    if (res.hitZ !== 0) this.vz = 0;
    if (res.hitY > 0 && this.vy > 0) this.vy = 0;

    if (wasGrounded) {
      this.vy = 0;
      if (res.hitY >= 0) {
        // Ran or slid off an edge.
        if (this.state === 'slide') {
          this.sinceSlide = 0;
          this.crouched = false;
          this.events.push({ type: 'slideEnd', value: 0 });
        }
        this.state = 'air';
        this.airTime = 0;
        this.coyote = T.coyoteTime;
        this.jumpCut = true;
      }
      return;
    }

    if (this.state === 'wallrun') {
      const blocked = (this.wallTx !== 0 && res.hitX !== 0) || (this.wallTz !== 0 && res.hitZ !== 0);
      if (blocked) {
        this.wallSpeed = 0;
        this.endWallRun();
      }
    }
    if (res.hitY < 0) this.land(fallSpeed, input);
  }

  private land(impact: number, input: PlayerInput): void {
    if (this.state === 'wallrun') {
      this.wallSide = 0;
      this.events.push({ type: 'wallEnd', value: 0 });
    }
    this.vy = 0;
    this.state = 'ground';
    this.lastWallId = -1;
    this.wallBox = null;
    if (impact > 15) {
      // Heavy landings cost speed; normal ones keep the flow going.
      this.vx *= 0.55;
      this.vz *= 0.55;
    }
    this.events.push({ type: 'land', value: impact });
    if (this.height < T.standHeight) {
      this.state = 'slide';
      this.crouched = true;
    } else if (input.slide && this.horizontalSpeed > T.slideEnterSpeed) {
      // Holding slide through a landing chains straight into a slide.
      this.startSlide();
    }
  }
}
