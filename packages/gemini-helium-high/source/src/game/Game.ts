import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { PlayerController } from '../player/PlayerController';
import { getHorizontalSpeed, PHYSICS } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { CheckpointManager } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { buildLevel, LevelBuildResult } from '../world/Level';
import {
  createDaylightEnvTexture,
  createMaterialLibrary,
  createSkyDome,
  MaterialLibrary,
} from '../world/Materials';
import {
  GamePhase,
  GameSettings,
  loadBestTime,
  loadSettings,
  RunStats,
  saveBestTime,
  saveSettings,
} from './GameState';

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly mats: MaterialLibrary;
  private readonly city: CityGenerator;
  private readonly level: LevelBuildResult;
  private readonly envRT: THREE.WebGLRenderTarget;
  private readonly checkpoints: CheckpointManager;
  private readonly audio: AudioManager;
  private readonly player: PlayerController;
  private readonly hud: HUD;
  private readonly menu: Menu;

  private phase: GamePhase = 'menu';
  private settings: GameSettings;
  private bestTime: number | null;
  private elapsedTime = 0;
  private respawns = 0;
  private isNewBest = false;

  private rafId = 0;
  private lastFrameTime = 0;
  private accumulator = 0;
  private worldTime = 0;
  private disposed = false;

  private readonly onResizeBound: () => void;
  private readonly onGlobalKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onCanvasClickBound: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    hudContainer: HTMLElement,
    menuContainer: HTMLElement,
    speedLines: HTMLElement,
  ) {
    this.canvas = canvas;
    this.settings = loadSettings();
    this.bestTime = loadBestTime();

    // Renderer configured for crisp bright Mirror's Edge tone & smooth 60 FPS
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Bright daylight scene with pale blue atmospheric distance haze
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7fc8f8');
    this.scene.fog = new THREE.FogExp2('#d8edff', 0.0020);

    // Procedural daylight environment map so glass skyscrapers gleam bright sky-blue
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envRaw = createDaylightEnvTexture();
    this.envRT = pmrem.fromEquirectangular(envRaw);
    this.scene.environment = this.envRT.texture;
    envRaw.dispose();
    pmrem.dispose();

    // Sky dome with glowing sun & soft procedural clouds
    const sky = createSkyDome();
    this.scene.add(sky);

    // Crisp sunlit lighting with cool sky-blue shadow fill (like reference images)
    const hemi = new THREE.HemisphereLight('#a8dcff', '#7d98b3', 1.18);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight('#fffaf0', 2.55);
    this.sunLight.position.set(42, 86, -40);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Materials, city skyline, and complete 6-section parkour level
    this.mats = createMaterialLibrary();
    this.city = new CityGenerator(this.mats);
    this.scene.add(this.city.group);

    this.level = buildLevel(this.mats);
    this.scene.add(this.level.group);

    // Checkpoints
    this.checkpoints = new CheckpointManager(
      this.scene,
      this.level.world,
      this.mats,
      this.level.startSpawn,
      this.level.startYaw,
    );

    // Procedural Web Audio API manager
    this.audio = new AudioManager();
    this.audio.setVolume(this.settings.volume);

    // First-person player controller & camera
    this.player = new PlayerController(
      this.level.world,
      this.audio,
      this.level.startSpawn,
      this.level.startYaw,
      window.innerWidth / window.innerHeight,
    );
    this.player.setSensitivity(this.settings.mouseSensitivity);
    this.player.setCallbacks(
      () => {
        if (this.phase === 'playing') {
          this.pause();
        }
      },
      () => {
        if (this.phase === 'playing') {
          this.respawnAtCheckpoint();
        }
      },
    );
    this.scene.add(this.player.fpsCamera.camera);

    // UI
    this.hud = new HUD(hudContainer, speedLines);
    this.menu = new Menu(menuContainer, this.settings, {
      onStart: () => this.startNewRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resume();
      },
      onRestartLevel: () => this.startNewRun(),
      onReturnToMenu: () => this.returnToMenu(),
      onSettingsChange: (next) => this.applySettings(next),
    });

    this.menu.showMainMenu(this.bestTime);

    this.onResizeBound = this.handleResize.bind(this);
    this.onGlobalKeyDownBound = this.handleGlobalKeyDown.bind(this);
    this.onCanvasClickBound = this.handleCanvasClick.bind(this);

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onGlobalKeyDownBound);
    this.canvas.addEventListener('click', this.onCanvasClickBound);

    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  private applySettings(next: GameSettings): void {
    this.settings = next;
    this.player.setSensitivity(next.mouseSensitivity);
    this.audio.setVolume(next.volume);
    saveSettings(next);
  }

  private requestPointerLock(): void {
    try {
      if (this.canvas.requestPointerLock) {
        const res = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Gracefully continue if pointer lock is blocked/unavailable (e.g., headless tests)
          });
        }
      }
    } catch {
      // Ignore pointer lock rejection
    }
  }

  private exitPointerLock(): void {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.checkpoints.reset();
    this.elapsedTime = 0;
    this.respawns = 0;
    this.isNewBest = false;
    this.player.respawn(this.level.startSpawn, this.level.startYaw);
    this.player.clearInputs();
    this.phase = 'playing';
    this.menu.hide();
    this.hud.setVisible(true);
    this.requestPointerLock();
  }

  public resume(): void {
    this.audio.unlock();
    this.phase = 'playing';
    this.menu.hide();
    this.hud.setVisible(true);
    this.requestPointerLock();
  }

  public pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.player.clearInputs();
    this.audio.silenceLoops();
    this.hud.setVisible(false);
    this.exitPointerLock();
    this.menu.showPauseMenu();
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.player.clearInputs();
    this.audio.silenceLoops();
    this.hud.setVisible(false);
    this.exitPointerLock();
    this.menu.showMainMenu(this.bestTime);
  }

  private respawnAtCheckpoint(): void {
    const cp = this.checkpoints.getRespawnPoint();
    this.player.respawn(cp.position, cp.yaw);
    this.respawns += 1;
    this.audio.silenceLoops();
  }

  private finishLevel(): void {
    this.phase = 'finished';
    this.player.clearInputs();
    this.audio.silenceLoops();
    this.audio.playFinish();
    this.hud.setVisible(false);
    this.exitPointerLock();

    if (this.bestTime === null || this.elapsedTime < this.bestTime) {
      this.bestTime = this.elapsedTime;
      this.isNewBest = true;
      saveBestTime(this.bestTime);
    } else {
      this.isNewBest = false;
    }

    this.menu.showFinishScreen(this.buildStats());
  }

  private buildStats(): RunStats {
    const speed = getHorizontalSpeed(this.player.state.velocity);
    return {
      elapsedTime: this.elapsedTime,
      bestTime: this.bestTime,
      checkpointIndex: this.checkpoints.currentIndex,
      totalCheckpoints: this.checkpoints.beacons.length,
      sectionName: this.checkpoints.getCurrentSectionName(),
      respawns: this.respawns,
      speed,
      isSprinting: speed > 9.0,
      activeAction: this.player.getActionLabel(),
      contextHint: this.player.getContextualHint(),
      isNewBest: this.isNewBest,
    };
  }

  private handleGlobalKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape' && !e.repeat) {
      if (this.phase === 'playing') {
        this.pause();
      } else if (this.phase === 'paused' && !this.menu.isShowingControls()) {
        this.resume();
      }
    }
  }

  private handleCanvasClick(): void {
    if (this.phase === 'playing' && !this.player.isLocked()) {
      this.requestPointerLock();
    }
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.player.fpsCamera.resize(w / h);
  }

  private updateSunFollow(target: THREE.Vector3): void {
    this.sunLight.position.set(target.x + 42, target.y + 66, target.z + 24);
    this.sunLight.target.position.copy(target);
    this.sunLight.target.updateMatrixWorld();
  }

  private loop(now: number): void {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame((t) => this.loop(t));

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.worldTime += dt;

    // Animate fluttering rooftop flags & finish portal beacon
    this.city.update(this.worldTime);
    for (let i = 0; i < this.level.finishSpinners.length; i++) {
      const obj = this.level.finishSpinners[i];
      obj.rotation.y += dt * (i === 0 ? 1.4 : -0.9);
      obj.rotation.x += dt * (i === 1 ? 0.65 : 0.0);
    }

    if (this.phase === 'playing') {
      this.player.fpsCamera.setViewmodelVisible(true);
      this.elapsedTime += dt;
      this.accumulator += dt;
      while (this.accumulator >= PHYSICS.fixedDt) {
        this.player.fixedUpdate(PHYSICS.fixedDt);
        this.accumulator -= PHYSICS.fixedDt;
      }

      // Checkpoints
      const reached = this.checkpoints.update(this.player.state.position, this.worldTime);
      if (reached) {
        this.audio.playCheckpoint();
        this.hud.showCheckpointToast(reached.name);
      }

      // Fall respawn
      if (this.player.state.position.y < this.level.world.killY) {
        this.respawnAtCheckpoint();
      }

      // Finish line trigger
      if (this.level.world.isInsideFinish(this.player.state.position)) {
        this.finishLevel();
      }

      this.player.updateVisuals(this.settings, dt);
      this.updateSunFollow(this.player.state.position);
      this.hud.update(this.buildStats(), this.settings.reduceMotion, dt);
    } else if (this.phase === 'menu') {
      this.player.fpsCamera.setViewmodelVisible(false);
      // Sweeping scenic camera framing the white rooftop, red zipline tower & skyline beside the menu card
      const sway = Math.sin(this.worldTime * 0.24) * 3.2;
      const bob = Math.sin(this.worldTime * 0.36) * 0.45;
      const cam = this.player.fpsCamera.camera;
      cam.position.set(1.6 + sway, 45.6 + bob, -187.5);
      cam.lookAt(-3.6, 42.2, -214.0);
      this.updateSunFollow(new THREE.Vector3(0, 41.2, -206));
    } else if (this.phase === 'finished') {
      this.player.fpsCamera.setViewmodelVisible(false);
      // Celebratory slow orbit looking toward the red finish portal & skyline
      const angle = this.worldTime * 0.28;
      const cam = this.player.fpsCamera.camera;
      cam.position.set(Math.sin(angle) * 14, 38.5, -700 + Math.cos(angle) * 6);
      cam.lookAt(0, 35.0, -716);
      this.updateSunFollow(new THREE.Vector3(0, 30.0, -714));
    }

    this.renderer.render(this.scene, this.player.fpsCamera.camera);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onGlobalKeyDownBound);
    this.canvas.removeEventListener('click', this.onCanvasClickBound);
    this.player.dispose();
    this.city.dispose();
    this.level.dispose();
    this.mats.dispose();
    this.envRT.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
