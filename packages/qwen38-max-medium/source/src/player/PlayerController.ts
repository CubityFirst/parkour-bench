import * as THREE from 'three';
import { CollisionWorld, Collider } from '../world/CollisionWorld';
import { Input } from './Input';
import { PHYS, accelerate, clamp, damp, easeInOut, easeOutCubic } from './PlayerPhysics';

/**
 * Momentum-based first-person parkour controller.
 *
 * Modes: ground / air / slide / wallrun, plus scripted `vault` and `ledge`
 * (mantle) states that temporarily take over the body for a smooth move.
 */

export type PlayerMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'ledge';

export interface PlayerEvents {
  onJump?: () => void;
  onLand?: (impact: number) => void;
  onSlideStart?: () => void;
  onSlideEnd?: () => void;
  onVault?: () => void;
  onWallRunStart?: (side: number) => void;
  onWallRunEnd?: () => void;
  onLedge?: () => void;
}

interface Script {
  type: 'vault' | 'ledge';
  t: number;
  dur: number;
  startY: number;
  topY: number;
  startPos: THREE.Vector3;
  fwd: THREE.Vector3;
  exclude: Set<number>;
}

export class PlayerController {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  mode: PlayerMode = 'ground';
  height: number = PHYS.standHeight;
  grounded = false;
  /** Horizontal speed (m/s), updated every step. */
  speed = 0;
  /** Camera yaw, fed in by the camera rig before each update. */
  yaw = 0;
  /** -1 wall on left, +1 wall on right (while wall running). */
  wallSide = 0;
  events: PlayerEvents = {};

  private coyote = 0;
  private wallCool = 0;
  private ledgeCool = 0;
  private wallRunTime = 0;
  private wallDir = new THREE.Vector3(0, 0, 1);
  private script: Script | null = null;

  private readonly fwdTmp = new THREE.Vector3();
  private readonly boxMin = new THREE.Vector3();
  private readonly boxMax = new THREE.Vector3();
  private readonly probeTmp = new THREE.Vector3();
  private readonly scratch: Collider[] = [];

  constructor(
    private readonly world: CollisionWorld,
    private readonly input: Input
  ) {}

  get forward(): THREE.Vector3 {
    return this.fwdTmp.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  get isSliding(): boolean {
    return this.mode === 'slide';
  }

  respawn(p: THREE.Vector3, yaw: number): void {
    this.pos.copy(p);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.mode = 'ground';
    this.height = PHYS.standHeight;
    this.grounded = true;
    this.coyote = 0;
    this.wallCool = 0;
    this.ledgeCool = 0;
    this.wallRunTime = 0;
    this.script = null;
    this.speed = 0;
  }

  update(dt: number, now: number): void {
    const slideDown = this.input.isSlideDown();
    // press timestamps survive gaps between fixed steps (short taps included)
    const slideEdge = this.input.slidePressAt >= 0 && now - this.input.slidePressAt <= 0.2;
    const vaultEdge = this.input.vaultPressAt >= 0 && now - this.input.vaultPressAt <= 0.2;

    this.coyote = this.grounded ? PHYS.coyoteTime : Math.max(0, this.coyote - dt);
    this.wallCool = Math.max(0, this.wallCool - dt);
    this.ledgeCool = Math.max(0, this.ledgeCool - dt);

    // Scripted moves (vault / mantle) own the body until finished.
    if (this.script) {
      this.updateScript(dt);
      return;
    }

    const fwd = this.forward.clone();
    const wish = this.wishWorld();

    // ---- jump (buffered; from ground/coyote or off a wall) ----
    const buffered = this.input.jumpPressAt >= 0 && now - this.input.jumpPressAt <= PHYS.jumpBuffer;
    if (buffered) {
      if (this.mode === 'wallrun') {
        this.doWallJump();
        this.input.jumpPressAt = -1;
      } else if (this.grounded || this.coyote > 0) {
        this.doJump();
        this.input.jumpPressAt = -1;
      }
    }

    // ---- slide entry ----
    if (slideEdge && this.grounded && this.mode !== 'slide' && this.speed > PHYS.slideMinSpeed) {
      this.height = PHYS.slideHeight;
      this.mode = 'slide';
      this.input.slidePressAt = -1;
      this.events.onSlideStart?.();
    }

    // ---- vault (E) ----
    if (vaultEdge && this.speed > PHYS.vaultMinSpeed && (this.mode === 'ground' || this.mode === 'air' || this.mode === 'slide')) {
      this.tryVault(fwd);
    }

    // ---- per-mode velocity integration ----
    switch (this.mode) {
      case 'ground':
        this.integrateGround(wish, dt);
        break;
      case 'air':
        this.integrateAir(wish, dt);
        this.tryWallRunEnter();
        break;
      case 'slide':
        this.integrateSlide(wish, dt, slideDown);
        break;
      case 'wallrun':
        this.integrateWallRun(dt);
        break;
      default:
        break;
    }

    // variable jump height: release Space early to cut the rise
    if (this.vel.y > PHYS.jumpCutVel && !this.input.isDown('Space') && this.mode === 'air') {
      this.vel.y = PHYS.jumpCutVel;
    }

    this.moveAndCollide(dt, slideDown);
    if (this.mode === 'air' && !this.grounded) this.tryLedge();
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.vel.y = Math.max(this.vel.y, PHYS.maxFallSpeed);
  }

  // ------------------------------------------------------------------ input

  /** Wish direction in world space from WASD + yaw. */
  private wishWorld(): { x: number; z: number } {
    const a = this.input.axis();
    if (a.x === 0 && a.y === 0) return { x: 0, z: 0 };
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = -fz;
    const rz = fx;
    return { x: fx * a.y + rx * a.x, z: fz * a.y + rz * a.x };
  }

  // ------------------------------------------------------------- integration

  private integrateGround(wish: { x: number; z: number }, dt: number): void {
    const sprint = this.input.isSprintDown();
    const cap = sprint ? PHYS.sprintSpeed : PHYS.walkSpeed;
    if (wish.x !== 0 || wish.z !== 0) {
      const along = this.vel.x * wish.x + this.vel.z * wish.z;
      const len = Math.hypot(wish.x, wish.z);
      // bleed off momentum above the current cap (e.g. released Shift)
      if (along / len > cap) {
        const f = Math.exp(-4 * dt);
        this.vel.x *= f;
        this.vel.z *= f;
      }
      accelerate(this.vel, wish.x, wish.z, cap, PHYS.groundAccel, dt);
    } else {
      const f = Math.exp(-10 * dt);
      this.vel.x *= f;
      this.vel.z *= f;
    }
    this.vel.y -= PHYS.gravity * dt;
  }

  private integrateAir(wish: { x: number; z: number }, dt: number): void {
    const sprint = this.input.isSprintDown();
    const base = sprint ? PHYS.sprintSpeed : PHYS.walkSpeed;
    if (wish.x !== 0 || wish.z !== 0) {
      // cap at least the current speed so steering never kills momentum
      const cap = Math.max(base, this.speed);
      accelerate(this.vel, wish.x, wish.z, cap, PHYS.airAccel, dt);
      const limit = cap * 1.12;
      const s = Math.hypot(this.vel.x, this.vel.z);
      if (s > limit) {
        this.vel.x *= limit / s;
        this.vel.z *= limit / s;
      }
    }
    this.vel.y -= PHYS.gravity * dt;
  }

  private integrateSlide(wish: { x: number; z: number }, dt: number, slideDown: boolean): void {
    // steering only redirects existing momentum, never adds speed
    if (wish.x !== 0 || wish.z !== 0) {
      accelerate(this.vel, wish.x, wish.z, Math.max(this.speed, 0.1), PHYS.slideSteer, dt);
    }
    const s = Math.hypot(this.vel.x, this.vel.z);
    const next = Math.max(0, s - PHYS.slideFriction * dt);
    if (s > 1e-6) {
      this.vel.x *= next / s;
      this.vel.z *= next / s;
    }
    this.vel.y -= PHYS.gravity * dt;

    // stand back up when the key is released (or we crawl to a stop) and there is headroom
    const headroom = this.world.headroomClear(this.pos, PHYS.halfX, PHYS.halfZ, this.pos.y, this.pos.y + PHYS.standHeight + 0.05);
    if (headroom && ((!slideDown && this.speed > 1.5) || this.speed < 3)) {
      this.height = PHYS.standHeight;
      this.mode = this.grounded ? 'ground' : 'air';
      this.events.onSlideEnd?.();
    }
  }

  private integrateWallRun(dt: number): void {
    this.wallRunTime += dt;
    const wall = this.world.findWall(this.pos, PHYS.halfX, PHYS.halfZ, this.wallDir, this.wallSide === -1 ? -1 : 1);
    if (!wall || this.wallRunTime > PHYS.wallRunMaxTime || this.speed < 5) {
      this.mode = 'air';
      this.wallCool = PHYS.wallRunCooldown;
      this.events.onWallRunEnd?.();
      this.vel.y -= PHYS.gravity * dt;
      return;
    }
    // stick to the wall surface
    const gap = PHYS.wallGap;
    if (wall.axis === 'x') {
      const target = wall.side < 0 ? wall.face + gap + PHYS.halfX : wall.face - gap - PHYS.halfX;
      this.pos.x = damp(this.pos.x, target, 18, dt);
    } else {
      const target = wall.side < 0 ? wall.face + gap + PHYS.halfZ : wall.face - gap - PHYS.halfZ;
      this.pos.z = damp(this.pos.z, target, 18, dt);
    }
    const runSpeed = Math.max(this.speed - PHYS.wallRunDecay * dt, PHYS.wallRunMinSpeed);
    this.vel.x = wall.dir.x * runSpeed;
    this.vel.z = wall.dir.z * runSpeed;
    this.vel.y -= PHYS.gravity * PHYS.wallRunGravityScale * dt;
    this.vel.y = Math.max(this.vel.y, PHYS.wallRunFallClamp);
  }

  private tryWallRunEnter(): void {
    if (this.wallCool > 0 || this.grounded) return;
    if (this.speed < PHYS.wallRunMinSpeed || this.vel.y > 3) return;
    const horiz = this.probeTmp.set(this.vel.x, 0, this.vel.z);
    if (horiz.lengthSq() < 1e-6) return;
    horiz.normalize();
    for (const side of [-1, 1] as const) {
      const wall = this.world.findWall(this.pos, PHYS.halfX, PHYS.halfZ, horiz, side);
      if (!wall) continue;
      this.mode = 'wallrun';
      this.wallSide = side;
      this.wallDir.copy(wall.dir);
      this.wallRunTime = 0;
      // fixed lift keeps the run height predictable against the wall surface
      this.vel.y = PHYS.wallRunEntryLift;
      this.events.onWallRunStart?.(side);
      return;
    }
  }

  // ------------------------------------------------------------------ moves

  private doJump(): void {
    if (this.mode === 'slide') {
      const headroom = this.world.headroomClear(this.pos, PHYS.halfX, PHYS.halfZ, this.pos.y, this.pos.y + PHYS.standHeight + 0.05);
      if (headroom) {
        this.height = PHYS.standHeight;
        this.events.onSlideEnd?.();
      }
    }
    this.mode = 'air';
    this.grounded = false;
    this.coyote = 0;
    this.vel.y = PHYS.jumpVel;
    this.events.onJump?.();
  }

  private doWallJump(): void {
    const awayX = this.wallSide < 0 ? 1 : -1;
    const speed = Math.max(this.speed * 0.85, PHYS.wallRunMinSpeed);
    this.vel.x = this.wallDir.x * speed + awayX * PHYS.wallJumpSide * (this.wallDir.z !== 0 ? 1 : 0);
    this.vel.z = this.wallDir.z * speed + awayX * PHYS.wallJumpSide * (this.wallDir.x !== 0 ? 1 : 0);
    this.vel.y = PHYS.jumpVel * 0.95;
    this.mode = 'air';
    this.grounded = false;
    this.wallCool = PHYS.wallRunCooldown;
    this.events.onWallRunEnd?.();
    this.events.onJump?.();
  }

  /** Vault: detect a low obstacle ahead and script a smooth hop over it. */
  private tryVault(fwd: THREE.Vector3): void {
    const c = this.probeTmp.set(this.pos.x + fwd.x * 0.55, 0, this.pos.z + fwd.z * 0.55);
    this.boxMin.set(c.x - 0.5, this.pos.y + 0.45, c.z - 0.5);
    this.boxMax.set(c.x + 0.5, this.pos.y + 1.55, c.z + 0.5);
    const hits = this.world.collect(this.boxMin, this.boxMax, this.scratch);

    let best: Collider | null = null;
    let bestScore = Infinity;
    for (const h of hits) {
      const top = h.max.y - this.pos.y;
      if (top < PHYS.vaultMinHeight || top > PHYS.vaultMaxHeight) continue;
      if (h.min.y > this.pos.y + 0.55) continue; // floating object, not standable
      const depth = Math.abs(fwd.x) > Math.abs(fwd.z) ? h.max.x - h.min.x : h.max.z - h.min.z;
      if (depth > PHYS.vaultMaxDepth) continue;
      const d = Math.hypot(h.min.x - this.pos.x, h.min.z - this.pos.z);
      if (d < bestScore) {
        bestScore = d;
        best = h;
      }
    }
    if (!best) return;

    const topY = best.max.y;
    // landing spot above the obstacle must have headroom
    this.probeTmp.set(this.pos.x + fwd.x * 0.9, 0, this.pos.z + fwd.z * 0.9);
    if (!this.world.headroomClear(this.probeTmp, PHYS.halfX, PHYS.halfZ, topY + 0.15, topY + 1.9)) return;

    this.script = {
      type: 'vault',
      t: 0,
      dur: PHYS.vaultTime,
      startY: this.pos.y,
      topY,
      startPos: this.pos.clone(),
      fwd: fwd.clone(),
      exclude: new Set([best.id])
    };
    const push = Math.max(this.speed, 6.8);
    this.vel.set(fwd.x * push, 0, fwd.z * push);
    this.mode = 'vault';
    this.grounded = false;
    this.input.vaultPressAt = -1;
    this.events.onVault?.();
  }

  /** Ledge recovery: falling right below a reachable edge -> mantle up. */
  tryLedge(): void {
    if (this.script || this.mode !== 'air' || this.ledgeCool > 0) return;
    if (this.vel.y > -1.5) return;
    const fwd = this.forward.clone();
    if (this.vel.x * fwd.x + this.vel.z * fwd.z < 1) return;

    this.probeTmp.set(this.pos.x + fwd.x * 0.4, 0, this.pos.z + fwd.z * 0.4);
    this.boxMin.set(this.probeTmp.x - 0.3, this.pos.y + 0.15, this.probeTmp.z - 0.3);
    this.boxMax.set(this.probeTmp.x + 0.3, this.pos.y + 1.5, this.probeTmp.z + 0.3);
    const hits = this.world.collect(this.boxMin, this.boxMax, this.scratch);

    let best: Collider | null = null;
    for (const h of hits) {
      const top = h.max.y - this.pos.y;
      if (top < PHYS.ledgeMinHeight || top > PHYS.ledgeMaxHeight) continue;
      if (!best || h.max.y > best.max.y) best = h;
    }
    if (!best) return;

    const topY = best.max.y;
    this.probeTmp.set(this.pos.x + fwd.x * 0.5, 0, this.pos.z + fwd.z * 0.5);
    if (!this.world.headroomClear(this.probeTmp, PHYS.halfX, PHYS.halfZ, topY + 0.2, topY + 1.9)) return;

    this.script = {
      type: 'ledge',
      t: 0,
      dur: PHYS.ledgeTime,
      startY: this.pos.y,
      topY,
      startPos: this.pos.clone(),
      fwd,
      exclude: new Set()
    };
    this.vel.set(0, 0, 0);
    this.mode = 'ledge';
    this.events.onLedge?.();
  }

  private updateScript(dt: number): void {
    const s = this.script;
    if (!s) return;
    s.t += dt;
    const k = clamp(s.t / s.dur, 0, 1);

    if (s.type === 'vault') {
      const rise = easeOutCubic(clamp(k / 0.55, 0, 1));
      this.pos.y = s.startY + (s.topY + 0.12 - s.startY) * rise;
      this.world.moveAxis(this.pos, PHYS.halfX, PHYS.halfZ, this.height, 'x', this.vel.x * dt, s.exclude);
      this.world.moveAxis(this.pos, PHYS.halfX, PHYS.halfZ, this.height, 'z', this.vel.z * dt, s.exclude);
      if (k >= 1) {
        if (this.pos.y < s.topY + 0.02 && this.stillOver(s)) this.pos.y = s.topY + 0.02;
        this.vel.y = Math.min(this.vel.y, -1);
        this.script = null;
        this.mode = 'air';
      }
    } else {
      if (k < 0.35) {
        this.vel.set(0, 0, 0);
      } else {
        const m = easeInOut(clamp((k - 0.35) / 0.65, 0, 1));
        this.pos.y = s.startY + (s.topY + 0.06 - s.startY) * m;
        this.pos.x = s.startPos.x + s.fwd.x * 0.55 * m;
        this.pos.z = s.startPos.z + s.fwd.z * 0.55 * m;
      }
      if (k >= 1) {
        this.script = null;
        this.vel.set(s.fwd.x * 2.4, 0, s.fwd.z * 2.4);
        this.mode = 'ground';
        this.ledgeCool = PHYS.ledgeCooldown;
      }
    }

    this.grounded = false;
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.vel.y = Math.max(this.vel.y, PHYS.maxFallSpeed);
  }

  private stillOver(s: Script): boolean {
    this.boxMin.set(this.pos.x - PHYS.halfX, s.topY - 0.4, this.pos.z - PHYS.halfZ);
    this.boxMax.set(this.pos.x + PHYS.halfX, s.topY + 0.2, this.pos.z + PHYS.halfZ);
    return this.world.overlaps(this.boxMin, this.boxMax) !== null;
  }

  // --------------------------------------------------------------- collision

  private moveAndCollide(dt: number, slideHeld: boolean): void {
    const wasGrounded = this.grounded;
    const wasSliding = this.mode === 'slide';
    const fallSpeed = -this.vel.y;

    this.world.moveAxis(this.pos, PHYS.halfX, PHYS.halfZ, this.height, 'x', this.vel.x * dt);
    this.world.moveAxis(this.pos, PHYS.halfX, PHYS.halfZ, this.height, 'z', this.vel.z * dt);
    const hitY = this.world.moveAxis(this.pos, PHYS.halfX, PHYS.halfZ, this.height, 'y', this.vel.y * dt);

    if (hitY.hit && this.vel.y <= 0) {
      this.vel.y = 0;
      this.grounded = true;
      if (!wasGrounded) {
        this.events.onLand?.(fallSpeed);
        if (this.mode === 'air' || this.mode === 'wallrun') {
          if (this.mode === 'wallrun') this.events.onWallRunEnd?.();
          if (slideHeld && this.speed > PHYS.slideMinSpeed) {
            this.height = PHYS.slideHeight;
            this.mode = 'slide';
            if (!wasSliding) this.events.onSlideStart?.();
          } else {
            this.mode = 'ground';
          }
        }
      }
    } else if (hitY.hit && this.vel.y > 0) {
      this.vel.y = 0;
    }

    if (!hitY.hit) {
      this.grounded = this.vel.y <= 0.001 && this.world.groundProbe(this.pos, PHYS.halfX, PHYS.halfZ, 0.12);
    }

    if (!this.grounded && (this.mode === 'ground' || this.mode === 'slide')) {
      this.mode = 'air';
      if (wasSliding) this.events.onSlideEnd?.();
    }
  }
}
