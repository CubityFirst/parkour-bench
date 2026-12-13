import * as THREE from 'three';
import { GameSettings, ParkourAction, PlayerTelemetry } from '../game/GameState';
import { CollisionWorld, RampVolume } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourCallbacks, ParkourSystem } from './ParkourSystem';
import { PHYSICS, PlayerPhysics } from './PlayerPhysics';

export interface PlayerAudioEvents extends ParkourCallbacks {
  onFootstep?: (speed: number, isWallRun: boolean) => void;
  onJump?: (isRampBoost: boolean) => void;
  onLand?: (fallSpeed: number) => void;
}

/**
 * First-person parkour controller uniting keyboard/mouse input, fixed-timestep
 * physics, parkour mechanics, and procedural camera response.
 */
export class PlayerController {
  public readonly physics = new PlayerPhysics();
  public readonly parkour = new ParkourSystem();
  public readonly fpCamera: FirstPersonCamera;

  private readonly world: CollisionWorld;
  private readonly events: PlayerAudioEvents;

  // Input states
  private readonly keys = new Set<string>();
  private jumpQueued = false;
  private slideQueued = false;
  private vaultQueued = false;
  private restartQueued = false;
  private inputEnabled = false;

  // Tracked state for footsteps & landing
  private footstepDistance = 0;
  private activeRamp: RampVolume | null = null;
  private lastVerticalVel = 0;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onMouseMoveBound: (e: MouseEvent) => void;
  private readonly onBlurBound: () => void;

  constructor(
    camera: THREE.PerspectiveCamera,
    world: CollisionWorld,
    settings: GameSettings,
    events: PlayerAudioEvents = {}
  ) {
    this.world = world;
    this.fpCamera = new FirstPersonCamera(camera, settings);
    this.events = events;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onBlurBound = this.clearKeys.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    window.removeEventListener('blur', this.onBlurBound);
  }

  public setInputEnabled(enabled: boolean): void {
    this.inputEnabled = enabled;
    if (!enabled) {
      this.clearKeys();
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.fpCamera.updateSettings(settings);
  }

  public clearKeys(): void {
    this.keys.clear();
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    this.restartQueued = false;
  }

  public consumeCheckpointRestartRequest(): boolean {
    if (this.restartQueued) {
      this.restartQueued = false;
      return true;
    }
    return false;
  }

  public respawnAt(position: THREE.Vector3, yaw: number): void {
    this.physics.reset(position.x, position.y, position.z);
    this.parkour.reset();
    this.fpCamera.reset(yaw, 0);
    this.activeRamp = null;
    this.footstepDistance = 0;
    this.lastVerticalVel = 0;
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (!this.inputEnabled) return;

    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!this.keys.has(code)) {
      if (code === 'Space') this.jumpQueued = true;
      if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
        this.slideQueued = true;
      }
      if (code === 'KeyE') this.vaultQueued = true;
      if (code === 'KeyR') this.restartQueued = true;
    }
    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.inputEnabled) return;
    // Accept pointer lock mouse movement (and simulated pointerLockElement in headless tests)
    if (document.pointerLockElement) {
      this.fpCamera.applyMouseDelta(e.movementX, e.movementY);
    }
  }

  /**
   * Executes one deterministic fixed-timestep physics & parkour tick.
   */
  public fixedUpdate(dt: number): void {
    if (!this.inputEnabled) return;

    const forwardInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const rightInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const sprintHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const jumpHeld = this.keys.has('Space');
    const slideHeld =
      this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');

    const jumpJustPressed = this.jumpQueued;
    const slideJustPressed = this.slideQueued;
    const vaultJustPressed = this.vaultQueued;
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;

    const parkourCallbacks: ParkourCallbacks = {
      onSlideStart: () => this.events.onSlideStart?.(),
      onWallRunStart: (side) => this.events.onWallRunStart?.(side),
      onWallJump: () => {
        this.fpCamera.triggerJumpImpulse();
        this.events.onWallJump?.();
      },
      onVaultStart: () => {
        this.fpCamera.triggerVaultKick();
        this.events.onVaultStart?.();
      },
      onMantleStart: () => {
        this.fpCamera.triggerMantleKick();
        this.events.onMantleStart?.();
      },
      onZiplineStart: () => this.events.onZiplineStart?.(),
      onZiplineEnd: () => this.events.onZiplineEnd?.(),
    };

    // Tick cooldowns & input buffers
    this.parkour.tickTimers(dt, this.physics.grounded);
    if (jumpJustPressed) {
      this.physics.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    } else if (this.physics.jumpBufferTimer > 0) {
      this.physics.jumpBufferTimer = Math.max(0, this.physics.jumpBufferTimer - dt);
    }

    if (vaultJustPressed) {
      this.parkour.vaultBufferTimer = PHYSICS.VAULT_BUFFER_TIME;
    }

    // 1. Handle scripted parkour sequences (Vault / Mantle / Zipline)
    if (this.parkour.zipline) {
      this.parkour.updateZipline(this.physics, jumpJustPressed, dt, parkourCallbacks);
      this.physics.currentEyeHeight = PHYSICS.EYE_STAND;
      this.parkour.availableVault = null;
      this.parkour.availableZipline = false;
      return;
    }

    if (this.parkour.vault) {
      this.parkour.updateVault(this.physics, dt);
      this.physics.currentEyeHeight = PHYSICS.EYE_STAND;
      this.parkour.availableVault = null;
      this.parkour.availableZipline = false;
      return;
    }

    if (this.parkour.mantle) {
      this.parkour.updateMantle(this.physics, dt);
      this.physics.currentEyeHeight = PHYSICS.EYE_STAND;
      this.parkour.availableVault = null;
      this.parkour.availableZipline = false;
      return;
    }

    // 2. Scan for interactive contextual opportunities (Vault / Zipline)
    const lookX = -Math.sin(this.fpCamera.yaw);
    const lookZ = -Math.cos(this.fpCamera.yaw);

    this.parkour.availableVault = this.world.findVaultCandidate(this.physics.position, lookX, lookZ);
    const zipMatch = this.world.findZiplineCandidate(
      this.physics.position,
      this.physics.currentEyeHeight,
      this.parkour.lastZiplineId,
      this.parkour.ziplineCooldown,
      3.0
    );
    this.parkour.availableZipline = zipMatch !== null;

    // 3. Check Zipline attachment (auto-latch airborne OR explicit E press near tower/cable)
    if (zipMatch && (!this.physics.grounded || vaultJustPressed)) {
      if (this.parkour.tryStartZipline(this.physics, this.world, vaultJustPressed, parkourCallbacks)) {
        return;
      }
    }

    // 4. Check Vault activation (E button buffered)
    if (this.parkour.vaultBufferTimer > 0 && this.parkour.availableVault && !this.parkour.wallRun) {
      if (this.parkour.tryStartVault(this.physics, this.parkour.availableVault, parkourCallbacks)) {
        return;
      }
    }

    // 5. Update Coyote timer
    if (this.physics.grounded) {
      this.physics.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else if (this.physics.coyoteTimer > 0) {
      this.physics.coyoteTimer = Math.max(0, this.physics.coyoteTimer - dt);
    }

    const wish = this.physics.computeWishDir(this.fpCamera.yaw, forwardInput, rightInput);

    // 6. Slide / Crouch handling
    if (slideJustPressed && this.physics.grounded && !this.parkour.isSliding) {
      this.parkour.tryStartSlide(this.physics, this.fpCamera.yaw, parkourCallbacks);
    } else if (slideHeld && this.physics.grounded && !this.parkour.isSliding && !this.parkour.isCrouching) {
      // Allow landing straight into a slide if holding Ctrl/C!
      this.parkour.tryStartSlide(this.physics, this.fpCamera.yaw, parkourCallbacks);
    }

    if (this.parkour.isSliding || this.parkour.isCrouching) {
      this.parkour.updateSlide(this.physics, this.world, wish.x, wish.z, wish.mag, slideHeld, dt);
    }

    // 7. Wall Run handling
    if (this.parkour.wallRun) {
      const stillRunning = this.parkour.updateWallRun(
        this.physics,
        this.world,
        this.fpCamera.yaw,
        forwardInput,
        jumpJustPressed,
        dt,
        parkourCallbacks
      );
      if (stillRunning) {
        this.physics.jumpBufferTimer = 0;
      }
    } else if (!this.physics.grounded) {
      // Try starting a wall run when airborne beside a runnable wall
      this.parkour.tryStartWallRun(
        this.physics,
        this.world,
        this.fpCamera.yaw,
        forwardInput,
        parkourCallbacks
      );
    }

    // 8. Standard Ground / Air Acceleration & Gravity (when not wall-running)
    if (!this.parkour.wallRun) {
      // Check Jump execution (supports coyote time, jump buffer, slide-jump, and springboard ramp boost!)
      if (this.physics.jumpBufferTimer > 0 && this.physics.coyoteTimer > 0) {
        const canStand =
          !this.parkour.isSliding && !this.parkour.isCrouching
            ? true
            : this.parkour.canStandUp(this.physics, this.world);

        if (canStand) {
          const wasSliding = this.parkour.isSliding;
          this.parkour.isSliding = false;
          this.parkour.isCrouching = false;
          this.physics.currentHeight = PHYSICS.STAND_HEIGHT;

          let jumpVel: number = PHYSICS.JUMP_VELOCITY;
          let rampBoosted = false;

          if (this.activeRamp) {
            const rampProgress = this.world.getRampProgress(
              this.activeRamp,
              this.physics.position.x,
              this.physics.position.z
            );
            if (rampProgress > 0.35) {
              jumpVel += this.activeRamp.launchBoostY;
              const speed = this.physics.getHorizontalSpeed();
              if (speed > 1.0) {
                const boost = Math.min(
                  this.activeRamp.launchBoostForward,
                  Math.max(0, PHYSICS.MAX_FLOW_SPEED + 1.0 - speed)
                );
                this.physics.velocity.x += (this.physics.velocity.x / speed) * boost;
                this.physics.velocity.z += (this.physics.velocity.z / speed) * boost;
              }
              rampBoosted = true;
            }
          } else if (wasSliding) {
            // Preserve forward slide momentum on slide-jump
            const speed = this.physics.getHorizontalSpeed();
            if (speed > 1.0) {
              const boost = Math.min(
                PHYSICS.SLIDE_JUMP_BOOST_FORWARD,
                Math.max(0, PHYSICS.MAX_FLOW_SPEED - speed)
              );
              this.physics.velocity.x += (this.physics.velocity.x / speed) * boost;
              this.physics.velocity.z += (this.physics.velocity.z / speed) * boost;
            }
          }

          this.physics.velocity.y = jumpVel;
          this.physics.grounded = false;
          this.physics.coyoteTimer = 0;
          this.physics.jumpBufferTimer = 0;
          this.activeRamp = null;
          this.fpCamera.triggerJumpImpulse();
          this.events.onJump?.(rampBoosted);
        }
      }

      if (this.physics.grounded) {
        if (!this.parkour.isSliding && !this.parkour.isCrouching) {
          const isSprinting = sprintHeld && forwardInput > 0;
          this.physics.applyGroundMovement(wish.x, wish.z, wish.mag, isSprinting, dt);
        }
      } else {
        this.physics.applyAirMovement(wish.x, wish.z, wish.mag, dt);
        this.physics.applyGravity(jumpHeld, dt);
      }
    }

    // 9. Collision Resolution
    const wasGrounded = this.physics.grounded;
    this.lastVerticalVel = this.physics.velocity.y;
    const prevX = this.physics.position.x;
    const prevZ = this.physics.position.z;

    const col = this.world.moveAndResolve(
      this.physics.position,
      this.physics.velocity,
      this.physics.currentHeight,
      dt,
      wasGrounded
    );

    // Handle smooth ramp lip auto-launch when sprinting straight off a red springboard ramp!
    if (wasGrounded && this.activeRamp && !col.grounded && !col.activeRamp) {
      const rampSpeed = this.physics.getHorizontalSpeed();
      if (rampSpeed > 6.5 && this.physics.velocity.y <= 0.5) {
        this.physics.velocity.y = Math.max(this.physics.velocity.y, 4.2 + this.activeRamp.launchBoostY * 0.75);
      }
    }

    this.physics.grounded = col.grounded;
    this.activeRamp = col.activeRamp;

    if (col.grounded && this.parkour.wallRun) {
      this.parkour.endWallRun(false);
    }

    // Landing event
    if (!wasGrounded && col.grounded && this.lastVerticalVel < -3.2) {
      const fallSpeed = Math.abs(this.lastVerticalVel);
      this.fpCamera.triggerLandingImpact(fallSpeed);
      this.events.onLand?.(fallSpeed);
      this.footstepDistance = 0;
    }

    // 10. Ledge Recovery / Mantle check when airborne right against a rooftop edge
    if (!this.physics.grounded && !this.parkour.wallRun) {
      this.parkour.tryStartMantle(
        this.physics,
        this.world,
        this.fpCamera.yaw,
        forwardInput,
        jumpHeld || vaultJustPressed,
        parkourCallbacks
      );
    }

    // 11. Footstep cadence tracking
    const movedHoriz = Math.hypot(this.physics.position.x - prevX, this.physics.position.z - prevZ);
    if ((this.physics.grounded && !this.parkour.isSliding && !this.parkour.isCrouching) || this.parkour.wallRun) {
      const speed = this.physics.getHorizontalSpeed();
      if (speed > 1.2) {
        this.footstepDistance += movedHoriz;
        const stepStride = this.parkour.wallRun ? 1.55 : speed > 8.5 ? 2.15 : 1.75;
        if (this.footstepDistance >= stepStride) {
          this.footstepDistance -= stepStride;
          this.events.onFootstep?.(speed, Boolean(this.parkour.wallRun));
        }
      }
    }

    // 12. Target eye height
    this.physics.currentEyeHeight =
      this.parkour.isSliding || this.parkour.isCrouching ? PHYSICS.EYE_SLIDE : PHYSICS.EYE_STAND;
  }

  /**
   * Per-render-frame camera transform update (interpolated smoothly at display refresh rate).
   */
  public updateCamera(renderDt: number): void {
    const rightInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    this.fpCamera.update({
      position: this.physics.position,
      eyeHeight: this.physics.currentEyeHeight,
      horizontalSpeed: this.physics.getHorizontalSpeed(),
      strafeInput: this.inputEnabled ? rightInput : 0,
      grounded: this.physics.grounded,
      action: this.getCurrentAction(),
      wallSide: this.parkour.wallRun ? this.parkour.wallRun.side : 0,
      vaultProgress: this.parkour.getVaultProgress(),
      mantleProgress: this.parkour.getMantleProgress(),
      dt: renderDt,
    });
  }

  public getCurrentAction(): ParkourAction {
    if (this.parkour.zipline) return 'zipline';
    if (this.parkour.vault) return 'vault';
    if (this.parkour.mantle) return 'mantle';
    if (this.parkour.wallRun) return 'wallrun';
    if (this.parkour.isSliding || this.parkour.isCrouching) return 'slide';
    if (!this.physics.grounded) return 'air';
    const speed = this.physics.getHorizontalSpeed();
    if (speed > 7.8) return 'sprint';
    if (speed > 0.6) return 'run';
    return 'idle';
  }

  public getTelemetry(): PlayerTelemetry {
    return {
      x: this.physics.position.x,
      y: this.physics.position.y,
      z: this.physics.position.z,
      vx: this.physics.velocity.x,
      vy: this.physics.velocity.y,
      vz: this.physics.velocity.z,
      horizontalSpeed: this.physics.getHorizontalSpeed(),
      yaw: this.fpCamera.yaw,
      pitch: this.fpCamera.pitch,
      grounded: this.physics.grounded,
      action: this.getCurrentAction(),
      wallSide: this.parkour.wallRun ? this.parkour.wallRun.side : 0,
      canVault: this.parkour.availableVault !== null,
      canZipline: this.parkour.availableZipline,
      height: this.physics.currentHeight,
      eyeHeight: this.physics.currentEyeHeight,
    };
  }
}
