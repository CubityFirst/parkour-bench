/**
 * Player physics system handling movement, gravity, collision, and parkour mechanics.
 * Uses a fixed-timestep approach for consistent behavior across frame rates.
 */

import * as THREE from 'three';

/**
 * Movement direction states
 */
export enum MovementState {
  IDLE = 'idle',
  WALKING = 'walking',
  SPRINTING = 'sprinting',
  SLIDING = 'sliding',
  WALL_RUNNING = 'wall_running',
  VAULTING = 'vaulting',
  FALLING = 'falling',
  AIRBORNE = 'airborne'
}

/**
 * Player physics configuration
 */
export interface PlayerPhysicsConfig {
  // Movement speeds
  walkSpeed: number;
  sprintSpeed: number;
  acceleration: number;
  deceleration: number;
  
  // Jump parameters
  jumpVelocity: number;
  coyoteTime: number; // seconds
  jumpBufferTime: number; // seconds
  
  // Slide parameters
  slideHeight: number; // reduced capsule height
  slideFriction: number;
  
  // Wall run parameters
  wallRunMinSpeed: number;
  wallRunGravityScale: number;
  wallRunMaxDuration: number; // seconds
  
  // Vault parameters
  vaultObstacleHeight: number;
  vaultDuration: number; // seconds
  
  // Landing parameters
  landingRecoveryTime: number; // seconds after landing from fall
  impactThreshold: number; // vertical velocity threshold for impact
}

export const DEFAULT_PLAYER_PHYSICS_CONFIG: PlayerPhysicsConfig = {
  walkSpeed: 5.0,
  sprintSpeed: 10.0,
  acceleration: 30.0,
  deceleration: 50.0,
  jumpVelocity: 8.0,
  coyoteTime: 0.15,
  jumpBufferTime: 0.15,
  slideHeight: 0.5,
  slideFriction: 0.1,
  wallRunMinSpeed: 6.0,
  wallRunGravityScale: 0.25,
  wallRunMaxDuration: 3.0,
  vaultObstacleHeight: 1.2,
  vaultDuration: 0.3,
  landingRecoveryTime: 0.2,
  impactThreshold: 3.5
};

/**
 * Player physics state
 */
export class PlayerPhysics {
  /** Debug state */
  public static get debug(): any { return {}; }
  
  // Configuration
  private config: PlayerPhysicsConfig;
  
  // Core state - these are the primary physics state variables
  public velocity = new THREE.Vector3();
  public acceleration = new THREE.Vector3();
  
  // Player capsule dimensions - key for collision
  public height = 1.8;    // Full standing height
  public radius = 0.3;    // Capsule radius
  private standingHeight = 1.8;
  private currentHeight = 1.8; // May be reduced during slide
  
  // Movement state
  private isSprinting = false;
  private isSliding = false;
  private isWallRunning = false;
  private isVaulting = false;
  private isGrounded = false;
  private wasGroundedLastFrame = false;
  
  // Parkour timing state
  private jumpBufferTimeRemaining = 0;
  private coyoteTimeRemaining = 0;
  private wallRunTimer = 0;
  private vaultTimer = 0;
  private landingRecoveryTimer = 0;
  
  // Movement inputs (set by controller each frame)
  private inputForward = 0;
  private inputRight = 0;
  private inputSprint = false;
  private inputJump = false;
  private inputSlide = false;
  private inputVault = false;
  
  // Collision detection results (set by controller/level each frame)
  private collisionForward = false;
  private collisionBackward = false;
  private collisionLeft = false;
  private collisionRight = false;
  private collisionCanJump = false;
  private collisionLedgeAvailable: THREE.Vector3 | null = null;
  private collisionWallNormal: THREE.Vector3 | null = null;
  
  /** Create a new player physics instance */
  constructor(config: PlayerPhysicsConfig = DEFAULT_PLAYER_PHYSICS_CONFIG) {
    this.config = config;
  }
  
  /** Reset all state for a new run/checkpoint */
  public reset(): void {
    this.velocity.set(0, 0, 0);
    this.acceleration.set(0, 0, 0);
    
    this.isSprinting = false;
    this.isSliding = false;
    this.isWallRunning = false;
    this.isVaulting = false;
    this.isGrounded = false;
    this.wasGroundedLastFrame = false;
    
    this.jumpBufferTimeRemaining = 0;
    this.coyoteTimeRemaining = 0;
    this.wallRunTimer = 0;
    this.vaultTimer = 0;
    this.landingRecoveryTimer = 0;
    
    this.inputForward = 0;
    this.inputRight = 0;
    this.inputSprint = false;
    this.inputJump = false;
    this.inputSlide = false;
    this.inputVault = false;
    
    this.collisionForward = false;
    this.collisionBackward = false;
    this.collisionLeft = false;
    this.collisionRight = false;
    this.collisionCanJump = false;
    this.collisionLedgeAvailable = null;
    this.collisionWallNormal = null;
  }
  
  /** Main update step - called each frame */
  public update(delta: number): void {
    // Update timers first
    this.updateTimers(delta);
    
    // If vaulting, handle vault and return early
    if (this.isVaulting) {
      this.updateVault(delta);
      return;
    }
    
    // Determine if we're on ground vs in air
    const wasJustGrounded = this.wasGroundedLastFrame && !this.isGrounded;
    
    if (this.isGrounded) {
      this.updateGrounded(delta);
    } else {
      this.updateAirborne(delta);
    }
    
    // Track ground state transition
    this.wasGroundedLastFrame = this.isGrounded;
    
    // Apply gravity (unless wall running with reduced gravity)
    this.applyGravity(delta);
    
    // Integrate position with collision
    this.integrateWithCollision(delta);
  }
  
  /** Set input values from the controller */
  public setInput(
    forward: number,      // -1 to 1, positive = forward
    right: number,        // -1 to 1, positive = right
    sprint: boolean,
    jump: boolean,
    slide: boolean,
    vault: boolean
  ): void {
    this.inputForward = forward;
    this.inputRight = right;
    this.inputSprint = sprint;
    this.inputJump = jump;
    this.inputSlide = slide;
    this.inputVault = vault;
  }
  
  /** Set collision results from the world */
  public setCollision(
    forward: boolean,     // Can move forward
    backward: boolean,    // Can move backward
    left: boolean,        // Can move left
    right: boolean,       // Can move right
    canJump: boolean,
    ledgeAvailable: THREE.Vector3 | null,
    wallNormal: THREE.Vector3 | null
  ): void {
    this.collisionForward = forward;
    this.collisionBackward = backward;
    this.collisionLeft = left;
    this.collisionRight = right;
    this.collisionCanJump = canJump;
    this.collisionLedgeAvailable = ledgeAvailable;
    this.collisionWallNormal = wallNormal;
  }
  
  /** Set grounded state - called by collision system */
  public setGrounded(grounded: boolean): void {
    this.isGrounded = grounded;
    
    if (grounded) {
      this.landed();
    }
  }
  
  /** Set wall running state */
  public setWallRunning(running: boolean): void {
    this.isWallRunning = running;
    if (running) {
      this.wallRunTimer = this.config.wallRunMaxDuration;
    } else {
      this.wallRunTimer = 0;
    }
  }
  
  /** Set vaulting state */
  public setVaulting(vaulting: boolean): void {
    this.isVaulting = vaulting;
    if (vaulting) {
      this.vaultTimer = this.config.vaultDuration;
    }
  }
  
  /** Set sliding state */
  public setSliding(sliding: boolean): void {
    this.isSliding = sliding;
    if (sliding) {
      this.currentHeight = this.config.slideHeight;
    } else {
      // Will return to standing when enough headroom
      this.checkReturnToStanding();
    }
  }
  
  /** Request a jump (call when jump button pressed) */
  public requestJump(): void {
    // Jump buffering - allow jump input even when not able to jump immediately
    if (this.jumpBufferTimeRemaining > 0) {
      // Buffer already active, will be processed in update
    }
    
    // Set jump buffer timer
    if (this.isGrounded || this.coyoteTimeRemaining > 0) {
      this.jumpBufferTimeRemaining = this.config.jumpBufferTime;
    }
  }
  
  /** Set coyote time remaining (call when leaving ground) */
  public setCoyoteTimeRemaining(time: number): void {
    this.coyoteTimeRemaining = time;
  }
  
  /** Get current movement state for UI/animations */
  public getState(): MovementState {
    if (this.isVaulting) return MovementState.VAULTING;
    if (this.isWallRunning) return MovementState.WALL_RUNNING;
    if (this.isSliding) return MovementState.SLIDING;
    if (this.isGrounded) {
      if (this.inputSprint && Math.abs(this.velocity.x) > 2 && Math.abs(this.velocity.z) > 2) {
        return MovementState.SPRINTING;
      }
      return MovementState.WALKING;
    }
    return MovementState.AIRBORNE;
  }
  
  /** Get current height (for capsule collision) */
  public getHeight(): number {
    return this.currentHeight;
  }
  
  /** Get whether player can jump now */
  public canJumpNow(): boolean {
    return this.isGrounded && this.jumpBufferTimeRemaining > 0;
  }
  
  /** Get whether sliding */
  public isCurrentlySliding(): boolean {
    return this.isSliding;
  }
  
  /** Get whether wall running */
  public isCurrentlyWallRunning(): boolean {
    return this.isWallRunning;
  }
  
  /** Get vertical velocity */
  public getVerticalVelocity(): number {
    return this.velocity.y;
  }
  
  // --- Internal update methods ---
  
  private updateTimers(delta: number): void {
    // Countdown jump buffer
    if (this.jumpBufferTimeRemaining > 0) {
      this.jumpBufferTimeRemaining = Math.max(0, this.jumpBufferTimeRemaining - delta);
    }
    
    // Countdown coyote time
    if (this.coyoteTimeRemaining > 0) {
      this.coyoteTimeRemaining = Math.max(0, this.coyoteTimeRemaining - delta);
    }
    
    // Countdown wall run timer
    if (this.wallRunTimer > 0) {
      this.wallRunTimer -= delta;
      if (this.wallRunTimer <= 0) {
        this.exitWallRunEnd();
      }
    }
    
    // Countdown vault timer
    if (this.vaultTimer > 0) {
      this.vaultTimer -= delta;
      if (this.vaultTimer <= 0) {
        this.exitVault();
      }
    }
    
    // Countdown landing recovery
    if (this.landingRecoveryTimer > 0) {
      this.landingRecoveryTimer -= delta;
      if (this.landingRecoveryTimer <= 0) {
        this.landingRecoveryTimer = 0;
      }
    }
  }
  
  private updateGrounded(delta: number): void {
    // Reset wall run timer when hitting ground
    if (this.isWallRunning) {
      this.exitWallRunEnd();
    }
    
    // Handle sprinting
    if (this.inputSprint && this.canSprint()) {
      this.isSprinting = true;
    } else if (!this.inputSprint) {
      this.isSprinting = false;
    }
    
    // Handle sliding input
    if (this.inputSlide && !this.isSliding && this.canSlide()) {
      this.setSliding(true);
    }
    
    // Handle vaulting input
    if (this.inputVault && this.canVault()) {
      this.setVaulting(true);
    }
    
    // Handle jumping
    if (this.inputJump && this.canJumpNow()) {
      this.velocity.y = this.config.jumpVelocity;
      this.jumpBufferTimeRemaining = 0; // Consume buffer
      this.coyoteTimeRemaining = 0; // Consume coyote
      this.isGrounded = false; // Will be properly set by collision system
    }
    
    // Apply movement input while grounded
    this.applyGroundMovement(delta);
    
    // Check if we should exit slide (if we've gained height)
    if (this.isSliding && this.velocity.y > 0.1) {
      // Player is moving upward while sliding - check if there's headroom
      if (this.willFitStanding()) {
        this.setSliding(false);
      }
    }
  }
  
  private updateAirborne(delta: number): void {
    // Air control - only affect horizontal movement, preserve some momentum
    this.applyAirMovement(delta);
    
    // Check for ledge grab
    this.checkLedgeGrab(delta);
    
    // Check for wall run setup
    this.checkWallRunSetup(delta);
  }
  
  private updateVault(delta: number): void {
    this.vaultTimer -= delta;
    
    // During vault, preserve forward momentum
    // The vault animation is handled by the controller/renderer
    
    // Check if vault is complete
    if (this.vaultTimer <= 0) {
      this.exitVault();
    }
  }
  
  private applyGravity(delta: number): void {
    // Wall running has reduced gravity
    const gravityScale = this.isWallRunning ? this.config.wallRunGravityScale : 1.0;
    const gravity = -9.81 * gravityScale * delta;
    
    // Don't push through floor
    if (this.isGrounded && this.velocity.y < 0) {
      this.velocity.y = 0;
    } else {
      this.velocity.y += gravity;
    }
    
    // Check for hard landing impact
    if (!this.isGrounded && this.wasGroundedLastFrame && this.velocity.y < -this.config.impactThreshold) {
      // Player fell from height - start landing recovery after next ground contact
      // The recovery will be triggered when isGrounded is set
    }
  }
  
  private applyGroundMovement(delta: number): void {
    // Calculate movement direction
    const speed = this.isSprinting ? this.config.sprintSpeed : this.config.walkSpeed;
    const accel = this.isSprinting ? this.config.acceleration * 1.2 : this.config.acceleration;
    
    // Calculate desired velocity direction
    const moveAngle = Math.atan2(this.inputRight, this.inputForward);
    const desiredX = Math.cos(moveAngle) * speed;
    const desiredZ = Math.sin(moveAngle) * speed;
    
    // Smooth acceleration toward desired velocity
    this.acceleration.x = (desiredX - this.velocity.x) * accel * delta;
    this.acceleration.z = (desiredZ - this.velocity.z) * accel * delta;
    
    // Apply acceleration
    this.velocity.x += this.acceleration.x * delta;
    this.velocity.z += this.acceleration.z * delta;
    
    // Apply friction/deceleration when no input
    const inputMag = Math.abs(this.inputForward) + Math.abs(this.inputRight);
    if (inputMag < 0.1) {
      // No input - decelerate
      const friction = this.isSprinting ? this.config.deceleration * 1.5 : this.config.deceleration;
      this.velocity.x = this.velocity.x * (1 - friction * delta);
      this.velocity.z = this.velocity.z * (1 - friction * delta);
      
      // Stop when very slow
      if (Math.abs(this.velocity.x) < 0.1) this.velocity.x = 0;
      if (Math.abs(this.velocity.z) < 0.1) this.velocity.z = 0;
    }
  }
  
  private applyAirMovement(delta: number): void {
    // Limited air control - only 30% of ground acceleration
    const airFactor = 0.3;
    const speed = this.isSprinting ? this.config.sprintSpeed * airFactor : this.config.walkSpeed * airFactor;
    const accel = this.config.acceleration * airFactor;
    
    // Calculate desired direction based on input
    const moveAngle = Math.atan2(this.inputRight, this.inputForward);
    const desiredX = Math.cos(moveAngle) * speed;
    const desiredZ = Math.sin(moveAngle) * speed;
    
    // Apply acceleration toward desired direction
    this.velocity.x = this.velocity.x + (desiredX - this.velocity.x) * accel * delta;
    this.velocity.z = this.velocity.z + (desiredZ - this.velocity.z) * accel * delta;
    
    // Air friction - slows down over time
    const airFriction = 0.1;
    this.velocity.x = this.velocity.x * (1 - airFriction * delta);
    this.velocity.z = this.velocity.z * (1 - airFriction * delta);
  }
  
  private integrateWithCollision(delta: number): void {
    // Simple position integration with axis-aligned collision
    // Move X first, resolve, then move Z
    
    const moveX = this.velocity.x * delta;
    const moveZ = this.velocity.z * delta;
    
    // Store original position for fallback
    const originalY = this.velocity.y;
    
    // --- Move X axis ---
    if (moveX !== 0) {
      const direction = Math.sign(moveX);
      const step = direction * Math.abs(moveX);
      
      // Check if we can move in X direction
      if (direction > 0 ? this.collisionForward : this.collisionBackward) {
        // Can move - apply movement
        this.velocity.x = 0; // Clear velocity after moving
      } else {
        // Can't move into wall - bleed off X velocity
        this.velocity.x = 0;
      }
    }
    
    // --- Move Z axis ---
    if (moveZ !== 0) {
      const direction = Math.sign(moveZ);
      const step = direction * Math.abs(moveZ);
      
      // Check if we can move in Z direction
      if (direction > 0 ? this.collisionRight : this.collisionLeft) {
        // Can move - apply movement
        this.velocity.z = 0;
      } else {
        // Can't move into wall - bleed off Z velocity
        this.velocity.z = 0;
      }
    }
    
    // Apply Y velocity (gravity)
    // The actual Y position correction is handled by the controller setting the y position
    // based on collision results
  }
  
  /** Check if player can sprint */
  private canSprint(): boolean {
    return this.isGrounded && !this.isSliding && !this.isWallRunning && !this.isVaulting;
  }
  
  /** Check if player can slide */
  private canSlide(): boolean {
    return this.isGrounded && !this.isSprinting && !this.isWallRunning && !this.isVaulting && this.velocity.y === 0;
  }
  
  /** Check if player can vault */
  private canVault(): boolean {
    return this.isGrounded && !this.isSliding && !this.isWallRunning && this.config.vaultObstacleHeight > 0;
  }
  
  /** Check if player will fit back to standing height */
  private willFitStanding(): boolean {
    // Simple check - if we're sliding and there's headroom above
    // In a full implementation, this would raycast up from the player
    return true; // Placeholder - always allow returning to standing in prototype
  }
  
  /** Exit vaulting state and return to grounded */
  private exitVault(): void {
    this.isVaulting = false;
    this.vaultTimer = 0;
    // Player is now standing on top of the obstacle, grounded
    this.isGrounded = true;
    this.velocity.y = 0;
  }
  
  /** Exit wall running state */
  private exitWallRunEnd(): void {
    this.isWallRunning = false;
    this.wallRunTimer = 0;
    // Return to normal gravity
  }
  
  /** Player just landed - reset state */
  private landed(): void {
    // Reset velocity vertical
    this.velocity.y = Math.max(0, this.velocity.y);
    
    // End landing recovery timer
    this.landingRecoveryTimer = 0;
  }
  
  /** Check for ledge grab opportunity */
  private checkLedgeGrab(delta: number): void {
    if (this.isGrounded || this.isWallRunning) return;
    if (this.collisionLedgeAvailable === null) return;
    
    // Simple ledge grab: if player is below a ledge and moving toward it
    const horizontalSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    if (horizontalSpeed < 3.0) return; // Too slow to grab
    
    // Check if player is close enough to ledge edge
    const toLedge = this.collisionLedgeAvailable.clone().sub(this.getPlayerPosition());
    const distance = toLedge.length();
    
    // If within grab distance and player is below the ledge
    if (distance < 1.0 && this.velocity.y < 0) {
      // Grab the ledge - stop falling
      this.velocity.y = 0;
      this.isGrounded = true; // Treated as grounded on ledge
    }
  }
  
  /** Check for wall run setup */
  private checkWallRunSetup(delta: number): void {
    if (this.isWallRunning) return;
    if (this.isGrounded) return;
    
    const horizontalSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    if (horizontalSpeed < this.config.wallRunMinSpeed) return;
    
    // Use collision wall normal if available
    if (this.collisionWallNormal) {
      // Wall running setup - enter wall run state
      this.enterWallRun();
    } else {
      // No wall detected yet - could raycast to find one
      // For prototype, just check if speed is high enough
      if (this.wallRunTimer <= 0) {
        this.wallRunTimer = 0.1; // Small delay before attempting
      }
    }
  }
  
  /** Enter wall running state */
  private enterWallRun(): void {
    this.isWallRunning = true;
    this.wallRunTimer = this.config.wallRunMaxDuration;
    // Gravity is already reduced via gravityScale in applyGravity
  }
  
  /** Player jumps off wall */
  public exitWallRun(): void {
    this.isWallRunning = false;
    this.wallRunTimer = 0;
  }
  
  /** Get player position for ledge checks */
  private getPlayerPosition(): THREE.Vector3 {
    // This would be provided by the controller in a full implementation
    return new THREE.Vector3(0, 1.8, 0);
  }
  
  /** Check if player can return to standing from slide */
  private checkReturnToStanding(): void {
    // In a full implementation, raycast up to check for headroom
    // For prototype, assume always possible when not constrained
    // The controller will handle the transition
  }
  
  /** Get current physics state for debugging */
  public getDebugInfo(): any {
    return {
      velocity: this.velocity.clone(),
      isGrounded: this.isGrounded,
      state: this.getState(),
      height: this.currentHeight,
      jumpBuffer: this.jumpBufferTimeRemaining,
      coyoteTime: this.coyoteTimeRemaining,
      wallRunTimer: this.wallRunTimer > 0 ? this.wallRunTimer.toFixed(2) : 0
    };
  }
}