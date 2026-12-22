import type { CollisionWorld } from '../world/CollisionWorld';
import { MOVE } from './MovementConfig';
import { ParkourSystem, type ScriptedMove } from './ParkourSystem';
import { PlayerPhysics, type Body } from './PlayerPhysics';

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'scripted';

/** One fixed step worth of player intent. `*Pressed` flags are single-step edges. */
export interface InputFrame {
  moveX: number; // strafe, +1 = right
  moveZ: number; // +1 = forward
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  yaw: number;
}

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: number }
  | { type: 'wallRunEnd' }
  | { type: 'wallJump' }
  | { type: 'vault' }
  | { type: 'climb'; height: number }
  | { type: 'footstep'; sprint: boolean };

export type MoveHint = 'none' | 'vault' | 'climb';

const MAX_WALL_RUNS_PER_AIRTIME = 3;

function approach(value: number, target: number, maxDelta: number): number {
  if (value < target) return Math.min(target, value + maxDelta);
  return Math.max(target, value - maxDelta);
}

/**
 * The player state machine. Pure simulation: no rendering, no DOM, no audio.
 * Game feeds it fixed-step InputFrames and reads back position, state and events.
 */
export class PlayerController {
  readonly body: Body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, height: MOVE.standHeight };
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly events: PlayerEvent[] = [];

  state: MoveState = 'air';
  /** Body is at slide height (sliding, crouching, or stuck under something low). */
  ducked = false;
  /** Smoothed eye height above the feet. */
  eyeHeight: number = MOVE.eyeStand;
  /** Decaying vertical offset that hides the snap of stepping onto / off small ledges. */
  stepOffset = 0;
  /** Distance travelled on foot, drives head bob and footsteps. */
  stride = 0;
  /** +1 when the wall being run on is to the right of the direction of travel, -1 left, 0 none. */
  wallSide = 0;
  wallRunTime = 0;
  slideTime = 0;
  airTime = 0;
  hint: MoveHint = 'none';
  scripted: ScriptedMove | null = null;

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private vaultBuffer = 0;
  private canCutJump = false;
  private slideDirX = 0;
  private slideDirZ = -1;
  private slideSpeed = 0;
  private slideBoostTimer = 0;
  private wallNx = 0;
  private wallNz = 0;
  private wallDir = 1;
  private wallSpeed = 0;
  private wallCooldown = 0;
  private wallBlockedKey = '';
  private wallRunsThisAir = 0;
  private wallBackTime = 0;
  private strideMark = 0;
  private hintTick = 0;

  constructor(world: CollisionWorld) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.physics);
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.body.vx, this.body.vz);
  }

  get grounded(): boolean {
    return this.state === 'ground' || this.state === 'slide';
  }

  /** Places the player at a spawn point with all motion state cleared. */
  reset(x: number, y: number, z: number): void {
    const b = this.body;
    b.x = x;
    b.y = y;
    b.z = z;
    b.vx = b.vy = b.vz = 0;
    b.height = MOVE.standHeight;
    this.state = 'air';
    this.ducked = false;
    this.eyeHeight = MOVE.eyeStand;
    this.stepOffset = 0;
    this.stride = 0;
    this.strideMark = 0;
    this.wallSide = 0;
    this.wallRunTime = 0;
    this.slideTime = 0;
    this.airTime = 0;
    this.hint = 'none';
    this.scripted = null;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.vaultBuffer = 0;
    this.canCutJump = false;
    this.slideSpeed = 0;
    this.slideBoostTimer = 0;
    this.wallCooldown = 0;
    this.wallBlockedKey = '';
    this.wallRunsThisAir = 0;
    this.wallBackTime = 0;
    this.events.length = 0;
    const ground = this.physics.groundBelow(b, 0.6);
    if (ground !== null) {
      b.y = ground;
      this.state = 'ground';
    }
  }

  step(input: InputFrame, dt: number): void {
    if (input.jumpPressed) this.jumpBuffer = MOVE.jumpBuffer;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (input.slidePressed) this.slideBuffer = 0.22;
    else this.slideBuffer = Math.max(0, this.slideBuffer - dt);
    // E is buffered too: pressed a few strides early, the vault fires once in range.
    if (input.vaultPressed) this.vaultBuffer = MOVE.vaultBuffer;
    else this.vaultBuffer = Math.max(0, this.vaultBuffer - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.slideBoostTimer = Math.max(0, this.slideBoostTimer - dt);
    this.stepOffset *= Math.exp(-16 * dt);

    if (this.state === 'scripted') {
      this.stepScripted(dt);
    } else if (this.vaultBuffer > 0 && this.tryVault(input)) {
      this.stepScripted(dt);
    } else if (this.state === 'wallrun') {
      this.stepWallRun(input, dt);
    } else if (this.state === 'air') {
      this.stepAir(input, dt);
    } else {
      this.stepGround(input, dt);
    }

    if (this.state !== 'scripted' && this.physics.depenetrate(this.body)) {
      // Safety net only: swept movement should never leave us inside geometry.
      this.body.vy = Math.min(this.body.vy, 0);
    }

    this.updateEyeHeight(dt);
    this.updateHint(input);
  }

  // ---------------------------------------------------------------- ground

  private stepGround(input: InputFrame, dt: number): void {
    const b = this.body;
    this.airTime = 0;
    const fx = -Math.sin(input.yaw);
    const fz = -Math.cos(input.yaw);
    let wx = fx * input.moveZ - fz * input.moveX;
    let wz = fz * input.moveZ + fx * input.moveX;
    const wl = Math.hypot(wx, wz);
    const hasWish = wl > 0.01;
    if (hasWish) {
      wx /= wl;
      wz /= wl;
    }

    if (this.state === 'ground') {
      const speed = this.horizontalSpeed;
      const wantsSlide = this.slideBuffer > 0 && input.slideHeld;
      if (wantsSlide && !this.ducked && speed >= MOVE.slideMinSpeed) {
        this.startSlide();
      } else if (input.slideHeld && !this.ducked) {
        this.setDucked(true); // slow crouch
      } else if (this.ducked && !input.slideHeld) {
        this.setDucked(false); // stands up as soon as there is headroom
      }
    }

    if (this.state === 'slide') {
      this.slideTime += dt;
      if (hasWish) {
        // Allow gentle steering so a slide can be lined up with a gap.
        const cross = this.slideDirX * wz - this.slideDirZ * wx;
        const dot = this.slideDirX * wx + this.slideDirZ * wz;
        if (dot > -0.2) {
          const turn = Math.max(-1, Math.min(1, cross * 4)) * MOVE.slideSteer * dt;
          const c = Math.cos(turn);
          const s = Math.sin(turn);
          const nx = this.slideDirX * c - this.slideDirZ * s;
          const nz = this.slideDirX * s + this.slideDirZ * c;
          this.slideDirX = nx;
          this.slideDirZ = nz;
        }
      }
      this.slideSpeed = Math.max(0, this.slideSpeed - MOVE.slideFriction * dt);
      b.vx = this.slideDirX * this.slideSpeed;
      b.vz = this.slideDirZ * this.slideSpeed;
      const released = !input.slideHeld && this.slideTime >= MOVE.slideMinTime;
      if (this.slideSpeed < MOVE.slideEndSpeed || released) this.endSlide();
    } else {
      const sprinting = input.sprint && input.moveZ > 0 && !this.ducked;
      const target = this.ducked ? MOVE.crouchSpeed : sprinting ? MOVE.sprintSpeed : MOVE.walkSpeed;
      if (hasWish) {
        const along = Math.max(0, b.vx * wx + b.vz * wz);
        let goal: number;
        if (along > target) {
          // Carrying extra momentum (slide exit, wall jump, landing): bleed it off slowly.
          goal = Math.max(target, along - MOVE.coastDecel * dt);
        } else if (along >= MOVE.walkSpeed * 0.97 && target > MOVE.walkSpeed) {
          goal = Math.min(target, along + MOVE.sprintAccel * dt); // sprint build-up
        } else {
          goal = Math.min(target, Math.max(MOVE.walkSpeed, along)); // snappy up to a run
        }
        const dvx = wx * goal - b.vx;
        const dvz = wz * goal - b.vz;
        const dl = Math.hypot(dvx, dvz);
        const maxDelta = MOVE.groundAccel * dt;
        if (dl <= maxDelta) {
          b.vx = wx * goal;
          b.vz = wz * goal;
        } else {
          b.vx += (dvx / dl) * maxDelta;
          b.vz += (dvz / dl) * maxDelta;
        }
      } else {
        const speed = this.horizontalSpeed;
        if (speed > 0) {
          const next = Math.max(0, speed - MOVE.brakeDecel * dt);
          b.vx *= next / speed;
          b.vz *= next / speed;
        }
      }
    }

    // Jump (also out of a slide or crouch, when there is room to stand).
    if (this.jumpBuffer > 0) {
      const lowProfile = this.ducked || this.state === 'slide';
      if (!lowProfile || this.physics.canOccupy(b.x, b.y, b.z, MOVE.standHeight)) {
        if (this.state === 'slide') this.events.push({ type: 'slideEnd' });
        this.setDucked(false);
        this.doJump();
        this.integrateAir(input, dt, false);
        return;
      }
    }

    b.vy = 0;
    const preVx = b.vx;
    const preVz = b.vz;
    const res = this.physics.moveHorizontal(b, b.vx * dt, b.vz * dt, true);
    if (res.stepped > 0) this.stepOffset -= res.stepped;
    if (res.hitX) b.vx = 0;
    if (res.hitZ) b.vz = 0;
    if (this.state === 'slide' && (res.hitX || res.hitZ)) {
      this.slideSpeed = this.horizontalSpeed;
      if (this.slideSpeed > 0.5) {
        this.slideDirX = b.vx / this.slideSpeed;
        this.slideDirZ = b.vz / this.slideSpeed;
      }
    }

    const ground = this.physics.groundBelow(b, MOVE.stepHeight);
    if (ground !== null) {
      if (ground < b.y - 1e-4) this.stepOffset += b.y - ground;
      b.y = ground;
      this.advanceStride(dt, input.sprint);
    } else {
      // Ran off an edge: keep momentum and grant a short grace window to still jump.
      if (this.state === 'slide') {
        this.events.push({ type: 'slideEnd' });
        this.setDucked(false);
      }
      this.state = 'air';
      this.coyote = MOVE.coyoteTime;
      this.canCutJump = false;
      // Keep the run-off velocity even if a parapet corner clipped one axis this step.
      if (!res.hitX) b.vx = preVx;
      if (!res.hitZ) b.vz = preVz;
    }
  }

  private advanceStride(dt: number, sprintHeld: boolean): void {
    if (this.state !== 'ground') return;
    const speed = this.horizontalSpeed;
    if (speed < 0.6) return;
    this.stride += speed * dt;
    const fast = speed > MOVE.walkSpeed + 0.8;
    const length = this.ducked ? 1.3 : fast ? 2.45 : 1.85;
    if (this.stride - this.strideMark >= length) {
      this.strideMark = this.stride;
      this.events.push({ type: 'footstep', sprint: fast && sprintHeld });
    }
  }

  private startSlide(): void {
    const b = this.body;
    const speed = this.horizontalSpeed;
    this.state = 'slide';
    this.setDucked(true);
    this.slideTime = 0;
    this.slideBuffer = 0;
    this.slideDirX = b.vx / speed;
    this.slideDirZ = b.vz / speed;
    let boosted = speed;
    if (this.slideBoostTimer <= 0 && speed < MOVE.slideBoostCap) {
      boosted = Math.min(MOVE.slideBoostCap, speed + MOVE.slideBoost);
    }
    this.slideBoostTimer = MOVE.slideBoostCooldown;
    this.slideSpeed = boosted;
    b.vx = this.slideDirX * boosted;
    b.vz = this.slideDirZ * boosted;
    this.events.push({ type: 'slideStart' });
  }

  private endSlide(): void {
    this.state = 'ground';
    this.events.push({ type: 'slideEnd' });
    // Stay low if something is overhead; the ground step stands us up when it clears.
    this.setDucked(false);
  }

  /** Changes body height. Standing up only succeeds when there is headroom. */
  private setDucked(ducked: boolean): boolean {
    const b = this.body;
    if (ducked) {
      this.ducked = true;
      b.height = MOVE.slideHeight;
      return true;
    }
    if (!this.ducked) return true;
    if (this.physics.canOccupy(b.x, b.y, b.z, MOVE.standHeight)) {
      this.ducked = false;
      b.height = MOVE.standHeight;
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------------- air

  private doJump(): void {
    const b = this.body;
    b.vy = MOVE.jumpSpeed;
    this.state = 'air';
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.canCutJump = true;
    this.airTime = 0;
    this.events.push({ type: 'jump' });
  }

  private stepAir(input: InputFrame, dt: number): void {
    if (this.jumpBuffer > 0 && this.coyote > 0 && this.setDucked(false)) {
      this.doJump();
    }
    this.coyote = Math.max(0, this.coyote - dt);
    this.integrateAir(input, dt, true);
  }

  private integrateAir(input: InputFrame, dt: number, allowParkour: boolean): void {
    const b = this.body;
    this.airTime += dt;
    if (this.ducked && !input.slideHeld) this.setDucked(false);

    // Gravity: heavier on the way down, and much heavier if the jump key was let go early.
    let g: number = MOVE.gravity;
    if (b.vy < 0) g *= MOVE.fallGravityScale;
    else if (this.canCutJump && !input.jumpHeld) g *= MOVE.lowJumpGravityScale;
    b.vy = Math.max(-MOVE.terminalSpeed, b.vy - g * dt);

    // Limited air control: steer and brake, but never accelerate past the takeoff speed.
    const fx = -Math.sin(input.yaw);
    const fz = -Math.cos(input.yaw);
    let wx = fx * input.moveZ - fz * input.moveX;
    let wz = fz * input.moveZ + fx * input.moveX;
    const wl = Math.hypot(wx, wz);
    if (wl > 0.01) {
      wx /= wl;
      wz /= wl;
      const before = this.horizontalSpeed;
      b.vx += wx * MOVE.airAccel * dt;
      b.vz += wz * MOVE.airAccel * dt;
      const after = this.horizontalSpeed;
      const cap = Math.max(before, MOVE.airBaseSpeed);
      if (after > cap) {
        b.vx *= cap / after;
        b.vz *= cap / after;
      }
    }

    const preVx = b.vx;
    const preVz = b.vz;
    const preVy = b.vy;
    const res = this.physics.moveHorizontal(b, b.vx * dt, b.vz * dt, false);
    if (res.hitX) b.vx = 0;
    if (res.hitZ) b.vz = 0;

    const vres = this.physics.moveVertical(b, b.vy * dt);
    if (vres.ceiling) b.vy = Math.min(0, b.vy);
    if (vres.ground) {
      this.land(input, -preVy);
      return;
    }
    if (!allowParkour) return;

    // Ledge recovery: blocked by something whose top is within reach -> pull up onto it.
    if (res.hitX || res.hitZ) {
      const preSpeed = Math.hypot(preVx, preVz);
      if (res.hitX && this.tryMantle(Math.sign(preVx), 0, wx, wz, preSpeed)) return;
      if (res.hitZ && this.tryMantle(0, Math.sign(preVz), wx, wz, preSpeed)) return;
    }

    this.tryStartWallRun(input, preVx, preVz);
  }

  private land(input: InputFrame, impact: number): void {
    const b = this.body;
    b.vy = 0;
    this.state = 'ground';
    this.coyote = 0;
    this.canCutJump = false;
    this.wallBlockedKey = '';
    this.wallRunsThisAir = 0;
    this.wallSide = 0;
    // Controlled landing friction: only genuinely hard landings cost speed.
    if (impact > 15) {
      const keep = Math.max(0.55, 1 - (impact - 15) * 0.035);
      b.vx *= keep;
      b.vz *= keep;
    }
    this.events.push({ type: 'land', impact });
    this.strideMark = this.stride;
    // Holding slide through a landing rolls the momentum straight into a slide.
    if (input.slideHeld && this.horizontalSpeed >= MOVE.slideMinSpeed) {
      this.startSlide();
    }
    this.airTime = 0;
  }

  private tryMantle(dx: number, dz: number, wishX: number, wishZ: number, speed: number): boolean {
    if (dx === 0 && dz === 0) return false;
    const b = this.body;
    // Only when the player is pushing toward the ledge (or flying into it).
    const pushing = wishX * dx + wishZ * dz > 0.25;
    const flying = b.vx * dx + b.vz * dz > 1 || speed > 3;
    if (!pushing && !flying) return false;
    const ledge = this.parkour.findLedge(b, dx, dz, MOVE.mantleReach, 0.02, MOVE.climbMaxHeightAir);
    if (!ledge) return false;
    const move = this.parkour.planClimb(b, dx, dz, ledge, speed);
    if (!move) return false;
    this.beginScripted(move);
    return true;
  }

  // -------------------------------------------------------------- wall run

  private tryStartWallRun(input: InputFrame, preVx: number, preVz: number): void {
    if (this.wallCooldown > 0 || input.moveZ <= 0 || input.slideHeld) return;
    if (this.wallRunsThisAir >= MAX_WALL_RUNS_PER_AIRTIME) return;
    const b = this.body;
    const speed = Math.hypot(preVx, preVz);
    if (speed < MOVE.wallRunMinSpeed) return;
    const contact = this.parkour.findWall(b, MOVE.wallRunReach);
    if (!contact) return;
    // Must be moving along the wall, not away from it and not straight into it.
    const tx = -contact.nz;
    const tz = contact.nx;
    const along = preVx * tx + preVz * tz;
    if (Math.abs(along) < MOVE.wallRunMinSpeed * 0.85) return;
    if (preVx * contact.nx + preVz * contact.nz > 1.5) return;
    const dir = along > 0 ? 1 : -1;
    const fx = -Math.sin(input.yaw);
    const fz = -Math.cos(input.yaw);
    if ((fx * tx + fz * tz) * dir < 0.2) return; // must be facing along the run
    const key = this.wallKey(contact.nx, contact.nz, contact.collider);
    if (key === this.wallBlockedKey) return;
    if (this.physics.groundBelow(b, 0.7) !== null) return; // too low: just land instead

    this.state = 'wallrun';
    this.wallNx = contact.nx;
    this.wallNz = contact.nz;
    this.wallDir = dir;
    this.wallSpeed = Math.max(Math.abs(along), speed * 0.92);
    this.wallRunTime = 0;
    this.wallBackTime = 0;
    this.wallRunsThisAir++;
    this.wallBlockedKey = key;
    this.jumpBuffer = 0;
    this.canCutJump = false;
    this.wallSide = Math.sign(contact.nx * tz * dir - contact.nz * tx * dir);
    // Catch the fall and give a small lift so the run starts level.
    b.vy = Math.max(-2.5, Math.min(3.2, b.vy));
    if (b.vy < 1.6) b.vy = Math.min(1.6, b.vy + 3);
    this.snapToWall(contact.gap);
    this.events.push({ type: 'wallRunStart', side: this.wallSide });
  }

  /** Walls are identified by their plane so adjacent segments count as the same wall. */
  private wallKey(nx: number, nz: number, c: { minX: number; maxX: number; minZ: number; maxZ: number }): string {
    const plane = nx > 0 ? c.maxX : nx < 0 ? c.minX : nz > 0 ? c.maxZ : c.minZ;
    return `${nx},${nz},${Math.round(plane * 10)}`;
  }

  private snapToWall(gap: number): void {
    const b = this.body;
    const shift = gap - 0.02;
    if (Math.abs(shift) < 1e-4) return;
    const nx = b.x - this.wallNx * shift;
    const nz = b.z - this.wallNz * shift;
    if (this.physics.canOccupy(nx, b.y, nz, b.height)) {
      b.x = nx;
      b.z = nz;
    }
  }

  private stepWallRun(input: InputFrame, dt: number): void {
    const b = this.body;
    this.wallRunTime += dt;
    this.airTime += dt;
    const tx = -this.wallNz * this.wallDir;
    const tz = this.wallNx * this.wallDir;

    if (input.jumpPressed && this.wallRunTime > 0.06) {
      this.wallJump(tx, tz);
      this.integrateAir(input, dt, false);
      return;
    }

    const contact = this.parkour.findWall(b, MOVE.wallRunReach + 0.2, this.wallNx, this.wallNz);
    this.wallBackTime = input.moveZ <= 0 ? this.wallBackTime + dt : 0;
    const letGo = this.wallBackTime > 0.12 || input.slidePressed;
    if (!contact || this.wallRunTime >= MOVE.wallRunMaxTime || letGo) {
      this.endWallRun(1.4);
      this.integrateAir(input, dt, false);
      return;
    }
    this.snapToWall(contact.gap);

    // Speed along the wall eases toward the wall-run speed; excess momentum decays gently.
    this.wallSpeed = approach(this.wallSpeed, MOVE.wallRunSpeed, (this.wallSpeed > MOVE.wallRunSpeed ? 2 : MOVE.wallRunAccel) * dt);
    b.vx = tx * this.wallSpeed;
    b.vz = tz * this.wallSpeed;

    // Reduced gravity that ramps back up as the run fades, so runs always end.
    const g = MOVE.wallRunGravity + Math.max(0, this.wallRunTime - MOVE.wallRunFadeStart) * MOVE.wallRunLateGravity;
    b.vy = Math.max(-10, b.vy - g * dt);

    const res = this.physics.moveHorizontal(b, b.vx * dt, b.vz * dt, false);
    const vres = this.physics.moveVertical(b, b.vy * dt);
    if (vres.ceiling) b.vy = Math.min(0, b.vy);
    if (vres.ground) {
      this.events.push({ type: 'wallRunEnd' });
      this.land(input, -b.vy);
      return;
    }
    if (res.hitX || res.hitZ) {
      // Something blocks the run: pull up onto it if possible, otherwise drop off the wall.
      const speed = this.wallSpeed;
      this.endWallRun(0.6);
      this.tryMantle(Math.sign(tx), Math.sign(tz), tx, tz, speed);
      return;
    }

    this.stride += this.wallSpeed * dt;
    if (this.stride - this.strideMark >= 2.1) {
      this.strideMark = this.stride;
      this.events.push({ type: 'footstep', sprint: true });
    }
  }

  private endWallRun(push: number): void {
    const b = this.body;
    this.state = 'air';
    this.wallSide = 0;
    this.wallCooldown = MOVE.wallRunCooldown;
    this.coyote = 0;
    b.vx += this.wallNx * push;
    b.vz += this.wallNz * push;
    this.events.push({ type: 'wallRunEnd' });
  }

  private wallJump(tx: number, tz: number): void {
    const b = this.body;
    const along = Math.max(this.wallSpeed, 8.5);
    b.vx = tx * along + this.wallNx * MOVE.wallJumpPush;
    b.vz = tz * along + this.wallNz * MOVE.wallJumpPush;
    b.vy = MOVE.wallJumpUp;
    this.state = 'air';
    this.wallSide = 0;
    this.wallCooldown = MOVE.wallRunCooldown;
    this.canCutJump = false;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.events.push({ type: 'wallRunEnd' });
    this.events.push({ type: 'wallJump' });
  }

  // ---------------------------------------------------------- vault / climb

  private planFromLook(input: InputFrame, reach?: number): ScriptedMove | null {
    const b = this.body;
    const fx = -Math.sin(input.yaw);
    const fz = -Math.cos(input.yaw);
    const onGround = this.grounded;
    const ledge = this.parkour.findLedge(
      b,
      fx,
      fz,
      reach ?? MOVE.vaultReach + this.horizontalSpeed * MOVE.vaultReachPerSpeed,
      onGround ? MOVE.climbMinHeight : 0.05,
      onGround ? MOVE.climbMaxHeightGround : MOVE.climbMaxHeightAir,
    );
    if (!ledge) return null;
    const speed = Math.max(0, b.vx * fx + b.vz * fz);
    return (
      (onGround ? this.parkour.planVault(b, fx, fz, ledge, speed) : null) ??
      this.parkour.planClimb(b, fx, fz, ledge, speed)
    );
  }

  private tryVault(input: InputFrame): boolean {
    if (this.state === 'wallrun') return false;
    const move = this.planFromLook(input);
    if (!move) return false;
    if (this.state === 'slide') this.events.push({ type: 'slideEnd' });
    this.vaultBuffer = 0;
    this.beginScripted(move);
    return true;
  }

  private beginScripted(move: ScriptedMove): void {
    if (this.state === 'wallrun') this.events.push({ type: 'wallRunEnd' });
    this.scripted = move;
    this.state = 'scripted';
    this.wallSide = 0;
    this.ducked = false;
    this.body.height = MOVE.standHeight;
    this.body.vy = 0;
    this.events.push(move.kind === 'vault' ? { type: 'vault' } : { type: 'climb', height: move.ey - move.sy });
  }

  /** Plays a pre-validated vault or climb. Start and end positions were collision checked. */
  private stepScripted(dt: number): void {
    const move = this.scripted;
    const b = this.body;
    if (!move) {
      this.state = 'air';
      return;
    }
    move.t = Math.min(move.duration, move.t + dt);
    const p = move.t / move.duration;
    if (move.kind === 'vault') {
      const arc = Math.pow(Math.sin(Math.PI * p), 0.6);
      b.x = move.sx + (move.ex - move.sx) * p;
      b.z = move.sz + (move.ez - move.sz) * p;
      b.y = move.sy + (move.peakY - move.sy) * arc;
    } else {
      const up = Math.min(1, p / 0.62);
      const fwd = Math.max(0, Math.min(1, (p - 0.38) / 0.62));
      const upEase = 1 - (1 - up) * (1 - up);
      const fwdEase = fwd * fwd * (3 - 2 * fwd);
      b.y = move.sy + (move.ey - move.sy) * upEase;
      b.x = move.sx + (move.ex - move.sx) * fwdEase;
      b.z = move.sz + (move.ez - move.sz) * fwdEase;
    }
    b.vx = move.dirX * move.exitSpeed;
    b.vz = move.dirZ * move.exitSpeed;
    b.vy = 0;
    if (p < 1) return;

    b.x = move.ex;
    b.y = move.ey;
    b.z = move.ez;
    this.scripted = null;
    if (move.exitDucked) {
      this.ducked = true;
      b.height = MOVE.slideHeight;
    }
    const ground = this.physics.groundBelow(b, 0.12);
    if (ground !== null) {
      b.y = ground;
      this.state = 'ground';
      this.wallBlockedKey = '';
      this.wallRunsThisAir = 0;
      this.strideMark = this.stride;
    } else {
      this.state = 'air';
      this.coyote = MOVE.coyoteTime;
      this.canCutJump = false;
    }
  }

  // ---------------------------------------------------------------- camera

  private updateEyeHeight(dt: number): void {
    let target: number = MOVE.eyeStand;
    if (this.state === 'scripted' && this.scripted) {
      target = this.scripted.kind === 'vault' ? 1.18 : 1.3;
    } else if (this.ducked) {
      target = MOVE.eyeSlide;
    }
    const rate = target < this.eyeHeight ? 15 : 9;
    this.eyeHeight += (target - this.eyeHeight) * (1 - Math.exp(-rate * dt));
  }

  /** Cheap, throttled check that drives the contextual "E" prompt. */
  private updateHint(input: InputFrame): void {
    if (++this.hintTick % 8 !== 0) return;
    if (this.state !== 'ground') {
      this.hint = 'none';
      return;
    }
    const move = this.planFromLook(input, MOVE.hintReach);
    // Never suggest a vault that would carry the runner off the roof.
    const safe = move !== null && this.physics.world.groundBelow(move.ex, move.ey + 0.05, move.ez, MOVE.radius, 2.6) !== null;
    this.hint = move && safe ? move.kind : 'none';
  }
}
