import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { PlayerController } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { CheckpointSystem } from '../world/Checkpoints';
import { buildBackgroundCity } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { LevelBuilder } from '../world/Level';
import { createMaterials, createSkyDome, GameMaterials } from '../world/Materials';
import { GameSettings, GameState } from './GameState';

const FIXED_DT = 1 / 120;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private materials: GameMaterials;
  private levelBuilder: LevelBuilder;
  private collisionWorld = new CollisionWorld();
  private checkpoints = new CheckpointSystem();
  private state = new GameState();
  private audio = new AudioManager();
  private player: PlayerController;
  private hud: HUD;
  private menu: Menu;

  private sunLight: THREE.DirectionalLight;
  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private currentHint: string | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    hudRoot: HTMLElement,
    menuRoot: HTMLElement
  ) {
    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // 2. Scene & Atmospheric Haze
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd9ecfc, 0.0024);

    // 3. Sky Dome
    this.scene.add(createSkyDome());

    // 4. Lighting (Bright crisp sunlight + cool sky hemisphere bounce)
    const hemi = new THREE.HemisphereLight(0xdbf0ff, 0x8ea4ba, 0.95);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfffaf0, 1.85);
    this.sunLight.position.set(45, 85, 30);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    const d = 55;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // 5. Materials, Level, and Background City
    this.materials = createMaterials();
    this.levelBuilder = new LevelBuilder(this.materials, this.collisionWorld, this.checkpoints);
    this.scene.add(this.levelBuilder.build());
    this.scene.add(buildBackgroundCity(this.materials));

    // 6. Player Controller
    this.player = new PlayerController(canvas, window.innerWidth / window.innerHeight, {
      onRestartCheckpoint: () => this.respawnAtCheckpoint(),
      onPauseRequested: () => {
        if (this.state.mode === 'playing') this.pauseGame();
      },
      onPointerLockChange: (locked) => {
        if (!locked && this.state.mode === 'playing') {
          this.pauseGame();
        }
      },
    });
    this.scene.add(this.player.cameraController.camera);
    this.applySettings(this.state.settings);

    // 7. UI
    this.hud = new HUD(hudRoot);
    this.menu = new Menu(menuRoot, this.state.settings, {
      onStart: () => this.startNewRun(),
      onResume: () => this.resumeGame(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resumeGame();
      },
      onRestartLevel: () => this.startNewRun(),
      onMainMenu: () => this.showMainMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });

    // Initial spawn for scenic menu backdrop
    this.respawnAtCheckpoint();
    this.menu.showMain();

    window.addEventListener('resize', this.handleResize);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private applySettings(settings: GameSettings): void {
    this.state.settings = settings;
    this.state.saveSettings();
    this.player.cameraController.sensitivity = 0.0022 * settings.sensitivity;
    this.player.cameraController.reducedMotion = settings.reducedMotion;
  }

  private startNewRun(): void {
    this.audio.unlock();
    this.checkpoints.resetAll();
    this.state.elapsedTime = 0;
    this.respawnAtCheckpoint();
    this.state.mode = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.player.setActive(true);
    this.player.requestPointerLock();
  }

  private resumeGame(): void {
    this.audio.unlock();
    this.state.mode = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.player.setActive(true);
    this.player.requestPointerLock();
  }

  private pauseGame(): void {
    this.state.mode = 'paused';
    this.player.setActive(false);
    this.player.exitPointerLock();
    this.audio.silenceWind();
    this.hud.setVisible(false);
    this.menu.showPause();
  }

  private showMainMenu(): void {
    this.state.mode = 'menu';
    this.player.setActive(false);
    this.player.exitPointerLock();
    this.audio.silenceWind();
    this.hud.setVisible(false);
    this.checkpoints.resetAll();
    this.respawnAtCheckpoint();
    this.menu.showMain();
  }

  private finishRun(): void {
    this.state.mode = 'finished';
    this.player.setActive(false);
    this.player.exitPointerLock();
    this.audio.silenceWind();
    this.audio.playFinish();
    this.hud.setVisible(false);

    const isNewBest = this.state.recordCompletionTime(this.state.elapsedTime);
    this.menu.showFinish(this.state.elapsedTime, this.state.bestTime, isNewBest);
  }

  private respawnAtCheckpoint(): void {
    const spawn = this.checkpoints.getCurrentSpawn();
    this.player.respawn(spawn.position, spawn.yaw);
  }

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.player.cameraController.resize(w / h);
  };

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);

    const frameDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.state.mode === 'playing') {
      this.state.elapsedTime += frameDt;
      this.accumulator += frameDt;

      while (this.accumulator >= FIXED_DT) {
        const events = this.player.fixedUpdate(this.collisionWorld, FIXED_DT);
        if (events.jumped) this.audio.playJump();
        if (events.landedSpeed > 3.2) this.audio.playLand(events.landedSpeed);
        if (events.slideStarted) this.audio.playSlide();
        if (events.vaultStarted || events.mantleStarted) this.audio.playJump();

        // Check fall respawn
        if (this.player.state.position.y < this.checkpoints.fallThresholdY) {
          this.respawnAtCheckpoint();
        }

        // Check checkpoints & finish line
        const progress = this.checkpoints.checkProgress(this.player.state.position);
        this.currentHint = progress.hint;
        if (progress.newCheckpoint) {
          this.audio.playCheckpoint();
          this.hud.showCheckpointNotification(progress.newCheckpoint.name);
        }
        if (progress.finished) {
          this.finishRun();
          break;
        }

        this.accumulator -= FIXED_DT;
      }

      this.player.updateVisuals(frameDt);
      this.audio.updateMovementAudio(
        this.player.state.grounded,
        this.player.state.sliding,
        this.player.state.wallRunning,
        this.player.state.horizontalSpeed,
        frameDt
      );
      this.hud.update(this.state.elapsedTime, this.player.state.horizontalSpeed, this.currentHint);
    } else {
      this.accumulator = 0;
    }

    // Keep directional shadow frustum centered near player for crisp shadows along the entire 400m course
    const px = this.player.state.position.x;
    const pz = this.player.state.position.z;
    this.sunLight.position.set(px + 42, 82, pz + 28);
    this.sunLight.target.position.set(px, 0, pz - 10);
    this.sunLight.target.updateMatrixWorld();

    this.renderer.render(this.scene, this.player.cameraController.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.player.dispose();
    this.levelBuilder.dispose();
    this.materials.dispose();
    this.renderer.dispose();
  }
}
