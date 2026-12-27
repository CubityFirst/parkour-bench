import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { ParkourSystem } from '../player/ParkourSystem';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { PHYSICS, PlayerPhysics } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { MenuUI } from '../ui/Menu';
import { buildBackgroundCity, CityBuildResult } from '../world/CityGenerator';
import { buildLevel, LevelBuildResult } from '../world/Level';
import { createMaterialPalette, MaterialPalette } from '../world/Materials';
import { createSkySystem, SkySystem } from '../world/SkyDome';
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
  private readonly materials: MaterialPalette;
  private readonly sky: SkySystem;
  private readonly envMap: THREE.Texture;
  private readonly level: LevelBuildResult;
  private readonly city: CityBuildResult;

  private readonly sunLight: THREE.DirectionalLight;
  private readonly fpCamera: FirstPersonCamera;
  private readonly playerBody: PlayerBody;
  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;
  private readonly controller: PlayerController;
  private readonly audio: AudioManager;
  private readonly hud: HUD;
  private readonly menu: MenuUI;

  private settings: GameSettings;
  private phase: GamePhase = 'menu';
  private bestTime: number | null;
  private isNewBest = false;
  private elapsedRunTime = 0;
  private respawnCount = 0;
  private activeHint: string | null = null;

  private accumulator = 0;
  private lastFrameTime = 0;
  private menuOrbitAngle = 0;
  private rafId = 0;
  private disposed = false;

  private readonly onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement, menuRoot: HTMLElement) {
    this.canvas = canvas;
    this.settings = loadSettings();
    this.bestTime = loadBestTime();

    // 1. WebGL Renderer with crisp high-key sunlit tone mapping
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

    // 2. Scene, Sky Dome, Environment Map & Luminous Coastal Haze Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bd2f8);
    this.scene.fog = new THREE.Fog(0xcce8fc, 195, 760);

    this.sky = createSkySystem();
    this.scene.add(this.sky.mesh);
    this.envMap = this.sky.createEnvironmentMap(this.renderer);
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.72;

    // 3. Bright Daylight + Cool-Blue Sky Shadow Fill Lighting
    const hemi = new THREE.HemisphereLight(0x80c5ff, 0x4d6b8e, 1.18);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfffaf0, 2.85);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 230;
    const shadowSpan = 48;
    this.sunLight.shadow.camera.left = -shadowSpan;
    this.sunLight.shadow.camera.right = shadowSpan;
    this.sunLight.shadow.camera.top = shadowSpan;
    this.sunLight.shadow.camera.bottom = -shadowSpan;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.032;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const coolFill = new THREE.DirectionalLight(0x9ad1ff, 0.42);
    coolFill.position.set(60, 45, 70);
    this.scene.add(coolFill);

    // 4. Procedural Materials, 6-Section Parkour Course & Instanced City Skyline
    this.materials = createMaterialPalette();
    this.level = buildLevel(this.materials);
    this.scene.add(this.level.group);

    this.city = buildBackgroundCity(this.materials, this.level.corridorBounds);
    this.scene.add(this.city.group);

    // 5. Camera, First-Person Body Rig, Physics & Parkour System
    this.fpCamera = new FirstPersonCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this.playerBody = new PlayerBody();
    this.fpCamera.camera.add(this.playerBody.root);
    this.scene.add(this.fpCamera.camera);

    this.physics = new PlayerPhysics(this.level.spawnPosition);
    this.audio = new AudioManager();
    this.audio.setMuted(this.settings.muted);
    this.audio.setVolume(this.settings.volume);

    this.parkour = new ParkourSystem({
      onJump: (isWallJump, isLaunchBoost) => {
        this.audio.playJump(isWallJump, isLaunchBoost);
        this.fpCamera.triggerJumpKick(this.settings.reducedMotion);
      },
      onLand: (impactSpeed, surface) => {
        this.audio.playLand(impactSpeed, surface);
        this.fpCamera.triggerLandingImpact(impactSpeed, this.settings.reducedMotion);
      },
      onVault: () => {
        this.audio.playVault();
      },
      onMantle: () => {
        this.audio.playVault();
      },
      onWallRunStart: () => {
        this.audio.playFootstep('red', true);
      },
      onZiplineStart: () => {
        this.audio.playVault();
      },
    });

    // 6. Input Controller (standard Pointer Lock + WASD/Parkour bindings)
    this.controller = new PlayerController(canvas, {
      onMouseLook: (dx, dy) => {
        if (this.phase === 'playing') {
          this.fpCamera.addLookDelta(dx, dy, this.settings.mouseSensitivity);
        }
      },
      onPointerLockChange: (locked) => {
        if (!locked && this.phase === 'playing') {
          this.setPhase('paused');
        }
      },
      onPauseRequested: () => {
        if (this.phase === 'playing') {
          this.setPhase('paused');
        }
      },
      onRestartCheckpoint: () => {
        if (this.phase === 'playing') {
          this.respawnAtCurrentCheckpoint();
        }
      },
    });

    // 7. HUD & Menus
    this.hud = new HUD(hudRoot);
    this.menu = new MenuUI(menuRoot, this.settings, {
      onStartRun: () => this.startNewRun(),
      onResume: () => this.resumeRun(),
      onRestartCheckpoint: () => {
        this.respawnAtCurrentCheckpoint();
        this.resumeRun();
      },
      onRestartCourse: () => this.startNewRun(),
      onReturnToMenu: () => this.returnToMenu(),
      onSettingsChange: (next) => this.applySettings(next),
    });

    this.onResizeBound = this.handleResize.bind(this);
    window.addEventListener('resize', this.onResizeBound);

    // Clicking the canvas during gameplay re-acquires pointer lock cleanly if needed
    this.canvas.addEventListener('click', () => {
      if (this.phase === 'playing' && !this.controller.isPointerLocked) {
        this.controller.requestPointerLock();
      }
    });

    this.setPhase('menu');
    this.updateShadowFrustum(this.level.spawnPosition);
    this.exposeInspectionHandle();

    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  private getRunStats(): RunStats {
    return {
      elapsedTime: this.elapsedRunTime,
      currentCheckpoint: this.level.checkpoints.activeIndex,
      totalCheckpoints: this.level.checkpoints.checkpoints.length,
      splits: [...this.level.checkpoints.splits],
      bestTime: this.bestTime,
      isNewBest: this.isNewBest,
      respawns: this.respawnCount,
    };
  }

  private setPhase(phase: GamePhase): void {
    this.phase = phase;
    const isPlaying = phase === 'playing';
    this.controller.setEnabled(isPlaying);
    this.playerBody.root.visible = isPlaying;

    if (!isPlaying) {
      this.audio.updateContinuous(0, false, false, false);
    }

    this.menu.setPhase(phase, this.getRunStats());
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.elapsedRunTime = 0;
    this.respawnCount = 0;
    this.isNewBest = false;
    this.activeHint = null;
    this.accumulator = 0;

    this.level.checkpoints.reset();
    this.hud.hideBanner();

    this.physics.reset(this.level.spawnPosition);
    this.parkour.reset();
    this.fpCamera.reset(this.level.spawnYaw, -0.04);

    this.setPhase('playing');
    this.controller.requestPointerLock();
  }

  public resumeRun(): void {
    this.audio.unlock();
    this.setPhase('playing');
    this.controller.requestPointerLock();
  }

  public returnToMenu(): void {
    this.controller.exitPointerLock();
    this.hud.hideBanner();
    this.setPhase('menu');
  }

  public respawnAtCurrentCheckpoint(): void {
    const spawn = this.level.checkpoints.getCurrentSpawn();
    this.physics.reset(spawn.position);
    this.parkour.reset();
    this.fpCamera.reset(spawn.yaw, -0.04);
    this.respawnCount++;
    this.accumulator = 0;
  }

  private applySettings(next: GameSettings): void {
    this.settings = { ...next };
    saveSettings(this.settings);
    this.audio.setMuted(this.settings.muted);
    this.audio.setVolume(this.settings.volume);
  }

  private handleFinish(): void {
    this.audio.playFinish();
    if (this.bestTime === null || this.elapsedRunTime < this.bestTime) {
      this.bestTime = this.elapsedRunTime;
      this.isNewBest = true;
      saveBestTime(this.bestTime);
    }
    this.controller.exitPointerLock();
    this.setPhase('finished');
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.fpCamera.resize(w, h);
  }

  private updateShadowFrustum(anchor: THREE.Vector3): void {
    // Texel-snap shadow center to 2m grid to eliminate shadow edge shimmer while running
    const snapX = Math.round(anchor.x * 0.5) * 2;
    const snapY = Math.round(anchor.y * 0.5) * 2;
    const snapZ = Math.round(anchor.z * 0.5) * 2;
    this.sunLight.target.position.set(snapX, snapY, snapZ);
    this.sunLight.position
      .copy(this.sunLight.target.position)
      .addScaledVector(this.sky.sunDirection, 98);
    this.sunLight.target.updateMatrixWorld();
  }

  private updateEnvironmentAnimations(timeSec: number): void {
    for (let i = 0; i < this.level.animatedFlags.length; i++) {
      const f = this.level.animatedFlags[i];
      f.mesh.rotation.y = f.baseRotY + Math.sin(timeSec * 4.2 + f.phase) * 0.22;
      f.mesh.rotation.z = Math.cos(timeSec * 3.1 + f.phase) * 0.06;
    }

    // Subtle crimson beacon pulse
    const pulse = 0.6 + Math.sin(timeSec * 3.2) * 0.25;
    this.materials.signalRedGlow.emissiveIntensity = pulse;
  }

  private loop(now: number): void {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame((t) => this.loop(t));

    const frameDt = Math.min(0.05, Math.max(0.0001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    const timeSec = now * 0.001;

    this.updateEnvironmentAnimations(timeSec);

    if (this.phase === 'playing') {
      this.stepGameplay(frameDt);
    } else if (this.phase === 'menu') {
      // Sweeping sunlit showcase orbit overlooking the starting rooftop and skyline
      this.menuOrbitAngle += frameDt * 0.14;
      const camX = Math.sin(this.menuOrbitAngle) * 22 + 3;
      const camZ = 18 + Math.cos(this.menuOrbitAngle) * 16;
      const camY = 48.5 + Math.sin(this.menuOrbitAngle * 0.7) * 2.5;
      this.fpCamera.camera.position.set(camX, camY, camZ);
      this.fpCamera.camera.lookAt(0, 40.5, -24);
      this.sky.update(this.fpCamera.camera.position);
      this.updateShadowFrustum(new THREE.Vector3(0, 40, -10));
    } else {
      // Paused or finished — keep sky centered on camera
      this.sky.update(this.fpCamera.camera.position);
    }

    const stats = this.getRunStats();
    this.hud.update(
      {
        visible: this.phase === 'playing',
        elapsedTime: stats.elapsedTime,
        speedMs:
          this.parkour.action === 'zipline'
            ? this.parkour.ziplineSpeed
            : this.physics.getHorizontalSpeed(),
        checkpointIndex: stats.currentCheckpoint,
        totalCheckpoints: stats.totalCheckpoints,
        action: this.parkour.action,
        vaultPrompt: this.parkour.vaultPromptAvailable,
        ziplinePrompt: this.parkour.ziplinePromptAvailable,
        contextualHint: this.activeHint,
        reducedMotion: this.settings.reducedMotion,
      },
      frameDt
    );

    this.renderer.render(this.scene, this.fpCamera.camera);
  }

  private stepGameplay(frameDt: number): void {
    this.elapsedRunTime += frameDt;
    this.accumulator = Math.min(0.06, this.accumulator + frameDt);

    // Fixed-timestep simulation guarantees deterministic jumps & collision at any frame rate
    let steps = 0;
    while (this.accumulator >= PHYSICS.FIXED_DT && steps < 8) {
      const input = this.controller.consumeInput();
      this.parkour.update(
        this.physics,
        this.level.collision,
        input,
        this.fpCamera.yaw,
        PHYSICS.FIXED_DT
      );
      this.accumulator -= PHYSICS.FIXED_DT;
      steps++;

      // Check triggers inside fixed step so fast zipline/jumps never miss a checkpoint
      const triggers = this.level.checkpoints.checkTriggers(
        this.physics.state.position,
        this.elapsedRunTime
      );
      this.activeHint = triggers.activeHint;

      if (triggers.activatedCheckpoint) {
        const cp = triggers.activatedCheckpoint;
        this.audio.playCheckpoint();
        this.hud.showCheckpointBanner(cp.index, cp.name, this.elapsedRunTime);
      }

      if (triggers.reachedFinish) {
        this.handleFinish();
        return;
      }

      if (triggers.fellOff) {
        this.respawnAtCurrentCheckpoint();
        break;
      }
    }

    // Smooth camera & first-person body animation
    const footstep = this.fpCamera.update(
      {
        position: this.physics.state.position,
        velocity: this.physics.state.velocity,
        grounded: this.physics.state.grounded,
        action: this.parkour.action,
        wallSide: this.parkour.activeWallSide,
        vaultProgress: this.parkour.vaultProgress,
        mantleProgress: this.parkour.mantleProgress,
        strafeInput: this.controller.getStrafeAxis(),
        reducedMotion: this.settings.reducedMotion,
      },
      frameDt
    );

    if (footstep) {
      const surface =
        this.parkour.action === 'wallrun-left' || this.parkour.action === 'wallrun-right'
          ? 'red'
          : this.physics.state.groundSurface;
      this.audio.playFootstep(surface, this.physics.getHorizontalSpeed() > 8.2);
    }

    this.playerBody.update(
      {
        action: this.parkour.action,
        speed: this.physics.getHorizontalSpeed(),
        grounded: this.physics.state.grounded,
        pitch: this.fpCamera.pitch,
        vaultProgress: this.parkour.vaultProgress,
        mantleProgress: this.parkour.mantleProgress,
        reducedMotion: this.settings.reducedMotion,
      },
      frameDt
    );

    const speed =
      this.parkour.action === 'zipline'
        ? this.parkour.ziplineSpeed
        : this.physics.getHorizontalSpeed();
    this.audio.updateContinuous(
      speed,
      this.parkour.action === 'slide',
      this.parkour.action === 'zipline',
      true
    );

    this.sky.update(this.fpCamera.camera.position);
    this.updateShadowFrustum(this.physics.state.position);
  }

  /**
   * Read-only diagnostic handle for automated headless verification without altering gameplay.
   */
  private exposeInspectionHandle(): void {
    const win = window as unknown as Record<string, unknown>;
    win.__CRESTLINE_STATE__ = () => ({
      phase: this.phase,
      position: {
        x: Number(this.physics.state.position.x.toFixed(3)),
        y: Number(this.physics.state.position.y.toFixed(3)),
        z: Number(this.physics.state.position.z.toFixed(3)),
      },
      velocity: {
        x: Number(this.physics.state.velocity.x.toFixed(3)),
        y: Number(this.physics.state.velocity.y.toFixed(3)),
        z: Number(this.physics.state.velocity.z.toFixed(3)),
      },
      speed: Number(this.physics.getHorizontalSpeed().toFixed(3)),
      grounded: this.physics.state.grounded,
      height: this.physics.state.height,
      action: this.parkour.action,
      yaw: Number(this.fpCamera.yaw.toFixed(4)),
      pitch: Number(this.fpCamera.pitch.toFixed(4)),
      checkpoint: this.level.checkpoints.activeIndex,
      totalCheckpoints: this.level.checkpoints.checkpoints.length,
      elapsedTime: Number(this.elapsedRunTime.toFixed(3)),
      pointerLocked: this.controller.isPointerLocked,
      respawns: this.respawnCount,
      drawCalls: this.renderer.info.render.calls,
    });
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    this.controller.dispose();
    this.audio.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.playerBody.dispose();
    this.level.dispose();
    this.city.dispose();
    this.sky.dispose();
    this.materials.dispose();
    this.envMap.dispose();
    this.renderer.dispose();
  }
}
