import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import {
  createEmptyEvents,
  PhysicsEvents,
  PlayerInputState,
  PlayerPhysicsState,
} from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { PlayerBody } from './PlayerBody';

export interface PlayerControllerCallbacks {
  onRespawnRequested: () => void;
  onPointerLockLost: () => void;
  onPointerLockAcquired: () => void;
}

export class PlayerController {
  public readonly state = new PlayerPhysicsState();
  public readonly parkour = new ParkourSystem();
  public readonly fpCamera: FirstPersonCamera;
  public readonly body = new PlayerBody();

  private readonly keys = new Set<string>();
  private jumpQueued = false;
  private slideQueued = false;
  private vaultQueued = false;
  private pointerLocked = false;
  private inputEnabled = false;

  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: PlayerControllerCallbacks;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onMouseMoveBound: (e: MouseEvent) => void;
  private readonly onPointerLockChangeBound: () => void;
  private readonly onBlurBound: () => void;

  constructor(canvas: HTMLCanvasElement, aspect: number, callbacks: PlayerControllerCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.fpCamera = new FirstPersonCamera(aspect);
    this.fpCamera.camera.add(this.body.cameraRig);

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onPointerLockChangeBound = this.handlePointerLockChange.bind(this);
    this.onBlurBound = this.handleWindowBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  public setInputEnabled(enabled: boolean): void {
    this.inputEnabled = enabled;
    if (!enabled) {
      this.clearInputs();
    }
  }

  public requestPointerLock(): void {
    if (document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
      try {
        const result = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (result && typeof result.catch === 'function') {
          result.catch(() => {
            // Safely ignore rejected lock requests (e.g. rapid Escape)
          });
        }
      } catch {
        // Ignore in headless environments without full pointer lock support
      }
    }
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement === this.canvas && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public clearInputs(): void {
    this.keys.clear();
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
  }

  public resetTo(pos: THREE.Vector3, yaw: number): void {
    this.state.reset(pos, yaw);
    this.fpCamera.reset(this.state);
    this.clearInputs();
  }

  public sampleInput(): PlayerInputState {
    const forward =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const right =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const input: PlayerInputState = {
      forward,
      right,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpHeld: this.keys.has('Space'),
      jumpPressed: this.jumpQueued,
      slideHeld: this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC'),
      slidePressed: this.slideQueued,
      vaultPressed: this.vaultQueued,
    };

    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    return input;
  }

  public stepFixed(world: CollisionWorld, dt: number): PhysicsEvents {
    const events = createEmptyEvents();
    const input = this.sampleInput();
    this.parkour.step(this.state, input, world, dt, events);
    this.fpCamera.triggerEvents(events);
    return events;
  }

  public updateVisuals(dt: number): void {
    const input: PlayerInputState = {
      forward:
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0),
      right:
        (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0),
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpHeld: this.keys.has('Space'),
      jumpPressed: false,
      slideHeld: this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC'),
      slidePressed: false,
      vaultPressed: false,
    };
    this.fpCamera.update(this.state, input, dt);
    this.body.update(this.state, dt, this.fpCamera.reducedMotion);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (!this.inputEnabled) return;

    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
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

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.inputEnabled || !this.pointerLocked) return;
    // Clamp giant browser jump spikes on pointer lock acquisition
    const dx = THREE.MathUtils.clamp(e.movementX, -140, 140);
    const dy = THREE.MathUtils.clamp(e.movementY, -140, 140);
    this.fpCamera.applyMouseDelta(this.state, dx, dy);
  }

  private handlePointerLockChange(): void {
    const locked = document.pointerLockElement === this.canvas;
    const wasLocked = this.pointerLocked;
    this.pointerLocked = locked;

    if (locked && !wasLocked) {
      this.callbacks.onPointerLockAcquired();
    } else if (!locked && wasLocked) {
      this.clearInputs();
      this.callbacks.onPointerLockLost();
    }
  }

  private handleWindowBlur(): void {
    this.clearInputs();
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.removeEventListener('blur', this.onBlurBound);
    this.body.dispose();
  }
}
