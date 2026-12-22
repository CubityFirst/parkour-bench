/**
 * Wires everything together: fixed-step simulation, run flow (menu, pause, finish) and
 * rendering. Gameplay rules live in player/ and world/; this file only connects them.
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { BodyModel } from '../player/BodyModel';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { horizontalSpeed } from '../player/PlayerPhysics';
import { idleInput, type PlayerEvent, type PlayerInput } from '../player/types';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { createCity, type City } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { createEnvironment, type Environment } from '../world/Environment';
import { createLevel } from '../world/Level';
import { buildLevelMeshes, type LevelMeshes } from '../world/LevelMeshes';
import type { LevelData, Vec3 } from '../world/types';
import { loadBestTime, loadSettings, recordTime, saveSettings, type GamePhase, type Settings } from './GameState';
import { Input } from './Input';
import { PostFX } from './PostFX';

/** Physics runs at a fixed 120 Hz whatever the display does. */
export const FIXED_STEP = 1 / 120;
const MAX_FRAME = 0.1;
const MAX_PITCH = 1.5;

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly level: LevelData = createLevel();
  private readonly player: PlayerController;
  private readonly checkpoints: Checkpoints;
  private readonly environment: Environment;
  private readonly levelMeshes: LevelMeshes;
  private readonly city: City;
  private readonly postfx: PostFX;
  private readonly view = new FirstPersonCamera();
  private readonly body = new BodyModel();
  private readonly audio = new AudioManager();
  private readonly input: Input;
  private readonly hud: HUD;
  private readonly menu: Menu;

  private settings: Settings = loadSettings();
  private phase: GamePhase = 'menu';
  private runTime = 0;
  private timing = false;
  private falls = 0;
  private splits: { name: string; time: number }[] = [];
  private accumulator = 0;
  private lastFrame = 0;
  private elapsed = 0;
  private menuAngle = 0;
  private previousPos: Vec3 = { x: 0, y: 0, z: 0 };
  private lastInput: PlayerInput = idleInput();
  private hint: string | null = null;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    const world = new CollisionWorld(this.level.solids);
    this.player = new PlayerController(world, this.level.ziplines);
    this.checkpoints = new Checkpoints(this.level);

    this.environment = createEnvironment(this.renderer, this.scene);
    this.levelMeshes = buildLevelMeshes(this.level);
    this.city = createCity(this.level);
    this.scene.add(this.levelMeshes.group, this.city.group);
    this.postfx = new PostFX(this.renderer);

    this.input = new Input(canvas);
    this.input.onUnlock = () => this.pause();
    this.input.onPauseKey = () => this.pause();
    this.input.onRestartKey = () => this.respawn();

    this.hud = new HUD(uiRoot);
    this.menu = new Menu(
      uiRoot,
      {
        onStart: () => this.startRun(),
        onResume: () => this.resume(),
        onRestartCheckpoint: () => {
          this.respawn();
          this.resume();
        },
        onRestartRun: () => this.startRun(),
        onQuit: () => this.showMainMenu(),
        onSettings: (settings) => this.applySettings(settings),
      },
      this.settings,
    );

    canvas.addEventListener('click', () => {
      if (this.phase === 'playing') this.input.requestLock();
    });
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('beforeunload', (event) => {
      // Ctrl+W can't be blocked by a page, so at least ask before a run is lost.
      if (this.timing && this.phase !== 'finished' && this.phase !== 'menu') event.preventDefault();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });

    this.applySettings(this.settings);
    this.resize();
    this.showMainMenu();
    this.renderer.setAnimationLoop((time) => this.frame(time));
  }

  // ------------------------------------------------------------------ run flow

  private showMainMenu(): void {
    this.phase = 'menu';
    this.input.setActive(false);
    this.input.releaseLock();
    this.resetRun();
    this.hud.show(false);
    this.audio.setPaused(true);
    this.menu.showMain(loadBestTime());
  }

  private resetRun(): void {
    this.checkpoints.reset();
    this.runTime = 0;
    this.timing = false;
    this.falls = 0;
    this.splits = [];
    this.placeAtSpawn();
  }

  private placeAtSpawn(): void {
    const spawn = this.checkpoints.spawn();
    this.player.reset(spawn.pos, spawn.yaw);
    this.previousPos = { ...this.player.state.pos };
    this.accumulator = 0;
    this.view.reset();
    this.body.reset();
  }

  private startRun(): void {
    this.resetRun();
    this.phase = 'playing';
    this.menu.hide();
    this.hud.show(true);
    this.hud.setTimer(0);
    this.hud.setCheckpoint(0, this.checkpoints.total);
    this.hud.notify('Calder Heights', 'Follow the red to the gate');
    this.audio.unlock();
    this.audio.setPaused(false);
    this.input.setActive(true);
    this.input.requestLock();
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.setActive(false);
    this.input.releaseLock();
    this.audio.setPaused(true);
    this.menu.showPause();
  }

  private resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.menu.hide();
    this.audio.setPaused(false);
    this.input.setActive(true);
    this.input.requestLock();
  }

  private respawn(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.falls++;
    this.placeAtSpawn();
    this.hud.flash();
    this.audio.respawn();
  }

  private finish(): void {
    this.phase = 'finished';
    this.input.setActive(false);
    this.input.releaseLock();
    const record = recordTime(this.runTime);
    this.audio.finish();
    this.hud.show(false);
    this.menu.showFinish({ time: this.runTime, falls: this.falls, splits: this.splits, ...record });
  }

  private applySettings(settings: Settings): void {
    this.settings = settings;
    this.audio.setVolume(settings.volume);
    saveSettings(settings);
  }

  // ------------------------------------------------------------------ simulation

  /** Advances the simulation by one fixed step. */
  private step(input: PlayerInput): void {
    const state = this.player.state;
    this.previousPos.x = state.pos.x;
    this.previousPos.y = state.pos.y;
    this.previousPos.z = state.pos.z;
    this.lastInput = input;
    if (input.moveX || input.moveZ || input.jumpPressed) this.timing = true;

    this.player.step(input, FIXED_STEP);
    if (this.timing) this.runTime += FIXED_STEP;
    for (const event of this.player.drainEvents()) this.dispatch(event);

    const reached = this.checkpoints.update(state.pos);
    if (reached) {
      this.splits.push({ name: reached.name, time: this.runTime });
      this.hud.setCheckpoint(reached.id, this.checkpoints.total);
      this.hud.notify('Checkpoint', reached.name);
      this.audio.checkpoint();
    }
    if (this.checkpoints.hasFallen(state.pos)) this.respawn();
    else if (this.checkpoints.reachedFinish(this.previousPos, state.pos)) this.finish();
  }

  private dispatch(event: PlayerEvent): void {
    this.audio.handle(event);
    this.view.handle(event);
    this.body.handle(event);
  }

  private frame(time: number): void {
    const dt = Math.min(MAX_FRAME, Math.max(0, (time - (this.lastFrame || time)) / 1000));
    this.lastFrame = time;
    this.advance(dt);
    this.render(dt);
  }

  private advance(dt: number): void {
    if (this.phase !== 'playing') return;
    // Without the mouse (a refused lock just after Esc) the run holds until the player clicks.
    if (!this.input.locked) {
      this.input.flush();
      this.accumulator = 0;
      return;
    }
    const state = this.player.state;
    const look = this.input.consumeLook(this.settings.sensitivity);
    state.yaw += look.yaw;
    state.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, state.pitch + look.pitch));

    this.accumulator += dt;
    while (this.accumulator >= FIXED_STEP && this.phase === 'playing') {
      this.accumulator -= FIXED_STEP;
      this.step(this.input.sample());
    }
  }

  private render(dt: number): void {
    const state = this.player.state;
    const frozen = this.phase === 'paused';
    if (!frozen) this.elapsed += dt;
    const camera = this.view.camera;

    if (this.phase === 'menu') {
      this.menuAngle += dt * 0.05;
      const swing = Math.sin(this.menuAngle);
      camera.position.set(-6 + swing * 5, 70, 16);
      camera.rotation.set(-0.2, -0.12 + swing * 0.14, 0, 'YXZ');
      if (camera.fov !== 70) {
        camera.fov = 70;
        camera.updateProjectionMatrix();
      }
    } else {
      // Interpolate between the last two physics steps so motion stays smooth at any refresh rate.
      const alpha = this.phase === 'playing' ? this.accumulator / FIXED_STEP : 1;
      const eye = {
        x: this.previousPos.x + (state.pos.x - this.previousPos.x) * alpha,
        y: this.previousPos.y + (state.pos.y - this.previousPos.y) * alpha,
        z: this.previousPos.z + (state.pos.z - this.previousPos.z) * alpha,
      };
      this.view.update(frozen ? 0 : dt, state, this.lastInput, this.settings, eye);
    }

    const speed = this.phase === 'playing' ? horizontalSpeed(state.vel) : 0;
    this.environment.update(camera.position);
    this.levelMeshes.update(this.elapsed, this.checkpoints.current);
    this.city.update(this.elapsed, camera.position);

    if (this.phase === 'playing') {
      this.audio.update(dt, speed, state.mode);
      this.hud.setTimer(this.runTime);
      const hint = this.checkpoints.hintAt(state.pos);
      if (hint !== this.hint) {
        this.hint = hint;
        this.hud.setHint(hint);
      }
    }

    const rush = this.settings.reducedMotion ? 0 : Math.max(0, Math.min(1, (speed - 8.5) / 8));
    this.postfx.render(this.scene, camera, rush);
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.body.update(frozen ? 0 : dt, state, camera);
      this.body.render(this.renderer);
    }
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    // Browser zoom and moving between monitors change the pixel ratio.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(width, height);
    this.view.resize(width, height);
    this.postfx.resize();
  }

  // ------------------------------------------------------------------ test access

  /** Deterministic controls for headless tests; only exposed with `?debug` in the URL. */
  debugApi() {
    return {
      start: () => this.startRun(),
      phase: () => this.phase,
      state: () => structuredClone(this.player.state),
      runTime: () => this.runTime,
      checkpoint: () => this.checkpoints.current,
      teleport: (x: number, y: number, z: number, yaw: number, pitch = 0) => {
        this.player.reset({ x, y, z }, yaw);
        this.player.state.pitch = pitch;
        this.previousPos = { x, y, z };
        this.accumulator = 0;
        this.view.reset();
        this.body.reset();
      },
      /** Steps the fixed loop synchronously with a held input. */
      simulate: (seconds: number, held: Partial<PlayerInput> = {}) => {
        const steps = Math.round(seconds / FIXED_STEP);
        for (let i = 0; i < steps && this.phase === 'playing'; i++) {
          const input = { ...idleInput(), ...held };
          if (i > 0) input.jumpPressed = input.slidePressed = input.interactPressed = false;
          this.step(input);
          this.view.update(FIXED_STEP, this.player.state, input, this.settings, this.player.state.pos);
          this.body.update(FIXED_STEP, this.player.state, this.view.camera);
        }
      },
      pause: () => this.pause(),
      resume: () => this.resume(),
      stats: () => ({ calls: this.postfx.lastCalls, triangles: this.postfx.lastTriangles }),
    };
  }
}
