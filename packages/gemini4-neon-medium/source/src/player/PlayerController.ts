import * as THREE from 'three';
import { GameSettings, MovementState } from '../game/GameState';
import { CollisionWorld } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourEvents, ParkourSystem } from './ParkourSystem';
import {
  InputSnapshot,
  PhysicsState,
  createInitialPhysicsState,
  getHorizontalSpeed,
} from './PlayerPhysics';

export interface PlayerControllerCallbacks {
  onPointerLockChange: (locked: boolean) => void;
  onRespawnRequested: () => void;
}

/**
 * Handles keyboard + pointer-lock mouse input and coordinates PlayerPhysics, ParkourSystem, and FirstPersonCamera.
 */
export class PlayerController {
  public readonly physics: PhysicsState;
  public readonly parkour: ParkourSystem;
  public readonly fpCamera: FirstPersonCamera;

  private readonly domElement: HTMLElement;
  private readonly callbacks: PlayerControllerCallbacks;
  private settings: GameSettings;

  private keys = new Set<string>();
  private jumpQueued = false;
  private slideQueued = false;
  private vaultQueued = false;
  private active = false;
  private pointerLocked = false;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onMouseMoveBound: (e: MouseEvent) => void;
  private readonly onPointerLockChangeBound: () => void;
  private readonly onBlurBound: () => void;

  constructor(
    domElement: HTMLElement,
    spawnPos: THREE.Vector3,
    spawnYaw: number,
    aspect: number,
    settings: GameSettings,
    callbacks: PlayerControllerCallbacks
  ) {
    this.domElement = domElement;
    this.settings = settings;
    this.callbacks = callbacks;

    this.physics = createInitialPhysicsState(spawnPos, spawnYaw);
    this.parkour = new ParkourSystem();
    this.fpCamera = new FirstPersonCamera(aspect);
    this.fpCamera.reset(this.physics);

    this.onKeyDownBound = this.onKeyDown.bind(this);
    this.onKeyUpBound = this.onKeyUp.bind(this);
    this.onMouseMoveBound = this.onMouseMove.bind(this);
    this.onPointerLockChangeBound = this.onPointerLockChange.bind(this);
    this.onBlurBound = this.onBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  public setSettings(settings: GameSettings): void {
    this.settings = settings;
  }

  public setActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.clearInputs();
    }
  }

  public requestPointerLock(): void {
    try {
      if (document.pointerLockElement !== this.domElement && this.domElement.requestPointerLock) {
        const res = this.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Ignore rejected pointer lock promises (e.g. headless or user gesture restrictions)
          });
        }
      }
    } catch {
      // Ignore if pointer lock is unavailable
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public respawn(pos: THREE.Vector3, yaw: number): void {
    this.physics.position.copy(pos);
    this.physics.velocity.set(0, 0, 0);
    this.physics.yaw = yaw;
    this.physics.pitch = 0;
    this.physics.grounded = false;
    this.physics.wasGrounded = false;
    this.physics.height = 1.8;
    this.physics.coyoteTimer = 0;
    this.physics.jumpBufferTimer = 0;
    this.physics.landingImpact = 0;
    this.physics.fallDistance = 0;
    this.physics.peakAirY = pos.y;
    this.parkour.reset();
    this.fpCamera.reset(this.physics);
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
  }

  public stepPhysics(world: CollisionWorld, dt: number): ParkourEvents {
    const input = this.sampleInput();
    const events = this.parkour.step(this.physics, input, world, dt);
    if (events.landed && events.landedStrength > 0.05) {
      this.fpCamera.triggerLandingImpact(events.landedStrength);
    }
    return events;
  }

  public updateCamera(dt: number): void {
    const strafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    this.fpCamera.update(
      this.physics,
      this.parkour.state,
      this.active ? strafe : 0,
      this.parkour.getActionProgress(),
      this.settings.reducedMotion,
      dt
    );
  }

  public getHorizontalSpeed(): number {
    return getHorizontalSpeed(this.physics.velocity);
  }

  public getMovementState(): MovementState {
    return this.parkour.state;
  }

  private sampleInput(): InputSnapshot {
    const forward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const right = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const jumpHeld = this.keys.has('Space');
    const slideHeld =
      this.keys.has('ControlLeft') ||
      this.keys.has('ControlRight') ||
      this.keys.has('KeyC');

    const snapshot: InputSnapshot = {
      forward,
      right,
      sprint,
      jumpHeld,
      jumpPressed: this.jumpQueued,
      slideHeld,
      slidePressed: this.slideQueued,
      vaultPressed: this.vaultQueued,
    };

    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    return snapshot;
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (!this.active) return;

    if (
      e.code === 'Space' ||
      e.code === 'ControlLeft' ||
      e.code === 'ControlRight'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (e.code === 'Space') this.jumpQueued = true;
      if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') {
        this.slideQueued = true;
      }
      if (e.code === 'KeyE') this.vaultQueued = true;
      if (e.code === 'KeyR') {
        this.callbacks.onRespawnRequested();
        return;
      }
    }

    this.keys.add(e.code);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private onMouseMove(e: MouseEvent): void {
    if (!this.active) return;
    if (document.pointerLockElement !== this.domElement) return;

    const sens = 0.0022 * this.settings.sensitivity;
    this.physics.yaw -= e.movementX * sens;
    this.physics.pitch = THREE.MathUtils.clamp(
      this.physics.pitch - e.movementY * sens,
      -1.48,
      1.48
    );
  }

  private onPointerLockChange(): void {
    this.pointerLocked = document.pointerLockElement === this.domElement;
    this.callbacks.onPointerLockChange(this.pointerLocked);
  }

  private onBlur(): void {
    this.clearInputs();
  }

  private clearInputs(): void {
    this.keys.clear();
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.removeEventListener('blur', this.onBlurBound);
    this.fpCamera.dispose();
  }
}
