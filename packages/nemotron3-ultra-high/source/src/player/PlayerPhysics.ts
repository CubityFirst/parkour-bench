import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';

export interface PlayerDimensions {
  standingHeight: number;
  crouchingHeight: number;
  radius: number;
  eyeHeightStanding: number;
  eyeHeightCrouching: number;
}

export interface MovementConfig {
  walkSpeed: number;
  sprintSpeed: number;
  acceleration: number;
  airAcceleration: number;
  deceleration: number;
  airDeceleration: number;
  gravity: number;
  jumpForce: number;
  jumpHoldForce: number;
  maxJumpHoldTime: number;
  coyoteTime: number;
  jumpBufferTime: number;
  slideSpeedThreshold: number;
  slideFriction: number;
  wallRunGravity: number;
  wallRunMinSpeed: number;
  wallRunMaxTime: number;
  wallRunJumpForce: number;
  vaultHeight: number;
  vaultMaxHeight: number;
  vaultDuration: number;
  ledgeGrabDistance: number;
  ledgeGrabHeight: number;
}

export const DEFAULT_DIMENSIONS: PlayerDimensions = {
  standingHeight: 1.8,
  crouchingHeight: 1.0,
  radius: 0.35,
  eyeHeightStanding: 1.62,
  eyeHeightCrouching: 0.8
};

export const DEFAULT_MOVEMENT_CONFIG: MovementConfig = {
  walkSpeed: 6.5,
  sprintSpeed: 11.0,
  acceleration: 45.0,
  airAcceleration: 15.0,
  deceleration: 25.0,
  airDeceleration: 2.0,
  gravity: 28.0,
  jumpForce: 9.5,
  jumpHoldForce: 4.0,
  maxJumpHoldTime: 0.25,
  coyoteTime: 0.1,
  jumpBufferTime: 0.15,
  slideSpeedThreshold: 7.0,
  slideFriction: 3.0,
  wallRunGravity: 4.0,
  wallRunMinSpeed: 8.0,
  wallRunMaxTime: 1.5,
  wallRunJumpForce: 9.0,
  vaultHeight: 0.9,
  vaultMaxHeight: 1.3,
  vaultDuration: 0.45,
  ledgeGrabDistance: 1.0,
  ledgeGrabHeight: 0.5
};

export enum PlayerState {
  IDLE = 'idle',
  WALKING = 'walking',
  SPRINTING = 'sprinting',
  JUMPING = 'jumping',
  FALLING = 'falling',
  SLIDING = 'sliding',
  WALL_RUNNING_LEFT = 'wall_running_left',
  WALL_RUNNING_RIGHT = 'wall_running_right',
  VAULTING = 'vaulting',
  LEDGE_GRABBING = 'ledge_grabbing',
  MANTLE = 'mantle'
}

export interface RaycastResult {
  hit: boolean;
  distance: number;
  normal: THREE.Vector3;
  point: THREE.Vector3;
  object: THREE.Object3D | null;
}

export class PlayerPhysics {
  private position: THREE.Vector3;
  private velocity: THREE.Vector3;
  private dimensions: PlayerDimensions;
  private config: MovementConfig;
  private collisionWorld: CollisionWorld;

  private currentState: PlayerState = PlayerState.IDLE;
  private previousState: PlayerState = PlayerState.IDLE;

  private isGrounded: boolean = false;
  private wasGrounded: boolean = false;
  private groundNormal: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  private coyoteTimer: number = 0;
  private jumpBufferTimer: number = 0;
  private jumpHoldTimer: number = 0;
  private isJumpHeld: boolean = false;

  private slideTimer: number = 0;
  private slideDirection: THREE.Vector3 = new THREE.Vector3();

  private wallRunTimer: number = 0;
  private wallRunDirection: number = 0; // -1 left, 1 right
  private wallRunNormal: THREE.Vector3 = new THREE.Vector3();

  private vaultTimer: number = 0;
  private vaultTargetHeight: number = 0;

  private ledgeTimer: number = 0;
  private ledgePosition: THREE.Vector3 = new THREE.Vector3();
  private ledgeNormal: THREE.Vector3 = new THREE.Vector3();

  private inputDirection: THREE.Vector3 = new THREE.Vector3();
  private isSprinting: boolean = false;
  private wantsToJump: boolean = false;
  private wantsToSlide: boolean = false;
  private wantsToVault: boolean = false;

  private cameraHeight: number = DEFAULT_DIMENSIONS.eyeHeightStanding;
  private targetCameraHeight: number = DEFAULT_DIMENSIONS.eyeHeightStanding;

  constructor(collisionWorld: CollisionWorld, dimensions: PlayerDimensions = DEFAULT_DIMENSIONS, config: MovementConfig = DEFAULT_MOVEMENT_CONFIG) {
    this.collisionWorld = collisionWorld;
    this.dimensions = dimensions;
    this.config = config;
    this.position = new THREE.Vector3(0, 5, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
  }

  public fixedUpdate(dt: number): void {
    this.wasGrounded = this.isGrounded;
    this.handleStateTransitions();
    this.handleMovement(dt);
    this.handleJumping(dt);
    this.handleSliding(dt);
    this.handleWallRunning(dt);
    this.handleVaulting(dt);
    this.handleLedgeGrabbing(dt);
    this.applyGravity(dt);
    this.integratePosition(dt);
    this.resolveCollisions();
    this.checkGrounded();
    this.updateCameraHeight(dt);
    this.checkFallOut();
  }

  private checkFallOut(): void {
    if (this.position.y < -50) {
      this.onFallOut();
    }
  }

  private onFallOut(): void {
    window.dispatchEvent(new CustomEvent('fall-out', { detail: {} }));
  }

  public update(dt: number): void {
    // Non-physics updates
  }

  private checkGrounded(): void {
    const rayOrigin = this.position.clone();
    rayOrigin.y -= this.getCurrentHeight() * 0.5; // At feet level
    rayOrigin.y += 0.1; // Start slightly above feet
    const rayLength = 10.0; // Longer ray to detect ground from higher up
    
    const result = this.collisionWorld.castRay(rayOrigin, new THREE.Vector3(0, -1, 0), rayLength);
    this.isGrounded = result.hit && result.normal.y > 0.7 && result.distance < 2.0;
    
    if (this.isGrounded) {
      this.groundNormal.copy(result.normal);
      this.coyoteTimer = this.config.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - (1/60));
    }
  }

  private handleStateTransitions(): void {
    this.previousState = this.currentState;

    if (this.currentState === PlayerState.VAULTING || 
        this.currentState === PlayerState.WALL_RUNNING_LEFT || 
        this.currentState === PlayerState.WALL_RUNNING_RIGHT ||
        this.currentState === PlayerState.LEDGE_GRABBING ||
        this.currentState === PlayerState.MANTLE) {
      return; // These states manage their own transitions
    }

    if (this.isGrounded) {
      if (this.currentState === PlayerState.JUMPING || this.currentState === PlayerState.FALLING) {
        this.currentState = this.isSprinting ? PlayerState.SPRINTING : PlayerState.WALKING;
      }
      if (this.wantsToSlide && this.getHorizontalSpeed() > this.config.slideSpeedThreshold) {
        this.enterSlide();
      }
    } else {
      if (this.currentState !== PlayerState.JUMPING && this.currentState !== PlayerState.FALLING) {
        this.currentState = PlayerState.FALLING;
      }
    }

    if (this.velocity.y > 0 && !this.isGrounded) {
      this.currentState = PlayerState.JUMPING;
    } else if (this.velocity.y < -1 && !this.isGrounded) {
      this.currentState = PlayerState.FALLING;
    }
  }

  private handleMovement(dt: number): void {
    const currentSpeed = this.getHorizontalSpeed();
    const maxSpeed = this.isSprinting ? this.config.sprintSpeed : this.config.walkSpeed;
    const acceleration = this.isGrounded ? this.config.acceleration : this.config.airAcceleration;
    const deceleration = this.isGrounded ? this.config.deceleration : this.config.airDeceleration;

    if (this.currentState === PlayerState.SLIDING) {
      this.velocity.x *= Math.max(0, 1 - this.config.slideFriction * dt);
      this.velocity.z *= Math.max(0, 1 - this.config.slideFriction * dt);
      return;
    }

    if (this.currentState === PlayerState.VAULTING || 
        this.currentState === PlayerState.LEDGE_GRABBING ||
        this.currentState === PlayerState.MANTLE) {
      return;
    }

    if (this.currentState === PlayerState.WALL_RUNNING_LEFT || this.currentState === PlayerState.WALL_RUNNING_RIGHT) {
      const wallForward = new THREE.Vector3(-this.wallRunNormal.z, 0, this.wallRunNormal.x).normalize();
      wallForward.multiplyScalar(this.wallRunDirection);
      
      const currentWallSpeed = this.velocity.dot(wallForward);
      if (currentWallSpeed < maxSpeed) {
        this.velocity.addScaledVector(wallForward, acceleration * dt);
      }
      return;
    }

    if (this.inputDirection.lengthSq() > 0) {
      const targetVelocity = this.inputDirection.clone().multiplyScalar(maxSpeed);
      const velocityDiff = targetVelocity.clone().sub(new THREE.Vector3(this.velocity.x, 0, this.velocity.z));
      const accelForce = acceleration * dt;
      
      if (velocityDiff.length() > accelForce) {
        velocityDiff.normalize().multiplyScalar(accelForce);
      }
      this.velocity.add(velocityDiff);
    } else if (currentSpeed > 0) {
      const decelForce = deceleration * dt;
      const horizontalVel = new THREE.Vector3(this.velocity.x, 0, this.velocity.z);
      if (horizontalVel.length() < decelForce) {
        this.velocity.x = 0;
        this.velocity.z = 0;
      } else {
        horizontalVel.normalize().multiplyScalar(-decelForce);
        this.velocity.add(horizontalVel);
      }
    }

    const horizontalVel = new THREE.Vector3(this.velocity.x, 0, this.velocity.z);
    if (horizontalVel.length() > maxSpeed) {
      horizontalVel.normalize().multiplyScalar(maxSpeed);
      this.velocity.x = horizontalVel.x;
      this.velocity.z = horizontalVel.z;
    }
  }

  private handleJumping(dt: number): void {
    if (this.wantsToJump) {
      this.jumpBufferTimer = this.config.jumpBufferTime;
      this.wantsToJump = false;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    const canJump = this.isGrounded || this.coyoteTimer > 0;
    
    if (this.jumpBufferTimer > 0 && canJump && this.currentState !== PlayerState.JUMPING) {
      this.performJump();
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
    }

    if (this.isJumpHeld && this.currentState === PlayerState.JUMPING) {
      this.jumpHoldTimer += dt;
      if (this.jumpHoldTimer < this.config.maxJumpHoldTime) {
        this.velocity.y += this.config.jumpHoldForce * dt;
      }
    }
  }

  private performJump(): void {
    this.velocity.y = this.config.jumpForce;
    this.currentState = PlayerState.JUMPING;
    this.isJumpHeld = true;
    this.jumpHoldTimer = 0;
  }

  public onJumpPressed(): void {
    this.wantsToJump = true;
    this.isJumpHeld = true;
  }

  public onJumpReleased(): void {
    this.isJumpHeld = false;
  }

  private handleSliding(dt: number): void {
    if (this.currentState === PlayerState.SLIDING) {
      this.slideTimer += dt;
      if (!this.wantsToSlide || this.getHorizontalSpeed() < 2.0) {
        this.exitSlide();
      }
    } else if (this.wantsToSlide && this.isGrounded && this.getHorizontalSpeed() > this.config.slideSpeedThreshold) {
      this.enterSlide();
    }
    this.wantsToSlide = false;
  }

  private enterSlide(): void {
    this.currentState = PlayerState.SLIDING;
    this.slideTimer = 0;
    this.slideDirection.copy(new THREE.Vector3(this.velocity.x, 0, this.velocity.z).normalize());
    this.targetCameraHeight = this.dimensions.eyeHeightCrouching;
  }

  private exitSlide(): void {
    const canStand = this.checkHeadroom(this.dimensions.standingHeight);
    if (canStand) {
      this.currentState = this.isSprinting ? PlayerState.SPRINTING : PlayerState.WALKING;
      this.targetCameraHeight = this.dimensions.eyeHeightStanding;
    }
  }

  private checkHeadroom(height: number): boolean {
    const rayOrigin = this.position.clone();
    rayOrigin.y += this.dimensions.crouchingHeight * 0.5;
    const result = this.collisionWorld.castRay(rayOrigin, new THREE.Vector3(0, 1, 0), height - this.dimensions.crouchingHeight * 0.5 + 0.1);
    return !result.hit;
  }

  private handleWallRunning(dt: number): void {
    if (this.currentState === PlayerState.WALL_RUNNING_LEFT || this.currentState === PlayerState.WALL_RUNNING_RIGHT) {
      this.wallRunTimer += dt;
      
      const wallCheck = this.checkWallRunSurface();
      if (!wallCheck.hit || this.wallRunTimer > this.config.wallRunMaxTime || this.velocity.y < -5) {
        this.exitWallRun();
      }
    } else if (!this.isGrounded && this.getHorizontalSpeed() > this.config.wallRunMinSpeed) {
      const wallCheck = this.checkWallRunSurface();
      if (wallCheck.hit) {
        this.enterWallRun(wallCheck.normal, wallCheck.point);
      }
    }
  }

  private checkWallRunSurface(): RaycastResult {
    const checkDistance = this.dimensions.radius + 0.5;
    const forward = new THREE.Vector3(this.velocity.x, 0, this.velocity.z).normalize();
    
    if (forward.lengthSq() === 0) return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };

    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const left = right.clone().negate();

    const rightResult = this.collisionWorld.castRay(this.position, right, checkDistance);
    const leftResult = this.collisionWorld.castRay(this.position, left, checkDistance);

    if (rightResult.hit && rightResult.normal.y < 0.3) {
      return { ...rightResult, normal: rightResult.normal };
    }
    if (leftResult.hit && leftResult.normal.y < 0.3) {
      return { ...leftResult, normal: leftResult.normal };
    }
    return { hit: false, distance: 0, normal: new THREE.Vector3(), point: new THREE.Vector3(), object: null };
  }

  private enterWallRun(normal: THREE.Vector3, point: THREE.Vector3): void {
    const forward = new THREE.Vector3(this.velocity.x, 0, this.velocity.z).normalize();
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    
    const dotRight = normal.dot(right);
    this.wallRunDirection = dotRight > 0 ? 1 : -1;
    
    this.wallRunNormal.copy(normal);
    this.wallRunTimer = 0;
    this.velocity.y = Math.max(this.velocity.y, 0);
    this.currentState = this.wallRunDirection > 0 ? PlayerState.WALL_RUNNING_RIGHT : PlayerState.WALL_RUNNING_LEFT;
    this.coyoteTimer = 0;
  }

  private exitWallRun(): void {
    this.currentState = PlayerState.FALLING;
    this.wallRunTimer = 0;
  }

  public onWallRunJump(): void {
    if (this.currentState === PlayerState.WALL_RUNNING_LEFT || this.currentState === PlayerState.WALL_RUNNING_RIGHT) {
      const awayFromWall = this.wallRunNormal.clone().negate();
      const up = new THREE.Vector3(0, 1, 0);
      const jumpDir = awayFromWall.add(up).normalize();
      
      this.velocity.copy(jumpDir.multiplyScalar(this.config.wallRunJumpForce));
      this.velocity.addScaledVector(new THREE.Vector3(-this.wallRunNormal.z, 0, this.wallRunNormal.x).normalize().multiplyScalar(this.wallRunDirection), 3);
      
      this.exitWallRun();
      this.currentState = PlayerState.JUMPING;
      this.isJumpHeld = true;
      this.jumpHoldTimer = 0;
    }
  }

  private handleVaulting(dt: number): void {
    if (this.currentState === PlayerState.VAULTING) {
      this.vaultTimer += dt;
      const progress = Math.min(this.vaultTimer / this.config.vaultDuration, 1);
      
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      this.position.y = THREE.MathUtils.lerp(this.vaultStartY, this.vaultTargetHeight + this.dimensions.standingHeight * 0.5, easedProgress);
      
      if (progress >= 1) {
        this.exitVault();
      }
      return;
    }

    if (this.wantsToVault && this.isGrounded) {
      const vaultCheck = this.checkVaultable();
      if (vaultCheck.canVault) {
        this.enterVault(vaultCheck.height);
      }
    }
    this.wantsToVault = false;
  }

  private vaultStartY: number = 0;

  private checkVaultable(): { canVault: boolean; height: number } {
    const forward = this.getForwardDirection();
    if (forward.lengthSq() === 0) return { canVault: false, height: 0 };

    const rayOrigin = this.position.clone();
    rayOrigin.y += 0.1;
    
    const hitResult = this.collisionWorld.castRay(rayOrigin, forward, this.dimensions.radius + 0.6);
    if (!hitResult.hit) return { canVault: false, height: 0 };

    const obstacleHeight = this.getObstacleHeight(hitResult.point, forward);
    if (obstacleHeight >= this.config.vaultHeight && obstacleHeight <= this.config.vaultMaxHeight) {
      const landingCheck = this.collisionWorld.castRay(
        hitResult.point.clone().addScaledVector(forward, 0.5),
        new THREE.Vector3(0, -1, 0),
        2
      );
      if (landingCheck.hit) {
        return { canVault: true, height: obstacleHeight };
      }
    }
    return { canVault: false, height: 0 };
  }

  private getObstacleHeight(basePoint: THREE.Vector3, forward: THREE.Vector3): number {
    let height = 0;
    const step = 0.1;
    const maxHeight = this.config.vaultMaxHeight + 0.5;
    
    while (height < maxHeight) {
      const checkPoint = basePoint.clone();
      checkPoint.y += height + 0.1;
      const result = this.collisionWorld.castRay(checkPoint, forward, this.dimensions.radius + 0.6);
      if (!result.hit) break;
      height += step;
    }
    return height;
  }

  private enterVault(height: number): void {
    this.currentState = PlayerState.VAULTING;
    this.vaultTimer = 0;
    this.vaultTargetHeight = height;
    this.vaultStartY = this.position.y;
    this.velocity.y = 0;
  }

  private exitVault(): void {
    this.currentState = this.isSprinting ? PlayerState.SPRINTING : PlayerState.WALKING;
    this.velocity.y = 0;
  }

  private handleLedgeGrabbing(dt: number): void {
    if (this.currentState === PlayerState.LEDGE_GRABBING) {
      this.ledgeTimer += dt;
      const progress = Math.min(this.ledgeTimer / 0.5, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      
      this.position.lerp(this.ledgePosition, easedProgress * 0.1);
      
      if (progress >= 1) {
        this.enterMantle();
      }
      return;
    }

    if (this.currentState === PlayerState.MANTLE) {
      this.ledgeTimer += dt;
      const progress = Math.min(this.ledgeTimer / 0.6, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      
      this.position.y = THREE.MathUtils.lerp(this.ledgeGrabY, this.ledgePosition.y + this.dimensions.standingHeight * 0.5, easedProgress);
      this.position.x = THREE.MathUtils.lerp(this.position.x, this.ledgePosition.x, easedProgress * 0.5);
      this.position.z = THREE.MathUtils.lerp(this.position.z, this.ledgePosition.z, easedProgress * 0.5);
      
      if (progress >= 1) {
        this.exitMantle();
      }
      return;
    }

    if (!this.isGrounded && this.velocity.y < 0) {
      const ledgeCheck = this.checkLedgeGrabbable();
      if (ledgeCheck.canGrab) {
        this.enterLedgeGrab(ledgeCheck.position, ledgeCheck.normal);
      }
    }
  }

  private ledgeGrabY: number = 0;

  private checkLedgeGrabbable(): { canGrab: boolean; position: THREE.Vector3; normal: THREE.Vector3 } {
    const forward = this.getForwardDirection();
    if (forward.lengthSq() === 0) return { canGrab: false, position: new THREE.Vector3(), normal: new THREE.Vector3() };

    const rayOrigin = this.position.clone();
    rayOrigin.y += this.dimensions.eyeHeightStanding - 0.2;

    const hitResult = this.collisionWorld.castRay(rayOrigin, forward, this.config.ledgeGrabDistance);
    if (!hitResult.hit) return { canGrab: false, position: new THREE.Vector3(), normal: new THREE.Vector3() };

    const topCheck = this.collisionWorld.castRay(
      hitResult.point.clone().add(new THREE.Vector3(0, this.config.ledgeGrabHeight, 0)),
      forward,
      this.dimensions.radius + 0.3
    );
    if (topCheck.hit) return { canGrab: false, position: new THREE.Vector3(), normal: new THREE.Vector3() };

    const landingCheck = this.collisionWorld.castRay(
      hitResult.point.clone().add(new THREE.Vector3(0, this.config.ledgeGrabHeight + 0.1, 0)).addScaledVector(forward, 0.5),
      new THREE.Vector3(0, -1, 0),
      2
    );
    if (!landingCheck.hit) return { canGrab: false, position: new THREE.Vector3(), normal: new THREE.Vector3() };

    const grabPos = hitResult.point.clone();
    grabPos.y += this.config.ledgeGrabHeight;
    grabPos.addScaledVector(forward, 0.3);

    return { canGrab: true, position: grabPos, normal: hitResult.normal };
  }

  private enterLedgeGrab(position: THREE.Vector3, normal: THREE.Vector3): void {
    this.currentState = PlayerState.LEDGE_GRABBING;
    this.ledgeTimer = 0;
    this.ledgePosition.copy(position);
    this.ledgeNormal.copy(normal);
    this.velocity.set(0, 0, 0);
    this.ledgeGrabY = this.position.y;
  }

  private enterMantle(): void {
    this.currentState = PlayerState.MANTLE;
    this.ledgeTimer = 0;
    this.ledgeGrabY = this.position.y;
  }

  private exitMantle(): void {
    this.currentState = this.isSprinting ? PlayerState.SPRINTING : PlayerState.WALKING;
    this.velocity.set(0, 0, 0);
  }

  private applyGravity(dt: number): void {
    if (this.currentState === PlayerState.WALL_RUNNING_LEFT || this.currentState === PlayerState.WALL_RUNNING_RIGHT) {
      this.velocity.y -= this.config.wallRunGravity * dt;
    } else if (this.currentState !== PlayerState.VAULTING && 
               this.currentState !== PlayerState.LEDGE_GRABBING && 
               this.currentState !== PlayerState.MANTLE) {
      this.velocity.y -= this.config.gravity * dt;
    }
  }

  private integratePosition(dt: number): void {
    this.position.addScaledVector(this.velocity, dt);
  }

  private resolveCollisions(): void {
    const feet = this.position.clone();
    feet.y -= this.getCurrentHeight() * 0.5;
    
    const head = this.position.clone();
    head.y += this.getCurrentHeight() * 0.5;

    const centerResult = this.collisionWorld.getCollisionInfo(this.position, this.dimensions.radius);
    if (centerResult.colliding) {
      this.position.addScaledVector(centerResult.normal, centerResult.depth + 0.01);
      this.velocity.projectOnPlane(centerResult.normal);
    }

    const feetResult = this.collisionWorld.getCollisionInfo(feet, this.dimensions.radius * 0.8);
    if (feetResult.colliding && feetResult.normal.y > 0.7) {
      this.position.y = feetResult.point.y + this.getCurrentHeight() * 0.5;
      if (this.velocity.y < 0) this.velocity.y = 0;
    }

    const headResult = this.collisionWorld.getCollisionInfo(head, this.dimensions.radius * 0.8);
    if (headResult.colliding && headResult.normal.y < -0.7) {
      this.position.y = headResult.point.y - this.getCurrentHeight() * 0.5;
      if (this.velocity.y > 0) this.velocity.y = 0;
    }

    const sideDirections = [
      new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)
    ];

    for (const dir of sideDirections) {
      const sidePos = this.position.clone().addScaledVector(dir, this.dimensions.radius);
      const sideResult = this.collisionWorld.getCollisionInfo(sidePos, this.dimensions.radius * 0.5);
      if (sideResult.colliding) {
        this.position.addScaledVector(sideResult.normal, sideResult.depth + 0.01);
        this.velocity.projectOnPlane(sideResult.normal);
      }
    }
  }

  private getCurrentHeight(): number {
    if (this.currentState === PlayerState.SLIDING) {
      return this.dimensions.crouchingHeight;
    }
    return this.dimensions.standingHeight;
  }

  private updateCameraHeight(dt: number): void {
    const lerpFactor = 1 - Math.exp(-15 * dt);
    this.cameraHeight = THREE.MathUtils.lerp(this.cameraHeight, this.targetCameraHeight, lerpFactor);
  }

  public getCameraHeight(): number {
    return this.cameraHeight;
  }

  public getForwardDirection(): THREE.Vector3 {
    const yaw = this.getYaw();
    return new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  }

  public getRightDirection(): THREE.Vector3 {
    const yaw = this.getYaw();
    return new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  }

  public getYaw(): number {
    return 0; // Will be set by camera
  }

  public setYaw(yaw: number): void {
    // Camera handles yaw
  }

  public setInputDirection(dir: THREE.Vector3): void {
    this.inputDirection.copy(dir);
  }

  public setSprinting(sprinting: boolean): void {
    this.isSprinting = sprinting;
  }

  public requestJump(): void {
    this.onJumpPressed();
  }

  public releaseJump(): void {
    this.onJumpReleased();
  }

  public requestSlide(): void {
    this.wantsToSlide = true;
  }

  public requestVault(): void {
    this.wantsToVault = true;
  }

  public requestWallRunJump(): void {
    this.onWallRunJump();
  }

  public getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  public setPosition(pos: THREE.Vector3): void {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
  }

  public getVelocity(): THREE.Vector3 {
    return this.velocity.clone();
  }

  public setVelocity(vel: THREE.Vector3): void {
    this.velocity.copy(vel);
  }

  public getHorizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  public getState(): PlayerState {
    return this.currentState;
  }

  public getPreviousState(): PlayerState {
    return this.previousState;
  }

  public isOnGround(): boolean {
    return this.isGrounded;
  }

  public getGroundNormal(): THREE.Vector3 {
    return this.groundNormal.clone();
  }

  public getDimensions(): PlayerDimensions {
    return { ...this.dimensions };
  }

  public getConfig(): MovementConfig {
    return { ...this.config };
  }

  public reset(): void {
    this.velocity.set(0, 0, 0);
    this.currentState = PlayerState.IDLE;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpHoldTimer = 0;
    this.isJumpHeld = false;
    this.slideTimer = 0;
    this.wallRunTimer = 0;
    this.vaultTimer = 0;
    this.ledgeTimer = 0;
    this.cameraHeight = this.dimensions.eyeHeightStanding;
    this.targetCameraHeight = this.dimensions.eyeHeightStanding;
    this.inputDirection.set(0, 0, 0);
    this.isSprinting = false;
    this.wantsToJump = false;
    this.wantsToSlide = false;
    this.wantsToVault = false;
  }

  public resetToPosition(position: THREE.Vector3): void {
    this.position.copy(position);
    this.reset();
  }
}