import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';

export const PHYSICS = {
  GRAVITY: 26,
  JUMP_SPEED: 9.2,
  JUMP_CUT_MULT: 0.45,
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.12,

  // Coefficients, not raw m/s^2: per-tick accel is COEF * targetSpeed * dt
  // (Quake/Source-style), so sprint's higher target speed also accelerates
  // faster and comfortably outruns ground friction instead of plateauing.
  GROUND_ACCEL: 14,
  GROUND_FRICTION: 6,
  AIR_ACCEL: 9,

  WALK_SPEED: 6.5,
  SPRINT_SPEED: 11.5,

  SLIDE_FRICTION: 2.6,
  SLIDE_MIN_ENTRY_SPEED: 2.5,
  SLIDE_MAX_INITIAL_BOOST: 1.05,

  STANDING_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.95,
  HALF_WIDTH: 0.33,
  EYE_OFFSET: 0.12, // distance below collider top for the camera eye

  WALLRUN_GRAVITY_MULT: 0.07,
} as const;

export interface MoveInput {
  forward: number; // -1..1
  strafe: number; // -1..1
  sprint: boolean;
  jumpPressed: boolean; // edge-triggered, true for one tick
  jumpHeld: boolean;
  slideHeld: boolean;
  vaultPressed: boolean; // edge-triggered, true for one tick
}

/**
 * Core kinematic body: integrates velocity, resolves axis-separated AABB
 * collisions against the CollisionWorld, and owns ground/slide state.
 * Wall-run / vault / mantle *decisions* live in ParkourSystem; this class
 * only exposes the flags/hooks those systems drive.
 */
export class PlayerPhysics {
  position: THREE.Vector3; // feet-center origin
  velocity = new THREE.Vector3();
  yaw = 0;

  currentHeight: number = PHYSICS.STANDING_HEIGHT;
  targetHeight: number = PHYSICS.STANDING_HEIGHT;

  onGround = false;
  private wasOnGround = false;
  groundedSolid = false;

  isSliding = false;
  private slideWantsStand = false;

  isWallRunning = false;
  wallRunNormal = new THREE.Vector3();
  wallRunDir = new THREE.Vector3();

  vaulting = false;
  mantling = false;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpHeldPrev = false;
  private hasCutJump = false;

  landingImpact = 0; // one-shot pulse, 0..1, set the tick a hard landing occurs
  takeoffEvent = false; // one-shot, true the tick a jump fires

  constructor(private world: CollisionWorld, startPos: THREE.Vector3) {
    this.position = startPos.clone();
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  get eyeHeight(): number {
    return this.currentHeight - PHYSICS.EYE_OFFSET;
  }

  get maxGroundSpeed(): number {
    return PHYSICS.SPRINT_SPEED;
  }

  teleport(pos: THREE.Vector3, yaw: number) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.onGround = false;
    this.isSliding = false;
    this.isWallRunning = false;
    this.vaulting = false;
    this.mantling = false;
    this.currentHeight = PHYSICS.STANDING_HEIGHT;
    this.targetHeight = PHYSICS.STANDING_HEIGHT;
    this.yaw = yaw;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
  }

  getAABB(pos: THREE.Vector3 = this.position, height: number = this.currentHeight): THREE.Box3 {
    const hw = PHYSICS.HALF_WIDTH;
    return new THREE.Box3(
      new THREE.Vector3(pos.x - hw, pos.y, pos.z - hw),
      new THREE.Vector3(pos.x + hw, pos.y + height, pos.z + hw)
    );
  }

  /** Forward/right unit vectors (ground plane) derived from current yaw. */
  getBasis(): { forward: THREE.Vector3; right: THREE.Vector3 } {
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    return { forward, right };
  }

  requestSlide(input: MoveInput) {
    if (this.isSliding || !this.onGround || this.isWallRunning) return;
    if (this.horizontalSpeed < PHYSICS.SLIDE_MIN_ENTRY_SPEED) return;
    this.isSliding = true;
    this.targetHeight = PHYSICS.SLIDE_HEIGHT;
    this.slideWantsStand = false;
    // Small boost so sliding never feels like braking the instant it starts.
    const boost = Math.min(PHYSICS.SLIDE_MAX_INITIAL_BOOST, 1.05);
    this.velocity.x *= boost;
    this.velocity.z *= boost;
  }

  releaseSlide() {
    if (!this.isSliding) return;
    this.slideWantsStand = true;
  }

  private tryStandUp(): boolean {
    const standBox = this.getAABB(this.position, PHYSICS.STANDING_HEIGHT);
    if (this.world.overlapsAny(standBox)) return false;
    this.isSliding = false;
    this.targetHeight = PHYSICS.STANDING_HEIGHT;
    return true;
  }

  startWallRun(normal: THREE.Vector3, dir: THREE.Vector3) {
    this.isWallRunning = true;
    this.wallRunNormal.copy(normal);
    this.wallRunDir.copy(dir);
  }

  endWallRun() {
    this.isWallRunning = false;
  }

  jumpAvailable(): boolean {
    return this.onGround || this.coyoteTimer > 0;
  }

  forceJump(speed: number = PHYSICS.JUMP_SPEED) {
    this.velocity.y = speed;
    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hasCutJump = false;
    this.takeoffEvent = true;
  }

  wallJump(impulse: THREE.Vector3) {
    this.velocity.add(impulse);
    this.isWallRunning = false;
    this.onGround = false;
    this.hasCutJump = false;
    this.takeoffEvent = true;
  }

  fixedUpdate(dt: number, input: MoveInput) {
    this.landingImpact = 0;
    this.takeoffEvent = false;

    if (this.vaulting || this.mantling) {
      // Position is driven externally (ParkourSystem tween); keep timers sane.
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      return;
    }

    const { forward, right } = this.getBasis();
    const wishDir = new THREE.Vector3()
      .addScaledVector(forward, input.forward)
      .addScaledVector(right, input.strafe);
    if (wishDir.lengthSq() > 1) wishDir.normalize();

    if (this.isWallRunning) {
      this.integrateWallRun(dt, input);
    } else if (this.isSliding) {
      this.integrateSlide(dt, input, wishDir);
    } else {
      this.integrateMove(dt, input, wishDir);
    }

    this.handleJumpTimers(dt, input);

    this.wasOnGround = this.onGround;
    this.moveAndCollide(dt);

    if (!this.wasOnGround && this.onGround) {
      const impactSpeed = Math.abs(this.lastVerticalVelocityBeforeLanding);
      this.landingImpact = THREE.MathUtils.clamp(impactSpeed / 14, 0, 1);
    }

    if (this.isSliding) {
      if (this.slideWantsStand || this.horizontalSpeed < 0.6) {
        this.tryStandUp();
      }
    }

    // Smoothly morph collider/eye height toward target (slide crouch / stand).
    this.currentHeight = THREE.MathUtils.damp(this.currentHeight, this.targetHeight, 14, dt);
  }

  private integrateMove(dt: number, input: MoveInput, wishDir: THREE.Vector3) {
    const maxSpeed = input.sprint && this.onGround ? PHYSICS.SPRINT_SPEED : PHYSICS.WALK_SPEED;
    const accel = this.onGround ? PHYSICS.GROUND_ACCEL : PHYSICS.AIR_ACCEL;

    const horizVel = new THREE.Vector3(this.velocity.x, 0, this.velocity.z);

    if (wishDir.lengthSq() > 0.0001) {
      const wishSpeed = maxSpeed;
      const currentAlongWish = horizVel.dot(wishDir);
      const addSpeed = wishSpeed - currentAlongWish;
      if (addSpeed > 0) {
        const accelAmount = Math.min(accel * wishSpeed * dt, addSpeed);
        horizVel.addScaledVector(wishDir, accelAmount);
      }
    }

    if (this.onGround) {
      const speed = horizVel.length();
      if (speed > 0) {
        const drop = speed * PHYSICS.GROUND_FRICTION * dt;
        const newSpeed = Math.max(speed - drop, 0);
        horizVel.multiplyScalar(speed > 0 ? newSpeed / speed : 0);
      }
    }

    this.velocity.x = horizVel.x;
    this.velocity.z = horizVel.z;
    this.velocity.y -= PHYSICS.GRAVITY * dt;
  }

  private integrateSlide(dt: number, _input: MoveInput, _wishDir: THREE.Vector3) {
    const speed = this.horizontalSpeed;
    if (speed > 0) {
      const drop = PHYSICS.SLIDE_FRICTION * dt;
      const newSpeed = Math.max(speed - drop, 0);
      const scale = newSpeed / speed;
      this.velocity.x *= scale;
      this.velocity.z *= scale;
    }
    this.velocity.y -= PHYSICS.GRAVITY * dt;
  }

  private integrateWallRun(dt: number, _input: MoveInput) {
    this.velocity.y -= PHYSICS.GRAVITY * PHYSICS.WALLRUN_GRAVITY_MULT * dt;
    this.velocity.y = Math.max(this.velocity.y, -3);
    // Only the tangential (along-wall) component of velocity should feed
    // back into next tick's speed — the inward "stick to wall" push isn't
    // real travel speed and must not compound into it.
    const tangentialSpeed = new THREE.Vector3(this.velocity.x, 0, this.velocity.z).dot(this.wallRunDir);
    const speedAlong = Math.max(tangentialSpeed, PHYSICS.WALK_SPEED * 1.1);
    const horiz = new THREE.Vector3()
      .addScaledVector(this.wallRunDir, speedAlong)
      .addScaledVector(this.wallRunNormal, -2.2);
    this.velocity.x = horiz.x;
    this.velocity.z = horiz.z;
  }

  private handleJumpTimers(dt: number, input: MoveInput) {
    if (this.onGround) this.coyoteTimer = PHYSICS.COYOTE_TIME;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (input.jumpPressed) this.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
    else this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.jumpAvailable() && !this.isWallRunning) {
      this.forceJump();
      this.jumpBufferTimer = 0;
      if (this.isSliding) {
        this.isSliding = false;
        this.targetHeight = PHYSICS.STANDING_HEIGHT;
      }
    }

    // Variable jump height: cut remaining upward velocity once on release.
    if (!input.jumpHeld && this.jumpHeldPrev && this.velocity.y > 0 && !this.hasCutJump) {
      this.velocity.y *= PHYSICS.JUMP_CUT_MULT;
      this.hasCutJump = true;
    }
    if (this.onGround) this.hasCutJump = false;
    this.jumpHeldPrev = input.jumpHeld;
  }

  private lastVerticalVelocityBeforeLanding = 0;

  // Resting contact keeps the player this far clear of a floor's top face.
  // Without a gap, a box flush against the floor (zero-volume touching
  // contact) reads as an AABB intersection on the X/Z axis tests too, which
  // otherwise falsely "collides" a perfectly still, grounded player with the
  // floor and ejects them sideways.
  private static readonly GROUND_EPS = 0.002;
  private static readonly MIN_STEP = 1e-5;

  private moveAndCollide(dt: number) {
    this.onGround = false;

    // X axis
    {
      const step = this.velocity.x * dt;
      if (Math.abs(step) > PlayerPhysics.MIN_STEP) {
        const testPos = this.position.clone();
        testPos.x += step;
        const box = this.getAABB(testPos);
        const hit = this.findCollision(box);
        if (hit) {
          if (step > 0) this.position.x = hit.box.min.x - PHYSICS.HALF_WIDTH - 1e-4;
          else this.position.x = hit.box.max.x + PHYSICS.HALF_WIDTH + 1e-4;
          this.velocity.x = 0;
        } else {
          this.position.x = testPos.x;
        }
      }
    }

    // Z axis
    {
      const step = this.velocity.z * dt;
      if (Math.abs(step) > PlayerPhysics.MIN_STEP) {
        const testPos = this.position.clone();
        testPos.z += step;
        const box = this.getAABB(testPos);
        const hit = this.findCollision(box);
        if (hit) {
          if (step > 0) this.position.z = hit.box.min.z - PHYSICS.HALF_WIDTH - 1e-4;
          else this.position.z = hit.box.max.z + PHYSICS.HALF_WIDTH + 1e-4;
          this.velocity.z = 0;
        } else {
          this.position.z = testPos.z;
        }
      }
    }

    // Y axis
    {
      this.lastVerticalVelocityBeforeLanding = this.velocity.y;
      const step = this.velocity.y * dt;
      const testPos = this.position.clone();
      testPos.y += step;
      const box = this.getAABB(testPos);
      const hit = this.findCollision(box);
      if (hit) {
        if (step <= 0) {
          this.position.y = hit.box.max.y + PlayerPhysics.GROUND_EPS;
          this.onGround = true;
        } else {
          this.position.y = hit.box.min.y - this.currentHeight - PlayerPhysics.GROUND_EPS;
        }
        this.velocity.y = 0;
      } else {
        this.position.y = testPos.y;
      }
    }

    // Ground-snap check: tiny downward probe so standing still still reports onGround.
    if (!this.onGround && this.velocity.y <= 0) {
      const probe = this.position.clone();
      probe.y -= 0.08;
      const box = this.getAABB(probe);
      if (this.findCollision(box)) {
        this.onGround = true;
      }
    }
  }

  private findCollision(box: THREE.Box3) {
    const candidates = this.world.queryNearby(
      new THREE.Vector3(
        (box.min.x + box.max.x) / 2,
        (box.min.y + box.max.y) / 2,
        (box.min.z + box.max.z) / 2
      ),
      2.5
    );
    for (const c of candidates) {
      if (c.box.intersectsBox(box)) return c;
    }
    return null;
  }
}
