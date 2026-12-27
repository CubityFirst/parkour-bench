import * as THREE from 'three';
import type { MovementAction } from '../game/GameState';
import type { BoxCollider, CollisionWorld, ZiplineRail } from '../world/CollisionWorld';
import { hasStandingHeadroom, PHYSICS, type PhysicsState } from './PlayerPhysics';

export interface ParkourInput {
  forward: number; // -1..1
  right: number; // -1..1
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
  yaw: number;
}

export interface ParkourEvents {
  jumped: boolean;
  wallJumped: boolean;
  slideStarted: boolean;
  vaultStarted: boolean;
  mantleStarted: boolean;
  ziplineStarted: boolean;
  wallRunTick: boolean;
}

interface ArcTransfer {
  kind: 'vault' | 'mantle';
  start: THREE.Vector3;
  mid: THREE.Vector3;
  end: THREE.Vector3;
  exitVelocity: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface ActiveZipline {
  rail: ZiplineRail;
  t: number;
  length: number;
  dir: THREE.Vector3;
}

export class ParkourSystem {
  public isSliding = false;
  public slideTimer = 0;
  public slideDirection = new THREE.Vector3(0, 0, -1);

  public wallRunSide: -1 | 0 | 1 = 0; // -1 left, +1 right
  public wallRunTimer = 0;
  public wallRunNormal = new THREE.Vector3();
  public wallRunTangent = new THREE.Vector3();
  public wallRunColliderId = -1;
  private lastWallId = -1;
  private wallCooldown = 0;

  public arc: ArcTransfer | null = null;
  public activeZipline: ActiveZipline | null = null;
  private ziplineCooldown = 0;

  public availablePrompt: string | null = null;

  public reset(): void {
    this.isSliding = false;
    this.slideTimer = 0;
    this.wallRunSide = 0;
    this.wallRunTimer = 0;
    this.wallRunColliderId = -1;
    this.lastWallId = -1;
    this.wallCooldown = 0;
    this.arc = null;
    this.activeZipline = null;
    this.ziplineCooldown = 0;
    this.availablePrompt = null;
  }

  public getAction(state: PhysicsState, input: ParkourInput): MovementAction {
    if (this.activeZipline) return 'zipline';
    if (this.arc) return this.arc.kind;
    if (this.wallRunSide === -1) return 'wallrun-left';
    if (this.wallRunSide === 1) return 'wallrun-right';
    if (this.isSliding) return 'slide';
    if (!state.grounded) return 'air';
    const horizSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    if (horizSpeed < 0.6) return 'idle';
    return input.sprint && horizSpeed > PHYSICS.WALK_SPEED + 1.0 ? 'sprint' : 'walk';
  }

  public step(
    state: PhysicsState,
    world: CollisionWorld,
    input: ParkourInput,
    dt: number
  ): ParkourEvents {
    const events: ParkourEvents = {
      jumped: false,
      wallJumped: false,
      slideStarted: false,
      vaultStarted: false,
      mantleStarted: false,
      ziplineStarted: false,
      wallRunTick: false,
    };

    if (this.wallCooldown > 0) this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    if (this.ziplineCooldown > 0) this.ziplineCooldown = Math.max(0, this.ziplineCooldown - dt);

    const forwardVec = new THREE.Vector3(-Math.sin(input.yaw), 0, -Math.cos(input.yaw));
    const rightVec = new THREE.Vector3(Math.cos(input.yaw), 0, -Math.sin(input.yaw));

    // 1. Active Vault or Mantle interpolation
    if (this.arc) {
      this.arc.elapsed += dt;
      const t = Math.min(1, this.arc.elapsed / this.arc.duration);
      const ease = 1 - Math.pow(1 - t, 2);
      // Quadratic Bezier curve: start -> mid -> end
      const inv = 1 - ease;
      state.position.set(
        inv * inv * this.arc.start.x + 2 * inv * ease * this.arc.mid.x + ease * ease * this.arc.end.x,
        inv * inv * this.arc.start.y + 2 * inv * ease * this.arc.mid.y + ease * ease * this.arc.end.y,
        inv * inv * this.arc.start.z + 2 * inv * ease * this.arc.mid.z + ease * ease * this.arc.end.z
      );
      state.velocity.copy(this.arc.exitVelocity);
      state.grounded = false;

      if (t >= 1) {
        state.position.copy(this.arc.end);
        state.velocity.copy(this.arc.exitVelocity);
        this.arc = null;
      }
      this.availablePrompt = null;
      return events;
    }

    // 2. Active Zipline ride
    if (this.activeZipline) {
      const z = this.activeZipline;
      z.t += (z.rail.speed * dt) / z.length;
      const clampedT = Math.min(1, z.t);
      const cablePos = new THREE.Vector3().lerpVectors(z.rail.start, z.rail.end, clampedT);
      // Hang beneath the cable
      state.position.set(cablePos.x, cablePos.y - 2.05, cablePos.z);
      state.velocity.copy(z.dir).multiplyScalar(z.rail.speed);
      state.grounded = false;

      if (input.jumpPressed || clampedT >= 1) {
        state.velocity.copy(z.dir).multiplyScalar(Math.min(12.0, z.rail.speed * 0.78));
        state.velocity.y = input.jumpPressed ? 6.0 : 2.5;
        this.activeZipline = null;
        this.ziplineCooldown = 0.6;
        if (input.jumpPressed) events.jumped = true;
      }
      this.availablePrompt = 'SPACE — DROP';
      return events;
    }

    // 3. Check nearby Zipline grab (auto-grab when airborne near start, or press E)
    if (this.ziplineCooldown <= 0) {
      const nearRail = this.findNearbyZipline(state, world);
      if (nearRail) {
        if (!state.grounded || input.vaultPressed) {
          const dir = new THREE.Vector3().subVectors(nearRail.end, nearRail.start);
          const length = dir.length();
          dir.normalize();
          this.activeZipline = { rail: nearRail, t: 0.02, length, dir };
          this.wallRunSide = 0;
          this.isSliding = false;
          state.height = PHYSICS.STAND_HEIGHT;
          events.ziplineStarted = true;
          return events;
        }
      }
    }

    // 4. Detect Vault target & update HUD prompt
    const vaultCandidate = this.findVaultCandidate(state, world, forwardVec);
    const nearbyZip = this.ziplineCooldown <= 0 ? this.findNearbyZipline(state, world) : null;
    if (vaultCandidate) {
      this.availablePrompt = 'E — VAULT';
    } else if (nearbyZip) {
      this.availablePrompt = 'E / JUMP — GRAB CABLE';
    } else {
      this.availablePrompt = null;
    }

    // Trigger Vault on E (or when sprinting directly into a red vaultable and pressing E)
    if (vaultCandidate && input.vaultPressed) {
      this.startVault(state, vaultCandidate, forwardVec);
      events.vaultStarted = true;
      return events;
    }

    // 5. Ledge Recovery (Mantle) when airborne near a reachable roof edge
    if (!state.grounded && this.wallRunSide === 0 && state.velocity.y < 4.5 && input.forward > 0.1) {
      const mantleTarget = this.findMantleCandidate(state, world, forwardVec);
      if (mantleTarget && (input.jumpHeld || state.velocity.y <= 1.2)) {
        this.startMantle(state, mantleTarget, forwardVec);
        events.mantleStarted = true;
        return events;
      }
    }

    // 6. Sliding state management
    const horizSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    if (state.grounded && (input.slidePressed || (input.slideHeld && !this.isSliding && !state.wasGrounded))) {
      if (!this.isSliding && horizSpeed >= 4.5) {
        this.isSliding = true;
        this.slideTimer = 0;
        state.height = PHYSICS.SLIDE_HEIGHT;
        if (horizSpeed > 0.1) {
          this.slideDirection.set(state.velocity.x / horizSpeed, 0, state.velocity.z / horizSpeed);
        } else {
          this.slideDirection.copy(forwardVec);
        }
        const boostSpeed = Math.min(13.6, Math.max(horizSpeed + 1.4, 12.2));
        state.velocity.x = this.slideDirection.x * boostSpeed;
        state.velocity.z = this.slideDirection.z * boostSpeed;
        events.slideStarted = true;
      }
    }

    if (this.isSliding) {
      this.slideTimer += dt;
      // Gentle steering while sliding
      const curSpeed = Math.hypot(state.velocity.x, state.velocity.z);
      const decel = state.grounded ? 5.1 : 1.5;
      const nextSpeed = Math.max(0, curSpeed - decel * dt);

      // Slight lateral control during slide
      const steer = rightVec.clone().multiplyScalar(input.right * 1.4 * dt);
      this.slideDirection.add(steer).normalize();
      state.velocity.x = this.slideDirection.x * nextSpeed;
      state.velocity.z = this.slideDirection.z * nextSpeed;

      const wantsEnd = !input.slideHeld || nextSpeed < 3.4 || this.slideTimer > 1.35;
      const canStand = hasStandingHeadroom(state, world);

      if (input.jumpPressed && canStand && (state.grounded || state.coyoteTimer > 0)) {
        // Slide jump! Preserves horizontal speed
        this.isSliding = false;
        state.height = PHYSICS.STAND_HEIGHT;
        state.velocity.y = PHYSICS.JUMP_VELOCITY;
        state.grounded = false;
        state.coyoteTimer = 0;
        state.jumpBufferTimer = 0;
        events.jumped = true;
      } else if (wantsEnd && canStand) {
        this.isSliding = false;
        state.height = PHYSICS.STAND_HEIGHT;
      } else if (!state.grounded && canStand && !input.slideHeld) {
        this.isSliding = false;
        state.height = PHYSICS.STAND_HEIGHT;
      }
    }

    // 7. Wall Running
    if (this.wallRunSide !== 0) {
      this.wallRunTimer += dt;
      const stillOnWall = this.checkWallStillAdjacent(state, world, this.wallRunColliderId, this.wallRunNormal);
      const speedAlong = state.velocity.x * this.wallRunTangent.x + state.velocity.z * this.wallRunTangent.z;

      if (input.jumpPressed) {
        // Wall jump away from wall + forward boost
        state.velocity.x = this.wallRunTangent.x * Math.max(speedAlong, 9.8) + this.wallRunNormal.x * 6.8;
        state.velocity.z = this.wallRunTangent.z * Math.max(speedAlong, 9.8) + this.wallRunNormal.z * 6.8;
        state.velocity.y = PHYSICS.JUMP_VELOCITY * 1.02;
        this.lastWallId = this.wallRunColliderId;
        this.wallCooldown = 0.35;
        this.wallRunSide = 0;
        this.wallRunColliderId = -1;
        state.jumpBufferTimer = 0;
        events.wallJumped = true;
      } else if (
        state.grounded ||
        !stillOnWall ||
        this.wallRunTimer > 1.65 ||
        input.forward < -0.1
      ) {
        this.lastWallId = this.wallRunColliderId;
        this.wallCooldown = 0.3;
        this.wallRunSide = 0;
        this.wallRunColliderId = -1;
      } else {
        // Sustain wall-run velocity & reduced gravity
        const targetWallSpeed = Math.max(speedAlong, 11.4);
        state.velocity.x = this.wallRunTangent.x * targetWallSpeed - this.wallRunNormal.x * 0.8;
        state.velocity.z = this.wallRunTangent.z * targetWallSpeed - this.wallRunNormal.z * 0.8;
        state.velocity.y = Math.max(-1.6, state.velocity.y - 3.6 * dt);
        events.wallRunTick = true;
      }
    } else if (!state.grounded && !this.isSliding && input.forward > 0.2) {
      // Attempt to enter a wall run
      this.tryStartWallRun(state, world, forwardVec, rightVec);
    }

    if (state.grounded) {
      this.lastWallId = -1;
      this.wallCooldown = 0;
    }

    // 8. Standard Horizontal Movement & Gravity (when not wall-running or sliding)
    if (this.wallRunSide === 0) {
      if (!this.isSliding) {
        const wishDir = new THREE.Vector3()
          .addScaledVector(forwardVec, input.forward)
          .addScaledVector(rightVec, input.right);
        const wishLen = wishDir.length();
        if (wishLen > 0.001) wishDir.divideScalar(wishLen);

        const maxSpeed = input.sprint && input.forward > 0.1 ? PHYSICS.SPRINT_SPEED : PHYSICS.WALK_SPEED;

        if (state.grounded) {
          if (wishLen > 0.001) {
            // Preserve momentum above maxSpeed briefly, smoothly settle toward target
            const curHoriz = Math.hypot(state.velocity.x, state.velocity.z);
            const targetSpeed = Math.max(maxSpeed, curHoriz - 6.0 * dt);
            const targetVx = wishDir.x * targetSpeed;
            const targetVz = wishDir.z * targetSpeed;
            const accel = PHYSICS.GROUND_ACCEL * dt;
            state.velocity.x += Math.max(-accel, Math.min(accel, targetVx - state.velocity.x));
            state.velocity.z += Math.max(-accel, Math.min(accel, targetVz - state.velocity.z));
          } else {
            const curHoriz = Math.hypot(state.velocity.x, state.velocity.z);
            const drop = PHYSICS.GROUND_DECEL * dt;
            const newSpeed = Math.max(0, curHoriz - drop);
            if (curHoriz > 0.001) {
              const scale = newSpeed / curHoriz;
              state.velocity.x *= scale;
              state.velocity.z *= scale;
            }
          }
        } else {
          // Air control: responsive steering without breaking momentum conservation
          if (wishLen > 0.001) {
            const curHoriz = Math.hypot(state.velocity.x, state.velocity.z);
            const airCap = Math.max(maxSpeed, curHoriz);
            state.velocity.x += wishDir.x * PHYSICS.AIR_ACCEL * dt;
            state.velocity.z += wishDir.z * PHYSICS.AIR_ACCEL * dt;
            const nextHoriz = Math.hypot(state.velocity.x, state.velocity.z);
            if (nextHoriz > airCap) {
              const s = airCap / nextHoriz;
              state.velocity.x *= s;
              state.velocity.z *= s;
            }
          }
        }
      }

      // Coyote time & jump buffering
      if (state.grounded) {
        state.coyoteTimer = PHYSICS.COYOTE_TIME;
      } else {
        state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
      }

      if (input.jumpPressed) {
        state.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
      } else {
        state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
      }

      if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0 && !this.isSliding) {
        state.velocity.y = PHYSICS.JUMP_VELOCITY;
        state.grounded = false;
        state.coyoteTimer = 0;
        state.jumpBufferTimer = 0;
        events.jumped = true;
      }

      // Variable jump height gravity
      const gravMult = !input.jumpHeld && state.velocity.y > 3.2 ? PHYSICS.JUMP_CUT_MULT : 1.0;
      state.velocity.y = Math.max(
        -PHYSICS.MAX_FALL_SPEED,
        state.velocity.y - PHYSICS.GRAVITY * gravMult * dt
      );
    }

    return events;
  }

  private tryStartWallRun(
    state: PhysicsState,
    world: CollisionWorld,
    forwardVec: THREE.Vector3,
    rightVec: THREE.Vector3
  ): void {
    const horizSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    if (horizSpeed < 5.2 || state.velocity.y < -6.5) return;

    const p = state.position;
    const probeDist = PHYSICS.RADIUS + 0.36;

    for (const side of [-1, 1] as const) {
      const checkX = p.x + rightVec.x * side * probeDist;
      const checkZ = p.z + rightVec.z * side * probeDist;

      for (let i = 0; i < world.boxes.length; i++) {
        const b = world.boxes[i];
        if (b.tag !== 'wallrun') continue;
        if (b.id === this.lastWallId && this.wallCooldown > 0) continue;

        if (
          checkX >= b.minX - 0.08 &&
          checkX <= b.maxX + 0.08 &&
          checkZ >= b.minZ - 0.08 &&
          checkZ <= b.maxZ + 0.08 &&
          p.y + 0.5 < b.maxY &&
          p.y + 1.4 > b.minY
        ) {
          // Determine outward normal from wall face closest to player
          const normal = this.computeBoxFaceNormal(b, p);
          // Tangent along wall aligned with player's forward look
          const tangent = new THREE.Vector3(-normal.z, 0, normal.x);
          if (tangent.dot(forwardVec) < 0) tangent.negate();
          if (tangent.dot(forwardVec) < 0.35) continue;

          this.wallRunSide = side;
          this.wallRunTimer = 0;
          this.wallRunColliderId = b.id;
          this.wallRunNormal.copy(normal);
          this.wallRunTangent.copy(tangent);
          state.velocity.y = Math.max(state.velocity.y, 2.0);
          return;
        }
      }
    }
  }

  private checkWallStillAdjacent(
    state: PhysicsState,
    world: CollisionWorld,
    colliderId: number,
    normal: THREE.Vector3
  ): boolean {
    const b = world.boxes.find((box) => box.id === colliderId);
    if (!b) return false;
    const p = state.position;
    const probeDist = PHYSICS.RADIUS + 0.48;
    const cx = p.x - normal.x * probeDist;
    const cz = p.z - normal.z * probeDist;
    return (
      cx >= b.minX - 0.12 &&
      cx <= b.maxX + 0.12 &&
      cz >= b.minZ - 0.12 &&
      cz <= b.maxZ + 0.12 &&
      p.y + 0.4 < b.maxY &&
      p.y + 1.5 > b.minY
    );
  }

  private computeBoxFaceNormal(b: BoxCollider, p: THREE.Vector3): THREE.Vector3 {
    const dxMin = Math.abs(p.x - b.minX);
    const dxMax = Math.abs(p.x - b.maxX);
    const dzMin = Math.abs(p.z - b.minZ);
    const dzMax = Math.abs(p.z - b.maxZ);
    const minD = Math.min(dxMin, dxMax, dzMin, dzMax);
    if (minD === dxMin) return new THREE.Vector3(-1, 0, 0);
    if (minD === dxMax) return new THREE.Vector3(1, 0, 0);
    if (minD === dzMin) return new THREE.Vector3(0, 0, -1);
    return new THREE.Vector3(0, 0, 1);
  }

  private findVaultCandidate(
    state: PhysicsState,
    world: CollisionWorld,
    forwardVec: THREE.Vector3
  ): { box: BoxCollider; endPos: THREE.Vector3 } | null {
    if (this.isSliding || this.wallRunSide !== 0) return null;
    const p = state.position;
    const probeX = p.x + forwardVec.x * 1.15;
    const probeZ = p.z + forwardVec.z * 1.15;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (b.tag !== 'vaultable') continue;
      const topDelta = b.maxY - p.y;
      if (topDelta < 0.45 || topDelta > 1.55) continue;

      if (
        probeX >= b.minX - 0.45 &&
        probeX <= b.maxX + 0.45 &&
        probeZ >= b.minZ - 0.45 &&
        probeZ <= b.maxZ + 0.45
      ) {
        // Compute obstacle thickness along forward axis
        const boxDepth =
          Math.abs(forwardVec.z) >= Math.abs(forwardVec.x)
            ? b.maxZ - b.minZ
            : b.maxX - b.minX;
        if (boxDepth > 2.2) continue;

        const clearDist = boxDepth + 1.35;
        const endPos = new THREE.Vector3(
          p.x + forwardVec.x * clearDist,
          Math.max(p.y, b.minY),
          p.z + forwardVec.z * clearDist
        );

        // Verify landing zone is not inside a solid wall
        const r = PHYSICS.RADIUS - 0.04;
        if (
          world.overlapsSolid(
            endPos.x - r,
            endPos.y + 0.15,
            endPos.z - r,
            endPos.x + r,
            endPos.y + PHYSICS.STAND_HEIGHT,
            endPos.z + r,
            b.id
          )
        ) {
          continue;
        }
        return { box: b, endPos };
      }
    }
    return null;
  }

  private startVault(
    state: PhysicsState,
    candidate: { box: BoxCollider; endPos: THREE.Vector3 },
    forwardVec: THREE.Vector3
  ): void {
    const start = state.position.clone();
    const mid = new THREE.Vector3(
      (start.x + candidate.endPos.x) * 0.5,
      candidate.box.maxY + 0.35,
      (start.z + candidate.endPos.z) * 0.5
    );
    const curSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    const exitSpeed = Math.max(curSpeed, PHYSICS.SPRINT_SPEED * 0.96);
    const exitVelocity = forwardVec.clone().multiplyScalar(exitSpeed);
    exitVelocity.y = 1.4;

    this.arc = {
      kind: 'vault',
      start,
      mid,
      end: candidate.endPos,
      exitVelocity,
      elapsed: 0,
      duration: 0.32,
    };
    state.height = PHYSICS.STAND_HEIGHT;
  }

  private findMantleCandidate(
    state: PhysicsState,
    world: CollisionWorld,
    forwardVec: THREE.Vector3
  ): THREE.Vector3 | null {
    const p = state.position;
    const reachX = p.x + forwardVec.x * (PHYSICS.RADIUS + 0.55);
    const reachZ = p.z + forwardVec.z * (PHYSICS.RADIUS + 0.55);

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (b.tag === 'ramp' || b.tag === 'duct' || b.tag === 'wallrun') continue;

      const ledgeDelta = b.maxY - p.y;
      if (ledgeDelta < 0.35 || ledgeDelta > 1.65) continue;

      if (
        reachX >= b.minX &&
        reachX <= b.maxX &&
        reachZ >= b.minZ &&
        reachZ <= b.maxZ
      ) {
        const endPos = new THREE.Vector3(
          p.x + forwardVec.x * (PHYSICS.RADIUS + 0.72),
          b.maxY + 0.02,
          p.z + forwardVec.z * (PHYSICS.RADIUS + 0.72)
        );
        const r = PHYSICS.RADIUS - 0.04;
        if (
          !world.overlapsSolid(
            endPos.x - r,
            endPos.y + 0.05,
            endPos.z - r,
            endPos.x + r,
            endPos.y + PHYSICS.STAND_HEIGHT,
            endPos.z + r
          )
        ) {
          return endPos;
        }
      }
    }
    return null;
  }

  private startMantle(
    state: PhysicsState,
    endPos: THREE.Vector3,
    forwardVec: THREE.Vector3
  ): void {
    const start = state.position.clone();
    const mid = new THREE.Vector3(
      (start.x + endPos.x) * 0.5,
      endPos.y + 0.35,
      (start.z + endPos.z) * 0.5
    );
    const exitVelocity = forwardVec.clone().multiplyScalar(5.8);
    exitVelocity.y = 0.5;

    this.arc = {
      kind: 'mantle',
      start,
      mid,
      end: endPos,
      exitVelocity,
      elapsed: 0,
      duration: 0.28,
    };
    state.height = PHYSICS.STAND_HEIGHT;
  }

  private findNearbyZipline(state: PhysicsState, world: CollisionWorld): ZiplineRail | null {
    const handPos = new THREE.Vector3(
      state.position.x,
      state.position.y + 1.65,
      state.position.z
    );
    for (let i = 0; i < world.ziplines.length; i++) {
      const rail = world.ziplines[i];
      if (handPos.distanceTo(rail.start) <= 2.3) {
        return rail;
      }
    }
    return null;
  }
}
