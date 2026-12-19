import * as THREE from 'three';
import { ColliderBox, CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem, VaultCandidate } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { MovementTelemetry, PLAYER_CONSTANTS, PlayerInputState } from './PlayerPhysics';

export interface PlayerSoundCallbacks {
  onJump?: () => void;
  onLand?: (strength: number) => void;
  onFootstep?: (sprinting: boolean) => void;
  onSlideStart?: () => void;
  onVault?: () => void;
  onWallRunStart?: () => void;
}

export class PlayerController {
  public readonly position = new THREE.Vector3();
  public readonly velocity = new THREE.Vector3();
  public readonly cameraRig: FirstPersonCamera;
  public yaw = 0;
  public pitch = 0;

  private readonly parkour = new ParkourSystem();
  private readonly sound: PlayerSoundCallbacks;

  private grounded = false;
  private wasGrounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private stepPhase = 0;
  private lastStepIndex = 0;

  private sliding = false;
  private slideCooldown = 0;

  private wallRunning = false;
  private wallRunSide: -1 | 0 | 1 = 0;
  private wallRunTimer = 0;
  private wallRunCooldown = 0;
  private wallRunNormal = new THREE.Vector3();
  private wallRunTangent = new THREE.Vector3();
  private lastWallBox: ColliderBox | null = null;

  private vaulting = false;
  private mantling = false;
  private actionTimer = 0;
  private actionDuration = 0.25;
  private actionStart = new THREE.Vector3();
  private actionTarget = new THREE.Vector3();
  private currentVaultCandidate: VaultCandidate | null = null;

  public telemetry: MovementTelemetry = {
    speed: 0,
    grounded: true,
    sprinting: false,
    sliding: false,
    wallRunning: false,
    wallRunSide: 0,
    vaulting: false,
    mantling: false,
    canVault: false,
    canWallRun: false,
    strafing: 0,
    landingImpact: 0,
    stepPhase: 0,
  };

  constructor(aspect: number, sound: PlayerSoundCallbacks = {}) {
    this.cameraRig = new FirstPersonCamera(aspect);
    this.sound = sound;
  }

  public reset(spawnPos: THREE.Vector3, spawnYaw = 0): void {
    this.position.copy(spawnPos);
    this.velocity.set(0, 0, 0);
    this.yaw = spawnYaw;
    this.pitch = 0;
    this.grounded = false;
    this.wasGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.sliding = false;
    this.slideCooldown = 0;
    this.wallRunning = false;
    this.wallRunSide = 0;
    this.wallRunTimer = 0;
    this.wallRunCooldown = 0;
    this.lastWallBox = null;
    this.vaulting = false;
    this.mantling = false;
    this.actionTimer = 0;
    this.stepPhase = 0;
    this.lastStepIndex = 0;
  }

  public applyLook(dx: number, dy: number, sensitivity: number): void {
    const scale = 0.0022 * sensitivity;
    this.yaw -= dx * scale;
    this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - dy * scale));
  }

  public step(
    dt: number,
    input: PlayerInputState,
    world: CollisionWorld,
    reduceMotion: boolean
  ): void {
    this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);

    if (input.jumpPressed) {
      this.jumpBufferTimer = PLAYER_CONSTANTS.JUMP_BUFFER_TIME;
    }

    // Active vault / mantle interpolation
    if (this.vaulting || this.mantling) {
      this.actionTimer += dt;
      const t = Math.min(1, this.actionTimer / this.actionDuration);
      const eased = 1 - Math.pow(1 - t, 3);
      this.position.lerpVectors(this.actionStart, this.actionTarget, eased);
      // Slight upward arc
      this.position.y += Math.sin(t * Math.PI) * (this.vaulting ? 0.35 : 0.2);

      if (t >= 1) {
        const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const outSpeed = this.vaulting ? PLAYER_CONSTANTS.SPRINT_SPEED * 0.95 : PLAYER_CONSTANTS.WALK_SPEED * 0.85;
        this.velocity.copy(forward.multiplyScalar(outSpeed));
        this.velocity.y = 0;
        this.vaulting = false;
        this.mantling = false;
      }

      this.updateTelemetry(input, false, false);
      this.cameraRig.update(this.position, this.yaw, this.pitch, this.telemetry, reduceMotion, dt);
      return;
    }

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wishDir = new THREE.Vector3()
      .addScaledVector(forward, input.forward)
      .addScaledVector(right, input.right);
    if (wishDir.lengthSq() > 0.001) wishDir.normalize();

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const wantsSprint = input.sprint && input.forward > 0 && !this.sliding;

    // Detect vault candidate for HUD hint & trigger
    this.currentVaultCandidate = this.parkour.detectVault(this.position, this.yaw, world);
    if (input.vaultPressed && this.currentVaultCandidate && !this.sliding) {
      this.startVault(this.currentVaultCandidate);
      this.updateTelemetry(input, true, false);
      this.cameraRig.update(this.position, this.yaw, this.pitch, this.telemetry, reduceMotion, dt);
      return;
    }

    // Slide start / update
    if (input.slidePressed && this.grounded && !this.sliding && this.slideCooldown <= 0 && horizSpeed > 3.5) {
      this.sliding = true;
      const slideDir = horizSpeed > 0.5
        ? new THREE.Vector3(this.velocity.x / horizSpeed, 0, this.velocity.z / horizSpeed)
        : forward.clone();
      const boost = Math.max(horizSpeed, PLAYER_CONSTANTS.SLIDE_BOOST);
      this.velocity.x = slideDir.x * boost;
      this.velocity.z = slideDir.z * boost;
      this.sound.onSlideStart?.();
    } else if (this.sliding) {
      const canStand = world.canStandUp(this.position, PLAYER_CONSTANTS.RADIUS, PLAYER_CONSTANTS.STAND_HEIGHT);
      if ((!input.slideHeld || horizSpeed < PLAYER_CONSTANTS.SLIDE_MIN_SPEED) && canStand) {
        this.sliding = false;
        this.slideCooldown = PLAYER_CONSTANTS.SLIDE_COOLDOWN;
      }
    }

    // Wall-run detection & update
    let canWallRun = false;
    if (!this.grounded && !this.sliding && this.wallRunCooldown <= 0) {
      const candidate = this.parkour.detectWallRun(this.position, this.yaw, world, this.lastWallBox);
      canWallRun = candidate !== null;

      if (this.wallRunning) {
        this.wallRunTimer += dt;
        if (!candidate || this.wallRunTimer >= PLAYER_CONSTANTS.WALLRUN_MAX_TIME || input.forward <= 0) {
          this.stopWallRun();
        } else {
          this.wallRunNormal.copy(candidate.normal);
          this.wallRunTangent.copy(candidate.tangent);
          this.wallRunSide = candidate.side;
          const speed = Math.max(horizSpeed, PLAYER_CONSTANTS.WALLRUN_SPEED_FLOOR);
          this.velocity.x = this.wallRunTangent.x * speed;
          this.velocity.z = this.wallRunTangent.z * speed;
          this.velocity.y -= PLAYER_CONSTANTS.WALLRUN_GRAVITY * dt;
          this.velocity.y = Math.max(this.velocity.y, -2.5);
        }
      } else if (candidate && horizSpeed >= PLAYER_CONSTANTS.WALLRUN_MIN_SPEED && input.forward > 0) {
        this.wallRunning = true;
        this.wallRunTimer = 0;
        this.wallRunSide = candidate.side;
        this.wallRunNormal.copy(candidate.normal);
        this.wallRunTangent.copy(candidate.tangent);
        this.lastWallBox = candidate.box;
        this.velocity.y = Math.max(this.velocity.y * 0.35, 1.8);
        this.sound.onWallRunStart?.();
      }
    } else if (this.wallRunning) {
      this.stopWallRun();
    }

    // Standard horizontal movement (when not wall-running)
    if (!this.wallRunning) {
      if (this.sliding) {
        const speed = Math.hypot(this.velocity.x, this.velocity.z);
        const drop = PLAYER_CONSTANTS.SLIDE_FRICTION * dt;
        const nextSpeed = Math.max(0, speed - drop);
        if (speed > 0.001) {
          this.velocity.x = (this.velocity.x / speed) * nextSpeed;
          this.velocity.z = (this.velocity.z / speed) * nextSpeed;
        }
      } else if (this.grounded) {
        const targetSpeed = wantsSprint ? PLAYER_CONSTANTS.SPRINT_SPEED : PLAYER_CONSTANTS.WALK_SPEED;
        const targetVx = wishDir.x * targetSpeed;
        const targetVz = wishDir.z * targetSpeed;
        const accel = wishDir.lengthSq() > 0.01 ? PLAYER_CONSTANTS.GROUND_ACCEL : PLAYER_CONSTANTS.GROUND_DECEL;
        this.velocity.x = this.moveToward(this.velocity.x, targetVx, accel * dt);
        this.velocity.z = this.moveToward(this.velocity.z, targetVz, accel * dt);
      } else {
        // Air steering while preserving momentum
        this.velocity.x += wishDir.x * PLAYER_CONSTANTS.AIR_ACCEL * dt;
        this.velocity.z += wishDir.z * PLAYER_CONSTANTS.AIR_ACCEL * dt;
        const newSpeed = Math.hypot(this.velocity.x, this.velocity.z);
        const maxAirSpeed = Math.max(horizSpeed, PLAYER_CONSTANTS.SPRINT_SPEED * PLAYER_CONSTANTS.AIR_MAX_STEER * 0.85);
        if (newSpeed > maxAirSpeed) {
          this.velocity.x = (this.velocity.x / newSpeed) * maxAirSpeed;
          this.velocity.z = (this.velocity.z / newSpeed) * maxAirSpeed;
        }
      }

      // Gravity
      this.velocity.y -= PLAYER_CONSTANTS.GRAVITY * dt;
    }

    // Jumping (normal, coyote, slide-jump, wall-jump)
    if (this.jumpBufferTimer > 0) {
      if (this.wallRunning) {
        this.velocity.x =
          this.wallRunNormal.x * PLAYER_CONSTANTS.WALLRUN_JUMP_OUT +
          this.wallRunTangent.x * PLAYER_CONSTANTS.WALLRUN_JUMP_FORWARD;
        this.velocity.z =
          this.wallRunNormal.z * PLAYER_CONSTANTS.WALLRUN_JUMP_OUT +
          this.wallRunTangent.z * PLAYER_CONSTANTS.WALLRUN_JUMP_FORWARD;
        this.velocity.y = PLAYER_CONSTANTS.WALLRUN_JUMP_UP;
        this.stopWallRun();
        this.jumpBufferTimer = 0;
        this.sound.onJump?.();
      } else if (this.coyoteTimer > 0) {
        const canStand = !this.sliding || world.canStandUp(this.position, PLAYER_CONSTANTS.RADIUS, PLAYER_CONSTANTS.STAND_HEIGHT);
        if (canStand) {
          this.velocity.y = PLAYER_CONSTANTS.JUMP_VELOCITY;
          if (this.sliding) {
            this.sliding = false;
            this.slideCooldown = PLAYER_CONSTANTS.SLIDE_COOLDOWN;
          }
          this.grounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.sound.onJump?.();
        }
      }
    }

    // Variable jump height
    if (!input.jumpHeld && this.velocity.y > 0 && !this.wallRunning) {
      this.velocity.y *= Math.pow(PLAYER_CONSTANTS.JUMP_CUT_MULTIPLIER, dt * 8);
    }

    // Collide & move
    const prevVelY = this.velocity.y;
    const height = this.sliding ? PLAYER_CONSTANTS.SLIDE_HEIGHT : PLAYER_CONSTANTS.STAND_HEIGHT;
    const res = world.moveAndCollide(this.position, this.velocity, PLAYER_CONSTANTS.RADIUS, height, dt);

    this.wasGrounded = this.grounded;
    this.grounded = res.grounded;

    if (this.grounded) {
      this.coyoteTimer = PLAYER_CONSTANTS.COYOTE_TIME;
      this.lastWallBox = null;
      if (this.wallRunning) this.stopWallRun();
    }

    // Landing impact
    let landingImpact = 0;
    if (this.grounded && !this.wasGrounded && prevVelY < -3.5) {
      landingImpact = Math.min(1, Math.abs(prevVelY) / 18);
      this.cameraRig.triggerLanding(landingImpact);
      this.sound.onLand?.(landingImpact);
    }

    // Auto ledge mantle when airborne and facing a ledge
    if (!this.grounded && !this.wallRunning && !this.sliding && input.forward > 0) {
      const mantle = this.parkour.detectLedgeMantle(this.position, this.yaw, this.velocity.y, world);
      if (mantle && (res.hitWallX || res.hitWallZ || input.jumpHeld)) {
        this.startMantle(mantle);
      }
    }

    // Footstep rhythm
    const curSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this.grounded && !this.sliding && curSpeed > 1.5) {
      this.stepPhase += dt * curSpeed * 0.95;
      const stepIndex = Math.floor(this.stepPhase / Math.PI);
      if (stepIndex > this.lastStepIndex) {
        this.lastStepIndex = stepIndex;
        this.sound.onFootstep?.(wantsSprint);
      }
    }

    this.telemetry.landingImpact = landingImpact;
    this.updateTelemetry(input, this.currentVaultCandidate !== null, canWallRun);
    this.cameraRig.update(this.position, this.yaw, this.pitch, this.telemetry, reduceMotion, dt);
  }

  private startVault(candidate: VaultCandidate): void {
    this.vaulting = true;
    this.mantling = false;
    this.actionTimer = 0;
    this.actionDuration = PLAYER_CONSTANTS.VAULT_DURATION;
    this.actionStart.copy(this.position);
    this.actionTarget.copy(candidate.targetPos);
    this.cameraRig.triggerVault();
    this.sound.onVault?.();
  }

  private startMantle(candidate: VaultCandidate): void {
    this.mantling = true;
    this.vaulting = false;
    this.actionTimer = 0;
    this.actionDuration = PLAYER_CONSTANTS.MANTLE_DURATION;
    this.actionStart.copy(this.position);
    this.actionTarget.copy(candidate.targetPos);
    this.cameraRig.triggerVault();
    this.sound.onVault?.();
  }

  private stopWallRun(): void {
    this.wallRunning = false;
    this.wallRunSide = 0;
    this.wallRunTimer = 0;
    this.wallRunCooldown = PLAYER_CONSTANTS.WALLRUN_COOLDOWN;
  }

  private moveToward(current: number, target: number, maxDelta: number): number {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }

  private updateTelemetry(input: PlayerInputState, canVault: boolean, canWallRun: boolean): void {
    this.telemetry.speed = Math.hypot(this.velocity.x, this.velocity.z);
    this.telemetry.grounded = this.grounded;
    this.telemetry.sprinting = input.sprint && input.forward > 0 && !this.sliding;
    this.telemetry.sliding = this.sliding;
    this.telemetry.wallRunning = this.wallRunning;
    this.telemetry.wallRunSide = this.wallRunSide;
    this.telemetry.vaulting = this.vaulting;
    this.telemetry.mantling = this.mantling;
    this.telemetry.canVault = canVault;
    this.telemetry.canWallRun = canWallRun;
    this.telemetry.strafing = input.right;
    this.telemetry.stepPhase = this.stepPhase;
  }
}
