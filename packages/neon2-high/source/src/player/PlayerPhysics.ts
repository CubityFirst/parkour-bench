import * as THREE from 'three';
import { CollisionWorld, SurfaceMaterial } from '../world/CollisionWorld';

export interface MovementInput {
  forward: number; // -1..1
  right: number;   // -1..1
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  interactPressed: boolean;
}

export interface PhysicsEvents {
  jumped: boolean;
  landed: boolean;
  landingImpact: number;
  slideStarted: boolean;
  rampBoosted: boolean;
}

export const PLAYER_CONSTANTS = {
  RADIUS: 0.36,
  STAND_HEIGHT: 1.80,
  SLIDE_HEIGHT: 0.85,
  STAND_EYE: 1.62,
  SLIDE_EYE: 0.72,
  STEP_HEIGHT: 0.28,

  WALK_SPEED: 7.4,
  SPRINT_SPEED: 11.6,
  CROUCH_SPEED: 4.3,
  MAX_MOMENTUM_SPEED: 14.5,

  GROUND_ACCEL: 48.0,
  GROUND_DECEL: 34.0,
  AIR_ACCEL: 20.0,
  AIR_DRAG: 0.35,

  GRAVITY: 26.0,
  JUMP_VELOCITY: 9.4,
  JUMP_CUT_MULTIPLIER: 2.05,
  COYOTE_TIME: 0.14,
  JUMP_BUFFER: 0.15,

  SLIDE_MIN_ENTRY_SPEED: 5.0,
  SLIDE_BOOST_SPEED: 12.6,
  SLIDE_FRICTION: 6.2,
  SLIDE_MIN_SPEED: 2.8,
  SLIDE_COOLDOWN: 0.22,
} as const;

export class PlayerPhysics {
  public readonly position = new THREE.Vector3(); // feet position
  public readonly velocity = new THREE.Vector3();

  public grounded = false;
  public groundSurface: SurfaceMaterial = 'concrete';
  public onRamp = false;
  public currentRampBoost = 0;

  public height: number = PLAYER_CONSTANTS.STAND_HEIGHT;
  public isSliding = false;
  public isCrouching = false;
  public isSprinting = false;

  public coyoteTimer = 0;
  public jumpBufferTimer = 0;
  public slideBufferTimer = 0;
  public slideCooldownTimer = 0;

  public readonly slideDir = new THREE.Vector3(0, 0, -1);

  public reset(spawnPos: THREE.Vector3): void {
    this.position.copy(spawnPos);
    this.velocity.set(0, 0, 0);
    this.grounded = false;
    this.groundSurface = 'concrete';
    this.onRamp = false;
    this.currentRampBoost = 0;
    this.height = PLAYER_CONSTANTS.STAND_HEIGHT;
    this.isSliding = false;
    this.isCrouching = false;
    this.isSprinting = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideBufferTimer = 0;
    this.slideCooldownTimer = 0;
  }

  public getHorizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  public step(
    dt: number,
    yaw: number,
    input: MovementInput,
    world: CollisionWorld,
  ): PhysicsEvents {
    const events: PhysicsEvents = {
      jumped: false,
      landed: false,
      landingImpact: 0,
      slideStarted: false,
      rampBoosted: false,
    };

    const wasGrounded = this.grounded;

    // Timers
    if (this.grounded) {
      this.coyoteTimer = PLAYER_CONSTANTS.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = PLAYER_CONSTANTS.JUMP_BUFFER;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (input.slidePressed) {
      this.slideBufferTimer = 0.16;
    } else {
      this.slideBufferTimer = Math.max(0, this.slideBufferTimer - dt);
    }

    if (this.slideCooldownTimer > 0) {
      this.slideCooldownTimer = Math.max(0, this.slideCooldownTimer - dt);
    }

    // Build horizontal wish direction from yaw
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    let wishX = fwdX * input.forward + rightX * input.right;
    let wishZ = fwdZ * input.forward + rightZ * input.right;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 0.001) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }

    const horizSpeed = this.getHorizontalSpeed();

    // Determine sprinting state
    this.isSprinting =
      input.sprint &&
      input.forward > 0.1 &&
      !this.isSliding &&
      !this.isCrouching;

    // Slide entry
    if (
      this.grounded &&
      !this.isSliding &&
      this.slideCooldownTimer <= 0 &&
      (this.slideBufferTimer > 0 || (input.slideHeld && !this.isCrouching)) &&
      horizSpeed >= PLAYER_CONSTANTS.SLIDE_MIN_ENTRY_SPEED
    ) {
      this.isSliding = true;
      this.isCrouching = false;
      this.slideBufferTimer = 0;
      this.height = PLAYER_CONSTANTS.SLIDE_HEIGHT;

      const dirX = horizSpeed > 0.2 ? this.velocity.x / horizSpeed : fwdX;
      const dirZ = horizSpeed > 0.2 ? this.velocity.z / horizSpeed : fwdZ;
      this.slideDir.set(dirX, 0, dirZ).normalize();

      // Momentum boost on entering slide while sprinting
      const targetSlideSpeed = Math.max(
        horizSpeed + (input.sprint ? 1.1 : 0.4),
        input.sprint ? PLAYER_CONSTANTS.SLIDE_BOOST_SPEED : horizSpeed,
      );
      const clampedBoost = Math.min(targetSlideSpeed, PLAYER_CONSTANTS.MAX_MOMENTUM_SPEED);
      this.velocity.x = this.slideDir.x * clampedBoost;
      this.velocity.z = this.slideDir.z * clampedBoost;
      events.slideStarted = true;
    }

    // Crouch entry if holding slide at low speed
    if (
      this.grounded &&
      !this.isSliding &&
      input.slideHeld &&
      horizSpeed < PLAYER_CONSTANTS.SLIDE_MIN_ENTRY_SPEED
    ) {
      this.isCrouching = true;
      this.height = PLAYER_CONSTANTS.SLIDE_HEIGHT;
    }

    // Update active slide or crouch
    if (this.isSliding) {
      const speed = this.getHorizontalSpeed();
      const newSpeed = Math.max(0, speed - PLAYER_CONSTANTS.SLIDE_FRICTION * dt);

      // Gentle steering during slide
      if (wishLen > 0.1) {
        const steer = 1.6 * dt;
        this.slideDir.x += wishX * steer;
        this.slideDir.z += wishZ * steer;
        this.slideDir.normalize();
      }

      this.velocity.x = this.slideDir.x * newSpeed;
      this.velocity.z = this.slideDir.z * newSpeed;

      const wantsToEndSlide = !input.slideHeld || newSpeed <= PLAYER_CONSTANTS.SLIDE_MIN_SPEED;
      if (!this.grounded) {
        // Slid off a ledge: keep speed, try to stand if headroom permits
        this.isSliding = false;
        this.tryStandUp(world);
      } else if (wantsToEndSlide) {
        this.isSliding = false;
        this.slideCooldownTimer = PLAYER_CONSTANTS.SLIDE_COOLDOWN;
        if (!this.tryStandUp(world)) {
          // Stay crouched under low obstacle so player never gets stuck
          this.isCrouching = true;
          this.height = PLAYER_CONSTANTS.SLIDE_HEIGHT;
        }
      }
    } else if (this.isCrouching) {
      if (!input.slideHeld) {
        this.tryStandUp(world);
      }
      this.applyGroundMovement(dt, wishX, wishZ, wishLen, PLAYER_CONSTANTS.CROUCH_SPEED);
    } else if (this.grounded) {
      const targetSpeed = this.isSprinting
        ? PLAYER_CONSTANTS.SPRINT_SPEED
        : PLAYER_CONSTANTS.WALK_SPEED;
      this.applyGroundMovement(dt, wishX, wishZ, wishLen, targetSpeed);
    } else {
      // Air movement: preserve horizontal momentum while offering responsive steering
      const maxAirWish = this.isSprinting
        ? PLAYER_CONSTANTS.SPRINT_SPEED
        : PLAYER_CONSTANTS.WALK_SPEED + 1.2;

      if (wishLen > 0.01) {
        const proj = this.velocity.x * wishX + this.velocity.z * wishZ;
        const add = Math.max(0, maxAirWish - proj);
        const accel = Math.min(add, PLAYER_CONSTANTS.AIR_ACCEL * dt);
        this.velocity.x += wishX * accel;
        this.velocity.z += wishZ * accel;
      }

      // Gentle air drag above sprint speed
      const curAirSpeed = this.getHorizontalSpeed();
      if (curAirSpeed > PLAYER_CONSTANTS.SPRINT_SPEED) {
        const drop = Math.min(
          curAirSpeed - PLAYER_CONSTANTS.SPRINT_SPEED,
          PLAYER_CONSTANTS.AIR_DRAG * curAirSpeed * dt,
        );
        const factor = (curAirSpeed - drop) / curAirSpeed;
        this.velocity.x *= factor;
        this.velocity.z *= factor;
      }
    }

    // Jumping (with coyote time + jump buffer + jumping out of slide)
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      const canStand =
        this.height >= PLAYER_CONSTANTS.STAND_HEIGHT - 0.01 ||
        world.hasHeadroom(
          this.position.x,
          this.position.y,
          this.position.z,
          PLAYER_CONSTANTS.RADIUS,
          this.height,
          PLAYER_CONSTANTS.STAND_HEIGHT,
        );

      if (canStand) {
        let jumpVel: number = PLAYER_CONSTANTS.JUMP_VELOCITY;
        if (this.onRamp && this.currentRampBoost > 0) {
          jumpVel += this.currentRampBoost;
          events.rampBoosted = true;
        }
        this.velocity.y = jumpVel;
        this.grounded = false;
        this.onRamp = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        if (this.isSliding || this.isCrouching) {
          this.isSliding = false;
          this.isCrouching = false;
          this.height = PLAYER_CONSTANTS.STAND_HEIGHT;
        }
        events.jumped = true;
      }
    }

    // Gravity with variable jump height cut
    let grav: number = PLAYER_CONSTANTS.GRAVITY;
    if (!this.grounded && this.velocity.y > 3.2 && !input.jumpHeld) {
      grav *= PLAYER_CONSTANTS.JUMP_CUT_MULTIPLIER;
    }
    this.velocity.y -= grav * dt;
    if (this.velocity.y < -42) {
      this.velocity.y = -42;
    }

    // Move & resolve collisions with sub-stepping for high speeds
    const preVy = this.velocity.y;
    this.moveAndCollide(dt, world);

    if (!wasGrounded && this.grounded && preVy < -2.2) {
      events.landed = true;
      events.landingImpact = Math.min(1.0, Math.abs(preVy) / 16.0);
    }

    return events;
  }

  public tryStandUp(world: CollisionWorld): boolean {
    if (this.height >= PLAYER_CONSTANTS.STAND_HEIGHT - 0.01) {
      this.isCrouching = false;
      return true;
    }
    if (
      world.hasHeadroom(
        this.position.x,
        this.position.y,
        this.position.z,
        PLAYER_CONSTANTS.RADIUS,
        this.height,
        PLAYER_CONSTANTS.STAND_HEIGHT,
      )
    ) {
      this.height = PLAYER_CONSTANTS.STAND_HEIGHT;
      this.isCrouching = false;
      return true;
    }
    return false;
  }

  private applyGroundMovement(
    dt: number,
    wishX: number,
    wishZ: number,
    wishLen: number,
    targetSpeed: number,
  ): void {
    const curSpeed = this.getHorizontalSpeed();

    if (wishLen > 0.01) {
      // Preserve excess momentum gracefully when chaining parkour moves
      const desiredSpeed =
        curSpeed > targetSpeed
          ? Math.max(targetSpeed, curSpeed - 12.0 * dt)
          : targetSpeed;

      const targetVx = wishX * desiredSpeed;
      const targetVz = wishZ * desiredSpeed;

      const dvx = targetVx - this.velocity.x;
      const dvz = targetVz - this.velocity.z;
      const dLen = Math.hypot(dvx, dvz);
      const maxStep = PLAYER_CONSTANTS.GROUND_ACCEL * dt;
      if (dLen <= maxStep) {
        this.velocity.x = targetVx;
        this.velocity.z = targetVz;
      } else {
        this.velocity.x += (dvx / dLen) * maxStep;
        this.velocity.z += (dvz / dLen) * maxStep;
      }
    } else if (curSpeed > 0.001) {
      const drop = Math.min(curSpeed, PLAYER_CONSTANTS.GROUND_DECEL * dt);
      const factor = (curSpeed - drop) / curSpeed;
      this.velocity.x *= factor;
      this.velocity.z *= factor;
      if (curSpeed - drop < 0.05) {
        this.velocity.x = 0;
        this.velocity.z = 0;
      }
    }
  }

  private moveAndCollide(dt: number, world: CollisionWorld): void {
    const r = PLAYER_CONSTANTS.RADIUS;
    const h = this.height;
    const eps = 0.001;

    // Sub-step if moving fast to prevent tunneling
    const maxMove = Math.max(
      Math.abs(this.velocity.x * dt),
      Math.abs(this.velocity.y * dt),
      Math.abs(this.velocity.z * dt),
    );
    const steps = Math.max(1, Math.min(4, Math.ceil(maxMove / 0.18)));
    const stepDt = dt / steps;

    let landedThisFrame = false;
    let surface: SurfaceMaterial = this.groundSurface;
    let rampHit = false;
    let rampBoost = 0;

    for (let s = 0; s < steps; s++) {
      // 1. Move X
      const dx = this.velocity.x * stepDt;
      if (dx !== 0) {
        this.position.x += dx;
        for (let i = 0; i < world.boxes.length; i++) {
          const b = world.boxes[i];
          if (
            this.position.x + r > b.minX &&
            this.position.x - r < b.maxX &&
            this.position.y + h > b.minY + eps &&
            this.position.y < b.maxY - eps &&
            this.position.z + r > b.minZ + eps &&
            this.position.z - r < b.maxZ - eps
          ) {
            // Check step-up over tiny ledges/curbs
            const stepNeeded = b.maxY - this.position.y;
            if (
              this.grounded &&
              stepNeeded > 0 &&
              stepNeeded <= PLAYER_CONSTANTS.STEP_HEIGHT &&
              world.hasSpace(this.position.x, b.maxY + 0.002, this.position.z, r, h, b.id)
            ) {
              this.position.y = b.maxY;
            } else {
              if (dx > 0) {
                this.position.x = b.minX - r;
              } else {
                this.position.x = b.maxX + r;
              }
              this.velocity.x = 0;
            }
          }
        }
      }

      // 2. Move Z
      const dz = this.velocity.z * stepDt;
      if (dz !== 0) {
        this.position.z += dz;
        for (let i = 0; i < world.boxes.length; i++) {
          const b = world.boxes[i];
          if (
            this.position.x + r > b.minX + eps &&
            this.position.x - r < b.maxX - eps &&
            this.position.y + h > b.minY + eps &&
            this.position.y < b.maxY - eps &&
            this.position.z + r > b.minZ &&
            this.position.z - r < b.maxZ
          ) {
            const stepNeeded = b.maxY - this.position.y;
            if (
              this.grounded &&
              stepNeeded > 0 &&
              stepNeeded <= PLAYER_CONSTANTS.STEP_HEIGHT &&
              world.hasSpace(this.position.x, b.maxY + 0.002, this.position.z, r, h, b.id)
            ) {
              this.position.y = b.maxY;
            } else {
              if (dz > 0) {
                this.position.z = b.minZ - r;
              } else {
                this.position.z = b.maxZ + r;
              }
              this.velocity.z = 0;
            }
          }
        }
      }

      // 3. Move Y
      const dy = this.velocity.y * stepDt;
      this.position.y += dy;

      let stepGrounded = false;
      for (let i = 0; i < world.boxes.length; i++) {
        const b = world.boxes[i];
        if (
          this.position.x + r > b.minX + eps &&
          this.position.x - r < b.maxX - eps &&
          this.position.z + r > b.minZ + eps &&
          this.position.z - r < b.maxZ - eps &&
          this.position.y + h > b.minY &&
          this.position.y < b.maxY
        ) {
          if (dy <= 0) {
            // Landing on top of box
            this.position.y = b.maxY;
            this.velocity.y = 0;
            stepGrounded = true;
            surface = b.surface;
          } else {
            // Bumping head on ceiling
            this.position.y = b.minY - h;
            this.velocity.y = 0;
          }
        }
      }

      // 4. Ramp surface evaluation
      const rampSample = world.sampleRamp(this.position.x, this.position.z, r);
      if (rampSample) {
        const { y: rampY, ramp, progress } = rampSample;
        if (
          this.velocity.y <= 1.2 &&
          this.position.y <= rampY + 0.28 &&
          this.position.y >= ramp.baseY - 0.55
        ) {
          this.position.y = rampY;
          if (this.velocity.y < 0) this.velocity.y = 0;
          stepGrounded = true;
          surface = ramp.surface;
          rampHit = true;
          rampBoost = progress > 0.35 ? ramp.launchBoost : ramp.launchBoost * 0.5;
        }
      }

      if (stepGrounded) {
        landedThisFrame = true;
      }
    }

    // Small ground probe when previously grounded and walking on flat/downward slight steps
    if (!landedThisFrame && this.velocity.y <= 0 && this.grounded) {
      const probeY = this.position.y - 0.08;
      for (let i = 0; i < world.boxes.length; i++) {
        const b = world.boxes[i];
        if (
          this.position.x + r > b.minX + eps &&
          this.position.x - r < b.maxX - eps &&
          this.position.z + r > b.minZ + eps &&
          this.position.z - r < b.maxZ - eps &&
          probeY <= b.maxY + 0.01 &&
          this.position.y >= b.maxY - 0.06
        ) {
          this.position.y = b.maxY;
          this.velocity.y = 0;
          landedThisFrame = true;
          surface = b.surface;
          break;
        }
      }
    }

    this.grounded = landedThisFrame;
    this.groundSurface = surface;
    this.onRamp = rampHit;
    this.currentRampBoost = rampBoost;
  }
}
