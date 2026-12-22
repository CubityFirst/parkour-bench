import * as THREE from 'three';
import { PlayerPhysics } from './PlayerPhysics';
import { FirstPersonCamera } from './FirstPersonCamera';

export class PlayerController {
  public physics: PlayerPhysics;
  public camera: FirstPersonCamera;

  private input = {
    forward: 0,
    right: 0,
    isSprinting: false,
    isSliding: false
  };

  private keys: Record<string, boolean> = {};
  private mouseMovement = { x: 0, y: 0 };
  private isJumpPressed = false;
  private jumpPressedLastFrame = false;
  private isSliding = false;

  constructor(canvas: HTMLCanvasElement, startPos: THREE.Vector3) {
    this.physics = new PlayerPhysics(startPos);
    this.camera = new FirstPersonCamera(canvas);
    this.camera.camera.position.copy(startPos);

    this.setupInputListeners(canvas);
  }

  private setupInputListeners(canvas: HTMLCanvasElement): void {
    document.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;

      if (e.key === ' ') {
        this.isJumpPressed = true;
        e.preventDefault();
      }
      if (e.key === 'c' || e.key === 'C') {
        this.startSlide();
      }
    });

    document.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
      if (e.key === ' ') {
        this.isJumpPressed = false;
        this.physics.releaseJump();
      }
    });

    canvas.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement) {
        this.mouseMovement.x = e.movementX;
        this.mouseMovement.y = e.movementY;
      }
    });

    document.addEventListener('pointerlockchange', () => {
      const isLocked = document.pointerLockElement === canvas;
      document.getElementById('crosshair')?.classList.toggle('visible', isLocked);
    });
  }

  public update(terrain: THREE.Object3D[], deltaTime: number): void {
    // Parse input
    this.input.forward = (this.keys['w'] ? 1 : 0) - (this.keys['s'] ? 1 : 0);
    this.input.right = (this.keys['d'] ? 1 : 0) - (this.keys['a'] ? 1 : 0);
    this.input.isSprinting = this.keys['shift'] && this.physics.state.isGrounded;

    // Handle jumping
    if (this.isJumpPressed && !this.jumpPressedLastFrame) {
      this.physics.jump(this.input.isSprinting);
    }
    if (this.isJumpPressed) {
      this.physics.updateJump();
    }
    this.jumpPressedLastFrame = this.isJumpPressed;

    // Handle sliding
    if (this.keys['control'] || this.isSliding) {
      if (!this.isSliding && this.physics.state.isGrounded) {
        this.startSlide();
      }
      this.input.isSliding = true;
    } else {
      this.input.isSliding = false;
      this.isSliding = false;
    }

    // Update physics
    this.physics.update(this.input, terrain, deltaTime);

    // Update camera
    this.camera.rotate(this.mouseMovement.x, this.mouseMovement.y);
    this.camera.update(
      this.physics.state.position,
      this.physics.state.velocity,
      this.physics.state.isGrounded,
      deltaTime
    );

    this.mouseMovement.x = 0;
    this.mouseMovement.y = 0;
  }

  private startSlide(): void {
    if (this.physics.state.isGrounded) {
      this.isSliding = true;
    }
  }

  public setLookSensitivity(sensitivity: number): void {
    this.camera.setLookSensitivity(sensitivity);
  }

  public setMotionIntensity(intensity: number): void {
    this.camera.setMotionIntensity(intensity);
  }

  public reset(position: THREE.Vector3): void {
    this.physics.reset(position);
    this.camera.camera.position.copy(position);
    this.isSliding = false;
    this.isJumpPressed = false;
  }

  public requestPointerLock(canvas: HTMLCanvasElement): void {
    canvas.requestPointerLock();
  }

  public getPosition(): THREE.Vector3 {
    return this.physics.state.position.clone();
  }

  public getVelocity(): THREE.Vector3 {
    return this.physics.state.velocity.clone();
  }
}
