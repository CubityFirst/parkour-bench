import * as THREE from 'three';
import { PlayerPhysics, PlayerState, DEFAULT_DIMENSIONS, DEFAULT_MOVEMENT_CONFIG } from './PlayerPhysics';
import { FirstPersonCamera, DEFAULT_CAMERA_CONFIG } from './FirstPersonCamera';
import { ParkourSystem } from './ParkourSystem';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';

export class PlayerController {
  private physics: PlayerPhysics;
  private camera: FirstPersonCamera;
  private parkour: ParkourSystem;
  private collisionWorld: CollisionWorld;
  private level: Level;

  private inputState: {
    forward: boolean;
    backward: boolean;
    left: boolean;
    right: boolean;
    sprint: boolean;
    jump: boolean;
    slide: boolean;
    vault: boolean;
  } = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
    slide: false,
    vault: false
  };

  private mouseDelta: { x: number; y: number } = { x: 0, y: 0 };
  private isPointerLocked: boolean = false;

  constructor(camera: THREE.PerspectiveCamera, collisionWorld: CollisionWorld, level: Level) {
    this.collisionWorld = collisionWorld;
    this.level = level;
    
    this.physics = new PlayerPhysics(collisionWorld, DEFAULT_DIMENSIONS, DEFAULT_MOVEMENT_CONFIG);
    this.camera = new FirstPersonCamera(camera, this.physics, DEFAULT_CAMERA_CONFIG);
    this.parkour = new ParkourSystem(this.physics, this.camera);

    this.setupInput();
  }

  private setupInput(): void {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));
    window.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('respawn', (e: Event) => this.onRespawn(e as CustomEvent));
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    
    switch (e.code) {
      case 'KeyW': this.inputState.forward = true; break;
      case 'KeyS': this.inputState.backward = true; break;
      case 'KeyA': this.inputState.left = true; break;
      case 'KeyD': this.inputState.right = true; break;
      case 'ShiftLeft': this.inputState.sprint = true; break;
      case 'Space': 
        this.inputState.jump = true;
        this.parkour.onJump();
        e.preventDefault();
        break;
      case 'ControlLeft':
      case 'KeyC':
        this.inputState.slide = true;
        this.parkour.onSlide();
        break;
      case 'KeyE':
        this.inputState.vault = true;
        this.parkour.onVault();
        break;
      case 'KeyR':
        this.level.respawnAtCheckpoint();
        break;
      case 'Escape':
        this.togglePause();
        break;
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    switch (e.code) {
      case 'KeyW': this.inputState.forward = false; break;
      case 'KeyS': this.inputState.backward = false; break;
      case 'KeyA': this.inputState.left = false; break;
      case 'KeyD': this.inputState.right = false; break;
      case 'ShiftLeft': this.inputState.sprint = false; break;
      case 'Space': 
        this.inputState.jump = false;
        this.parkour.onJumpRelease();
        break;
      case 'ControlLeft':
      case 'KeyC':
        this.inputState.slide = false;
        break;
      case 'KeyE':
        this.inputState.vault = false;
        break;
    }
  }

  private onMouseMove(e: MouseEvent): void {
    if (!this.isPointerLocked) return;
    this.mouseDelta.x += e.movementX;
    this.mouseDelta.y += e.movementY;
  }

  private onMouseDown(e: MouseEvent): void {
    if (e.button === 0 && !this.isPointerLocked) {
      const canvas = document.querySelector('canvas');
      canvas?.requestPointerLock();
    }
  }

  private togglePause(): void {
    // Handled by game state
  }

  private onRespawn(e: CustomEvent): void {
    const { position, rotation } = e.detail;
    this.physics.resetToPosition(position);
    this.camera.reset();
    // Apply rotation to camera
    this.camera.setYaw(rotation.y);
    this.camera.setPitch(rotation.x);
  }

  public fixedUpdate(dt: number): void {
    this.processInput();
    this.camera.onMouseMove(this.mouseDelta.x, this.mouseDelta.y);
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
    this.physics.fixedUpdate(dt);
  }

  public update(dt: number): void {
    this.physics.update(dt);
    this.camera.update(dt);
  }

  private processInput(): void {
    const yaw = this.camera.getYaw();
    const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

    const inputDir = new THREE.Vector3();
    
    if (this.inputState.forward) inputDir.add(forward);
    if (this.inputState.backward) inputDir.sub(forward);
    if (this.inputState.left) inputDir.sub(right);
    if (this.inputState.right) inputDir.add(right);

    if (inputDir.lengthSq() > 0) {
      inputDir.normalize();
    }

    this.physics.setInputDirection(inputDir);
    this.physics.setSprinting(this.inputState.sprint);
  }

  public setPointerLocked(locked: boolean): void {
    this.isPointerLocked = locked;
  }

  public onPointerLockChange(): void {
    // Called when pointer lock state changes
  }

  public getPhysics(): PlayerPhysics {
    return this.physics;
  }

  public getCamera(): FirstPersonCamera {
    return this.camera;
  }

  public getParkour(): ParkourSystem {
    return this.parkour;
  }

  public getVelocity(): THREE.Vector3 {
    return this.physics.getVelocity();
  }

  public getPosition(): THREE.Vector3 {
    return this.physics.getPosition();
  }

  public getState(): PlayerState {
    return this.physics.getState();
  }

  public isGrounded(): boolean {
    return this.physics.isOnGround();
  }

  public setMouseSensitivity(sensitivity: number): void {
    this.camera.setMouseSensitivity(sensitivity);
  }

  public setReducedMotion(enabled: boolean): void {
    this.camera.setReducedMotion(enabled);
  }

  public reset(): void {
    const spawnPoint = this.level.getSpawnPoint();
    this.physics.resetToPosition(spawnPoint);
    this.camera.reset();
    this.inputState = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jump: false,
      slide: false,
      vault: false
    };
    this.mouseDelta = { x: 0, y: 0 };
  }
}