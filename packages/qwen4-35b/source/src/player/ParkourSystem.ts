import * as THREE from 'three';
import { Collider } from '../world/CollisionWorld';
import { PlayerPhysics, MOVE } from './PlayerPhysics';

export type ParkourAction = 'none' | 'vault' | 'mantle';

interface VaultAnim {
  t: number;
  duration: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  lift: number;
}

interface MantleAnim {
  t: number;
  duration: number;
  start: THREE.Vector3;
  control: THREE.Vector3;
  end: THREE.Vector3;
}

/**
 * All special parkour moves: sliding, wall-running, vaulting and ledge
 * mantling. This system reads/writes the shared PlayerPhysics body and is
 * driven once per fixed physics step by the PlayerController.
 *
 * Design goal: consistent, forgiving behaviour over physical purity —
 * generous detection windows, short cooldowns against exploits.
 */
export class ParkourSystem {
  // --- sliding ---
  public sliding = false;
  private slideTime = 0;

  // --- wall running ---
  public wallRunning = false;
  public wallRunNormal = new THREE.Vector3();
  private wallRunTimeLeft = 0;
  private wallRunCollider: Collider | null = null;
  private lastWallRunCollider: Collider | null = null;
  private lastWallRunEndTime = -100;
  private wallRunEndAnyTime = -100;

  // --- vault / mantle animations ---
  public vaultActive = false;
  public vaultProgress = 0;
  private vaultAnim: VaultAnim | null = null;
  private vaultCooldownUntil = -100;

  public mantleActive = false;
  private mantleAnim: MantleAnim | null = null;

  constructor(private physics: PlayerPhysics) {}

  public get anyAnimationActive(): boolean {
    return this.vaultActive || this.mantleActive;
  }

  // ------------------------------------------------------------------ slide

  public updateSlide(dt: number, slideHeld: boolean): void {
    const p = this.physics;

    if (!this.sliding) {
      if (
        slideHeld &&
        p.grounded &&
        !this.wallRunning &&
        !this.vaultActive &&
        !this.mantleActive &&
        p.speedXZ > 3.4
      ) {
        this.sliding = true;
        this.slideTime = 0;
        p.height = MOVE.slideHeight;
        this.onSlideStart?.();
      }
      return;
    }

    // --- already sliding ---
    this.slideTime += dt;

    // Momentum-preserving friction: exponential decay toward slideMinSpeed.
    const sp = p.speedXZ;
    if (sp > MOVE.slideMinSpeed) {
      const factor = Math.exp(-MOVE.slideFriction * dt);
      const newSp = MOVE.slideMinSpeed + (sp - MOVE.slideMinSpeed) * factor;
      const scale = newSp / sp;
      p.velocity.x *= scale;
      p.velocity.z *= scale;
    }

    const wantUp =
      (!slideHeld && this.slideTime > 0.22) ||
      this.slideTime > MOVE.slideMaxTime ||
      p.speedXZ < 2.8;

    if (wantUp) {
      this.tryStandUp(true);
    } else if (!p.grounded) {
      // walked off a ledge mid-slide — stand up in the air if there is room
      this.tryStandUp(false);
    }
  }

  /** Restore standing height if (and only if) there is headroom. */
  private tryStandUp(force: boolean): void {
    const p = this.physics;
    const clear = p.world.isSpaceClear(
      p.position.x,
      p.position.y + MOVE.slideHeight,
      p.position.z,
      p.halfWidth,
      MOVE.standHeight - MOVE.slideHeight
    );
    if (clear || (!force && p.grounded)) {
      this.sliding = false;
      p.height = MOVE.standHeight;
      this.slideTime = 0;
    } else if (force) {
      // Still under an obstacle — keep sliding (crawl) until there is room.
      this.slideTime = 0;
    }
  }

  /** Called when the player jumps out of a slide. */
  public endSlideOnJump(): void {
    const p = this.physics;
    const clear = p.world.isSpaceClear(
      p.position.x,
      p.position.y + MOVE.slideHeight,
      p.position.z,
      p.halfWidth,
      MOVE.standHeight - MOVE.slideHeight
    );
    if (clear) {
      this.sliding = false;
      p.height = MOVE.standHeight;
    } else {
      // Under a low obstacle: stay low until landing in the open.
      this.sliding = false;
      p.height = MOVE.slideHeight;
      this.pendingStandUp = true;
    }
    this.slideTime = 0;
  }

  private pendingStandUp = false;

  /** After landing, restore standing height if the head is clear. */
  public updatePendingStandUp(): void {
    if (!this.pendingStandUp) return;
    const p = this.physics;
    if (p.grounded) {
      const clear = p.world.isSpaceClear(
        p.position.x,
        p.position.y + MOVE.slideHeight,
        p.position.z,
        p.halfWidth,
        MOVE.standHeight - MOVE.slideHeight
      );
      if (clear) {
        this.pendingStandUp = false;
        p.height = MOVE.standHeight;
      }
    }
  }

  // ------------------------------------------------------------- wall run

  public tryStartWallRun(): boolean {
    const p = this.physics;
    if (
      this.wallRunning ||
      this.vaultActive ||
      this.mantleActive ||
      p.grounded
    ) {
      return false;
    }
    if (p.speedXZ < 6.0) return false;
    const contact = p.wallContact;
    if (!contact || p.simTime - contact.time > 0.15) return false;
    const c = contact.collider;
    if (!c.wallRunnable) return false;

    // Anti-exploit cooldowns
    if (p.simTime - this.wallRunEndAnyTime < 0.3) return false;
    if (
      c === this.lastWallRunCollider &&
      p.simTime - this.lastWallRunEndTime < 1.0
    ) {
      return false;
    }

    // Must be moving toward or along the wall (not away from it).
    const n = contact.normal;
    const v = new THREE.Vector3(p.velocity.x, 0, p.velocity.z);
    const speed = v.length();
    if (speed < 6.0) return false;
    const vDir = v.clone().divideScalar(speed);
    const intoWall = -vDir.dot(n);
    if (intoWall < -0.25) return false;

    // Require meaningful motion along the wall tangent.
    const vn = vDir.dot(n);
    const tangent = vDir.clone().addScaledVector(n, -vn);
    if (tangent.length() < 0.4) return false;

    this.wallRunning = true;
    this.wallRunNormal.copy(n);
    this.wallRunCollider = c;
    this.wallRunTimeLeft = 1.9;
    // Neutralise fall speed (and cap climb) for a clean, controlled start —
    // even when the run began after sprinting off a ledge.
    p.velocity.y = THREE.MathUtils.clamp(p.velocity.y, 0.5, 2.0);
    this.onWallRunStart?.();
    return true;
  }

  public updateWallRun(dt: number): void {
    const p = this.physics;
    this.wallRunTimeLeft -= dt;

    if (this.wallRunTimeLeft <= 0 || p.speedXZ < 4.5 || p.grounded) {
      this.endWallRun();
      return;
    }

    // Altitude hold: runners climb slightly instead of sinking, so a run
    // started after leaping off a ledge still reaches the far rooftop.
    const targetVy = 1.8;
    p.velocity.y += (targetVy - p.velocity.y) * Math.min(1, dt * 10);

    // Lose the wall if it falls away (probe just outside the body).
    const cx = p.position.x - this.wallRunNormal.x * (p.halfWidth + 0.15);
    const cy = p.position.y;
    const cz = p.position.z - this.wallRunNormal.z * (p.halfWidth + 0.15);
    const hit = p.world.rayBoxHit(
      cx,
      cy,
      cz,
      -this.wallRunNormal.x,
      -this.wallRunNormal.z,
      0.75,
      [0.3, 0.9, 1.5]
    );
    if (!hit) this.endWallRun();
  }

  public wallRunJump(): void {
    if (!this.wallRunning) return;
    const p = this.physics;
    p.velocity.y = MOVE.jumpVelocity * 0.96;
    p.velocity.x += this.wallRunNormal.x * 4.2;
    p.velocity.z += this.wallRunNormal.z * 4.2;
    this.endWallRun();
    this.onWallRunJump?.();
  }

  private endWallRun(): void {
    if (!this.wallRunning) return;
    this.wallRunning = false;
    this.lastWallRunCollider = this.wallRunCollider;
    this.lastWallRunEndTime = this.physics.simTime;
    this.wallRunEndAnyTime = this.physics.simTime;
    this.wallRunCollider = null;
  }

  // ----------------------------------------------------------------- vault

  /**
   * Attempt to vault the obstacle in front of the player.
   * @param manual true when triggered by the E key (higher obstacles allowed)
   */
  public tryStartVault(fwd: THREE.Vector3, manual: boolean): boolean {
    const p = this.physics;
    if (this.vaultActive || this.mantleActive) return false;
    if (p.simTime < this.vaultCooldownUntil) return false;
    if (!p.grounded && p.simTime - p.lastGroundedTime > MOVE.coyoteTime) return false;

    const feet = p.position.y;
    const chestY = feet + 0.45;
    const c = p.world.rayBoxHit(
      p.position.x,
      chestY,
      p.position.z,
      fwd.x,
      fwd.z,
      0.9,
      [0.0, 0.55]
    );
    if (!c || !c.vaultable) return false;

    const top = c.max.y - feet;
    if (top < 0.45 || top > 2.3) return false; // too low: step-up; too high: wall
    if (!manual && (top > 1.5 || p.speedXZ < 5.0)) return false;

    // Where do we land on the far side?
    const span = rayBoxXZSpan(p.position.x, p.position.z, fwd.x, fwd.z, c);
    if (!span) return false;
    const endX = p.position.x + fwd.x * (span.tFar + 0.85);
    const endZ = p.position.z + fwd.z * (span.tFar + 0.85);
    const groundTop = p.world.groundBelow(endX, endZ, p.halfWidth, c.max.y + 0.6, 8);
    if (groundTop === null) return false; // would vault into the void
    if (!p.world.isSpaceClear(endX, groundTop + 0.05, endZ, p.halfWidth, MOVE.standHeight)) {
      return false;
    }

    const start = p.position.clone();
    const end = new THREE.Vector3(endX, groundTop, endZ);
    const peak = Math.max(start.y, c.max.y) + 0.34;
    const lift = Math.max(0.12, peak - Math.max(start.y, end.y));
    const depth = span.tFar - Math.max(0, span.tNear);

    this.vaultAnim = {
      t: 0,
      duration: THREE.MathUtils.clamp(0.3 + depth * 0.09, 0.3, 0.52),
      start,
      end,
      lift,
    };
    this.vaultActive = true;
    this.vaultProgress = 0;

    // Preserve momentum through the vault.
    p.grounded = false;
    p.velocity.y = 0;
    this.onVaultStart?.();
    return true;
  }

  public updateVault(dt: number): boolean {
    if (!this.vaultActive || !this.vaultAnim) return false;
    const p = this.physics;
    const a = this.vaultAnim;
    a.t += dt / a.duration;
    const t = Math.min(1, a.t);
    const s = t * t * (3 - 2 * t); // smoothstep

    p.position.x = THREE.MathUtils.lerp(a.start.x, a.end.x, s);
    p.position.z = THREE.MathUtils.lerp(a.start.z, a.end.z, s);
    p.position.y =
      THREE.MathUtils.lerp(a.start.y, a.end.y, t) + Math.sin(Math.PI * t) * a.lift;
    p.velocity.y = 0;
    this.vaultProgress = Math.sin(Math.PI * t);

    if (a.t >= 1) {
      p.position.copy(a.end);
      p.velocity.y = -0.6;
      this.vaultActive = false;
      this.vaultAnim = null;
      this.vaultProgress = 0;
      this.vaultCooldownUntil = p.simTime + 0.3;
      return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- mantle

  /**
   * Ledge recovery: when airborne close to a wall whose top is grabbable,
   * smoothly pull the player up and onto it.
   */
  public tryStartMantle(fwd: THREE.Vector3): boolean {
    const p = this.physics;
    if (this.mantleActive || this.vaultActive || this.wallRunning) return false;
    if (p.grounded) return false;
    if (p.velocity.y > 2.5) return false; // only when not rocketing upward
    if (p.speedXZ < 1.2) return false;

    const feet = p.position.y;
    const c = p.world.rayBoxHit(
      p.position.x,
      feet,
      p.position.z,
      fwd.x,
      fwd.z,
      0.8,
      [0.4, 1.0, 1.6]
    );
    if (!c) return false;

    const ledgeTop = c.max.y;
    const rise = ledgeTop - feet;
    if (rise < 0.55 || rise > 2.7) return false;
    // The wall must extend below hand level to grab (no floating panels).
    if (c.min.y > feet + 0.6) return false;

    const span = rayBoxXZSpan(p.position.x, p.position.z, fwd.x, fwd.z, c);
    if (!span) return false;

    // Land just past the NEAR face of the ledge (buildings are huge boxes —
    // using the far face here would throw the player across the whole roof).
    const endX = p.position.x + fwd.x * (span.tNear + 0.9);
    const endZ = p.position.z + fwd.z * (span.tNear + 0.9);
    const groundTop = p.world.groundBelow(endX, endZ, p.halfWidth, ledgeTop + 0.4, 9);
    if (groundTop === null) return false;
    if (groundTop < ledgeTop - 4.5) return false; // don't mantle into a huge drop
    if (!p.world.isSpaceClear(endX, groundTop + 0.05, endZ, p.halfWidth, MOVE.standHeight)) {
      return false;
    }

    const start = p.position.clone();
    const end = new THREE.Vector3(endX, groundTop, endZ);
    const control = new THREE.Vector3(
      p.position.x + fwd.x * (span.tNear + 0.25),
      Math.max(ledgeTop, groundTop) + 0.22,
      p.position.z + fwd.z * (span.tNear + 0.25)
    );

    this.mantleAnim = { t: 0, duration: 0.42, start, control, end };
    this.mantleActive = true;
    p.grounded = false;
    p.velocity.y = 0;
    this.onMantleStart?.();
    return true;
  }

  public updateMantle(dt: number): boolean {
    if (!this.mantleActive || !this.mantleAnim) return false;
    const p = this.physics;
    const a = this.mantleAnim;
    a.t += dt / a.duration;
    const t = Math.min(1, a.t);

    // Quadratic bezier: rise over the ledge, then settle onto the surface.
    const mt = 1 - t;
    p.position.x =
      mt * mt * a.start.x + 2 * mt * t * a.control.x + t * t * a.end.x;
    p.position.z =
      mt * mt * a.start.z + 2 * mt * t * a.control.z + t * t * a.end.z;
    p.position.y =
      mt * mt * a.start.y + 2 * mt * t * a.control.y + t * t * a.end.y;
    p.velocity.y = 0;

    if (a.t >= 1) {
      p.position.copy(a.end);
      // Mantling bleeds a little momentum — it's a recovery move.
      p.velocity.x *= 0.45;
      p.velocity.z *= 0.45;
      p.velocity.y = 0;
      this.mantleActive = false;
      this.mantleAnim = null;
      return false;
    }
    return true;
  }

  /** Full reset (respawn). */
  public reset(): void {
    this.sliding = false;
    this.slideTime = 0;
    this.pendingStandUp = false;
    this.wallRunning = false;
    this.wallRunCollider = null;
    this.vaultActive = false;
    this.vaultAnim = null;
    this.vaultProgress = 0;
    this.vaultCooldownUntil = -100;
    this.mantleActive = false;
    this.mantleAnim = null;
  }

  // ---- event hooks (wired by the controller) ----
  public onSlideStart?: () => void;
  public onWallRunStart?: () => void;
  public onWallRunJump?: () => void;
  public onVaultStart?: () => void;
  public onMantleStart?: () => void;
}

/**
 * 2D slab test: distance interval [tNear, tFar] where the ray from
 * (ox, oz) along (dx, dz) intersects the collider's horizontal footprint.
 */
function rayBoxXZSpan(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  c: Collider
): { tNear: number; tFar: number } | null {
  let tNear = -Infinity;
  let tFar = Infinity;

  const test = (o: number, d: number, min: number, max: number): boolean => {
    if (Math.abs(d) < 1e-8) {
      return o >= min && o <= max;
    }
    let t1 = (min - o) / d;
    let t2 = (max - o) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tNear = Math.max(tNear, t1);
    tFar = Math.min(tFar, t2);
    return tFar >= tNear;
  };

  if (!test(ox, dx, c.min.x, c.max.x)) return null;
  if (!test(oz, dz, c.min.z, c.max.z)) return null;
  if (tFar < Math.max(0, tNear)) return null;
  return { tNear: Math.max(0, tNear), tFar };
}