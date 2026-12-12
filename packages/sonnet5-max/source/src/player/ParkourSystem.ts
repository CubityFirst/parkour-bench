import * as THREE from 'three';
import { AabbQuery, CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';
import { MOVEMENT } from './MovementConfig';
import { clamp01, damp, lerp } from '../core/MathUtils';

export type MoveState = 'normal' | 'slide' | 'wallrun' | 'vault' | 'mantle';
export type WallSide = 'left' | 'right' | null;

export interface ParkourInput {
  forward: number;
  right: number;
  sprint: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  slidePressed: boolean;
  slideHeld: boolean;
  interactPressed: boolean;
}

export interface ParkourFrameEvents {
  jumped: boolean;
  landed: boolean;
  slideStarted: boolean;
  slideEnded: boolean;
  wallRunStarted: boolean;
  wallRunEnded: boolean;
  vaultStarted: boolean;
  mantleStarted: boolean;
}

interface WallRunHit {
  box: { max: THREE.Vector3 };
  normal: THREE.Vector3;
  distance: number;
}

interface ScriptedMove {
  type: 'vault' | 'mantle';
  elapsed: number;
  duration: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  hopHeight: number;
}

function emptyEvents(): ParkourFrameEvents {
  return {
    jumped: false,
    landed: false,
    slideStarted: false,
    slideEnded: false,
    wallRunStarted: false,
    wallRunEnded: false,
    vaultStarted: false,
    mantleStarted: false,
  };
}

/**
 * Drives the player's movement state machine (run/jump/slide/wallrun/vault/mantle) on
 * top of the kinematic PlayerPhysics body. Produces a single velocity intent per fixed
 * step, delegates the actual move+collide to PlayerPhysics.step(), then reacts to the
 * resulting collision flags to decide on state transitions for the following step.
 */
export class ParkourSystem {
  state: MoveState = 'normal';
  wallRunSide: WallSide = null;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpCutApplied = false;

  private slideTimer = 0;

  private wallRunTimer = 0;
  private wallRunCooldown = 0;
  private wallRunNormal: THREE.Vector3 | null = null;
  private wallRunTangent: THREE.Vector3 | null = null;

  private scripted: ScriptedMove | null = null;
  private preScriptedSpeed = 0;

  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
  ) {}

  reset(): void {
    this.state = 'normal';
    this.wallRunSide = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpCutApplied = false;
    this.slideTimer = 0;
    this.wallRunTimer = 0;
    this.wallRunCooldown = 0;
    this.wallRunNormal = null;
    this.wallRunTangent = null;
    this.scripted = null;
  }

  horizontalSpeed(): number {
    return Math.hypot(this.physics.velocity.x, this.physics.velocity.z);
  }

  get scriptedProgress(): number | null {
    return this.scripted ? clamp01(this.scripted.elapsed / this.scripted.duration) : null;
  }

  get scriptedType(): 'vault' | 'mantle' | null {
    return this.scripted?.type ?? null;
  }

  update(dt: number, input: ParkourInput, cameraYaw: number): ParkourFrameEvents {
    const events = emptyEvents();
    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);

    if (this.scripted) {
      this.updateScripted(dt);
      return events;
    }

    const forwardDir = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    const rightDir = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    const wishDir = new THREE.Vector3().addScaledVector(forwardDir, input.forward).addScaledVector(rightDir, input.right);
    if (wishDir.lengthSq() > 1) wishDir.normalize();

    const targetSpeed = wishDir.lengthSq() > 0.0001 ? (input.sprint ? MOVEMENT.sprintSpeed : MOVEMENT.baseSpeed) : 0;

    const preStepSpeed = this.horizontalSpeed();
    const preStepHorizDir =
      preStepSpeed > 0.3
        ? new THREE.Vector3(this.physics.velocity.x, 0, this.physics.velocity.z).normalize()
        : wishDir.lengthSq() > 0.01
          ? wishDir.clone().normalize()
          : forwardDir.clone();

    if (this.state === 'slide') {
      this.updateSlide(dt, input, wishDir, events);
    } else if (this.state === 'wallrun') {
      this.updateWallRun(dt, input, events);
    } else {
      this.updateNormalMovement(dt, input, wishDir, targetSpeed, events);
    }

    const stepResult = this.physics.step(dt);

    if (stepResult.justLanded) {
      events.landed = true;
      if (this.state === 'wallrun') this.endWallRun(events);
    }

    // Wall-running holds the normal-axis velocity at zero and drives the tangent axis
    // directly, so a hit on either axis here isn't the run's own wall (that never blocks
    // motion) — it's the near face of a landing platform caught side-on while still below
    // its top. Bail out and let the mantle assist pull the player up onto it.
    if (this.state === 'wallrun' && (stepResult.hitWallX || stepResult.hitWallZ)) {
      this.endWallRun(events);
      if (preStepSpeed > 1.6) this.tryAutoMantle(preStepHorizDir, events);
    }

    if (this.state === 'normal') {
      if (!stepResult.grounded && this.wallRunCooldown <= 0) {
        const horizSpeedNow = this.horizontalSpeed();
        if (horizSpeedNow > MOVEMENT.wallRunMinSpeed) {
          const bodyCenter = this.physics.position.clone();
          bodyCenter.y += this.physics.height * 0.5;
          const probe = this.world.findWallRunSurface(bodyCenter, this.physics.height * 0.5, MOVEMENT.wallRunDetectDistance);
          if (probe) this.startWallRun(probe, rightDir, events);
        }
      }

      if (this.state === 'normal' && !stepResult.grounded && (stepResult.hitWallX || stepResult.hitWallZ) && preStepSpeed > 1.6) {
        this.tryAutoMantle(preStepHorizDir, events);
      }
    }

    if (this.state === 'normal' && input.interactPressed && stepResult.grounded) {
      this.tryVault(forwardDir, events);
    }

    return events;
  }

  // ---- Normal (grounded / airborne) movement ----

  private updateNormalMovement(
    dt: number,
    input: ParkourInput,
    wishDir: THREE.Vector3,
    targetSpeed: number,
    events: ParkourFrameEvents,
  ): void {
    this.physics.velocity.y -= MOVEMENT.gravity * dt;

    const grounded = this.physics.grounded;
    this.coyoteTimer = grounded ? MOVEMENT.coyoteTime : Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = input.jumpPressed ? MOVEMENT.jumpBufferTime : Math.max(0, this.jumpBufferTimer - dt);

    if (grounded && input.slidePressed && this.horizontalSpeed() > MOVEMENT.slideTriggerMinSpeed) {
      this.startSlide(events);
      return;
    }

    const accel = grounded ? MOVEMENT.groundAccel : MOVEMENT.airAccel;
    const speedCap = grounded ? Infinity : MOVEMENT.airSpeedCap;
    this.approachHorizontalVelocity(wishDir.clone().multiplyScalar(targetSpeed), accel * dt, speedCap);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.physics.velocity.y = MOVEMENT.jumpSpeed;
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.jumpCutApplied = false;
      events.jumped = true;
    } else if (!input.jumpHeld && this.physics.velocity.y > 0 && !this.jumpCutApplied) {
      this.physics.velocity.y *= MOVEMENT.jumpCutoffMultiplier;
      this.jumpCutApplied = true;
    }

    this.updateHeightRegrow(dt);
  }

  private approachHorizontalVelocity(target: THREE.Vector3, maxDelta: number, speedCap: number): void {
    const vx = this.physics.velocity.x;
    const vz = this.physics.velocity.z;
    let dx = target.x - vx;
    let dz = target.z - vz;
    const dist = Math.hypot(dx, dz);
    if (dist > maxDelta && dist > 1e-6) {
      const s = maxDelta / dist;
      dx *= s;
      dz *= s;
    }
    let nx = vx + dx;
    let nz = vz + dz;
    const speed = Math.hypot(nx, nz);
    if (speed > speedCap && speed > 1e-6) {
      const s = speedCap / speed;
      nx *= s;
      nz *= s;
    }
    this.physics.velocity.x = nx;
    this.physics.velocity.z = nz;
  }

  private updateHeightRegrow(dt: number): void {
    if (this.physics.height >= this.physics.standHeight - 0.001) return;
    const candidate = damp(this.physics.height, this.physics.standHeight, 10, dt);
    if (this.physics.canChangeHeightTo(candidate)) {
      this.physics.height = candidate;
    }
  }

  // ---- Sliding ----

  private startSlide(events: ParkourFrameEvents): void {
    this.state = 'slide';
    this.slideTimer = 0;
    this.physics.height = this.physics.crouchHeight;
    events.slideStarted = true;
  }

  private endSlide(events: ParkourFrameEvents): void {
    this.state = 'normal';
    events.slideEnded = true;
  }

  private updateSlide(dt: number, input: ParkourInput, wishDir: THREE.Vector3, events: ParkourFrameEvents): void {
    this.physics.velocity.y -= MOVEMENT.gravity * dt;
    this.slideTimer += dt;

    const speed = this.horizontalSpeed();
    if (speed > 0.01) {
      const dir = new THREE.Vector3(this.physics.velocity.x, 0, this.physics.velocity.z).normalize();
      const steerTarget = wishDir.lengthSq() > 0.01 ? wishDir.clone().normalize() : dir;
      const blended = dir.clone().addScaledVector(steerTarget.clone().sub(dir), clamp01(MOVEMENT.slideSteerAccel * dt));
      if (blended.lengthSq() > 1e-6) blended.normalize();
      else blended.copy(dir);
      const newSpeed = Math.max(0, speed - MOVEMENT.slideFriction * dt);
      this.physics.velocity.x = blended.x * newSpeed;
      this.physics.velocity.z = blended.z * newSpeed;
    }

    if (input.jumpPressed && this.physics.grounded) {
      this.physics.velocity.y = MOVEMENT.jumpSpeed;
      this.jumpCutApplied = false;
      this.endSlide(events);
      events.jumped = true;
      return;
    }

    if (!this.physics.grounded) {
      this.endSlide(events);
      return;
    }

    const wantsToStand = !input.slideHeld || this.slideTimer >= MOVEMENT.slideMaxDuration || this.horizontalSpeed() < 1.2;
    const canEnd = this.slideTimer >= MOVEMENT.slideMinDuration;
    if (wantsToStand && canEnd) {
      this.endSlide(events);
    }
  }

  // ---- Wall running ----

  private startWallRun(hit: WallRunHit, rightDir: THREE.Vector3, events: ParkourFrameEvents): void {
    const normal = hit.normal.clone();
    const tangentA = new THREE.Vector3(-normal.z, 0, normal.x);
    const tangentB = tangentA.clone().negate();
    const vel2 = new THREE.Vector3(this.physics.velocity.x, 0, this.physics.velocity.z);
    const tangent = vel2.dot(tangentA) >= vel2.dot(tangentB) ? tangentA : tangentB;
    const speed = Math.max(vel2.length(), MOVEMENT.wallRunMinSpeed);

    const targetOffset = this.physics.radius + 0.08;
    const delta = targetOffset - hit.distance;
    this.physics.position.addScaledVector(normal, delta);

    this.physics.velocity.x = tangent.x * speed;
    this.physics.velocity.z = tangent.z * speed;
    // Catching the wall clamps vertical speed both ways: an uncapped jump plus reduced
    // gravity could climb clean over the top, while latching late (already falling) would
    // otherwise carry that fall rate straight into the glide and sink into the landing's side.
    this.physics.velocity.y = THREE.MathUtils.clamp(this.physics.velocity.y, -1, 2.5);

    this.state = 'wallrun';
    this.wallRunTimer = 0;
    this.wallRunNormal = normal;
    this.wallRunTangent = tangent;
    this.wallRunSide = normal.dot(rightDir) > 0 ? 'right' : 'left';
    events.wallRunStarted = true;
  }

  private endWallRun(events: ParkourFrameEvents): void {
    this.state = 'normal';
    this.wallRunCooldown = MOVEMENT.wallRunReattachCooldown;
    this.wallRunSide = null;
    this.wallRunNormal = null;
    this.wallRunTangent = null;
    events.wallRunEnded = true;
  }

  private updateWallRun(dt: number, input: ParkourInput, events: ParkourFrameEvents): void {
    this.wallRunTimer += dt;

    const bodyCenter = this.physics.position.clone();
    bodyCenter.y += this.physics.height * 0.5;
    const probe = this.world.findWallRunSurface(bodyCenter, this.physics.height * 0.5, MOVEMENT.wallRunDetectDistance + 0.15);

    if (!probe || !this.wallRunNormal || probe.normal.dot(this.wallRunNormal) < 0.9 || this.wallRunTimer > MOVEMENT.wallRunMaxDuration) {
      this.endWallRun(events);
      return;
    }

    const delta = this.physics.radius + 0.08 - probe.distance;
    this.physics.position.addScaledVector(probe.normal, delta);

    const tangent = this.wallRunTangent!;
    const vel2 = new THREE.Vector3(this.physics.velocity.x, 0, this.physics.velocity.z);
    let speedAlongTangent = vel2.dot(tangent) + MOVEMENT.wallRunTangentAccel * dt;
    speedAlongTangent = Math.min(speedAlongTangent, MOVEMENT.sprintSpeed * 1.15);
    this.physics.velocity.x = tangent.x * speedAlongTangent;
    this.physics.velocity.z = tangent.z * speedAlongTangent;
    this.physics.velocity.y -= MOVEMENT.gravity * MOVEMENT.wallRunGravityScale * dt;

    if (input.jumpPressed) {
      const exitVel = tangent
        .clone()
        .multiplyScalar(speedAlongTangent * 0.9)
        .addScaledVector(probe.normal, MOVEMENT.wallRunJumpSideSpeed);
      this.physics.velocity.set(exitVel.x, MOVEMENT.wallRunJumpUpSpeed, exitVel.z);
      this.jumpCutApplied = false;
      events.jumped = true;
      this.endWallRun(events);
    }
  }

  // ---- Vaulting ----

  private tryVault(forwardDir: THREE.Vector3, events: ParkourFrameEvents): boolean {
    const feetY = this.physics.position.y;
    const minY = feetY + MOVEMENT.vaultMinHeightAboveFeet;
    const maxY = feetY + MOVEMENT.vaultMaxHeightAboveFeet;
    const center = this.physics.position.clone().addScaledVector(forwardDir, MOVEMENT.vaultForwardProbeDist);
    const query: AabbQuery = {
      min: new THREE.Vector3(center.x - this.physics.radius, minY, center.z - this.physics.radius),
      max: new THREE.Vector3(center.x + this.physics.radius, maxY, center.z + this.physics.radius),
    };
    const box = this.world.findVaultSurface(query, maxY);
    if (!box) return false;

    const clearance: AabbQuery = {
      min: new THREE.Vector3(center.x - this.physics.radius, box.max.y, center.z - this.physics.radius),
      max: new THREE.Vector3(center.x + this.physics.radius, box.max.y + this.physics.standHeight, center.z + this.physics.radius),
    };
    if (this.world.overlapsAny(clearance)) return false;

    // Land clear of the obstacle's own footprint rather than a fixed distance from the
    // player: a fixed offset can leave the player overlapping a thick obstacle.
    const exitDistance = this.forwardExitDistance(this.physics.position, forwardDir, box, 0.4);
    const landing = this.physics.position.clone().addScaledVector(forwardDir, exitDistance);
    landing.y = feetY;

    this.beginScripted('vault', landing, MOVEMENT.vaultHopHeight, MOVEMENT.vaultDuration, this.horizontalSpeed(), events);
    return true;
  }

  /** Distance along `forwardDir` from `origin` at which the player's footprint fully clears `box`. */
  private forwardExitDistance(origin: THREE.Vector3, forwardDir: THREE.Vector3, box: AabbQuery, margin: number): number {
    const expandedMinX = box.min.x - this.physics.radius;
    const expandedMaxX = box.max.x + this.physics.radius;
    const expandedMinZ = box.min.z - this.physics.radius;
    const expandedMaxZ = box.max.z + this.physics.radius;

    let exitX = Infinity;
    if (Math.abs(forwardDir.x) > 1e-5) {
      const t1 = (expandedMinX - origin.x) / forwardDir.x;
      const t2 = (expandedMaxX - origin.x) / forwardDir.x;
      exitX = Math.max(t1, t2);
    }
    let exitZ = Infinity;
    if (Math.abs(forwardDir.z) > 1e-5) {
      const t1 = (expandedMinZ - origin.z) / forwardDir.z;
      const t2 = (expandedMaxZ - origin.z) / forwardDir.z;
      exitZ = Math.max(t1, t2);
    }

    const exitDistance = Math.min(exitX, exitZ);
    return Math.max(exitDistance, MOVEMENT.vaultForwardProbeDist) + margin;
  }

  // ---- Ledge recovery (mantle) ----

  private tryAutoMantle(probeDir: THREE.Vector3, events: ParkourFrameEvents): boolean {
    const ledgeY = this.findLedge(probeDir);
    if (ledgeY === null) return false;
    const gap = ledgeY - this.physics.position.y;
    if (gap < MOVEMENT.mantleMinHeightAboveFeet || gap > MOVEMENT.mantleMaxHeightAboveFeet) return false;

    const end = this.physics.position.clone().addScaledVector(probeDir, MOVEMENT.mantleForwardProbeDist);
    end.y = ledgeY;
    this.beginScripted('mantle', end, 0, MOVEMENT.mantleDuration, Math.max(this.horizontalSpeed(), 3), events);
    return true;
  }

  private findLedge(probeDir: THREE.Vector3): number | null {
    const probeDist = this.physics.radius + 0.4;
    const feetY = this.physics.position.y;
    const steps = 7;
    const bx = this.physics.position.x + probeDir.x * probeDist;
    const bz = this.physics.position.z + probeDir.z * probeDist;

    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const heightAboveFeet = lerp(MOVEMENT.mantleMinHeightAboveFeet, MOVEMENT.mantleMaxHeightAboveFeet, t);
      const ledgeY = feetY + heightAboveFeet;

      const bodyQuery: AabbQuery = {
        min: new THREE.Vector3(bx - this.physics.radius, ledgeY + 0.05, bz - this.physics.radius),
        max: new THREE.Vector3(bx + this.physics.radius, ledgeY + this.physics.standHeight, bz + this.physics.radius),
      };
      if (this.world.overlapsAny(bodyQuery)) continue;

      const floorQuery: AabbQuery = {
        min: new THREE.Vector3(bx - this.physics.radius, ledgeY - 0.15, bz - this.physics.radius),
        max: new THREE.Vector3(bx + this.physics.radius, ledgeY + 0.04, bz + this.physics.radius),
      };
      if (!this.world.overlapsAny(floorQuery)) continue;

      return ledgeY;
    }
    return null;
  }

  // ---- Scripted vault/mantle motion ----

  private beginScripted(
    type: 'vault' | 'mantle',
    endPos: THREE.Vector3,
    hopHeight: number,
    duration: number,
    entrySpeed: number,
    events: ParkourFrameEvents,
  ): void {
    this.scripted = {
      type,
      elapsed: 0,
      duration,
      startPos: this.physics.position.clone(),
      endPos: endPos.clone(),
      hopHeight,
    };
    this.preScriptedSpeed = Math.max(entrySpeed, 2.5);
    this.state = type;
    this.physics.velocity.set(0, 0, 0);
    if (type === 'vault') events.vaultStarted = true;
    else events.mantleStarted = true;
  }

  private updateScripted(dt: number): void {
    const s = this.scripted;
    if (!s) return;
    s.elapsed += dt;
    const t = clamp01(s.elapsed / s.duration);
    const eased = t * t * (3 - 2 * t);

    const x = lerp(s.startPos.x, s.endPos.x, eased);
    const z = lerp(s.startPos.z, s.endPos.z, eased);
    const yBase = lerp(s.startPos.y, s.endPos.y, eased);
    const y = yBase + Math.sin(Math.PI * t) * s.hopHeight;
    this.physics.position.set(x, y, z);

    if (t >= 1) {
      const exitDir = new THREE.Vector3(s.endPos.x - s.startPos.x, 0, s.endPos.z - s.startPos.z);
      if (exitDir.lengthSq() > 1e-6) {
        exitDir.normalize().multiplyScalar(this.preScriptedSpeed);
      }
      this.physics.velocity.set(exitDir.x, 0, exitDir.z);
      this.scripted = null;
      this.state = 'normal';
    }
  }
}
