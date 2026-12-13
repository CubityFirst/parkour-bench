import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { PlayerController } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { CheckpointManager } from '../world/Checkpoints';
import { CityBuildResult, buildBackgroundCity } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { LevelBuildResult, buildLevel } from '../world/Level';
import { MaterialPalette, createMaterialPalette, createSkyDome } from '../world/Materials';
import {
  GameMode,
  GameSettings,
  loadBestTime,
  loadSettings,
  saveBestTime,
  saveSettings,
} from './GameState';

const FIXED_DT = 1 / 120;
const MAX_FRAME_DT = 0.05;

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly materials: MaterialPalette;
  private readonly collisionWorld: CollisionWorld;
  private readonly checkpoints: CheckpointManager;
  private readonly level: LevelBuildResult;
  private readonly city: CityBuildResult;
  private readonly skyDome: THREE.Mesh;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly player: PlayerController;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio: AudioManager;

  private mode: GameMode = 'menu';
  private settings: GameSettings;
  private runTime = 0;
  private accumulator = 0;
  private lastTimestamp = 0;
  private rafId = 0;
  private menuOrbitAngle = 0;

  private readonly onResizeBound: () => void;
  private readonly onGlobalKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onCanvasClickBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.settings = loadSettings();

    // Renderer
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
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Scene & bright atmospheric distance haze
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xcde6fb, 0.0022);

    // Lighting — crisp Mirror's Edge high-noon sun + cool sky hemisphere bounce
    const sunDir = new THREE.Vector3(0.55, 0.78, 0.3).normalize();
    this.skyDome = createSkyDome(sunDir);
    this.scene.add(this.skyDome);

    const hemiLight = new THREE.HemisphereLight(0xbce0ff, 0xd8e2ec, 0.92);
    this.scene.add(hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffaf0, 1.85);
    this.sunLight.position.copy(sunDir).multiplyScalar(120);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const shadowBound = 65;
    this.sunLight.shadow.camera.left = -shadowBound;
    this.sunLight.shadow.camera.right = shadowBound;
    this.sunLight.shadow.camera.top = shadowBound;
    this.sunLight.shadow.camera.bottom = -shadowBound;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Materials & World
    this.materials = createMaterialPalette();
    this.collisionWorld = new CollisionWorld();
    this.checkpoints = new CheckpointManager();
    this.level = buildLevel(this.collisionWorld, this.checkpoints, this.materials);
    this.city = buildBackgroundCity(this.materials);
    this.scene.add(this.level.group);
    this.scene.add(this.city.group);

    // Audio
    this.audio = new AudioManager();
    this.audio.setEnabled(this.settings.audioEnabled);

    // Player
    this.player = new PlayerController(
      this.canvas,
      this.level.spawnPosition,
      this.level.spawnYaw,
      window.innerWidth / window.innerHeight,
      this.settings,
      {
        onPointerLockChange: (locked) => {
          if (!locked && this.mode === 'playing') {
            this.pauseGame();
          }
        },
        onRespawnRequested: () => {
          if (this.mode === 'playing') {
            this.respawnAtCheckpoint();
          }
        },
      }
    );
    this.scene.add(this.player.fpCamera.camera);
    this.scene.add(this.player.fpCamera.bodyGroup);

    // UI
    this.hud = new HUD();
    this.hud.setSection(this.checkpoints.getCurrentCheckpoint().sectionLabel);
    this.menu = new Menu(this.settings, loadBestTime(), {
      onStartGame: () => this.startNewRun(),
      onResumeGame: () => this.resumeGame(),
      onRespawnCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resumeGame();
      },
      onRestartLevel: () => this.startNewRun(),
      onReturnMainMenu: () => this.returnToMainMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });

    this.menu.setMode('menu');
    this.hud.setVisible(false);

    // Listeners
    this.onResizeBound = this.onResize.bind(this);
    this.onGlobalKeyDownBound = this.onGlobalKeyDown.bind(this);
    this.onCanvasClickBound = this.onCanvasClick.bind(this);

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onGlobalKeyDownBound);
    this.canvas.addEventListener('click', this.onCanvasClickBound);

    // Expose lightweight read-only debug hook for automated verification without affecting gameplay
    (window as unknown as Record<string, unknown>).__ROOFTOP_FLOW__ = {
      getMode: () => this.mode,
      getPosition: () => this.player.physics.position.clone(),
      getVelocity: () => this.player.physics.velocity.clone(),
      getState: () => this.player.getMovementState(),
      getCheckpointIndex: () => this.checkpoints.getActiveIndex(),
      getRunTime: () => this.runTime,
      getColliderCount: () => this.collisionWorld.getColliders().length,
    };

    // Start loop
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.checkpoints.reset();
    this.runTime = 0;
    const startCp = this.checkpoints.getCurrentCheckpoint();
    this.player.respawn(startCp.spawnPosition, startCp.spawnYaw);
    this.hud.setSection(startCp.sectionLabel);
    this.mode = 'playing';
    this.menu.setMode('playing');
    this.hud.setVisible(true);
    this.player.setActive(true);
    this.player.requestPointerLock();
  }

  public resumeGame(): void {
    this.audio.unlock();
    this.mode = 'playing';
    this.menu.setMode('playing');
    this.hud.setVisible(true);
    this.player.setActive(true);
    this.player.requestPointerLock();
  }

  public pauseGame(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.player.setActive(false);
    this.player.exitPointerLock();
    this.menu.setMode('paused');
    this.hud.setVisible(false);
  }

  public returnToMainMenu(): void {
    this.mode = 'menu';
    this.player.setActive(false);
    this.player.exitPointerLock();
    this.menu.setMode('menu');
    this.hud.setVisible(false);
  }

  public respawnAtCheckpoint(): void {
    const cp = this.checkpoints.getCurrentCheckpoint();
    this.player.respawn(cp.spawnPosition, cp.spawnYaw);
  }

  private completeLevel(): void {
    this.mode = 'finished';
    this.player.setActive(false);
    this.player.exitPointerLock();
    this.hud.setVisible(false);
    this.audio.playFinish();

    const isNewRecord = saveBestTime(this.runTime);
    const best = loadBestTime() ?? this.runTime;
    this.menu.showFinish(this.runTime, best, isNewRecord);
  }

  private applySettings(settings: GameSettings): void {
    this.settings = settings;
    saveSettings(settings);
    this.player.setSettings(settings);
    this.audio.setEnabled(settings.audioEnabled);
  }

  private onGlobalKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      if (this.mode === 'playing') {
        this.pauseGame();
      } else if (this.mode === 'paused') {
        this.resumeGame();
      }
    }
  }

  private onCanvasClick(): void {
    if (this.mode === 'playing' && !this.player.isPointerLocked()) {
      this.player.requestPointerLock();
    }
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.player.fpCamera.setAspect(w / Math.max(1, h));
  }

  private readonly loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);

    const frameDt = Math.min(MAX_FRAME_DT, Math.max(0, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    if (this.mode === 'playing') {
      this.runTime += frameDt;
      this.accumulator += frameDt;

      while (this.accumulator >= FIXED_DT) {
        const events = this.player.stepPhysics(this.collisionWorld, FIXED_DT);

        if (events.jumped) this.audio.playJump(events.wallJumped);
        if (events.landed) this.audio.playLand(events.landedStrength);
        if (events.vaultStarted || events.mantleStarted) this.audio.playVault();

        // Fall respawn check
        if (this.player.physics.position.y < this.checkpoints.fallRespawnY) {
          this.respawnAtCheckpoint();
        }

        // Checkpoint check
        const reached = this.checkpoints.checkTriggers(this.player.physics.position);
        if (reached) {
          this.hud.setSection(reached.sectionLabel);
          this.hud.showCheckpointToast(reached.name);
          this.audio.playCheckpoint();
        }

        // Finish line check
        if (this.checkpoints.checkFinish(this.player.physics.position)) {
          this.completeLevel();
          break;
        }

        this.accumulator -= FIXED_DT;
      }

      if (this.mode === 'playing') {
        this.player.updateCamera(frameDt);
        const speed = this.player.getHorizontalSpeed();
        const state = this.player.getMovementState();
        const hint = this.checkpoints.getActiveHint(this.player.physics.position);
        this.hud.update(this.runTime, speed, state, this.player.parkour.canVaultNow, hint, frameDt);
        this.audio.updateContinuous(state, speed, frameDt, true);
      }
    } else {
      this.audio.updateContinuous('idle', 0, frameDt, false);

      if (this.mode === 'menu') {
        // Gentle skyline camera showcase over the starting rooftop while on main menu
        this.menuOrbitAngle += frameDt * 0.14;
        const cam = this.player.fpCamera.camera;
        cam.position.set(
          Math.sin(this.menuOrbitAngle) * 14,
          47 + Math.sin(this.menuOrbitAngle * 1.4) * 1.2,
          10 - Math.cos(this.menuOrbitAngle) * 6
        );
        cam.lookAt(0, 41, -36);
      }
    }

    // Keep shadow frustum centered around the player / camera for crisp shadows across the entire 530m course
    const focus = this.player.fpCamera.camera.position;
    this.sunLight.target.position.set(focus.x, focus.y - 5, focus.z - 15);
    this.sunLight.position.set(focus.x + 55, focus.y + 85, focus.z + 25);
    this.skyDome.position.copy(focus);

    this.renderer.render(this.scene, this.player.fpCamera.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onGlobalKeyDownBound);
    this.canvas.removeEventListener('click', this.onCanvasClickBound);
    this.player.dispose();
    this.level.dispose();
    this.city.dispose();
    this.materials.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
