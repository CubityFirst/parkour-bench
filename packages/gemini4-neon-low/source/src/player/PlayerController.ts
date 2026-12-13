import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourEvents, ParkourSystem, PlayerInput } from './ParkourSystem';
import { PlayerBody } from './PlayerBody';
import { createInitialPlayerState, PlayerState, resetPlayerState } from './PlayerPhysics';

export class PlayerController {
  public state: PlayerState;
  public cameraController: FirstPersonCamera;
  public body: PlayerBody;
  private parkour = new ParkourSystem();

  private keys = new Set<string>();
  private jumpPressedQueued = false;
  private jumpReleasedQueued = false;
  private slidePressedQueued = false;
  private vaultPressedQueued = false;
  private isPointerLocked = false;
  private active = false;

  private onRestartCheckpoint: () => void;
  private onPauseRequested: () => void;
  private onPointerLockChange: (locked: boolean) => void;

  constructor(
    private canvas: HTMLCanvasElement,
    aspect: number,
    callbacks: {
      onRestartCheckpoint: () => void;
      onPauseRequested: () => void;
      onPointerLockChange: (locked: boolean) => void;
    }
  ) {
    this.state = createInitialPlayerState();
    this.cameraController = new FirstPersonCamera(aspect);
    this.body = new PlayerBody();
    this.cameraController.camera.add(this.body.group);

    this.onRestartCheckpoint = callbacks.onRestartCheckpoint;
    this.onPauseRequested = callbacks.onPauseRequested;
    this.onPointerLockChange = callbacks.onPointerLockChange;

    this.bindEvents();
  }

  public setActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.keys.clear();
      this.jumpPressedQueued = false;
      this.jumpReleasedQueued = false;
      this.slidePressedQueued = false;
      this.vaultPressedQueued = false;
    }
  }

  public requestPointerLock(): void {
    try {
      this.canvas.requestPointerLock?.();
    } catch {
      // Ignore if pointer lock is unavailable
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
    resetPlayerState(this.state, pos, yaw);
    this.cameraController.update(this.state, 0, 1);
  }

  public fixedUpdate(world: CollisionWorld, dt: number): ParkourEvents {
    const forward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const right = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);

    const input: PlayerInput = {
      forward,
      right,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpHeld: this.keys.has('Space'),
      jumpPressed: this.jumpPressedQueued,
      jumpReleased: this.jumpReleasedQueued,
      slideHeld:
        this.keys.has('ControlLeft') ||
        this.keys.has('ControlRight') ||
        this.keys.has('KeyC'),
      slidePressed: this.slidePressedQueued,
      vaultPressed: this.vaultPressedQueued,
    };

    // Consume one-shot edge triggers
    this.jumpPressedQueued = false;
    this.jumpReleasedQueued = false;
    this.slidePressedQueued = false;
    this.vaultPressedQueued = false;

    return this.parkour.update(this.state, input, world, dt);
  }

  public updateVisuals(dt: number): void {
    const strafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    this.cameraController.update(this.state, strafe, dt);
    this.body.update(this.state, dt);
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.active) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (!this.keys.has('Space')) this.jumpPressedQueued = true;
    } else if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') {
      if (!this.keys.has(e.code)) this.slidePressedQueued = true;
    } else if (e.code === 'KeyE') {
      if (!this.keys.has('KeyE')) this.vaultPressedQueued = true;
    } else if (e.code === 'KeyR') {
      if (!this.keys.has('KeyR')) this.onRestartCheckpoint();
    } else if (e.code === 'Escape') {
      this.onPauseRequested();
    }

    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space' && this.keys.has('Space')) {
      this.jumpReleasedQueued = true;
    }
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.active || !this.isPointerLocked) return;
    this.cameraController.applyMouseLook(this.state, e.movementX, e.movementY);
  };

  private handlePointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement === this.canvas;
    this.onPointerLockChange(this.isPointerLocked);
  };
}
