import * as THREE from 'three';
import { CollisionWorld, SolidBox, ZiplineDef } from '../world/CollisionWorld';
import {
  getForwardVector,
  getHorizontalSpeed,
  InputState,
  PHYSICS,
  PlayerMotionState,
} from './PlayerPhysics';

export type ParkourMode = 'none' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

export interface ParkourEvent {
  type: 'slide-start' | 'wallrun-start' | 'wall-jump' | 'vault-start' | 'mantle-start' | 'zipline-start' | 'zipline-end';
}

export class ParkourSystem {
  public mode: ParkourMode = 'none';
  public wallSide: -1 | 0 | 1 = 0; // -1 = wall on left, +1 = wall on right
  public wallNormal = new THREE.Vector3();
  public activeWallId: string | null = null;
  public activeVaultId: string | null = null;
  public canVaultPrompt = false;
  public canZiplinePrompt = false;
  public animProgress = 0; // 0..1 progress for vault/mantle

  private slideTimer = 0;
  private wallRunTimer = 0;
  private lastWallId: string | null = null;
  private wallCooldown = 0;
  private ziplineCooldown = 0;

  // Vault / Mantle interpolation endpoints
  private lerpStart = new THREE.Vector3();
  private lerpMid = new THREE.Vector3();
  private lerpEnd = new THREE.Vector3();
  private lerpTimer = 0;
  private lerpDuration = 0.3;
  private exitVelocity = new THREE.Vector3();

  // Zipline state
  private activeZipline: ZiplineDef | null = null;
  private ziplineT = 0;
  private ziplineSpeed = 12;
  private readonly ziplineDir = new THREE.Vector3();
  private ziplineLength = 1;

  public reset(): void {
    this.mode = 'none';
    this.wallSide = 0;
    this.activeWallId = null;
    this.activeVaultId = null;
    this.lastWallId = null;
    this.wallCooldown = 0;
    this.ziplineCooldown = 0;
    this.slideTimer = 0;
    this.wallRunTimer = 0;
    this.canVaultPrompt = false;
    this.canZiplinePrompt = false;
    this.activeZipline = null;
    this.animProgress = 0;
  }

  public update(
    state: PlayerMotionState,
    world: CollisionWorld,
    input: InputState,
    dt: number,
  ): ParkourEvent | null {
    if (this.wallCooldown > 0) this.wallCooldown -= dt;
    if (this.ziplineCooldown > 0) this.ziplineCooldown -= dt;
    if (state.grounded) {
      this.lastWallId = null;
    }

    // Update contextual prompt flags even when in normal mode
    this.canVaultPrompt = this.mode === 'none' && this.findVaultTarget(state, world) !== null;
    this.canZiplinePrompt = this.mode === 'none' && this.findZiplineTarget(state, world) !== null;

    // 1. Active animated moves: Vault / Mantle / Zipline
    if (this.mode === 'vault' || this.mode === 'mantle') {
      return this.updateLerpMove(state, dt);
    }

    if (this.mode === 'zipline') {
      return this.updateZipline(state, input, dt);
    }

    // 2. Check Zipline attach (auto-attach when airborne near cable OR press E near ramp)
    if (this.ziplineCooldown <= 0) {
      const zip = this.findZiplineTarget(state, world);
      if (zip && (input.vaultPressed || input.vaultHeld || !state.grounded)) {
        this.startZipline(state, zip);
        return { type: 'zipline-start' };
      }
    }

    // 3. Check Vault (press or hold E approaching a vaultable obstacle)
    if ((input.vaultPressed || input.vaultHeld) && this.mode !== 'wallrun') {
      const target = this.findVaultTarget(state, world);
      if (target) {
        this.startVault(state, target);
        return { type: 'vault-start' };
      }
    }

    // 4. Update Slide
    if (this.mode === 'slide') {
      return this.updateSlide(state, world, input, dt);
    }

    // 5. Try to initiate Slide
    if (
      state.grounded &&
      (input.slidePressed || input.slideHeld) &&
      getHorizontalSpeed(state.velocity) >= PHYSICS.slideMinSpeed
    ) {
      this.startSlide(state);
      return { type: 'slide-start' };
    }

    // 6. Active Wall Run
    if (this.mode === 'wallrun') {
      return this.updateWallRun(state, world, input, dt);
    }

    // 7. Try to initiate Wall Run (airborne near a wall-run panel)
    if (!state.grounded && this.wallCooldown <= 0) {
      const candidate = this.findWallRunCandidate(state, world);
      if (candidate) {
        this.startWallRun(state, candidate.box, candidate.side);
        return { type: 'wallrun-start' };
      }
    }

    // 8. Ledge Recovery / Mantle (airborne moving toward rooftop ledge slightly above feet)
    if (!state.grounded && input.forward) {
      const ledge = this.findMantleLedge(state, world);
      if (ledge) {
        this.startMantle(state, ledge.targetPos);
        return { type: 'mantle-start' };
      }
    }

    return null;
  }

  private startSlide(state: PlayerMotionState): void {
    this.mode = 'slide';
    this.slideTimer = 0;
    const speed = getHorizontalSpeed(state.velocity);
    if (speed > 0.2) {
      const boost = Math.min(PHYSICS.slideMaxSpeed, speed + PHYSICS.slideBoost);
      const scale = boost / speed;
      state.velocity.x *= scale;
      state.velocity.z *= scale;
    }
  }

  private updateSlide(
    state: PlayerMotionState,
    world: CollisionWorld,
    input: InputState,
    dt: number,
  ): ParkourEvent | null {
    this.slideTimer += dt;
    const speed = getHorizontalSpeed(state.velocity);

    // Apply low slide friction while keeping momentum alive
    if (speed > 0.01) {
      const drop = PHYSICS.slideFriction * dt;
      const next = Math.max(0, speed - drop);
      const factor = next / speed;
      state.velocity.x *= factor;
      state.velocity.z *= factor;
    }

    const mustStayLow = !world.hasHeadroom(state.position, PHYSICS.radius, PHYSICS.standHeight);

    // Allow jumping right out of a slide (slide-hop preserves speed!)
    if (state.jumpBufferTimer > 0 && !mustStayLow) {
      this.mode = 'none';
      state.velocity.y = PHYSICS.jumpVelocity;
      state.grounded = false;
      state.coyoteTimer = 0;
      state.jumpBufferTimer = 0;
      return null;
    }

    // End slide when released, timed out, slowed down, or dropped off ledge (if headroom permits)
    const shouldEnd =
      (!input.slideHeld || this.slideTimer >= PHYSICS.slideMaxDuration || speed < 2.2 || !state.grounded) &&
      !mustStayLow;

    if (shouldEnd) {
      this.mode = 'none';
    }

    return null;
  }

  private findWallRunCandidate(
    state: PlayerMotionState,
    world: CollisionWorld,
  ): { box: SolidBox; side: -1 | 1 } | null {
    const speed = getHorizontalSpeed(state.velocity);
    if (speed < PHYSICS.wallRunMinSpeed) return null;

    const fwd = getForwardVector(state.yaw);
    const right = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));

    for (let i = 0; i < world.wallRuns.length; i++) {
      const box = world.wallRuns[i];
      if (box.id === this.lastWallId) continue;
      if (!box.wallNormal) continue;

      // Player must vertically overlap the runnable panel
      if (state.position.y + 0.5 > box.max.y || state.position.y + 1.4 < box.min.y) continue;
      // Must be within Z span of panel
      if (state.position.z < box.min.z - 0.3 || state.position.z > box.max.z + 0.3) continue;

      const closestX = Math.max(box.min.x, Math.min(state.position.x, box.max.x));
      const closestZ = Math.max(box.min.z, Math.min(state.position.z, box.max.z));
      const dx = state.position.x - closestX;
      const dz = state.position.z - closestZ;
      const dist = Math.hypot(dx, dz);
      if (dist > PHYSICS.wallRunDetectDist) continue;

      // Must be roughly facing along the wall, not straight into it
      const forwardDotNormal = Math.abs(fwd.dot(box.wallNormal));
      if (forwardDotNormal > 0.78) continue;

      // Determine whether wall is on left (-1) or right (+1) relative to camera look
      const side: -1 | 1 = box.wallNormal.dot(right) < 0 ? 1 : -1;
      return { box, side };
    }
    return null;
  }

  private startWallRun(state: PlayerMotionState, box: SolidBox, side: -1 | 1): void {
    this.mode = 'wallrun';
    this.activeWallId = box.id;
    this.wallSide = side;
    this.wallNormal.copy(box.wallNormal!);
    this.wallRunTimer = 0;

    // Gentle upward stick if player was beginning to descend
    if (state.velocity.y < 1.8) {
      state.velocity.y = 2.0;
    }

    // Drive velocity cleanly along the wall tangent toward forward look direction
    const fwd = getForwardVector(state.yaw);
    const tangent = new THREE.Vector3(-this.wallNormal.z, 0, this.wallNormal.x).normalize();
    if (tangent.dot(fwd) < 0) tangent.negate();

    const targetSpeed = Math.max(PHYSICS.wallRunSpeed, getHorizontalSpeed(state.velocity));
    state.velocity.x = tangent.x * targetSpeed;
    state.velocity.z = tangent.z * targetSpeed;
  }

  private updateWallRun(
    state: PlayerMotionState,
    world: CollisionWorld,
    input: InputState,
    dt: number,
  ): ParkourEvent | null {
    this.wallRunTimer += dt;

    // Wall jump away from wall!
    if (state.jumpBufferTimer > 0) {
      const fwd = getForwardVector(state.yaw);
      const speed = Math.max(PHYSICS.wallRunSpeed, getHorizontalSpeed(state.velocity));
      state.velocity.x = fwd.x * (speed + PHYSICS.wallJumpForwardBoost) + this.wallNormal.x * PHYSICS.wallJumpAway;
      state.velocity.z = fwd.z * (speed + PHYSICS.wallJumpForwardBoost) + this.wallNormal.z * PHYSICS.wallJumpAway;
      state.velocity.y = PHYSICS.wallJumpUp;
      state.jumpBufferTimer = 0;

      this.lastWallId = this.activeWallId;
      this.activeWallId = null;
      this.wallSide = 0;
      this.wallCooldown = 0.22;
      this.mode = 'none';
      return { type: 'wall-jump' };
    }

    // Validate player is still next to the wall panel
    const wall = world.wallRuns.find((w) => w.id === this.activeWallId);
    const tooLong = this.wallRunTimer >= PHYSICS.wallRunMaxDuration;
    const hitGround = state.grounded;
    let lostWall = !wall;
    if (wall) {
      const closestX = Math.max(wall.min.x, Math.min(state.position.x, wall.max.x));
      const closestZ = Math.max(wall.min.z, Math.min(state.position.z, wall.max.z));
      const dist = Math.hypot(state.position.x - closestX, state.position.z - closestZ);
      if (dist > PHYSICS.wallRunDetectDist + 0.35 || state.position.z < wall.min.z - 0.5 || state.position.z > wall.max.z + 0.5) {
        lostWall = true;
      }
    }

    if (tooLong || hitGround || lostWall || !input.forward) {
      this.lastWallId = this.activeWallId;
      this.activeWallId = null;
      this.wallSide = 0;
      this.wallCooldown = 0.16;
      this.mode = 'none';
      return null;
    }

    // Reduced gravity while running along wall
    state.velocity.y -= PHYSICS.wallRunGravity * dt;
    // Keep subtly pressed near wall without tunneling
    state.velocity.x -= this.wallNormal.x * 1.4 * dt;
    state.velocity.z -= this.wallNormal.z * 1.4 * dt;

    return null;
  }

  private findVaultTarget(state: PlayerMotionState, world: CollisionWorld): SolidBox | null {
    const fwd = getForwardVector(state.yaw);
    let best: SolidBox | null = null;
    let bestDist = Infinity;

    for (let i = 0; i < world.vaultables.length; i++) {
      const b = world.vaultables[i];
      const obsHeightAboveFeet = b.max.y - state.position.y;
      if (obsHeightAboveFeet < 0.38 || obsHeightAboveFeet > 1.55) continue;

      const closestX = Math.max(b.min.x, Math.min(state.position.x, b.max.x));
      const closestZ = Math.max(b.min.z, Math.min(state.position.z, b.max.z));
      const dx = closestX - state.position.x;
      const dz = closestZ - state.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > PHYSICS.vaultMaxRange) continue;

      // Must be facing obstacle
      if (dist > 0.05) {
        const dot = (dx * fwd.x + dz * fwd.z) / dist;
        if (dot < 0.52) continue;
      }

      if (dist < bestDist) {
        bestDist = dist;
        best = b;
      }
    }
    return best;
  }

  private startVault(state: PlayerMotionState, target: SolidBox): void {
    this.mode = 'vault';
    this.activeVaultId = target.id;
    this.lerpTimer = 0;
    this.lerpDuration = PHYSICS.vaultDuration;
    this.animProgress = 0;

    const fwd = getForwardVector(state.yaw);
    const speed = Math.max(PHYSICS.vaultMinExitSpeed, getHorizontalSpeed(state.velocity));

    this.lerpStart.copy(state.position);
    // Clear past the far side of the obstacle cleanly
    const depth = Math.min(2.2, Math.abs(target.max.z - target.min.z));
    const endDist = Math.max(2.15, depth + 1.35);
    this.lerpEnd.set(
      state.position.x + fwd.x * endDist,
      target.max.y - 0.15, // slight natural landing drop onto floor behind obstacle
      state.position.z + fwd.z * endDist,
    );
    // Keep end height at least at start floor height if obstacle sits on flat ground
    if (this.lerpEnd.y < this.lerpStart.y) {
      this.lerpEnd.y = this.lerpStart.y;
    } else {
      this.lerpEnd.y = Math.max(this.lerpStart.y, target.min.y);
    }

    this.lerpMid.set(
      (this.lerpStart.x + this.lerpEnd.x) * 0.5,
      target.max.y + 0.42,
      (this.lerpStart.z + this.lerpEnd.z) * 0.5,
    );

    this.exitVelocity.set(fwd.x * speed, -0.5, fwd.z * speed);
    state.velocity.set(0, 0, 0);
  }

  private findMantleLedge(
    state: PlayerMotionState,
    world: CollisionWorld,
  ): { targetPos: THREE.Vector3 } | null {
    const fwd = getForwardVector(state.yaw);
    const checkDist = PHYSICS.radius + 0.55;
    const probeX = state.position.x + fwd.x * checkDist;
    const probeZ = state.position.z + fwd.z * checkDist;

    for (let i = 0; i < world.solids.length; i++) {
      const b = world.solids[i];
      if (b.noMantle || b.vaultable || b.isWallRun) continue;
      if (probeX < b.min.x || probeX > b.max.x) continue;
      if (probeZ < b.min.z || probeZ > b.max.z) continue;

      const deltaY = b.max.y - state.position.y;
      // Generous forgiving ledge grab window!
      if (deltaY >= 0.35 && deltaY <= 2.05) {
        // Player shouldn't be way above or shooting straight up rapidly
        if (state.velocity.y < 5.5) {
          const targetPos = new THREE.Vector3(
            state.position.x + fwd.x * 1.15,
            b.max.y + 0.02,
            state.position.z + fwd.z * 1.15,
          );
          return { targetPos };
        }
      }
    }
    return null;
  }

  private startMantle(state: PlayerMotionState, targetPos: THREE.Vector3): void {
    this.mode = 'mantle';
    this.activeVaultId = null;
    this.lerpTimer = 0;
    this.lerpDuration = PHYSICS.mantleDuration;
    this.animProgress = 0;

    this.lerpStart.copy(state.position);
    this.lerpEnd.copy(targetPos);
    this.lerpMid.set(
      state.position.x * 0.7 + targetPos.x * 0.3,
      targetPos.y + 0.22,
      state.position.z * 0.7 + targetPos.z * 0.3,
    );

    const fwd = getForwardVector(state.yaw);
    this.exitVelocity.set(fwd.x * 5.8, 0, fwd.z * 5.8);
    state.velocity.set(0, 0, 0);
  }

  private updateLerpMove(state: PlayerMotionState, dt: number): ParkourEvent | null {
    this.lerpTimer += dt;
    const t = Math.min(1, this.lerpTimer / this.lerpDuration);
    this.animProgress = t;

    // Smooth quadratic Bezier arc
    const u = 1 - t;
    state.position.set(
      u * u * this.lerpStart.x + 2 * u * t * this.lerpMid.x + t * t * this.lerpEnd.x,
      u * u * this.lerpStart.y + 2 * u * t * this.lerpMid.y + t * t * this.lerpEnd.y,
      u * u * this.lerpStart.z + 2 * u * t * this.lerpMid.z + t * t * this.lerpEnd.z,
    );

    if (t >= 1) {
      state.velocity.copy(this.exitVelocity);
      state.grounded = this.mode === 'mantle';
      this.mode = 'none';
      this.activeVaultId = null;
      this.animProgress = 0;
    }
    return null;
  }

  private findZiplineTarget(state: PlayerMotionState, world: CollisionWorld): ZiplineDef | null {
    const chestPos = new THREE.Vector3(state.position.x, state.position.y + 1.35, state.position.z);
    for (let i = 0; i < world.ziplines.length; i++) {
      const z = world.ziplines[i];
      const dist = chestPos.distanceTo(z.start);
      if (dist <= z.captureRadius) {
        return z;
      }
      // Also allow catching first 18% of the cable directly
      const seg = new THREE.Vector3().subVectors(z.end, z.start);
      const lenSq = seg.lengthSq();
      const proj = Math.max(0, Math.min(0.18, new THREE.Vector3().subVectors(chestPos, z.start).dot(seg) / lenSq));
      const nearest = z.start.clone().addScaledVector(seg, proj);
      if (chestPos.distanceTo(nearest) <= z.captureRadius * 0.85) {
        return z;
      }
    }
    return null;
  }

  private startZipline(state: PlayerMotionState, zip: ZiplineDef): void {
    this.mode = 'zipline';
    this.activeZipline = zip;
    this.ziplineT = 0;
    this.ziplineSpeed = Math.max(zip.launchSpeed, getHorizontalSpeed(state.velocity) + 2.5);
    this.ziplineDir.subVectors(zip.end, zip.start);
    this.ziplineLength = this.ziplineDir.length();
    this.ziplineDir.normalize();
    state.grounded = false;
    state.velocity.set(0, 0, 0);
  }

  private updateZipline(
    state: PlayerMotionState,
    input: InputState,
    dt: number,
  ): ParkourEvent | null {
    const zip = this.activeZipline;
    if (!zip) {
      this.mode = 'none';
      return null;
    }

    // Accelerate smoothly down the cable
    this.ziplineSpeed = Math.min(zip.maxSpeed, this.ziplineSpeed + 6.2 * dt);
    this.ziplineT += (this.ziplineSpeed * dt) / this.ziplineLength;
    this.animProgress = Math.min(1, this.ziplineT);

    // Position player suspended underneath the cable (eyes right below cable just like ref-1-zipline.png!)
    const cablePt = zip.start.clone().addScaledVector(this.ziplineDir, Math.min(1, this.ziplineT) * this.ziplineLength);
    state.position.set(cablePt.x, cablePt.y - 1.95, cablePt.z);
    state.velocity.copy(this.ziplineDir).multiplyScalar(this.ziplineSpeed);

    // Release early with Space or automatically at end of cable
    if (this.ziplineT >= 0.99 || (input.jumpPressed && this.ziplineT > 0.14)) {
      const fwd = getForwardVector(state.yaw);
      if (input.jumpPressed && this.ziplineT < 0.99) {
        state.velocity.set(fwd.x * this.ziplineSpeed * 0.72, 6.2, fwd.z * this.ziplineSpeed * 0.72);
      } else {
        state.velocity.copy(zip.exitForwardBoost);
      }
      this.activeZipline = null;
      this.ziplineCooldown = 0.65;
      this.mode = 'none';
      this.animProgress = 0;
      return { type: 'zipline-end' };
    }

    return null;
  }
}
