import * as THREE from 'three';
import { PlayerPhysics } from './PlayerPhysics';

/**
 * Player controller handling pointer-lock mouse controls and input mapping.
 * Connects user input to the physics system for parkour movement.
 */
export class PlayerController {
  private scene: THREE.Scene;
  private physics: PlayerPhysics;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  
  // Pointer lock state
  private isPointerLocked = false;
  private mouseDelta = new THREE.Vector2(0, 0);
  private sensitivity = 0.005;
  
  // Input state - mapped from keyboard
  private keys: Record<string, number> = {
    KeyW: 0, // forward
    KeyS: 0, // backward
    KeyA: 0, // left
    KeyD: 0, // right
    ShiftLeft: 0, // sprint
    Space: 0, // jump
    ControlLeft: 0, // slide
    KeyE: 0, // vault
  };
  
  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.physics = new PlayerPhysics();
    this.renderer = renderer;
  }
  
  /** Initialize pointer lock and input listeners */
  init(camera: THREE.PerspectiveCamera): void {
    this.camera = camera;
    
    // Pointer lock setup - use renderer.domElement or document
    // Since PerspectiveCamera has no domElement, use document.body or renderer.domElement
    const canvas = this.renderer.domElement;
    
    // Request pointer lock on canvas click
    const requestPointerLock = (event: MouseEvent) => {
      event.preventDefault();
      // Use canvas.setPointerCapture if available, otherwise just request lock
      if (canvas.setPointerCapture) {
        canvas.setPointerCapture(event.pointerId);
      }
      canvas.requestPointerLock();
    };
    
    const onPointerLockChange = () => {
      const element = document.body; // Track document pointer lock state
      this.isPointerLocked = document.pointerLockElement === canvas;
      
      if (this.isPointerLocked) {
        // Add event listeners when locked - listen on document
        document.addEventListener('mousemove', this.onMouseMove.bind(this));
        document.addEventListener('keydown', this.onKeyDown.bind(this));
        document.addEventListener('keyup', this.onKeyUp.bind(this));
      } else {
        // Remove event listeners when unlocked
        document.removeEventListener('mousemove', this.onMouseMove.bind(this));
        document.removeEventListener('keydown', this.onKeyDown.bind(this));
        document.removeEventListener('keyup', this.onKeyUp.bind(this));
      }
    };
    
    const onPointerError = (error: PointerEvent) => {
      console.error('Pointer lock error:', error);
    };
    
    // Add event listeners to canvas for pointer lock request
    canvas.addEventListener('pointerdown', requestPointerLock);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('pointerlockerror', onPointerError);
    
    // Initialize key states
    Object.keys(this.keys).forEach(key => (this.keys[key as keyof typeof this.keys] = 0));
  }
  
  /** Map keyboard events to input state */
  private onKeyDown = (event: KeyboardEvent): void => {
    // Prevent default for movement keys to avoid page scrolling
    const movementKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
    if (movementKeys.includes(event.code)) {
      event.preventDefault();
    }
    
    // Handle movement keys
    if (event.code in this.keys) {
      if (event.code === 'KeyW') this.keys.KeyW = 1; // forward
      if (event.code === 'KeyS') this.keys.KeyS = -1; // backward
      if (event.code === 'KeyA') this.keys.KeyA = -1; // left
      if (event.code === 'KeyD') this.keys.KeyD = 1; // right
    }
    
    // Handle action keys
    if (event.code === 'ShiftLeft') {
      event.preventDefault();
      this.keys.ShiftLeft = 1; // sprint
    }
    if (event.code === 'Space') {
      event.preventDefault();
      this.keys.Space = 1; // jump request
      this.physics.requestJump(); // Trigger jump through physics
    }
    if (event.code === 'ControlLeft') {
      event.preventDefault();
      this.keys.ControlLeft = 1; // slide
    }
    if (event.code === 'KeyE') {
      event.preventDefault();
      this.keys.KeyE = 1; // vault
    }
  };
  
  private onKeyUp = (event: KeyboardEvent): void => {
    if (event.code === 'KeyW') this.keys.KeyW = 0;
    if (event.code === 'KeyS') this.keys.KeyS = 0;
    if (event.code === 'KeyA') this.keys.KeyA = 0;
    if (event.code === 'KeyD') this.keys.KeyD = 0;
    if (event.code === 'ShiftLeft') this.keys.ShiftLeft = 0; // sprint released
    if (event.code === 'ControlLeft') this.keys.ControlLeft = 0; // slide released
    if (event.code === 'KeyE') this.keys.KeyE = 0; // vault released
  };
  
  private onMouseMove(event: MouseEvent): void {
    // Accumulate mouse movement for camera look
    this.mouseDelta.x += event.movementX;
    this.mouseDelta.y += event.movementY;
  }
  
  /** Update input state from keys - called by game loop */
  public setInputFromKeys(): void {
    // Calculate forward/right input from WASD
    let forward = (this.keys.KeyW || 0) + (this.keys.KeyS || 0); // -2 to 2
    let right = (this.keys.KeyD || 0) + (this.keys.KeyA || 0); // -2 to 2
    
    // Normalize if both axes are pressed
    let moveMag = Math.abs(forward) + Math.abs(right);
    if (moveMag > 2) {
      forward /= 1.414;
      right /= 1.414;
    }
    
    // Set sprint state
    const isSprinting = this.keys.ShiftLeft === 1;
    
    // Set slide state
    const slideRequested = this.keys.ControlLeft === 1;
    
    // Set vault state
    const vaultRequested = this.keys.KeyE === 1;
    
    // Update physics input - this sets the state for the physics system
    this.physics.setInput(
      forward,
      right,
      isSprinting,
      false, // jump will be handled separately
      slideRequested,
      vaultRequested
    );
  }
  
  /** Request jump - called when space is pressed */
  public requestJump(): void {
    this.physics.requestJump();
  }
  
  /** Get the physics system for collision/state queries */
  public getPhysics(): PlayerPhysics {
    return this.physics;
  }
  
  /** Reset player state (called at checkpoints/restart) */
  public reset(): void {
    this.physics.reset();
    this.keys = {
      KeyW: 0, KeyS: 0, KeyA: 0, KeyD: 0,
      ShiftLeft: 0, Space: 0, ControlLeft: 0, KeyE: 0,
    };
    this.mouseDelta.set(0, 0);
    this.isPointerLocked = false;
  }
  
  /** Handle collision normal from world */
  public handleCollision(normal: THREE.Vector3, point: THREE.Vector3): void {
    const upComponent = Math.abs(normal.y);
    
    if (upComponent > 0.5) {
      // Mostly horizontal surface - floor or ceiling
      this.physics.setGrounded(normal.y > 0);
    }
    
    // Landing impact
    if (this.physics.getVerticalVelocity() < -2 && normal.y > 0.5) {
      // Hard landing - could play sound effect
      this.physics.startLandingRecovery();
    }
  }
  
  /** Get player position */
  public getPosition(): THREE.Vector3 {
    return this.camera.position.clone();
  }
  
  /** Get player velocity */
  public getVelocity(): THREE.Vector3 {
    return this.physics.velocity.clone();
  }
  
  /** Get current height */
  public getHeight(): number {
    return this.physics.getHeight();
  }
  
  /** Set sensitivity */
  public setSensitivity(val: number): void {
    this.sensitivity = val;
  }
  
  /** Set camera motion reduction preference */
  public setCameraMotionReduction(reduce: boolean): void {
    // Would adjust camera animation parameters
  }
  
  dispose(): void {
    document.removeEventListener('mousemove', this.onMouseMove.bind(this));
    document.removeEventListener('keydown', this.onKeyDown.bind(this));
    document.removeEventListener('keyup', this.onKeyUp.bind(this));
  }
}