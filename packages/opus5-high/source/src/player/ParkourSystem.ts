/**
 * ParkourSystem — the movement state machine.
 *
 * Runs on a fixed 120 Hz step. Each step picks exactly one locomotion mode
 * (ground / air / slide / wallrun / vault / mantle), writes a velocity, and
 * hands the result to PlayerPhysics for collision. Scripted moves (vault and
 * mantle) drive the position directly for a few frames; the path they take is
 * validated before they start so they can never push the player into geometry.
 */

import * as THREE from 'three';
import { PlayerPhysics, WallHit, VaultHit, LedgeHit } from './PlayerPhysics';
import { PlayerState, TUNE } from './PlayerState';
import { clamp, damp, smoothstep } from '../core/Util';

export interface MoveInput {
  forward: number;
  strafe: number;
  sprint: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  crouchPressed: boolean;
  crouchHeld: boolean;
  vaultPressed: boolean;
}

export class ParkourSystem {
  private wish = new THREE.Vector3();
  private f = new THREE.Vector3();
  private r = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private wallHit: WallHit = { box: null as never, normal: new THREE.Vector3(), distance: 0 };
  private vaultHit: VaultHit = { box: null as never, top: 0, gap: 0, travel: 0, landX: 0, landZ: 0 };
  private ledgeHit: LedgeHit = { box: null as never, top: 0, x: 0, z: 0 };

  constructor(private physics: PlayerPhysics) {}

  // ===================================================================== step

  update(s: PlayerState, input: MoveInput, dt: number): void {
    // one-shot feedback flags are consumed by camera/audio after every step
    s.justJumped = s.justLanded = s.justVaulted = s.justMantled = false;
    s.justWallJumped = s.wallStarted = s.slideStarted = s.footstepTick = false;

    if (input.jumpPressed) s.jumpBuffer = TUNE.jumpBuffer;
    s.jumpBuffer = Math.max(0, s.jumpBuffer - dt);
    s.wallCooldown = Math.max(0, s.wallCooldown - dt);
    s.actionCooldown = Math.max(0, s.actionCooldown - dt);
    s.slideCooldown = Math.max(0, s.slideCooldown - dt);
    if (input.crouchPressed) s.slideBuffer = 0.2;
    s.slideBuffer = Math.max(0, s.slideBuffer - dt);
    s.landTimer = Math.max(0, s.landTimer - dt);
    s.sprinting = input.sprint && s.mode !== 'slide';
    s.wantsCrouch = input.crouchHeld;

    if (s.mode === 'vault' || s.mode === 'mantle') {
      this.updateScripted(s, dt);
      return;
    }

    this.updateHeight(s, dt);

    // movement wish direction in world space
    s.forward(this.f);
    s.right(this.r);
    this.wish.set(0, 0, 0)
      .addScaledVector(this.f, input.forward)
      .addScaledVector(this.r, input.strafe);
    if (this.wish.lengthSq() > 1e-6) this.wish.normalize();

    const prevVy = s.velocity.y;

    switch (s.mode) {
      case 'wallrun':
        this.wallRunStep(s, input, dt);
        break;
      case 'slide':
        this.slideStep(s, input, dt);
        break;
      default:
        this.groundAirStep(s, input, dt);
        break;
    }

    this.physics.move(s, dt);
    this.postStep(s, input, dt, prevVy);
  }

  // =============================================================== sub-states

  private groundAirStep(s: PlayerState, input: MoveInput, dt: number): void {
    const v = s.velocity;
    // Only a *forced* crouch (standing up is blocked by a duct) slows the
    // player down. Capping speed merely because the collider has not finished
    // growing back after a slide would brake them hard at the worst moment.
    const forcedCrouch = s.height < TUNE.standHeight - 0.25
      && !this.physics.hasHeadroom(s, TUNE.standHeight);
    const ducking = forcedCrouch || (s.wantsCrouch && s.grounded && s.height < TUNE.standHeight - 0.25);

    if (s.grounded) {
      s.mode = 'ground';
      s.coyote = TUNE.coyoteTime;
      s.airTime = 0;
      s.lastWallId = -1;

      // Friction is softened briefly after a landing so a well-timed landing
      // does not eat the momentum the player earned in the air.
      const friction = s.landTimer > 0 ? TUNE.groundFriction * 0.35 : TUNE.groundFriction;
      this.applyFriction(v, friction, dt);

      const target = ducking
        ? TUNE.crouchSpeed
        : input.sprint
          ? TUNE.sprintSpeed
          : TUNE.walkSpeed;
      this.accelerate(v, this.wish, target, TUNE.groundAccel, dt);

      // Start a slide. This needs a fresh press (buffered slightly, like the
      // jump) rather than just a held key: re-entering a slide every time the
      // old one expires would let a player ratchet their speed up forever.
      if (s.slideBuffer > 0 && s.slideCooldown <= 0
        && s.speed > TUNE.slideMinSpeed + 0.6 && input.forward > -0.2) {
        s.slideBuffer = 0;
        this.startSlide(s);
        return;
      }
    } else {
      s.mode = 'air';
      s.airTime += dt;
      s.coyote = Math.max(0, s.coyote - dt);
      v.y -= TUNE.gravity * dt;
      if (v.y < -TUNE.maxFallSpeed) v.y = -TUNE.maxFallSpeed;

      // variable jump height: releasing Space on the way up clips the arc once
      if (s.jumpCutAvailable && !input.jumpHeld) {
        if (v.y > 0) v.y *= TUNE.jumpCutMultiplier;
        s.jumpCutAvailable = false;
      }
      if (v.y <= 0) s.jumpCutAvailable = false;

      this.accelerate(v, this.wish, TUNE.sprintSpeed, TUNE.airAccel * TUNE.airControl, dt);
      this.applyAirDrag(v, dt);

      // wall run attach
      if (this.tryWallRun(s)) return;
      // ledge recovery
      if (v.y < 1.2 && input.forward > 0.25 && this.tryMantle(s)) return;
    }

    // vault (explicit with E, or automatically when carrying real speed)
    if (input.vaultPressed || (s.grounded && s.speed > 7.0)) {
      if (this.tryVault(s, input.vaultPressed)) return;
    }

    // jump (uses the buffer + coyote window)
    if (s.jumpBuffer > 0 && s.coyote > 0) this.doJump(s);
  }

  private slideStep(s: PlayerState, input: MoveInput, dt: number): void {
    const v = s.velocity;
    s.slideTime += dt;

    if (!s.grounded) {
      s.mode = 'air';
      s.airTime += dt;
      v.y -= TUNE.gravity * dt;
      // keep sliding posture in the air (dive), it ends on landing
    } else {
      s.airTime = 0;
      s.coyote = TUNE.coyoteTime;
      this.applyFriction(v, TUNE.slideFriction, dt);
      // small amount of steering so the player can aim a slide
      v.addScaledVector(this.r, input.strafe * TUNE.slideSteer * dt);
      v.y -= TUNE.gravity * dt * 0.4;
    }

    // jump out of the slide, keeping the speed it built
    if (s.jumpBuffer > 0 && (s.grounded || s.coyote > 0)) {
      this.endSlide(s);
      this.doJump(s);
      return;
    }

    const tooSlow = s.speed < TUNE.slideMinSpeed;
    const expired = s.slideTime > TUNE.slideMaxTime;
    const released = !input.crouchHeld && s.slideTime > TUNE.slideMinTime;
    if (tooSlow || expired || released) this.endSlide(s);
  }

  private wallRunStep(s: PlayerState, input: MoveInput, dt: number): void {
    const v = s.velocity;
    s.wallTime += dt;
    s.airTime += dt;

    // jump off the wall
    if (s.jumpBuffer > 0) {
      v.copy(s.wallDir).multiplyScalar(TUNE.wallJumpForward)
        .addScaledVector(s.wallNormal, TUNE.wallJumpOut);
      v.y = TUNE.wallJumpUp;
      s.jumpBuffer = 0;
      s.jumpCutAvailable = true;
      s.justWallJumped = true;
      this.detachWall(s, 0.18);
      return;
    }

    const side = s.wallSide === -1 ? -1 : 1;
    const hit = this.physics.findWall(s, side, this.wallHit);
    if (!hit || s.wallTime > TUNE.wallMaxTime || s.grounded) {
      this.detachWall(s, 0.12);
      return;
    }
    s.wallNormal.copy(hit.normal);

    // keep the run direction tangent to the (possibly curving) wall
    this.tmp.copy(s.wallDir).addScaledVector(s.wallNormal, -s.wallDir.dot(s.wallNormal));
    if (this.tmp.lengthSq() > 1e-5) s.wallDir.copy(this.tmp.normalize());

    // gravity is heavily reduced, and fades back in near the end of the run
    const fade = smoothstep(TUNE.wallMaxTime * 0.72, TUNE.wallMaxTime, s.wallTime);
    v.y -= (TUNE.wallGravity + fade * 18) * dt;
    v.y = Math.max(v.y, -7);

    // hold the forward speed, bleeding off slowly
    const tangential = Math.max(v.x * s.wallDir.x + v.z * s.wallDir.z, 0);
    const target = Math.max(tangential - 1.6 * dt, TUNE.wallRunSpeed * 0.72);
    v.x = s.wallDir.x * target - s.wallNormal.x * TUNE.wallStickForce;
    v.z = s.wallDir.z * target - s.wallNormal.z * TUNE.wallStickForce;

    // bailing out: pushing away from the wall drops you off it
    if (input.strafe * side < -0.5 || input.forward < -0.5) this.detachWall(s, 0.25);
  }

  private updateScripted(s: PlayerState, dt: number): void {
    s.actionTime += dt;
    const t = clamp(s.actionTime / s.actionDuration, 0, 1);
    const from = s.actionFrom;
    const to = s.actionTo;

    if (s.mode === 'vault') {
      // flat arc over the obstacle
      const k = smoothstep(0, 1, t);
      s.position.x = from.x + (to.x - from.x) * k;
      s.position.z = from.z + (to.z - from.z) * k;
      s.position.y = from.y + (to.y - from.y) * k + Math.sin(Math.PI * t) * 0.42;
      s.height = damp(s.height, TUNE.standHeight * 0.74, 14, dt);
    } else {
      // mantle: rise first, then step forward onto the ledge
      const ky = smoothstep(0, 0.68, t);
      const kxz = smoothstep(0.22, 1, t);
      s.position.x = from.x + (to.x - from.x) * kxz;
      s.position.z = from.z + (to.z - from.z) * kxz;
      s.position.y = from.y + (to.y - from.y) * ky;
      s.height = damp(s.height, TUNE.standHeight, 12, dt);
    }

    if (t >= 1) {
      const wasVault = s.mode === 'vault';
      s.position.copy(to);
      s.velocity.copy(s.actionExit);
      s.height = TUNE.standHeight;
      s.mode = 'air';
      s.grounded = false;
      s.actionTime = 0;
      s.actionCooldown = 0.18;
      if (wasVault) s.justVaulted = true;
      else s.justMantled = true;
      // settle onto the surface immediately so there is no float frame
      this.physics.move(s, dt);
    }
  }

  // ================================================================== actions

  private doJump(s: PlayerState): void {
    s.velocity.y = TUNE.jumpSpeed;
    s.position.y += 0.02;
    s.grounded = false;
    s.coyote = 0;
    s.jumpBuffer = 0;
    s.mode = 'air';
    s.jumpCutAvailable = true;
    s.justJumped = true;
  }

  private startSlide(s: PlayerState): void {
    const v = s.velocity;
    const sp = s.speed;
    if (sp > 0.5) {
      s.slideDir.set(v.x, 0, v.z).normalize();
    } else {
      s.slideDir.copy(this.f);
    }
    // The boost is relative: a slide converts existing speed into a short
    // burst, it never creates speed out of nothing.
    const boost = Math.max(sp, Math.min(TUNE.slideBoost, sp * 1.12 + 1.1));
    v.x = s.slideDir.x * boost;
    v.z = s.slideDir.z * boost;
    s.mode = 'slide';
    s.slideTime = 0;
    s.slideStarted = true;
  }

  private endSlide(s: PlayerState): void {
    s.mode = s.grounded ? 'ground' : 'air';
    s.slideTime = 0;
    s.slideCooldown = TUNE.slideCooldown;
    // height grows back automatically once there is headroom
  }

  private tryWallRun(s: PlayerState): boolean {
    if (s.wallCooldown > 0 || s.airTime < 0.06) return false;
    if (s.speed < TUNE.wallMinSpeed) return false;
    if (this.physics.heightAboveGround(s) < TUNE.wallMinHeight) return false;

    for (const side of [-1, 1] as const) {
      const hit = this.physics.findWall(s, side, this.wallHit);
      if (!hit) continue;
      if (hit.box.id === s.lastWallId) continue;

      // run direction = velocity projected onto the wall plane
      this.tmp.set(s.velocity.x, 0, s.velocity.z);
      this.tmp.addScaledVector(hit.normal, -this.tmp.dot(hit.normal));
      if (this.tmp.lengthSq() < 1e-4) continue;
      this.tmp.normalize();
      // must be heading along the wall, not into it
      if (this.tmp.dot(this.f) < 0.35) continue;

      s.mode = 'wallrun';
      s.wallSide = side;
      s.wallTime = 0;
      s.wallNormal.copy(hit.normal);
      s.wallDir.copy(this.tmp);
      s.lastWallId = hit.box.id;
      s.wallStarted = true;
      s.jumpCutAvailable = false;

      const speed = Math.max(s.speed, TUNE.wallRunSpeed * 0.9);
      s.velocity.x = s.wallDir.x * speed;
      s.velocity.z = s.wallDir.z * speed;
      s.velocity.y = clamp(s.velocity.y + 2.6, 0.4, 3.4);
      return true;
    }
    return false;
  }

  private detachWall(s: PlayerState, cooldown: number): void {
    s.mode = 'air';
    s.wallSide = 0;
    s.wallTime = 0;
    s.wallCooldown = cooldown;
  }

  private tryVault(s: PlayerState, explicit: boolean): boolean {
    if (s.actionCooldown > 0) return false;
    const hit = this.physics.findVault(s, this.vaultHit);
    if (!hit) return false;

    if (!explicit) {
      // auto-vault only when actually running at the obstacle, and only once
      // we are close enough that the vault reads as a continuation of the run
      if (hit.gap > 1.15) return false;
      this.tmp.set(s.velocity.x, 0, s.velocity.z);
      if (this.tmp.lengthSq() < 1e-4) return false;
      if (this.tmp.normalize().dot(this.f) < 0.6) return false;
    }

    const landFloor = this.physics.world.groundUnder(hit.landX, hit.landZ, s.radius - 0.05, hit.top + 0.1, 2.8);
    const landY = landFloor === -Infinity ? hit.top : landFloor;

    s.actionFrom.copy(s.position);
    s.actionTo.set(hit.landX, landY + 0.02, hit.landZ);
    const entry = Math.max(s.speed, TUNE.vaultExitSpeed);
    // keep the crossing speed honest: a longer vault simply takes longer
    s.actionDuration = clamp(hit.travel / entry, 0.17, 0.42);
    s.actionExit.set(this.f.x * entry, 0.25, this.f.z * entry);
    s.mode = 'vault';
    s.actionTime = 0;
    s.velocity.set(0, 0, 0);
    return true;
  }

  private tryMantle(s: PlayerState): boolean {
    if (s.actionCooldown > 0) return false;
    const hit = this.physics.findLedge(s, this.ledgeHit);
    if (!hit) return false;
    s.actionFrom.copy(s.position);
    s.actionTo.set(hit.x, hit.top + 0.02, hit.z);
    const exitSpeed = Math.max(Math.min(s.speed, 8), TUNE.mantleExitSpeed);
    s.actionExit.set(this.f.x * exitSpeed, 0, this.f.z * exitSpeed);
    s.mode = 'mantle';
    s.actionTime = 0;
    s.actionDuration = TUNE.mantleTime;
    s.velocity.set(0, 0, 0);
    return true;
  }

  // ================================================================== helpers

  /**
   * Quake-style directional acceleration: only the component of velocity along
   * the wish direction is capped, so momentum carried in from a jump or a
   * slide survives and the player can curve a run without losing speed.
   */
  private accelerate(v: THREE.Vector3, dir: THREE.Vector3, maxSpeed: number, accel: number, dt: number): void {
    if (dir.lengthSq() < 1e-6) return;
    const current = v.x * dir.x + v.z * dir.z;
    const add = maxSpeed - current;
    if (add <= 0) return;
    const step = Math.min(accel * maxSpeed * dt, add);
    v.x += dir.x * step;
    v.z += dir.z * step;
  }

  private applyFriction(v: THREE.Vector3, friction: number, dt: number): void {
    const speed = Math.hypot(v.x, v.z);
    if (speed < 0.02) {
      v.x = v.z = 0;
      return;
    }
    const drop = Math.max(speed, 3.2) * friction * dt;
    const scale = Math.max(0, speed - drop) / speed;
    v.x *= scale;
    v.z *= scale;
  }

  private applyAirDrag(v: THREE.Vector3, dt: number): void {
    const speed = Math.hypot(v.x, v.z);
    if (speed <= TUNE.sprintSpeed) return;
    const scale = Math.max(TUNE.sprintSpeed, speed - TUNE.airDrag * speed * dt) / speed;
    v.x *= scale;
    v.z *= scale;
  }

  /** Collider height follows the posture, but only grows when there is room. */
  private updateHeight(s: PlayerState, dt: number): void {
    // Holding crouch on the ground ducks you down even when you are too slow
    // to slide, so a low gate is never a dead end.
    const low = s.mode === 'slide' || (s.wantsCrouch && s.mode === 'ground' && s.grounded);
    const target = low ? TUNE.slideHeight : TUNE.standHeight;
    if (target > s.height) {
      const next = damp(s.height, target, 19, dt);
      if (this.physics.hasHeadroom(s, next + 0.02)) s.height = next;
    } else {
      s.height = damp(s.height, target, 22, dt);
    }
  }

  private postStep(s: PlayerState, input: MoveInput, dt: number, prevVy: number): void {
    if (s.grounded && !s.wasGrounded) {
      s.justLanded = true;
      s.landImpact = clamp(-prevVy / 17, 0, 1.3);
      s.landTimer = 0.14;
      s.airTime = 0;
      s.lastWallId = -1;
      s.jumpCutAvailable = false;
      if (s.mode === 'air') s.mode = 'ground';
      // landing while holding crouch at speed rolls straight into a slide
      if (input.crouchHeld && s.slideCooldown <= 0
        && s.speed > TUNE.slideMinSpeed + 1 && s.mode !== 'slide') {
        this.startSlide(s);
      }
    }

    if (s.mode === 'ground' && s.grounded) {
      const stride = s.speed > TUNE.walkSpeed + 0.4 ? 2.35 : 1.75;
      s.footstepPhase += (s.speed * dt) / stride;
      if (s.footstepPhase >= 1) {
        s.footstepPhase -= 1;
        s.footstepTick = true;
      }
    } else if (s.mode === 'wallrun') {
      s.footstepPhase += (s.speed * dt) / 2.6;
      if (s.footstepPhase >= 1) {
        s.footstepPhase -= 1;
        s.footstepTick = true;
      }
    } else {
      s.footstepPhase = Math.min(s.footstepPhase + dt * 0.4, 0.92);
    }

    // safety: never let the collider end a step intersecting the floor
    if (s.grounded && s.velocity.y < 0) s.velocity.y = 0;
  }
}
