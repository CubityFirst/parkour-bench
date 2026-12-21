/**
 * Glue between the simulation and everything the player sees, hears and presses.
 * The simulation runs at a fixed 120 Hz; rendering interpolates between steps.
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { PlayerBody } from '../player/PlayerBody';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import type { GameEvent, Settings } from '../types';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { inside } from '../world/Checkpoints';
import { buildCity } from '../world/CityGenerator';
import { createLevel } from '../world/Level';
import { buildLevelMeshes, disposeObject3D } from '../world/LevelMesh';
import { createEnvironment, type Environment } from '../world/Sky';
import { loadBest, loadSettings, saveBest, saveSettings, type Phase } from './GameState';
import { Input } from './Input';
import { FIXED_DT, Simulation } from './Simulation';

const MOUSE_SCALE = 0.0022;
const PITCH_LIMIT = 1.52;
const LOCKED_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'Space', 'ShiftLeft', 'ControlLeft', 'ControlRight'];

interface KeyboardLock {
  lock?: (keys: string[]) => Promise<void>;
  unlock?: () => void;
}

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly view = new FirstPersonCamera();
  private readonly sim = new Simulation(createLevel());
  private readonly input = new Input();
  private readonly audio = new AudioManager();
  private readonly environment: Environment;
  private readonly levelMeshes: THREE.Group;
  private readonly city: THREE.Group;
  private readonly body: PlayerBody;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private settings: Settings = loadSettings();
  private phase: Phase = 'menu';
  private accumulator = 0;
  private lastFrame = performance.now();
  private menuTime = 0;
  private readonly previous = new THREE.Vector3();
  private readonly feet = new THREE.Vector3();
  private readonly listeners = new AbortController();

  constructor(container: HTMLElement, ui: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(this.renderer.domElement);

    this.environment = createEnvironment(this.scene, this.renderer);
    this.levelMeshes = buildLevelMeshes(this.sim.level);
    this.city = buildCity(this.sim.level);
    this.scene.add(this.levelMeshes, this.city, this.view.camera);
    this.body = new PlayerBody(this.view.camera, this.scene);

    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.sim.respawn(false);
        this.resume();
      },
      onRestartRun: () => this.startRun(),
      onQuit: () => this.toMenu(),
      onSettings: (s) => {
        this.settings = s;
        saveSettings(s);
        this.audio.setVolume(s.volume);
        // Unticking the box should leave fullscreen, not just stop entering it.
        if (!s.fullscreen && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      },
    });

    const { signal } = this.listeners;
    window.addEventListener('resize', () => this.resize(), { signal });
    document.addEventListener('pointerlockchange', () => this.onLockChange(), { signal });
    document.addEventListener('pointerlockerror', () => this.onLockFailed(), { signal });
    window.addEventListener(
      'beforeunload',
      (e) => {
        // Guards against Ctrl+W while sliding in a window.
        if (this.phase === 'playing') e.preventDefault();
      },
      { signal },
    );
    document.addEventListener(
      'visibilitychange',
      () => {
        if (this.phase === 'playing' && document.hidden) this.pause();
        // The finish screen keeps its music, but not in a hidden tab.
        else if (this.phase === 'finished') {
          if (document.hidden) this.audio.suspend();
          else this.audio.resume();
        }
      },
      { signal },
    );
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.code === 'Escape' && !e.repeat && this.phase === 'playing') this.pause();
      },
      { signal },
    );

    this.resize();
    this.toMenu();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // ------------------------------------------------------------------ phases

  private toMenu(): void {
    this.phase = 'menu';
    this.releaseControls();
    this.audio.reset();
    this.sim.restartRun();
    this.resetPresentation();
    this.body.setVisible(false);
    this.hud.hide();
    this.menu.setNotice(null);
    this.menu.showMain(loadBest());
  }

  private startRun(): void {
    this.audio.reset(); // Cut any tails left over from the last run.
    this.sim.restartRun();
    this.resetPresentation();
    this.resume();
  }

  private resume(): void {
    this.phase = 'playing';
    this.menu.setNotice(null);
    this.menu.hide();
    this.hud.show();
    this.hud.setPaused(false);
    this.body.setVisible(true);
    this.input.setActive(true);
    this.audio.unlock();
    this.audio.setVolume(this.settings.volume);
    this.audio.resume();
    this.lastFrame = performance.now();
    this.accumulator = 0;
    void this.captureControls();
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.releaseControls();
    this.hud.setPaused(true);
    this.menu.showPause();
  }

  private finish(time: number): void {
    this.phase = 'finished';
    const previous = loadBest();
    const isNewBest = previous === null || time < previous;
    if (isNewBest) saveBest(time);
    this.input.setActive(false);
    this.exitPointerLock();
    this.unlockKeyboard();
    this.hud.hide();
    this.menu.showFinish({
      time,
      best: isNewBest ? time : previous,
      isNewBest,
      falls: this.sim.falls,
      splits: this.sim.splits,
    });
  }

  private releaseControls(): void {
    this.input.setActive(false);
    this.audio.suspend();
    this.exitPointerLock();
    this.unlockKeyboard();
  }

  private unlockKeyboard(): void {
    (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard?.unlock?.();
  }

  private exitPointerLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private async captureControls(): Promise<void> {
    const canvas = this.renderer.domElement;
    try {
      if (this.settings.fullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      if (document.fullscreenElement) {
        await (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard?.lock?.(LOCKED_KEYS);
      }
    } catch {
      /* Fullscreen is a convenience; play on without it. */
    }
    if (this.phase !== 'playing' || document.pointerLockElement === canvas) return;
    try {
      await canvas.requestPointerLock();
    } catch {
      this.onLockFailed();
    }
  }

  private onLockChange(): void {
    if (!document.pointerLockElement && this.phase === 'playing') this.pause();
    // A lock granted after the game already left play is handed straight back.
    else if (document.pointerLockElement && this.phase !== 'playing') document.exitPointerLock();
  }

  private onLockFailed(): void {
    if (this.phase !== 'playing') return;
    this.pause();
    this.menu.setNotice('The browser did not release the mouse yet. Click Resume to try again.');
  }

  // ------------------------------------------------------------------ frame

  private resetPresentation(): void {
    const p = this.sim.player.state.pos;
    this.previous.set(p.x, p.y, p.z);
    this.feet.copy(this.previous);
    this.view.reset(p.y);
    this.body.reset();
    this.input.clear();
    this.hud.reset();
    this.hud.setSection(this.sim.checkpoints.reached + 1, this.sim.checkpoints.total + 1, 'FIRST STEPS');
  }

  private frame(): void {
    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.advance(dt);
    this.renderer.render(this.scene, this.view.camera);
  }

  /** Runs game logic for `dt` seconds of wall-clock time. */
  private advance(dt: number): void {
    const state = this.sim.player.state;
    const camera = this.view.camera;

    if (this.phase === 'menu') {
      // A slow look around the first rooftop behind the title.
      this.menuTime += dt;
      const sway = this.settings.reduceMotion ? 0 : Math.sin(this.menuTime * 0.09);
      camera.position.set(sway * 6, 19, 17);
      camera.rotation.set(-0.17, sway * 0.22, 0, 'YXZ');
      this.environment.update(camera.position, dt);
      return;
    }

    if (this.phase === 'playing') {
      const mouse = this.input.takeMouse();
      const scale = MOUSE_SCALE * this.settings.sensitivity;
      state.yaw -= mouse.x * scale;
      state.pitch = THREE.MathUtils.clamp(state.pitch - mouse.y * scale, -PITCH_LIMIT, PITCH_LIMIT);
      if (this.input.takeRestart()) this.sim.respawn(false);

      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT && !this.sim.finished) {
        this.previous.set(state.pos.x, state.pos.y, state.pos.z);
        this.sim.step(this.input.frame());
        this.accumulator -= FIXED_DT;
        this.dispatch();
      }
      this.dispatch();
      this.hud.update(dt);
    }

    const alpha = this.phase === 'playing' ? this.accumulator / FIXED_DT : 1;
    this.feet.set(state.pos.x, state.pos.y, state.pos.z);
    // Interpolate, except across teleports.
    if (this.previous.distanceToSquared(this.feet) < 4) this.feet.lerpVectors(this.previous, this.feet, alpha);
    const animDt = this.phase === 'paused' ? 0 : dt;
    this.view.update(animDt, state, this.feet, this.settings.reduceMotion);
    this.body.update(animDt, state, this.view.eye, this.settings.reduceMotion);
    this.environment.update(this.view.eye, animDt);
    if (this.phase === 'playing') this.audio.update(dt, state);
    // Let the fanfare ring out while the wind and movement loops fade away.
    else if (this.phase === 'finished') this.audio.settle(dt);

    this.hud.setTime(this.sim.time);
    this.hud.setSpeed(state.speed);
    if (this.phase === 'playing') {
      const hint = this.sim.level.hints.find((h) => inside(state.pos, h.min, h.max));
      this.hud.setHint(hint?.text ?? null);
    }
  }

  private dispatch(): void {
    for (const e of this.sim.events.splice(0)) this.handle(e);
  }

  private handle(e: GameEvent): void {
    this.audio.onEvent(e);
    this.body.onEvent(e);
    this.view.onEvent(e);
    if (e.type === 'checkpoint') {
      const total = this.sim.checkpoints.total;
      this.hud.checkpoint(e.label, e.index, total);
      this.hud.setSection(e.index + 1, total + 1, e.label);
    } else if (e.type === 'respawn') {
      this.hud.fade();
      const p = this.sim.player.state.pos;
      this.previous.set(p.x, p.y, p.z);
      this.view.reset(p.y);
      this.body.reset();
      this.input.clearEdges(); // Keys still held keep working after a respawn.
    } else if (e.type === 'finish') {
      this.finish(e.time);
    }
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(w, h);
    this.view.camera.aspect = w / h;
    this.view.camera.updateProjectionMatrix();
  }

  /** Hooks for automated tests (development, or ?debug). */
  debugApi() {
    return {
      sim: this.sim,
      input: this.input,
      renderer: this.renderer,
      scene: this.scene,
      camera: this.view.camera,
      phase: () => this.phase,
      advance: (seconds: number) => {
        for (let t = 0; t < seconds - 1e-9; t += 1 / 60) this.advance(1 / 60);
      },
      render: () => this.renderer.render(this.scene, this.view.camera),
      stopLoop: () => this.renderer.setAnimationLoop(null),
    };
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.listeners.abort();
    this.releaseControls();
    this.input.dispose();
    this.body.dispose();
    this.audio.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.environment.dispose();
    disposeObject3D(this.levelMeshes);
    disposeObject3D(this.city);
    this.renderer.dispose();
  }
}
