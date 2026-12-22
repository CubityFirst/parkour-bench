import * as THREE from 'three';
import { PlayerPhysics } from './PlayerPhysics';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourSystem } from './ParkourSystem';
import { CollisionWorld } from '../world/CollisionWorld';

export interface InputState {
  forward: number;
  right: number;
  sprint: boolean;
  jump: boolean;
  slide: boolean;
  vault: boolean;
}

export class PlayerController {
  physics: PlayerPhysics;
  camera: FirstPersonCamera;
  parkour: ParkourSystem;

  private keys: Set<string> = new Set();
  private input: InputState = {
    forward: 0,
    right: 0,
    sprint: false,
    jump: false,
    slide: false,
    vault: false,
  };

  private prevGrounded = true;
  private prevVelocityY = 0;

  constructor(collisionWorld: CollisionWorld) {
    this.physics = new PlayerPhysics(collisionWorld);
    this.camera = new FirstPersonCamera();
    this.parkour = new ParkourSystem(this.physics, collisionWorld, this.camera);
  }

  init(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);

    if (e.code === 'KeyE') {
      this.input.vault = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);

    if (e.code === 'KeyE') {
      this.input.vault = false;
    }
  };

  handleMouseMove(movementX: number, movementY: number): void {
    this.camera.handleMouseMove(movementX, movementY);
  }

  update(dt: number): void {
    this.updateInput();

    if (this.input.vault) {
      this.parkour.tryVault();
      this.input.vault = false;
    }

    this.physics.update(dt, this.input, this.camera.getYaw());
    this.parkour.update(dt);

    if (!this.prevGrounded && this.physics.state.grounded) {
      this.camera.applyLandingImpact(this.prevVelocityY);
    }

    this.prevGrounded = this.physics.state.grounded;
    this.prevVelocityY = this.physics.state.velocity.y;

    this.camera.update(dt, this.physics.state, { right: this.input.right });
  }

  private updateInput(): void {
    this.input.forward = 0;
    this.input.right = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) this.input.forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) this.input.forward -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) this.input.right -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) this.input.right += 1;

    this.input.sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this.input.jump = this.keys.has('Space');
    this.input.slide = this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
  }

  reset(position: THREE.Vector3): void {
    this.physics.reset(position);
    this.keys.clear();
  }

  getPosition(): THREE.Vector3 {
    return this.physics.state.position;
  }

  getSpeed(): number {
    const v = this.physics.state.velocity;
    return Math.sqrt(v.x ** 2 + v.z ** 2);
  }
}
