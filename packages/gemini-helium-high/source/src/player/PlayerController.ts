import * as THREE from 'three';
import { GameSettings, ParkourActionLabel } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';
import { CollisionWorld } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourSystem } from './ParkourSystem';
import {
  createInitialMotionState,
  getForwardVector,
  getHorizontalSpeed,
  getRightVector,
  InputState,
  moveAndCollide,
  PHYSICS,
  PlayerMotionState,
} from './PlayerPhysics';

export class PlayerController {
  public readonly state: PlayerMotionState;
  public readonly parkour = new ParkourSystem();
  public readonly fpsCamera: FirstPersonCamera;

  private readonly world: CollisionWorld;
  private readonly audio: AudioManager;
  private readonly keys = new Set<string>();
  private jumpQueued = false;
  private slideQueued = false;
  private vaultQueued = false;
  private restartQueued = false;
  private isPointerLocked = false;
  private sensitivity = 1.0;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onMouseMoveBound: (e: MouseEvent) => void;
  private readonly onPointerLockChangeBound: () => void;
  private readonly onWindowBlurBound: () => void;
  private onUnlockCallback: (() => void) | null = null;
  private onRestartCallback: (() => void) | null = null;

  constructor(
    world: CollisionWorld,
    audio: AudioManager,
    spawn: THREE.Vector3,
    yaw: number,
    aspect: number,
  ) {
    this.world = world;
    this.audio = audio;
    this.state = createInitialMotionState(spawn, yaw);
    this.fpsCamera = new FirstPersonCamera(aspect);

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onPointerLockChangeBound = this.handlePointerLockChange.bind(this);
    this.onWindowBlurBound = this.handleWindowBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    document.addEventListener('mousemove', this.onMouseMoveBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.addEventListener('blur', this.onWindowBlurBound);
  }

  public setCallbacks(onUnlock: () => void, onRestart: () => void): void {
    this.onUnlockCallback = onUnlock;
    this.onRestartCallback = onRestart;
  }

  public setSensitivity(sens: number): void {
    this.sensitivity = sens;
  }

  public isLocked(): boolean {
    return this.isPointerLocked;
  }

  public respawn(position: THREE.Vector3, yaw: number): void {
    this.state.position.copy(position);
    this.state.velocity.set(0, 0, 0);
    this.state.yaw = yaw;
    this.state.pitch = 0;
    this.state.grounded = false;
    this.state.wasGrounded = false;
    this.state.coyoteTimer = 0;
    this.state.jumpBufferTimer = 0;
    this.state.currentHeight = PHYSICS.standHeight;
    this.state.currentEyeHeight = PHYSICS.standEyeHeight;
    this.state.lastLandingSpeed = 0;
    this.state.stepAccumulator = 0;
    this.parkour.reset();
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
  }

  public clearInputs(): void {
    this.keys.clear();
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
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

    if (!e.repeat) {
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
    if (!this.isPointerLocked) return;
    const scale = 0.0021 * this.sensitivity;
    this.state.yaw -= e.movementX * scale;
    this.state.pitch -= e.movementY * scale;
    const maxPitch = Math.PI * 0.47;
    this.state.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.state.pitch));
  }

  private handlePointerLockChange(): void {
    this.isPointerLocked = document.pointerLockElement !== null;
    if (!this.isPointerLocked && this.onUnlockCallback) {
      this.onUnlockCallback();
    }
  }

  private handleWindowBlur(): void {
    this.clearInputs();
  }

  private readInput(): InputState {
    const input: InputState = {
      forward: this.keys.has('KeyW') || this.keys.has('ArrowUp'),
      backward: this.keys.has('KeyS') || this.keys.has('ArrowDown'),
      left: this.keys.has('KeyA') || this.keys.has('ArrowLeft'),
      right: this.keys.has('KeyD') || this.keys.has('ArrowRight'),
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpHeld: this.keys.has('Space'),
      jumpPressed: this.jumpQueued,
      slideHeld:
        this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC'),
      slidePressed: this.slideQueued,
      vaultPressed: this.vaultQueued,
      vaultHeld: this.keys.has('KeyE'),
    };
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    return input;
  }

  public fixedUpdate(dt: number): void {
    if (this.restartQueued) {
      this.restartQueued = false;
      this.onRestartCallback?.();
      return;
    }

    const input = this.readInput();
    const s = this.state;

    // Timers for forgiving jumps
    if (s.grounded) {
      s.coyoteTimer = PHYSICS.coyoteTime;
    } else {
      s.coyoteTimer = Math.max(0, s.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      s.jumpBufferTimer = PHYSICS.jumpBufferTime;
    } else {
      s.jumpBufferTimer = Math.max(0, s.jumpBufferTimer - dt);
    }

    // Run parkour state machine first
    const event = this.parkour.update(s, this.world, input, dt);
    if (event) {
      this.handleParkourAudio(event.type);
    }

    // If vaulting, mantling, or ziplining, ParkourSystem drives exact position directly
    if (
      this.parkour.mode === 'vault' ||
      this.parkour.mode === 'mantle' ||
      this.parkour.mode === 'zipline'
    ) {
      if (this.parkour.mode === 'zipline') {
        this.audio.updateZipline(true, getHorizontalSpeed(s.velocity));
        this.audio.updateSlide(false, 0);
      }
      return;
    } else {
      this.audio.updateZipline(false, 0);
    }

    // Desired movement vector in XZ plane
    const fwd = getForwardVector(s.yaw);
    const right = getRightVector(s.yaw);
    const wish = new THREE.Vector3();
    if (input.forward) wish.add(fwd);
    if (input.backward) wish.sub(fwd);
    if (input.right) wish.add(right);
    if (input.left) wish.sub(right);
    if (wish.lengthSq() > 0) wish.normalize();

    if (this.parkour.mode === 'none') {
      const targetSpeed = input.sprint ? PHYSICS.sprintSpeed : PHYSICS.walkSpeed;

      if (s.grounded) {
        // Ground friction
        const speed = getHorizontalSpeed(s.velocity);
        if (speed > 0.001) {
          const drop = speed * PHYSICS.groundFriction * dt;
          const next = Math.max(0, speed - drop);
          const factor = next / speed;
          s.velocity.x *= factor;
          s.velocity.z *= factor;
        }
        // Ground acceleration
        if (wish.lengthSq() > 0) {
          const currentAlong = s.velocity.x * wish.x + s.velocity.z * wish.z;
          const addSpeed = Math.max(0, targetSpeed - currentAlong);
          const accel = Math.min(addSpeed, PHYSICS.groundAccel * dt);
          s.velocity.x += wish.x * accel;
          s.velocity.z += wish.z * accel;
        }
      } else {
        // Light air drag & controlled air steering
        s.velocity.x *= 1 - PHYSICS.airDrag * dt;
        s.velocity.z *= 1 - PHYSICS.airDrag * dt;
        if (wish.lengthSq() > 0) {
          const currentAlong = s.velocity.x * wish.x + s.velocity.z * wish.z;
          const cap = Math.max(targetSpeed, getHorizontalSpeed(s.velocity));
          if (currentAlong < cap) {
            const accel = Math.min(cap - currentAlong, PHYSICS.airAccel * dt);
            s.velocity.x += wish.x * accel;
            s.velocity.z += wish.z * accel;
          }
        }
      }

      // Jump execution (coyote + buffered)
      if (s.jumpBufferTimer > 0 && s.coyoteTimer > 0) {
        s.velocity.y = PHYSICS.jumpVelocity;
        s.grounded = false;
        s.coyoteTimer = 0;
        s.jumpBufferTimer = 0;
        this.audio.playJump();
      }

      // Variable jump height (short hop when Space released early)
      if (!input.jumpHeld && s.velocity.y > 2.2 && !s.grounded) {
        s.velocity.y -= PHYSICS.gravity * (1 / PHYSICS.jumpCutMultiplier - 1) * dt * 0.45;
      }

      // Gravity
      s.velocity.y -= PHYSICS.gravity * dt;
    }

    // Move & collide against world solids and ramps
    moveAndCollide(s, this.world, dt, this.parkour.activeVaultId);

    // Landing audio & camera punch
    if (s.lastLandingSpeed > 0) {
      this.fpsCamera.triggerLandingImpact(s.lastLandingSpeed);
      this.audio.playLand(s.lastLandingSpeed);
    }

    // Footstep timing on ground or wall-run
    const hSpeed = getHorizontalSpeed(s.velocity);
    if ((s.grounded || this.parkour.mode === 'wallrun') && this.parkour.mode !== 'slide' && hSpeed > 2.0) {
      s.stepAccumulator += hSpeed * dt;
      const stride = hSpeed > 8.5 ? 2.85 : 2.35;
      if (s.stepAccumulator >= stride) {
        s.stepAccumulator = 0;
        this.audio.playFootstep(hSpeed > 8.5, this.parkour.mode === 'wallrun');
      }
    }

    // Continuous slide and wind audio
    this.audio.updateSlide(this.parkour.mode === 'slide', hSpeed);
    this.audio.updateWind(hSpeed);
  }

  private handleParkourAudio(type: string): void {
    if (type === 'slide-start') this.audio.playSlideStart();
    if (type === 'wall-jump') this.audio.playJump(true);
    if (type === 'vault-start' || type === 'mantle-start') this.audio.playVault();
    if (type === 'wallrun-start') this.audio.playFootstep(true, true);
    if (type === 'zipline-start') this.audio.playJump(false);
    if (type === 'zipline-end') this.audio.playVault();
  }

  public updateVisuals(settings: GameSettings, dt: number): void {
    const strafe =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    this.fpsCamera.update(this.state, this.parkour, settings, strafe, dt);
  }

  public getActionLabel(): ParkourActionLabel {
    if (this.parkour.mode === 'slide') return 'SLIDE';
    if (this.parkour.mode === 'wallrun') return 'WALL RUN';
    if (this.parkour.mode === 'vault') return 'VAULT';
    if (this.parkour.mode === 'mantle') return 'MANTLE';
    if (this.parkour.mode === 'zipline') return 'ZIPLINE';
    if (getHorizontalSpeed(this.state.velocity) > 9.0) return 'SPRINT';
    return '';
  }

  public getContextualHint(): string | null {
    if (this.parkour.canZiplinePrompt) return 'PRESS [E] OR JUMP TO GRAB ZIPLINE';
    if (this.parkour.canVaultPrompt) return 'PRESS [E] TO VAULT';
    return this.world.getHintAt(this.state.position);
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    document.removeEventListener('mousemove', this.onMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    this.fpsCamera.dispose();
  }
}
