import * as THREE from 'three';
import { Input } from '../game/Input';
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics, STAND_HEIGHT, SLIDE_HEIGHT } from './PlayerPhysics';
import { ParkourSystem, WallContact } from './ParkourSystem';

/** Tunable movement constants (metres, seconds). */
export const MOVE = {
  walkSpeed: 6.0,
  sprintSpeed: 11.0,
  groundAccel: 70,
  groundDecel: 55,
  airAccel: 14,
  gravity: 28,
  fallGravityMul: 1.25,
  jumpVel: 9.4,
  jumpCutMul: 0.5,
  coyoteTime: 0.12,
  jumpBuffer: 0.14,
  slideMinSpeed: 5.5,
  slideBoost: 1.5,
  slideFriction: 4.0,
  slideEndSpeed: 3.2,
  wallRunMinSpeed: 6.0,
  wallRunMaxTime: 1.35,
  wallRunSpeed: 10.5,
  wallJumpOut: 6.5,
  wallJumpUp: 8.5,
  vaultTime: 0.38,
  mantleTime: 0.42,
  landingFrictionTime: 0.12,
};

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'climb';

export interface PlayerEvents {
  onJump?: (kind: 'ground' | 'wall' | 'slide') => void;
  onLand?: (impact: number) => void;
  onFootstep?: (speed: number) => void;
  onSlideStart?: () => void;
  onSlideEnd?: () => void;
  onWallRunStart?: (side: number) => void;
  onVault?: (kind: 'vault' | 'mantle') => void;
}

/**
 * First-person parkour controller. Runs at a fixed timestep (see Game).
 * State machine: ground → air ↔ wallrun, ground ↔ slide, any → climb (vault/mantle).
 */
export class PlayerController {
  readonly body: PlayerPhysics;
  readonly parkour: ParkourSystem;
  state: MoveState = 'ground';
  yaw = 0;
  pitch = 0;

  // Timers
  private coyote = 0;
  private jumpBuffered = 0;
  private jumpCutAvailable = false;
  private landingTimer = 0;
  private stepDist = 0;
  stateTime = 0;

  // Wall run
  wall: WallContact | null = null;
  private lastWall: WallContact['solid'] | null = null;
  private wallCooldown = 0;
  /** Wall runs since last touching the ground (caps wall-to-wall climbing). */
  private wallRuns = 0;

  // Climb animation
  private climbFrom = new THREE.Vector3();
  private climbTo = new THREE.Vector3();
  private climbTop = 0;
  private climbDur = 0;
  private climbKind: 'vault' | 'mantle' = 'vault';
  private climbExitSpeed = 0;
  private climbDir = new THREE.Vector3();

  /** Smoothed eye height (for camera). */
  eyeHeight = STAND_HEIGHT - 0.12;
  /** Vertical speed at last landing (for camera dip). */
  lastImpact = 0;
  landedThisStep = false;
  events: PlayerEvents = {};

  constructor(world: CollisionWorld) {
    this.body = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.body);
  }

  get horizontalSpeed(): number { return Math.hypot(this.body.vel.x, this.body.vel.z); }
  get climbing(): boolean { return this.state === 'climb'; }
  get climbAction(): 'vault' | 'mantle' { return this.climbKind; }
  get climbProgress(): number { return this.state === 'climb' ? Math.min(1, this.stateTime / this.climbDur) : 0; }

  forwardVec(out = new THREE.Vector3()): THREE.Vector3 { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  rightVec(out = new THREE.Vector3()): THREE.Vector3 { return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }

  respawn(p: THREE.Vector3, yaw: number): void {
    this.body.pos.copy(p);
    this.body.vel.set(0, 0, 0);
    this.body.height = STAND_HEIGHT;
    this.body.grounded = true;
    this.state = 'ground';
    this.yaw = yaw; this.pitch = 0;
    this.wall = null; this.lastWall = null; this.wallRuns = 0;
    this.wallCooldown = 0; this.landingTimer = 0; this.jumpCutAvailable = false;
    this.coyote = 0; this.jumpBuffered = 0; this.stateTime = 0;
    this.eyeHeight = STAND_HEIGHT - 0.12;
  }

  private setState(s: MoveState): void {
    if (s === this.state) return;
    if (this.state === 'slide') this.events.onSlideEnd?.();
    this.state = s;
    this.stateTime = 0;
  }

  update(dt: number, input: Input): void {
    const body = this.body;
    const fwd = this.forwardVec(new THREE.Vector3());
    const right = this.rightVec(new THREE.Vector3());
    this.landedThisStep = false;
    this.stateTime += dt;
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.landingTimer = Math.max(0, this.landingTimer - dt);

    // --- Jump buffering / variable height ---------------------------------
    if (input.consume('Space')) this.jumpBuffered = MOVE.jumpBuffer;
    else this.jumpBuffered = Math.max(0, this.jumpBuffered - dt);
    if (!input.jumpHeld && this.jumpCutAvailable && body.vel.y > 0 && this.state === 'air') {
      body.vel.y *= MOVE.jumpCutMul; // short hop when released early
      this.jumpCutAvailable = false;
    }
    if (body.vel.y <= 0) this.jumpCutAvailable = false;

    const wish = new THREE.Vector3()
      .addScaledVector(fwd, input.forward)
      .addScaledVector(right, input.strafe);
    if (wish.lengthSq() > 1) wish.normalize();
    const sprinting = input.sprint && input.forward > 0;
    const maxSpeed = sprinting ? MOVE.sprintSpeed : MOVE.walkSpeed;
    const interact = input.consume('KeyE');
    const slidePressed = input.consumeSlide();

    switch (this.state) {
      case 'climb': this.updateClimb(dt); return;
      case 'ground': this.updateGround(dt, wish, maxSpeed, slidePressed, interact, fwd); break;
      case 'slide': this.updateSlide(dt, input, wish); break;
      case 'air': this.updateAir(dt, wish, maxSpeed, input, interact, fwd, right); break;
      case 'wallrun': this.updateWallRun(dt, input, fwd, right); break;
    }
    if ((this.state as MoveState) === 'climb') return;

    // --- Height (slide crouch) --------------------------------------------
    const targetH = this.state === 'slide' || !body.canStand() ? SLIDE_HEIGHT : STAND_HEIGHT;
    if (targetH > body.height) {
      if (body.fits(body.pos.x, body.pos.y, body.pos.z, targetH)) body.height = targetH;
    } else body.height = targetH;

    // --- Integrate --------------------------------------------------------
    const vyBefore = body.vel.y;
    const wasGrounded = this.state === 'ground' || this.state === 'slide';
    const res = body.move(dt, this.state === 'ground');

    if (body.grounded) {
      if (this.state === 'air' || this.state === 'wallrun') {
        this.lastImpact = -vyBefore;
        this.landedThisStep = true;
        this.landingTimer = MOVE.landingFrictionTime;
        this.lastWall = null;
        this.wallRuns = 0;
        this.events.onLand?.(-vyBefore);
        // Landing while holding slide converts straight into a slide.
        if (input.slideHeld && this.horizontalSpeed > MOVE.slideMinSpeed) this.startSlide(false);
        else this.setState('ground');
      }
      this.coyote = MOVE.coyoteTime;
    } else {
      if (wasGrounded) {
        // Walked off a ledge: keep coyote time for a late jump.
        if (this.state === 'slide') this.events.onSlideEnd?.();
        this.state = 'air'; this.stateTime = 0;
      }
      this.coyote = Math.max(0, this.coyote - dt);
    }
    if (this.state === 'wallrun' && (res.hitX || res.hitZ)) {
      // Running into something head-on ends the wall run.
      const ws = this.wall?.solid;
      if ((res.hitX && res.hitX !== ws) || (res.hitZ && res.hitZ !== ws)) this.endWallRun();
    }

    // Footsteps
    if (this.state === 'ground' && this.horizontalSpeed > 1) {
      this.stepDist += this.horizontalSpeed * dt;
      const stride = sprinting ? 2.3 : 1.7;
      if (this.stepDist > stride) { this.stepDist = 0; this.events.onFootstep?.(this.horizontalSpeed); }
    }

    // Eye height smoothing
    const eyeTarget = body.height - (body.height === STAND_HEIGHT ? 0.12 : 0.2);
    this.eyeHeight += (eyeTarget - this.eyeHeight) * Math.min(1, dt * 14);
  }

  // --------------------------------------------------------------------------
  private tryJump(kind: 'ground' | 'slide'): boolean {
    if (this.jumpBuffered <= 0 || this.coyote <= 0) return false;
    if (!this.body.fits(this.body.pos.x, this.body.pos.y, this.body.pos.z, STAND_HEIGHT)) return false;
    this.body.height = STAND_HEIGHT;
    this.body.vel.y = MOVE.jumpVel;
    this.jumpBuffered = 0;
    this.coyote = 0;
    this.jumpCutAvailable = true;
    this.body.grounded = false;
    this.setState('air');
    this.events.onJump?.(kind);
    return true;
  }

  private accelerate(dt: number, wish: THREE.Vector3, maxSpeed: number, accel: number, decel: number): void {
    const v = this.body.vel;
    const target = wish.clone().multiplyScalar(maxSpeed);
    const dx = target.x - v.x, dz = target.z - v.z;
    const dlen = Math.hypot(dx, dz);
    if (dlen < 1e-5) return;
    // Accelerating toward the wish direction is snappy; braking is slightly gentler,
    // and right after landing friction is reduced so momentum carries.
    const speeding = Math.hypot(v.x, v.z) > maxSpeed + 0.1 && wish.lengthSq() > 0;
    let rate = wish.lengthSq() > 0 ? accel : decel;
    if (speeding) rate = 8; // above top speed: bleed off gently (momentum conservation)
    if (this.landingTimer > 0) rate *= 0.35;
    const step = Math.min(dlen, rate * dt);
    v.x += (dx / dlen) * step;
    v.z += (dz / dlen) * step;
  }

  private updateGround(dt: number, wish: THREE.Vector3, maxSpeed: number, slidePressed: boolean, interact: boolean, fwd: THREE.Vector3): void {
    this.accelerate(dt, wish, maxSpeed, MOVE.groundAccel, MOVE.groundDecel);
    this.body.vel.y = -2; // keep pressed to ground (move() clamps it)

    // Vault/mantle on E, or automatically when jumping into a low obstacle.
    if (interact || (this.jumpBuffered > 0 && this.horizontalSpeed > 2)) {
      if (this.tryClimb(fwd, interact ? 2.2 : 1.3)) return;
    }
    if (slidePressed && this.horizontalSpeed > MOVE.slideMinSpeed) { this.startSlide(true); return; }
    this.tryJump('ground');
  }

  private startSlide(boost: boolean): void {
    const v = this.body.vel;
    const sp = Math.hypot(v.x, v.z);
    if (boost && sp > 0) {
      const ns = Math.min(sp + MOVE.slideBoost, MOVE.sprintSpeed + MOVE.slideBoost);
      v.x *= ns / sp; v.z *= ns / sp;
    }
    this.setState('slide');
    this.events.onSlideStart?.();
  }

  private updateSlide(dt: number, input: Input, wish: THREE.Vector3): void {
    const v = this.body.vel;
    const sp = Math.hypot(v.x, v.z);
    // Friction slowly bleeds speed; tiny steering only.
    const ns = Math.max(0, sp - MOVE.slideFriction * dt);
    if (sp > 0) { v.x *= ns / sp; v.z *= ns / sp; }
    if (wish.lengthSq() > 0 && sp > 0) {
      const steer = wish.clone().multiplyScalar(2.0 * dt);
      v.x += steer.x; v.z += steer.z;
      const s2 = Math.hypot(v.x, v.z); v.x *= ns / s2; v.z *= ns / s2;
    }
    v.y = -2;
    if (this.tryJump('slide')) return;
    const released = !input.slideHeld && this.stateTime > 0.35;
    if ((ns < MOVE.slideEndSpeed || released) && this.body.canStand()) this.setState('ground');
    else if (ns < MOVE.slideEndSpeed) {
      // Stuck under something: crouch-walk out slowly instead of getting trapped.
      this.setState('ground');
    }
  }

  private updateAir(dt: number, wish: THREE.Vector3, maxSpeed: number, input: Input, interact: boolean, fwd: THREE.Vector3, right: THREE.Vector3): void {
    const v = this.body.vel;
    // Coyote jump.
    if (this.tryJump('ground')) return;

    // Limited air control: steer but never exceed current horizontal speed.
    const sp = Math.hypot(v.x, v.z);
    const cap = Math.max(sp, Math.min(maxSpeed, MOVE.walkSpeed));
    v.x += wish.x * MOVE.airAccel * dt;
    v.z += wish.z * MOVE.airAccel * dt;
    const ns = Math.hypot(v.x, v.z);
    if (ns > cap) { v.x *= cap / ns; v.z *= cap / ns; }

    const g = v.y < 0 ? MOVE.gravity * MOVE.fallGravityMul : MOVE.gravity;
    v.y = Math.max(v.y - g * dt, -50);

    // Ledge grab / mantle: moving forward into a ledge near the hands.
    if ((input.forward > 0 || interact) && v.y < 6) {
      if (this.tryClimb(fwd, 2.3)) return;
    }

    // Wall run start.
    if (this.wallCooldown <= 0 && input.forward > 0 && sp >= MOVE.wallRunMinSpeed) {
      const w = this.parkour.findWall(right, 0.8);
      if (w && w.solid !== this.lastWall && this.wallRuns < 2) {
        // Velocity must run mostly along the wall, not straight into it.
        const into = -(v.x * w.normal.x + v.z * w.normal.z);
        if (into < sp * 0.7) this.startWallRun(w);
      }
    }
  }

  private startWallRun(w: WallContact): void {
    this.wall = w;
    this.lastWall = w.solid;
    this.wallRuns++;
    const v = this.body.vel;
    // Project velocity onto the wall tangent and give it a minimum speed.
    const n = w.normal;
    const along = new THREE.Vector3(v.x, 0, v.z).addScaledVector(n, -(v.x * n.x + v.z * n.z));
    const sp = Math.max(along.length(), MOVE.wallRunSpeed);
    along.normalize().multiplyScalar(sp);
    v.x = along.x; v.z = along.z;
    v.y = Math.max(v.y, 1.8); // small upward kick
    this.setState('wallrun');
    this.events.onWallRunStart?.(w.side);
  }

  private endWallRun(): void {
    this.wall = null;
    this.wallCooldown = 0.25;
    this.setState('air');
  }

  private updateWallRun(dt: number, input: Input, fwd: THREE.Vector3, right: THREE.Vector3): void {
    const v = this.body.vel;
    const w = this.wall!;
    // Gravity ramps from light to heavy over the run: gives a natural arc and limits duration.
    const t = this.stateTime / MOVE.wallRunMaxTime;
    v.y -= MOVE.gravity * (0.12 + 0.6 * t * t) * dt;
    // Gentle pull toward the wall keeps contact.
    v.x -= w.normal.x * 2 * dt * 10; v.z -= w.normal.z * 2 * dt * 10;
    // Keep tangential speed.
    const n = w.normal;
    const along = new THREE.Vector3(v.x, 0, v.z).addScaledVector(n, -(v.x * n.x + v.z * n.z));
    const sp = Math.max(along.length(), MOVE.wallRunSpeed * 0.95);
    along.normalize().multiplyScalar(sp);
    v.x = along.x - n.x * 2.5; v.z = along.z - n.z * 2.5;

    if (this.jumpBuffered > 0) {
      // Wall jump: push away from wall, up and along the look direction.
      this.jumpBuffered = 0;
      const look = fwd.clone();
      v.x = along.x * 0.85 + n.x * MOVE.wallJumpOut + look.x * 1.5;
      v.z = along.z * 0.85 + n.z * MOVE.wallJumpOut + look.z * 1.5;
      v.y = MOVE.wallJumpUp;
      this.jumpCutAvailable = false;
      this.wall = null;
      this.wallCooldown = 0.3;
      this.setState('air');
      this.events.onJump?.('wall');
      return;
    }
    const still = this.parkour.findWall(right, 0.95);
    const lost = !still || still.solid !== w.solid;
    if (lost || this.stateTime > MOVE.wallRunMaxTime || input.forward <= 0) this.endWallRun();
  }

  private tryClimb(fwd: THREE.Vector3, maxRise: number): boolean {
    const t = this.parkour.findClimb(fwd, maxRise);
    if (!t) return false;
    this.climbKind = t.kind;
    this.climbFrom.copy(this.body.pos);
    this.climbTo.copy(t.end);
    this.climbTop = t.top;
    this.climbDir.copy(fwd);
    const sp = this.horizontalSpeed;
    this.climbExitSpeed = t.kind === 'vault' ? Math.max(sp, MOVE.walkSpeed) : Math.max(sp * 0.6, 4);
    this.climbDur = t.kind === 'vault' ? MOVE.vaultTime : MOVE.mantleTime + Math.max(0, t.top - this.body.pos.y - 1) * 0.12;
    this.body.vel.set(0, 0, 0);
    this.jumpBuffered = 0;
    this.setState('climb');
    this.events.onVault?.(t.kind);
    return true;
  }

  private updateClimb(_dt: number): void {
    const k = Math.min(1, this.stateTime / this.climbDur);
    const e = k * k * (3 - 2 * k);
    const p = this.body.pos;
    const from = this.climbFrom, to = this.climbTo;
    if (this.climbKind === 'vault') {
      // Arc over the obstacle top.
      p.x = from.x + (to.x - from.x) * k;
      p.z = from.z + (to.z - from.z) * k;
      const arcTop = this.climbTop + 0.1;
      const base = from.y + (to.y - from.y) * e;
      p.y = Math.max(base, base + (arcTop - base) * Math.sin(Math.PI * Math.min(1, k * 1.15)));
    } else {
      // Mantle: rise first, then move forward.
      const up = Math.min(1, k / 0.65);
      const fw = Math.max(0, (k - 0.45) / 0.55);
      p.y = from.y + (to.y - from.y) * (1 - (1 - up) * (1 - up));
      p.x = from.x + (to.x - from.x) * fw;
      p.z = from.z + (to.z - from.z) * fw;
    }
    this.body.height = STAND_HEIGHT;
    this.eyeHeight = STAND_HEIGHT - 0.12 - Math.sin(Math.PI * k) * 0.25;
    if (k >= 1) {
      p.copy(to);
      const d = this.climbDir;
      this.body.vel.set(d.x * this.climbExitSpeed, 0, d.z * this.climbExitSpeed);
      this.body.grounded = true;
      this.coyote = MOVE.coyoteTime;
      this.setState('ground');
      this.lastWall = null;
      this.wallRuns = 0;
    }
  }
}
