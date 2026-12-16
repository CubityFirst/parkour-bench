import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem, VaultPlan } from './ParkourSystem';
import { MoveState, PHYS } from './PlayerPhysics';

export interface InputFrame {
  /** Normalised local move intent, x = strafe right, y = forward. */
  moveX: number;
  moveY: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

export interface PlayerEvents {
  jump(): void;
  land(impact: number): void;
  step(): void;
  slideStart(): void;
  slideEnd(): void;
  wallRunStart(): void;
  wallRunEnd(): void;
  vault(): void;
  mantle(): void;
  fell(): void;
}

const wish = new THREE.Vector3();
const fwd = new THREE.Vector3();
const right = new THREE.Vector3();
const horiz = new THREE.Vector3();

/**
 * Momentum-based first person controller.
 * `pos` is the centre of the player's feet; the AABB extends upwards from it.
 * Movement is integrated axis-by-axis against the static collision world at
 * a fixed timestep, which keeps floors and walls solid at any frame rate.
 */
export class PlayerController {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  yaw = Math.PI; // facing +Z at spawn
  pitch = 0;
  state: MoveState = 'ground';
  onGround = true;
  height: number = PHYS.standHeight;

  /** Camera-facing helpers derived from yaw. */
  facing = new THREE.Vector3(0, 0, 1);
  rightDir = new THREE.Vector3(-1, 0, 0);

  wallNormal = new THREE.Vector3();
  wallTangent = new THREE.Vector3();
  wallSide = 0;
  wallRunTime = 0;
  slideTime = 0;
  speed = 0;
  /** Distance accumulated for footstep cadence. */
  private stepDist = 0;
  private coyote = 0;
  private jumpBuffer = 0;
  private jumpHeldLast = false;
  private wallCooldown = 0;
  private anim: { plan: VaultPlan; t: number } | null = null;
  private landImpact = 0;

  constructor(
    private world: CollisionWorld,
    private parkour: ParkourSystem,
    private events: PlayerEvents,
  ) {}

  get eyeHeight(): number {
    return this.height === PHYS.slideHeight ? PHYS.eyeSlide : PHYS.eyeStand;
  }

  get animating(): boolean {
    return this.anim !== null;
  }

  /** 0..1 progress through the current vault/mantle animation. */
  get animProgress(): number {
    return this.anim ? this.anim.t / this.anim.plan.duration : 0;
  }

  get animArc(): number {
    return this.anim ? Math.sin(Math.PI * this.animProgress) * this.anim.plan.arc : 0;
  }

  reset(pos: THREE.Vector3, yaw: number): void {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.state = 'ground';
    this.onGround = true;
    this.height = PHYS.standHeight;
    this.wallRunTime = 0;
    this.slideTime = 0;
    this.wallCooldown = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.anim = null;
    this.stepDist = 0;
    this.speed = 0;
    this.updateFacing();
  }

  updateFacing(): void {
    this.facing.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.rightDir.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  look(dx: number, dy: number, sensitivity: number): void {
    const scale = 0.0022 * sensitivity;
    this.yaw -= dx * scale;
    this.pitch -= dy * scale;
    const limit = Math.PI / 2 - 0.05;
    this.pitch = Math.max(-limit, Math.min(limit, this.pitch));
    this.updateFacing();
  }

  update(dt: number, input: InputFrame): void {
    this.updateFacing();
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (input.jumpPressed) this.jumpBuffer = PHYS.jumpBufferTime;

    // Procedural vault / mantle animations bypass normal integration but
    // their paths were validated against collision when they were planned.
    if (this.anim) {
      this.advanceAnim(dt, input);
      return;
    }

    this.tryStartMoves(input);
    this.applyMovement(dt, input);
    this.handleJump(input);
    this.integrate(dt);
    this.postMove(dt, input);
  }

  // ---------------------------------------------------------------- moves

  private tryStartMoves(input: InputFrame): void {
    // Slide: grounded, moving, pressed this frame.
    if (
      input.slidePressed &&
      this.onGround &&
      (this.state === 'ground' || this.state === 'slide') &&
      this.speed > 4
    ) {
      if (this.state !== 'slide') {
        this.state = 'slide';
        this.slideTime = 0;
        const boosted = Math.min(this.speed * PHYS.slideBoost, PHYS.slideBoostCap);
        horiz.set(this.vel.x, 0, this.vel.z).normalize().multiplyScalar(boosted);
        this.vel.x = horiz.x;
        this.vel.z = horiz.z;
        this.events.slideStart();
      }
    }

    // Vault on demand.
    if (input.vaultPressed && (this.state === 'ground' || this.state === 'air' || this.state === 'slide')) {
      const plan = this.parkour.planVault(this.pos, this.facing, this.speed);
      if (plan) {
        this.startAnim(plan, 'vault');
        return;
      }
      const mantle = this.parkour.planMantle(this.pos, this.facing, this.speed);
      if (mantle) this.startAnim(mantle, 'mantle');
    }

    // Automatic ledge recovery while falling just below an edge.
    if (this.state === 'air' && this.vel.y < -0.5) {
      const mantle = this.parkour.planMantle(this.pos, this.facing, this.speed);
      if (mantle) this.startAnim(mantle, 'mantle');
    }

    // Wall run: airborne, fast, wall beside us.
    if (this.state === 'air' && this.wallCooldown <= 0) {
      const wall = this.parkour.findWallRun(this.pos, this.vel, this.facing);
      if (wall) {
        this.state = 'wallrun';
        this.wallRunTime = 0;
        this.wallNormal.copy(wall.normal);
        this.wallTangent.copy(wall.tangent);
        this.wallSide = wall.side;
        const along = Math.max(this.vel.dot(wall.tangent), PHYS.wallRunTargetSpeed * 0.9);
        this.vel.x = wall.tangent.x * along;
        this.vel.z = wall.tangent.z * along;
        this.vel.y = Math.max(this.vel.y, 0) + PHYS.wallRunEntryLift;
        this.events.wallRunStart();
      }
    }
  }

  private startAnim(plan: VaultPlan, kind: 'vault' | 'mantle'): void {
    this.anim = { plan, t: 0 };
    this.state = kind;
    this.height = PHYS.standHeight;
    this.onGround = false;
    if (kind === 'vault') this.events.vault();
    else this.events.mantle();
  }

  private advanceAnim(dt: number, input: InputFrame): void {
    const a = this.anim!;
    a.t += dt;
    const t = Math.min(1, a.t / a.plan.duration);
    const p = a.plan;
    // Smoothstep horizontal, sine arc vertical: reads as a hop-over.
    const s = t * t * (3 - 2 * t);
    this.pos.x = p.from.x + (p.to.x - p.from.x) * s;
    this.pos.z = p.from.z + (p.to.z - p.from.z) * s;
    this.pos.y = p.from.y + (p.to.y - p.from.y) * s + Math.sin(Math.PI * t) * p.arc;
    // Allow steering the look during the move, and cancel with a jump.
    if (input.jumpPressed && t > 0.4) {
      this.pos.y = Math.max(this.pos.y, p.to.y);
      this.vel.set(p.forward.x * p.speed, PHYS.jumpVel * 0.8, p.forward.z * p.speed);
      this.anim = null;
      this.state = 'air';
      this.events.jump();
      return;
    }
    if (t >= 1) {
      this.pos.copy(p.to);
      this.vel.set(p.forward.x * p.speed, 0, p.forward.z * p.speed);
      this.anim = null;
      this.onGround = true;
      this.state = 'ground';
      this.coyote = PHYS.coyoteTime;
      this.events.land(3);
    }
  }

  // ------------------------------------------------------------- movement

  private applyMovement(dt: number, input: InputFrame): void {
    wish.set(0, 0, 0);
    fwd.copy(this.facing);
    right.copy(this.rightDir);
    wish.addScaledVector(fwd, input.moveY).addScaledVector(right, input.moveX);
    const hasWish = wish.lengthSq() > 1e-6;
    if (hasWish) wish.normalize();

    if (this.state === 'wallrun') {
      // Drive along the wall, keep a minimum pace, bleed height slowly.
      const along = this.vel.dot(this.wallTangent);
      const target = Math.max(along, PHYS.wallRunTargetSpeed);
      const next = along + (target - along) * Math.min(1, 6 * dt);
      this.vel.x = this.wallTangent.x * next;
      this.vel.z = this.wallTangent.z * next;
      this.vel.y = Math.max(this.vel.y + PHYS.wallRunGravity * dt, PHYS.wallRunVyClamp);
      this.wallRunTime += dt;
      return;
    }

    const grounded = this.onGround && this.state !== 'air';
    const sliding = this.state === 'slide';
    const cap = sliding ? PHYS.slideBoostCap : input.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed;

    if (grounded) {
      if (sliding) {
        // Slides keep their entry momentum and decay linearly.
        const sp = this.speed;
        const next = Math.max(0, sp - PHYS.slideFriction * dt);
        if (sp > 1e-4) {
          this.vel.x *= next / sp;
          this.vel.z *= next / sp;
        }
        // Still steer a little while sliding.
        if (hasWish) {
          this.vel.x += wish.x * 6 * dt;
          this.vel.z += wish.z * 6 * dt;
        }
      } else if (hasWish) {
        // Quake-style accel: only adds speed up to the cap along wishdir,
        // so existing momentum (bunny hops, slides, wall kicks) is preserved.
        const current = this.vel.x * wish.x + this.vel.z * wish.z;
        const add = cap - current;
        if (add > 0) {
          const accel = Math.min(PHYS.groundAccel * dt, add);
          this.vel.x += wish.x * accel;
          this.vel.z += wish.z * accel;
        }
        const sp = Math.hypot(this.vel.x, this.vel.z);
        if (sp > cap) {
          const decay = Math.exp(-PHYS.overspeedDecay * dt);
          const keep = cap + (sp - cap) * decay;
          this.vel.x *= keep / sp;
          this.vel.z *= keep / sp;
        }
      } else {
        const decay = Math.exp(-PHYS.groundFriction * dt);
        this.vel.x *= decay;
        this.vel.z *= decay;
      }
    } else if (hasWish && this.state === 'air') {
      // Limited air control: same accel model with a smaller rate.
      const current = this.vel.x * wish.x + this.vel.z * wish.z;
      const add = PHYS.sprintSpeed - current;
      if (add > 0) {
        const accel = Math.min(PHYS.airAccel * dt, add);
        this.vel.x += wish.x * accel;
        this.vel.z += wish.z * accel;
      }
    }

    // Gravity.
    if (!this.onGround) {
      this.vel.y = Math.max(this.vel.y + PHYS.gravity * dt, PHYS.maxFall);
    }
  }

  private handleJump(input: InputFrame): void {
    // Variable jump height: cut the rise once when the button is released.
    if (this.jumpHeldLast && !input.jumpHeld && this.vel.y > 0 && this.state === 'air') {
      this.vel.y *= PHYS.jumpCut;
    }
    this.jumpHeldLast = input.jumpHeld;

    if (this.jumpBuffer <= 0) return;
    const canJump = this.onGround || this.coyote > 0 || this.state === 'slide' || this.state === 'wallrun';
    if (!canJump) return;
    // Never stand up (or jump) into a low ceiling.
    if (!this.parkour.canStand(this.pos)) return;

    if (this.state === 'wallrun') {
      // Kick off the wall: out along the normal, keep tangential speed.
      const along = Math.max(this.vel.dot(this.wallTangent), PHYS.wallRunTargetSpeed * 0.85);
      this.vel.set(
        this.wallTangent.x * along + this.wallNormal.x * PHYS.wallRunJumpNormal,
        PHYS.jumpVel * 0.95,
        this.wallTangent.z * along + this.wallNormal.z * PHYS.wallRunJumpNormal,
      );
      this.wallCooldown = PHYS.wallRunCooldown;
      this.events.wallRunEnd();
    } else {
      if (this.state === 'slide') this.events.slideEnd();
      this.vel.y = PHYS.jumpVel;
    }
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.onGround = false;
    this.state = 'air';
    this.height = PHYS.standHeight;
    this.events.jump();
  }

  // ------------------------------------------------------------ collision

  private integrate(dt: number): void {
    const disp = Math.max(Math.abs(this.vel.x), Math.abs(this.vel.y), Math.abs(this.vel.z)) * dt;
    const steps = Math.min(4, Math.max(1, Math.ceil(disp / 0.08)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.moveAxis(0, this.vel.x * h);
      this.moveAxis(2, this.vel.z * h);
      this.moveAxis(1, this.vel.y * h);
    }
  }

  /** Diagnostics: recent collision resolutions (ring buffer). */
  readonly pushLog: Array<{ axis: number; tag?: string; from: number; to: number; delta: number }> = [];

  private moveAxis(axis: 0 | 1 | 2, delta: number): void {
    if (delta === 0) return;
    const p = this.pos;
    if (axis === 0) p.x += delta;
    else if (axis === 1) p.y += delta;
    else p.z += delta;

    const r = PHYS.radius;
    const boxes = this.world.query(p.x - r, p.y, p.z - r, p.x + r, p.y + this.height, p.z + r);
    // Penetration-depth test with an epsilon skin: merely touching a face
    // (or an infinitesimal delta) must never trigger a resolution, otherwise
    // resting exactly against a box lets the next axis pass "collide" with
    // it and teleport the player sideways along chained boxes.
    const eps = 1e-4;
    for (const b of boxes) {
      const ox = Math.min(p.x + r, b.maxX) - Math.max(p.x - r, b.minX);
      const oy = Math.min(p.y + this.height, b.maxY) - Math.max(p.y, b.minY);
      const oz = Math.min(p.z + r, b.maxZ) - Math.max(p.z - r, b.minZ);
      if (ox <= eps || oy <= eps || oz <= eps) continue;
      if (axis === 0) {
        const from = p.x;
        p.x = delta > 0 ? b.minX - r : b.maxX + r;
        this.vel.x = 0;
        this.pushLog.push({ axis, tag: b.tag, from, to: p.x, delta });
        if (this.pushLog.length > 24) this.pushLog.shift();
      } else if (axis === 2) {
        const from = p.z;
        p.z = delta > 0 ? b.minZ - r : b.maxZ + r;
        this.vel.z = 0;
        this.pushLog.push({ axis, tag: b.tag, from, to: p.z, delta });
        if (this.pushLog.length > 24) this.pushLog.shift();
      } else {
        if (delta > 0) {
          p.y = b.minY - this.height;
          this.vel.y = 0;
        } else {
          p.y = b.maxY;
          this.landImpact = -this.vel.y;
          this.vel.y = 0;
          this.onGround = true;
        }
      }
    }
  }

  private postMove(dt: number, input: InputFrame): void {
    // Ground support probe: walking off an edge must start a fall even
    // though no downward motion happened this step.
    if (this.onGround) {
      const r = PHYS.radius;
      const supported = this.world.overlaps(
        this.pos.x - r,
        this.pos.y - 0.08,
        this.pos.z - r,
        this.pos.x + r,
        this.pos.y - 0.001,
        this.pos.z + r,
      );
      if (!supported) this.onGround = false;
    }

    // Leaving the ground without jumping starts coyote time.
    if (this.onGround) {
      this.coyote = PHYS.coyoteTime;
      if (this.state === 'air') {
        this.state = 'ground';
        if (this.landImpact > 2) this.events.land(this.landImpact);
      }
      if (this.state === 'wallrun') {
        this.state = 'ground';
        this.events.wallRunEnd();
        if (this.landImpact > 2) this.events.land(this.landImpact);
        this.wallCooldown = PHYS.wallRunCooldown;
      }
      this.landImpact = 0;
    } else if (this.state === 'ground' || this.state === 'slide') {
      // Walked off an edge.
      if (this.state === 'slide' && !this.parkour.canStand(this.pos)) {
        // stay crouched in the air briefly; height restored on landing
      } else {
        this.height = PHYS.standHeight;
      }
      this.state = 'air';
    }

    // Wall run maintenance / expiry.
    if (this.state === 'wallrun') {
      const attached = this.parkour.wallStillThere(this.pos, this.wallNormal);
      const expired = this.wallRunTime > PHYS.wallRunDuration;
      const tooSlow = Math.hypot(this.vel.x, this.vel.z) < 5;
      if (!attached || expired || tooSlow) {
        this.state = 'air';
        this.wallCooldown = PHYS.wallRunCooldown;
        this.events.wallRunEnd();
      }
    }

    // Slide lifecycle.
    if (this.state === 'slide') {
      this.slideTime += dt;
      this.height = PHYS.slideHeight;
      const tired = this.slideTime > PHYS.slideMaxTime || this.speed < PHYS.slideMinSpeed;
      const released = !input.slideHeld && this.slideTime > 0.25;
      if ((tired || released) && this.onGround && this.parkour.canStand(this.pos)) {
        this.state = 'ground';
        this.height = PHYS.standHeight;
        this.events.slideEnd();
      }
    } else if (this.state !== 'vault' && this.state !== 'mantle') {
      // Smoothly restore standing height when headroom allows (after slides
      // that ended airborne under a duct, etc.).
      if (this.height !== PHYS.standHeight && this.parkour.canStand(this.pos)) {
        this.height = PHYS.standHeight;
      }
    }

    // Footsteps.
    if (this.onGround && this.state !== 'slide' && this.speed > 1.2) {
      this.stepDist += this.speed * dt;
      const stride = input.sprint ? 2.7 : 2.1;
      if (this.stepDist > stride) {
        this.stepDist = 0;
        this.events.step();
      }
    }

    // Fell out of the world.
    if (this.pos.y < PHYS.killY) {
      this.events.fell();
    }

    this.speed = Math.hypot(this.vel.x, this.vel.z);
  }

  /** Teleport helper used by respawns and the headless test harness. */
  teleport(x: number, y: number, z: number, yaw?: number): void {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    if (yaw !== undefined) this.yaw = yaw;
    this.state = 'ground';
    this.onGround = true;
    this.height = PHYS.standHeight;
    this.anim = null;
    this.wallCooldown = 0;
    this.updateFacing();
  }
}
