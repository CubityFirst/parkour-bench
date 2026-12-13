import * as THREE from 'three';
import {
  CollisionWorld,
  LedgeMantleCandidate,
  VaultCandidate,
  WallRunCandidate,
  ZiplineDef,
} from '../world/CollisionWorld';
import { PHYSICS, PlayerPhysics } from './PlayerPhysics';

export interface ActiveWallRun {
  wallId: string;
  side: -1 | 1;
  normalX: number;
  normalZ: number;
  tangentX: number;
  tangentZ: number;
  elapsed: number;
}

export interface ActiveVault {
  startPos: THREE.Vector3;
  apexPos: THREE.Vector3;
  endPos: THREE.Vector3;
  forwardX: number;
  forwardZ: number;
  exitSpeed: number;
  endGrounded: boolean;
  elapsed: number;
  duration: number;
}

export interface ActiveMantle {
  startPos: THREE.Vector3;
  midPos: THREE.Vector3;
  endPos: THREE.Vector3;
  forwardX: number;
  forwardZ: number;
  elapsed: number;
  duration: number;
}

export interface ActiveZipline {
  zipline: ZiplineDef;
  t: number;
  length: number;
  dir: THREE.Vector3;
}

export interface ParkourCallbacks {
  onSlideStart?: () => void;
  onWallRunStart?: (side: -1 | 1) => void;
  onWallJump?: () => void;
  onVaultStart?: () => void;
  onMantleStart?: () => void;
  onZiplineStart?: () => void;
  onZiplineEnd?: () => void;
}

/**
 * Coordinates all Mirror's Edge-inspired parkour transitions:
 * Sliding, Left/Right Wall-Running, Vaulting, Ledge Mantling, and Ziplining.
 */
export class ParkourSystem {
  public isSliding = false;
  public isCrouching = false;
  public slideBoostCooldown = 0;
  public slideTimer = 0;

  public wallRun: ActiveWallRun | null = null;
  public lastWallId: string | null = null;
  public wallCooldown = 0;

  public vault: ActiveVault | null = null;
  public vaultBufferTimer = 0;

  public mantle: ActiveMantle | null = null;

  public zipline: ActiveZipline | null = null;
  public lastZiplineId: string | null = null;
  public ziplineCooldown = 0;

  public availableVault: VaultCandidate | null = null;
  public availableZipline = false;

  public reset(): void {
    this.isSliding = false;
    this.isCrouching = false;
    this.slideBoostCooldown = 0;
    this.slideTimer = 0;
    this.wallRun = null;
    this.lastWallId = null;
    this.wallCooldown = 0;
    this.vault = null;
    this.vaultBufferTimer = 0;
    this.mantle = null;
    this.zipline = null;
    this.lastZiplineId = null;
    this.ziplineCooldown = 0;
    this.availableVault = null;
    this.availableZipline = false;
  }

  public isLockedInSequence(): boolean {
    return this.vault !== null || this.mantle !== null || this.zipline !== null;
  }

  public tickTimers(dt: number, grounded: boolean): void {
    if (this.slideBoostCooldown > 0) this.slideBoostCooldown = Math.max(0, this.slideBoostCooldown - dt);
    if (this.wallCooldown > 0) this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    if (this.vaultBufferTimer > 0) this.vaultBufferTimer = Math.max(0, this.vaultBufferTimer - dt);
    if (this.ziplineCooldown > 0) this.ziplineCooldown = Math.max(0, this.ziplineCooldown - dt);
    if (grounded) {
      // Touching ground clears same-wall restriction cleanly
      this.lastWallId = null;
      this.wallCooldown = 0;
    }
  }

  /**
   * Starts a high-momentum slide (or low crouch if moving slowly).
   */
  public tryStartSlide(physics: PlayerPhysics, yaw: number, callbacks: ParkourCallbacks): boolean {
    if (!physics.grounded || this.isLockedInSequence() || this.wallRun) return false;
    if (this.isSliding) return false;

    const speed = physics.getHorizontalSpeed();
    if (speed >= PHYSICS.SLIDE_MIN_ENTRY_SPEED) {
      this.isSliding = true;
      this.isCrouching = false;
      this.slideTimer = 0;
      physics.currentHeight = PHYSICS.SLIDE_HEIGHT;

      // Apply crisp entry momentum burst if cooldown is ready
      if (this.slideBoostCooldown <= 0) {
        const boost = Math.min(PHYSICS.SLIDE_BOOST, Math.max(0, PHYSICS.MAX_FLOW_SPEED - speed));
        const dirX = speed > 0.1 ? physics.velocity.x / speed : -Math.sin(yaw);
        const dirZ = speed > 0.1 ? physics.velocity.z / speed : -Math.cos(yaw);
        physics.velocity.x += dirX * boost;
        physics.velocity.z += dirZ * boost;
        this.slideBoostCooldown = PHYSICS.SLIDE_BOOST_COOLDOWN;
      }
      callbacks.onSlideStart?.();
      return true;
    }

    // Below slide threshold: crouch smoothly so Ctrl/C still fits under low obstacles
    this.isCrouching = true;
    physics.currentHeight = PHYSICS.SLIDE_HEIGHT;
    return true;
  }

  public updateSlide(
    physics: PlayerPhysics,
    world: CollisionWorld,
    wishX: number,
    wishZ: number,
    wishMag: number,
    slideHeld: boolean,
    dt: number
  ): void {
    const hasHeadroom = world.hasStandingHeadroom(physics.position.x, physics.position.y, physics.position.z);

    if (this.isSliding) {
      this.slideTimer += dt;
      physics.currentHeight = PHYSICS.SLIDE_HEIGHT;

      // Apply low slide friction while allowing subtle directional steering
      const speed = physics.getHorizontalSpeed();
      if (speed > 0.05) {
        const frictionDrop = PHYSICS.SLIDE_FRICTION * dt;
        const nextSpeed = Math.max(0, speed - frictionDrop);
        const scale = nextSpeed / speed;
        physics.velocity.x *= scale;
        physics.velocity.z *= scale;
      }

      if (wishMag > 0.1) {
        physics.velocity.x += wishX * PHYSICS.SLIDE_STEER_ACCEL * dt;
        physics.velocity.z += wishZ * PHYSICS.SLIDE_STEER_ACCEL * dt;
      }

      const newSpeed = physics.getHorizontalSpeed();

      // If underneath a low duct with very low speed, keep subtle crawl velocity if holding forward
      if (!hasHeadroom && wishMag > 0.1 && newSpeed < 3.6) {
        physics.velocity.x = wishX * 3.6;
        physics.velocity.z = wishZ * 3.6;
      }

      // Exit slide when button released or slowed down — ONLY when there is standing headroom!
      const wantsExit = !slideHeld || newSpeed < PHYSICS.SLIDE_MIN_EXIT_SPEED || !physics.grounded;
      if (wantsExit) {
        if (!physics.grounded) {
          this.isSliding = false;
          if (hasHeadroom) {
            physics.currentHeight = PHYSICS.STAND_HEIGHT;
          } else {
            this.isCrouching = true;
          }
        } else if (hasHeadroom) {
          if (slideHeld && newSpeed < PHYSICS.SLIDE_MIN_EXIT_SPEED) {
            // Stay crouched if still holding Ctrl/C after sliding to a stop
            this.isSliding = false;
            this.isCrouching = true;
          } else {
            this.isSliding = false;
            this.isCrouching = false;
            physics.currentHeight = PHYSICS.STAND_HEIGHT;
          }
        } else {
          // Trapped beneath low duct: transition smoothly to low crouch crawl until clear
          if (newSpeed < PHYSICS.SLIDE_MIN_EXIT_SPEED) {
            this.isSliding = false;
            this.isCrouching = true;
          }
        }
      }
      return;
    }

    if (this.isCrouching) {
      physics.currentHeight = PHYSICS.SLIDE_HEIGHT;
      if (!slideHeld && hasHeadroom) {
        this.isCrouching = false;
        physics.currentHeight = PHYSICS.STAND_HEIGHT;
      } else if (physics.grounded) {
        // Slow crouched movement under low vents
        const targetSpeed = wishMag > 0.05 ? 3.8 : 0;
        const targetVx = wishX * targetSpeed;
        const targetVz = wishZ * targetSpeed;
        const step = Math.min(1, dt * 16);
        physics.velocity.x += (targetVx - physics.velocity.x) * step;
        physics.velocity.z += (targetVz - physics.velocity.z) * step;
      }
    }
  }

  public canStandUp(physics: PlayerPhysics, world: CollisionWorld): boolean {
    return world.hasStandingHeadroom(physics.position.x, physics.position.y, physics.position.z);
  }

  /**
   * Attempts to initiate a left or right wall run when airborne beside a runnable wall.
   */
  public tryStartWallRun(
    physics: PlayerPhysics,
    world: CollisionWorld,
    yaw: number,
    forwardInput: number,
    callbacks: ParkourCallbacks
  ): boolean {
    if (physics.grounded || this.wallRun || this.isLockedInSequence()) return false;
    if (forwardInput <= 0.05) return false;
    if (physics.velocity.y < -8.5) return false;

    const horizSpeed = physics.getHorizontalSpeed();
    if (horizSpeed < PHYSICS.WALLRUN_MIN_SPEED) return false;

    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);

    const candidate: WallRunCandidate | null = world.findWallRunCandidate(
      physics.position,
      forwardX,
      forwardZ,
      physics.velocity.x,
      physics.velocity.z,
      this.lastWallId,
      this.wallCooldown
    );
    if (!candidate) return false;

    // Exit crouch/slide cleanly if headroom permits
    this.isSliding = false;
    this.isCrouching = false;
    physics.currentHeight = PHYSICS.STAND_HEIGHT;

    this.wallRun = {
      wallId: candidate.collider.id,
      side: candidate.side,
      normalX: candidate.normalX,
      normalZ: candidate.normalZ,
      tangentX: candidate.tangentX,
      tangentZ: candidate.tangentZ,
      elapsed: 0,
    };

    // Snap smoothly to wall plane
    if (candidate.snapX !== null) physics.position.x = candidate.snapX;
    if (candidate.snapZ !== null) physics.position.z = candidate.snapZ;

    // Maintain exhilarating forward speed along the wall with a subtle upward start arc
    const runSpeed = Math.max(horizSpeed, PHYSICS.WALLRUN_TARGET_SPEED);
    physics.velocity.x = candidate.tangentX * runSpeed;
    physics.velocity.z = candidate.tangentZ * runSpeed;
    physics.velocity.y = Math.max(physics.velocity.y * 0.45, PHYSICS.WALLRUN_INITIAL_VY);
    physics.sprintBlend = 1;

    callbacks.onWallRunStart?.(candidate.side);
    return true;
  }

  public updateWallRun(
    physics: PlayerPhysics,
    world: CollisionWorld,
    yaw: number,
    forwardInput: number,
    jumpJustPressed: boolean,
    dt: number,
    callbacks: ParkourCallbacks
  ): boolean {
    if (!this.wallRun) return false;

    const wr = this.wallRun;
    wr.elapsed += dt;

    // Wall jump! Launch cleanly away from the wall and forward
    if (jumpJustPressed) {
      const lookX = -Math.sin(yaw);
      const lookZ = -Math.cos(yaw);
      // Blend tangent and player look direction so jumping off feels intuitive
      let fwdX = wr.tangentX * 0.72 + lookX * 0.28;
      let fwdZ = wr.tangentZ * 0.72 + lookZ * 0.28;
      const flen = Math.hypot(fwdX, fwdZ) || 1;
      fwdX /= flen;
      fwdZ /= flen;

      physics.velocity.x = fwdX * PHYSICS.WALLJUMP_FORWARD_SPEED + wr.normalX * PHYSICS.WALLJUMP_NORMAL_SPEED;
      physics.velocity.z = fwdZ * PHYSICS.WALLJUMP_FORWARD_SPEED + wr.normalZ * PHYSICS.WALLJUMP_NORMAL_SPEED;
      physics.velocity.y = PHYSICS.WALLJUMP_UP_SPEED;
      physics.sprintBlend = 1;

      this.endWallRun(true);
      callbacks.onWallJump?.();
      return false;
    }

    // Verify we are still alongside the same wall surface
    const stillOnWall = this.isStillBesideWall(physics.position, world, wr);
    if (!stillOnWall || wr.elapsed >= PHYSICS.WALLRUN_MAX_DURATION || forwardInput < -0.1) {
      // Gentle outward nudge when wall ends so player doesn't snag the corner
      physics.velocity.x += wr.normalX * 1.4;
      physics.velocity.z += wr.normalZ * 1.4;
      this.endWallRun(true);
      return false;
    }

    // Keep consistent wall-run speed and reduced arc gravity
    const runSpeed = Math.max(physics.getHorizontalSpeed(), PHYSICS.WALLRUN_TARGET_SPEED);
    physics.velocity.x = wr.tangentX * runSpeed - wr.normalX * 1.2;
    physics.velocity.z = wr.tangentZ * runSpeed - wr.normalZ * 1.2;
    physics.velocity.y -= PHYSICS.WALLRUN_GRAVITY * dt;
    if (physics.velocity.y < -3.6) physics.velocity.y = -3.6;

    return true;
  }

  private isStillBesideWall(pos: THREE.Vector3, world: CollisionWorld, wr: ActiveWallRun): boolean {
    const box = world.boxes.find((b) => b.id === wr.wallId);
    if (!box) return false;

    const bodyMinY = pos.y + 0.15;
    const bodyMaxY = pos.y + PHYSICS.STAND_HEIGHT - 0.15;
    if (bodyMaxY <= box.minY || bodyMinY >= box.maxY) return false;

    const maxGap = PHYSICS.RADIUS + 0.55;
    if (wr.normalX !== 0) {
      const dist = wr.normalX > 0 ? pos.x - box.maxX : box.minX - pos.x;
      return dist >= -0.15 && dist <= maxGap && pos.z >= box.minZ - 0.1 && pos.z <= box.maxZ + 0.1;
    } else {
      const dist = wr.normalZ > 0 ? pos.z - box.maxZ : box.minZ - pos.z;
      return dist >= -0.15 && dist <= maxGap && pos.x >= box.minX - 0.1 && pos.x <= box.maxX + 0.1;
    }
  }

  public endWallRun(applyCooldown: boolean): void {
    if (!this.wallRun) return;
    if (applyCooldown) {
      this.lastWallId = this.wallRun.wallId;
      this.wallCooldown = PHYSICS.WALLRUN_COOLDOWN;
    }
    this.wallRun = null;
  }

  /**
   * Starts a crisp hand-planted vault over a low/medium obstacle while preserving momentum.
   */
  public tryStartVault(
    physics: PlayerPhysics,
    candidate: VaultCandidate,
    callbacks: ParkourCallbacks
  ): boolean {
    if (this.isLockedInSequence() || this.wallRun) return false;

    this.isSliding = false;
    this.isCrouching = false;
    physics.currentHeight = PHYSICS.STAND_HEIGHT;
    this.vaultBufferTimer = 0;

    const currentSpeed = physics.getHorizontalSpeed();
    const exitSpeed = Math.min(PHYSICS.MAX_FLOW_SPEED, Math.max(currentSpeed + 0.85, PHYSICS.VAULT_MIN_EXIT_SPEED));

    this.vault = {
      startPos: physics.position.clone(),
      apexPos: new THREE.Vector3(candidate.apexX, candidate.topY, candidate.apexZ),
      endPos: new THREE.Vector3(candidate.endX, candidate.endY, candidate.endZ),
      forwardX: candidate.forwardX,
      forwardZ: candidate.forwardZ,
      exitSpeed,
      endGrounded: candidate.endGrounded,
      elapsed: 0,
      duration: PHYSICS.VAULT_DURATION,
    };

    physics.velocity.set(0, 0, 0);
    physics.grounded = false;
    callbacks.onVaultStart?.();
    return true;
  }

  public updateVault(physics: PlayerPhysics, dt: number): boolean {
    if (!this.vault) return false;
    const v = this.vault;
    v.elapsed += dt;
    const t = Math.min(1, v.elapsed / v.duration);
    // Smooth athletic ease-in-out curve
    const u = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    // Quadratic Bezier: start -> apex -> end
    const oneMinus = 1 - u;
    physics.position.x =
      oneMinus * oneMinus * v.startPos.x +
      2 * oneMinus * u * v.apexPos.x +
      u * u * v.endPos.x;
    physics.position.y =
      oneMinus * oneMinus * v.startPos.y +
      2 * oneMinus * u * v.apexPos.y +
      u * u * v.endPos.y;
    physics.position.z =
      oneMinus * oneMinus * v.startPos.z +
      2 * oneMinus * u * v.apexPos.z +
      u * u * v.endPos.z;

    if (t >= 1) {
      physics.position.copy(v.endPos);
      physics.velocity.set(v.forwardX * v.exitSpeed, v.endGrounded ? 0 : 1.6, v.forwardZ * v.exitSpeed);
      physics.grounded = v.endGrounded;
      physics.sprintBlend = 1;
      this.vault = null;
      return false;
    }
    return true;
  }

  /**
   * Automatically catches and smoothly mantles onto a rooftop ledge when a jump falls slightly short.
   */
  public tryStartMantle(
    physics: PlayerPhysics,
    world: CollisionWorld,
    yaw: number,
    forwardInput: number,
    jumpOrInteract: boolean,
    callbacks: ParkourCallbacks
  ): boolean {
    if (physics.grounded || this.isLockedInSequence() || this.wallRun) return false;
    if (physics.velocity.y > 4.6) return false;
    if (forwardInput <= 0.1 && !jumpOrInteract) return false;

    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);

    const cand: LedgeMantleCandidate | null = world.findLedgeMantleCandidate(
      physics.position,
      forwardX,
      forwardZ
    );
    if (!cand) return false;

    this.isSliding = false;
    this.isCrouching = false;
    physics.currentHeight = PHYSICS.STAND_HEIGHT;

    const startPos = physics.position.clone();
    const midPos = new THREE.Vector3(
      startPos.x + (cand.targetX - startPos.x) * 0.25,
      cand.targetY + 0.12,
      startPos.z + (cand.targetZ - startPos.z) * 0.25
    );
    const endPos = new THREE.Vector3(cand.targetX, cand.targetY, cand.targetZ);

    this.mantle = {
      startPos,
      midPos,
      endPos,
      forwardX,
      forwardZ,
      elapsed: 0,
      duration: PHYSICS.MANTLE_DURATION,
    };

    physics.velocity.set(0, 0, 0);
    physics.grounded = false;
    callbacks.onMantleStart?.();
    return true;
  }

  public updateMantle(physics: PlayerPhysics, dt: number): boolean {
    if (!this.mantle) return false;
    const m = this.mantle;
    m.elapsed += dt;
    const t = Math.min(1, m.elapsed / m.duration);

    if (t < 0.58) {
      // Phase 1: Strong vertical haul up over the edge
      const p = t / 0.58;
      const ease = 1 - Math.pow(1 - p, 2.2);
      physics.position.lerpVectors(m.startPos, m.midPos, ease);
    } else {
      // Phase 2: Smooth stride forward onto the rooftop deck
      const p = (t - 0.58) / 0.42;
      const ease = p * p * (3 - 2 * p);
      physics.position.lerpVectors(m.midPos, m.endPos, ease);
    }

    if (t >= 1) {
      physics.position.copy(m.endPos);
      physics.velocity.set(
        m.forwardX * PHYSICS.MANTLE_EXIT_SPEED,
        0,
        m.forwardZ * PHYSICS.MANTLE_EXIT_SPEED
      );
      physics.grounded = true;
      physics.sprintBlend = Math.max(physics.sprintBlend, 0.55);
      this.mantle = null;
      return false;
    }
    return true;
  }

  /**
   * Latches onto a Mirror's Edge-style overhead red zipline cable.
   */
  public tryStartZipline(
    physics: PlayerPhysics,
    world: CollisionWorld,
    explicitTrigger: boolean,
    callbacks: ParkourCallbacks
  ): boolean {
    if (this.isLockedInSequence() || this.wallRun) return false;
    // Automatically grab when airborne near the cable, or on E press even from ramp
    if (physics.grounded && !explicitTrigger) return false;

    const match = world.findZiplineCandidate(
      physics.position,
      physics.currentEyeHeight,
      this.lastZiplineId,
      this.ziplineCooldown,
      explicitTrigger ? 3.2 : 2.35
    );
    if (!match) return false;

    this.isSliding = false;
    this.isCrouching = false;
    physics.currentHeight = PHYSICS.STAND_HEIGHT;

    const dir = new THREE.Vector3().subVectors(match.zipline.end, match.zipline.start);
    const length = dir.length();
    dir.normalize();

    this.zipline = {
      zipline: match.zipline,
      t: match.t,
      length,
      dir,
    };

    physics.grounded = false;
    callbacks.onZiplineStart?.();
    return true;
  }

  public updateZipline(
    physics: PlayerPhysics,
    jumpJustPressed: boolean,
    dt: number,
    callbacks: ParkourCallbacks
  ): boolean {
    if (!this.zipline) return false;
    const z = this.zipline;

    z.t += (z.zipline.speed / z.length) * dt;

    const cablePos = new THREE.Vector3().lerpVectors(z.zipline.start, z.zipline.end, Math.min(1, z.t));
    // Place feet below cable so eye hangs cleanly beneath the trolley
    physics.position.set(
      cablePos.x,
      cablePos.y - (PHYSICS.EYE_STAND + z.zipline.hangOffset * 0.45),
      cablePos.z
    );
    physics.velocity.copy(z.dir).multiplyScalar(z.zipline.speed);

    if (jumpJustPressed || z.t >= 0.96) {
      this.lastZiplineId = z.zipline.id;
      this.ziplineCooldown = 0.85;
      // Clean forward sprint dismount onto the landing rooftop
      const horizDir = new THREE.Vector3(z.dir.x, 0, z.dir.z).normalize();
      physics.velocity.set(
        horizDir.x * Math.min(PHYSICS.MAX_FLOW_SPEED, 11.4),
        jumpJustPressed ? 6.8 : 2.2,
        horizDir.z * Math.min(PHYSICS.MAX_FLOW_SPEED, 11.4)
      );
      physics.sprintBlend = 1;
      this.zipline = null;
      callbacks.onZiplineEnd?.();
      return false;
    }

    return true;
  }

  public getVaultProgress(): number {
    return this.vault ? Math.min(1, this.vault.elapsed / this.vault.duration) : 0;
  }

  public getMantleProgress(): number {
    return this.mantle ? Math.min(1, this.mantle.elapsed / this.mantle.duration) : 0;
  }
}
