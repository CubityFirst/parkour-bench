import * as THREE from 'three';
import { PlayerController } from '../player/PlayerController';
import { Level } from '../world/Level';
import { Checkpoints } from '../world/Checkpoints';
import { HUD } from '../ui/HUD';
import { AudioManager } from '../audio/AudioManager';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private player: PlayerController;
  private level: Level;
  private checkpoints: Checkpoints;
  private hud: HUD;
  private audio: AudioManager;
  private clock: THREE.Clock;
  private startTime: number = 0;
  private isPaused = false;
  private isGameComplete = false;

  init(): void {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(this.renderer.domElement);

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87CEEB); // Sky blue

    // Camera
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 1.6, 0);

    // Lights
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(50, 80, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 200;
    sun.shadow.radius = 4;
    this.scene.add(sun);

    const hemisphere = new THREE.HemisphereLight(0xffffff, 0x4488ff, 0.4);
    hemisphere.position.set(50, 50, -50);
    this.scene.add(hemisphere);

    // Player
    this.player = new PlayerController(this.scene, this.renderer);
    this.player.init(this.camera);

    // Level
    this.level = new Level(this.scene);
    this.level.generate();

    // Checkpoints
    this.checkpoints = new Checkpoints(this.scene, this.player);
    const checkpointPositions = this.level.checkpoints.map(cp => cp.clone());
    this.checkpoints.initializeCheckpoints(checkpointPositions);

    // Audio
    this.audio = new AudioManager();
    this.audio.init(this.camera);

    // HUD
    this.hud = new HUD(this);
    this.hud.init();

    // Resize handler
    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });

    // Start time
    this.startTime = performance.now();

    // Start loop
    this.animate();
  }

  /** Check if game is paused */
  public getIsPaused(): boolean {
    return this.isPaused;
  }

  /** Pause the game */
  public pause(): void {
    this.isPaused = true;
    console.log('Game paused');
  }

  /** Resume the game */
  public resume(): void {
    this.isPaused = false;
    console.log('Game resumed');
  }

  /** Restart the level from current checkpoint */
  public restart(): void {
    // Reset player position and physics
    this.checkpoints.reset();
    this.player.reset();
    this.startTime = performance.now();
    this.isGameComplete = false;
    this.hud.dispose();
    this.hud.init();
    console.log('Level restarted from checkpoint');
  }

  /** Check if game is complete */
  public getIsGameComplete(): boolean {
    return this.isGameComplete;
  }

  /** Set game complete state */
  public setGameComplete(value: boolean): void {
    this.isGameComplete = value;
  }

  private animate(): void {
    requestAnimationFrame(() => this.animate());

    const delta = this.clock.getDelta();
    
    // Only update if not paused and game not complete
    if (!this.isPaused && !this.isGameComplete) {
      // Step 1: Set input from keys (WASD, sprint, slide, vault)
      this.player.setInputFromKeys();
      
      // Step 2: Get collision data from level
      const collision = this.level.getCollisionData(this.player.getPosition());
      
      // Step 3: Update physics with collision results
      this.physicsUpdate(delta, collision);
      
      // Step 4: Update checkpoints
      this.checkpoints.activateCheckpoint(this.player.getPosition());
      
      // Step 5: Check if player crossed finish line
      if (this.level.checkFinish(this.player.getPosition()) && !this.isGameComplete) {
        this.onLevelComplete();
      }
    }

    // Update HUD timer
    this.hud?.updateDisplay();

    // Render
    this.renderer.render(this.scene, this.camera);
  }

  private physicsUpdate(delta: number, collision: {
    forward: boolean;
    backward: boolean;
    left: boolean;
    right: boolean;
    canJump: boolean;
    ledgeAvailable: THREE.Vector3 | null;
    wallNormal: THREE.Vector3 | null;
  }): void {
    // Get the physics system and set collision
    const physics = this.player.getPhysics();
    
    // Set collision results
    physics.setCollision(
      collision.forward,
      collision.backward,
      collision.left,
      collision.right,
      collision.canJump,
      collision.ledgeAvailable,
      collision.wallNormal
    );
    
    // Update physics (integrate position, apply gravity, etc.)
    physics.update(delta);
  }

  private onLevelComplete(): void {
    // Get elapsed time
    const elapsedMs = performance.now() - this.startTime;
    const elapsedSeconds = Math.floor(elapsedMs / 1000);
    
    // Get best time
    const bestTime = this.checkpoints.getBestTime();
    
    // Save new best time if applicable
    if (bestTime === null || elapsedSeconds < bestTime) {
      this.checkpoints.saveBestTime(elapsedSeconds);
    }
    
    // Show finish screen via HUD
    this.hud?.showLevelComplete(bestTime, elapsedSeconds);
    
    // Play completion sound
    this.audio.playCompletion();
    
    // Mark game as complete
    this.setGameComplete(true);
  }

  dispose(): void {
    this.renderer.dispose();
    this.level.dispose();
    this.checkpoints.dispose();
    this.hud.dispose();
    this.audio.dispose();
  }
}