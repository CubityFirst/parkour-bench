import * as THREE from 'three';
import { CollisionWorld, CollisionBox } from '../world/CollisionWorld';
import { InputState } from './Input';

// Snapshot of player-visible state used by camera / HUD / audio.
export interface PlayerState {
  // Feet position in world space.
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  pitch: number;
  grounded: boolean;
  sprinting: boolean;
  sliding: boolean;
  wallRunning: null | 'left' | 'right';
  wallNormal: THREE.Vector3; // points away from wall
  height: number;        // current standing height (shrinks when sliding)
  speed: number;         // horizontal speed magnitude
  justLanded: boolean;
  justJumped: boolean;
  justVaulted: boolean;
  mantling: boolean;
}

interface Tunables {
  walkSpeed: number;
  sprintSpeed: number;
  crouchSpeed: number;
  accelGround: number;
  accelAir: number;
  friction: number;
  slideFriction: number;
  gravity: number;
  wallRunGravity: number;
  jumpVel: number;
  jumpCutFactor: number;    // multiplier applied to vy if jump released early
  coyoteTime: number;
  jumpBuffer: number;
  standingHeight: number;
  crouchHeight: number;
  radius: number;
  maxWallRunTime: number;
  wallRunSpeed: number;
  wallJumpHorizontal: number;
  wallJumpVertical: number;
  slideBoost: number;
  slideMinSpeed: number;
  vaultReach: number;
  vaultMaxHeight: number;   // max top-of-obstacle height above feet
  mantleReach: number;
  mantleMaxHeight: number;
}

const TUNE: Tunables = {
  walkSpeed: 6.0,
  sprintSpeed: 11.0,
  crouchSpeed: 3.5,
  accelGround: 70,
  accelAir: 18,
  friction: 9,
  slideFriction: 3.2,
  gravity: 27,
  wallRunGravity: 6,
  jumpVel: 9.5,
  jumpCutFactor: 0.45,
  coyoteTime: 0.12,
  jumpBuffer: 0.14,
  standingHeight: 1.85,
  crouchHeight: 1.0,
  radius: 0.4,
  maxWallRunTime: 1.6,
  wallRunSpeed: 11.0,
  wallJumpHorizontal: 7.5,
  wallJumpVertical: 8.0,
  slideBoost: 2.5,
  slideMinSpeed: 4.5,
  vaultReach: 1.2,
  vaultMaxHeight: 1.6,
  mantleReach: 0.9,
  mantleMaxHeight: 2.1
};

// Scratch vectors reused each frame.
const tmpDir = new THREE.Vector3();
const tmpVec = new THREE.Vector3();
const tmpVec2 = new THREE.Vector3();
const tmpCenter = new THREE.Vector3();

export class PlayerController {
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();
  yaw = 0;
  pitch = 0;

  private height = TUNE.standingHeight;
  private wantsCrouch = false;
  private sliding = false;
  private slideTime = 0;
  private grounded = false;
  private coyote = 0;
  private jumpBuffer = 0;
  private hasJumpedThisPress = false;
  private wallSide: null | 'left' | 'right' = null;
  private wallNormal = new THREE.Vector3();
  private wallRunTime = 0;
  private wallRunCooldown = 0;
  private lastWallBox: CollisionBox | null = null;
  // Mantle animation state.
  private mantle: null | {
    start: THREE.Vector3;
    end: THREE.Vector3;
    t: number;
    duration: number;
  } = null;
  // Vault animation state.
  private vault: null | {
    start: THREE.Vector3;
    end: THREE.Vector3;
    t: number;
    duration: number;
  } = null;

  // Edge-emitted flags (consumed by camera/audio each tick).
  private justLanded = false;
  private justJumped = false;
  private justVaulted = false;

  state: PlayerState = {
    position: this.position,
    velocity: this.velocity,
    yaw: 0,
    pitch: 0,
    grounded: false,
    sprinting: false,
    sliding: false,
    wallRunning: null,
    wallNormal: new THREE.Vector3(),
    height: this.height,
    speed: 0,
    justLanded: false,
    justJumped: false,
    justVaulted: false,
    mantling: false
  };

  constructor(private world: CollisionWorld) {}

  teleport(pos: THREE.Vector3, yaw: number) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.height = TUNE.standingHeight;
    this.sliding = false;
    this.slideTime = 0;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.wallSide = null;
    this.wallRunTime = 0;
    this.wallRunCooldown = 0;
    this.lastWallBox = null;
    this.mantle = null;
    this.vault = null;
    this.justLanded = false;
    this.justJumped = false;
    this.justVaulted = false;
  }

  private colliderCenter(): THREE.Vector3 {
    return tmpCenter.copy(this.position).add(tmpVec.set(0, this.height * 0.5, 0));
  }
  private halfExt(): THREE.Vector3 {
    return tmpVec2.set(TUNE.radius, this.height * 0.5, TUNE.radius);
  }

  // Try to stand up after a slide. Returns true if headroom allows.
  private canStand(): boolean {
    const halfStand = TUNE.standingHeight * 0.5;
    const center = tmpCenter.copy(this.position).add(tmpVec.set(0, halfStand, 0));
    const half = tmpVec2.set(TUNE.radius, halfStand, TUNE.radius);
    return !this.world.anyOverlap(center, half);
  }

  update(input: InputState, dt: number) {
    this.justLanded = false;
    this.justJumped = false;
    this.justVaulted = false;

    // ---- Mouse look ----
    const m = input.consumeMouse();
    this.yaw -= m.dx * 0.004;
    this.pitch -= m.dy * 0.004;
    const limit = Math.PI / 2 - 0.02;
    if (this.pitch > limit) this.pitch = limit;
    if (this.pitch < -limit) this.pitch = -limit;

    input.tick(dt);

    // ---- Mantle / vault animations: drive position and skip normal physics ----
    if (this.mantle) {
      this.mantle.t += dt;
      const p = Math.min(1, this.mantle.t / this.mantle.duration);
      const eased = p * p * (3 - 2 * p);
      this.position.lerpVectors(this.mantle.start, this.mantle.end, eased);
      this.velocity.set(0, 0, 0);
      if (p >= 1) this.mantle = null;
      this.syncState(0);
      return;
    }
    if (this.vault) {
      this.vault.t += dt;
      const p = Math.min(1, this.vault.t / this.vault.duration);
      const eased = p * p * (3 - 2 * p);
      // Arc slightly upward through the middle.
      const archY = Math.sin(p * Math.PI) * 0.35;
      this.position.lerpVectors(this.vault.start, this.vault.end, eased);
      this.position.y += archY;
      if (p >= 1) {
        this.vault = null;
        // Keep the player's velocity carrying them forward after a vault.
        this.getForwardFlat(tmpDir);
        const sprint = input.pressed.has('sprint');
        const speed = sprint ? TUNE.sprintSpeed : TUNE.walkSpeed;
        this.velocity.set(tmpDir.x * speed, 0.5, tmpDir.z * speed);
        this.justVaulted = true;
      }
      this.syncState(0);
      return;
    }

    // ---- Timers ----
    if (this.wallRunCooldown > 0) this.wallRunCooldown -= dt;
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;
    if (this.grounded) this.coyote = TUNE.coyoteTime;
    else if (this.coyote > 0) this.coyote -= dt;

    // ---- Input intent ----
    const fwd = input.pressed.has('forward');
    const back = input.pressed.has('back');
    const left = input.pressed.has('left');
    const right = input.pressed.has('right');
    const wantsSprint = input.pressed.has('sprint') && fwd && !back;
    const slideKey = input.consumePress('slide');
    const vaultKey = input.consumePress('vault');
    if (input.consumePress('jump')) {
      this.jumpBuffer = TUNE.jumpBuffer;
      this.hasJumpedThisPress = false;
    }

    // Direction vectors from yaw.
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    // Forward: looking down -Z when yaw=0 → (-sin(y), 0, -cos(y))
    const fwdX = -sinY, fwdZ = -cosY;
    const rightX = cosY, rightZ = -sinY;

    let moveX = 0, moveZ = 0;
    if (fwd) { moveX += fwdX; moveZ += fwdZ; }
    if (back) { moveX -= fwdX; moveZ -= fwdZ; }
    if (right) { moveX += rightX; moveZ += rightZ; }
    if (left) { moveX -= rightX; moveZ -= rightZ; }
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 1e-5) { moveX /= moveLen; moveZ /= moveLen; }

    // ---- Vault attempt (checks a small target box in front) ----
    if (vaultKey && this.grounded && !this.sliding) {
      if (this.tryVault(fwdX, fwdZ)) {
        this.syncState(dt);
        return;
      }
    }

    // ---- Slide start/stop ----
    if (slideKey && this.grounded && !this.sliding) {
      const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      if (horizSpeed > 4.0) {
        this.sliding = true;
        this.slideTime = 0;
        this.height = TUNE.crouchHeight;
        // Drop the center smoothly: snap down by half the height difference
        // so feet stay planted.
        // Add a small forward boost.
        this.velocity.x += moveX * TUNE.slideBoost;
        this.velocity.z += moveZ * TUNE.slideBoost;
      }
    }
    if (this.sliding) {
      this.slideTime += dt;
      const sp = Math.hypot(this.velocity.x, this.velocity.z);
      // Auto-end if too slow, after min duration — if headroom permits.
      const forceEnd = sp < TUNE.slideMinSpeed || this.slideTime > 1.4;
      if (forceEnd && this.canStand()) {
        this.sliding = false;
        this.height = TUNE.standingHeight;
      }
    }

    // ---- Wall run detection ----
    // Attempt to start a wall run only while airborne and moving fast enough
    // in roughly the direction of the wall.
    if (!this.grounded && !this.sliding && this.wallRunCooldown <= 0) {
      const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      if (horizSpeed > 6.5) {
        const wall = this.world.wallCheck(
          this.colliderCenter(),
          this.halfExt(),
          TUNE.radius + 0.4
        );
        if (wall) {
          // Normal points away from wall, into the player.
          // Side: compare normal with right vector.
          const nRightDot = wall.normal.x * rightX + wall.normal.z * rightZ;
          const side: 'left' | 'right' = nRightDot >= 0 ? 'left' : 'right';
          // Must be moving somewhat parallel to the wall.
          const alongX = -wall.normal.z;
          const alongZ = wall.normal.x;
          const velAlong = this.velocity.x * alongX + this.velocity.z * alongZ;
          if (Math.abs(velAlong) > 3.0 && this.wallSide !== side) {
            this.wallSide = side;
            this.wallNormal.copy(wall.normal);
            this.wallRunTime = 0;
            this.lastWallBox = wall.box;
            // Flatten vertical velocity (small upward lift).
            if (this.velocity.y < 0) this.velocity.y *= 0.2;
            else this.velocity.y = Math.max(this.velocity.y, 1.0);
          }
        }
      }
    }

    if (this.wallSide) {
      // Confirm the wall still exists next to us.
      const wall = this.world.wallCheck(
        this.colliderCenter(),
        this.halfExt(),
        TUNE.radius + 0.6
      );
      const expired = this.wallRunTime >= TUNE.maxWallRunTime;
      const landed = this.grounded;
      const released = !input.pressed.has('forward');
      if (!wall || expired || landed || released) {
        this.wallSide = null;
        this.lastWallBox = null;
        this.wallRunCooldown = 0.2;
      } else {
        this.wallNormal.copy(wall.normal);
        this.wallRunTime += dt;
      }
    }

    // Wall jump off wall.
    if (this.wallSide && this.jumpBuffer > 0) {
      this.jumpBuffer = 0;
      this.hasJumpedThisPress = true;
      this.velocity.x = this.wallNormal.x * TUNE.wallJumpHorizontal + (-this.wallNormal.z) * Math.sign(this.velocity.x * -this.wallNormal.z + this.velocity.z * this.wallNormal.x) * 4;
      this.velocity.z = this.wallNormal.z * TUNE.wallJumpHorizontal + (this.wallNormal.x) * Math.sign(this.velocity.x * -this.wallNormal.z + this.velocity.z * this.wallNormal.x) * 4;
      // Kick forward in look direction so it feels like a lunge away.
      this.velocity.x += fwdX * 3;
      this.velocity.z += fwdZ * 3;
      this.velocity.y = TUNE.wallJumpVertical;
      this.wallSide = null;
      this.wallRunCooldown = 0.3;
      this.justJumped = true;
    }

    // ---- Horizontal acceleration ----
    const topSpeed = this.sliding
      ? Math.max(TUNE.walkSpeed, Math.hypot(this.velocity.x, this.velocity.z))
      : wantsSprint
        ? TUNE.sprintSpeed
        : TUNE.walkSpeed;
    const accel = this.grounded ? (this.sliding ? 10 : TUNE.accelGround) : TUNE.accelAir;

    if (this.wallSide) {
      // Along-wall direction: perpendicular to wall normal (pick dir aligned with look).
      const alongX = -this.wallNormal.z;
      const alongZ = this.wallNormal.x;
      // Choose direction matching look-forward.
      const dir = (alongX * fwdX + alongZ * fwdZ) >= 0 ? 1 : -1;
      const targetSpeed = TUNE.wallRunSpeed;
      const currentAlong = (this.velocity.x * alongX + this.velocity.z * alongZ) * dir;
      const diff = targetSpeed - Math.max(0, currentAlong);
      if (diff > 0) {
        const add = Math.min(diff, 40 * dt);
        this.velocity.x += alongX * dir * add;
        this.velocity.z += alongZ * dir * add;
      }
      // Pin the player gently against the wall.
      this.velocity.x -= this.wallNormal.x * 2 * dt * 10;
      this.velocity.z -= this.wallNormal.z * 2 * dt * 10;
    } else if (!this.sliding) {
      // Standard move.
      const curVx = this.velocity.x;
      const curVz = this.velocity.z;
      if (moveLen > 1e-5) {
        const targetX = moveX * topSpeed;
        const targetZ = moveZ * topSpeed;
        const deltaX = targetX - curVx;
        const deltaZ = targetZ - curVz;
        const dLen = Math.hypot(deltaX, deltaZ);
        if (dLen > 1e-5) {
          const addMax = accel * dt;
          const scale = Math.min(1, addMax / dLen);
          this.velocity.x += deltaX * scale;
          this.velocity.z += deltaZ * scale;
        }
      } else if (this.grounded) {
        // Friction decel.
        const sp = Math.hypot(curVx, curVz);
        if (sp > 0) {
          const dec = Math.min(sp, TUNE.friction * dt);
          const k = (sp - dec) / sp;
          this.velocity.x *= k;
          this.velocity.z *= k;
        }
      }
    } else {
      // Sliding: only friction + slight steering (10% control).
      const sp = Math.hypot(this.velocity.x, this.velocity.z);
      if (sp > 0) {
        const dec = Math.min(sp, TUNE.slideFriction * dt);
        const k = (sp - dec) / sp;
        this.velocity.x *= k;
        this.velocity.z *= k;
      }
      if (moveLen > 1e-5) {
        this.velocity.x += moveX * 3 * dt;
        this.velocity.z += moveZ * 3 * dt;
      }
    }

    // ---- Jump ----
    if (this.jumpBuffer > 0 && this.coyote > 0 && !this.hasJumpedThisPress) {
      this.velocity.y = TUNE.jumpVel;
      if (this.sliding) {
        // Jumping out of a slide stands the player up (if possible) and keeps momentum.
        if (this.canStand()) {
          this.sliding = false;
          this.height = TUNE.standingHeight;
        }
      }
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.hasJumpedThisPress = true;
      this.justJumped = true;
    }

    // Variable jump height: if the player is still rising and releases jump early, cut vy.
    if (this.hasJumpedThisPress && !input.pressed.has('jump') && this.velocity.y > 0) {
      this.velocity.y *= TUNE.jumpCutFactor;
      this.hasJumpedThisPress = false;
    }

    // ---- Gravity ----
    const g = this.wallSide ? TUNE.wallRunGravity : TUNE.gravity;
    this.velocity.y -= g * dt;
    // Cap fall speed.
    if (this.velocity.y < -40) this.velocity.y = -40;

    // ---- Move with collision (axis-separated sweep) ----
    const halfExt = this.halfExt().clone();
    const center = this.colliderCenter().clone();
    const wasGrounded = this.grounded;

    // X
    let r = this.world.resolveAxis(center, halfExt, this.velocity.x * dt, 'x');
    center.x += r.delta;
    if (r.hit) this.velocity.x = 0;
    // Z
    r = this.world.resolveAxis(center, halfExt, this.velocity.z * dt, 'z');
    center.z += r.delta;
    if (r.hit) this.velocity.z = 0;
    // Y
    r = this.world.resolveAxis(center, halfExt, this.velocity.y * dt, 'y');
    center.y += r.delta;
    let landed = false;
    if (r.hit) {
      if (this.velocity.y < 0) landed = true;
      this.velocity.y = 0;
    }

    // Update feet position.
    this.position.set(center.x, center.y - this.height * 0.5, center.z);

    // Ground support probe (small tolerance) — resolves "floating pixel" cases.
    const support = this.world.groundSupport(this.colliderCenter(), this.halfExt(), 0.08);
    this.grounded = support !== null && this.velocity.y <= 0.1;
    if (this.grounded) {
      // Snap exactly to the surface.
      this.position.y = support!.max.y;
    }
    if (!wasGrounded && (landed || this.grounded)) {
      this.justLanded = true;
    }

    // ---- Kill plane ----
    if (this.position.y < this.world.killY) {
      // Marker for game to pick up: syncState will communicate position; game handles respawn via trigger too.
    }

    // ---- Ledge recovery (mantle) ----
    if (!this.grounded && !this.wallSide && this.velocity.y < 1.0 && !this.mantle && !this.vault) {
      this.tryMantle(fwdX, fwdZ);
    }

    this.syncState(dt);
  }

  private tryVault(fwdX: number, fwdZ: number) {
    const forwardDist = TUNE.vaultReach;
    const probeCenter = this.colliderCenter().clone();
    probeCenter.x += fwdX * forwardDist;
    probeCenter.z += fwdZ * forwardDist;
    const halfExt = this.halfExt().clone();
    // Narrow the probe so we only hit things directly in front.
    halfExt.x *= 0.9;
    halfExt.z *= 0.9;

    // Find a vaultable box intersecting the probe whose top is within range.
    const overlaps: CollisionBox[] = [];
    this.world.overlaps(
      probeCenter.clone().sub(halfExt),
      probeCenter.clone().add(halfExt),
      overlaps
    );
    for (const b of overlaps) {
      if (!b.vaultable) continue;
      const feetY = this.position.y;
      const topY = b.max.y;
      const h = topY - feetY;
      if (h < 0.3 || h > TUNE.vaultMaxHeight) continue;
      // Find clearance on the other side of the box in the forward direction.
      const boxHalfForward = fwdX !== 0 ? (b.max.x - b.min.x) * 0.5 : (b.max.z - b.min.z) * 0.5;
      const beyond = 0.8 + boxHalfForward * 2;
      const dest = this.position.clone();
      dest.x += fwdX * beyond;
      dest.z += fwdZ * beyond;
      dest.y = this.position.y; // Land on the same height.
      // Ensure landing area is clear and supported.
      const destCenter = dest.clone().add(tmpVec.set(0, this.height * 0.5, 0));
      if (this.world.anyOverlap(destCenter, this.halfExt())) continue;
      const landing = this.world.groundSupport(destCenter, this.halfExt(), 0.3);
      if (!landing) continue;
      dest.y = landing.max.y;
      this.vault = { start: this.position.clone(), end: dest, t: 0, duration: 0.3 };
      this.velocity.set(0, 0, 0);
      return true;
    }
    return false;
  }

  private tryMantle(fwdX: number, fwdZ: number) {
    // Only if moving forward with intent.
    const velForward = this.velocity.x * fwdX + this.velocity.z * fwdZ;
    if (velForward < 2.0) return;
    const reach = TUNE.mantleReach;
    const feetY = this.position.y;
    // Probe a slightly forward, slightly upward AABB and look for a walkable surface.
    const probeCenter = new THREE.Vector3(
      this.position.x + fwdX * reach,
      feetY + TUNE.mantleMaxHeight * 0.5,
      this.position.z + fwdZ * reach
    );
    const probeHalf = new THREE.Vector3(TUNE.radius, TUNE.mantleMaxHeight * 0.5, TUNE.radius);
    const overlaps: CollisionBox[] = [];
    this.world.overlaps(
      probeCenter.clone().sub(probeHalf),
      probeCenter.clone().add(probeHalf),
      overlaps
    );
    let bestTop = -Infinity;
    for (const b of overlaps) {
      if (!b.walkable) continue;
      const h = b.max.y - feetY;
      if (h < 0.4 || h > TUNE.mantleMaxHeight) continue;
      if (b.max.y > bestTop) bestTop = b.max.y;
    }
    if (bestTop === -Infinity) return;
    const dest = new THREE.Vector3(
      this.position.x + fwdX * (reach + 0.3),
      bestTop,
      this.position.z + fwdZ * (reach + 0.3)
    );
    // Validate destination has headroom.
    const destCenter = dest.clone().add(tmpVec.set(0, this.height * 0.5, 0));
    if (this.world.anyOverlap(destCenter, this.halfExt())) return;
    this.mantle = { start: this.position.clone(), end: dest, t: 0, duration: 0.32 };
    this.velocity.set(0, 0, 0);
  }

  private getForwardFlat(out: THREE.Vector3): THREE.Vector3 {
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    return out.set(-sinY, 0, -cosY);
  }

  private syncState(_dt: number) {
    this.state.yaw = this.yaw;
    this.state.pitch = this.pitch;
    this.state.grounded = this.grounded;
    this.state.sprinting = false; // computed below from velocity
    this.state.sliding = this.sliding;
    this.state.wallRunning = this.wallSide;
    this.state.wallNormal.copy(this.wallNormal);
    this.state.height = this.height;
    this.state.speed = Math.hypot(this.velocity.x, this.velocity.z);
    this.state.justLanded = this.justLanded;
    this.state.justJumped = this.justJumped;
    this.state.justVaulted = this.justVaulted;
    this.state.mantling = this.mantle !== null || this.vault !== null;
    // Sprinting heuristic: horizontal speed above walk.
    this.state.sprinting = this.state.speed > TUNE.walkSpeed * 0.95;
  }
}

export { TUNE as PlayerTuning };
