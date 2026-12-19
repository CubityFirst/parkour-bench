import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import {
  GamePhase,
  GameSettings,
  loadBestTime,
  loadSettings,
  saveBestTime,
  saveSettings,
} from './GameState';
import { PlayerController } from '../player/PlayerController';
import { PlayerInputState } from '../player/PlayerPhysics';
import { CheckpointManager } from '../world/Checkpoints';
import { CollisionWorld } from '../world/CollisionWorld';
import {
  createCityMaterials,
  createSkyAndLighting,
  generateBackgroundCity,
} from '../world/CityGenerator';
import { LevelBuilder } from '../world/Level';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

const FIXED_DT = 1 / 120;

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly world = new CollisionWorld();
  private readonly checkpoints = new CheckpointManager();
  private readonly audio = new AudioManager();
  private readonly player: PlayerController;
  private readonly hud: HUD;
  private readonly menu: Menu;

  private readonly finishPos: THREE.Vector3;
  private readonly finishRadius: number;
  private readonly fallLimitY: number;

  private phase: GamePhase = 'menu';
  private settings: GameSettings = loadSettings();
  private elapsedTime = 0;
  private accumulator = 0;
  private lastFrameTime = performance.now();
  private rafId = 0;

  private readonly keys = new Set<string>();
  private jumpQueued = false;
  private slideQueued = false;
  private vaultQueued = false;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;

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
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    const mats = createCityMaterials();
    createSkyAndLighting(this.scene);
    generateBackgroundCity(this.scene, mats);

    const builder = new LevelBuilder(this.scene, this.world, this.checkpoints, mats);
    const levelInfo = builder.build();
    this.finishPos = levelInfo.finishPosition;
    this.finishRadius = levelInfo.finishRadius;
    this.fallLimitY = levelInfo.fallLimitY;

    this.player = new PlayerController(window.innerWidth / Math.max(1, window.innerHeight), {
      onJump: () => this.audio.playJump(),
      onLand: (s) => this.audio.playLand(s),
      onFootstep: (sp) => this.audio.playFootstep(sp),
      onSlideStart: () => this.audio.playSlide(),
      onVault: () => this.audio.playVault(),
      onWallRunStart: () => this.audio.playVault(),
    });
    this.scene.add(this.player.cameraRig.camera);

    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartLevel(),
      onRestartCheckpoint: () => this.respawnAtCheckpoint(),
      onSettingsChange: (s) => {
        this.settings = s;
        saveSettings(s);
      },
    });

    this.respawnAtCheckpoint();
    this.bindEvents();
    this.loop(performance.now());
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      this.renderer.setSize(w, h);
      this.player.cameraRig.resize(w, h);
    });

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        if (e.code === 'Space') this.jumpQueued = true;
        if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') {
          this.slideQueued = true;
        }
        if (e.code === 'KeyE') this.vaultQueued = true;
        if (e.code === 'KeyR' && this.phase === 'playing') {
          this.respawnAtCheckpoint();
        }
        if (e.code === 'Escape') {
          if (this.phase === 'playing') this.pauseGame();
          else if (this.phase === 'paused') this.resumeGame();
        }
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    document.addEventListener('mousemove', (e) => {
      if (this.phase !== 'playing') return;
      if (document.pointerLockElement !== this.canvas) return;
      this.player.applyLook(e.movementX, e.movementY, this.settings.mouseSensitivity);
    });

    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== this.canvas && this.phase === 'playing') {
        this.pauseGame();
      }
    });
  }

  private requestPointerLock(): void {
    try {
      const maybePromise = this.canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {});
      }
    } catch {
      // Ignore if pointer lock is unavailable
    }
  }

  private startGame(): void {
    this.audio.unlock();
    this.checkpoints.reset();
    this.elapsedTime = 0;
    this.respawnAtCheckpoint();
    this.phase = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.requestPointerLock();
  }

  private resumeGame(): void {
    this.audio.unlock();
    this.phase = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.requestPointerLock();
  }

  private pauseGame(): void {
    this.phase = 'paused';
    this.hud.setVisible(false);
    this.menu.showPause();
    this.audio.updateWind(0, false);
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
  }

  private restartLevel(): void {
    this.checkpoints.reset();
    this.elapsedTime = 0;
    this.respawnAtCheckpoint();
    this.resumeGame();
  }

  private respawnAtCheckpoint(): void {
    const spawn = this.checkpoints.getSpawn();
    this.player.reset(spawn.position, spawn.yaw);
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    if (this.phase === 'paused') {
      this.resumeGame();
    }
  }

  private finishLevel(): void {
    this.phase = 'finished';
    this.hud.setVisible(false);
    this.audio.updateWind(0, false);
    this.audio.playFinish();
    const isNewBest = saveBestTime(this.elapsedTime);
    const best = loadBestTime();
    this.menu.showFinish(this.elapsedTime, best, isNewBest);
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
  }

  private readInput(): PlayerInputState {
    const forward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const right = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const input: PlayerInputState = {
      forward,
      right,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpHeld: this.keys.has('Space'),
      jumpPressed: this.jumpQueued,
      slideHeld:
        this.keys.has('ControlLeft') ||
        this.keys.has('ControlRight') ||
        this.keys.has('KeyC'),
      slidePressed: this.slideQueued,
      vaultPressed: this.vaultQueued,
    };
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    return input;
  }

  private readonly loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.phase === 'playing') {
      this.elapsedTime += rawDt;
      this.accumulator += rawDt;

      while (this.accumulator >= FIXED_DT) {
        const input = this.readInput();
        this.player.step(FIXED_DT, input, this.world, this.settings.reduceMotion);
        this.accumulator -= FIXED_DT;
      }

      // Checkpoints
      const cp = this.checkpoints.check(this.player.position);
      if (cp) {
        this.audio.playCheckpoint();
        this.hud.showToast(`CHECKPOINT: ${cp.name}`);
      }

      // Fall respawn
      if (this.player.position.y < this.fallLimitY) {
        this.respawnAtCheckpoint();
        this.hud.showToast('RESPAWNED');
      }

      // Finish line check
      const distToFinish = Math.hypot(
        this.player.position.x - this.finishPos.x,
        this.player.position.z - this.finishPos.z
      );
      if (distToFinish <= this.finishRadius && Math.abs(this.player.position.y - this.finishPos.y) < 5) {
        this.finishLevel();
      }

      this.audio.updateWind(this.player.telemetry.speed, this.phase === 'playing');
      this.hud.update(this.elapsedTime, this.player.telemetry, rawDt);
    } else if (this.phase === 'menu') {
      // Gentle scenic camera drift over the starting rooftop
      const t = now * 0.00025;
      this.player.cameraRig.camera.position.set(
        Math.sin(t) * 2.5,
        3.2 + Math.sin(t * 1.4) * 0.25,
        6.5
      );
      this.player.cameraRig.camera.lookAt(0, 1.4, -40);
    }

    this.renderer.render(this.scene, this.player.cameraRig.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.renderer.dispose();
  }
}
