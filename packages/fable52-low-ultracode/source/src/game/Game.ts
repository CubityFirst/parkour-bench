import * as THREE from 'three';
import type {
  CheckpointDef,
  DebugApi,
  DebugState,
  PlayerEvent,
  Settings,
  SimInput,
} from '../types';
import { TUNING } from '../config';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { Checkpoints } from '../world/Checkpoints';
import { Input } from '../input/Input';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { GameState, loadSettings } from './GameState';

declare global {
  interface Window {
    game?: DebugApi;
  }
}

const LOOK_RADIANS_PER_PIXEL = 0.0022;
const MAX_FRAME_DELTA = 0.1;
const MAX_STEPS_PER_FRAME = 12;
/** Browsers refuse a new pointer lock for roughly a second after Esc; retry after this long. */
const LOCK_RETRY_MS = 700;
const LOCK_TIMEOUT_MS = 1600;
const LOCK_MAX_RETRIES = 2;

export class Game implements DebugApi {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly canvas: HTMLCanvasElement;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;

  private readonly world: CollisionWorld;
  private readonly level: Level;
  private readonly checkpoints: Checkpoints;
  private readonly input: Input;
  private readonly player: PlayerController;
  private readonly fpCamera: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly audio: AudioManager;
  private readonly hud: HUD;
  private readonly menu: Menu;

  private readonly state = new GameState();
  private readonly settings: Settings = loadSettings();

  private readonly frameEvents: PlayerEvent[] = [];
  private readonly menuTarget = new THREE.Vector3();

  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private elapsed = 0;
  private disposed = false;

  /** True while the canvas owns the pointer lock. */
  private locked = false;
  /** A lock request is in flight (or waiting for a retry). */
  private lockPending = false;
  private lockRetries = 0;
  private lockTimer = 0;
  /** Run was started through the debug API: play without pointer lock and never auto-pause. */
  private headless = false;
  /** The debug API is driving the simulation: wall-clock stepping is suspended so
   *  debugSimulate results are deterministic. Cleared when a run is started/resumed from the UI. */
  private simDriven = false;

  constructor(container: HTMLElement, uiRoot: HTMLElement) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.canvas = this.renderer.domElement;
    this.canvas.tabIndex = -1;
    container.appendChild(this.canvas);

    this.camera = new THREE.PerspectiveCamera(
      TUNING.baseFov,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.05,
      2500,
    );
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.world = new CollisionWorld();
    this.level = new Level(this.scene, this.world);
    this.checkpoints = new Checkpoints(this.level);
    this.player = new PlayerController(this.world);
    this.fpCamera = new FirstPersonCamera(this.camera);
    this.body = new PlayerBody(this.scene, this.camera);
    this.audio = new AudioManager();
    this.audio.setVolume(this.settings.volume);
    this.input = new Input();
    this.input.attach(this.canvas);

    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startRun(true);
      },
      onResume: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.resume();
      },
      onRestartRun: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startRun(true);
      },
      onQuitToMenu: () => {
        this.audio.playUiClick();
        this.quitToMenu();
      },
      onSettingsChanged: (settings) => {
        if (settings !== this.settings) Object.assign(this.settings, settings);
        this.audio.setVolume(this.settings.volume);
      },
    });

    this.player.respawn(this.level.spawn.position, this.level.spawn.yaw);
    this.player.state.events.length = 0;
    this.body.setVisible(false);
    this.menu.showMain();

    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    this.canvas.addEventListener('click', this.onCanvasClick);

    window.game = this;
  }

  /** Begin the render loop. */
  start(): void {
    if (this.rafId || this.disposed) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    window.clearTimeout(this.lockTimer);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();

    this.input.dispose();
    this.audio.suspend();
    this.hud.dispose();
    this.menu.dispose();
    this.body.dispose();
    this.level.dispose();
    this.world.clear();
    this.renderer.dispose();
    this.canvas.remove();
    if (window.game === this) delete window.game;
  }

  // ------------------------------------------------------------------ flow

  /** Fresh run from the spawn: timer 0, checkpoints reset. The timer starts immediately. */
  private startRun(wantPointerLock: boolean): void {
    this.checkpoints.reset();
    this.level.resetVisuals();
    this.state.resetRun();
    this.player.respawn(this.level.spawn.position, this.level.spawn.yaw);
    this.player.state.pitch = 0;
    this.player.state.events.length = 0;
    this.fpCamera.reset(this.player.state);
    this.input.reset();
    this.input.consumeLook();
    this.input.consumeRestart();
    this.accumulator = 0;

    this.hud.clearTransient();
    this.hud.setTimer(0);
    this.hud.setSpeed(0);
    this.enterPlaying(wantPointerLock);
    this.hud.flash('GO');
  }

  private enterPlaying(wantPointerLock: boolean): void {
    this.state.phase = 'playing';
    this.menu.hide();
    this.hud.setVisible(true);
    this.body.setVisible(true);
    this.audio.resume();
    if (wantPointerLock) {
      this.headless = false;
      this.simDriven = false;
      this.lockRetries = 0;
      this.requestLock();
    }
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.input.reset();
    this.input.consumeLook();
    this.accumulator = 0;
    this.enterPlaying(true);
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.cancelLockRequest();
    this.state.phase = 'paused';
    this.input.reset();
    this.audio.suspend();
    this.hud.setVisible(false);
    this.menu.showPause();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private quitToMenu(): void {
    this.cancelLockRequest();
    this.state.phase = 'menu';
    this.headless = false;
    this.simDriven = false;
    this.input.reset();
    this.audio.suspend();
    this.hud.setVisible(false);
    this.body.setVisible(false);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();

    this.checkpoints.reset();
    this.level.resetVisuals();
    this.player.respawn(this.level.spawn.position, this.level.spawn.yaw);
    this.player.state.events.length = 0;
    this.camera.fov = TUNING.baseFov;
    this.camera.updateProjectionMatrix();
    this.menu.showMain();
  }

  private finish(): void {
    this.cancelLockRequest();
    this.state.phase = 'finished';
    const { best, isNewBest } = this.state.recordFinish();
    this.input.reset();
    this.audio.suspend();
    this.audio.playFinish();
    this.hud.setTimer(this.state.time);
    this.hud.setVisible(false);
    this.menu.showFinish(this.state.time, best, isNewBest);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private respawnAtCheckpoint(): void {
    const spawn = this.checkpoints.current.spawn;
    this.player.respawn(spawn.position, spawn.yaw);
    this.player.state.pitch = 0;
    this.fpCamera.reset(this.player.state);
    this.state.respawns++;
    this.hud.flash('RESPAWN');
  }

  private onCheckpoint(checkpoint: CheckpointDef): void {
    this.level.setCheckpointReached(checkpoint.id);
    this.hud.showCheckpoint(checkpoint.name);
    this.audio.playCheckpoint();
  }

  // ---------------------------------------------------------- pointer lock

  private requestLock(): void {
    window.clearTimeout(this.lockTimer);
    if (document.pointerLockElement === this.canvas) {
      this.locked = true;
      this.lockPending = false;
      return;
    }
    this.lockPending = true;
    // If neither success nor an error arrives, treat it as a failure.
    this.lockTimer = window.setTimeout(this.onLockFailed, LOCK_TIMEOUT_MS);
    try {
      this.canvas.focus({ preventScroll: true });
      const result = this.canvas.requestPointerLock() as unknown;
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(this.onLockFailed);
      }
    } catch {
      this.onLockFailed();
    }
  }

  private cancelLockRequest(): void {
    this.lockPending = false;
    window.clearTimeout(this.lockTimer);
  }

  /**
   * A lock request was refused (typically because Esc was pressed under a second ago).
   * Retry a couple of times while the click's user activation is still valid; if that
   * also fails, fall back to the pause menu so the player can simply click Resume again.
   */
  private readonly onLockFailed = (): void => {
    if (!this.lockPending || this.locked || this.disposed) return;
    window.clearTimeout(this.lockTimer);
    if (this.lockRetries < LOCK_MAX_RETRIES) {
      this.lockRetries++;
      // The promise rejection and the pointerlockerror event can both report the same
      // failure; the second report just reschedules this one timer.
      this.lockTimer = window.setTimeout(() => {
        if (this.lockPending && this.state.phase === 'playing') this.requestLock();
      }, LOCK_RETRY_MS);
    } else {
      this.lockPending = false;
      this.pause();
    }
  };

  private readonly onPointerLockChange = (): void => {
    this.locked = document.pointerLockElement === this.canvas;
    if (this.locked) {
      this.cancelLockRequest();
      this.input.consumeLook();
      this.lastTime = performance.now();
    } else if (this.state.phase === 'playing' && !this.headless && !this.lockPending) {
      // Esc (or alt-tab) released the pointer.
      this.pause();
    }
  };

  private readonly onPointerLockError = (): void => {
    this.onLockFailed();
  };

  private readonly onCanvasClick = (): void => {
    // A fresh click is a fresh user gesture: try again straight away.
    if (this.state.phase === 'playing' && !this.locked && !this.headless) {
      this.lockRetries = 0;
      this.requestLock();
    }
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    // With pointer lock the browser handles Esc itself; this covers lock-less play.
    if (event.code === 'Escape' && this.state.phase === 'playing' && !this.locked) {
      this.pause();
    }
  };

  private readonly onResize = (): void => {
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  };

  // ------------------------------------------------------------- main loop

  /** True when the simulation should advance with wall-clock time. */
  private isSimulating(): boolean {
    return this.state.phase === 'playing' && !this.simDriven && (this.locked || this.headless);
  }

  /**
   * One fixed simulation step: player update, then kill plane / checkpoint / finish.
   * Shared by the real loop and debugSimulate so both behave identically.
   */
  private fixedStep(): void {
    const dt = TUNING.fixedDt;
    this.player.fixedUpdate(dt, this.input.consumeFrame());
    this.state.time += dt;

    const position = this.player.state.position;
    if (position.y < this.level.killY) {
      this.respawnAtCheckpoint();
      return;
    }
    const reached = this.checkpoints.update(position);
    if (reached) this.onCheckpoint(reached);
    if (this.checkpoints.isInFinish(position)) this.finish();
  }

  private readonly frame = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.frame);

    let delta = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!(delta > 0)) delta = 0;
    if (delta > MAX_FRAME_DELTA) delta = MAX_FRAME_DELTA;
    this.elapsed += delta;

    const playerState = this.player.state;
    const simulating = this.isSimulating();

    if (simulating) {
      // Mouse look once per rendered frame, before the steps that use it.
      const look = this.input.consumeLook();
      if (look.dx !== 0 || look.dy !== 0) {
        const scale = this.settings.sensitivity * LOOK_RADIANS_PER_PIXEL;
        this.player.look(-look.dx * scale, -look.dy * scale);
      }
      if (this.input.consumeRestart()) this.respawnAtCheckpoint();

      this.accumulator += delta;
      let steps = 0;
      while (this.accumulator >= TUNING.fixedDt && this.isSimulating()) {
        if (steps >= MAX_STEPS_PER_FRAME) {
          // Too far behind (slow frame): drop the backlog instead of spiralling.
          this.accumulator = 0;
          break;
        }
        this.fixedStep();
        this.accumulator -= TUNING.fixedDt;
        steps++;
      }
    } else {
      // Discard anything that piled up while not in control.
      this.input.consumeLook();
      this.input.consumeRestart();
    }

    // Drain player events once per rendered frame.
    const events = this.frameEvents;
    events.length = 0;
    const pending = playerState.events;
    for (let i = 0; i < pending.length; i++) events.push(pending[i]);
    pending.length = 0;

    const phase = this.state.phase;
    if (phase === 'menu') {
      this.updateMenuCamera();
    } else if (phase === 'playing') {
      const alpha = simulating ? Math.min(1, this.accumulator / TUNING.fixedDt) : 1;
      this.fpCamera.update(delta, playerState, events, this.settings, alpha);
      this.body.update(delta, playerState, events, this.settings);
      this.audio.handleEvents(events, playerState);
      this.updateHud();
    }
    this.audio.update(delta, playerState, phase === 'playing' && simulating);
    this.level.update(delta, this.elapsed, playerState.position);

    this.renderer.render(this.scene, this.camera);
  };

  private updateHud(): void {
    const playerState = this.player.state;
    this.hud.setTimer(this.state.time);
    this.hud.setSpeed(playerState.speed);
    this.hud.setWallRun(playerState.mode === 'wallrun' ? playerState.wallRunFraction : null);

    let hint: string | null = null;
    if (playerState.canVault) {
      hint = 'E — VAULT';
    } else {
      const p = playerState.position;
      const hints = this.level.hints;
      for (let i = 0; i < hints.length; i++) {
        const zone = hints[i];
        if (
          p.x >= zone.min.x && p.x <= zone.max.x &&
          p.y >= zone.min.y && p.y <= zone.max.y &&
          p.z >= zone.min.z && p.z <= zone.max.z
        ) {
          hint = zone.text;
          break;
        }
      }
    }
    this.hud.setHint(hint);
  }

  /** Slow cinematic drift behind and above the spawn, looking down the start of the route. */
  private updateMenuCamera(): void {
    const spawn = this.level.spawn;
    const t = this.elapsed;
    const forwardX = -Math.sin(spawn.yaw);
    const forwardZ = -Math.cos(spawn.yaw);

    // Sway on an arc centred behind the spawn point.
    const angle = spawn.yaw + Math.sin(t * 0.06) * 0.55;
    const radius = 30 + Math.sin(t * 0.045) * 5;
    const height = 15 + Math.sin(t * 0.08) * 2.5;

    this.menuTarget.set(
      spawn.position.x + forwardX * 16,
      spawn.position.y + 1.5,
      spawn.position.z + forwardZ * 16,
    );
    this.camera.position.set(
      this.menuTarget.x + Math.sin(angle) * radius,
      spawn.position.y + height,
      this.menuTarget.z + Math.cos(angle) * radius,
    );
    this.camera.lookAt(this.menuTarget);
    if (this.camera.fov !== 55) {
      this.camera.fov = 55;
      this.camera.updateProjectionMatrix();
    }
  }

  // ------------------------------------------------------------- debug API

  debugStart(): void {
    this.cancelLockRequest();
    this.startRun(false);
    this.headless = true;
    this.simDriven = false;
  }

  debugState(): DebugState {
    const s = this.player.state;
    return {
      phase: this.state.phase,
      x: s.position.x, y: s.position.y, z: s.position.z,
      vx: s.velocity.x, vy: s.velocity.y, vz: s.velocity.z,
      yaw: s.yaw, pitch: s.pitch,
      mode: s.mode,
      onGround: s.onGround,
      speed: s.speed,
      height: s.height,
      checkpoint: this.checkpoints.currentId,
      time: this.state.time,
      finished: this.state.phase === 'finished',
      respawns: this.state.respawns,
    };
  }

  debugTeleport(x: number, y: number, z: number, yaw: number, pitch = 0): void {
    this.simDriven = true;
    this.player.respawn(new THREE.Vector3(x, y, z), yaw);
    this.player.state.yaw = yaw;
    this.player.state.pitch = pitch;
    this.player.state.events.length = 0;
    this.fpCamera.reset(this.player.state);
  }

  debugLook(yaw: number, pitch?: number): void {
    const s = this.player.state;
    s.yaw = yaw;
    if (pitch !== undefined) s.pitch = pitch;
  }

  debugSimulate(seconds: number, input: SimInput): DebugState {
    // From here on the harness owns the clock (see simDriven).
    this.simDriven = true;
    this.accumulator = 0;
    const steps = Math.max(0, Math.round(seconds / TUNING.fixedDt));
    this.input.setSim(input);
    try {
      for (let i = 0; i < steps && this.state.phase === 'playing'; i++) {
        this.fixedStep();
        // Events are presentation-only; do not let them pile up over long simulations.
        if (this.player.state.events.length > 64) this.player.state.events.length = 0;
      }
    } finally {
      this.input.setSim(null);
      this.input.reset();
    }
    return this.debugState();
  }

  debugRender(): void {
    if (this.state.phase === 'menu') {
      this.updateMenuCamera();
    } else {
      this.fpCamera.reset(this.player.state);
      if (this.state.phase === 'playing') this.updateHud();
    }
    this.level.update(0, this.elapsed, this.player.state.position);
    this.renderer.render(this.scene, this.camera);
  }

  debugLevel(): ReturnType<DebugApi['debugLevel']> {
    const level = this.level;
    return {
      spawn: {
        x: level.spawn.position.x,
        y: level.spawn.position.y,
        z: level.spawn.position.z,
        yaw: level.spawn.yaw,
      },
      checkpoints: level.checkpoints.map((c) => ({
        id: c.id,
        name: c.name,
        x: c.spawn.position.x,
        y: c.spawn.position.y,
        z: c.spawn.position.z,
        yaw: c.spawn.yaw,
      })),
      route: level.route.map((n) => ({
        x: n.position.x,
        y: n.position.y,
        z: n.position.z,
        action: n.action,
        ...(n.note !== undefined ? { note: n.note } : {}),
      })),
      finish: {
        minX: level.finishMin.x, minY: level.finishMin.y, minZ: level.finishMin.z,
        maxX: level.finishMax.x, maxY: level.finishMax.y, maxZ: level.finishMax.z,
      },
      killY: level.killY,
      colliders: this.world.colliders,
    };
  }
}
