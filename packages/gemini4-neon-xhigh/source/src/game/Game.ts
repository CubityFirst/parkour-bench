import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { PHYSICS } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { MenuUI } from '../ui/Menu';
import { CheckpointManager } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildParkourLevel, LevelBuildResult } from '../world/Level';
import {
  createDaylightEnvMap,
  createMaterialLibrary,
  createSkyDome,
  WorldMaterialLibrary,
} from '../world/Materials';
import {
  ContextualPrompt,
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
  private readonly uiRoot: HTMLElement;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly sunDir = new THREE.Vector3(0.46, 0.78, 0.42).normalize();

  private readonly materials: WorldMaterialLibrary;
  private readonly sky: ReturnType<typeof createSkyDome>;
  private readonly envMap: THREE.Texture;

  private readonly collision = new CollisionWorld();
  private readonly checkpoints = new CheckpointManager();
  private readonly level: LevelBuildResult;
  private readonly city: CityGenerator;

  private readonly audio: AudioManager;
  private readonly player: PlayerController;
  private readonly playerBody: PlayerBody;
  private readonly hud: HUD;
  private readonly menu: MenuUI;

  private settings: GameSettings;
  private phase: GamePhase = 'menu';
  private pointerLockedOnce = false;

  private runStats: RunStats = {
    elapsedTime: 0,
    bestTime: null,
    isNewBest: false,
    respawns: 0,
    maxSpeed: 0,
    currentSection: 1,
    totalSections: 6,
    checkpointIndex: 0,
    totalCheckpoints: 5,
  };

  private rafId = 0;
  private lastFrameMs = 0;
  private accumulator = 0;
  private visualTime = 0;

  private readonly onResizeBound: () => void;
  private readonly onPointerLockChangeBound: () => void;
  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onCanvasClickBound: () => void;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.settings = loadSettings();
    this.runStats.bestTime = loadBestTime();

    // 1. WebGL Renderer with clean AA, ACES tone mapping, and crisp shadows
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

    // 2. Scene, Sky, Environment Map & Atmospheric Haze
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x88c8f7);
    this.scene.fog = new THREE.Fog(0xc8e4fa, 155, 580);

    this.camera = new THREE.PerspectiveCamera(
      78,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.08,
      1200
    );
    this.scene.add(this.camera);

    this.envMap = createDaylightEnvMap(this.renderer);
    this.scene.environment = this.envMap;

    this.sky = createSkyDome(this.sunDir);
    this.scene.add(this.sky.mesh);

    // 3. Mirror's Edge High-Contrast Daylight Lighting (warm crisp sun + cool sky-blue shadow bounce)
    const hemiLight = new THREE.HemisphereLight(0x80ccff, 0xe4ecf4, 1.0);
    this.scene.add(hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff9ee, 2.55);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.camera.left = -52;
    this.sunLight.shadow.camera.right = 52;
    this.sunLight.shadow.camera.top = 52;
    this.sunLight.shadow.camera.bottom = -52;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.032;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const bounceFill = new THREE.DirectionalLight(0xc2e2ff, 0.38);
    bounceFill.position.set(-0.6, 0.45, -0.5);
    this.scene.add(bounceFill);

    // 4. Procedural Materials, 6-Section Parkour Level, and Background Skyline
    this.materials = createMaterialLibrary();
    this.level = buildParkourLevel(this.collision, this.checkpoints, this.materials);
    this.scene.add(this.level.group);

    this.city = new CityGenerator(this.materials, this.level.clearanceZones);
    this.scene.add(this.city.group);

    this.runStats.totalCheckpoints = this.checkpoints.getTotalCheckpoints();

    // 5. Audio, First-Person Controller, and Stylized Runner Body
    this.audio = new AudioManager(this.settings.muted);
    this.player = new PlayerController(this.camera, this.collision, this.settings, {
      onFootstep: (speed, isWallRun) => this.audio.playFootstep(speed, isWallRun),
      onJump: (isRampBoost) => this.audio.playJump(isRampBoost),
      onLand: (fallSpeed) => this.audio.playLand(fallSpeed),
      onWallJump: () => this.audio.playJump(true),
      onVaultStart: () => this.audio.playVaultOrMantle(),
      onMantleStart: () => this.audio.playVaultOrMantle(),
      onZiplineStart: () => this.audio.playVaultOrMantle(),
    });

    this.playerBody = new PlayerBody();
    this.camera.add(this.playerBody.cameraRig);
    this.scene.add(this.playerBody.worldLegs);

    // 6. HUD & Menu UI
    this.hud = new HUD(this.uiRoot);
    this.menu = new MenuUI(this.uiRoot, this.settings, {
      onStartGame: () => this.startNewRun(),
      onResumeGame: () => this.resumeRun(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint(false);
        this.resumeRun();
      },
      onRestartLevel: () => this.startNewRun(),
      onReturnToMenu: () => this.returnToMenu(),
      onSettingsChanged: (next) => this.applySettings(next),
    });
    this.menu.updateBestTime(this.runStats.bestTime);

    // Initialize player at start rooftop
    this.checkpoints.resetRun();
    const startCp = this.checkpoints.getCurrentCheckpoint();
    this.player.respawnAt(startCp.spawnPos, startCp.spawnYaw);

    // Bind browser events
    this.onResizeBound = this.handleResize.bind(this);
    this.onPointerLockChangeBound = this.handlePointerLockChange.bind(this);
    this.onKeyDownBound = this.handleGlobalKeyDown.bind(this);
    this.onCanvasClickBound = this.handleCanvasClick.bind(this);

    window.addEventListener('resize', this.onResizeBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    this.canvas.addEventListener('click', this.onCanvasClickBound);

    // Expose read-only diagnostic handle for automated testing & inspection
    this.exposeRuntimeHandle();

    // Start render loop immediately (menu displays live sunlit skyline!)
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private exposeRuntimeHandle(): void {
    const win = window as unknown as Record<string, unknown>;
    win.__ROOFTOP_FLOW__ = {
      getPhase: () => this.phase,
      getTelemetry: () => this.player.getTelemetry(),
      getStats: () => ({ ...this.runStats }),
      getCheckpoints: () =>
        this.checkpoints.checkpoints.map((cp) => ({
          id: cp.id,
          index: cp.index,
          section: cp.section,
          title: cp.title,
          x: cp.spawnPos.x,
          y: cp.spawnPos.y,
          z: cp.spawnPos.z,
          yaw: cp.spawnYaw,
        })),
      teleportToCheckpoint: (index: number) => {
        const cp = this.checkpoints.checkpoints[index];
        if (!cp) return false;
        this.player.respawnAt(cp.spawnPos, cp.spawnYaw);
        return true;
      },
      teleportTo: (x: number, y: number, z: number, yaw = 0, pitch = 0) => {
        this.player.respawnAt(new THREE.Vector3(x, y, z), yaw);
        this.player.fpCamera.pitch = pitch;
      },
      stepSimulation: (seconds: number, shouldRender = false) => {
        const dt = PHYSICS.FIXED_DT;
        const count = Math.max(1, Math.round(seconds / dt));
        for (let i = 0; i < count && this.phase === 'playing'; i++) {
          this.stepFixedTick(dt);
        }
        if (this.phase === 'playing') {
          this.player.updateCamera(Math.min(0.05, seconds));
          const tel = this.player.getTelemetry();
          this.playerBody.cameraRig.visible = true;
          this.playerBody.update({
            position: this.player.physics.position,
            yaw: tel.yaw,
            pitch: tel.pitch,
            horizontalSpeed: tel.horizontalSpeed,
            action: tel.action,
            wallSide: tel.wallSide,
            vaultProgress: this.player.parkour.getVaultProgress(),
            mantleProgress: this.player.parkour.getMantleProgress(),
            dt: Math.min(0.05, seconds),
          });
          this.hud.update(this.runStats, tel, this.computeContextualPrompt(), Math.min(0.05, seconds));
          this.updateSunShadowTarget(this.player.physics.position);
        }
        if (shouldRender) {
          this.sky.update(this.camera.position, this.visualTime);
          this.renderer.render(this.scene, this.camera);
        }
      },
    };
  }

  private applySettings(next: GameSettings): void {
    this.settings = { ...next };
    saveSettings(this.settings);
    this.player.updateSettings(this.settings);
    this.audio.setMuted(this.settings.muted);
  }

  private requestPointerLockSafe(): void {
    try {
      const result = this.canvas.requestPointerLock?.() as unknown;
      if (result && typeof (result as Promise<unknown>).catch === 'function') {
        (result as Promise<unknown>).catch(() => {});
      }
    } catch {
      // Gracefully continue if pointer lock is blocked by browser environment.
    }
  }

  private exitPointerLockSafe(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore exit errors.
    }
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.checkpoints.resetRun();
    this.runStats = {
      elapsedTime: 0,
      bestTime: loadBestTime(),
      isNewBest: false,
      respawns: 0,
      maxSpeed: 0,
      currentSection: 1,
      totalSections: 6,
      checkpointIndex: 0,
      totalCheckpoints: this.checkpoints.getTotalCheckpoints(),
    };

    const startCp = this.checkpoints.getCurrentCheckpoint();
    this.player.respawnAt(startCp.spawnPos, startCp.spawnYaw);
    this.phase = 'playing';
    this.pointerLockedOnce = Boolean(document.pointerLockElement);
    this.player.setInputEnabled(true);
    this.menu.showScreen('playing');
    this.hud.setVisible(true);
    this.hud.showCheckpointBanner('SECTION 1 · ROOFTOP START');
    this.requestPointerLockSafe();
  }

  public resumeRun(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.phase = 'playing';
    this.player.setInputEnabled(true);
    this.menu.showScreen('playing');
    this.hud.setVisible(true);
    this.requestPointerLockSafe();
  }

  public pauseRun(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.player.setInputEnabled(false);
    this.audio.updateContinuous(0, false, false, false);
    this.hud.setVisible(false);
    this.menu.showScreen('paused');
    this.exitPointerLockSafe();
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.player.setInputEnabled(false);
    this.audio.updateContinuous(0, false, false, false);
    this.hud.setVisible(false);
    this.menu.updateBestTime(loadBestTime());
    this.menu.showScreen('menu');
    this.exitPointerLockSafe();
  }

  private completeLevel(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'finished';
    this.player.setInputEnabled(false);
    this.audio.updateContinuous(0, false, false, false);
    this.audio.playLevelComplete();

    const prevBest = loadBestTime();
    if (prevBest === null || this.runStats.elapsedTime < prevBest) {
      saveBestTime(this.runStats.elapsedTime);
      this.runStats.bestTime = this.runStats.elapsedTime;
      this.runStats.isNewBest = true;
    } else {
      this.runStats.bestTime = prevBest;
      this.runStats.isNewBest = false;
    }

    this.hud.setVisible(false);
    this.menu.showFinishStats(this.runStats);
    this.menu.showScreen('finished');
    this.exitPointerLockSafe();
  }

  private respawnAtCheckpoint(countRespawn = true): void {
    const cp = this.checkpoints.getCurrentCheckpoint();
    this.player.respawnAt(cp.spawnPos, cp.spawnYaw);
    if (countRespawn) {
      this.runStats.respawns += 1;
    }
    this.audio.playRespawn();
  }

  private handleCanvasClick(): void {
    if (this.phase === 'playing') {
      this.audio.unlock();
      if (!document.pointerLockElement) {
        this.requestPointerLockSafe();
      }
    }
  }

  private handlePointerLockChange(): void {
    const isLocked = document.pointerLockElement === this.canvas;
    if (isLocked) {
      this.pointerLockedOnce = true;
    } else if (this.phase === 'playing' && this.pointerLockedOnce) {
      this.pauseRun();
    }
  }

  private handleGlobalKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      if (this.phase === 'playing') {
        this.pauseRun();
      } else if (this.phase === 'paused' && this.menu.getActiveScreen() === 'paused') {
        this.resumeRun();
      } else if (this.menu.getActiveScreen() === 'controls') {
        this.menu.showScreen(this.phase === 'paused' ? 'paused' : 'menu');
      }
    }
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private computeContextualPrompt(): ContextualPrompt | null {
    const tel = this.player.getTelemetry();

    if (tel.action === 'zipline') {
      return { key: 'SPACE', label: 'Dismount zipline early' };
    }
    if (tel.action === 'wallrun') {
      return { key: 'SPACE', label: 'Wall Jump', accent: true };
    }
    if (tel.canZipline) {
      return { key: 'E / JUMP', label: 'Grab red zipline cable', accent: true };
    }
    if (tel.canVault) {
      return { key: 'E', label: 'Vault obstacle', accent: true };
    }

    const hint = this.checkpoints.findActiveHint(this.player.physics.position);
    if (hint) {
      return { key: hint.key, label: hint.label, accent: hint.accent };
    }

    return null;
  }

  private updateSunShadowTarget(focusPos: THREE.Vector3): void {
    // Snap shadow frustum center to a 2m grid to eliminate shadow edge shimmer while moving!
    const snap = 2.0;
    const tx = Math.round(focusPos.x / snap) * snap;
    const ty = Math.round(focusPos.y / snap) * snap;
    const tz = Math.round(focusPos.z / snap) * snap;

    this.sunLight.target.position.set(tx, ty, tz);
    this.sunLight.position.set(
      tx + this.sunDir.x * 95,
      ty + this.sunDir.y * 95,
      tz + this.sunDir.z * 95
    );
    this.sunLight.target.updateMatrixWorld();
  }

  private updateMenuShowcaseCamera(elapsed: number): void {
    // Sweeping architectural overview across the sunlit white rooftops & red Runner Vision accents
    const angle = elapsed * 0.12;
    const camX = 16 + Math.sin(angle) * 14;
    const camY = 56 + Math.sin(angle * 0.7) * 3.5;
    const camZ = 18 + Math.cos(angle * 0.6) * 12;

    this.camera.fov = 66;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(0, 45.5, -52);

    this.playerBody.cameraRig.visible = false;
    this.playerBody.worldLegs.visible = false;
    this.updateSunShadowTarget(new THREE.Vector3(0, 45, -24));
  }

  private stepFixedTick(fixedDt: number): boolean {
    if (this.player.consumeCheckpointRestartRequest()) {
      this.respawnAtCheckpoint(true);
      return false;
    }

    this.player.fixedUpdate(fixedDt);
    this.runStats.elapsedTime += fixedDt;

    const speed = this.player.physics.getHorizontalSpeed();
    if (speed > this.runStats.maxSpeed) {
      this.runStats.maxSpeed = speed;
    }

    // Checkpoints
    const reached = this.checkpoints.checkProgression(this.player.physics.position);
    if (reached) {
      this.runStats.checkpointIndex = reached.index;
      this.runStats.currentSection = reached.section;
      this.audio.playCheckpoint();
      this.hud.showCheckpointBanner(reached.title);
    }

    // Finish line check
    if (this.checkpoints.checkFinished(this.player.physics.position)) {
      this.completeLevel();
      return false;
    }

    // Fall off rooftop -> clean respawn at latest checkpoint
    if (this.checkpoints.isOutOfBounds(this.player.physics.position)) {
      this.respawnAtCheckpoint(true);
      return false;
    }

    return true;
  }

  private readonly loop = (nowMs: number): void => {
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = Math.min(0.05, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    this.visualTime += rawDt;

    this.city.update(this.visualTime);
    this.level.update(this.visualTime);

    if (this.phase === 'playing') {
      // Fixed-timestep physics update (120 Hz) independent of display refresh rate
      this.accumulator += rawDt;
      const fixedDt = PHYSICS.FIXED_DT;
      let steps = 0;

      while (this.accumulator >= fixedDt && steps < 8) {
        this.accumulator -= fixedDt;
        steps++;
        if (!this.stepFixedTick(fixedDt)) {
          break;
        }
      }

      if (this.phase === 'playing') {
        this.player.updateCamera(rawDt);
        const tel = this.player.getTelemetry();

        this.playerBody.cameraRig.visible = true;
        this.playerBody.update({
          position: this.player.physics.position,
          yaw: tel.yaw,
          pitch: tel.pitch,
          horizontalSpeed: tel.horizontalSpeed,
          action: tel.action,
          wallSide: tel.wallSide,
          vaultProgress: this.player.parkour.getVaultProgress(),
          mantleProgress: this.player.parkour.getMantleProgress(),
          dt: rawDt,
        });

        this.audio.updateContinuous(
          tel.horizontalSpeed,
          this.player.parkour.isSliding,
          tel.action === 'zipline',
          true
        );

        this.hud.update(this.runStats, tel, this.computeContextualPrompt(), rawDt);
        this.updateSunShadowTarget(this.player.physics.position);
      }
    } else if (this.phase === 'menu') {
      this.updateMenuShowcaseCamera(this.visualTime);
    } else {
      // Paused or Finished: hold clean camera view
      this.playerBody.cameraRig.visible = this.phase === 'paused';
    }

    this.sky.update(this.camera.position, this.visualTime);
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    this.canvas.removeEventListener('click', this.onCanvasClickBound);

    this.player.dispose();
    this.playerBody.dispose();
    this.audio.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.level.dispose();
    this.city.dispose();
    this.sky.dispose();
    this.materials.dispose();
    this.envMap.dispose();
    this.renderer.dispose();
  }
}
