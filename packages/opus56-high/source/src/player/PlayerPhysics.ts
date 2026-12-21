import { CollisionWorld } from '../world/CollisionWorld';
import type { MoveIntent, PlayerState } from './PlayerState';
import { TUNING } from './Tuning';

/**
 * Running, sliding, jumping and falling: everything that is ordinary momentum
 * plus collision. Special moves live in ParkourSystem.
 */
export class PlayerPhysics {
  constructor(private readonly world: CollisionWorld) {}

  step(p: PlayerState, intent: MoveIntent, dt: number): void {
    if (p.mode === 'ground' || p.mode === 'slide') this.stepGrounded(p, intent, dt);
    else this.stepAir(p, intent, dt);
  }

  // ---------------------------------------------------------------- grounded

  private stepGrounded(p: PlayerState, intent: MoveIntent, dt: number): void {
    this.updateStance(p, intent, dt);

    if (p.jumpBuffered > 0 && this.tryGroundJump(p)) {
      this.stepAir(p, intent, dt);
      return;
    }

    if (p.mode === 'slide') this.applySlide(p, intent, dt);
    else this.applyRun(p, intent, dt);

    const beforeY = p.y;
    const speedX = p.vx;
    const speedZ = p.vz;
    const move = this.world.moveHorizontal(p, p.vx * dt, p.vz * dt, p.height, TUNING.stepHeight);
    if (move.hitX) p.vx = 0;
    if (move.hitZ) p.vz = 0;
    if ((move.hitX || move.hitZ) && Math.hypot(speedX, speedZ) - p.speed > 4) p.addFlow(-0.25);

    // Follow the ground down small steps and slopes; anything deeper is a drop.
    const support = this.world.supportBelow(p.x, p.y, p.z, TUNING.stepHeight);
    if (support) {
      p.y = support.height;
      p.supportY = p.y;
      p.coyote = TUNING.coyoteTime;
      const rise = support.solid.ramp ? (p.y - beforeY) / dt : 0;
      p.rampRise += (Math.max(0, rise) - p.rampRise) * Math.min(1, dt * 30);
      this.stride(p, dt);
    } else {
      p.mode = 'air';
      p.airTime = 0;
      p.jumpRising = false;
      p.vy = p.rampRise;
      if (p.crouched) this.tryStand(p);
    }
  }

  private updateStance(p: PlayerState, intent: MoveIntent, dt: number): void {
    p.slideCooldown = Math.max(0, p.slideCooldown - dt);
    const speed = p.speed;

    if (p.mode === 'slide') {
      p.slideTime += dt;
      const released = !intent.slideHeld && p.slideTime > TUNING.slideMinTime;
      if (released || speed < TUNING.slideEndSpeed) {
        if (this.world.fits(p.x, p.y, p.z, TUNING.standHeight)) {
          p.mode = 'ground';
          // Holding the key after a slide has run out leaves the player crouched.
          p.crouched = intent.slideHeld;
          p.height = p.crouched ? TUNING.slideHeight : TUNING.standHeight;
        }
      }
      return;
    }

    if (p.slideBuffered > 0 && speed > TUNING.slideMinEntrySpeed) {
      this.startSlide(p);
      return;
    }
    if (intent.slideHeld) {
      p.crouched = true;
      p.height = TUNING.slideHeight;
    } else if (p.crouched) {
      this.tryStand(p);
    }
  }

  private startSlide(p: PlayerState): void {
    const speed = p.speed;
    // The kick is on a cooldown so tapping slide repeatedly gains nothing.
    if (p.slideCooldown <= 0 && speed < TUNING.slideMaxBoostedSpeed) {
      const boosted = Math.min(TUNING.slideMaxBoostedSpeed, speed + TUNING.slideBoost);
      p.vx *= boosted / speed;
      p.vz *= boosted / speed;
      p.addFlow(0.12);
    }
    p.mode = 'slide';
    p.crouched = true;
    p.height = TUNING.slideHeight;
    p.slideTime = 0;
    p.slideBuffered = 0;
    p.slideCooldown = 0.8;
    p.events.push({ type: 'slideStart' });
  }

  private tryStand(p: PlayerState): boolean {
    if (!this.world.fits(p.x, p.y, p.z, TUNING.standHeight)) return false;
    p.crouched = false;
    p.height = TUNING.standHeight;
    return true;
  }

  private tryGroundJump(p: PlayerState): boolean {
    // Jumping out of a slide needs room to stand up.
    if (p.crouched && !this.tryStand(p)) return false;
    p.jumpBuffered = 0;
    p.coyote = 0;
    p.vy = TUNING.jumpSpeed + p.rampRise * TUNING.rampJumpCarry;
    p.rampRise = 0;
    p.mode = 'air';
    p.airTime = 0;
    p.jumpRising = true;
    p.events.push({ type: 'jump', fromWall: false });
    return true;
  }

  private applyRun(p: PlayerState, intent: MoveIntent, dt: number): void {
    const [wx, wz, amount] = wishDirection(intent);
    p.landingRecovery = Math.max(0, p.landingRecovery - dt);

    if (amount < 0.05) {
      const s = p.speed;
      const next = Math.max(0, s - TUNING.brake * dt);
      scaleHorizontal(p, s > 0 ? next / s : 0);
      return;
    }

    const sprinting = intent.sprint && intent.forward > 0 && !p.crouched;
    let max = p.crouched
      ? TUNING.crouchSpeed
      : sprinting
        ? TUNING.sprintSpeed + p.flow * TUNING.flowSpeedBonus
        : TUNING.walkSpeed;
    if (intent.forward < 0 && !p.crouched) max *= 0.75;
    if (p.landingRecovery > 0) max *= 0.8;
    max *= amount;

    const speed = p.speed;
    if (speed < 0.3) {
      const s = Math.max(speed, TUNING.accelStart * dt);
      p.vx = wx * s;
      p.vz = wz * s;
      return;
    }

    const dot = (p.vx * wx + p.vz * wz) / speed;
    if (dot < -0.25) {
      // Reversing: brake hard through zero instead of swinging round in an arc.
      p.vx += wx * TUNING.brake * 1.3 * dt;
      p.vz += wz * TUNING.brake * 1.3 * dt;
      return;
    }

    // Turning redirects momentum, so steering around an obstacle keeps its speed.
    const turn = 1 - Math.exp(-TUNING.turnRate * dt);
    let dx = p.vx / speed + (wx - p.vx / speed) * turn;
    let dz = p.vz / speed + (wz - p.vz / speed) * turn;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;

    let next = speed;
    if (speed < max) {
      const t = Math.min(1, speed / TUNING.sprintSpeed);
      const accel = TUNING.accelStart + (TUNING.accelTop - TUNING.accelStart) * Math.sqrt(t);
      next = Math.min(max, speed + accel * dt);
    } else {
      const drag = sprinting ? TUNING.overspeedDrag : TUNING.overspeedDrag * 5;
      next = Math.max(max, speed - drag * dt);
    }
    p.vx = dx * next;
    p.vz = dz * next;
  }

  private applySlide(p: PlayerState, intent: MoveIntent, dt: number): void {
    const speed = p.speed;
    if (speed < 0.01) return;
    let next = Math.max(0, speed - TUNING.slideFriction * dt);
    const covered = !this.world.fits(p.x, p.y, p.z, TUNING.standHeight);
    if (covered) next = Math.max(next, Math.min(Math.max(speed, 1), TUNING.slideTunnelSpeed));

    // Gentle steering: enough to line up with an opening, not to carve a corner.
    const [wx, wz, amount] = wishDirection(intent);
    let dx = p.vx / speed;
    let dz = p.vz / speed;
    if (amount > 0 && dx * wx + dz * wz > 0) {
      const turn = 1 - Math.exp(-2.6 * dt);
      dx += (wx - dx) * turn;
      dz += (wz - dz) * turn;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
    }
    p.vx = dx * next;
    p.vz = dz * next;
  }

  private stride(p: PlayerState, dt: number): void {
    if (p.mode === 'slide') return;
    const speed = p.speed;
    if (speed < 0.8) return;
    p.strideDistance += speed * dt;
    const stride = 1.35 + speed * 0.115;
    if (p.strideDistance >= stride) {
      p.strideDistance -= stride;
      p.foot = 1 - p.foot;
      p.events.push({ type: 'step', foot: p.foot, speed, surface: 'roof' });
    }
  }

  // --------------------------------------------------------------------- air

  private stepAir(p: PlayerState, intent: MoveIntent, dt: number): void {
    p.airTime += dt;

    // Coyote time: a jump pressed just after running off an edge still counts.
    if (p.jumpBuffered > 0 && p.coyote > 0 && !p.jumpRising) {
      this.tryGroundJump(p);
    }
    p.coyote = Math.max(0, p.coyote - dt);
    if (p.crouched) this.tryStand(p);

    this.applyAirControl(p, intent, dt);

    let gravity: number = p.vy > 0 ? TUNING.gravityUp : TUNING.gravityDown;
    if (p.jumpRising) {
      if (p.vy <= 0) p.jumpRising = false;
      else if (!intent.jumpHeld) gravity *= TUNING.jumpCutGravity;
    }
    p.vy = Math.max(-TUNING.terminalSpeed, p.vy - gravity * dt);

    const move = this.world.moveHorizontal(p, p.vx * dt, p.vz * dt, p.height, p.vy <= 0 ? 0.3 : 0);
    if (move.hitX) p.vx = 0;
    if (move.hitZ) p.vz = 0;

    const contact = this.world.moveVertical(p, p.vy * dt, p.height);
    if (contact === 'ceiling') {
      p.vy = 0;
      p.jumpRising = false;
    } else if (contact) {
      this.land(p, intent);
    }
  }

  private applyAirControl(p: PlayerState, intent: MoveIntent, dt: number): void {
    const [wx, wz, amount] = wishDirection(intent);
    if (amount < 0.05) return;
    const before = p.speed;
    p.vx += wx * TUNING.airAccel * amount * dt;
    p.vz += wz * TUNING.airAccel * amount * dt;
    // Steering can redirect momentum but never add to it beyond a slow drift.
    const limit = Math.max(before, TUNING.airMinControlSpeed);
    const after = p.speed;
    if (after > limit) scaleHorizontal(p, limit / after);
  }

  private land(p: PlayerState, intent: MoveIntent): void {
    const impact = -p.vy;
    const sliding = (intent.slideHeld || p.slideBuffered > 0) && p.speed > TUNING.slideMinEntrySpeed;
    const heavy = impact > TUNING.heavyLanding;

    p.vy = 0;
    p.supportY = p.y;
    p.jumpRising = false;
    p.coyote = TUNING.coyoteTime;
    p.wallChain = 0;
    p.lastWall = null;
    p.rampRise = 0;
    p.mode = 'ground';

    // Sliding out of a landing absorbs it; otherwise big drops cost speed.
    if (sliding) {
      p.slideBuffered = TUNING.slideBuffer;
    } else if (impact > TUNING.hardLanding) {
      scaleHorizontal(p, 0.5);
      p.addFlow(-0.5);
      p.landingRecovery = 0.35;
    } else if (heavy) {
      scaleHorizontal(p, 0.82);
      p.landingRecovery = 0.12;
    } else if (p.airTime > 0.3) {
      scaleHorizontal(p, 0.975);
      p.addFlow(0.06);
    }
    if (p.airTime > 0.12) p.events.push({ type: 'land', impact, heavy: heavy && !sliding });
    p.airTime = 0;
  }
}

export function wishDirection(intent: MoveIntent): [x: number, z: number, amount: number] {
  const length = Math.hypot(intent.forward, intent.strafe);
  if (length < 0.05) return [0, 0, 0];
  const f = intent.forward / length;
  const s = intent.strafe / length;
  const sin = Math.sin(intent.yaw);
  const cos = Math.cos(intent.yaw);
  return [-sin * f + cos * s, -cos * f - sin * s, Math.min(1, length)];
}

export function scaleHorizontal(p: PlayerState, factor: number): void {
  p.vx *= factor;
  p.vz *= factor;
}
