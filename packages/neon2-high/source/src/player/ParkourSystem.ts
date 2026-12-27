import * as THREE from 'three';
import { BoxCollider, CollisionWorld, ZiplineDef } from '../world/CollisionWorld';
import { MovementInput, PLAYER_CONSTANTS, PlayerPhysics } from './PlayerPhysics';

export type ParkourAction = 'none' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

export interface ParkourEvents {
  wallRunStarted: boolean;
  wallJumped: boolean;
  vaultStarted: boolean;
  mantleStarted: boolean;
  ziplineStarted: boolean;
  ziplineEnded: boolean;
}

export interface ActionPrompt {
  key: string;
  label: string;
}

interface VaultCandidate {
  box: BoxCollider;
  endPos: THREE.Vector3;
  apexY: number;
  dirX: number;
  dirZ: number;
}

interface MantleCandidate {
  endPos: THREE.Vector3;
  dirX: number;
  dirZ: number;
}

export class ParkourSystem {
  public action: ParkourAction = 'none';

  // Wall run state
  public wallSide: 'left' | 'right' | null = null;
  public wallNormal = new THREE.Vector3();
  public wallTangent = new THREE.Vector3();
  public wallRunTimer = 0;
  public wallRunMaxDuration = 1.65;
  private activeWallId = -1;
  private wallCooldowns = new Map<number, number>();
  private wallRunSpeed = 12.0;

  // Vault / Mantle interpolation state
  public moveProgress = 0;
  private moveDuration = 0.30;
  private moveStart = new THREE.Vector3();
  private moveEnd = new THREE.Vector3();
  private moveApexY = 0;
  private moveExitDir = new THREE.Vector3();
  private moveExitSpeed = 10.8;
  private interactBufferTimer = 0;

  // Zipline state
  private activeZipline: ZiplineDef | null = null;
  public ziplineProgress = 0;
  private ziplineLength = 1;
  private ziplineSpeed = 16.0;
  private ziplineDir = new THREE.Vector3();
  private ziplineCooldown = 0;

  public currentPrompt: ActionPrompt | null = null;

  public reset(): void {
    this.action = 'none';
    this.wallSide = null;
    this.wallRunTimer = 0;
    this.activeWallId = -1;
    this.wallCooldowns.clear();
    this.moveProgress = 0;
    this.interactBufferTimer = 0;
    this.activeZipline = null;
    this.ziplineProgress = 0;
    this.ziplineCooldown = 0;
    this.currentPrompt = null;
  }

  public getActiveZiplineHeading(): number | null {
    if (this.action !== 'zipline' || !this.activeZipline) return null;
    return Math.atan2(-this.ziplineDir.x, -this.ziplineDir.z);
  }

  /**
   * Returns true if parkour system took ownership of physics this step.
   */
  public step(
    dt: number,
    yaw: number,
    input: MovementInput,
    physics: PlayerPhysics,
    world: CollisionWorld,
  ): { handled: boolean; events: ParkourEvents } {
    const events: ParkourEvents = {
      wallRunStarted: false,
      wallJumped: false,
      vaultStarted: false,
      mantleStarted: false,
      ziplineStarted: false,
      ziplineEnded: false,
    };

    // Decay cooldowns
    for (const [id, cd] of this.wallCooldowns.entries()) {
      if (cd - dt <= 0) {
        this.wallCooldowns.delete(id);
      } else {
        this.wallCooldowns.set(id, cd - dt);
      }
    }
    if (this.ziplineCooldown > 0) {
      this.ziplineCooldown = Math.max(0, this.ziplineCooldown - dt);
    }

    if (input.interactPressed) {
      this.interactBufferTimer = 0.18;
    } else {
      this.interactBufferTimer = Math.max(0, this.interactBufferTimer - dt);
    }

    // Clear wall cooldowns when solidly grounded
    if (physics.grounded && this.action === 'none') {
      this.wallCooldowns.clear();
    }

    this.currentPrompt = null;

    // 1. Handle ongoing Zipline
    if (this.action === 'zipline' && this.activeZipline) {
      this.updateZipline(dt, input, physics, events);
      return { handled: true, events };
    }

    // 2. Handle ongoing Vault or Mantle
    if (this.action === 'vault' || this.action === 'mantle') {
      this.updateInterpolatedMove(dt, physics);
      return { handled: true, events };
    }

    // 3. Handle ongoing Wall Run
    if (this.action === 'wallrun') {
      this.updateWallRun(dt, yaw, input, physics, world, events);
      return { handled: true, events };
    }

    // --- Detection for starting new parkour moves ---

    // A. Zipline detection (auto-grab near cable start when airborne/running forward, or press E)
    if (this.ziplineCooldown <= 0) {
      const zip = this.findZipline(physics, world);
      if (zip) {
        const chestDist = Math.hypot(
          physics.position.x - zip.start.x,
          physics.position.y + 1.25 - zip.start.y,
          physics.position.z - zip.start.z,
        );
        this.currentPrompt = { key: 'E', label: 'RIDE ZIPLINE' };
        const autoGrab =
          chestDist < zip.grabRadius &&
          (input.forward > 0.1 || physics.getHorizontalSpeed() > 3.2);
        if (autoGrab || this.interactBufferTimer > 0) {
          this.startZipline(zip, physics);
          this.interactBufferTimer = 0;
          events.ziplineStarted = true;
          return { handled: true, events };
        }
      }
    }

    // B. Vault detection
    const vaultCandidate = this.findVaultCandidate(yaw, physics, world);
    if (vaultCandidate) {
      this.currentPrompt = { key: 'E', label: 'VAULT' };
      if (this.interactBufferTimer > 0) {
        this.startVault(vaultCandidate, physics);
        this.interactBufferTimer = 0;
        events.vaultStarted = true;
        return { handled: true, events };
      }
    }

    // C. Ledge Recovery / Mantle detection
    if (!physics.grounded && physics.velocity.y < 4.5) {
      const mantle = this.findMantleCandidate(yaw, physics, world);
      if (mantle && (input.forward > 0.1 || input.jumpHeld || this.interactBufferTimer > 0)) {
        this.startMantle(mantle, physics);
        this.interactBufferTimer = 0;
        events.mantleStarted = true;
        return { handled: true, events };
      }
    } else if (physics.grounded) {
      // Allow intentional mantle up a climbable ledge (1.3m..2.05m) when pressing E or Space right in front of it
      const mantle = this.findMantleCandidate(yaw, physics, world);
      if (mantle && !vaultCandidate) {
        this.currentPrompt = { key: 'SPACE', label: 'CLIMB LEDGE' };
        if (this.interactBufferTimer > 0) {
          this.startMantle(mantle, physics);
          this.interactBufferTimer = 0;
          events.mantleStarted = true;
          return { handled: true, events };
        }
      }
    }

    // D. Wall Run attachment (airborne & moving fast enough beside a runnable wall)
    if (!physics.grounded) {
      if (this.tryStartWallRun(yaw, input, physics, world)) {
        events.wallRunStarted = true;
        return { handled: true, events };
      }
    }

    return { handled: false, events };
  }

  private findZipline(physics: PlayerPhysics, world: CollisionWorld): ZiplineDef | null {
    const px = physics.position.x;
    const py = physics.position.y + 1.1; // chest height
    const pz = physics.position.z;

    for (let i = 0; i < world.ziplines.length; i++) {
      const z = world.ziplines[i];
      const dx = px - z.start.x;
      const dy = py - z.start.y;
      const dz = pz - z.start.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= z.grabRadius + 0.9) {
        return z;
      }
    }
    return null;
  }

  private startZipline(zip: ZiplineDef, physics: PlayerPhysics): void {
    this.action = 'zipline';
    this.activeZipline = zip;
    this.ziplineProgress = 0;
    this.ziplineDir.subVectors(zip.end, zip.start);
    this.ziplineLength = Math.max(1, this.ziplineDir.length());
    this.ziplineDir.normalize();
    this.ziplineSpeed = Math.max(16.0, physics.getHorizontalSpeed() + 5.0);

    physics.isSliding = false;
    physics.isCrouching = false;
    physics.grounded = false;
    physics.height = PLAYER_CONSTANTS.STAND_HEIGHT;
  }

  private updateZipline(
    dt: number,
    input: MovementInput,
    physics: PlayerPhysics,
    events: ParkourEvents,
  ): void {
    const zip = this.activeZipline!;
    // Accelerate smoothly downhill along the cable
    this.ziplineSpeed = Math.min(22.5, this.ziplineSpeed + 5.0 * dt);
    this.ziplineProgress += (this.ziplineSpeed * dt) / this.ziplineLength;

    const t = Math.min(1, this.ziplineProgress);
    const cablePos = new THREE.Vector3().lerpVectors(zip.start, zip.end, t);
    // Hang player feet below the cable line
    physics.position.set(cablePos.x, cablePos.y - 1.95, cablePos.z);
    physics.velocity.copy(this.ziplineDir).multiplyScalar(this.ziplineSpeed);

    const earlyJump = input.jumpPressed && t > 0.25;
    if (t >= 0.97 || earlyJump) {
      // Clean dismount onto destination rooftop with forward horizontal momentum
      const horizDir = new THREE.Vector3(this.ziplineDir.x, 0, this.ziplineDir.z).normalize();
      physics.velocity.set(
        horizDir.x * 11.2,
        earlyJump ? 7.5 : 1.8,
        horizDir.z * 11.2,
      );
      if (!earlyJump) {
        // Place slightly above landing surface so player touches down cleanly
        physics.position.y = Math.max(physics.position.y, zip.end.y - 1.85);
      }
      this.action = 'none';
      this.activeZipline = null;
      this.ziplineCooldown = 0.8;
      events.ziplineEnded = true;
    }
  }

  private findVaultCandidate(
    yaw: number,
    physics: PlayerPhysics,
    world: CollisionWorld,
  ): VaultCandidate | null {
    if (physics.isSliding || physics.isCrouching) return null;

    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const r = PLAYER_CONSTANTS.RADIUS;
    const px = physics.position.x;
    const py = physics.position.y;
    const pz = physics.position.z;

    let best: VaultCandidate | null = null;
    let bestDist = Infinity;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (!b.vaultable) continue;

      const relTop = b.maxY - py;
      if (relTop < 0.45 || relTop > 1.50) continue;

      // Closest point on box XZ to player
      const clampedX = Math.max(b.minX, Math.min(px, b.maxX));
      const clampedZ = Math.max(b.minZ, Math.min(pz, b.maxZ));
      const dx = clampedX - px;
      const dz = clampedZ - pz;
      const dist = Math.hypot(dx, dz);

      if (dist > 2.25) continue;

      // Must be facing toward obstacle
      if (dist > 0.05) {
        const dot = (dx * fwdX + dz * fwdZ) / dist;
        if (dot < 0.48) continue;
      }

      // Compute primary traversal direction (snap toward dominant axis of player look)
      let dirX = fwdX;
      let dirZ = fwdZ;
      const len = Math.hypot(dirX, dirZ) || 1;
      dirX /= len;
      dirZ /= len;

      // Project through box along traversal ray to verify thickness <= 2.3m
      const thickness = this.measureBoxThickness(px, pz, dirX, dirZ, b);
      if (thickness === null || thickness > 2.35) continue;

      // Destination just past the far face
      const travelDist = dist + thickness + r + 0.35;
      const endX = px + dirX * travelDist;
      const endZ = pz + dirZ * travelDist;
      const endY = b.maxY + 0.06;

      // Verify headroom above box top and at destination
      const midX = (px + endX) * 0.5;
      const midZ = (pz + endZ) * 0.5;
      if (
        !world.hasSpace(midX, b.maxY + 0.06, midZ, r * 0.9, PLAYER_CONSTANTS.STAND_HEIGHT, b.id)
      ) {
        continue;
      }

      if (dist < bestDist) {
        bestDist = dist;
        best = {
          box: b,
          endPos: new THREE.Vector3(endX, Math.max(py, endY - 0.15), endZ),
          apexY: b.maxY + 0.22,
          dirX,
          dirZ,
        };
      }
    }

    return best;
  }

  private measureBoxThickness(
    ox: number,
    oz: number,
    dx: number,
    dz: number,
    b: BoxCollider,
  ): number | null {
    // 2D ray-AABB intersection in XZ
    let tMin = -Infinity;
    let tMax = Infinity;

    if (Math.abs(dx) < 1e-5) {
      if (ox < b.minX || ox > b.maxX) return null;
    } else {
      const tx1 = (b.minX - ox) / dx;
      const tx2 = (b.maxX - ox) / dx;
      tMin = Math.max(tMin, Math.min(tx1, tx2));
      tMax = Math.min(tMax, Math.max(tx1, tx2));
    }

    if (Math.abs(dz) < 1e-5) {
      if (oz < b.minZ || oz > b.maxZ) return null;
    } else {
      const tz1 = (b.minZ - oz) / dz;
      const tz2 = (b.maxZ - oz) / dz;
      tMin = Math.max(tMin, Math.min(tz1, tz2));
      tMax = Math.min(tMax, Math.max(tz1, tz2));
    }

    if (tMax < Math.max(0, tMin)) return null;
    const entry = Math.max(0, tMin);
    return tMax - entry;
  }

  private startVault(cand: VaultCandidate, physics: PlayerPhysics): void {
    this.action = 'vault';
    this.moveProgress = 0;
    this.moveDuration = 0.28;
    this.moveStart.copy(physics.position);
    this.moveEnd.copy(cand.endPos);
    this.moveApexY = cand.apexY;
    this.moveExitDir.set(cand.dirX, 0, cand.dirZ).normalize();
    this.moveExitSpeed = Math.max(physics.getHorizontalSpeed(), 10.8);

    physics.isSliding = false;
    physics.isCrouching = false;
    physics.grounded = false;
    physics.height = PLAYER_CONSTANTS.STAND_HEIGHT;
  }

  private findMantleCandidate(
    yaw: number,
    physics: PlayerPhysics,
    world: CollisionWorld,
  ): MantleCandidate | null {
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const r = PLAYER_CONSTANTS.RADIUS;
    const px = physics.position.x;
    const py = physics.position.y;
    const pz = physics.position.z;

    const probeDist = 0.85;
    const probeX = px + fwdX * probeDist;
    const probeZ = pz + fwdZ * probeDist;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (!b.mantleable || b.vaultable) continue;

      const relTop = b.maxY - py;
      // Reachable ledge lip: slightly above knee to just above fingertips
      if (relTop < 0.65 || relTop > 2.15) continue;

      // Probe point must lie within box XZ footprint
      if (probeX < b.minX + 0.05 || probeX > b.maxX - 0.05) continue;
      if (probeZ < b.minZ + 0.05 || probeZ > b.maxZ - 0.05) continue;

      // Player must currently be outside (in front of) the box horizontally
      const insideNow =
        px > b.minX - r * 0.2 &&
        px < b.maxX + r * 0.2 &&
        pz > b.minZ - r * 0.2 &&
        pz < b.maxZ + r * 0.2;
      if (insideNow && py >= b.maxY - 0.3) continue;

      // Target standing point safely onto the ledge
      const targetX = Math.max(b.minX + r + 0.12, Math.min(b.maxX - r - 0.12, probeX + fwdX * 0.25));
      const targetZ = Math.max(b.minZ + r + 0.12, Math.min(b.maxZ - r - 0.12, probeZ + fwdZ * 0.25));
      const targetY = b.maxY + 0.02;

      if (!world.hasSpace(targetX, targetY, targetZ, r, PLAYER_CONSTANTS.STAND_HEIGHT, b.id)) {
        continue;
      }

      return {
        endPos: new THREE.Vector3(targetX, targetY, targetZ),
        dirX: fwdX,
        dirZ: fwdZ,
      };
    }

    return null;
  }

  private startMantle(cand: MantleCandidate, physics: PlayerPhysics): void {
    this.action = 'mantle';
    this.moveProgress = 0;
    this.moveDuration = 0.28;
    this.moveStart.copy(physics.position);
    this.moveEnd.copy(cand.endPos);
    this.moveApexY = cand.endPos.y + 0.12;
    this.moveExitDir.set(cand.dirX, 0, cand.dirZ).normalize();
    this.moveExitSpeed = Math.max(5.8, Math.min(physics.getHorizontalSpeed(), 9.2));

    physics.isSliding = false;
    physics.isCrouching = false;
    physics.grounded = false;
    physics.height = PLAYER_CONSTANTS.STAND_HEIGHT;
  }

  private updateInterpolatedMove(dt: number, physics: PlayerPhysics): void {
    this.moveProgress += dt / this.moveDuration;
    const t = Math.min(1, this.moveProgress);
    // Smooth ease-out curve
    const ease = 1 - Math.pow(1 - t, 2.2);

    const x = THREE.MathUtils.lerp(this.moveStart.x, this.moveEnd.x, ease);
    const z = THREE.MathUtils.lerp(this.moveStart.z, this.moveEnd.z, ease);

    let y: number;
    if (this.action === 'vault') {
      // Smooth parabolic arc peaking over the obstacle
      const baseY = THREE.MathUtils.lerp(this.moveStart.y, this.moveEnd.y, t);
      const lift = Math.max(0, this.moveApexY - baseY);
      y = baseY + Math.sin(t * Math.PI) * lift;
    } else {
      // Mantle rises first, then pulls forward onto the deck
      const yEase = Math.min(1, t * 1.35);
      const ySmooth = yEase * yEase * (3 - 2 * yEase);
      y = THREE.MathUtils.lerp(this.moveStart.y, this.moveEnd.y, ySmooth);
    }

    physics.position.set(x, y, z);
    physics.velocity.set(
      this.moveExitDir.x * this.moveExitSpeed,
      0,
      this.moveExitDir.z * this.moveExitSpeed,
    );

    if (t >= 1) {
      const wasMantle = this.action === 'mantle';
      this.action = 'none';
      physics.position.copy(this.moveEnd);
      physics.velocity.set(
        this.moveExitDir.x * this.moveExitSpeed,
        wasMantle ? -0.4 : -1.2,
        this.moveExitDir.z * this.moveExitSpeed,
      );
      if (wasMantle) {
        physics.grounded = true;
      }
    }
  }

  private tryStartWallRun(
    yaw: number,
    input: MovementInput,
    physics: PlayerPhysics,
    world: CollisionWorld,
  ): boolean {
    const horizSpeed = physics.getHorizontalSpeed();
    if (horizSpeed < 5.2 && input.forward <= 0.1) return false;
    if (physics.velocity.y < -12.0) return false;

    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const r = PLAYER_CONSTANTS.RADIUS;
    const px = physics.position.x;
    const py = physics.position.y;
    const pz = physics.position.z;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (!b.wallRun) continue;
      if ((this.wallCooldowns.get(b.id) ?? 0) > 0) continue;

      // Vertical overlap with runnable wall
      if (py + 0.35 > b.maxY || py + 1.55 < b.minY) continue;

      const nx = b.wallRunNormalX;
      const nz = b.wallRunNormalZ;

      // Check proximity to the runnable face
      let faceDist = Infinity;
      let withinSpan = false;

      if (Math.abs(nx) > 0.5) {
        // Wall faces along +X or -X, runs along Z
        const faceX = nx > 0 ? b.maxX : b.minX;
        faceDist = (px - faceX) * nx;
        withinSpan = pz >= b.minZ + 0.15 && pz <= b.maxZ - 0.15;
      } else if (Math.abs(nz) > 0.5) {
        // Wall faces along +Z or -Z, runs along X
        const faceZ = nz > 0 ? b.maxZ : b.minZ;
        faceDist = (pz - faceZ) * nz;
        withinSpan = px >= b.minX + 0.15 && px <= b.maxX - 0.15;
      }

      if (!withinSpan || faceDist < r - 0.12 || faceDist > r + 0.78) continue;

      // Tangent along the wall
      const tx1 = -nz;
      const tz1 = nx;
      // Pick tangent aligned with player look / velocity
      const lookDot = fwdX * tx1 + fwdZ * tz1;
      const velDot = physics.velocity.x * tx1 + physics.velocity.z * tz1;
      const align = Math.abs(velDot) > 1.5 ? velDot : lookDot;
      if (Math.abs(lookDot) < 0.25 && Math.abs(velDot) < 2.5) continue;

      const sign = align >= 0 ? 1 : -1;
      const tanX = tx1 * sign;
      const tanZ = tz1 * sign;

      // Determine whether wall is on player's left or right using cross(fwd, normal)
      // Right vector of player = (cosY, -sinY) = (-fwdZ, fwdX)
      const rightX = -fwdZ;
      const rightZ = fwdX;
      // Wall is on right if outward normal points LEFT (-right)
      const sideDot = rightX * nx + rightZ * nz;
      this.wallSide = sideDot < 0 ? 'right' : 'left';

      this.action = 'wallrun';
      this.activeWallId = b.id;
      this.wallNormal.set(nx, 0, nz);
      this.wallTangent.set(tanX, 0, tanZ);
      this.wallRunTimer = 0;
      this.wallRunSpeed = Math.max(12.2, Math.min(horizSpeed + 1.0, 14.0));

      // Gentle initial lift so catching a wall slightly below horizontal still carries smoothly
      physics.velocity.y = Math.max(physics.velocity.y * 0.35, 2.4);
      physics.isSliding = false;
      physics.isCrouching = false;
      physics.height = PLAYER_CONSTANTS.STAND_HEIGHT;
      return true;
    }

    return false;
  }

  private updateWallRun(
    dt: number,
    yaw: number,
    input: MovementInput,
    physics: PlayerPhysics,
    world: CollisionWorld,
    events: ParkourEvents,
  ): void {
    this.wallRunTimer += dt;

    // Find active wall
    const wall = world.boxes.find((b) => b.id === this.activeWallId);
    if (!wall) {
      this.endWallRun(0.35);
      return;
    }

    const r = PLAYER_CONSTANTS.RADIUS;
    const nx = this.wallNormal.x;
    const nz = this.wallNormal.z;

    // Wall jump on Space
    if (input.jumpPressed || physics.jumpBufferTimer > 0) {
      physics.jumpBufferTimer = 0;
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      // Blend wall tangent with player look so jumping forward/diagonal feels intuitive
      const jumpDirX = this.wallTangent.x * 0.72 + fwdX * 0.28;
      const jumpDirZ = this.wallTangent.z * 0.72 + fwdZ * 0.28;
      const jLen = Math.hypot(jumpDirX, jumpDirZ) || 1;

      physics.velocity.x = (jumpDirX / jLen) * Math.max(11.6, this.wallRunSpeed) + nx * 7.2;
      physics.velocity.z = (jumpDirZ / jLen) * Math.max(11.6, this.wallRunSpeed) + nz * 7.2;
      physics.velocity.y = 9.0;
      this.endWallRun(0.42);
      events.wallJumped = true;
      return;
    }

    // Move along wall tangent with reduced gravity
    const wallGravity = 5.4;
    physics.velocity.y -= wallGravity * dt;
    if (physics.velocity.y < -4.2) physics.velocity.y = -4.2;

    physics.velocity.x = this.wallTangent.x * this.wallRunSpeed;
    physics.velocity.z = this.wallTangent.z * this.wallRunSpeed;

    // Advance position
    physics.position.x += physics.velocity.x * dt;
    physics.position.z += physics.velocity.z * dt;
    physics.position.y += physics.velocity.y * dt;

    // Gently keep player hugging the wall face
    if (Math.abs(nx) > 0.5) {
      const faceX = nx > 0 ? wall.maxX : wall.minX;
      const targetX = faceX + nx * (r + 0.06);
      physics.position.x = THREE.MathUtils.lerp(physics.position.x, targetX, Math.min(1, dt * 16));
    } else {
      const faceZ = nz > 0 ? wall.maxZ : wall.minZ;
      const targetZ = faceZ + nz * (r + 0.06);
      physics.position.z = THREE.MathUtils.lerp(physics.position.z, targetZ, Math.min(1, dt * 16));
    }

    // Check if we ran past the wall end, exceeded max duration, or dropped below wall
    const stillOnSpan =
      Math.abs(nx) > 0.5
        ? physics.position.z >= wall.minZ - 0.1 && physics.position.z <= wall.maxZ + 0.1
        : physics.position.x >= wall.minX - 0.1 && physics.position.x <= wall.maxX + 0.1;

    const stillInHeight =
      physics.position.y + 0.25 <= wall.maxY && physics.position.y + 1.55 >= wall.minY;

    // Check if player hit a rooftop floor while wall running
    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (b.id === wall.id) continue;
      if (
        physics.position.x + r > b.minX &&
        physics.position.x - r < b.maxX &&
        physics.position.z + r > b.minZ &&
        physics.position.z - r < b.maxZ &&
        physics.position.y <= b.maxY &&
        physics.position.y >= b.maxY - 0.45
      ) {
        physics.position.y = b.maxY;
        physics.velocity.y = 0;
        physics.grounded = true;
        this.endWallRun(0.35);
        return;
      }
    }

    if (
      !stillOnSpan ||
      !stillInHeight ||
      this.wallRunTimer >= this.wallRunMaxDuration ||
      input.forward < -0.2
    ) {
      // Slight gentle push-off away from wall when detaching at end
      physics.velocity.x += nx * 2.2;
      physics.velocity.z += nz * 2.2;
      this.endWallRun(0.45);
    }
  }

  private endWallRun(cooldown: number): void {
    if (this.activeWallId !== -1) {
      this.wallCooldowns.set(this.activeWallId, cooldown);
    }
    this.action = 'none';
    this.wallSide = null;
    this.activeWallId = -1;
    this.wallRunTimer = 0;
  }
}
