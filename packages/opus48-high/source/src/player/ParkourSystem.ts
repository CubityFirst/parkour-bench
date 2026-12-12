/**
 * ParkourSystem — the advanced movement verbs layered on top of the base
 * physics: sliding, wall running, vaulting and ledge mantling, plus the small
 * auto-step that keeps the player from snagging on low lips.
 *
 * Each method mutates the shared PlayerPhysics state and emits events for the
 * camera and audio to react to. Detection is intentionally forgiving — the
 * design brief prioritises consistent, readable movement over simulation.
 */

import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { PHYS, PlayerPhysics } from './PlayerPhysics';

export interface Intent {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

const UP = new THREE.Vector3(0, 1, 0);

export class ParkourSystem {
  private world: CollisionWorld;
  private tmpA = new THREE.Vector3();
  private tmpB = new THREE.Vector3();
  private tmpCenter = new THREE.Vector3();
  private tmpHalf = new THREE.Vector3();

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  // ---------------------------------------------------------------- SLIDE
  /** Begin a slide if sprinting fast on the ground. Returns true if started. */
  tryStartSlide(p: PlayerPhysics): boolean {
    if (p.sliding || p.scripted) return false;
    if (!p.onGround) return false;
    if (p.horizontalSpeed() < PHYS.walkSpeed * 0.9) return false;

    p.sliding = true;
    p.slideTimer = 0;
    p.height = PHYS.slideHeight;

    // Give a forward boost in the current travel direction.
    const speed = p.horizontalSpeed();
    if (speed > 0.1) {
      const boosted = Math.min(speed + PHYS.slideBoost, PHYS.slideSpeedCap);
      const scale = boosted / speed;
      p.velocity.x *= scale;
      p.velocity.z *= scale;
    }
    p.emit('slidestart', p.horizontalSpeed());
    return true;
  }

  /** Advance an active slide; ends it when slow, timed out, or key released. */
  updateSlide(p: PlayerPhysics, intent: Intent, dt: number) {
    if (!p.sliding) return;
    p.slideTimer += dt;

    // Friction + steering only bite on the ground; sliding off a ledge keeps
    // full momentum until landing.
    if (p.onGround) {
      p.applyFriction(PHYS.slideFriction, dt);
      if (intent.left || intent.right) {
        const right = p.right(this.tmpA);
        const steer = (intent.right ? 1 : 0) - (intent.left ? 1 : 0);
        p.velocity.x += right.x * steer * PHYS.slideSteer * dt;
        p.velocity.z += right.z * steer * PHYS.slideSteer * dt;
      }
    }

    const tooSlow = p.onGround && p.horizontalSpeed() < PHYS.slideMinSpeed;
    const timedOut = p.slideTimer > PHYS.slideMaxTime;
    const released = !intent.slideHeld;

    if (tooSlow || timedOut || released) {
      this.endSlide(p);
    }
  }

  /**
   * End the slide "intent". Height is raised back to standing lazily by
   * tryStandUp() once there's headroom, so sliding under a duct leaves the
   * player crouch-walking until they clear it rather than popping up into it.
   */
  endSlide(p: PlayerPhysics) {
    if (!p.sliding) return;
    p.sliding = false;
    p.emit('slideend');
  }

  /** Grow back to full standing height when there is room above. */
  tryStandUp(p: PlayerPhysics) {
    if (p.scripted || p.sliding) return;
    if (p.height >= PHYS.standHeight - 1e-3) return;
    this.tmpCenter.set(p.position.x, p.position.y + PHYS.standHeight / 2, p.position.z);
    this.tmpHalf.set(p.radius, PHYS.standHeight / 2, p.radius);
    if (this.world.isClear(this.tmpCenter, this.tmpHalf)) {
      p.height = PHYS.standHeight;
    }
  }

  // ------------------------------------------------------------- WALL RUN
  /**
   * Maintain or initiate a wall run. Returns true while attached so the
   * controller can swap in reduced gravity and skip normal ground friction.
   */
  updateWallRun(p: PlayerPhysics, intent: Intent, dt: number): boolean {
    if (p.scripted) return false;
    if (p.wallCooldown > 0) p.wallCooldown -= dt;

    if (p.wallRunning) {
      p.wallRunTimer += dt;
      const side = this.sideVector(p, p.wallSide, this.tmpA);
      const hit = this.world.probeWall(p.center(this.tmpCenter), p.half(this.tmpHalf), side, 0.6);

      const stillValid =
        hit !== null &&
        !p.onGround &&
        p.wallRunTimer < PHYS.wallRunMaxTime &&
        p.horizontalSpeed() > PHYS.wallRunMinSpeed * 0.6;

      if (!stillValid) {
        this.endWallRun(p);
        return false;
      }

      p.wallNormal.copy(hit.normal);

      // Tangent along the wall, aligned with travel direction.
      const tangent = this.tmpB.copy(p.wallNormal).cross(UP).normalize();
      const travelDot = tangent.x * p.velocity.x + tangent.z * p.velocity.z;
      if (travelDot < 0) tangent.multiplyScalar(-1);

      // Drive along the wall at a steady speed, with a gentle inward pull to
      // stay attached. Vertical velocity handled by reduced gravity (caller).
      const target = PHYS.wallRunForwardBoost;
      p.velocity.x = tangent.x * target - p.wallNormal.x * 1.4;
      p.velocity.z = tangent.z * target - p.wallNormal.z * 1.4;

      return true;
    }

    // --- Try to start a wall run ---
    if (p.onGround || p.wallCooldown > 0) return false;
    if (p.horizontalSpeed() < PHYS.wallRunMinSpeed) return false;
    if (!intent.forward) return false; // must be driving forward into the run

    // Probe both sides; prefer whichever wall is present.
    for (const s of [1, -1] as const) {
      const side = this.sideVector(p, s, this.tmpA);
      const hit = this.world.probeWall(p.center(this.tmpCenter), p.half(this.tmpHalf), side, 0.55);
      if (!hit) continue;

      // Must be moving roughly along the wall, not straight into it.
      const tangent = this.tmpB.copy(hit.normal).cross(UP).normalize();
      const along = Math.abs(tangent.x * p.velocity.x + tangent.z * p.velocity.z);
      if (along < PHYS.wallRunMinSpeed * 0.5) continue;

      p.wallRunning = true;
      p.wallSide = s;
      p.wallRunTimer = 0;
      p.wallNormal.copy(hit.normal);
      if (p.velocity.y < 0) p.velocity.y *= 0.3; // soften a descending latch
      p.velocity.y += PHYS.wallRunUpImpulse;
      p.emit('wallstart', p.horizontalSpeed());
      return true;
    }
    return false;
  }

  /** Jump away from the wall; combines outward push, lift and along-wall speed. */
  wallJump(p: PlayerPhysics) {
    if (!p.wallRunning) return;
    const tangent = this.tmpB.copy(p.wallNormal).cross(UP).normalize();
    const travelDot = tangent.x * p.velocity.x + tangent.z * p.velocity.z;
    if (travelDot < 0) tangent.multiplyScalar(-1);

    p.velocity.x = p.wallNormal.x * PHYS.wallJumpOut + tangent.x * 6.5;
    p.velocity.z = p.wallNormal.z * PHYS.wallJumpOut + tangent.z * 6.5;
    p.velocity.y = PHYS.wallJumpUp;
    this.endWallRun(p);
    p.emit('walljump', 1);
  }

  private endWallRun(p: PlayerPhysics) {
    if (!p.wallRunning) return;
    p.wallRunning = false;
    p.wallCooldown = PHYS.wallReattachCooldown;
    p.wallSide = 0;
  }

  private sideVector(p: PlayerPhysics, side: number, out: THREE.Vector3): THREE.Vector3 {
    // side = +1 => wall on the right, -1 => wall on the left
    const right = p.right(out);
    return right.multiplyScalar(side);
  }

  // --------------------------------------------------------- VAULT / MANTLE
  /**
   * Attempt a vault (over a low obstacle) or a mantle (onto a higher ledge).
   * Vault is offered on demand (E) or automatically when running into a low
   * obstacle; mantle triggers when airborne and just below a reachable edge.
   */
  tryVaultOrMantle(p: PlayerPhysics, intent: Intent, auto: boolean) {
    if (p.scripted || p.sliding || p.wallRunning) return;

    const fwd = p.forward(this.tmpA);
    const speed = p.horizontalSpeed();

    // --- Vault: low obstacle ahead, moving forward ---
    // On E the player can clear taller obstacles; automatic vaulting only kicks
    // in for genuinely low props so it never steals an intended jump.
    const vaultMaxTop = intent.vaultPressed ? PHYS.vaultMaxTop : 1.05;
    if (speed > PHYS.walkSpeed * 0.7 || intent.vaultPressed) {
      const ledge = this.world.probeLedge(
        p.center(this.tmpCenter),
        p.half(this.tmpHalf),
        fwd,
        PHYS.vaultReach,
        PHYS.vaultMinTop,
        vaultMaxTop,
      );
      if (ledge && (intent.vaultPressed || auto)) {
        // Land just past the obstacle, preserving forward momentum.
        const to = this.tmpB
          .copy(p.position)
          .addScaledVector(fwd, PHYS.vaultReach + 1.3);
        to.y = p.position.y;
        this.startScripted(p, 'vault', to, PHYS.vaultTime, ledge.top - p.position.y + 0.3);
        return;
      }
    }

    // --- Mantle: higher ledge just ahead while airborne / pressing in ---
    if (!p.onGround || intent.vaultPressed) {
      const ledge = this.world.probeLedge(
        p.center(this.tmpCenter),
        p.half(this.tmpHalf),
        fwd,
        PHYS.mantleReach,
        PHYS.mantleMinTop,
        PHYS.mantleMaxTop,
      );
      if (ledge) {
        const to = this.tmpB
          .copy(p.position)
          .addScaledVector(fwd, p.radius + 0.6);
        to.y = ledge.top + 0.02;
        // Confirm there's standing room on top of the ledge.
        this.tmpCenter.set(to.x, to.y + PHYS.standHeight / 2, to.z);
        this.tmpHalf.set(p.radius * 0.95, PHYS.standHeight / 2, p.radius * 0.95);
        if (this.world.isClear(this.tmpCenter, this.tmpHalf)) {
          this.startScripted(p, 'mantle', to, PHYS.mantleTime, ledge.top - p.position.y + 0.3);
        }
      }
    }
  }

  private startScripted(
    p: PlayerPhysics,
    type: 'vault' | 'mantle',
    to: THREE.Vector3,
    duration: number,
    arc: number,
  ) {
    if (type === 'mantle' && p.sliding) return;
    p.scripted = {
      type,
      from: p.position.clone(),
      to: to.clone(),
      elapsed: 0,
      duration,
      arc: Math.max(0.2, arc),
    };
    // Preserve a memory of speed to restore momentum on exit.
    (p.scripted as any).exitSpeed = Math.max(p.horizontalSpeed(), PHYS.walkSpeed);
    p.height = PHYS.standHeight;
    p.emit(type, p.horizontalSpeed());
  }

  /** Advance a scripted vault/mantle. Returns true while still running. */
  updateScripted(p: PlayerPhysics, dt: number): boolean {
    if (!p.scripted) return false;
    const s = p.scripted;
    s.elapsed += dt;
    const t = Math.min(1, s.elapsed / s.duration);
    const ease = t * t * (3 - 2 * t); // smoothstep

    // Position along path + a vertical arc so the move reads physically.
    p.position.lerpVectors(s.from, s.to, ease);
    const arcLift = Math.sin(Math.PI * t) * s.arc * 0.5;
    p.position.y += arcLift;

    // Reflect the motion in velocity so the HUD speed / FOV stay continuous
    // (physics integration is skipped while scripted, so this is display-only).
    const exitSpeed = (s as any).exitSpeed ?? PHYS.walkSpeed;
    const dir = this.tmpB.set(s.to.x - s.from.x, 0, s.to.z - s.from.z);
    if (dir.lengthSq() > 1e-4) {
      dir.normalize();
      p.velocity.x = dir.x * exitSpeed;
      p.velocity.z = dir.z * exitSpeed;
    }

    if (t >= 1) {
      p.position.copy(s.to);
      const fwd = p.forward(this.tmpA);
      const exitSpeed = (s as any).exitSpeed ?? PHYS.walkSpeed;
      p.velocity.set(fwd.x * exitSpeed, 0, fwd.z * exitSpeed);
      p.scripted = null;
      return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- STEP UP
  /** Lift the player over a small lip they're pressed against while grounded. */
  tryStepUp(p: PlayerPhysics, blockedX: boolean, blockedZ: boolean) {
    if (!p.onGround || p.sliding || p.scripted) return;
    if (!blockedX && !blockedZ) return;
    if (p.horizontalSpeed() < 0.5) return;

    const dir = this.tmpA.set(p.velocity.x, 0, p.velocity.z);
    if (dir.lengthSq() < 0.01) return;
    dir.normalize();

    const ledge = this.world.probeLedge(
      p.center(this.tmpCenter),
      p.half(this.tmpHalf),
      dir,
      0.4,
      0.05,
      PHYS.stepUpMax,
    );
    if (!ledge) return;

    // Room to stand on the step?
    const lift = ledge.top - p.position.y;
    this.tmpCenter.set(
      p.position.x + dir.x * 0.3,
      ledge.top + p.height / 2 + 0.02,
      p.position.z + dir.z * 0.3,
    );
    this.tmpHalf.set(p.radius * 0.95, p.height / 2, p.radius * 0.95);
    if (this.world.isClear(this.tmpCenter, this.tmpHalf)) {
      p.position.y += lift + 0.02;
      p.position.x += dir.x * 0.08;
      p.position.z += dir.z * 0.08;
    }
  }
}
