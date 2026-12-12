/**
 * PlayerPhysics - the player's body: an axis-aligned box moved by a fixed timestep.
 *
 * Responsibilities: ground / air / slide movement, gravity, jumping (coyote time, buffering, variable
 * height), swept AABB collision with step-up. Wall-running, vaulting and mantling live in
 * ParkourSystem and drive this body through `integrate()`.
 *
 * Movement is momentum based: horizontal velocity is accelerated *towards* the wish velocity but never
 * clipped to it, so speed gained from slides, drops or wall-runs is kept until friction eats it.
 */
import { CollisionWorld, Box, COLLISION_EPS } from '../world/CollisionWorld';

export const TUNING = {
  halfWidth: 0.3,
  standHeight: 1.8,
  slideHeight: 0.9,
  eyeBelowTop: 0.18,

  runSpeed: 6.5,
  sprintSpeed: 10,
  backSpeed: 0.75, // multiplier when moving backwards
  groundAccel: 32,
  groundBrake: 40,
  overspeedFriction: 7, // decay of speed above the target (landing friction, after slides)
  airAccel: 16,
  airMaxBoost: 0, // air control never adds speed beyond what you already had (or sprint speed)

  gravity: 24,
  fallGravityMul: 1.25,
  jumpCutMul: 2.6, // extra gravity while rising with the jump key released
  jumpSpeed: 8.4,
  terminalVelocity: 48,
  coyoteTime: 0.12,
  jumpBufferTime: 0.12,

  slideMinSpeed: 6,
  slideBoost: 1.06,
  slideMaxSpeed: 12.5,
  slideFriction: 4.2,
  slideEndSpeed: 3.2,
  slideSteerRate: 1.4,
  slideBuffer: 0.25,
  crawlSpeed: 3.5,

  stepHeight: 0.36,
} as const;

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Intent for one fixed step (built from keyboard + mouse by PlayerController). */
export interface PlayerInput {
  moveX: number; // +1 = strafe right
  moveZ: number; // +1 = forward
  yaw: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export type BodyEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallStart'; side: number }
  | { type: 'wallEnd' }
  | { type: 'wallJump' }
  | { type: 'vault' }
  | { type: 'mantle' };

export class PlayerPhysics {
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  height: number = TUNING.standHeight;
  mode: MoveMode = 'air';
  onGround = false;
  /** Timers */
  coyote = 0;
  jumpBuffer = 0;
  slideBuffer = 0;
  slideCooldown = 0;
  jumping = false; // true while the current rise comes from a jump (enables variable height)
  slideDirX = 0;
  slideDirZ = -1;
  /** Vertical displacement caused by step-ups since last read (camera smoothing). */
  stepDy = 0;
  /** Horizontal contact info from the last integrate() */
  hitX = 0; hitZ = 0;
  events: BodyEvent[] = [];

  private near: Box[] = [];

  constructor(private world: CollisionWorld) {}

  get speed(): number { return Math.hypot(this.vx, this.vz); }
  get eyeHeight(): number { return this.height - TUNING.eyeBelowTop; }

  teleport(x: number, y: number, z: number): void {
    this.x = x; this.y = y; this.z = z;
    this.vx = this.vy = this.vz = 0;
    this.height = TUNING.standHeight;
    this.mode = 'air';
    this.onGround = false;
    this.coyote = this.jumpBuffer = this.slideBuffer = this.slideCooldown = 0;
    this.jumping = false;
    this.stepDy = 0;
    this.events.length = 0;
  }

  // ------------------------------------------------------------------------------------------
  // Collision helpers
  // ------------------------------------------------------------------------------------------

  /** Is the body box (with the given height) at this position free of solids? */
  fits(x: number, y: number, z: number, height: number): boolean {
    const h = TUNING.halfWidth;
    return !this.world.overlaps(x - h, y, z - h, x + h, y + height, z + h);
  }

  canStand(): boolean {
    return this.fits(this.x, this.y, this.z, TUNING.standHeight);
  }

  private overlapAny(): boolean {
    const hw = TUNING.halfWidth;
    const minX = this.x - hw, maxX = this.x + hw;
    const minY = this.y, maxY = this.y + this.height;
    const minZ = this.z - hw, maxZ = this.z + hw;
    const e = COLLISION_EPS;
    for (let i = 0; i < this.near.length; i++) {
      const b = this.near[i];
      if (b.maxX - e > minX && b.minX + e < maxX && b.maxY - e > minY && b.minY + e < maxY &&
          b.maxZ - e > minZ && b.minZ + e < maxZ) return true;
    }
    return false;
  }

  /**
   * Move along a single axis and push out of anything we hit. Returns the hit sign
   * (+1 hit something while moving positively, -1 negatively, 0 no hit).
   */
  private moveAxis(axis: 0 | 1 | 2, d: number): number {
    if (d === 0) return 0;
    const hw = TUNING.halfWidth;
    if (axis === 0) this.x += d; else if (axis === 1) this.y += d; else this.z += d;
    let hit = 0;
    const e = COLLISION_EPS;
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      const minX = this.x - hw, maxX = this.x + hw;
      const minY = this.y, maxY = this.y + this.height;
      const minZ = this.z - hw, maxZ = this.z + hw;
      for (let i = 0; i < this.near.length; i++) {
        const b = this.near[i];
        if (!(b.maxX - e > minX && b.minX + e < maxX && b.maxY - e > minY && b.minY + e < maxY &&
              b.maxZ - e > minZ && b.minZ + e < maxZ)) continue;
        if (axis === 0) this.x = d > 0 ? b.minX - hw : b.maxX + hw;
        else if (axis === 1) this.y = d > 0 ? b.minY - this.height : b.maxY;
        else this.z = d > 0 ? b.minZ - hw : b.maxZ + hw;
        hit = d > 0 ? 1 : -1;
        changed = true;
        break;
      }
      if (!changed) break;
    }
    return hit;
  }

  /**
   * Integrate position by velocity*dt with swept axis-separated collision (sub-stepped so high
   * speeds cannot tunnel through thin geometry). Updates onGround, vertical/horizontal contact.
   */
  integrate(dt: number, allowStepUp = true): void {
    const hw = TUNING.halfWidth;
    const dx = this.vx * dt, dy = this.vy * dt, dz = this.vz * dt;
    const reach = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
    const pad = Math.hypot(dx, dy, dz) + 0.6;
    this.world.query(
      this.x - hw - pad, this.y - pad, this.z - hw - pad,
      this.x + hw + pad, this.y + this.height + pad, this.z + hw + pad,
      this.near,
    );
    const n = Math.max(1, Math.ceil(reach / 0.18));
    const sx = dx / n, sy = dy / n, sz = dz / n;
    this.hitX = 0; this.hitZ = 0;
    let landed = false;
    let bonkedHead = false;

    for (let i = 0; i < n; i++) {
      // ---- X
      const preX = this.x;
      const hx = this.moveAxis(0, sx);
      if (hx !== 0) {
        if (allowStepUp && this.tryStepUp(0, preX, sx)) { /* stepped */ }
        else { this.vx = 0; this.hitX = hx; }
      }
      // ---- Z
      const preZ = this.z;
      const hz = this.moveAxis(2, sz);
      if (hz !== 0) {
        if (allowStepUp && this.tryStepUp(2, preZ, sz)) { /* stepped */ }
        else { this.vz = 0; this.hitZ = hz; }
      }
      // ---- Y
      const hy = this.moveAxis(1, sy);
      if (hy < 0) { landed = true; this.vy = 0; }
      else if (hy > 0) { bonkedHead = true; if (this.vy > 0) this.vy = 0; }
    }
    void bonkedHead;

    const wasGround = this.onGround;
    if (landed) this.onGround = true;
    else if (this.vy > 0.01 || dy < -1e-6) this.onGround = false;
    // A grounded body with vy==0 and no downward motion keeps its state.
    if (!wasGround && this.onGround) this.jumping = false;
  }

  /** After a horizontal hit: try to hop up a low ledge (<= stepHeight) and keep moving. */
  private tryStepUp(axis: 0 | 2, pre: number, delta: number): boolean {
    if (!(this.onGround || this.coyote > 0.05) || this.vy > 0.5) return false;
    const step = TUNING.stepHeight;
    const hitPos = axis === 0 ? this.x : this.z;
    const oldY = this.y;
    // lift
    this.y = oldY + step;
    if (this.overlapAny()) { this.y = oldY; return false; }
    // try the full horizontal move at the lifted height
    if (axis === 0) this.x = pre + delta; else this.z = pre + delta;
    if (this.overlapAny()) {
      this.y = oldY;
      if (axis === 0) this.x = hitPos; else this.z = hitPos;
      return false;
    }
    // drop back down onto the ledge
    const hy = this.moveAxis(1, -step);
    if (hy >= 0 || this.y <= oldY + 0.01) {
      // no real step happened (e.g. just floor); restore
      this.y = Math.max(this.y, oldY);
    }
    this.stepDy += this.y - oldY;
    this.onGround = true;
    return true;
  }

  // ------------------------------------------------------------------------------------------
  // Fixed-step update for ground / air / slide (wallrun, vault, mantle are driven externally)
  // ------------------------------------------------------------------------------------------

  step(dt: number, inp: PlayerInput): void {
    const T = TUNING;
    // ---- timers
    this.coyote = this.onGround ? T.coyoteTime : Math.max(0, this.coyote - dt);
    this.jumpBuffer = inp.jumpPressed ? T.jumpBufferTime : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = inp.slidePressed ? T.slideBuffer : Math.max(0, this.slideBuffer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);

    // ---- wish direction (world space)
    const sinY = Math.sin(inp.yaw), cosY = Math.cos(inp.yaw);
    let wx = cosY * inp.moveX - sinY * inp.moveZ;
    let wz = -sinY * inp.moveX - cosY * inp.moveZ;
    let wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; wl = 1; }
    const hasInput = wl > 0.01;
    if (hasInput) { wx /= wl; wz /= wl; }
    const backwards = inp.moveZ < -0.1 && Math.abs(inp.moveX) < 0.5;
    let target = (inp.sprint && inp.moveZ > 0 ? T.sprintSpeed : T.runSpeed) * (backwards ? T.backSpeed : 1);
    target *= Math.min(1, wl);

    // ---- slide start
    if (this.mode !== 'slide' && this.onGround && this.slideBuffer > 0 && this.slideCooldown <= 0 &&
        this.speed > T.slideMinSpeed) {
      this.startSlide();
    }

    // ---- jump (also jumps out of slides)
    if (this.jumpBuffer > 0 && this.coyote > 0 && (this.mode !== 'slide' || this.canStand())) {
      if (this.mode === 'slide') this.endSlide(true);
      this.doJump();
    }

    if (this.mode === 'slide') this.updateSlide(dt, inp, wx, wz, hasInput);
    else if (this.onGround) this.groundControl(dt, wx, wz, hasInput, target);
    else this.airControl(dt, wx, wz, hasInput, target);

    // ---- gravity
    if (this.mode !== 'slide' || !this.onGround) {
      let g = T.gravity;
      if (this.vy < 0) g *= T.fallGravityMul;
      else if (this.jumping && !inp.jumpHeld) g *= T.jumpCutMul;
      this.vy = Math.max(-T.terminalVelocity, this.vy - g * dt);
    } else {
      this.vy = -1; // keep pressed into the floor
    }

    const wasGround = this.onGround;
    const preVy = this.vy;
    this.integrate(dt);

    // ---- state transitions
    if (!wasGround && this.onGround) this.onLanded(-preVy);
    if (this.mode === 'slide') {
      if (!this.onGround && this.canStand()) this.endSlide(false);
    } else {
      this.mode = this.onGround ? 'ground' : 'air';
    }
  }

  private doJump(): void {
    this.vy = TUNING.jumpSpeed;
    this.onGround = false;
    this.jumping = true;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.mode = 'air';
    this.events.push({ type: 'jump' });
  }

  private onLanded(impact: number): void {
    // Landing friction: a hard landing costs speed, unless you roll straight into a slide.
    const rolled = this.slideBuffer > 0 && this.speed > TUNING.slideMinSpeed;
    if (!rolled && impact > 9) {
      const k = 1 - Math.min(0.3, (impact - 9) * 0.018);
      this.vx *= k; this.vz *= k;
    }
    this.events.push({ type: 'land', impact });
    if (rolled && this.slideCooldown <= 0) this.startSlide();
    else this.mode = 'ground';
  }

  private groundControl(dt: number, wx: number, wz: number, hasInput: boolean, target: number): void {
    const T = TUNING;
    if (!hasInput) {
      // brake smoothly to a stop
      const s = this.speed;
      if (s > 0) {
        const ns = Math.max(0, s - T.groundBrake * dt);
        const k = ns / s;
        this.vx *= k; this.vz *= k;
      }
      return;
    }
    // split velocity into the part along the wish direction and the sideways remainder
    const along = this.vx * wx + this.vz * wz;
    let sideX = this.vx - wx * along, sideZ = this.vz - wz * along;
    // sideways velocity is killed quickly (crisp direction changes)
    const sideLen = Math.hypot(sideX, sideZ);
    if (sideLen > 0) {
      const ns = Math.max(0, sideLen - T.groundBrake * 1.4 * dt);
      sideX *= ns / sideLen; sideZ *= ns / sideLen;
    }
    let newAlong = along;
    if (along < target) newAlong = Math.min(target, along + T.groundAccel * dt);
    else newAlong = Math.max(target, along - T.overspeedFriction * dt); // keep momentum, bleed slowly
    this.vx = wx * newAlong + sideX;
    this.vz = wz * newAlong + sideZ;
  }

  private airControl(dt: number, wx: number, wz: number, hasInput: boolean, target: number): void {
    if (!hasInput) return; // no air friction: momentum is conserved
    const T = TUNING;
    const before = this.speed;
    this.vx += wx * T.airAccel * dt;
    this.vz += wz * T.airAccel * dt;
    // steering may rotate the velocity, but never push it past what we had (or the sprint cap)
    const cap = Math.max(before, Math.min(target, T.sprintSpeed)) + T.airMaxBoost;
    const s = this.speed;
    if (s > cap) { const k = cap / s; this.vx *= k; this.vz *= k; }
  }

  // ------------------------------------------------------------------------------------------
  // Sliding
  // ------------------------------------------------------------------------------------------

  startSlide(): void {
    const T = TUNING;
    const s = this.speed;
    if (s < 0.01) return;
    this.slideDirX = this.vx / s;
    this.slideDirZ = this.vz / s;
    const ns = Math.min(T.slideMaxSpeed, Math.max(s, 8) * T.slideBoost);
    this.vx = this.slideDirX * ns;
    this.vz = this.slideDirZ * ns;
    this.height = T.slideHeight;
    this.mode = 'slide';
    this.slideBuffer = 0;
    this.events.push({ type: 'slideStart' });
  }

  endSlide(force: boolean): void {
    if (this.mode !== 'slide') return;
    if (!force && !this.canStand()) return;
    this.height = TUNING.standHeight;
    this.mode = this.onGround ? 'ground' : 'air';
    this.slideCooldown = 0.25;
    this.events.push({ type: 'slideEnd' });
  }

  private updateSlide(dt: number, inp: PlayerInput, wx: number, wz: number, hasInput: boolean): void {
    const T = TUNING;
    const headroom = this.canStand();
    let speed = this.speed;
    if (headroom || speed > T.slideEndSpeed) {
      // steer the slide direction a little toward the wish direction
      if (hasInput) {
        const cur = Math.atan2(this.slideDirX, -this.slideDirZ);
        const want = Math.atan2(wx, -wz);
        let diff = want - cur;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;
        const turn = Math.max(-T.slideSteerRate * dt, Math.min(T.slideSteerRate * dt, diff));
        this.slideDirX = Math.sin(cur + turn);
        this.slideDirZ = -Math.cos(cur + turn);
      }
      speed = Math.max(0, speed - T.slideFriction * dt);
      if (!headroom) speed = Math.max(speed, T.slideEndSpeed + 0.2); // never stall under a ceiling
      this.vx = this.slideDirX * speed;
      this.vz = this.slideDirZ * speed;
    } else if (hasInput) {
      // stuck low and slow: crawl out in whatever direction the player pushes
      this.vx = wx * T.crawlSpeed;
      this.vz = wz * T.crawlSpeed;
      this.slideDirX = wx; this.slideDirZ = wz;
    } else {
      this.vx = this.slideDirX * T.crawlSpeed;
      this.vz = this.slideDirZ * T.crawlSpeed;
    }
    // stand back up when slow enough or the key is released, and there is room
    if (headroom && (speed <= T.slideEndSpeed || !inp.slideHeld)) this.endSlide(false);
  }
}
