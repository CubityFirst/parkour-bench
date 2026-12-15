// Import Three.js
import * as THREE from 'three';

// Game constants
const CONSTANTS = {
  PLAYER_SIZE: 0.5,
  PLAYER_HEIGHT: 1.8,
  PLAYER_SLIDE_HEIGHT: 0.8,
  MOVE_SPEED: 5.0,
  SPRINT_SPEED: 8.0,
  JUMP_FORCE: 8.0,
  GRAVITY: 20.0,
  MOUSE_SENSITIVITY: 0.002,
  COYOTE_TIME: 0.1,
  JUMP_BUFFER_TIME: 0.1,
  WALL_RUN_DURATION: 1.0,
  SLIDE_DURATION: 0.5,
  VAULT_FORCE: 5.0,
  VAULT_HEIGHT: 2.0,
};

// Game states
const GameState = {
  MENU: 0,
  PLAYING: 1,
  PAUSED: 2,
  FINISHED: 3
};

class ParkourGame {
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private clock: THREE.Clock | null = null;
  
  // Game state
  private state: number = GameState.MENU;
  private time: number = 0;
  private bestTime: number = 0;
  
  // Input handling
  private keys: { [key: string]: boolean } = {};
  private mouseLocked: boolean = false;
  
  // Player
  private playerPosition: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  private playerVelocity: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  private isGrounded: boolean = false;
  private coyoteTime: number = 0;
  private jumpBuffer: number = 0;
  
  // Parkour mechanics
  private isSprinting: boolean = false;
  private isSliding: boolean = false;
  private isWallRunning: boolean = false;
  private wallRunTimer: number = 0;
  private slideTimer: number = 0;
  private isVaulting: boolean = false;
  private vaultTimer: number = 0;
  
  // Camera effects
  private cameraOffset: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  
  // Level elements
  private levelMeshes: THREE.Mesh[] = [];
  private collisionBoxes: { min: THREE.Vector3, max: THREE.Vector3 }[] = [];
  private checkpoints: THREE.Vector3[] = [];
  private finishPosition: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  private lastCheckpoint: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  
  constructor() {
    this.init();
  }
  
  private init() {
    // Get canvas
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    if (!this.canvas) {
      console.error('Canvas not found!');
      return;
    }
    
    // Set up renderer
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    // Set up scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky blue
    
    // Set up camera
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 1.6, 0); // Eye level height
    
    // Set up clock
    this.clock = new THREE.Clock();
    
    // Initialize lighting
    this.setupLighting();
    
    // Create level
    this.createLevel();
    
    // Set up event listeners
    this.setupEventListeners();
    
    // Set up UI
    this.setupUI();
    
    // Start game loop
    this.animate();
  }
  
  private setupLighting() {
    if (!this.scene) return;
    
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);
    
    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 1024;
    directionalLight.shadow.mapSize.height = 1024;
    this.scene.add(directionalLight);
  }
  
  private createLevel() {
    if (!this.scene) return;
    
    // Reset collision boxes
    this.collisionBoxes = [];
    // Reset checkpoints
    this.checkpoints = [];
    
    // Create large rooftop ground plane
    const groundSize = 20; // width in X
    const groundDepth = 20; // depth in Z (from z=0 to z=-20)
    const groundThickness = 1;
    const groundGeometry = new THREE.BoxGeometry(groundSize, groundThickness, groundDepth);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xf0f0f0 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.position.set(0, groundThickness / 2, -groundDepth / 2); // center at (0,0.5,-10)
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.levelMeshes.push(ground);
    this.addCollisionBox(ground);
    
    // Define constants for obstacles
    const GAP = 1.0; // gap under slide pipe
    const PIPE_HEIGHT = 0.5;
    const PIPE_WIDTH_X = 4;
    const PIPE_DEPTH_Z = 1;
    const WALL_HEIGHT = 1.0;
    const WALL_WIDTH_X = 2;
    const WALL_DEPTH_Z = 1;
    
    // Slide pipe at z = -5
    {
      const pipeGeometry = new THREE.BoxGeometry(PIPE_WIDTH_X, PIPE_HEIGHT, PIPE_DEPTH_Z);
      const pipeMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
      const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
      pipe.position.set(0, 1.0 + GAP + PIPE_HEIGHT / 2, -5); // bottom at y=1.0+GAP
      pipe.receiveShadow = true;
      this.scene.add(pipe);
      this.levelMeshes.push(pipe);
      this.addCollisionBox(pipe);
    }
    
    // Vault wall at z = -10
    {
      const wallGeometry = new THREE.BoxGeometry(WALL_WIDTH_X, WALL_HEIGHT, WALL_DEPTH_Z);
      const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
      const wall = new THREE.Mesh(wallGeometry, wallMaterial);
      wall.position.set(0, 1.0 + WALL_HEIGHT / 2, -10); // sits on rooftop (y=1.0 is top)
      wall.receiveShadow = true;
      this.scene.add(wall);
      this.levelMeshes.push(wall);
      this.addCollisionBox(wall);
    }
    
    // Second slide pipe at z = -15
    {
      const pipeGeometry = new THREE.BoxGeometry(PIPE_WIDTH_X, PIPE_HEIGHT, PIPE_DEPTH_Z);
      const pipeMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
      const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
      pipe.position.set(0, 1.0 + GAP + PIPE_HEIGHT / 2, -15);
      pipe.receiveShadow = true;
      this.scene.add(pipe);
      this.levelMeshes.push(pipe);
      this.addCollisionBox(pipe);
    }
    
    // Finish line at z = -20 (trigger, no collision)
    this.finishPosition.set(0, 1.0, -20);
    const finishGeometry = new THREE.BoxGeometry(2, 0.2, 2);
    const finishMaterial = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
    const finish = new THREE.Mesh(finishGeometry, finishMaterial);
    finish.position.copy(this.finishPosition);
    finish.position.y = 0.5; // sit on rooftop
    this.scene.add(finish);
    this.levelMeshes.push(finish);
    // No collision box for finish
    
    // Red markers for navigation (optional)
    const markerSize = 0.2;
    const markerHeight = 2.0;
    const markerGeometry = new THREE.BoxGeometry(markerSize, markerHeight, markerSize);
    const markerMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    // Marker at slide pipe
    const marker1 = new THREE.Mesh(markerGeometry, markerMaterial);
    marker1.position.set(0, markerHeight / 2, -5);
    this.scene.add(marker1);
    this.levelMeshes.push(marker1);
    // Marker at vault wall
    const marker2 = new THREE.Mesh(markerGeometry, markerMaterial);
    marker2.position.set(0, markerHeight / 2, -10);
    this.scene.add(marker2);
    this.levelMeshes.push(marker2);
    // Marker at second slide pipe
    const marker3 = new THREE.Mesh(markerGeometry, markerMaterial);
    marker3.position.set(0, markerHeight / 2, -15);
    this.scene.add(marker3);
    this.levelMeshes.push(marker3);
    // Marker at finish
    const marker4 = new THREE.Mesh(markerGeometry, markerMaterial);
    marker4.position.set(0, markerHeight / 2, -20);
    this.scene.add(marker4);
    this.levelMeshes.push(marker4);
    // Note: we could add collision boxes for markers but they are thin; we'll skip for simplicity.
    
    // Set up checkpoints
    this.checkpoints.push(new THREE.Vector3(0, 1, 0)); // start
    this.checkpoints.push(new THREE.Vector3(0, 1, -5)); // after first pipe
    this.checkpoints.push(new THREE.Vector3(0, 1, -10)); // after wall
    this.checkpoints.push(new THREE.Vector3(0, 1, -15)); // after second pipe
    this.checkpoints.push(this.finishPosition.clone()); // finish
    
    // Set last checkpoint to start
    this.lastCheckpoint.copy(this.checkpoints[0]);
  }
  
  private addCollisionBox(mesh: THREE.Mesh) {
    const box = new THREE.Box3().setFromObject(mesh);
    this.collisionBoxes.push({ min: box.min.clone(), max: box.max.clone() });
  }
  
  private setupEventListeners() {
    // Keyboard input
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      
      if (e.code === 'Escape') {
        this.togglePause();
      }
      
      if (e.code === 'KeyR' && this.state === GameState.PLAYING) {
        this.respawnAtCheckpoint();
      }
    });
    
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    
    // Mouse input for pointer lock
    if (this.canvas) {
      this.canvas.addEventListener('click', () => {
        if (this.state === GameState.PLAYING && !this.mouseLocked) {
          this.requestPointerLock();
        }
      });
    }
    
    window.addEventListener('pointerlockchange', () => {
      this.mouseLocked = document.pointerLockElement === this.canvas;
      if (!this.mouseLocked && this.state === GameState.PLAYING) {
        this.state = GameState.PAUSED;
      }
    });
    
    window.addEventListener('pointerlockerror', () => {
      console.error('Pointer lock failed');
    });
    
    // Resize
    window.addEventListener('resize', () => {
      if (this.camera) {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
      }
      if (this.renderer) {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      }
    });
  }
  
  private requestPointerLock() {
    if (this.canvas) {
      this.canvas.requestPointerLock();
    }
  }
  
  private togglePause() {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
    } else if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
    }
  }
  
  private setupUI() {
    const startBtn = document.getElementById('start-btn');
    const controlsBtn = document.getElementById('controls-btn');
    const restartBtn = document.getElementById('restart-btn');
    
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        this.startGame();
      });
    }
    
    if (controlsBtn) {
      controlsBtn.addEventListener('click', () => {
        const panel = document.getElementById('controls-panel');
        if (panel) {
          panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
        }
      });
    }
    
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        this.restartGame();
      });
    }
  }
  
  private startGame() {
    this.state = GameState.PLAYING;
    this.time = 0;
    this.playerPosition.set(0, 1, 0);
    this.playerVelocity.set(0, 0, 0);
    this.requestPointerLock();
    
    // Hide menu
    const menu = document.getElementById('menu');
    if (menu) {
      menu.style.display = 'none';
    }
    
    // Hide finish screen
    const finishScreen = document.getElementById('finish-screen');
    if (finishScreen) {
      finishScreen.style.display = 'none';
    }
  }
  
  private restartGame() {
    this.state = GameState.MENU;
    this.playerPosition.set(0, 1, 0);
    this.playerVelocity.set(0, 0, 0);
    
    // Show menu
    const menu = document.getElementById('menu');
    if (menu) {
      menu.style.display = 'block';
    }
    
    // Hide finish screen
    const finishScreen = document.getElementById('finish-screen');
    if (finishScreen) {
      finishScreen.style.display = 'none';
    }
  }
  
  private respawnAtCheckpoint() {
    this.playerPosition.copy(this.lastCheckpoint);
    this.playerVelocity.set(0, 0, 0);
    this.isGrounded = false;
  }
  
  private update(deltaTime: number) {
    if (this.state !== GameState.PLAYING) return;
    
    // Update time
    this.time += deltaTime;
    const timerElement = document.getElementById('timer');
    if (timerElement) {
      timerElement.textContent = this.time.toFixed(2);
    }
    
    // Handle input
    this.handleInput(deltaTime);
    
    // Update physics
    this.updatePhysics(deltaTime);
    
    // Update camera
    this.updateCamera(deltaTime);
    
    // Check for checkpoint
    this.checkCheckpoints();
    
    // Check for finish
    this.checkFinish();
    
    // Fall detection: if player falls too far below the world, respawn
    if (this.playerPosition.y < -10) {
      this.respawnAtCheckpoint();
    }
  }
  
  private handleInput(deltaTime: number) {
    const speed = this.isSprinting ? CONSTANTS.SPRINT_SPEED : CONSTANTS.MOVE_SPEED;
    
    // Movement
    const forward = new THREE.Vector3(0, 0, -1);
    const right = new THREE.Vector3(1, 0, 0);
    if (this.camera) {
      forward.applyEuler(new THREE.Euler(0, this.camera.rotation.y, 0));
      right.applyEuler(new THREE.Euler(0, this.camera.rotation.y, 0));
    }
    
    let moveDir = new THREE.Vector3(0, 0, 0);
    if (this.keys['KeyW']) moveDir.add(forward);
    if (this.keys['KeyS']) moveDir.sub(forward);
    if (this.keys['KeyA']) moveDir.sub(right);
    if (this.keys['KeyD']) moveDir.add(right);
    
    if (moveDir.length() > 0) {
      moveDir.normalize();
      moveDir.multiplyScalar(speed * deltaTime);
      
      // Apply movement
      this.playerPosition.add(moveDir);
      
      // Update sprint state
      this.isSprinting = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
    } else {
      this.isSprinting = false;
    }
    
    // Jump
    if (this.keys['Space']) {
      this.jumpBuffer = CONSTANTS.JUMP_BUFFER_TIME;
    } else {
      this.jumpBuffer = 0;
    }
    
    // Slide
    if ((this.keys['ControlLeft'] || this.keys['ControlRight']) && this.isGrounded && !this.isSliding) {
      this.isSliding = true;
      this.slideTimer = CONSTANTS.SLIDE_DURATION;
    }
    
    // Vault
    if (this.keys['KeyE'] && !this.isVaulting) {
      this.startVault();
    }
  }
  
  private startVault() {
    this.isVaulting = true;
    this.vaultTimer = 0.3; // Vault duration
    // We'll apply an impulse upward and forward
    this.playerVelocity.y = CONSTANTS.VAULT_FORCE;
    this.playerVelocity.z -= CONSTANTS.VAULT_FORCE * 0.5; // Assuming forward is negative Z
    // Note: we are simplifying; in a real vault we'd arc over the obstacle
  }
  
  private updatePhysics(deltaTime: number) {
    // Apply gravity
    if (!this.isGrounded) {
      this.playerVelocity.y -= CONSTANTS.GRAVITY * deltaTime;
    }
    
    // Handle jump buffer
    if (this.jumpBuffer > 0) {
      this.jumpBuffer -= deltaTime;
      if (this.isGrounded || this.coyoteTime > 0) {
        this.playerVelocity.y = CONSTANTS.JUMP_FORCE;
        this.isGrounded = false;
        this.coyoteTime = 0;
        this.jumpBuffer = 0;
      }
    }
    
    // Update coyote time
    if (this.isGrounded) {
      this.coyoteTime = CONSTANTS.COYOTE_TIME;
    } else {
      this.coyoteTime -= deltaTime;
    }
    
    // Update vault timer
    if (this.isVaulting) {
      this.vaultTimer -= deltaTime;
      if (this.vaultTimer <= 0) {
        this.isVaulting = false;
      }
    }
    
    // Apply velocity to get desired movement
    const desiredMovement = new THREE.Vector3(
      this.playerVelocity.x * deltaTime,
      this.playerVelocity.y * deltaTime,
      this.playerVelocity.z * deltaTime
    );
    
    // We'll handle collision in steps: first horizontal, then vertical
    let newPosition = this.playerPosition.clone();
    
    // Horizontal movement (XZ plane)
    const horizontalMove = new THREE.Vector3(desiredMovement.x, 0, desiredMovement.z);
    if (horizontalMove.length() > 0) {
      newPosition = this.moveWithCollision(newPosition, horizontalMove, true);
    }
    
    // Vertical movement (Y axis)
    const verticalMove = new THREE.Vector3(0, desiredMovement.y, 0);
    if (verticalMove.length() > 0) {
      newPosition = this.moveWithCollision(newPosition, verticalMove, false);
    }
    
    // Update player position
    this.playerPosition.copy(newPosition);
    
    // Reset vertical velocity if we are grounded (will be set by collision)
    // We'll set isGrounded based on collision result in moveWithCollision
    
    // Handle sliding friction
    if (this.isSliding) {
      this.playerVelocity.multiplyScalar(0.95);
      // Reduce collision height when sliding
      // This is handled by using PLAYER_SLIDE_HEIGHT in collision check
    }
    
    // Handle wall running (simplified: we'll just reduce gravity a bit if near a wall and moving fast)
    // We'll leave wall running for future improvement
    this.isWallRunning = false;
    this.wallRunTimer = 0;
  }
  
  private moveWithCollision(
    startPos: THREE.Vector3,
    move: THREE.Vector3,
    isHorizontal: boolean
  ): THREE.Vector3 {
    // We'll do a simple step: try the full move, if collision, try to slide along the collision
    // For simplicity, we'll just block the movement if there's a collision in the intended direction.
    // We'll split the move into small steps to avoid tunneling.
    const stepCount = 5;
    const stepMove = new THREE.Vector3(
      move.x / stepCount,
      move.y / stepCount,
      move.z / stepCount
    );
    
    let currentPos = startPos.clone();
    let collided = false;
    
    for (let i = 0; i < stepCount; i++) {
      const testPos = currentPos.clone().add(stepMove);
      if (this.testCollision(testPos, isHorizontal)) {
        collided = true;
        // If we collided, we stop this component of movement
        break;
      } else {
        currentPos.copy(testPos);
      }
    }
    
    // If we collided and this is horizontal movement, we might try to slide along the wall
    // For now, we just return the position before collision
    if (collided) {
      // We could try to move along the wall by removing the component that caused the collision
      // But for simplicity, we just return the position before the collision step
      return startPos;
    }
    
    return currentPos;
  }
  
  private testCollision(pos: THREE.Vector3, ignoreY: boolean): boolean {
    // Get the player's height based on state
    const height = this.isSliding ? CONSTANTS.PLAYER_SLIDE_HEIGHT : CONSTANTS.PLAYER_HEIGHT;
    const halfSize = CONSTANTS.PLAYER_SIZE / 2;
    
    // Player's AABB
    const playerMin = new THREE.Vector3(
      pos.x - halfSize,
      pos.y,
      pos.z - halfSize
    );
    const playerMax = new THREE.Vector3(
      pos.x + halfSize,
      pos.y + height,
      pos.z + halfSize
    );
    
    // Check against all collision boxes
    for (const box of this.collisionBoxes) {
      // If ignoring Y, we only check XZ overlap and assume Y is okay (for horizontal movement)
      // But we still need to check if we are not overlapping in Y when ignoringY is false.
      if (ignoreY) {
        // Check XZ overlap only
        if (
          playerMax.x >= box.min.x &&
          playerMin.x <= box.max.x &&
          playerMax.z >= box.min.z &&
          playerMin.z <= box.max.z
        ) {
          return true;
        }
      } else {
        // Full 3D check
        if (
          playerMax.x >= box.min.x &&
          playerMin.x <= box.max.x &&
          playerMax.y >= box.min.y &&
          playerMin.y <= box.max.y &&
          playerMax.z >= box.min.z &&
          playerMin.z <= box.max.z
        ) {
          return true;
        }
      }
    }
    
    return false;
  }
  
  private updateCamera(deltaTime: number) {
    // Reset camera offset each frame
    this.cameraOffset.set(0, 0, 0);
    
    // Apply effects
    if (this.isSliding) {
      this.cameraOffset.y = -0.8; // Crouch the camera
    }
    // Add a small bounce when landing based on vertical velocity
    if (this.isGrounded && this.playerVelocity.y < 0) {
      // We just landed, apply a small upward bounce to camera
      this.cameraOffset.y = Math.min(0.2, -this.playerVelocity.y * 0.1);
    }
    
    // Update camera position to follow player with offset
    if (this.camera) {
      const targetPosition = this.playerPosition.clone().add(new THREE.Vector3(0, 1.6, 0));
      this.camera.position.lerp(targetPosition, 0.1);
      
      // Apply camera offset for effects (crouch, jump, etc.)
      this.camera.position.add(this.cameraOffset);
      
      // Look at direction based on mouse movement (handled separately)
      // The camera rotation is updated via pointer lock input
    }
  }
  
  private checkCheckpoints() {
    const checkpointRadius = 2.0;
    for (const checkpoint of this.checkpoints) {
      if (this.playerPosition.distanceTo(checkpoint) < checkpointRadius) {
        // Check if this is a new checkpoint
        if (this.lastCheckpoint.distanceTo(checkpoint) > 0.1) {
          this.lastCheckpoint.copy(checkpoint);
          this.showCheckpointNotification();
        }
      }
    }
  }
  
  private showCheckpointNotification() {
    const checkpointText = document.getElementById('checkpoint-text');
    if (checkpointText) {
      checkpointText.style.display = 'block';
      setTimeout(() => {
        checkpointText.style.display = 'none';
      }, 1000);
    }
  }
  
  private checkFinish() {
    const finishRadius = 3.0;
    if (this.playerPosition.distanceTo(this.finishPosition) < finishRadius) {
      this.finishLevel();
    }
  }
  
  private finishLevel() {
    this.state = GameState.FINISHED;
    
    // Update best time
    if (this.bestTime === 0 || this.time < this.bestTime) {
      this.bestTime = this.time;
    }
    
    // Show finish screen
    const finishScreen = document.getElementById('finish-screen');
    const finalTime = document.getElementById('final-time');
    const bestTime = document.getElementById('best-time');
    
    if (finishScreen) {
      finishScreen.style.display = 'block';
    }
    if (finalTime) {
      finalTime.textContent = this.time.toFixed(2);
    }
    if (bestTime) {
      bestTime.textContent = `Best: ${this.bestTime.toFixed(2)}s`;
    }
  }
  
  private animate() {
    requestAnimationFrame(() => this.animate());
    
    if (this.clock) {
      const deltaTime = this.clock.getDelta();
      // Use deltaTime to prevent unused variable warning
      this.update(deltaTime);
      this.render();
      // Reference deltaTime to ensure it's marked as used
      return deltaTime;
    }
    return 0;
  }
  
  private render() {
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}

// Start the game when the window loads
window.addEventListener('load', () => {
  new ParkourGame();
});