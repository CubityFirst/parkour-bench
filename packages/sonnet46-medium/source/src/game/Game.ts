import * as THREE from 'three';
import { GameState } from './GameState';
import { Level } from '../world/Level';
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerController } from '../player/PlayerController';
import { PlayerPhysics } from '../player/PlayerPhysics';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

const FIXED_DT = 1 / 60;
const FALL_DEATH_Y = -20;

export class Game {
  private container: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private state!: GameState;
  private level!: Level;
  private collision!: CollisionWorld;
  private controller!: PlayerController;
  private physics!: PlayerPhysics;
  private fpCamera!: FirstPersonCamera;
  private hud!: HUD;
  private menu!: Menu;
  private audio!: AudioManager;

  private animId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private checkpointRespawnPos = new THREE.Vector3();
  private checkpointRespawnRot = 0;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  init() {
    this.state = new GameState();
    this.state.loadBest();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.container.appendChild(this.renderer.domElement);

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.fpCamera = new FirstPersonCamera(window.innerWidth / window.innerHeight);

    // Collision
    this.collision = new CollisionWorld();

    // Level
    this.level = new Level(this.scene, this.collision);
    this.level.build();

    // Player
    this.controller = new PlayerController(this.renderer.domElement);
    this.physics = new PlayerPhysics(this.collision);
    this.physics.respawn(this.level.spawn.position, this.level.spawn.rotation);
    this.fpCamera.yaw = this.level.spawn.rotation;

    this.checkpointRespawnPos.copy(this.level.spawn.position);
    this.checkpointRespawnRot = this.level.spawn.rotation;

    // Audio
    this.audio = new AudioManager();

    // UI
    this.hud = new HUD(this.container);
    this.menu = new Menu(this.container, this.state);

    this.menu.onStartGame = () => this.startGame();
    this.menu.onResumeGame = () => this.resume();
    this.menu.onRestartGame = () => this.restartGame();

    this.controller.onPointerLock = () => {
      if (this.state.phase === 'menu') this.startGame();
    };

    // Keyboard hooks
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') this.handleEscape();
      if (e.code === 'KeyR' && this.state.phase === 'playing') this.respawnAtCheckpoint();
    });

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.fpCamera.updateAspect(window.innerWidth / window.innerHeight);
    });

    this.lastTime = performance.now();
    this.loop();
  }

  private startGame() {
    this.state.phase = 'playing';
    this.state.timer = 0;
    this.state.checkpointIndex = 0;
    this.physics.respawn(this.level.spawn.position, this.level.spawn.rotation);
    this.fpCamera.yaw = this.level.spawn.rotation;
    this.checkpointRespawnPos.copy(this.level.spawn.position);
    this.checkpointRespawnRot = this.level.spawn.rotation;
    this.menu.hideMain();
    this.hud.show();
    this.renderer.domElement.requestPointerLock();
  }

  private restartGame() {
    this.menu.hidePause();
    this.startGame();
  }

  private resume() {
    this.state.phase = 'playing';
    this.menu.hidePause();
    this.renderer.domElement.requestPointerLock();
  }

  private handleEscape() {
    if (this.state.phase === 'playing') {
      this.state.phase = 'paused';
      document.exitPointerLock();
      this.menu.showPause();
    } else if (this.state.phase === 'paused') {
      this.resume();
    }
  }

  private respawnAtCheckpoint() {
    this.physics.respawn(this.checkpointRespawnPos, this.checkpointRespawnRot);
    this.fpCamera.yaw = this.checkpointRespawnRot;
  }

  private loop() {
    this.animId = requestAnimationFrame((t) => this.loop());
    const now = performance.now();
    const rawDt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (this.state.phase === 'playing') {
      this.accumulator += rawDt;
      while (this.accumulator >= FIXED_DT) {
        this.fixedUpdate(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }
      this.state.timer += rawDt;
    }

    this.level.update(this.state.timer);
    this.hud.update(this.state);
    this.renderer.render(this.scene, this.fpCamera.camera);
  }

  private fixedUpdate(dt: number) {
    this.controller.update(dt);

    // Camera mouse look
    if (this.controller.isLocked()) {
      const { dx, dy } = this.controller.consumeMouse();
      this.fpCamera.applyMouseDelta(dx, dy, this.state.sensitivity);
    }

    const forward = this.fpCamera.getForwardXZ();
    const right = this.fpCamera.getRightXZ();

    this.physics.update(
      dt,
      this.controller.input,
      forward,
      right,
      () => this.controller.consumeJump(),
      () => this.controller.consumeVault(),
      () => this.audio.jump(),
      (vel) => this.audio.land(vel),
      () => this.audio.slide(),
      () => this.audio.jump()
    );

    // Camera update
    this.fpCamera.update(
      this.physics.position,
      dt,
      this.physics.speed,
      this.physics.state === 'grounded' || this.physics.state === 'sliding',
      this.controller.input.sprint,
      this.physics.state === 'sliding',
      this.physics.wallRunSide,
      this.state.reducedMotion,
      this.physics.justLanded ? this.physics.lastLandVel : 0
    );

    // Audio
    const spd = this.physics.speed;
    this.audio.wind(spd);
    const grounded = this.physics.state === 'grounded';
    this.audio.footstep(dt, spd, grounded);

    // Fall death
    if (this.physics.position.y < FALL_DEATH_Y) {
      this.respawnAtCheckpoint();
    }

    // Checkpoint detection
    const newIdx = this.level.checkpoints.check(this.physics.position, this.state.checkpointIndex);
    if (newIdx > this.state.checkpointIndex) {
      this.state.checkpointIndex = newIdx;
      this.level.checkpoints.activateCheckpoint(newIdx);
      const cp = this.level.checkpoints.checkpoints[newIdx];
      this.checkpointRespawnPos.copy(cp.position);
      this.hud.showCheckpoint(`CHECKPOINT ${newIdx + 1}`);
      this.audio.checkpoint();
    }

    // Finish line
    const distToFinish = this.physics.position.distanceTo(this.level.finishPosition);
    if (distToFinish < 3) {
      this.finishLevel();
    }
  }

  private finishLevel() {
    if (this.state.phase !== 'playing') return;
    const t = this.state.timer;
    this.state.saveBest(t);
    this.state.phase = 'finished';
    document.exitPointerLock();
    this.hud.hide();
    this.menu.showFinish(t, this.state.bestTime);
    this.audio.finish();
  }
}
