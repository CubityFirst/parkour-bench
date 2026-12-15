import { InputManager } from '../input/InputManager';
import { clamp, easeOutCubic, lerp, smoothstep } from '../utils/math';
import { Collider, CollisionWorld } from '../world/CollisionWorld';
import { MantlePlan, ParkourSystem, VaultPlan } from './ParkourSystem';
import {
  BodyState,
  PLAYER_RADIUS,
  PlayerPhysics,
  SLIDE_HEIGHT,
  STAND_HEIGHT,
} from './PlayerPhysics';
import { SpawnPoint } from '../world/Level';

export const MOVE = {
  walkSpeed: 5.8,
  sprintSpeed: 9.9,
  groundAccel: 56,
  groundFriction: 9.2,
  momentumDecay: 0.28,
  lateralGrip: 9.5,
  airAccel: 15,
  airSpeedCap: 10.4,
  airWishWalk: 6.0,
  airWishSprint: 9.9,
  gravity: 24,
  lowJumpGravityMult: 1.85,
  terminalSpeed: 42,
  jumpVelocity: 8.5,
  jumpBufferTime: 0.14,
  coyoteTime: 0.12,

  slideMinSpeed: 4.4,
  slideBoost: 1.7,
  slideMaxSpeed: 12.3,
  slideDrag: 0.62,
  slideLinear: 0.55,
  slideMaxTime: 1.02,
  slideExitSpeed: 4.0,
  slideSteerRate: 1.05,
  slideCooldown: 0.22,

  wallRunMinSpeed: 5.0,
  wallRunAlongMin: 4.5,
  wallRunMaxTime: 1.45,
  wallRunGravity: 3.2,
  wallRunSpeed: 9.9,
  wallRunMaxSpeed: 12.4,
  wallRunMaxFall: 4.5,
  wallRunReach: 0.95,
  wallRunCooldown: 0.38,
  wallJumpUp: 8.25,
  wallJumpAway: 5.4,
  wallJumpAlongMin: 6.2,
  wallJumpAlongMax: 9.6,
  wallJumpCooldown: 0.42,
} as const;

export type MoveMode = 'normal' | 'slide' | 'wallrun' | 'vault' | 'mantle';

export type PlayerEvent =
  | { type: 'jump'; fromSlide: boolean }
  | { type: 'land'; impact: number }
  | { type: 'step'; speed: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'vaultStart' }
  | { type: 'vaultEnd' }
  | { type: 'mantleStart' }
  | { type: 'mantleEnd' }
  | { type: 'wallRunStart'; side: number }
  | { type: 'wallJump' }
  | { type: 'wallRunEnd' }
  | { type: 'bonk' };

interface WallRunState {
  collider: Collider;
  /** Normal pointing away from the wall into the playable side. */
  nx: number;
  nz: number;
  /** Direction of travel along the wall (unit vector). */
  tx: number;
  tz: number;
  /** -1 when the wall is on the player's left, +1 when on the right. */
  side: number;
  contactX: number;
  contactZ: number;
  timer: number;
}

interface WallCandidate {
  collider: Collider;
  nx: number;
  nz: number;
  tx: number;
  tz: number;
  side: number;
  contactX: number;
  contactZ: number;
  gap: number;
}

/**
 * First-person parkour character controller.
 * Owns momentum, jumping, sliding, wall-running, vaulting and ledge mantling.
 */
export class PlayerController {
  readonly body: BodyState;
  readonly events: PlayerEvent[] = [];
  topSpeed = 0;

  sliding = false;
  crouchLocked = false;
  slideTimer = 0;
  slideCooldown = 0;

  wallRunCooldown = 0;
  wallRunLockedId: string | null = null;
  wallRunSide = 0;

  vaultCandidate: VaultPlan | null = null;
  vaultPlan: VaultPlan | null = null;
  mantlePlan: MantlePlan | null = null;
  actionTimer = 0;

  jumpBuffer = 0;
  coyote = 0;
  airTime = 0;
  stepTimer = 0.12;
  sprintingNow = false;

  private wallrun: WallRunState | null = null;

  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
    private readonly parkour: ParkourSystem,
  ) {
    this.body = physics.createBody(0, 44, 14);
  }

  get speed(): number {
    return Math.hypot(this.body.vx, this.body.vz);
  }

  get motionState(): MoveMode {
    if (this.vaultPlan) return 'vault';
    if (this.mantlePlan) return 'mantle';
    if (this.wallrun) return 'wallrun';
    if (this.sliding) return 'slide';
    return 'normal';
  }

  get isWallRunning(): boolean {
    return this.wallrun !== null;
  }

  get wallRunTimer(): number {
    return this.wallrun ? this.wallrun.timer : 0;
  }

  get actionProgress(): number {
    const plan = this.vaultPlan ?? this.mantlePlan;
    if (!plan) return 0;
    return clamp(this.actionTimer / plan.duration, 0, 1);
  }

  get actionPlan(): VaultPlan | MantlePlan | null {
    return this.vaultPlan ?? this.mantlePlan;
  }

  get wallrunNormalX(): number {
    return this.wallrun ? this.wallrun.nx : 0;
  }

  /** Teleport-free reset used on run start / respawn. */
  reset(spawn: SpawnPoint): void {
    const b = this.body;
    b.x = spawn.x;
    b.y = spawn.y;
    b.z = spawn.z;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    b.height = STAND_HEIGHT;
    b.grounded = true;
    b.groundCollider = null;
    this.sliding = false;
    this.crouchLocked = false;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.wallRunCooldown = 0;
    this.wallRunLockedId = null;
    this.wallRunSide = 0;
    this.wallrun = null;
    this.vaultCandidate = null;
    this.vaultPlan = null;
    this.mantlePlan = null;
    this.actionTimer = 0;
    this.jumpBuffer = 0;
    this.coyote = MOVE.coyoteTime;
    this.airTime = 0;
    this.stepTimer = 0.12;
    this.sprintingNow = false;
    this.events.length = 0;
    this.topSpeed = 0;
  }

  resetTopSpeed(): void {
    this.topSpeed = 0;
  }

  /** Advance one fixed physics tick. */
  step(dt: number, input: InputManager, yaw: number): void {
    this.events.length = 0;
    const b = this.body;

    // Timers.
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);

    // One-shot action edges.
    if (input.consumePress('Space')) this.jumpBuffer = MOVE.jumpBufferTime;
    const slidePressed =
      input.consumePress('ControlLeft') || input.consumePress('ControlRight') || input.consumePress('KeyC');
    const vaultPressed = input.consumePress('KeyE');

    // Wish direction in world space from camera yaw.
    const fwd = input.forwardAxis;
    const right = input.rightAxis;
    const hasWish = fwd !== 0 || right !== 0;
    let wishX = 0;
    let wishZ = 0;
    if (hasWish) {
      const invLen = 1 / Math.hypot(fwd, right);
      const f = fwd * invLen;
      const r = right * invLen;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      wishX = -sinY * f + cosY * r;
      wishZ = -cosY * f - sinY * r;
    }
    const sprinting = input.sprinting;
    this.sprintingNow = sprinting && b.grounded && !this.sliding;

    // Scripted moves take over the body completely.
    if (this.vaultPlan) {
      this.updateVault(dt);
      return;
    }
    if (this.mantlePlan) {
      this.updateMantle(dt);
      return;
    }

    // ------------------------------------------------------------------
    // Wall running
    // ------------------------------------------------------------------
    if (this.wallrun) {
      const w = this.wallrun;
      w.timer += dt;
      let stillOnWall = true;
      const c = w.collider;
      if (w.nx !== 0) {
        if (b.z < c.minZ - 0.14 || b.z > c.maxZ + 0.14) stillOnWall = false;
      } else if (b.x < c.minX - 0.14 || b.x > c.maxX + 0.14) {
        stillOnWall = false;
      }

      if (this.jumpBuffer > 0 && w.timer > 0.045 && stillOnWall) {
        this.wallJump();
        // Fall through into the normal air-movement branch below.
      } else if (!stillOnWall || b.grounded || w.timer >= MOVE.wallRunMaxTime) {
        this.endWallRun(false);
        // Fall through into normal movement this tick.
      } else {
        // Ease onto the wall plane (never snap) and keep speed along the travel direction.
        const pull = 1 - Math.exp(-17 * dt);
        if (w.nx !== 0) b.x += (w.contactX - b.x) * pull;
        else b.z += (w.contactZ - b.z) * pull;
        const along = b.vx * w.tx + b.vz * w.tz;
        const wallSpeed = clamp(Math.max(along, MOVE.wallRunSpeed), 0, MOVE.wallRunMaxSpeed);
        b.vx = w.tx * wallSpeed;
        b.vz = w.tz * wallSpeed;
        b.vy = Math.max(b.vy - MOVE.wallRunGravity * dt, -MOVE.wallRunMaxFall);

        this.physics.moveHorizontal(b, b.vx * dt, b.vz * dt);
        const vres = this.physics.moveVertical(b, b.vy * dt, false);
        if (vres.landed) {
          this.wallRunLockedId = null;
          this.wallRunCooldown = 0;
          const impact = vres.landingSpeed;
          if (impact > 0.8) this.events.push({ type: 'land', impact });
          this.events.push({ type: 'wallRunEnd' });
          this.wallrun = null;
          this.wallRunSide = 0;
          this.coyote = MOVE.coyoteTime;
          this.airTime = 0;
          this.stepTimer = Math.min(this.stepTimer, 0.08);
        } else if (vres.hitCeiling) {
          this.endWallRun(false);
          this.events.push({ type: 'bonk' });
        } else {
          this.airTime += dt;
          this.coyote = 0;
        }
        this.vaultCandidate = null;
        this.updateTopSpeed();
        return;
      }
    }

    const wasGrounded = b.grounded;

    // ------------------------------------------------------------------
    // Vault (E) — clear a low barrier directly ahead
    // ------------------------------------------------------------------
    if (vaultPressed && !this.sliding && b.grounded && !this.wallrun) {
      const plan = this.parkour.findVault(b, yaw);
      if (plan) {
        this.startVault(plan);
        return;
      }
    }

    // ------------------------------------------------------------------
    // Slide start
    // ------------------------------------------------------------------
    if (slidePressed && !this.sliding && b.grounded && this.slideCooldown <= 0) {
      const sp = Math.hypot(b.vx, b.vz);
      if (sp >= MOVE.slideMinSpeed) this.startSlide(sp);
    }

    // ------------------------------------------------------------------
    // Sliding update
    // ------------------------------------------------------------------
    let slideControlsBody = false;
    if (this.sliding) {
      if (this.crouchLocked) {
        // Waiting for headroom. Once clear, pop back up.
        if (this.canStand()) this.endSlide();
      }
      if (this.sliding && !this.crouchLocked) {
        slideControlsBody = true;
        this.slideTimer += dt;
        let sp = Math.hypot(b.vx, b.vz);
        if (sp > 0.001) {
          if (b.grounded) {
            // Slide friction + gentle steering while preserving momentum.
            sp = Math.max(0, sp - (MOVE.slideLinear + MOVE.slideDrag * sp) * dt);
            let dirX = b.vx / Math.hypot(b.vx, b.vz);
            let dirZ = b.vz / Math.hypot(b.vx, b.vz);
            if (hasWish) {
              const curAng = Math.atan2(dirX, dirZ);
              const wishAng = Math.atan2(wishX, wishZ);
              let delta = wishAng - curAng;
              while (delta > Math.PI) delta -= Math.PI * 2;
              while (delta < -Math.PI) delta += Math.PI * 2;
              // Do not let a backward input whip the slide around; still allow carving.
              delta = clamp(delta, -Math.PI * 0.55, Math.PI * 0.55);
              const turn = clamp(delta, -MOVE.slideSteerRate * dt, MOVE.slideSteerRate * dt);
              const ang = curAng + turn;
              dirX = Math.sin(ang);
              dirZ = Math.cos(ang);
            }
            b.vx = dirX * sp;
            b.vz = dirZ * sp;
          }
        }
        const shouldEnd =
          this.slideTimer >= MOVE.slideMaxTime || (b.grounded && sp < MOVE.slideExitSpeed && this.slideTimer > 0.12);
        if (shouldEnd) {
          if (this.canStand()) {
            this.endSlide();
            slideControlsBody = false;
          } else {
            // Still beneath a low duct: crouch along until there is headroom.
            this.crouchLocked = true;
            slideControlsBody = false;
          }
        }
      }
    }
    if (this.sliding && this.crouchLocked && this.canStand()) {
      this.endSlide();
    }

    // ------------------------------------------------------------------
    // Jump (ground / coyote / out of slide)
    // ------------------------------------------------------------------
    if (this.jumpBuffer > 0 && (b.grounded || this.coyote > 0)) {
      if (this.sliding) {
        if (this.canStand()) {
          this.endSlide();
          slideControlsBody = false;
          this.doJump(true);
        }
      } else {
        this.doJump(false);
      }
    }

    // ------------------------------------------------------------------
    // Normal ground / air movement
    // ------------------------------------------------------------------
    if (!slideControlsBody) {
      const lowCrouch = this.sliding && this.crouchLocked;
      const maxSpeed = lowCrouch
        ? MOVE.walkSpeed * 0.86
        : sprinting
          ? MOVE.sprintSpeed
          : MOVE.walkSpeed;

      if (b.grounded) {
        if (hasWish) {
          const along = b.vx * wishX + b.vz * wishZ;
          // Bleed sideways slip quickly so turns feel crisp.
          let latX = b.vx - wishX * along;
          let latZ = b.vz - wishZ * along;
          const latK = Math.exp(-MOVE.lateralGrip * dt);
          latX *= latK;
          latZ *= latK;

          let newAlong = along;
          if (along < maxSpeed) {
            newAlong = Math.min(maxSpeed, along + MOVE.groundAccel * dt);
          } else {
            // Keep momentum earned from slides, vaults and wall kicks.
            newAlong = along * Math.exp(-MOVE.momentumDecay * dt);
          }
          b.vx = wishX * newAlong + latX;
          b.vz = wishZ * newAlong + latZ;
        } else {
          const fr = Math.exp(-MOVE.groundFriction * dt);
          b.vx *= fr;
          b.vz *= fr;
          if (Math.hypot(b.vx, b.vz) < 0.04) {
            b.vx = 0;
            b.vz = 0;
          }
        }
      } else if (hasWish) {
        // Limited air steering: nudge toward the wish direction, capped overall speed.
        const sp = Math.hypot(b.vx, b.vz);
        if (sp < MOVE.airSpeedCap) {
          const wishSpeed = sprinting ? MOVE.airWishSprint : MOVE.airWishWalk;
          const along = b.vx * wishX + b.vz * wishZ;
          const allowed = Math.max(0, wishSpeed - along);
          const add = Math.min(allowed, MOVE.airAccel * dt);
          if (add > 0) {
            let nvx = b.vx + wishX * add;
            let nvz = b.vz + wishZ * add;
            const nsp = Math.hypot(nvx, nvz);
            if (nsp > MOVE.airSpeedCap) {
              const scale = MOVE.airSpeedCap / nsp;
              nvx *= scale;
              nvz *= scale;
            }
            b.vx = nvx;
            b.vz = nvz;
          }
        }
      }
      if (lowCrouch) b.height = SLIDE_HEIGHT;
      else if (!this.sliding) b.height = STAND_HEIGHT;
    }

    // ------------------------------------------------------------------
    // Gravity
    // ------------------------------------------------------------------
    if (!b.grounded) {
      const risingCut = !input.jumpHeld && b.vy > 0.4;
      const g = MOVE.gravity * (risingCut ? MOVE.lowJumpGravityMult : 1);
      b.vy = Math.max(b.vy - g * dt, -MOVE.terminalSpeed);
    } else {
      // Small downward push keeps floor contact stable without adding upward velocity.
      b.vy = Math.max(b.vy - MOVE.gravity * dt, -2.5);
    }

    // ------------------------------------------------------------------
    // Integrate with collisions
    // ------------------------------------------------------------------
    this.physics.moveHorizontal(b, b.vx * dt, b.vz * dt);
    const vres = this.physics.moveVertical(b, b.vy * dt, wasGrounded);

    if (vres.landed) {
      if (!wasGrounded) {
        const impact = vres.landingSpeed;
        if (impact > 0.8) {
          this.events.push({ type: 'land', impact });
          this.stepTimer = Math.min(this.stepTimer, 0.08);
        }
      }
      // Landing resets the wall-run exploit lock.
      this.wallRunLockedId = null;
      this.coyote = MOVE.coyoteTime;
      this.airTime = 0;
      if (slideControlsBody) b.height = SLIDE_HEIGHT;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
      this.airTime += dt;
    }
    if (vres.hitCeiling) {
      this.events.push({ type: 'bonk' });
    }

    // ------------------------------------------------------------------
    // Auto wall-run attach (airborne, fast, beside a marked red wall)
    // ------------------------------------------------------------------
    if (!b.grounded && !this.wallrun && this.wallRunCooldown <= 0 && this.airTime > 0.008) {
      const cand = this.findWallCandidate(yaw);
      if (cand) {
        if (this.sliding) this.endSlide();
        this.startWallRun(cand);
      }
    }

    // ------------------------------------------------------------------
    // Ledge recovery (mantle) when falling just short of a rooftop
    // ------------------------------------------------------------------
    if (!b.grounded && !this.wallrun && !this.sliding && b.vy <= 1.15 && this.airTime > 0.07) {
      let dirX = hasWish ? wishX : b.vx;
      let dirZ = hasWish ? wishZ : b.vz;
      if (Math.hypot(dirX, dirZ) < 0.1) {
        dirX = -Math.sin(yaw);
        dirZ = -Math.cos(yaw);
      }
      const plan = this.parkour.findMantle(b, dirX, dirZ);
      if (plan) this.startMantle(plan);
    }

    // ------------------------------------------------------------------
    // Footsteps
    // ------------------------------------------------------------------
    if (b.grounded && !this.sliding && !this.wallrun) {
      const sp = Math.hypot(b.vx, b.vz);
      if (sp > 1.2) {
        this.stepTimer -= dt * (sp / 5.8);
        if (this.stepTimer <= 0) {
          this.events.push({ type: 'step', speed: sp });
          this.stepTimer = sprinting ? 0.3 : 0.36;
        }
      } else {
        this.stepTimer = Math.min(this.stepTimer, 0.1);
      }
    } else if (!this.sliding) {
      this.stepTimer = Math.min(this.stepTimer, 0.14);
    }

    // Vault prompt/candidate for the HUD and for the next E press.
    this.vaultCandidate =
      b.grounded && !this.sliding && !this.wallrun && !this.vaultPlan && !this.mantlePlan
        ? this.parkour.findVault(b, yaw)
        : null;

    this.updateTopSpeed();
  }

  private updateTopSpeed(): void {
    const sp = Math.hypot(this.body.vx, this.body.vz);
    if (sp > this.topSpeed) this.topSpeed = sp;
  }

  /* ------------------------------------------------------------------ */
  /* Actions                                                             */
  /* ------------------------------------------------------------------ */

  private doJump(fromSlide: boolean): void {
    const b = this.body;
    b.grounded = false;
    b.groundCollider = null;
    b.vy = MOVE.jumpVelocity;
    b.height = STAND_HEIGHT;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.airTime = 0;
    this.sprintingNow = false;
    if (fromSlide) {
      // Slide-jumps keep every bit of momentum and get a tiny forward snap.
      const sp = Math.hypot(b.vx, b.vz);
      if (sp > 0.1) {
        const boosted = Math.min(11.9, sp * 1.04 + 0.25);
        b.vx *= boosted / sp;
        b.vz *= boosted / sp;
      }
    }
    this.events.push({ type: 'jump', fromSlide });
  }

  private startSlide(speed: number): void {
    const b = this.body;
    this.sliding = true;
    this.crouchLocked = false;
    this.slideTimer = 0;
    b.height = SLIDE_HEIGHT;
    const boosted = Math.min(MOVE.slideMaxSpeed, speed + MOVE.slideBoost);
    const scale = boosted / Math.max(0.001, speed);
    b.vx *= scale;
    b.vz *= scale;
    this.events.push({ type: 'slideStart' });
  }

  private endSlide(): void {
    if (!this.sliding) return;
    this.sliding = false;
    this.crouchLocked = false;
    this.slideCooldown = MOVE.slideCooldown;
    this.body.height = STAND_HEIGHT;
    this.events.push({ type: 'slideEnd' });
  }

  private canStand(): boolean {
    return !this.physics.blockedAt(this.body.x, this.body.y, this.body.z, this.body.radius, STAND_HEIGHT);
  }

  private findWallCandidate(yaw: number): WallCandidate | null {
    const b = this.body;
    const r = b.radius;
    const reach = r + MOVE.wallRunReach;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const horizSpeed = Math.hypot(b.vx, b.vz);
    if (horizSpeed < MOVE.wallRunMinSpeed) return null;

    let best: WallCandidate | null = null;
    for (const c of this.world.boxes) {
      if (!c.wallRun) continue;
      if (this.wallRunLockedId === c.id) continue; // one run per wall until landing
      if (!(b.y < c.maxY - 0.45 && b.y + b.height > c.minY + 0.5)) continue;

      const consider = (nx: number, nz: number, gap: number): void => {
        let tx = 0;
        let tz = 0;
        if (nx !== 0) {
          if (Math.abs(b.vz) < MOVE.wallRunAlongMin) return;
          tz = Math.sign(b.vz);
          if (tz * b.vz < 0) return;
        } else {
          if (Math.abs(b.vx) < MOVE.wallRunAlongMin) return;
          tx = Math.sign(b.vx);
        }
        if (Math.abs(b.vx) + Math.abs(b.vz) < MOVE.wallRunMinSpeed) return;

        const sideRaw = -(nx * rightX + nz * rightZ);
        const side = sideRaw >= 0 ? 1 : -1;
        const contactX = nx < 0 ? c.minX - (r + 0.014) : nx > 0 ? c.maxX + (r + 0.014) : b.x;
        const contactZ = nz < 0 ? c.minZ - (r + 0.014) : nz > 0 ? c.maxZ + (r + 0.014) : b.z;
        if (!best || gap < best.gap) {
          best = { collider: c, nx, nz, tx, tz, side, contactX, contactZ, gap };
        }
      };

      // Faces perpendicular to X (wall runs along Z; the route's wall-run fins).
      if (b.z > c.minZ - 0.1 && b.z < c.maxZ + 0.1) {
        if (b.x < c.minX && c.minX - b.x <= reach) consider(-1, 0, c.minX - b.x);
        else if (b.x > c.maxX && b.x - c.maxX <= reach) consider(1, 0, b.x - c.maxX);
      }
      // Faces perpendicular to Z (general support for wall-run walls along X).
      if (b.x > c.minX - 0.1 && b.x < c.maxX + 0.1) {
        if (b.z < c.minZ && c.minZ - b.z <= reach) consider(0, -1, c.minZ - b.z);
        else if (b.z > c.maxZ && b.z - c.maxZ <= reach) consider(0, 1, b.z - c.maxZ);
      }
    }
    return best;
  }

  private startWallRun(c: WallCandidate): void {
    const b = this.body;
    this.sliding = false;
    this.crouchLocked = false;
    b.height = STAND_HEIGHT;
    this.wallrun = {
      collider: c.collider,
      nx: c.nx,
      nz: c.nz,
      tx: c.tx,
      tz: c.tz,
      side: c.side,
      contactX: c.contactX,
      contactZ: c.contactZ,
      timer: 0,
    };
    this.wallRunLockedId = c.collider.id;
    this.wallRunSide = c.side;
    const along = b.vx * c.tx + b.vz * c.tz;
    const speed = clamp(Math.max(along, MOVE.wallRunSpeed), 0, MOVE.wallRunMaxSpeed);
    b.vx = c.tx * speed;
    b.vz = c.tz * speed;
    // Convert a tall vertical jump into a controlled, shoulder-height run.
    if (b.vy < 0.55) b.vy = 0.65;
    else if (b.vy > 2.0) b.vy = 2.0;
    b.grounded = false;
    b.groundCollider = null;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.slideCooldown = Math.max(this.slideCooldown, 0.1);
    this.events.push({ type: 'wallRunStart', side: c.side });
  }

  private wallJump(): void {
    const w = this.wallrun;
    if (!w) return;
    const b = this.body;
    const along = clamp(this.speed * 0.92, MOVE.wallJumpAlongMin, MOVE.wallJumpAlongMax);
    b.vx = w.tx * along + w.nx * MOVE.wallJumpAway;
    b.vz = w.tz * along + w.nz * MOVE.wallJumpAway;
    // Clamp overall horizontal speed so repeated wall kicks feel strong but controlled.
    const hs = Math.hypot(b.vx, b.vz);
    if (hs > 12.2) {
      b.vx *= 12.2 / hs;
      b.vz *= 12.2 / hs;
    }
    b.vy = MOVE.wallJumpUp;
    b.grounded = false;
    b.groundCollider = null;
    b.height = STAND_HEIGHT;
    this.wallrun = null;
    this.wallRunSide = 0;
    this.wallRunCooldown = MOVE.wallJumpCooldown;
    this.wallRunLockedId = w.collider.id;
    this.coyote = 0;
    this.airTime = 0;
    this.jumpBuffer = 0;
    this.events.push({ type: 'wallJump' });
  }

  private endWallRun(touchedGround: boolean): void {
    const w = this.wallrun;
    if (!w) return;
    this.wallrun = null;
    this.wallRunSide = 0;
    if (touchedGround) {
      this.wallRunCooldown = 0;
      this.wallRunLockedId = null;
    } else {
      this.wallRunCooldown = MOVE.wallRunCooldown;
      this.wallRunLockedId = w.collider.id;
    }
    this.events.push({ type: 'wallRunEnd' });
  }

  private startMantle(plan: MantlePlan): void {
    const b = this.body;
    this.sliding = false;
    this.crouchLocked = false;
    b.height = STAND_HEIGHT;
    this.mantlePlan = plan;
    this.actionTimer = 0;
    this.jumpBuffer = 0;
    this.vaultCandidate = null;
    b.grounded = false;
    b.groundCollider = null;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    this.events.push({ type: 'mantleStart' });
  }

  private updateMantle(dt: number): void {
    const plan = this.mantlePlan;
    if (!plan) return;
    const b = this.body;
    this.jumpBuffer = 0;
    this.actionTimer += dt;
    const t = clamp(this.actionTimer / plan.duration, 0, 1);
    // Lift first, then push over the lip.
    const lift = easeOutCubic(clamp(t / 0.72, 0, 1));
    const push = smoothstep(clamp((t - 0.2) / 0.8, 0, 1));
    b.x = lerp(plan.startX, plan.endX, push);
    b.z = lerp(plan.startZ, plan.endZ, push);
    b.y = lerp(plan.startY, plan.endY, lift);
    b.vx = ((plan.endX - plan.startX) / plan.duration) * 0.85;
    b.vy = (plan.endY - plan.startY) / plan.duration * (1 - t);
    b.vz = ((plan.endZ - plan.startZ) / plan.duration) * 0.85;
    b.height = STAND_HEIGHT;
    b.grounded = false;

    if (t >= 1) {
      b.x = plan.endX;
      b.y = plan.endY;
      b.z = plan.endZ;
      b.vx = plan.dirX * plan.exitSpeed;
      b.vz = plan.dirZ * plan.exitSpeed;
      b.vy = 0;
      b.height = STAND_HEIGHT;
      b.grounded = true;
      b.groundCollider = plan.collider;
      this.mantlePlan = null;
      this.actionTimer = 0;
      this.wallRunLockedId = null;
      this.wallRunCooldown = 0;
      this.coyote = MOVE.coyoteTime;
      this.airTime = 0;
      this.stepTimer = Math.min(this.stepTimer, 0.12);
      this.events.push({ type: 'mantleEnd' });
      this.vaultCandidate = this.parkour.findVault(b, plan.exitYaw);
      this.updateTopSpeed();
    }
  }

  private startVault(plan: VaultPlan): void {
    const b = this.body;
    this.sliding = false;
    this.crouchLocked = false;
    b.height = STAND_HEIGHT;
    this.vaultPlan = plan;
    this.actionTimer = 0;
    this.jumpBuffer = 0;
    this.vaultCandidate = null;
    b.grounded = false;
    b.groundCollider = null;
    b.vy = 0;
    this.events.push({ type: 'vaultStart' });
  }

  private updateVault(dt: number): void {
    const plan = this.vaultPlan;
    if (!plan) return;
    const b = this.body;
    this.jumpBuffer = 0;
    this.actionTimer += dt;
    const t = clamp(this.actionTimer / plan.duration, 0, 1);

    b.x = lerp(plan.startX, plan.endX, t);
    b.z = lerp(plan.startZ, plan.endZ, t);
    if (t < plan.t1) {
      b.y = lerp(plan.startY, plan.clearanceY, smoothstep(t / Math.max(0.0001, plan.t1)));
    } else if (t < plan.t2) {
      const mid = (t - plan.t1) / Math.max(0.0001, plan.t2 - plan.t1);
      b.y = plan.clearanceY + Math.sin(mid * Math.PI) * 0.04;
    } else {
      b.y = lerp(plan.clearanceY, plan.endY, smoothstep((t - plan.t2) / Math.max(0.0001, 1 - plan.t2)));
    }
    b.vx = (plan.endX - plan.startX) / plan.duration;
    b.vz = (plan.endZ - plan.startZ) / plan.duration;
    b.vy = 0;
    b.height = STAND_HEIGHT;
    b.grounded = false;

    if (t >= 1) {
      b.x = plan.endX;
      b.y = plan.endY;
      b.z = plan.endZ;
      b.vx = plan.dirX * plan.exitSpeed;
      b.vz = plan.dirZ * plan.exitSpeed;
      b.vy = 0;
      b.height = STAND_HEIGHT;
      b.grounded = true;
      b.groundCollider = null;
      this.vaultPlan = null;
      this.actionTimer = 0;
      this.coyote = MOVE.coyoteTime;
      this.airTime = 0;
      this.slideCooldown = Math.max(this.slideCooldown, 0.08);
      this.stepTimer = Math.min(this.stepTimer, 0.12);
      this.wallRunLockedId = null;
      this.events.push({ type: 'vaultEnd' });
      this.vaultCandidate = this.parkour.findVault(b, Math.atan2(-plan.dirX, -plan.dirZ));
      this.updateTopSpeed();
    }
  }
}

export { STAND_HEIGHT, SLIDE_HEIGHT, PLAYER_RADIUS };
