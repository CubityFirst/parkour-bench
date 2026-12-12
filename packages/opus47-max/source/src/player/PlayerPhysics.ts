import * as THREE from "three";
import { CollisionWorld, CBox } from "../world/CollisionWorld";
import { InputState } from "./Input";

// --- Tunables ---
export const PLAYER_RADIUS = 0.36;
export const PLAYER_STAND_HEIGHT = 1.85;
export const PLAYER_SLIDE_HEIGHT = 0.95;
export const PLAYER_EYE_STAND = 1.68;
export const PLAYER_EYE_SLIDE = 0.65;

export const WALK_SPEED = 5.5;
export const SPRINT_SPEED = 9.5;
export const SLIDE_BOOST = 2.4;
export const SLIDE_MIN_SPEED = 3.5;

export const GROUND_ACCEL = 65;
export const AIR_ACCEL = 22;
export const GROUND_FRICTION = 10;
export const SLIDE_FRICTION = 2.0;
export const WALLRUN_FRICTION = 2.5;

export const JUMP_VELOCITY = 8.4;
export const WALLJUMP_H = 7.5;
export const WALLJUMP_V = 6.8;
export const VARIABLE_JUMP_CUT = 0.4; // when released early, chop upward velocity

export const GRAVITY = 24.5;
export const WALLRUN_GRAVITY = 3.0;

export const COYOTE_TIME = 0.13;
export const JUMP_BUFFER = 0.14;

export const WALLRUN_MAX_TIME = 1.35;
export const WALLRUN_MIN_SPEED = 5.2;
export const WALLRUN_STICK = 0.35; // lateral stick to wall
export const WALLRUN_REATTACH_DELAY = 0.4;

export const VAULT_MAX_HEIGHT = 1.35;
export const VAULT_MIN_HEIGHT = 0.4;
export const VAULT_DURATION = 0.42;

export const MANTLE_MAX_UP = 1.8;
export const MANTLE_FORWARD_CLEAR = 0.9;
export const MANTLE_DURATION = 0.5;

export type MoveState = "ground" | "air" | "wallrun" | "slide" | "vault" | "mantle";

export class Player {
  // Position = feet (the center of the bottom face of the player AABB).
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();

  // State
  state: MoveState = "ground";
  grounded = false;
  groundBox: CBox | null = null;
  lastGroundedAt = -Infinity;
  jumpBufferedAt = -Infinity;
  lastJumpAt = -Infinity;

  // Standing/sliding
  standing = true;
  stateTime = 0; // time in current state
  wantsStand = true; // target state when able

  // Yaw drives the horizontal facing; pitch is camera-only.
  yaw = 0;
  pitch = 0;

  // Wall-run state
  wallNormal = new THREE.Vector3(); // points away from the wall into open space
  wallSide: -1 | 1 = 1; // -1 = wall on left, +1 = wall on right (relative to facing)
  lastWallDetachAt = -Infinity;

  // Vault / mantle
  vaultStart: THREE.Vector3 | null = null;
  vaultEnd: THREE.Vector3 | null = null;
  vaultProgress = 0;
  vaultDuration = 0;
  vaultForward = new THREE.Vector3();

  // Landing impact
  landImpact = 0;

  // Camera-shake style one-shots
  pendingVaultCue = false;
  pendingLandCue = false;
  pendingFootstepFast = false;

  // Collision AABB cached each tick
  readonly aabbMin = new THREE.Vector3();
  readonly aabbMax = new THREE.Vector3();

  get height(): number {
    return this.standing ? PLAYER_STAND_HEIGHT : PLAYER_SLIDE_HEIGHT;
  }
  get eyeHeight(): number {
    return this.standing ? PLAYER_EYE_STAND : PLAYER_EYE_SLIDE;
  }

  getEyePosition(): THREE.Vector3 {
    return this.position.clone().add(new THREE.Vector3(0, this.eyeHeight, 0));
  }

  rebuildAABB(): void {
    const r = PLAYER_RADIUS;
    this.aabbMin.set(
      this.position.x - r,
      this.position.y,
      this.position.z - r,
    );
    this.aabbMax.set(
      this.position.x + r,
      this.position.y + this.height,
      this.position.z + r,
    );
  }

  horizontalSpeed(): number {
    const vx = this.velocity.x, vz = this.velocity.z;
    return Math.sqrt(vx * vx + vz * vz);
  }
}

export interface PhysicsEvents {
  onLand?: (impact: number) => void;
  onJump?: () => void;
  onFootstep?: (fast: boolean) => void;
  onSlideStart?: () => void;
  onWallStart?: () => void;
  onVault?: () => void;
  onDeath?: () => void;
}

/**
 * Integrates the player one fixed step.
 */
export class PlayerPhysics {
  private footDist = 0;
  private prevFallSpeed = 0;
  private lastHorizSpeed = 0;

  constructor(
    private player: Player,
    private world: CollisionWorld,
    private events: PhysicsEvents,
  ) {}

  tick(dt: number, input: InputState, now: number): void {
    const p = this.player;
    p.stateTime += dt;

    // --- Horizontal wish dir from facing & keys ---
    let wishX = 0, wishZ = 0;
    if (input.forward) wishZ -= 1;
    if (input.back)    wishZ += 1;
    if (input.left)    wishX -= 1;
    if (input.right)   wishX += 1;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 0) { wishX /= wishLen; wishZ /= wishLen; }

    // rotate wish by yaw (facing -Z at yaw=0)
    const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
    // Rotate (wishX, wishZ) by yaw around Y: in Three, yaw rotates +X toward -Z.
    // Multiply by rotation: [cos, sin; -sin, cos] (world x,z)
    const wishWX =  wishX * cy + wishZ * sy;
    const wishWZ = -wishX * sy + wishZ * cy;

    // --- Branch on state ---
    switch (p.state) {
      case "ground": this.tickGround(dt, input, wishWX, wishWZ, now); break;
      case "air": this.tickAir(dt, input, wishWX, wishWZ, now); break;
      case "wallrun": this.tickWallRun(dt, input, wishWX, wishWZ, now); break;
      case "slide": this.tickSlide(dt, input, wishWX, wishWZ, now); break;
      case "vault": this.tickVault(dt); break;
      case "mantle": this.tickVault(dt); break; // same interpolation
    }

    // Jump edge buffer regardless of state
    if (input.jumpPressed) {
      p.jumpBufferedAt = now;
    }

    // Variable jump cut
    if (input.jumpReleased && p.velocity.y > 0 && (now - p.lastJumpAt) < 0.5) {
      p.velocity.y *= VARIABLE_JUMP_CUT;
    }

    // Kill plane
    if (p.position.y < this.world.killY) {
      this.events.onDeath?.();
    }

    this.lastHorizSpeed = p.horizontalSpeed();
  }

  // ---------- GROUND ----------
  private tickGround(dt: number, input: InputState, wishWX: number, wishWZ: number, now: number): void {
    const p = this.player;

    // Target speed depends on sprint
    const maxSpeed = input.sprint ? SPRINT_SPEED : WALK_SPEED;

    // Accelerate toward wish
    this.applyAccel(wishWX, wishWZ, maxSpeed, GROUND_ACCEL, dt);

    // Friction
    this.applyFriction(GROUND_FRICTION, dt);

    // Slide trigger — short-circuit this tick so the new slide step is
    // processed next tick instead of also running ground friction.
    if (input.slidePressed && p.horizontalSpeed() >= SLIDE_MIN_SPEED && p.standing) {
      this.startSlide();
      // Integrate once so we advance a bit (prevents a feel-stutter).
      this.integrate(dt);
      this.resolveGroundState(now);
      return;
    }

    // Jump
    if (this.tryBufferedJump(now)) {
      // handled
    }

    // Integrate
    this.integrate(dt);

    // Gravity & ground re-check: if we left the ground this step, switch to air
    this.resolveGroundState(now);

    // Footsteps
    const sp = p.horizontalSpeed();
    this.footDist += sp * dt;
    const stride = input.sprint ? 2.0 : 2.6;
    if (this.footDist > stride && sp > 1.0) {
      this.footDist = 0;
      this.events.onFootstep?.(input.sprint);
    }

    // Try to stand up if we were previously trying to slide
    this.tryStandIfPossible();
  }

  // ---------- AIR ----------
  private tickAir(dt: number, input: InputState, wishWX: number, wishWZ: number, now: number): void {
    const p = this.player;

    // Air control - lower accel, respects sprint cap
    const maxSpeed = input.sprint ? SPRINT_SPEED : WALK_SPEED;
    this.applyAirAccel(wishWX, wishWZ, maxSpeed, AIR_ACCEL, dt);

    // Gravity
    p.velocity.y -= GRAVITY * dt;

    // Try wall-run attach
    if (now - p.lastWallDetachAt > WALLRUN_REATTACH_DELAY &&
        p.horizontalSpeed() >= WALLRUN_MIN_SPEED &&
        p.velocity.y > -8 &&
        !p.grounded) {
      this.tryAttachWallRun(input);
    }

    // Jump (coyote)
    if (this.tryBufferedJump(now)) {
      // handled
    }

    this.integrate(dt);
    this.resolveGroundState(now);

    // Try mantle on nearby ledge when near wall
    if (p.state === "air" && input.interactPressed) {
      this.tryMantle();
    } else if (p.state === "air" && p.velocity.y < 0) {
      // Auto-mantle when lightly falling into reachable ledge and pressing forward
      if (input.forward) {
        this.tryMantle();
      }
    }
  }

  // ---------- WALL RUN ----------
  private tickWallRun(dt: number, input: InputState, _wishWX: number, _wishWZ: number, now: number): void {
    const p = this.player;

    // End if too long
    if (p.stateTime > WALLRUN_MAX_TIME) {
      this.detachWall(now);
      return;
    }

    // End if the wall vanishes
    const stillOnWall = this.probeWallStill();
    if (!stillOnWall) {
      this.detachWall(now);
      return;
    }

    // Reduced gravity
    p.velocity.y -= WALLRUN_GRAVITY * dt;
    // Cap downward speed on wall
    if (p.velocity.y < -3.5) p.velocity.y = -3.5;

    // Wall-direction velocity: project current horizontal velocity onto tangent along wall
    // tangent = cross(wallNormal, up); facing dot tangent decides sign
    const n = p.wallNormal;
    const tangent = new THREE.Vector3(-n.z, 0, n.x).normalize();
    const faceX = -Math.sin(p.yaw);
    const faceZ = -Math.cos(p.yaw);
    const sign = (faceX * tangent.x + faceZ * tangent.z) >= 0 ? 1 : -1;
    tangent.multiplyScalar(sign);

    // Preserve horizontal speed along tangent
    const vHoriz = Math.max(SPRINT_SPEED * 0.9, p.horizontalSpeed());
    // Gentle acceleration along wall
    const accel = 24 * dt;
    p.velocity.x += tangent.x * accel;
    p.velocity.z += tangent.z * accel;
    const curSpeed = Math.hypot(p.velocity.x, p.velocity.z);
    if (curSpeed > vHoriz) {
      const k = vHoriz / curSpeed;
      p.velocity.x *= k;
      p.velocity.z *= k;
    }
    // Stick to wall (small inward velocity, countered by collision)
    p.velocity.x += -n.x * WALLRUN_STICK;
    p.velocity.z += -n.z * WALLRUN_STICK;

    // Jump off: lateral push away from wall + up
    if (input.jumpPressed) {
      p.velocity.x = n.x * WALLJUMP_H + tangent.x * (SPRINT_SPEED * 0.6);
      p.velocity.z = n.z * WALLJUMP_H + tangent.z * (SPRINT_SPEED * 0.6);
      p.velocity.y = WALLJUMP_V;
      p.lastJumpAt = now;
      this.detachWall(now);
      this.events.onJump?.();
      return;
    }

    // Manual detach (release wall key): press back away from wall
    if (input.back) {
      this.detachWall(now);
      return;
    }

    this.integrate(dt);
    this.resolveGroundState(now);

    // If we landed during wall-run, detach gracefully
    if (p.grounded) {
      this.detachWall(now);
    }
  }

  // ---------- SLIDE ----------
  private tickSlide(dt: number, input: InputState, wishWX: number, wishWZ: number, now: number): void {
    const p = this.player;

    // Slide friction
    this.applyFriction(SLIDE_FRICTION, dt);

    // Small steering while sliding
    this.applyAirAccel(wishWX, wishWZ, SPRINT_SPEED * 0.9, 8, dt);

    // Gravity still applies if not on ground
    if (!p.grounded) p.velocity.y -= GRAVITY * dt;

    // Jump out of slide
    if (this.tryBufferedJump(now)) {
      // jump cancels slide
      this.endSlide();
    }

    // Minimum slide duration keeps slides from clipping to nothing on a quick tap.
    const SLIDE_MIN_DURATION = 0.75;
    if (p.horizontalSpeed() < 2.0 || (!input.slide && p.stateTime > SLIDE_MIN_DURATION)) {
      // Try to stand up — only if there's headroom
      p.wantsStand = true;
      if (this.tryStandIfPossible()) {
        this.endSlide();
      }
    }

    this.integrate(dt);
    this.resolveGroundState(now);
  }

  // ---------- VAULT / MANTLE ----------
  private tickVault(dt: number): void {
    const p = this.player;
    if (!p.vaultStart || !p.vaultEnd) {
      p.state = "air";
      return;
    }
    p.vaultProgress += dt;
    const t = Math.min(1, p.vaultProgress / p.vaultDuration);
    // Smoothstep ease
    const u = t * t * (3 - 2 * t);
    const a = p.vaultStart, b = p.vaultEnd;
    p.position.set(
      a.x + (b.x - a.x) * u,
      a.y + (b.y - a.y) * u,
      a.z + (b.z - a.z) * u,
    );
    // Preserve forward momentum during vault with a small added horizontal push.
    p.rebuildAABB();

    if (t >= 1) {
      // Finish: give a bit of horizontal momentum in vault-forward direction
      const push = Math.max(SPRINT_SPEED * 0.9, this.lastHorizSpeed);
      p.velocity.x = p.vaultForward.x * push;
      p.velocity.z = p.vaultForward.z * push;
      p.velocity.y = Math.max(p.velocity.y, 1.5); // small upward exit
      p.vaultStart = null;
      p.vaultEnd = null;
      p.state = "air";
      p.stateTime = 0;
    }
  }

  // ---------- Helpers ----------

  private applyAccel(wishWX: number, wishWZ: number, maxSpeed: number, accel: number, dt: number): void {
    const p = this.player;
    // Quake-style accel: project current velocity along wishdir, accelerate until maxSpeed.
    const curDot = p.velocity.x * wishWX + p.velocity.z * wishWZ;
    const addSpeed = Math.min(maxSpeed - curDot, accel * dt);
    if (addSpeed > 0) {
      p.velocity.x += wishWX * addSpeed;
      p.velocity.z += wishWZ * addSpeed;
    }
  }

  private applyAirAccel(wishWX: number, wishWZ: number, maxSpeed: number, accel: number, dt: number): void {
    // Same formula - the cap on projected velocity preserves excess speed.
    this.applyAccel(wishWX, wishWZ, maxSpeed, accel, dt);
  }

  private applyFriction(k: number, dt: number): void {
    const p = this.player;
    const sp = p.horizontalSpeed();
    if (sp < 1e-4) return;
    const drop = sp * k * dt;
    const newSp = Math.max(0, sp - drop);
    const scale = newSp / sp;
    p.velocity.x *= scale;
    p.velocity.z *= scale;
  }

  private integrate(dt: number): void {
    const p = this.player;
    // Substep by max displacement per tick to avoid tunneling
    const maxStep = 0.25;
    const dx = p.velocity.x * dt;
    const dy = p.velocity.y * dt;
    const dz = p.velocity.z * dt;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / maxStep));
    const sx = dx / steps, sy = dy / steps, sz = dz / steps;
    for (let i = 0; i < steps; i++) {
      p.rebuildAABB();
      const r = this.world.moveAABB(p.aabbMin, p.aabbMax, sx, sy, sz);
      // position = min.x + r (width/2), etc.
      p.position.x = (p.aabbMin.x + p.aabbMax.x) / 2;
      p.position.z = (p.aabbMin.z + p.aabbMax.z) / 2;
      p.position.y = p.aabbMin.y;
      // Zero velocity on blocked axes
      if (r.x) p.velocity.x = 0;
      if (r.y) {
        if (sy < 0) {
          // landed
          p.velocity.y = 0;
        } else {
          // bumped a ceiling
          p.velocity.y = Math.min(0, p.velocity.y);
        }
      }
      if (r.z) p.velocity.z = 0;
    }
  }

  /** Update grounded flag by probing a tiny distance down. */
  private resolveGroundState(now: number): void {
    const p = this.player;
    p.rebuildAABB();
    // Probe slightly downward
    const probeMin = p.aabbMin.clone();
    const probeMax = p.aabbMax.clone();
    probeMin.y -= 0.08;
    probeMax.y -= 0.08;
    // Find any solid overlap at that offset
    const hit = this.world.anyOverlap(probeMin, probeMax, b => b.solid);
    // A less-robust check: downward sweep
    let grounded = false;
    let gbox: CBox | null = null;
    if (hit) {
      // Must be below feet
      if (hit.max.y <= p.position.y + 0.04) {
        grounded = true;
        gbox = hit;
      }
    }
    // Fallback: a proper downward sweep
    if (!grounded) {
      const res = this.world.sweepAxis(p.aabbMin, p.aabbMax, 1, -0.08);
      if (res.hit && res.distance > -0.07) {
        grounded = true;
        gbox = res.hit;
      }
    }

    const wasGrounded = p.grounded;
    p.grounded = grounded;
    p.groundBox = gbox;

    if (grounded) {
      p.lastGroundedAt = now;
      if (p.state === "air") {
        p.state = p.standing ? "ground" : "slide";
        p.stateTime = 0;
      }
    } else {
      if (p.state === "ground") {
        p.state = "air";
        p.stateTime = 0;
      }
      if (p.state === "slide") {
        // We're mid-slide but airborne (ran off an edge) - stay in slide for a bit
        if (p.stateTime > 0.15) {
          // Treat as air instead so we can wall-run etc.
          p.state = "air";
          p.stateTime = 0;
        }
      }
    }

    // Landing detection
    if (!wasGrounded && grounded) {
      const impact = Math.max(0, -this.prevFallSpeed);
      p.landImpact = Math.min(1, impact / 14);
      if (p.landImpact > 0.15) {
        this.events.onLand?.(p.landImpact);
      }
    }
    this.prevFallSpeed = p.velocity.y;
  }

  private tryBufferedJump(now: number): boolean {
    const p = this.player;
    const canJumpFromGround = p.grounded || (now - p.lastGroundedAt) < COYOTE_TIME;
    const buffered = (now - p.jumpBufferedAt) < JUMP_BUFFER;
    if (!canJumpFromGround || !buffered) return false;
    if (p.state === "vault" || p.state === "mantle" || p.state === "wallrun") return false;

    // Jump!
    p.velocity.y = JUMP_VELOCITY;
    // If sliding and jumping, stand up
    if (!p.standing) {
      p.standing = true;
    }
    p.state = "air";
    p.stateTime = 0;
    p.grounded = false;
    p.jumpBufferedAt = -Infinity;
    p.lastJumpAt = now;
    this.events.onJump?.();
    return true;
  }

  // ---- Slide ----
  private startSlide(): void {
    const p = this.player;
    p.standing = false;
    p.wantsStand = false;
    p.state = "slide";
    p.stateTime = 0;
    // Boost
    const sp = p.horizontalSpeed();
    if (sp > 0.1) {
      const k = (sp + SLIDE_BOOST) / sp;
      p.velocity.x *= k;
      p.velocity.z *= k;
    }
    this.events.onSlideStart?.();
  }

  private endSlide(): void {
    const p = this.player;
    p.standing = true;
    p.state = p.grounded ? "ground" : "air";
    p.stateTime = 0;
  }

  /** Returns true if standing succeeded (or we were already standing). */
  private tryStandIfPossible(): boolean {
    const p = this.player;
    if (p.standing) return true;
    if (!p.wantsStand) return false;
    // Test: expand AABB to stand height and check for solid overlap.
    const r = PLAYER_RADIUS;
    const testMin = new THREE.Vector3(p.position.x - r, p.position.y, p.position.z - r);
    const testMax = new THREE.Vector3(p.position.x + r, p.position.y + PLAYER_STAND_HEIGHT, p.position.z + r);
    const hit = this.world.anyOverlap(testMin, testMax, b => b.solid);
    if (hit) return false;
    p.standing = true;
    return true;
  }

  // ---- Wall-run attach/detach ----
  private tryAttachWallRun(input: InputState): void {
    const p = this.player;
    // Need some sideways/forward intent
    if (!input.forward && !input.left && !input.right) return;
    const facingX = -Math.sin(p.yaw);
    const facingZ = -Math.cos(p.yaw);
    const result = this.world.findWallRun(p.aabbMin, p.aabbMax, facingX, facingZ, 0.42);
    if (!result) return;
    // Determine side
    // side = sign of cross(facing, -normal).y  → +1 if wall on right, -1 if on left
    const cross = facingX * (-result.normal.z) - facingZ * (-result.normal.x);
    p.wallSide = cross >= 0 ? -1 : 1;
    p.wallNormal.copy(result.normal);
    p.state = "wallrun";
    p.stateTime = 0;
    this.events.onWallStart?.();
  }

  private probeWallStill(): boolean {
    const p = this.player;
    // Probe in the direction of -wallNormal (into wall) by small amount
    const n = p.wallNormal;
    const axis: 0 | 2 = Math.abs(n.x) > Math.abs(n.z) ? 0 : 2;
    const d = axis === 0 ? -n.x * 0.42 : -n.z * 0.42;
    const res = this.world.sweepAxis(p.aabbMin, p.aabbMax, axis, d);
    return !!(res.hit && res.hit.wallRun);
  }

  private detachWall(now: number): void {
    const p = this.player;
    p.lastWallDetachAt = now;
    p.state = p.grounded ? (p.standing ? "ground" : "slide") : "air";
    p.stateTime = 0;
  }

  // ---- Vault / Mantle ----
  /** External: try to vault forward if there's a vault-tagged obstacle. */
  tryVault(): boolean {
    const p = this.player;
    if (p.state === "vault" || p.state === "mantle") return false;
    const facingX = -Math.sin(p.yaw);
    const facingZ = -Math.cos(p.yaw);
    // Probe a slim box at foot height forward
    const probeDist = 0.9;
    const r = PLAYER_RADIUS;
    const probeMin = new THREE.Vector3(
      p.position.x - r + facingX * 0.1,
      p.position.y + VAULT_MIN_HEIGHT,
      p.position.z - r + facingZ * 0.1,
    );
    const probeMax = new THREE.Vector3(
      p.position.x + r + facingX * probeDist,
      p.position.y + VAULT_MAX_HEIGHT + 0.5,
      p.position.z + r + facingZ * probeDist,
    );
    const hit = this.world.anyOverlap(probeMin, probeMax, b => b.vault || b.solid);
    if (!hit) return false;
    // Only vault if top is within vault height.
    const topY = hit.max.y - p.position.y;
    if (topY > VAULT_MAX_HEIGHT || topY < VAULT_MIN_HEIGHT) return false;
    // Check landing clearance on the far side
    const landX = p.position.x + facingX * (probeDist + r + 0.6);
    const landZ = p.position.z + facingZ * (probeDist + r + 0.6);
    const landMin = new THREE.Vector3(landX - r, hit.max.y + 0.02, landZ - r);
    const landMax = new THREE.Vector3(landX + r, hit.max.y + PLAYER_STAND_HEIGHT - 0.05, landZ + r);
    if (this.world.anyOverlap(landMin, landMax, b => b.solid)) return false;

    // Start vault animation
    p.vaultStart = p.position.clone();
    p.vaultEnd = new THREE.Vector3(landX, hit.max.y + 0.01, landZ);
    p.vaultForward.set(facingX, 0, facingZ).normalize();
    p.vaultProgress = 0;
    p.vaultDuration = VAULT_DURATION;
    p.state = "vault";
    p.stateTime = 0;
    p.velocity.set(0, 0, 0);
    this.events.onVault?.();
    return true;
  }

  /** Try to mantle up to a ledge in front of us. */
  tryMantle(): boolean {
    const p = this.player;
    if (p.state === "vault" || p.state === "mantle") return false;
    const facingX = -Math.sin(p.yaw);
    const facingZ = -Math.cos(p.yaw);
    const r = PLAYER_RADIUS;

    // Look for a solid box directly in front with top between (eyeY - 1.6) and (eyeY + 0.2)
    const forwardOff = r + 0.35;
    const testX = p.position.x + facingX * forwardOff;
    const testZ = p.position.z + facingZ * forwardOff;
    const colMin = new THREE.Vector3(testX - 0.05, p.position.y - 0.3, testZ - 0.05);
    const colMax = new THREE.Vector3(testX + 0.05, p.position.y + MANTLE_MAX_UP, testZ + 0.05);
    const boxes = this.world.allOverlap(colMin, colMax, b => b.solid);
    if (boxes.length === 0) return false;
    // Pick topmost ledge within MANTLE_MAX_UP of our feet
    let bestTop = -Infinity;
    for (const b of boxes) {
      const top = b.max.y;
      if (top - p.position.y <= MANTLE_MAX_UP && top > bestTop) bestTop = top;
    }
    if (!Number.isFinite(bestTop)) return false;
    if (bestTop <= p.position.y + 0.1) return false; // nothing to climb to
    // Check landing clearance
    const landX = p.position.x + facingX * (forwardOff + MANTLE_FORWARD_CLEAR);
    const landZ = p.position.z + facingZ * (forwardOff + MANTLE_FORWARD_CLEAR);
    const landMin = new THREE.Vector3(landX - r, bestTop + 0.02, landZ - r);
    const landMax = new THREE.Vector3(landX + r, bestTop + PLAYER_STAND_HEIGHT - 0.05, landZ + r);
    if (this.world.anyOverlap(landMin, landMax, b => b.solid)) return false;

    p.vaultStart = p.position.clone();
    p.vaultEnd = new THREE.Vector3(landX, bestTop + 0.01, landZ);
    p.vaultForward.set(facingX, 0, facingZ).normalize();
    p.vaultProgress = 0;
    p.vaultDuration = MANTLE_DURATION;
    p.state = "mantle";
    p.stateTime = 0;
    p.velocity.set(0, 0, 0);
    this.events.onVault?.();
    return true;
  }
}
