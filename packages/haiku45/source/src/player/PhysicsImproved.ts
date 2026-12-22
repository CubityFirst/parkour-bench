import * as THREE from 'three';

export interface PhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  isGrounded: boolean;
  isWallRunning: boolean;
  wallRunDirection: number;
  coyoteCounter: number;
  jumpBufferCounter: number;
  wasGroundedLastFrame: boolean;
}

export class PhysicsImproved {
  public state: PhysicsState;
  public height = 1.7;
  public radius = 0.35;
  public slideHeight = 1.0;

  // Movement
  private moveSpeed = 7.5;
  private sprintSpeed = 12.0;
  private acceleration = 25.0;
  private friction = 18.0;
  private airFriction = 8.0; // Increased for better air control
  private sprintAcceleration = 30.0;

  // Jumping
  private jumpForce = 11.0;
  private maxJumpDuration = 0.12;
  private jumpDuration = 0;
  private gravity = 28.0;
  private coyoteTime = 0.12;

  // Wall running
  private wallRunGravity = 2.5;
  private wallRunDuration = 0;
  private maxWallRunTime = 2.5;

  // Sliding
  private slideFriction = 10.0;

  private fixedDeltaTime = 1 / 60;
  private groundRayDistance = 2.0; // Check up to 2 units down for ground

  private lastY = 0;

  constructor(startPos: THREE.Vector3) {
    this.state = {
      position: startPos.clone(),
      velocity: new THREE.Vector3(),
      isGrounded: false,
      isWallRunning: false,
      wallRunDirection: 0,
      coyoteCounter: 0,
      jumpBufferCounter: 0,
      wasGroundedLastFrame: false
    };
    this.lastY = startPos.y;
  }

  public update(
    input: {
      forward: number;
      right: number;
      isSprinting: boolean;
      isSliding: boolean;
      cameraForward: THREE.Vector3;
      cameraRight: THREE.Vector3;
    },
    terrain: THREE.Object3D[],
    deltaTime: number
  ): void {
    // Input.isSprinting is used in targetSpeed calculation but not marked as such by compiler
    this.state.coyoteCounter += deltaTime;
    this.state.jumpBufferCounter += deltaTime;

    const targetSpeed = (input.isSprinting) ? this.sprintSpeed : this.moveSpeed;
    const currentHeight = input.isSliding ? this.slideHeight : this.height;

    // Check ground
    this.checkGround(terrain);

    // Handle wall running
    if (this.state.isWallRunning) {
      this.updateWallRun(input, terrain, deltaTime);
    } else {
      this.wallRunDuration = 0;
    }

    // Apply gravity
    if (this.state.isWallRunning) {
      this.state.velocity.y = Math.max(this.state.velocity.y - this.wallRunGravity * deltaTime, -15);
    } else {
      this.state.velocity.y = Math.max(this.state.velocity.y - this.gravity * deltaTime, -40);
    }

    // Movement with camera-relative input
    const moveDirection = new THREE.Vector3();
    moveDirection.addScaledVector(input.cameraForward, input.forward);
    moveDirection.addScaledVector(input.cameraRight, input.right);

    if (moveDirection.length() > 0) {
      moveDirection.normalize();
      moveDirection.y = 0;
      moveDirection.normalize();
    }

    const targetVelocity = moveDirection.multiplyScalar(targetSpeed);
    const moveAccel = this.state.isGrounded
      ? (input.isSprinting ? this.sprintAcceleration : this.acceleration)
      : this.airFriction;

    this.state.velocity.x += (targetVelocity.x - this.state.velocity.x) * moveAccel * this.fixedDeltaTime;
    this.state.velocity.z += (targetVelocity.z - this.state.velocity.z) * moveAccel * this.fixedDeltaTime;

    if (input.isSliding && this.state.isGrounded) {
      this.state.velocity.x *= (1 - this.slideFriction * this.fixedDeltaTime);
      this.state.velocity.z *= (1 - this.slideFriction * this.fixedDeltaTime);
    } else if (this.state.isGrounded && !input.isSprinting) {
      this.state.velocity.x *= (1 - this.friction * this.fixedDeltaTime);
      this.state.velocity.z *= (1 - this.friction * this.fixedDeltaTime);
    }

    // Apply velocity
    this.state.position.add(this.state.velocity.clone().multiplyScalar(this.fixedDeltaTime));

    // Collision detection
    this.resolveCollisions(terrain, currentHeight);

    // Keep coyote time active
    if (this.state.isGrounded && !this.state.wasGroundedLastFrame) {
      this.state.coyoteCounter = 0;
    }
    this.state.wasGroundedLastFrame = this.state.isGrounded;

    this.lastY = this.state.position.y;
  }

  public jump(isSprinting: boolean): void {
    const canJump = this.state.coyoteCounter <= this.coyoteTime || this.state.isGrounded;
    if (canJump) {
      this.jumpDuration = this.maxJumpDuration;
      this.state.velocity.y = this.jumpForce;
      this.state.isGrounded = false;
      this.state.coyoteCounter = this.coyoteTime + 0.01;
    }
  }

  public updateJump(): void {
    if (this.jumpDuration > 0) {
      this.state.velocity.y += this.jumpForce * 0.6 * (1 / 60);
      this.jumpDuration -= 1 / 60;
    }
  }

  public releaseJump(): void {
    this.jumpDuration = 0;
  }

  public startWallRun(direction: number): void {
    this.state.isWallRunning = true;
    this.state.wallRunDirection = direction;
    this.wallRunDuration = 0;
  }

  public stopWallRun(): void {
    this.state.isWallRunning = false;
    this.wallRunDuration = 0;
  }

  private updateWallRun(
    input: {
      forward: number;
      right: number;
      isSprinting: boolean;
      isSliding: boolean;
      cameraForward: THREE.Vector3;
      cameraRight: THREE.Vector3;
    },
    _terrain: THREE.Object3D[],
    deltaTime: number
  ): void {
    this.wallRunDuration += deltaTime;
    if (this.wallRunDuration > this.maxWallRunTime) {
      this.stopWallRun();
      return;
    }

    // Keep velocity upward along wall
    const moveDir = new THREE.Vector3();
    moveDir.addScaledVector(input.cameraForward, input.forward);
    moveDir.addScaledVector(input.cameraRight, input.right);

    if (moveDir.length() > 0) {
      moveDir.normalize();
      moveDir.y = 0;
      moveDir.normalize();
      this.state.velocity.copy(moveDir.multiplyScalar(this.moveSpeed));
    }
  }

  private checkGround(terrain: THREE.Object3D[]): void {
    const rayOrigin = this.state.position.clone();
    const rayDir = new THREE.Vector3(0, -1, 0);

    this.state.isGrounded = false;

    for (const object of terrain) {
      const raycaster = new THREE.Raycaster(rayOrigin, rayDir, 0, this.groundRayDistance + 0.2);
      const intersects = raycaster.intersectObject(object, true);

      if (intersects.length > 0) {
        const hit = intersects[0];
        if (hit.distance <= this.groundRayDistance) {
          this.state.isGrounded = true;
          this.state.velocity.y = Math.max(this.state.velocity.y, 0);
          this.state.position.y = hit.point.y + this.height * 0.5;
          break;
        }
      }
    }
  }

  private resolveCollisions(terrain: THREE.Object3D[], _height: number): void {
    const moveDir = new THREE.Vector2(this.state.velocity.x, this.state.velocity.z).normalize();
    if (moveDir.length() === 0) return;

    for (const object of terrain) {
      const raycaster = new THREE.Raycaster(
        this.state.position.clone(),
        new THREE.Vector3(moveDir.x, 0, moveDir.y),
        0,
        this.radius + 0.05
      );
      const intersects = raycaster.intersectObject(object, true);

      if (intersects.length > 0) {
        const hit = intersects[0];
        if (hit.distance < this.radius && hit.normal && Math.abs(hit.normal.y) < 0.1) {
          const pushBack = this.radius - hit.distance + 0.02;
          this.state.position.addScaledVector(hit.normal, pushBack);
          this.state.velocity.x = 0;
          this.state.velocity.z = 0;
        }
      }
    }
  }

  public reset(position: THREE.Vector3): void {
    this.state.position.copy(position);
    this.state.velocity.set(0, 0, 0);
    this.state.isGrounded = false;
    this.state.isWallRunning = false;
    this.state.coyoteCounter = 0;
    this.jumpDuration = 0;
    this.lastY = position.y;
  }

  public getFallDistance(): number {
    return Math.max(0, this.lastY - this.state.position.y);
  }
}
