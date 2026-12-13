import * as THREE from 'three';

import { FIXED_DT, MAX_FRAME_TIME } from '../core/Constants.ts';
import { Input } from '../core/Input.ts';
import { clamp } from '../core/MathUtils.ts';
import {
  clearEvents,
  copyEvents,
  emptyEvents,
  loadBestTime,
  loadSettings,
  mergeEvents,
  saveBestTime,
  saveSettings,
  type GamePhase,
  type PlayerEvents,
  type Settings,
} from './GameState.ts';
import { PlayerController } from '../player/PlayerController.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { ViewModel } from '../player/ViewModel.ts';
import { MaterialLibrary } from '../world/Materials.ts';
import { Environment } from '../world/Environment.ts';
import { CityGenerator } from '../world/CityGenerator.ts';
import { Level } from '../world/Level.ts';
import { CheckpointSystem } from '../world/Checkpoints.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { AudioManager } from '../audio/AudioManager.ts';

/** Debug surface used by the head-less smoke tests. Never used by gameplay. */
export interface DebugApi {
  readonly phase: GamePhase;
  readonly frames: number;
  readonly time: number;
  readonly checkpoint: number;
  state(): Record<string, number | string | boolean>;
  start(): void;
  restartRun(): void;
  respawn(): void;
  /**
   * Advances the simulation by `seconds` of fixed steps immediately, without
   * waiting for frames. Used by the head-less tests so movement assertions do
   * not depend on how fast the test machine can rasterise.
   */
  step(seconds: number): void;
  /** WebGL renderer string, so a test can report whether it is on real hardware. */
  gpu(): string;
  /** Shadow + lighting diagnostics, used when tuning the art direction. */
  lightingInfo(): Record<string, number | boolean | string>;
  teleport(x: number, y: number, z: number): void;
  setYaw(yaw: number): void;
  /** Sets yaw and pitch together, for scripted screenshot vantage points. */
  setLook(yaw: number, pitch: number): void;
  key(code: string, down: boolean): void;
  rendererInfo(): { calls: number; triangles: number; programs: number };
  /** Centre of the finish volume, so a test can verify the finish trigger. */
  finishPoint(): { x: number; y: number; z: number };
  /** Every checkpoint spawn, so a test can verify each one is standable. */
  checkpointSpawns(): Array<{ name: string; x: number; y: number; z: number; yaw: number }>;
}

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly clock = new THREE.Clock();

  private readonly settings: Settings;
  private readonly input: Input;

  private readonly materials: MaterialLibrary;
  private readonly environment: Environment;
  private readonly city: CityGenerator;
  private readonly level: Level;
  private readonly checkpoints: CheckpointSystem;

  private readonly player: PlayerController;
  private readonly fpCamera: FirstPersonCamera;
  private readonly viewModel: ViewModel;

  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio: AudioManager;

  private phase: GamePhase = 'menu';
  private accumulator = 0;
  private runTime = 0;
  private elapsed = 0;
  private frameCount = 0;
  private bestTime: number | null = null;
  private running = false;
  private rafHandle = 0;

  /** Guards against the pointer-lock-loss handler re-pausing an already paused game. */
  private suppressAutoPause = false;
  /** Timer id for the deferred pointer-lock check. */
  private lockCheckHandle = 0;

  /**
   * One-shot player events latched across every fixed step of the current
   * frame. The player clears `state.events` at the start of each step, so the
   * once-per-frame consumers (audio, HUD, view model) have to read this
   * accumulated copy instead or they lose roughly half of all events.
   */
  private readonly frameEvents: PlayerEvents = emptyEvents();

  constructor(appRoot: HTMLElement, hudRoot: HTMLElement, menuRoot: HTMLElement) {
    this.settings = loadSettings();
    this.bestTime = loadBestTime();

    /* ----------------------------------------------------------- renderer */
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.tabIndex = 0;
    appRoot.appendChild(this.renderer.domElement);

    /* -------------------------------------------------------------- world */
    this.materials = new MaterialLibrary();
    this.environment = new Environment(this.scene, this.settings);
    // The environment needs the renderer to pre-filter its sky into an env map.
    const envWithBuilder = this.environment as Environment & {
      buildEnvironmentMap?: (renderer: THREE.WebGLRenderer) => void;
    };
    envWithBuilder.buildEnvironmentMap?.(this.renderer);

    this.city = new CityGenerator(this.materials);
    this.scene.add(this.city.group);

    this.level = new Level(this.materials);
    this.scene.add(this.level.group);
    this.checkpoints = new CheckpointSystem(this.level);

    /* ------------------------------------------------------------- player */
    this.input = new Input(this.renderer.domElement);
    this.player = new PlayerController(this.level.collision, this.input, this.settings);
    this.fpCamera = new FirstPersonCamera(this.input, this.settings);
    this.fpCamera.setAspect(window.innerWidth / Math.max(1, window.innerHeight));
    this.viewModel = new ViewModel(this.settings);
    this.fpCamera.camera.add(this.viewModel.group);
    this.scene.add(this.fpCamera.camera);

    /* ----------------------------------------------------------------- ui */
    this.hud = new HUD(hudRoot);
    this.menu = new Menu(menuRoot, this.settings);
    this.audio = new AudioManager(this.settings);

    this.menu.onStart = () => this.startRun();
    this.menu.onResume = () => this.resume();
    this.menu.onRestart = () => this.startRun();
    this.menu.onQuit = () => this.toMainMenu();
    this.menu.onSettingsChanged = (s) => this.applySettings(s);

    this.input.onPause = () => this.handlePauseRequest();
    this.input.onPointerLockChange = (locked) => {
      if (locked && this.phase === 'playing') this.hud.showHint('', 0);
    };
    // A click is a fresh user gesture, which is the only reliable way back into
    // pointer lock after the browser has refused or throttled a request.
    this.renderer.domElement.addEventListener('click', this.onCanvasClick);

    window.addEventListener('resize', this.onResize);

    this.resetToStart();
    this.hud.setVisible(false);
    this.menu.showMain(this.bestTime);
  }

  /* ------------------------------------------------------------ lifecycle */

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.rafHandle = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    if (this.rafHandle) cancelAnimationFrame(this.rafHandle);
    this.rafHandle = 0;
  }

  dispose(): void {
    this.stop();
    if (this.lockCheckHandle) clearTimeout(this.lockCheckHandle);
    this.renderer.domElement.removeEventListener('click', this.onCanvasClick);
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.audio.dispose();
    this.viewModel.dispose();
    this.level.dispose();
    this.city.dispose();
    this.environment.dispose();
    this.materials.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /* ---------------------------------------------------------- game states */

  private resetToStart(): void {
    this.checkpoints.reset();
    const s = this.level.start;
    this.player.respawn(s.x, s.y, s.z, s.yaw);
    this.fpCamera.resetSmoothing(this.player.state);
    this.runTime = 0;
    this.accumulator = 0;
    this.hud.setTime(0);
  }

  private startRun(): void {
    this.resetToStart();
    this.phase = 'playing';
    this.menu.hide();
    this.hud.setVisible(true);
    this.input.setEnabled(true);
    this.input.requestPointerLock();
    this.verifyPointerLock();
    this.audio.setEnabled(this.settings.audioEnabled);
    void this.audio.resume();
    if (this.level.hints.length > 0) this.hud.showHint(this.level.hints[0], 5);
  }

  private resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.menu.hide();
    this.hud.setVisible(true);
    this.input.setEnabled(true);
    this.input.requestPointerLock();
    this.verifyPointerLock();
    this.audio.setEnabled(this.settings.audioEnabled);
    void this.audio.resume();
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.setEnabled(false);
    this.suppressAutoPause = true;
    this.input.exitPointerLock();
    this.suppressAutoPause = false;
    // Silences the slide and wall-scrape loops, which otherwise keep playing
    // under the pause screen because their stop events never fire.
    this.audio.setEnabled(false);
    this.menu.showPause();
  }

  private toMainMenu(): void {
    this.phase = 'menu';
    this.input.setEnabled(false);
    this.suppressAutoPause = true;
    this.input.exitPointerLock();
    this.suppressAutoPause = false;
    this.resetToStart();
    this.hud.setVisible(false);
    this.menu.showMain(this.bestTime);
  }

  private handlePauseRequest(): void {
    if (this.suppressAutoPause) return;
    if (this.phase === 'playing') this.pause();
  }

  private finish(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'finished';
    const time = this.runTime;
    const previousBest = this.bestTime;
    const isNewBest = previousBest === null || time < previousBest;
    if (isNewBest) {
      this.bestTime = time;
      saveBestTime(time);
    }
    this.input.setEnabled(false);
    this.suppressAutoPause = true;
    this.input.exitPointerLock();
    this.suppressAutoPause = false;
    this.hud.setVisible(false);
    this.audio.setEnabled(this.settings.audioEnabled);
    this.audio.finish();
    this.menu.showFinish(time, previousBest, isNewBest);
  }

  private applySettings(s: Settings): void {
    saveSettings(s);
    // Never un-mute into a paused game: pause() deliberately silenced the loops.
    this.audio.setEnabled(s.audioEnabled && this.phase !== 'paused');
    this.environment.setQuality(s.highQuality);
  }

  /** Puts the player back at the most recent checkpoint without resetting the timer. */
  private respawnAtCheckpoint(): void {
    const idx = clamp(this.checkpoints.current, 0, this.level.checkpoints.length - 1);
    const cp = this.level.checkpoints[idx];
    if (cp) {
      this.player.respawn(cp.spawnX, cp.spawnY, cp.spawnZ, cp.spawnYaw);
    } else {
      const s = this.level.start;
      this.player.respawn(s.x, s.y, s.z, s.yaw);
    }
    this.fpCamera.resetSmoothing(this.player.state);
    this.accumulator = 0;
    this.hud.flashRespawn();
    this.audio.respawn();
  }

  /* ----------------------------------------------------------------- loop */

  private frame = (): void => {
    if (!this.running) return;
    this.rafHandle = requestAnimationFrame(this.frame);

    const dt = Math.min(this.clock.getDelta(), MAX_FRAME_TIME);
    this.elapsed += dt;
    this.frameCount++;

    const state = this.player.state;
    let alpha = 1;

    if (this.phase === 'playing') {
      // Look is sampled at render rate so aiming never feels stepped.
      this.fpCamera.updateLook(state, dt);

      if (this.input.consumePress('restart')) {
        this.respawnAtCheckpoint();
      }

      this.runTime += dt;
      this.accumulator += dt;
      clearEvents(this.frameEvents);
      // Hard cap the number of catch-up steps so a long stall cannot freeze the tab.
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 12) {
        this.player.fixedUpdate(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
        mergeEvents(this.frameEvents, state.events);
        this.afterPhysicsStep();
        if (this.phase !== 'playing') break;
      }
      // Hand the latched events to the per-frame consumers below.
      copyEvents(state.events, this.frameEvents);
      if (this.accumulator > FIXED_DT * 12) this.accumulator = 0;
      alpha = clamp(this.accumulator / FIXED_DT, 0, 1);

      this.hud.setTime(this.runTime);
      this.hud.setSpeed(state.speed);
      this.hud.setState(state);
    } else {
      // Keep the world alive behind the menus, but freeze the simulation.
      state.prevPosition.copy(state.position);
      clearEvents(this.frameEvents);
      clearEvents(state.events);
    }

    this.fpCamera.updateTransform(state, dt, alpha);
    this.viewModel.update(state, dt);
    this.audio.update(state, dt);
    this.hud.update(dt);
    this.checkpoints.update(dt);
    this.level.update(this.elapsed);
    this.environment.update(dt, this.fpCamera.camera.position);

    this.renderer.render(this.scene, this.fpCamera.camera);
    this.input.endFrame();
  };

  /** Checkpoint / finish / fall-out tests, run after every fixed physics step. */
  private afterPhysicsStep(): void {
    const p = this.player.state.position;

    if (p.y < this.level.killY) {
      this.respawnAtCheckpoint();
      return;
    }

    const reached = this.checkpoints.test(p.x, p.y, p.z);
    if (reached >= 0) {
      this.player.state.checkpoint = reached;
      const def = this.level.checkpoints[reached];
      this.hud.showCheckpoint(def ? def.name : `CHECKPOINT ${reached}`, reached + 1, this.level.checkpoints.length);
      this.audio.checkpoint();
      const hint = this.level.hints[reached];
      if (hint) this.hud.showHint(hint, 4.5);
    }

    if (this.checkpoints.testFinish(p.x, p.y, p.z)) {
      this.finish();
    }
  }

  /** Re-acquires pointer lock if a request was refused while playing. */
  private onCanvasClick = (): void => {
    if (this.phase === 'playing' && !this.input.pointerLocked) {
      this.input.requestPointerLock();
    }
  };

  /**
   * Pointer lock is asynchronous and can be denied. If we are still unlocked a
   * moment after entering play, tell the player how to fix it rather than
   * leaving them with a dead mouse.
   */
  private verifyPointerLock(): void {
    if (this.lockCheckHandle) clearTimeout(this.lockCheckHandle);
    this.lockCheckHandle = setTimeout(() => {
      this.lockCheckHandle = 0;
      if (this.phase === 'playing' && !this.input.pointerLocked) {
        this.hud.showHint('CLICK TO LOOK AROUND', 6);
      }
    }, 450) as unknown as number;
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.fpCamera.setAspect(w / h);
  };

  /* ---------------------------------------------------------------- debug */

  /**
   * Returns a small scripted interface used by the head-less smoke tests.
   * It only exposes things a player could already do, plus read-only state.
   */
  debugApi(): DebugApi {
    const game = this;
    return {
      get phase() {
        return game.phase;
      },
      get frames() {
        return game.frameCount;
      },
      get time() {
        return game.runTime;
      },
      get checkpoint() {
        return game.checkpoints.current;
      },
      state() {
        const s = game.player.state;
        return {
          x: s.position.x,
          y: s.position.y,
          z: s.position.z,
          vx: s.velocity.x,
          vy: s.velocity.y,
          vz: s.velocity.z,
          speed: s.speed,
          yaw: s.yaw,
          pitch: s.pitch,
          grounded: s.grounded,
          mode: s.mode,
          stance: s.stance,
          eyeHeight: s.eyeHeight,
        };
      },
      start() {
        game.startRun();
      },
      restartRun() {
        game.startRun();
      },
      respawn() {
        game.respawnAtCheckpoint();
      },
      step(seconds: number) {
        if (game.phase !== 'playing') return;
        const steps = Math.max(0, Math.min(20000, Math.round(seconds / FIXED_DT)));
        clearEvents(game.frameEvents);
        for (let i = 0; i < steps; i++) {
          game.runTime += FIXED_DT;
          game.player.fixedUpdate(FIXED_DT);
          mergeEvents(game.frameEvents, game.player.state.events);
          game.afterPhysicsStep();
          if (game.phase !== 'playing') break;
        }
        copyEvents(game.player.state.events, game.frameEvents);
      },
      lightingInfo() {
        let casters = 0;
        let receivers = 0;
        let meshes = 0;
        game.scene.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            meshes++;
            if (o.castShadow) casters++;
            if (o.receiveShadow) receivers++;
          }
        });
        const sun = game.environment.sun;
        const cam = sun.shadow.camera;
        return {
          shadowMapEnabled: game.renderer.shadowMap.enabled,
          shadowMapAllocated: sun.shadow.map !== null,
          shadowMapSize: sun.shadow.mapSize.width,
          shadowCamHalf: cam.right,
          shadowCamNear: cam.near,
          shadowCamFar: cam.far,
          sunIntensity: sun.intensity,
          sunCastShadow: sun.castShadow,
          sunX: +sun.position.x.toFixed(1),
          sunY: +sun.position.y.toFixed(1),
          sunZ: +sun.position.z.toFixed(1),
          targetX: +sun.target.position.x.toFixed(1),
          targetY: +sun.target.position.y.toFixed(1),
          targetZ: +sun.target.position.z.toFixed(1),
          meshes,
          casters,
          receivers,
          exposure: game.renderer.toneMappingExposure,
          envIntensity: game.scene.environmentIntensity,
        };
      },
      gpu() {
        const gl = game.renderer.getContext();
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (!dbg) return String(gl.getParameter(gl.RENDERER));
        return String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
      },
      teleport(x: number, y: number, z: number) {
        game.player.respawn(x, y, z, game.player.state.yaw);
        game.fpCamera.resetSmoothing(game.player.state);
      },
      setYaw(yaw: number) {
        game.player.state.yaw = yaw;
      },
      setLook(yaw: number, pitch: number) {
        game.player.state.yaw = yaw;
        game.player.state.pitch = pitch;
        game.fpCamera.resetSmoothing(game.player.state);
      },
      key(code: string, down: boolean) {
        window.dispatchEvent(
          new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }),
        );
      },
      rendererInfo() {
        const info = game.renderer.info;
        return {
          calls: info.render.calls,
          triangles: info.render.triangles,
          programs: info.programs ? info.programs.length : 0,
        };
      },
      finishPoint() {
        const f = game.level.finish;
        return {
          x: (f.minX + f.maxX) / 2,
          y: f.minY + 0.1,
          z: (f.minZ + f.maxZ) / 2,
        };
      },
      checkpointSpawns() {
        return game.level.checkpoints.map((c) => ({
          name: c.name,
          x: c.spawnX,
          y: c.spawnY,
          z: c.spawnZ,
          yaw: c.spawnYaw,
        }));
      },
    };
  }
}
