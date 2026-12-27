import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { MenuManager } from '../ui/Menu';
import { CitySkylineHandle, generateCitySkyline } from '../world/CityGenerator';
import { Level } from '../world/Level';
import { createWorldMaterials, WorldMaterials } from '../world/Materials';
import { createSkyAndLights, SkyAndLightsRig } from '../world/SkyAndLights';
import {
  GameMode,
  GameSettings,
  loadBestTime,
  loadSettings,
  RunStats,
  saveBestTime,
  saveSettings,
} from './GameState';

const FIXED_DT = 1 / 120;

export class Game {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;

  private materials: WorldMaterials;
  private skyAndLights: SkyAndLightsRig;
  private skyline: CitySkylineHandle;
  private level: Level;

  private player: PlayerController;
  private fpCamera: FirstPersonCamera;
  private audio: AudioManager;
  private hud: HUD;
  private menu: MenuManager;

  private mode: GameMode = 'menu';
  private settings: GameSettings;
  private stats: RunStats;

  private rafId = 0;
  private lastTimestamp = 0;
  private accumulator = 0;
  private worldTime = 0;
  private pointerLocked = false;
  private disposed = false;

  // Bound listeners for proper cleanup
  private onResizeBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onMouseMoveBound: (e: MouseEvent) => void;
  private onPointerLockChangeBound: () => void;
  private onCanvasClickBound: () => void;
  private onWindowBlurBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.settings = loadSettings();

    // Renderer configured for crisp sunlit architectural visuals & smooth 60 FPS
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Scene, sky, lighting, materials, skyline, and 6-section course
    this.scene = new THREE.Scene();
    this.materials = createWorldMaterials();
    this.skyAndLights = createSkyAndLights(this.scene);
    this.level = new Level(this.materials);
    this.scene.add(this.level.group);

    this.skyline = generateCitySkyline(this.materials);
    this.scene.add(this.skyline.group);

    // Audio
    this.audio = new AudioManager();
    this.audio.setEnabled(this.settings.audioEnabled);

    // Player & Camera
    this.fpCamera = new FirstPersonCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this.scene.add(this.fpCamera.camera);
    this.scene.add(this.fpCamera.bodyGroup);

    this.player = new PlayerController({
      onFootstep: (surf, sprint, wall) => this.audio.playFootstep(surf, sprint, wall),
      onJump: (wall, ramp) => this.audio.playJump(wall, ramp),
      onLand: (impact, surf) => this.audio.playLand(impact, surf),
      onVault: () => this.audio.playVault(),
      onMantle: () => this.audio.playMantle(),
    });
    this.player.setSensitivity(this.settings.mouseSensitivity);

    // Stats & UI
    this.stats = {
      elapsedTime: 0,
      bestTime: loadBestTime(),
      isNewBest: false,
      respawns: 0,
      peakSpeed: 0,
      currentSectionIndex: 0,
      checkpointsReached: 0,
      totalCheckpoints: this.level.checkpoints.checkpoints.length,
    };

    this.hud = new HUD();
    this.hud.setBestTime(this.stats.bestTime);

    this.menu = new MenuManager(this.settings, {
      onStartRun: () => this.startNewRun(),
      onResume: () => this.resumeGame(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint(false);
        this.resumeGame();
      },
      onRestartFull: () => this.startNewRun(),
      onReturnMainMenu: () => this.returnToMainMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });
    this.menu.setBestTime(this.stats.bestTime);
    this.menu.showMainMenu();

    // Place player at start spawn ready for gameplay
    const start = this.level.checkpoints.getCurrentSpawn();
    this.player.spawn(start.position, start.yaw);

    // Bind events
    this.onResizeBound = () => this.handleResize();
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);
    this.onMouseMoveBound = (e) => this.handleMouseMove(e);
    this.onPointerLockChangeBound = () => this.handlePointerLockChange();
    this.onCanvasClickBound = () => this.handleCanvasClick();
    this.onWindowBlurBound = () => this.handleWindowBlur();

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.canvas.addEventListener('click', this.onCanvasClickBound);
    window.addEventListener('blur', this.onWindowBlurBound);

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private applySettings(next: GameSettings): void {
    this.settings = { ...next };
    saveSettings(this.settings);
    this.player.setSensitivity(this.settings.mouseSensitivity);
    this.audio.setEnabled(this.settings.audioEnabled);
  }

  private requestPointerLockSafe(): void {
    try {
      const req = this.canvas.requestPointerLock?.();
      if (req && typeof (req as Promise<void>).catch === 'function') {
        (req as Promise<void>).catch(() => {});
      }
    } catch {
      // Ignore if pointer lock is blocked or unavailable
    }
  }

  private exitPointerLockSafe(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.level.checkpoints.reset();
    const spawn = this.level.checkpoints.getCurrentSpawn();
    this.player.spawn(spawn.position, spawn.yaw);
    this.player.clearInput();
    this.fpCamera.reset();

    this.stats.elapsedTime = 0;
    this.stats.isNewBest = false;
    this.stats.respawns = 0;
    this.stats.peakSpeed = 0;
    this.stats.checkpointsReached = 0;
    this.stats.currentSectionIndex = 0;

    this.mode = 'playing';
    this.menu.hideAll();
    this.hud.show();
    this.hud.setSection(
      this.level.checkpoints.getCurrentSection(),
      0,
      this.stats.totalCheckpoints,
    );
    this.hud.setBestTime(this.stats.bestTime);
    this.hud.showBanner('SECTION 01 // ROOFTOP WARMUP', 2.4);

    this.requestPointerLockSafe();
  }

  public resumeGame(): void {
    if (this.mode !== 'paused') return;
    this.audio.unlock();
    this.mode = 'playing';
    this.player.clearInput();
    this.menu.hideAll();
    this.hud.show();
    this.requestPointerLockSafe();
  }

  public pauseGame(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.player.clearInput();
    this.audio.silenceContinuous();
    this.hud.hide();
    this.menu.showPauseMenu();
    this.exitPointerLockSafe();
  }

  public returnToMainMenu(): void {
    this.mode = 'menu';
    this.player.clearInput();
    this.audio.silenceContinuous();
    this.hud.hide();
    this.menu.setBestTime(this.stats.bestTime);
    this.menu.showMainMenu();
    this.exitPointerLockSafe();
  }

  private respawnAtCheckpoint(countRespawn = true): void {
    const spawn = this.level.checkpoints.getCurrentSpawn();
    this.player.spawn(spawn.position, spawn.yaw);
    this.fpCamera.reset();
    if (countRespawn) {
      this.stats.respawns++;
    }
    this.hud.showBanner('RESPAWNED AT CHECKPOINT', 1.4);
  }

  private completeCourse(): void {
    this.mode = 'finished';
    this.player.clearInput();
    this.audio.silenceContinuous();
    this.audio.playFinish();

    if (this.stats.bestTime === null || this.stats.elapsedTime < this.stats.bestTime) {
      this.stats.bestTime = this.stats.elapsedTime;
      this.stats.isNewBest = true;
      saveBestTime(this.stats.elapsedTime);
    }

    this.hud.setBestTime(this.stats.bestTime);
    this.hud.hide();
    this.menu.showFinishScreen(this.stats);
    this.exitPointerLockSafe();
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.renderer.setSize(w, h);
    this.fpCamera.setAspect(w / h);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      if (this.mode === 'playing') {
        this.pauseGame();
      } else if (this.mode === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (e.code === 'KeyR' && !e.repeat) {
      this.respawnAtCheckpoint(true);
      return;
    }

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      e.preventDefault();
    }

    this.player.handleKeyDown(e.code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.player.handleKeyUp(e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.mode !== 'playing' || !this.pointerLocked) return;
    this.player.handleMouseMove(e.movementX, e.movementY);
  }

  private handlePointerLockChange(): void {
    const isLocked = document.pointerLockElement === this.canvas;
    const wasLocked = this.pointerLocked;
    this.pointerLocked = isLocked;

    // Pressing Esc unlocks pointer lock in browsers; mirror that cleanly into the pause menu
    if (wasLocked && !isLocked && this.mode === 'playing') {
      this.pauseGame();
    }
  }

  private handleCanvasClick(): void {
    if (this.mode === 'playing' && !this.pointerLocked) {
      this.audio.unlock();
      this.requestPointerLockSafe();
    }
  }

  private handleWindowBlur(): void {
    this.player.clearInput();
    if (this.mode === 'playing') {
      this.pauseGame();
    }
  }

  private loop(timestamp: number): void {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    this.worldTime += dt;

    // Animate skyline flags, rooftop fans, and finish beacon
    this.level.update(dt, this.worldTime);
    this.skyline.update(this.worldTime);

    if (this.mode === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT) {
        this.stepSimulation(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }

      this.fpCamera.setBodyVisible(true);
      this.fpCamera.update(dt, this.player, this.settings.reduceMotion);
      this.skyAndLights.update(this.player.physics.position, this.worldTime);

      const speed = this.player.getSpeed();
      if (speed > this.stats.peakSpeed) {
        this.stats.peakSpeed = speed;
      }

      this.audio.updateContinuous(
        speed,
        this.player.physics.isSliding,
        this.player.getAction() === 'zipline',
      );

      const zoneHint = this.level.getContextualHint(this.player.physics.position);
      const sectionHint = this.level.checkpoints.getCurrentSection().hint;
      const isSpecial =
        this.player.physics.isSliding || this.player.getAction() !== 'none';

      this.hud.update(
        dt,
        this.stats.elapsedTime,
        speed,
        isSpecial,
        this.player.getActionPrompt(),
        zoneHint ?? sectionHint,
        this.settings.reduceMotion,
      );
    } else if (this.mode === 'menu') {
      // Scenic live camera gliding over the sunlit rooftop skyline behind the main menu
      this.fpCamera.setBodyVisible(false);
      const t = this.worldTime * 0.14;
      const focus = new THREE.Vector3(0, 41, -36);
      this.fpCamera.camera.position.set(
        Math.sin(t) * 26,
        52 + Math.sin(t * 1.4) * 3.5,
        14 + Math.cos(t) * 18,
      );
      this.fpCamera.camera.lookAt(focus);
      this.skyAndLights.update(focus, this.worldTime);
    } else {
      // Paused or finished: keep current world view frozen crisply
      this.skyAndLights.update(this.player.physics.position, this.worldTime);
    }

    this.renderer.render(this.scene, this.fpCamera.camera);
  }

  private stepSimulation(dt: number): void {
    this.stats.elapsedTime += dt;
    this.player.stepFixed(dt, this.level.world);

    const pos = this.player.physics.position;

    // Checkpoint trigger check
    const newCp = this.level.checkpoints.checkTriggers(pos);
    if (newCp) {
      this.stats.checkpointsReached = this.level.checkpoints.getReachedCount();
      this.stats.currentSectionIndex = newCp.section.index;
      this.hud.setSection(
        newCp.section,
        this.stats.checkpointsReached,
        this.stats.totalCheckpoints,
      );
      this.hud.showBanner(`CHECKPOINT  //  ${newCp.section.name}`, 2.5);
      this.audio.playCheckpoint();
    }

    // Finish line check
    if (this.level.isInFinishZone(pos)) {
      this.completeCourse();
      return;
    }

    // Fall-off respawn check
    const { fallFloorY } = this.level.checkpoints.getCurrentSpawn();
    if (pos.y < fallFloorY) {
      this.respawnAtCheckpoint(true);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.canvas.removeEventListener('click', this.onCanvasClickBound);
    window.removeEventListener('blur', this.onWindowBlurBound);

    this.audio.dispose();
    this.fpCamera.dispose();
    this.level.dispose();
    this.skyline.dispose();
    this.skyAndLights.dispose();
    this.materials.dispose();
    this.renderer.dispose();
  }
}
