import * as THREE from 'three';
import { GameSettings, GameState } from './GameState';
import { CollisionWorld } from '../world/CollisionWorld';
import { createSkyDome, createWorldMaterials, WorldMaterials } from '../world/Materials';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { CheckpointSystem } from '../world/Checkpoints';
import { PlayerController } from '../player/PlayerController';
import { PHYSICS_CONFIG } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly sunOffset = new THREE.Vector3(65, 110, 48);
  private readonly skyDome: THREE.Mesh;

  private readonly materials: WorldMaterials;
  private readonly collision = new CollisionWorld();
  private readonly checkpoints = new CheckpointSystem();
  private readonly level = new Level();
  private readonly city = new CityGenerator();

  private readonly gameState = new GameState();
  private readonly player: PlayerController;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio = new AudioManager();

  private rafId = 0;
  private lastTimestamp = 0;
  private accumulator = 0;
  private elapsedTime = 0;
  private menuOrbitAngle = 0;
  private disposed = false;

  private readonly onResizeBound: () => void;
  private readonly onKeyDownGlobalBound: (e: KeyboardEvent) => void;
  private readonly onCanvasClickBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // 1. WebGL Renderer (clean anti-aliased Mirror's Edge crispness)
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 2. Scene, Atmospheric Fog, & Procedural Sky
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8bc9f5);
    this.scene.fog = new THREE.Fog(0xd2ebff, 110, 520);

    const sunDir = this.sunOffset.clone().normalize();
    this.skyDome = createSkyDome(sunDir);
    this.scene.add(this.skyDome);

    // 3. Sunlit Mirror's Edge Lighting (strong crisp sun + cool sky-blue bounce shadows!)
    const hemiLight = new THREE.HemisphereLight(0xaad9ff, 0x8eaac7, 1.05);
    this.scene.add(hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff9ee, 2.35);
    this.sunLight.position.copy(this.sunOffset);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    const frustum = 58;
    this.sunLight.shadow.camera.left = -frustum;
    this.sunLight.shadow.camera.right = frustum;
    this.sunLight.shadow.camera.top = frustum;
    this.sunLight.shadow.camera.bottom = -frustum;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.035;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool counter-fill so shaded architectural planes stay legible
    const fillLight = new THREE.DirectionalLight(0xb6dbff, 0.45);
    fillLight.position.set(-70, 45, -60);
    this.scene.add(fillLight);

    // 4. Build Materials, Playable 6-Section Level, and Background Skyline
    this.materials = createWorldMaterials();
    const levelGroup = this.level.build(this.collision, this.checkpoints, this.materials);
    this.scene.add(levelGroup);

    const cityGroup = this.city.build(this.materials, this.level.keepOutZones);
    this.scene.add(cityGroup);

    // 5. Player Controller, Camera, and Stylized First-Person Body
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.player = new PlayerController(canvas, aspect, {
      onRespawnRequested: () => this.respawnAtCheckpoint(),
      onPointerLockLost: () => {
        if (this.gameState.phase === 'playing') {
          this.pauseGame();
        }
      },
      onPointerLockAcquired: () => {
        this.audio.unlock();
      },
    });
    this.scene.add(this.player.fpCamera.camera);
    this.scene.add(this.player.body.worldLegs);
    this.player.resetTo(this.checkpoints.startPos, this.checkpoints.startYaw);

    // 6. HUD & Menus
    this.hud = new HUD();
    this.menu = new Menu(this.gameState.settings, {
      onStartRun: () => this.startNewRun(),
      onResumeRun: () => this.resumeGame(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resumeGame();
      },
      onRestartLevel: () => this.startNewRun(),
      onReturnToMenu: () => this.returnToMenu(),
      onSettingsChanged: (settings) => this.applySettings(settings),
    });

    this.applySettings(this.gameState.settings);
    this.menu.updateBestTime(this.gameState.bestTimeSeconds);
    this.menu.showPhase('menu');
    this.hud.setVisible(false);

    // 7. Global Events
    this.onResizeBound = this.handleResize.bind(this);
    this.onKeyDownGlobalBound = this.handleGlobalKeyDown.bind(this);
    this.onCanvasClickBound = this.handleCanvasClick.bind(this);

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownGlobalBound);
    this.canvas.addEventListener('click', this.onCanvasClickBound);

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private applySettings(settings: GameSettings): void {
    this.gameState.settings = { ...settings };
    this.gameState.saveSettings();
    this.player.fpCamera.sensitivity = settings.sensitivity;
    this.player.fpCamera.reducedMotion = settings.reducedMotion;
    this.audio.setEnabled(settings.audioEnabled);
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.checkpoints.reset();
    this.gameState.runTimeSeconds = 0;
    this.gameState.phase = 'playing';
    this.accumulator = 0;
    this.player.resetTo(this.checkpoints.startPos, this.checkpoints.startYaw);
    this.player.setInputEnabled(true);
    this.player.body.worldLegs.visible = true;
    this.player.body.cameraRig.visible = true;
    this.menu.showPhase('playing');
    this.hud.setVisible(true);
    this.player.requestPointerLock();
  }

  public resumeGame(): void {
    this.audio.unlock();
    this.gameState.phase = 'playing';
    this.accumulator = 0;
    this.player.setInputEnabled(true);
    this.menu.showPhase('playing');
    this.hud.setVisible(true);
    this.player.requestPointerLock();
  }

  public pauseGame(): void {
    if (this.gameState.phase !== 'playing') return;
    this.gameState.phase = 'paused';
    this.player.setInputEnabled(false);
    this.player.exitPointerLock();
    this.audio.updateContinuous(0, false, false);
    this.menu.showPhase('paused');
    this.hud.setVisible(false);
  }

  public returnToMenu(): void {
    this.gameState.phase = 'menu';
    this.player.setInputEnabled(false);
    this.player.exitPointerLock();
    this.audio.updateContinuous(0, false, false);
    this.menu.updateBestTime(this.gameState.bestTimeSeconds);
    this.menu.showPhase('menu');
    this.hud.setVisible(false);
  }

  public respawnAtCheckpoint(): void {
    const respawn = this.checkpoints.getRespawnTransform();
    this.player.resetTo(respawn.position, respawn.yaw);
  }

  private completeLevel(): void {
    this.gameState.phase = 'finished';
    this.player.setInputEnabled(false);
    this.player.exitPointerLock();
    this.audio.updateContinuous(0, false, false);
    this.audio.playFinish();

    const isBest = this.gameState.recordCompletion(this.gameState.runTimeSeconds);
    this.menu.updateBestTime(this.gameState.bestTimeSeconds);
    this.hud.setVisible(false);
    this.menu.showFinish(
      this.gameState.runTimeSeconds,
      this.gameState.bestTimeSeconds ?? this.gameState.runTimeSeconds,
      isBest
    );
  }

  private handleGlobalKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      if (this.gameState.phase === 'playing') {
        this.pauseGame();
      } else if (this.gameState.phase === 'paused') {
        this.resumeGame();
      }
    }
  }

  private handleCanvasClick(): void {
    if (this.gameState.phase === 'playing' && !this.player.isPointerLocked()) {
      this.player.requestPointerLock();
    }
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.player.fpCamera.setAspect(w / h);
  }

  /**
   * Keeps the directional sun shadow frustum centered around the player (snapped to texel increments)
   * so shadows remain razor-sharp along the entire 670m skyline without edge shimmer.
   */
  private updateSunShadowTarget(focusPos: THREE.Vector3): void {
    const texelSize = (58 * 2) / 2048;
    const sx = Math.round(focusPos.x / texelSize) * texelSize;
    const sy = Math.round(focusPos.y / texelSize) * texelSize;
    const sz = Math.round(focusPos.z / texelSize) * texelSize;

    this.sunLight.target.position.set(sx, sy, sz);
    this.sunLight.position.set(sx + this.sunOffset.x, sy + this.sunOffset.y, sz + this.sunOffset.z);
    this.sunLight.target.updateMatrixWorld();

    // Keep sky dome centered on camera
    this.skyDome.position.copy(this.player.fpCamera.camera.position);
  }

  private loop(timestamp: number): void {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));

    const frameDt = Math.min(0.05, Math.max(0.0001, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    this.elapsedTime += frameDt;

    this.level.update(this.elapsedTime);
    this.city.update(this.elapsedTime);

    if (this.gameState.phase === 'playing') {
      this.gameState.runTimeSeconds += frameDt;
      this.accumulator += frameDt;

      // Fixed-timestep physics update (120Hz) for rock-solid collision and framerate independence
      while (this.accumulator >= PHYSICS_CONFIG.FIXED_DT) {
        const events = this.player.stepFixed(this.collision, PHYSICS_CONFIG.FIXED_DT);
        this.accumulator -= PHYSICS_CONFIG.FIXED_DT;

        // Dispatch procedural sound cues
        if (events.footstep) this.audio.playFootstep(events.isWallRunStep);
        if (events.jumped) this.audio.playJump(false);
        if (events.wallJumped) this.audio.playJump(true);
        if (events.landed) this.audio.playLanding(events.landingSpeed);
        if (events.vaultStarted || events.mantleStarted) this.audio.playVault();

        // Check fall out of bounds -> respawn at latest checkpoint
        if (this.player.state.position.y < this.level.killY) {
          this.respawnAtCheckpoint();
          break;
        }

        // Check checkpoint triggers
        const reached = this.checkpoints.checkCheckpoints(this.player.state.position);
        if (reached) {
          this.audio.playCheckpoint();
          this.hud.showCheckpointToast(reached.name);
        }

        // Check finish line trigger
        if (this.checkpoints.checkFinish(this.player.state.position)) {
          this.completeLevel();
          break;
        }
      }

      this.player.updateVisuals(frameDt);
      this.audio.updateContinuous(
        this.player.state.horizontalSpeed,
        this.player.state.isSliding,
        true
      );

      this.hud.update({
        dt: frameDt,
        runTime: this.gameState.runTimeSeconds,
        speed: this.player.state.horizontalSpeed,
        sectionLabel: this.checkpoints.getCurrentSectionLabel(),
        checkpointsReached: this.checkpoints.getReachedCount(),
        checkpointsTotal: this.checkpoints.getTotalCount(),
        canVault: this.player.state.canVaultNow,
        actionState: this.player.state.actionState,
        activeHint: this.checkpoints.getActiveHint(this.player.state.position),
        reducedMotion: this.gameState.settings.reducedMotion,
      });

      this.updateSunShadowTarget(this.player.state.position);
    } else if (this.gameState.phase === 'menu') {
      // Sweeping sunlit rooftop skyline showcase behind the main menu
      this.menuOrbitAngle += frameDt * 0.14;
      this.player.body.worldLegs.visible = false;
      this.player.body.cameraRig.visible = false;
      const cam = this.player.fpCamera.camera;
      cam.position.set(
        Math.sin(this.menuOrbitAngle) * 26 + 4,
        61 + Math.sin(this.menuOrbitAngle * 0.7) * 3,
        -88 + Math.cos(this.menuOrbitAngle) * 24
      );
      cam.lookAt(0, 49, -118);
      this.updateSunShadowTarget(new THREE.Vector3(0, 49, -108));
    } else {
      this.updateSunShadowTarget(this.player.state.position);
    }

    this.renderer.render(this.scene, this.player.fpCamera.camera);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownGlobalBound);
    this.canvas.removeEventListener('click', this.onCanvasClickBound);
    this.player.dispose();
    this.level.dispose();
    this.city.dispose();
    this.materials.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
