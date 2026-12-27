import * as THREE from 'three';
import type { AudioManager } from '../audio/AudioManager';
import type { GameSettings, MovementAction } from '../game/GameState';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourSystem, type ParkourInput } from './ParkourSystem';
import {
  createPhysicsState,
  moveAndCollide,
  PHYSICS,
  type PhysicsState,
} from './PlayerPhysics';

export class PlayerController {
  public readonly state: PhysicsState;
  public readonly parkour: ParkourSystem;
  public yaw = 0;
  public pitch = 0;

  private readonly keys = new Set<string>();
  private jumpQueued = false;
  private slideQueued = false;
  private vaultQueued = false;
  private restartRequested = false;

  private footstepAccum = 0;
  private accumulator = 0;

  private readonly domElement: HTMLElement;
  private readonly fpCamera: FirstPersonCamera;
  private readonly audio: AudioManager;
  private settings: GameSettings;
  private enabled = false;

  constructor(
    spawnPos: THREE.Vector3,
    spawnYaw: number,
    domElement: HTMLElement,
    fpCamera: FirstPersonCamera,
    audio: AudioManager,
    settings: GameSettings
  ) {
    this.state = createPhysicsState(spawnPos);
    this.parkour = new ParkourSystem();
    this.yaw = spawnYaw;
    this.domElement = domElement;
    this.fpCamera = fpCamera;
    this.audio = audio;
    this.settings = settings;

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onBlur);
  }

  public setSettings(settings: GameSettings): void {
    this.settings = settings;
    this.fpCamera.setReducedMotion(settings.reducedMotion);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.jumpQueued = false;
      this.slideQueued = false;
      this.vaultQueued = false;
    }
  }

  public requestPointerLock(): void {
    try {
      if (document.pointerLockElement !== this.domElement) {
        this.domElement.requestPointerLock?.();
      }
    } catch {
      // Ignore pointer lock rejection in restricted/headless environments
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  public respawn(pos: THREE.Vector3, yaw: number): void {
    this.state.position.copy(pos);
    this.state.velocity.set(0, 0, 0);
    this.state.height = PHYSICS.STAND_HEIGHT;
    this.state.grounded = false;
    this.state.wasGrounded = false;
    this.state.coyoteTimer = 0;
    this.state.jumpBufferTimer = 0;
    this.state.lastLandingSpeed = 0;
    this.parkour.reset();
    this.yaw = yaw;
    this.pitch = 0;
    this.accumulator = 0;
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    this.fpCamera.snapTo(this.state.position, this.yaw, this.pitch, this.state.height);
  }

  public consumeRestartRequest(): boolean {
    if (this.restartRequested) {
      this.restartRequested = false;
      return true;
    }
    return false;
  }

  public update(dt: number, world: CollisionWorld): MovementAction {
    const clampedDt = Math.min(dt, 0.05);
    this.accumulator += clampedDt;

    let latestAction: MovementAction = 'idle';

    while (this.accumulator >= PHYSICS.FIXED_DT) {
      const input = this.sampleInput();
      const events = this.parkour.step(this.state, world, input, PHYSICS.FIXED_DT);

      if (!this.parkour.arc && !this.parkour.activeZipline) {
        moveAndCollide(this.state, world, PHYSICS.FIXED_DT);
      }

      latestAction = this.parkour.getAction(this.state, input);

      // Audio & camera impact feedback
      if (events.jumped) {
        this.audio.playJump(false);
        this.fpCamera.triggerJumpImpulse();
      }
      if (events.wallJumped) {
        this.audio.playJump(true);
        this.fpCamera.triggerJumpImpulse();
      }
      if (events.slideStarted) {
        this.audio.playSlide();
      }
      if (events.vaultStarted || events.mantleStarted) {
        this.audio.playVault();
        this.fpCamera.triggerVaultImpulse(events.vaultStarted ? 'vault' : 'mantle');
      }
      if (events.ziplineStarted) {
        this.audio.playZiplineStart();
      }
      if (this.state.lastLandingSpeed > 2.8) {
        this.audio.playLand(this.state.lastLandingSpeed, this.state.groundSurface);
        this.fpCamera.triggerLandImpulse(this.state.lastLandingSpeed);
      }

      // Footsteps on ground or wall-run
      const horizSpeed = Math.hypot(this.state.velocity.x, this.state.velocity.z);
      if ((this.state.grounded && !this.parkour.isSliding && horizSpeed > 1.5) || events.wallRunTick) {
        const strideLen = events.wallRunTick ? 2.1 : horizSpeed > 8.0 ? 2.55 : 2.15;
        this.footstepAccum += horizSpeed * PHYSICS.FIXED_DT;
        if (this.footstepAccum >= strideLen) {
          this.footstepAccum -= strideLen;
          this.audio.playFootstep(
            events.wallRunTick ? 'red' : this.state.groundSurface,
            horizSpeed > 8.5 || events.wallRunTick
          );
        }
      } else {
        this.footstepAccum = 0;
      }

      this.accumulator -= PHYSICS.FIXED_DT;
    }

    const horizSpeed = Math.hypot(this.state.velocity.x, this.state.velocity.z);
    const strafeInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    this.audio.updateWind(horizSpeed, !this.state.grounded || this.parkour.activeZipline !== null);

    this.fpCamera.update(clampedDt, {
      position: this.state.position,
      height: this.state.height,
      yaw: this.yaw,
      pitch: this.pitch,
      horizSpeed,
      grounded: this.state.grounded,
      strafeInput,
      wallRunSide: this.parkour.wallRunSide,
      action: latestAction,
    });

    return latestAction;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onBlur);
  }

  private sampleInput(): ParkourInput {
    const forward =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const right =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const input: ParkourInput = {
      forward,
      right,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpHeld: this.keys.has('Space'),
      jumpPressed: this.jumpQueued,
      slideHeld:
        this.keys.has('ControlLeft') ||
        this.keys.has('ControlRight') ||
        this.keys.has('KeyC'),
      slidePressed: this.slideQueued,
      vaultPressed: this.vaultQueued,
      yaw: this.yaw,
    };

    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    return input;
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return;

    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!this.keys.has(e.code)) {
      if (e.code === 'Space') this.jumpQueued = true;
      if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') {
        this.slideQueued = true;
      }
      if (e.code === 'KeyE') this.vaultQueued = true;
      if (e.code === 'KeyR') this.restartRequested = true;
    }
    this.keys.add(e.code);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled) return;
    if (document.pointerLockElement !== this.domElement) return;

    const sens = 0.0021 * this.settings.mouseSensitivity;
    this.yaw -= e.movementX * sens;
    this.pitch -= e.movementY * sens;
    const maxPitch = Math.PI * 0.47;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
  };
}
