import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { PlayerController } from '../player/PlayerController';
import { PHYSICS } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { MenuUI } from '../ui/Menu';
import { CheckpointManager } from '../world/Checkpoints';
import { buildCitySkyline } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { LevelBuilder } from '../world/Level';
import { createMaterialPalette, MaterialPalette } from '../world/Materials';
import { GameState } from './GameState';

const FIXED_DT = 1 / 120;

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly sunLight: THREE.DirectionalLight;

  private readonly state = new GameState();
  private readonly audio = new AudioManager();
  private readonly world = new CollisionWorld();
  private readonly checkpoints = new CheckpointManager();
  private readonly materials: MaterialPalette;
  private readonly player: PlayerController;
  private readonly hud = new HUD();
  private readonly menu: MenuUI;

  private rafId = 0;
  private lastFrameTime = 0;
  private accumulator = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7cc0f4);
    this.scene.fog = new THREE.Fog(0xc6e2f7, 95, 420);

    // Lighting: bright natural sunlight + crisp sky/ground hemisphere bounce
    const hemi = new THREE.HemisphereLight(0xdbf0ff, 0x9fb0c4, 0.95);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfffcf2, 1.9);
    this.sunLight.position.set(45, 85, 35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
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

    // Build materials, level, and city skyline
    this.materials = createMaterialPalette();
    const levelBuilder = new LevelBuilder(this.scene, this.world, this.checkpoints, this.materials);
    levelBuilder.build();
    buildCitySkyline(this.scene, this.materials);

    // Player & Camera
    this.player = new PlayerController(window.innerWidth / window.innerHeight, this.audio);
    this.scene.add(this.player.camera.camera);
    this.resetToStart();

    // Menu UI
    this.menu = new MenuUI(this.state, {
      onStart: () => this.startNewRun(),
      onResume: () => this.resumeGame(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resumeGame();
      },
      onRestartLevel: () => this.startNewRun(),
      onReturnToMenu: () => this.returnToMenu(),
      onSettingsChanged: () => {},
    });

    this.bindEvents();
    this.menu.showMainMenu();
    this.hud.setVisible(false);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.renderer.setSize(w, h);
      this.player.camera.setAspect(w / h);
    });

    window.addEventListener('keydown', (e) => {
      if (this.state.mode !== 'playing') return;
      if (e.code === 'KeyR') {
        this.respawnAtCheckpoint();
        return;
      }
      if (e.code === 'Escape') {
        this.pauseGame();
        return;
      }
      this.player.onKeyDown(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.player.onKeyUp(e.code);
    });

    window.addEventListener('mousemove', (e) => {
      if (this.state.mode !== 'playing') return;
      if (document.pointerLockElement !== this.canvas) return;
      this.player.camera.addLookDelta(e.movementX, e.movementY, this.state.settings.sensitivity);
    });

    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== this.canvas && this.state.mode === 'playing') {
        this.pauseGame();
      }
    });

    // Clicking canvas during gameplay re-acquires pointer lock if needed
    this.canvas.addEventListener('click', () => {
      if (this.state.mode === 'playing' && document.pointerLockElement !== this.canvas) {
        this.requestPointerLock();
      }
    });
  }

  private requestPointerLock(): void {
    try {
      const promise = this.canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {
      // Ignore pointer lock errors in headless/restricted environments
    }
  }

  private exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  private resetToStart(): void {
    this.checkpoints.reset(this.materials.checkpointIdle);
    this.state.elapsedMs = 0;
    const start = this.checkpoints.getCurrent();
    this.state.currentSection = start.sectionName;
    this.player.respawn(start.position, start.yaw);
    this.player.updateCamera(0.016, this.state.settings.reducedMotion);
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.resetToStart();
    this.state.mode = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.requestPointerLock();
  }

  public resumeGame(): void {
    this.audio.unlock();
    this.state.mode = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.requestPointerLock();
  }

  public pauseGame(): void {
    if (this.state.mode !== 'playing') return;
    this.state.mode = 'paused';
    this.player.clearInputs();
    this.audio.silenceWind();
    this.exitPointerLock();
    this.hud.setVisible(false);
    this.menu.showPauseMenu();
  }

  public returnToMenu(): void {
    this.state.mode = 'menu';
    this.player.clearInputs();
    this.audio.silenceWind();
    this.exitPointerLock();
    this.resetToStart();
    this.hud.setVisible(false);
    this.menu.showMainMenu();
  }

  private respawnAtCheckpoint(): void {
    const cp = this.checkpoints.getCurrent();
    this.player.respawn(cp.position, cp.yaw);
    this.state.currentSection = cp.sectionName;
  }

  private checkTriggers(): void {
    const p = this.player.position;
    let activeHint: string | null = null;

    for (const trig of this.world.triggers) {
      if (!this.world.containsPoint(trig.min, trig.max, p)) continue;

      if (trig.type === 'checkpoint' && trig.data) {
        const idx = trig.data.index as number;
        const sectionName = trig.data.sectionName as string;
        if (this.checkpoints.activate(idx, this.materials.checkpointActive)) {
          this.state.currentSection = sectionName;
          this.hud.showCheckpointToast(`CHECKPOINT ${idx} — ${sectionName}`);
          this.audio.playCheckpoint();
        }
      } else if (trig.type === 'hint' && trig.data) {
        activeHint = trig.data.text as string;
      } else if (trig.type === 'finish') {
        this.completeLevel();
        return;
      }
    }

    this.hud.setHint(activeHint);
  }

  private completeLevel(): void {
    this.state.mode = 'finished';
    this.player.clearInputs();
    this.audio.silenceWind();
    this.audio.playFinish();
    this.exitPointerLock();
    this.hud.setVisible(false);

    const isNewRecord = this.state.recordCompletion(this.state.elapsedMs);
    this.menu.showFinishScreen(
      this.state.elapsedMs,
      this.state.bestTimeMs ?? this.state.elapsedMs,
      isNewRecord
    );
  }

  public start(): void {
    this.lastFrameTime = performance.now();
    const loop = (now: number): void => {
      this.rafId = requestAnimationFrame(loop);
      const frameDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      if (this.state.mode === 'playing') {
        this.state.elapsedMs += frameDt * 1000;
        this.accumulator += frameDt;

        while (this.accumulator >= FIXED_DT) {
          this.player.fixedUpdate(FIXED_DT, this.world);
          this.accumulator -= FIXED_DT;

          if (this.player.position.y < PHYSICS.RESPAWN_Y) {
            this.respawnAtCheckpoint();
          }
        }

        this.checkTriggers();
        this.player.updateCamera(frameDt, this.state.settings.reducedMotion);
        this.hud.update(
          this.state.elapsedMs,
          this.state.currentSection,
          this.player.getHudSnapshot(),
          frameDt
        );
      }

      // Keep directional sun shadow frustum centered near the player
      this.sunLight.position.set(
        this.player.position.x + 42,
        this.player.position.y + 82,
        this.player.position.z + 32
      );
      this.sunLight.target.position.copy(this.player.position);

      this.renderer.render(this.scene, this.player.camera.camera);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.materials.dispose();
    this.renderer.dispose();
  }
}
