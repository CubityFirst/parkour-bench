import * as THREE from 'three';
import { GameState } from './GameState';
import { PlayerController } from '../player/PlayerController';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { CheckpointSystem } from '../world/Checkpoints';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

export class Game {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private state: GameState;
  private player: PlayerController;
  private collision: CollisionWorld;
  private level: Level;
  private city: CityGenerator;
  private checkpoints: CheckpointSystem;
  private hud: HUD;
  private menu: Menu;
  private audio: AudioManager;

  private clock = new THREE.Clock();
  private accumulator = 0;
  private readonly FIXED_DT = 1 / 60;
  private gameTime = 0;

  private pointerLocked = false;
  private wasSliding = false;
  private wasGrounded = true;

  constructor(container: HTMLElement) {
    this.container = container;
    this.state = new GameState();

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.collision = new CollisionWorld();
    this.checkpoints = new CheckpointSystem(this.scene);
    this.player = new PlayerController(this.collision);
    this.level = new Level(this.scene, this.collision, this.checkpoints);
    this.city = new CityGenerator(this.scene);
    this.hud = new HUD(this.container);
    this.menu = new Menu(this.container, this.state);
    this.audio = new AudioManager();
  }

  init(): void {
    this.setupScene();
    this.setupLighting();
    this.level.build();
    this.city.generate();
    this.player.init();
    this.audio.init();

    this.applySettings();
    this.setupEvents();
    this.setupMenuCallbacks();

    this.player.reset(this.level.getStartPosition());
    this.animate();
  }

  private setupScene(): void {
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 100, 600);
  }

  private setupLighting(): void {
    const ambient = new THREE.HemisphereLight(0x87ceeb, 0x444444, 0.6);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(50, 100, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 400;
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0x87ceeb, 0.3);
    fill.position.set(-30, 50, -30);
    this.scene.add(fill);
  }

  private setupEvents(): void {
    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('click', this.onClick);
    document.addEventListener('keydown', this.onKeyDown);
  }

  private onResize = (): void => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.player.camera.resize();
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;

    if (!this.pointerLocked && this.state.phase === 'playing') {
      this.pause();
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.pointerLocked && this.state.phase === 'playing') {
      this.player.handleMouseMove(e.movementX, e.movementY);
    }
  };

  private onClick = (): void => {
    if (this.state.phase === 'playing' && !this.pointerLocked) {
      this.renderer.domElement.requestPointerLock();
      this.audio.resume();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      if (this.state.phase === 'playing') {
        this.pause();
      } else if (this.state.phase === 'paused') {
        this.resume();
      }
    }

    if (e.code === 'KeyR' && this.state.phase === 'playing') {
      this.respawnAtCheckpoint();
    }
  };

  private setupMenuCallbacks(): void {
    this.menu.setOnStartGame(() => {
      this.startGame();
    });

    this.menu.setOnResumeGame(() => {
      this.resume();
    });

    this.menu.setOnRestartGame(() => {
      this.restartGame();
    });

    this.menu.setOnSettingsChange(() => {
      this.applySettings();
    });
  }

  private applySettings(): void {
    this.player.camera.setSensitivity(this.state.settings.mouseSensitivity);
    this.player.camera.setCameraMotion(this.state.settings.cameraMotion);
  }

  private startGame(): void {
    this.state.phase = 'playing';
    this.state.reset();
    this.checkpoints.reset();
    this.player.reset(this.level.getStartPosition());
    this.hud.show();
    this.menu.showClickToStart();
    this.renderer.domElement.requestPointerLock();
    this.audio.resume();
  }

  private restartGame(): void {
    this.state.reset();
    this.checkpoints.reset();
    this.player.reset(this.level.getStartPosition());
    this.state.phase = 'playing';
    this.hud.show();
    this.renderer.domElement.requestPointerLock();
    this.audio.resume();
  }

  private respawnAtCheckpoint(): void {
    const spawnPos = this.checkpoints.getSpawnPosition(this.state.currentCheckpoint);
    this.player.reset(spawnPos);
  }

  private pause(): void {
    this.state.phase = 'paused';
    document.exitPointerLock();
    this.menu.showPause();
  }

  private resume(): void {
    this.state.phase = 'playing';
    this.menu.hidePause();
    this.renderer.domElement.requestPointerLock();
  }

  private finish(): void {
    this.state.phase = 'finished';
    document.exitPointerLock();
    this.hud.hide();
    this.menu.showFinish(this.state.timer);
    this.audio.playFinish();
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.1);

    if (this.state.phase === 'playing' && this.pointerLocked) {
      this.accumulator += delta;

      while (this.accumulator >= this.FIXED_DT) {
        this.fixedUpdate(this.FIXED_DT);
        this.accumulator -= this.FIXED_DT;
      }

      this.state.timer += delta;
      this.hud.updateTimer(this.state.timer);
      this.hud.updateSpeed(this.player.getSpeed(), 14);

      this.updateAudio(delta);
    }

    this.renderer.render(this.scene, this.player.camera.camera);
  };

  private fixedUpdate(dt: number): void {
    this.player.update(dt);
    this.gameTime += dt;

    const pos = this.player.getPosition();
    const result = this.checkpoints.checkPlayerPosition(pos, this.state.currentCheckpoint);

    if (result.newCheckpoint !== null) {
      this.state.currentCheckpoint = result.newCheckpoint;
      this.hud.showCheckpoint();
      this.audio.playCheckpoint();
    }

    if (result.finished) {
      this.finish();
    }

    if (pos.y < -20) {
      this.respawnAtCheckpoint();
    }
  }

  private updateAudio(_dt: number): void {
    const state = this.player.physics.state;
    const speed = this.player.getSpeed();

    if (state.grounded && speed > 2 && !state.sliding) {
      this.audio.playFootstep(speed, this.gameTime);
    }

    if (!this.wasGrounded && state.grounded) {
      const impact = Math.min(1, Math.abs(this.player.physics.state.velocity.y) / 15);
      this.audio.playLand(impact);
    }

    if (!this.wasSliding && state.sliding) {
      this.audio.playSlide();
    }

    if (state.velocity.y > 5 && this.wasGrounded) {
      this.audio.playJump();
    }

    this.wasSliding = state.sliding;
    this.wasGrounded = state.grounded;
  }
}
