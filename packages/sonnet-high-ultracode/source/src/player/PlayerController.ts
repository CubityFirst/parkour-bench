import type { CollisionWorld } from '../world/CollisionWorld';
import type { InputFrame } from './InputFrame';
import { ParkourSystem, computeWish, type Wish } from './ParkourSystem';
import { PlayerPhysics, TUNING as T } from './PlayerPhysics';
import { PlayerState } from './PlayerState';

/**
 * Runs one fixed simulation step of the player.
 *
 * Responsibilities: running / sprinting / air control, jumping (coyote time,
 * jump buffering, variable height), landing, and dispatching to the parkour
 * verbs. All numbers come from `TUNING` so the level can be designed against
 * them.
 */
export class PlayerController {
  readonly state = new PlayerState();
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;

  constructor(world: CollisionWorld) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(this.physics);
  }

  respawn(x: number, y: number, z: number, yaw: number): void {
    this.state.reset(x, y, z, yaw);
    this.state.events.push({ type: 'respawn' });
  }

  /** Advance the simulation by `dt` seconds (normally TUNING.fixedDt). */
  step(dt: number, input: InputFrame): void {
    const s = this.state;
    s.prevPos.x = s.pos.x;
    s.prevPos.y = s.pos.y;
    s.prevPos.z = s.pos.z;
    s.strafeInput = input.moveX;

    // ---- timers ---------------------------------------------------------
    s.coyote = s.grounded ? T.coyoteTime : Math.max(0, s.coyote - dt);
    s.jumpBuffer = input.jumpPressed ? T.jumpBufferTime : Math.max(0, s.jumpBuffer - dt);
    s.vaultBuffer = input.vaultPressed ? T.vaultBuffer : Math.max(0, s.vaultBuffer - dt);
    s.slideCooldown = Math.max(0, s.slideCooldown - dt);
    s.wallCooldown = Math.max(0, s.wallCooldown - dt);
    s.climbCooldown = Math.max(0, s.climbCooldown - dt);
    s.landGrace = Math.max(0, s.landGrace - dt);

    // ---- scripted climbs take over completely ---------------------------
    if (s.mode === 'vault' || s.mode === 'mantle') {
      this.parkour.updateClimb(s, dt);
      return;
    }

    const wish = computeWish(s, input);

    // ---- explicit vault (E) and automatic ledge recovery ----------------
    if (s.vaultBuffer > 0 && (s.mode === 'ground' || s.mode === 'air')) {
      if (this.parkour.tryVault(s)) return;
    }
    if (s.mode === 'air' && this.parkour.tryAutoMantle(s, input)) return;

    // ---- verb transitions -----------------------------------------------
    if (s.grounded && s.mode === 'ground' && input.slidePressed && s.slideCooldown <= 0) {
      this.parkour.startSlide(s, true);
    }
    if (s.mode === 'air') this.parkour.tryStartWallRun(s, input);

    // ---- per-mode velocity update ---------------------------------------
    const wasGrounded = s.grounded;
    const vyBefore = s.vel.y;

    switch (s.mode) {
      case 'slide':
        this.updateSlideMode(s, input, dt, wish);
        break;
      case 'wallrun':
        this.parkour.updateWallRun(s, input, dt);
        break;
      default:
        this.updateGroundAir(s, input, dt, wish);
        break;
    }

    // ---- integrate with collision ---------------------------------------
    this.physics.move(s, dt);

    // ---- post-move bookkeeping ------------------------------------------
    if (s.mode === 'slide' && !s.grounded) {
      // Slid off an edge.
      this.parkour.endSlide(s);
    }
    if (s.mode === 'wallrun' && s.grounded) this.parkour.endWallRun(s);

    if (!wasGrounded && s.grounded) this.onLand(s, input, -vyBefore);

    if (s.mode === 'ground' && !s.grounded) s.mode = 'air';
    else if (s.mode === 'air' && s.grounded) s.mode = 'ground';

    // Stand back up in the air once there is room.
    if (s.mode === 'air' && s.height < T.standHeight && this.physics.canStand(s)) s.height = T.standHeight;

    if (s.grounded) s.airTime = 0;
    else s.airTime += dt;
    if (s.vel.y <= 0) s.jumping = false;

    // Footsteps: distance-based so cadence follows speed.
    if (s.mode === 'ground') {
      const sp = s.speed;
      if (sp > 1.2) {
        s.stepDistance += sp * dt;
        const stride = sp > 8 ? 2.5 : 1.9;
        if (s.stepDistance >= stride) {
          s.stepDistance = 0;
          s.events.push({ type: 'step', speed: sp });
        }
      }
    } else {
      s.stepDistance = 0;
    }

    // Vault hint for the HUD (cheap: only while on foot).
    s.vaultHint = s.grounded && s.mode === 'ground' && s.climbCooldown <= 0 && this.parkour.findLedge(s, false, true) !== null;
  }

  // -------------------------------------------------------------------

  private updateSlideMode(s: PlayerState, input: InputFrame, dt: number, wish: Wish): void {
    this.parkour.updateSlide(s, dt, wish);
    const canStand = this.physics.canStand(s);
    // Jump out of a slide (needs room to stand up).
    if (s.jumpBuffer > 0 && canStand && s.grounded) {
      this.parkour.endSlide(s);
      this.doJump(s);
      return;
    }
    if (!input.slideHeld && s.slideTime > T.slideMinTime && canStand) {
      this.parkour.endSlide(s);
    }
    // Fall: gravity is still needed if the floor vanished.
    if (!s.grounded) s.vel.y -= T.gravity * dt;
  }

  private updateGroundAir(s: PlayerState, input: InputFrame, dt: number, wish: Wish): void {
    const sprinting = input.sprint && input.moveZ > -0.1;
    const backwards = input.moveZ < -0.1;
    let wishSpeed = sprinting ? T.sprintSpeed : T.walkSpeed;
    if (backwards) wishSpeed *= T.backwardFactor;
    wishSpeed *= wish.mag;

    // ---- jump ---------------------------------------------------------
    if (s.jumpBuffer > 0 && (s.grounded || s.coyote > 0) && s.mode !== 'wallrun') {
      this.doJump(s);
    }

    if (s.grounded) {
      this.groundAccelerate(s, dt, wish, wishSpeed);
    } else {
      this.airAccelerate(s, dt, wish);
      // Gravity: heavier on the way down and when jump is released early.
      let g = T.gravity;
      if (s.vel.y > 0 && !input.jumpHeld) g *= T.jumpCutMul;
      else if (s.vel.y < 0) g *= T.fallGravityMul;
      s.vel.y = Math.max(-T.terminalVelocity, s.vel.y - g * dt);
    }
  }

  private doJump(s: PlayerState): void {
    s.vel.y = T.jumpSpeed;
    s.grounded = false;
    s.groundBox = null;
    s.jumping = true;
    s.coyote = 0;
    s.jumpBuffer = 0;
    s.mode = 'air';
    s.events.push({ type: 'jump' });
  }

  /**
   * Ground movement: accelerate along the wish direction, shed sideways
   * drift quickly so turns are crisp, but let momentum above the wish speed
   * (after a slide, wall jump, ...) bleed off only gently.
   */
  private groundAccelerate(s: PlayerState, dt: number, wish: Wish, wishSpeed: number): void {
    const v = s.vel;
    const speed = Math.hypot(v.x, v.z);
    const grace = s.landGrace > 0 ? 0.35 : 1;

    if (wish.mag > 0) {
      const cur = v.x * wish.x + v.z * wish.z;
      const add = wishSpeed - cur;
      if (add > 0) {
        const a = Math.min(add, T.groundAccel * dt);
        v.x += wish.x * a;
        v.z += wish.z * a;
      }
      // Kill sideways drift relative to the wish direction.
      const along = v.x * wish.x + v.z * wish.z;
      const lx = v.x - wish.x * along;
      const lz = v.z - wish.z * along;
      const ll = Math.hypot(lx, lz);
      if (ll > 0.0001) {
        const cut = Math.min(ll, T.turnGrip * dt * grace + ll * 0.0);
        v.x -= (lx / ll) * cut;
        v.z -= (lz / ll) * cut;
      }
      // Never gain speed beyond what we had (or the wish speed) from steering.
      const ns = Math.hypot(v.x, v.z);
      const cap = Math.max(speed, wishSpeed);
      if (ns > cap) {
        v.x *= cap / ns;
        v.z *= cap / ns;
      }
      // Gentle decay of overspeed.
      const sp2 = Math.hypot(v.x, v.z);
      if (sp2 > wishSpeed + 0.05) {
        const nsp = Math.max(wishSpeed, sp2 - T.overspeedDecel * dt * grace);
        v.x *= nsp / sp2;
        v.z *= nsp / sp2;
      }
    } else if (speed > 0) {
      const nsp = Math.max(0, speed - T.groundFriction * dt * grace);
      v.x *= nsp / speed;
      v.z *= nsp / speed;
    }
  }

  /** Limited air control: steer the existing momentum, never gain speed from it. */
  private airAccelerate(s: PlayerState, dt: number, wish: Wish): void {
    if (wish.mag === 0) return;
    const v = s.vel;
    const before = Math.hypot(v.x, v.z);
    v.x += wish.x * T.airAccel * wish.mag * dt;
    v.z += wish.z * T.airAccel * wish.mag * dt;
    const after = Math.hypot(v.x, v.z);
    const cap = Math.min(T.maxHorizontalSpeed, Math.max(before, T.walkSpeed));
    if (after > cap) {
      v.x *= cap / after;
      v.z *= cap / after;
    }
  }

  private onLand(s: PlayerState, input: InputFrame, impact: number): void {
    s.usedWalls.clear();
    s.wallRunBudget = 0;
    s.jumping = false;
    s.landGrace = T.landGraceTime;
    s.lastFallSpeed = impact;
    s.events.push({ type: 'land', impact });

    const speed = s.speed;
    // Landing while holding slide converts the fall into a slide: no speed lost.
    if (input.slideHeld && speed >= T.slideMinStartSpeed - 0.5 && s.slideCooldown <= 0) {
      this.parkour.startSlide(s, false);
      return;
    }
    // A very hard landing costs some speed.
    if (impact > T.hardLandSpeed && speed > 0) {
      const k = Math.max(0.6, 1 - (impact - T.hardLandSpeed) * 0.04);
      s.vel.x *= k;
      s.vel.z *= k;
    }
  }
}
