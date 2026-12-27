import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import {
  type GamePhase,
  type GameSettings,
  loadBestTime,
  loadSettings,
  saveBestTime,
  saveSettings,
} from './GameState';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { PHYSICS } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { MenuUI } from '../ui/Menu';
import { generateCitySkyline } from '../world/CityGenerator';
import { buildCourseLevel, type BuiltLevel } from '../world/Level';
import { createMaterialPalette, createSkyDome, type MaterialPalette } from '../world/Materials';

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly fpCamera: FirstPersonCamera;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly palette: MaterialPalette;
  private readonly level: BuiltLevel;
  private readonly audio: AudioManager;
  private readonly player: PlayerController;
  private readonly hud: HUD;
  private readonly menu: MenuUI;

  private settings: GameSettings;
  private bestTime: number | null;
  private phase: GamePhase = 'menu';
  private runTimer = 0;
  private lastFrameMs = 0;
  private rafId = 0;
  private menuOrbitAngle = 0;
  private currentSectionName = '01 // ROOFTOP WARMUP';
  private currentSectionIndex = 1;

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement, menuRoot: HTMLElement) {
    this.canvas = canvas;
    this.settings = loadSettings();
    this.bestTime = loadBestTime();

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
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Scene & bright atmospheric horizon haze
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd6eeff, 0.0021);

    // Camera
    this.fpCamera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.fpCamera.setReducedMotion(this.settings.reducedMotion);
    this.scene.add(this.fpCamera.camera);

    // Lighting: bright sunlit sky + crisp directional sunlight
    const sunDir = new THREE.Vector3(0.55, 0.78, 0.34).normalize();
    const skyDome = createSkyDome(sunDir);
    this.scene.add(skyDome);

    const hemiLight = new THREE.HemisphereLight(0xbbe4ff, 0xe8eff5, 0.85);
    this.scene.add(hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff9ee, 1.85);
    this.sunLight.position.copy(sunDir).multiplyScalar(90);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    const shadowBound = 52;
    this.sunLight.shadow.camera.left = -shadowBound;
    this.sunLight.shadow.camera.right = shadowBound;
    this.sunLight.shadow.camera.top = shadowBound;
    this.sunLight.shadow.camera.bottom = -shadowBound;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Materials, Course Level, and Background City
    this.palette = createMaterialPalette();
    this.level = buildCourseLevel(this.palette);
    this.scene.add(this.level.group);

    const city = generateCitySkyline(this.palette, this.level.clearanceZones);
    this.scene.add(city);

    // Audio & Player Controller
    this.audio = new AudioManager();
    this.audio.setVolume(this.settings.masterVolume);

    const initialSpawn = this.level.checkpoints.getCurrentSpawn();
    this.player = new PlayerController(
      initialSpawn.pos,
      initialSpawn.yaw,
      this.canvas,
      this.fpCamera,
      this.audio,
      this.settings
    );

    // UI
    this.hud = new HUD(hudRoot);
    this.menu = new MenuUI(menuRoot, this.settings, {
      onStartGame: () => this.startNewRun(),
      onResumeGame: () => this.resumeRun(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resumeRun();
      },
      onRestartCourse: () => this.startNewRun(),
      onReturnToMenu: () => this.returnToMenu(),
      onSettingsChange: (next) => this.applySettings(next),
    });

    this.menu.render('menu', this.bestTime);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onGlobalKeyDown);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.canvas.addEventListener('click', this.onCanvasClick);

    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.level.checkpoints.reset();
    this.runTimer = 0;
    this.currentSectionIndex = 1;
    this.currentSectionName = '01 // ROOFTOP WARMUP';
    const spawn = this.level.checkpoints.getCurrentSpawn();
    this.player.respawn(spawn.pos, spawn.yaw);
    this.setPhase('playing');
    this.player.requestPointerLock();
  }

  public resumeRun(): void {
    this.audio.unlock();
    this.setPhase('playing');
    this.player.requestPointerLock();
  }

  public pauseRun(): void {
    if (this.phase !== 'playing') return;
    this.setPhase('paused');
    this.player.exitPointerLock();
  }

  public returnToMenu(): void {
    this.setPhase('menu');
    this.player.exitPointerLock();
  }

  public respawnAtCheckpoint(): void {
    const spawn = this.level.checkpoints.getCurrentSpawn();
    this.player.respawn(spawn.pos, spawn.yaw);
  }

  public getDebugState(): {
    phase: GamePhase;
    position: { x: number; y: number; z: number };
    velocity: { x: number; y: number; z: number };
    grounded: boolean;
    checkpointIndex: number;
    runTimer: number;
  } {
    const p = this.player.state.position;
    const v = this.player.state.velocity;
    return {
      phase: this.phase,
      position: { x: p.x, y: p.y, z: p.z },
      velocity: { x: v.x, y: v.y, z: v.z },
      grounded: this.player.state.grounded,
      checkpointIndex: this.level.checkpoints.activeIndex,
      runTimer: this.runTimer,
    };
  }

  private setPhase(next: GamePhase, finishTime?: number, isNewBest?: boolean): void {
    this.phase = next;
    this.player.setEnabled(next === 'playing');
    this.hud.setVisible(next === 'playing');
    this.menu.render(next, this.bestTime, finishTime, isNewBest);
  }

  private applySettings(next: GameSettings): void {
    this.settings = next;
    saveSettings(next);
    this.player.setSettings(next);
    this.audio.setVolume(next.masterVolume);
  }

  private readonly loop = (nowMs: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    // Animate rooftop wind flags & finish beacon
    this.level.checkpoints.updateVisuals(dt);
    const tSec = nowMs * 0.001;
    for (let i = 0; i < this.level.animatedFlags.length; i++) {
      const flag = this.level.animatedFlags[i];
      flag.rotation.y = Math.sin(tSec * 4.2 + i * 1.3) * 0.22;
    }

    if (this.phase === 'playing') {
      this.runTimer += dt;

      if (this.player.consumeRestartRequest()) {
        this.respawnAtCheckpoint();
      }

      const action = this.player.update(dt, this.level.collision);

      // Keep shadow frustum centered on player for crisp shadows everywhere
      const px = this.player.state.position.x;
      const py = this.player.state.position.y;
      const pz = this.player.state.position.z;
      this.sunLight.position.set(px + 48, py + 70, pz + 30);
      this.sunLight.target.position.set(px, py, pz);

      // Fall respawn
      if (py < this.level.checkpoints.fallY) {
        this.respawnAtCheckpoint();
        this.hud.showToast('RESPAWNED AT CHECKPOINT');
      }

      // Checkpoints
      const reachedCp = this.level.checkpoints.checkTriggers(this.player.state.position);
      if (reachedCp) {
        this.audio.playCheckpoint();
        this.currentSectionName = reachedCp.sectionName;
        this.hud.showToast(`${reachedCp.name} // ${reachedCp.sectionName}`);
      }

      // Finish line check
      if (this.level.checkpoints.isInsideFinish(this.player.state.position)) {
        const finalTime = this.runTimer;
        const prevBest = this.bestTime;
        const updatedBest = saveBestTime(finalTime);
        const isNewBest = prevBest === null || finalTime < prevBest;
        this.bestTime = updatedBest;
        this.audio.playFinish();
        this.player.exitPointerLock();
        this.setPhase('finished', finalTime, isNewBest);
      } else {
        const hintZone = this.level.collision.getHintAt(this.player.state.position);
        if (hintZone) {
          this.currentSectionIndex = hintZone.sectionIndex;
          this.currentSectionName = hintZone.sectionName;
        }
        const horizSpeed = Math.hypot(
          this.player.state.velocity.x,
          this.player.state.velocity.z
        );
        this.hud.update({
          elapsedTime: this.runTimer,
          speed: horizSpeed,
          maxSpeed: PHYSICS.SPRINT_SPEED + 2.5,
          action,
          sectionIndex: this.currentSectionIndex,
          sectionName: this.currentSectionName,
          checkpointIndex: this.level.checkpoints.activeIndex,
          totalCheckpoints: this.level.checkpoints.checkpoints.length - 1,
          contextHint: hintZone ? hintZone.text : null,
          actionPrompt: this.player.parkour.availablePrompt,
          bestTime: this.bestTime,
        });
      }
    } else if (this.phase === 'menu') {
      // Gentle scenic vista camera overlooking the sunlit starting rooftop
      this.menuOrbitAngle += dt * 0.14;
      const camX = 11 + Math.sin(this.menuOrbitAngle) * 5;
      const camY = 9.5 + Math.cos(this.menuOrbitAngle * 0.7) * 1.2;
      const camZ = 10 + Math.cos(this.menuOrbitAngle) * 3;
      this.fpCamera.camera.position.set(camX, camY, camZ);
      this.fpCamera.camera.lookAt(0, 1.5, -28);
    }

    this.renderer.render(this.scene, this.fpCamera.camera);
  };

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.fpCamera.resize(w / Math.max(1, h));
    this.renderer.setSize(w, h);
  };

  private readonly onGlobalKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      if (this.phase === 'playing') {
        this.pauseRun();
      } else if (this.phase === 'paused') {
        this.resumeRun();
      }
    }
  };

  private readonly onPointerLockChange = (): void => {
    if (this.phase === 'playing' && document.pointerLockElement !== this.canvas) {
      this.pauseRun();
    }
  };

  private readonly onCanvasClick = (): void => {
    if (this.phase === 'playing' && document.pointerLockElement !== this.canvas) {
      this.audio.unlock();
      this.player.requestPointerLock();
    }
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onGlobalKeyDown);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.player.dispose();
    this.audio.dispose();
    this.palette.dispose();
    this.renderer.dispose();
  }
}
