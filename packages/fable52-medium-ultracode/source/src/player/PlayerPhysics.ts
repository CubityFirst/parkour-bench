/**
 * Player body state and one fixed step of core movement (ground / air / crawl).
 * Pure logic: no DOM, no Three.js.
 */
import type { InputState, PlayerEventMap, PlayerEventName } from '../core/types';
import { CollisionWorld, MoveResult, type Collider } from '../world/CollisionWorld';
import type { MovementConfigType } from './MovementConfig';

/** MovementConfig with plain `number` fields so callers can override values. */
export type MovementTuning = { [K in keyof MovementConfigType]: number };

export type PlayerEmit = <K extends PlayerEventName>(name: K, payload: PlayerEventMap[K]) => void;

/** Tuning that is private to the physics implementation (not part of the level-design contract). */
export const PhysicsTuning = {
  /** Crouch-walk speed (under low ceilings, or holding slide while slow). */
  crawlSpeed: 2.2,
  /** m/s^2 bled off while running faster than the current max ground speed. */
  overspeedDecel: 5,
  /** Friction multiplier during the post-landing grace window. */
  landingFrictionScale: 0.2,
  /** Extra constant deceleration with no input so the player comes to a crisp stop. */
  stopDecel: 2,
  /** A jump is never cut short before this many seconds, so a buffered tap is still a real hop. */
  minJumpTime: 0.06,
  /**
   * Fraction of the speed above sprintSpeed that survives a ground jump. Jumping on the very
   * step of a landing skips ground friction, so without this any overspeed could be carried
   * forever by hopping.
   */
  jumpOverspeedKeep: 0.6,
} as const;

export class PlayerBody {
  /** Feet position. */
  x = 0;
  y = 0;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  /** Current collider height. */
  height = 1.8;
  onGround = false;
  crouched = false;
  sprinting = false;
  ground: Collider | null = null;

  /** Seconds left in which a jump is still allowed after walking off an edge. */
  coyote = 0;
  /** Seconds left in which a buffered jump press is still honoured. */
  jumpBuffer = 0;
  /** True while a jump can still be cut short by releasing the button. */
  jumpActive = false;
  /** The next jump was started out of a slide (event payload only). */
  jumpFromSlide = false;
  /** The next jump comes out of a real slide and keeps all of its speed (see jumpOverspeedKeep). */
  jumpKeepSpeed = false;
  /** Seconds since the current jump took off (only meaningful while jumpActive). */
  jumpAge = 0;
  /** Seconds of reduced friction left after landing. */
  landingFriction = 0;

  /** Sign of the horizontal direction blocked during the last move (0 = free). */
  hitX = 0;
  hitZ = 0;
  /** Horizontal velocity going into the last move (before walls zeroed it). */
  preVx = 0;
  preVz = 0;
  /** Visual-only offset that hides the instant Y change of step-ups / step-downs. */
  stepOffset = 0;
}

export class PlayerPhysics {
  readonly body = new PlayerBody();

  private readonly res = new MoveResult();
  private readonly res2 = new MoveResult();
  private readonly tmp = { x: 0, y: 0, z: 0 };

  constructor(
    readonly world: CollisionWorld,
    readonly cfg: MovementTuning,
    private readonly emit: PlayerEmit,
  ) {
    this.body.height = cfg.standHeight;
  }

  /** Resets every piece of movement state and places the feet at the given position. */
  reset(x: number, y: number, z: number): void {
    const b = this.body;
    b.x = x;
    b.y = y;
    b.z = z;
    b.vx = b.vy = b.vz = 0;
    b.height = this.cfg.standHeight;
    b.crouched = false;
    b.sprinting = false;
    b.coyote = 0;
    b.jumpBuffer = 0;
    b.jumpActive = false;
    b.jumpFromSlide = false;
    b.jumpKeepSpeed = false;
    b.jumpAge = 0;
    b.landingFriction = 0;
    b.hitX = b.hitZ = 0;
    b.preVx = b.preVz = 0;
    b.stepOffset = 0;
    const d = this.world.probeGround(x, y, z, this.cfg.radius, 0.05);
    b.onGround = d >= 0;
    b.ground = b.onGround ? this.world.hit : null;
    if (b.onGround) b.y -= d;
  }

  /* ------------------------------------------------------------------ */
  /* Crouch                                                              */
  /* ------------------------------------------------------------------ */

  /** Is there room above the (crouched) body to stand up? */
  hasHeadroom(): boolean {
    const b = this.body;
    const c = this.cfg;
    if (b.height >= c.standHeight) return true;
    const r = c.radius;
    return this.world.isFree(b.x - r, b.y + b.height, b.z - r, b.x + r, b.y + c.standHeight, b.z + r);
  }

  crouch(): void {
    this.body.crouched = true;
    this.body.height = this.cfg.slideHeight;
  }

  /** Stands up if there is headroom. Returns true when the body is standing afterwards. */
  tryStand(): boolean {
    const b = this.body;
    if (!b.crouched) return true;
    if (!this.hasHeadroom()) return false;
    b.crouched = false;
    b.height = this.cfg.standHeight;
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* One fixed step of normal movement                                   */
  /* ------------------------------------------------------------------ */

  /**
   * Ground / air / crawl movement. (wishX, wishZ) is the normalised world-space wish
   * direction and wishMag its strength 0..1.
   */
  step(dt: number, input: InputState, wishX: number, wishZ: number, wishMag: number): void {
    const b = this.body;
    const c = this.cfg;

    // Crouch-walk: hold slide while too slow to slide, or stay down while there is no headroom.
    if (b.crouched) {
      if (!(input.slideHeld && b.onGround)) this.tryStand();
    } else if (input.slideHeld && b.onGround) {
      this.crouch();
    }

    // Jump (buffered press + coyote time).
    if (b.jumpBuffer > 0 && (b.onGround || b.coyote > 0) && this.tryStand()) {
      if (!b.jumpKeepSpeed) this.bleedOverspeed();
      this.startJump(b.jumpFromSlide);
    }
    b.jumpFromSlide = false;
    b.jumpKeepSpeed = false;
    this.applyJumpCut(dt, input);

    b.sprinting = input.sprint && input.moveZ > 0.1 && !b.crouched && wishMag > 0.1;
    if (b.onGround) {
      const maxSpeed = b.crouched ? PhysicsTuning.crawlSpeed : b.sprinting ? c.sprintSpeed : c.walkSpeed;
      this.accelerateGround(dt, wishX, wishZ, wishMag, maxSpeed);
    } else {
      this.accelerateAir(dt, wishX, wishZ, wishMag);
    }

    this.applyGravity(dt, 1);
    this.move(dt);
  }

  startJump(fromSlide: boolean): void {
    const b = this.body;
    b.vy = this.cfg.jumpVelocity;
    b.onGround = false;
    b.ground = null;
    b.coyote = 0;
    b.jumpBuffer = 0;
    b.jumpActive = true;
    b.jumpAge = 0;
    this.emit('jump', { fromSlide });
  }

  /** Takes off part of the horizontal speed above sprintSpeed (see jumpOverspeedKeep). */
  private bleedOverspeed(): void {
    const b = this.body;
    const max = this.cfg.sprintSpeed;
    const speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (speed <= max) return;
    const k = (max + (speed - max) * PhysicsTuning.jumpOverspeedKeep) / speed;
    b.vx *= k;
    b.vz *= k;
  }

  /**
   * Variable jump height: releasing jump while still rising cuts the upward speed once, but
   * never before minJumpTime (a tap buffered just before landing is already released on take-off).
   */
  applyJumpCut(dt: number, input: InputState): void {
    const b = this.body;
    if (!b.jumpActive) return;
    if (b.vy <= 0) {
      b.jumpActive = false;
    } else if (b.jumpAge < PhysicsTuning.minJumpTime) {
      b.jumpAge += dt;
    } else if (!input.jumpHeld) {
      b.vy *= this.cfg.jumpCutMultiplier;
      b.jumpActive = false;
    }
  }

  applyGravity(dt: number, scale: number): void {
    const b = this.body;
    b.vy -= this.cfg.gravity * scale * dt;
    if (b.vy < -this.cfg.terminalVelocity) b.vy = -this.cfg.terminalVelocity;
  }

  private accelerateGround(dt: number, wishX: number, wishZ: number, wishMag: number, maxSpeed: number): void {
    const b = this.body;
    const c = this.cfg;
    const speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    const grace = b.landingFriction > 0;

    if (wishMag > 0.01) {
      const target = maxSpeed * wishMag;
      if (speed <= target + 0.01) {
        this.moveVelocityToward(wishX * target, wishZ * target, c.groundAccel * dt);
      } else {
        // Faster than the ground max (slide exit, wall jump landing...): keep the momentum,
        // steer it toward the wish direction and bleed the excess gently instead of clamping.
        let keep = speed;
        if (!grace) {
          keep = speed - PhysicsTuning.overspeedDecel * dt;
          if (keep < target) keep = target;
        }
        this.moveVelocityToward(wishX * speed, wishZ * speed, c.groundAccel * dt);
        const s = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
        if (s > keep && s > 0) {
          const k = keep / s;
          b.vx *= k;
          b.vz *= k;
        }
      }
    } else if (speed > 0) {
      const scale = grace ? PhysicsTuning.landingFrictionScale : 1;
      let s = speed * Math.exp(-c.groundFriction * scale * dt) - PhysicsTuning.stopDecel * scale * dt;
      if (s < 0) s = 0;
      const k = s / speed;
      b.vx *= k;
      b.vz *= k;
    }
  }

  /**
   * Limited air control. While the velocity component along the wish direction is below
   * airMaxWishSpeed the body accelerates along it (so a standing jump can drift, and
   * pulling back brakes). Above that the same acceleration only STEERS: it bends the
   * velocity toward the wish direction without adding speed. Carried momentum is never clamped.
   */
  private accelerateAir(dt: number, wishX: number, wishZ: number, wishMag: number): void {
    if (wishMag <= 0.01) return;
    const b = this.body;
    const c = this.cfg;
    const along = b.vx * wishX + b.vz * wishZ;
    let add = c.airAccel * wishMag * dt;
    const room = c.airMaxWishSpeed * wishMag - along;
    if (room > 0 && add > room) add = room;
    const before = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    b.vx += wishX * add;
    b.vz += wishZ * add;
    const after = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    const cap = before > c.airMaxWishSpeed ? before : c.airMaxWishSpeed;
    if (after > cap) {
      const k = cap / after;
      b.vx *= k;
      b.vz *= k;
    }
  }

  private moveVelocityToward(tx: number, tz: number, maxDelta: number): void {
    const b = this.body;
    const dx = tx - b.vx;
    const dz = tz - b.vz;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d <= maxDelta || d === 0) {
      b.vx = tx;
      b.vz = tz;
    } else {
      const k = maxDelta / d;
      b.vx += dx * k;
      b.vz += dz * k;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Collision move                                                      */
  /* ------------------------------------------------------------------ */

  /**
   * Integrates the current velocity through the collision world: slide along walls,
   * step up small lips, stick to small step-downs, detect landing / ceilings / leaving ground.
   */
  move(dt: number): void {
    const b = this.body;
    const c = this.cfg;
    const w = this.world;
    const r = c.radius;
    const h = b.height;
    const res = this.res;

    const wasGround = b.onGround;
    const vyBefore = b.vy;
    const sx = b.x;
    const sy = b.y;
    const sz = b.z;
    const dx = b.vx * dt;
    const dy = b.vy * dt;
    const dz = b.vz * dt;
    b.preVx = b.vx;
    b.preVz = b.vz;

    w.move(b, r, h, dx, dy, dz, res);
    let hitX = res.hitX;
    let hitZ = res.hitZ;
    let landed = res.hitY < 0;
    let ground = res.colliderY;

    // Step-up: blocked horizontally while grounded -> retry the move from a raised position
    // and keep it if that gets further and ends on something to stand on.
    if (wasGround && vyBefore <= 0 && (hitX !== 0 || hitZ !== 0)) {
      const up = w.sweep(sx - r, sy, sz - r, sx + r, sy + h, sz + r, 1, c.stepHeight);
      if (up > 0.05) {
        const t = this.tmp;
        t.x = sx;
        t.y = sy + up;
        t.z = sz;
        w.move(t, r, h, dx, 0, dz, this.res2);
        const down = w.sweep(t.x - r, t.y, t.z - r, t.x + r, t.y + h, t.z + r, 1, -(up + 0.05));
        const stepGround = w.hit;
        const newY = t.y + down;
        const plain = (b.x - sx) * (b.x - sx) + (b.z - sz) * (b.z - sz);
        const stepped = (t.x - sx) * (t.x - sx) + (t.z - sz) * (t.z - sz);
        if (stepGround !== null && newY > sy + 0.01 && stepped > plain + 1e-8) {
          b.x = t.x;
          b.y = newY;
          b.z = t.z;
          b.stepOffset -= newY - sy;
          hitX = this.res2.hitX;
          hitZ = this.res2.hitZ;
          landed = true;
          ground = stepGround;
        }
      }
    }

    if (hitX !== 0) b.vx = 0;
    if (hitZ !== 0) b.vz = 0;
    b.hitX = hitX;
    b.hitZ = hitZ;

    if (!landed) {
      if (res.hitY > 0 && b.vy > 0) {
        // Ceiling bump.
        b.vy = 0;
        b.jumpActive = false;
      }
      // Ground snap: walking off a small lip keeps the feet on the lower surface.
      if (wasGround && vyBefore <= 0) {
        const d = w.sweep(b.x - r, b.y, b.z - r, b.x + r, b.y + h, b.z + r, 1, -c.stepHeight);
        if (w.hit !== null) {
          b.y += d;
          b.stepOffset -= d;
          landed = true;
          ground = w.hit;
        }
      }
    }

    if (landed) {
      if (!wasGround) {
        b.landingFriction = c.landingFrictionTime;
        this.emit('land', { impact: vyBefore < 0 ? -vyBefore : 0 });
      }
      b.onGround = true;
      b.ground = ground;
      b.vy = 0;
      b.jumpActive = false;
      b.coyote = 0;
    } else {
      if (wasGround && vyBefore <= 0) b.coyote = c.coyoteTime;
      b.onGround = false;
      b.ground = null;
    }

    if (b.stepOffset > 0.6) b.stepOffset = 0.6;
    else if (b.stepOffset < -0.6) b.stepOffset = -0.6;
  }
}
