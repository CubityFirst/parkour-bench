import * as THREE from 'three';
import { CollisionWorld, SurfaceMaterial } from '../world/CollisionWorld';
import { ParkourAction, ParkourSystem, ActionPrompt } from './ParkourSystem';
import { MovementInput, PLAYER_CONSTANTS, PlayerPhysics } from './PlayerPhysics';

export interface PlayerAudioHooks {
  onFootstep?: (surface: SurfaceMaterial, sprinting: boolean, wallRun: boolean) => void;
  onJump?: (wallJump: boolean, rampBoost: boolean) => void;
  onLand?: (impact: number, surface: SurfaceMaterial) => void;
  onSlideStart?: () => void;
  onVault?: () => void;
  onMantle?: () => void;
  onZiplineStart?: () => void;
  onZiplineEnd?: () => void;
}

export class PlayerController {
  public readonly physics = new PlayerPhysics();
  public readonly parkour = new ParkourSystem();

  public yaw = 0;
  public pitch = 0;

  private keys = new Set<string>();
  private jumpPressedQueue = false;
  private slidePressedQueue = false;
  private interactPressedQueue = false;

  private strideAccum = 0;
  private wallStepAccum = 0;
  private mouseSensitivity = 1.0;
  private hooks: PlayerAudioHooks;

  public landingCameraImpulse = 0;
  public lastStrafeInput = 0;

  constructor(hooks: PlayerAudioHooks = {}) {
    this.hooks = hooks;
  }

  public setSensitivity(sens: number): void {
    this.mouseSensitivity = sens;
  }

  public handleKeyDown(code: string): void {
    if (!this.keys.has(code)) {
      if (code === 'Space') this.jumpPressedQueue = true;
      if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
        this.slidePressedQueue = true;
      }
      if (code === 'KeyE') this.interactPressedQueue = true;
    }
    this.keys.add(code);
  }

  public handleKeyUp(code: string): void {
    this.keys.delete(code);
  }

  public clearInput(): void {
    this.keys.clear();
    this.jumpPressedQueue = false;
    this.slidePressedQueue = false;
    this.interactPressedQueue = false;
  }

  public handleMouseMove(movementX: number, movementY: number): void {
    const scale = 0.0021 * this.mouseSensitivity;
    this.yaw -= movementX * scale;
    this.pitch -= movementY * scale;
    const maxPitch = Math.PI * 0.475;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
  }

  public spawn(position: THREE.Vector3, yawRad = 0): void {
    this.physics.reset(position);
    this.parkour.reset();
    this.yaw = yawRad;
    this.pitch = 0;
    this.strideAccum = 0;
    this.wallStepAccum = 0;
    this.landingCameraImpulse = 0;
    this.jumpPressedQueue = false;
    this.slidePressedQueue = false;
    this.interactPressedQueue = false;
  }

  public getInputSnapshot(): MovementInput {
    const fwd = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const right = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const jumpHeld = this.keys.has('Space');
    const slideHeld =
      this.keys.has('ControlLeft') ||
      this.keys.has('ControlRight') ||
      this.keys.has('KeyC');

    const snapshot: MovementInput = {
      forward: fwd,
      right,
      sprint,
      jumpHeld,
      jumpPressed: this.jumpPressedQueue,
      slideHeld,
      slidePressed: this.slidePressedQueue,
      interactPressed: this.interactPressedQueue,
    };

    this.jumpPressedQueue = false;
    this.slidePressedQueue = false;
    this.interactPressedQueue = false;
    return snapshot;
  }

  public stepFixed(dt: number, world: CollisionWorld, overrideInput?: MovementInput): void {
    const input = overrideInput ?? this.getInputSnapshot();
    this.lastStrafeInput = input.right;
    this.landingCameraImpulse = 0;

    // 1. Parkour system check / update
    const { handled, events: pEvents } = this.parkour.step(
      dt,
      this.yaw,
      input,
      this.physics,
      world,
    );

    if (pEvents.wallJumped) this.hooks.onJump?.(true, false);
    if (pEvents.vaultStarted) this.hooks.onVault?.();
    if (pEvents.mantleStarted) this.hooks.onMantle?.();
    if (pEvents.ziplineStarted) this.hooks.onZiplineStart?.();
    if (pEvents.ziplineEnded) this.hooks.onZiplineEnd?.();

    // Gently steer yaw toward zipline direction while riding
    if (this.parkour.action === 'zipline') {
      const targetYaw = this.parkour.getActiveZiplineHeading();
      if (targetYaw !== null) {
        const diff = Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw));
        this.yaw += diff * Math.min(1, dt * 3.0);
      }
    }

    // Wall run rhythmic footsteps
    if (this.parkour.action === 'wallrun') {
      this.wallStepAccum += dt;
      if (this.wallStepAccum >= 0.21) {
        this.wallStepAccum = 0;
        this.hooks.onFootstep?.('concrete', true, true);
      }
    } else {
      this.wallStepAccum = 0;
    }

    // 2. Standard physics update if parkour did not take ownership
    if (!handled) {
      const physEvents = this.physics.step(dt, this.yaw, input, world);
      if (physEvents.jumped) {
        this.hooks.onJump?.(false, physEvents.rampBoosted);
      }
      if (physEvents.landed) {
        this.landingCameraImpulse = physEvents.landingImpact;
        this.hooks.onLand?.(physEvents.landingImpact, this.physics.groundSurface);
      }
      if (physEvents.slideStarted) {
        this.hooks.onSlideStart?.();
      }

      // Stride footsteps when running on ground
      const speed = this.physics.getHorizontalSpeed();
      if (this.physics.grounded && !this.physics.isSliding && speed > 1.4) {
        const strideLength = this.physics.isSprinting ? 2.65 : 2.15;
        this.strideAccum += speed * dt;
        if (this.strideAccum >= strideLength) {
          this.strideAccum -= strideLength;
          this.hooks.onFootstep?.(this.physics.groundSurface, this.physics.isSprinting, false);
        }
      } else {
        this.strideAccum = Math.min(this.strideAccum, 1.0);
      }
    }
  }

  public getEyeHeightTarget(): number {
    if (this.physics.isSliding || this.physics.isCrouching) {
      return PLAYER_CONSTANTS.SLIDE_EYE;
    }
    return PLAYER_CONSTANTS.STAND_EYE;
  }

  public getSpeed(): number {
    return this.physics.getHorizontalSpeed();
  }

  public getAction(): ParkourAction {
    return this.parkour.action;
  }

  public getActionPrompt(): ActionPrompt | null {
    return this.parkour.currentPrompt;
  }
}
