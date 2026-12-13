/**
 * Game - wires every module together and owns the frame loop.
 *
 *   input -> fixed-step PlayerController (120 Hz, decoupled from render rate)
 *         -> interpolated PlayerView -> FirstPersonCamera / PlayerBody / Audio / HUD -> render
 *
 * Phases: menu (cinematic camera over the start roof) -> playing <-> paused -> finished.
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { CAMERA, FIXED_DT, MAX_FRAME_TIME, PLAYER } from '../config';
import { Input } from '../input/Input';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import type { AudioFrame, CheckpointSpec, Environment, InputSnapshot, Materials, Settings } from '../types';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { createCity, type City } from '../world/CityGenerator';
import { createEnvironment } from '../world/Environment';
import { buildLevel, type Level } from '../world/Level';
import { createMaterials } from '../world/Materials';
import { GameState, saveSettings, sanitizeSettings } from './GameState';

/** Never simulate more than this many fixed steps per rendered frame (spiral-of-death guard). */
const MAX_STEPS_PER_FRAME = Math.ceil(MAX_FRAME_TIME / FIXED_DT) + 1;
/** Pixel-ratio cap: crisp on HiDPI laptops without quadrupling the fragment load. */
const MAX_PIXEL_RATIO = 1.75;
/** Respawn when this far below the last checkpoint (the route only ever descends from there). */
const KILL_BELOW_SPAWN = 24;

/** What the debug API can feed the simulation (same fields as the real input snapshot). */
export type DebugInput = Partial<InputSnapshot> & { yaw?: number; pitch?: number };

export class Game {
  readonly state = new GameState();

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly materials: Materials;
  private readonly environment: Environment;
  private readonly level: Level;
  private readonly city: City;
  private readonly player: PlayerController;
  private readonly cameraRig: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly input: Input;
  private readonly audio: AudioManager;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly checkpoints: Checkpoints;

  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private menuTime = 0;
  private disposed = false;
  private readonly look = { x: 0, y: 0 };
  private readonly menuLookAt = new THREE.Vector3();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly uiRoot: HTMLElement,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    this.renderer.autoClear = false; // the first-person body is drawn in a second pass
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.materials = createMaterials();
    this.environment = createEnvironment(this.renderer, this.scene);
    this.level = buildLevel(this.materials);
    this.scene.add(this.level.group);
    this.city = createCity(this.scene, {
      exclude: this.level.buildings.map((b) => ({ rect: b.rect, topY: b.topY })),
    });

    this.player = new PlayerController(this.level.world);
    this.cameraRig = new FirstPersonCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this.cameraRig.reduceMotion = this.state.settings.reduceMotion;
    this.body = new PlayerBody();
    this.body.setSunDirection(this.environment.sunDirection);
    this.checkpoints = new Checkpoints(this.level.start, this.level.checkpoints, this.level.hints);

    this.input = new Input(canvas);
    this.input.onLockChange = (locked) => {
      // Esc (or any other loss of the lock) while playing opens the pause menu.
      if (!locked && this.state.phase === 'playing') this.pause();
    };
    this.input.onLockError = () => {
      // Lock refused (browser cool-down after Esc, embedded frame ...): keep playing with
      // plain mouse movement; a click on the canvas retries the lock.
      if (this.state.phase === 'playing') this.input.unlockedLook = true;
    };
    this.input.onRestartKey = () => {
      if (this.state.phase === 'playing') this.respawnAtCheckpoint();
    };
    this.input.attach();

    this.audio = new AudioManager(this.state.settings.volume);
    this.hud = new HUD(uiRoot);
    this.hud.setVisible(false);
    this.menu = new Menu(uiRoot, this.state.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartRun: () => this.startRun(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resume();
      },
      onQuitToMenu: () => this.showMainMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });

    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('visibilitychange', this.onVisibility);
    canvas.addEventListener('click', this.onCanvasClick);
    uiRoot.addEventListener('click', this.onUiClick);

    this.showMainMenu();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  /* ------------------------------------------------------------------------ */
  /* State transitions                                                         */
  /* ------------------------------------------------------------------------ */

  /** Begin a fresh run from the start roof. Must be called from a user gesture (pointer lock). */
  private startRun(): void {
    this.audio.unlock();
    this.state.resetRun();
    this.checkpoints.reset();
    this.player.respawn(this.level.start);
    this.player.hasMoved = false;
    this.cameraRig.reset();
    this.accumulator = 0;
    this.player.events.length = 0;
    this.hud.setTimer(0);
    this.hud.setProgress(0);
    this.hud.setHint(null);
    this.hud.setVisible(true);
    this.beginPlaying();
  }

  private resume(): void {
    this.audio.unlock();
    this.beginPlaying();
  }

  private beginPlaying(): void {
    this.state.phase = 'playing';
    this.menu.hide();
    this.input.clear();
    this.input.enabled = true;
    this.input.unlockedLook = false;
    this.input.requestLock();
    this.audio.setPaused(false);
    this.lastTime = performance.now();
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.enabled = false;
    this.input.clear();
    this.input.exitLock();
    this.audio.setPaused(true);
    this.menu.showPause();
  }

  private showMainMenu(): void {
    this.state.phase = 'menu';
    this.input.enabled = false;
    this.input.clear();
    this.input.exitLock();
    this.audio.setPaused(true);
    this.hud.setVisible(false);
    this.hud.setHint(null);
    this.menuTime = 0;
    this.cameraRig.camera.fov = CAMERA.baseFov;
    this.cameraRig.camera.updateProjectionMatrix();
    this.menu.showMain(this.state.bestTime);
  }

  private finishRun(): void {
    this.state.phase = 'finished';
    this.input.enabled = false;
    this.input.clear();
    this.input.exitLock();
    this.audio.setPaused(false);
    this.audio.playFinish();
    this.hud.setHint(null);
    this.hud.flash('finish');
    this.menu.showFinish(this.state.completeRun());
  }

  /** Back to the latest checkpoint with every movement state reset. */
  private respawnAtCheckpoint(): void {
    this.player.respawn(this.checkpoints.spawn);
    this.cameraRig.reset();
    this.accumulator = 0;
    this.hud.flash('respawn');
  }

  private applySettings(raw: Settings): void {
    const s = sanitizeSettings(raw);
    this.state.settings = s;
    saveSettings(s);
    this.cameraRig.reduceMotion = s.reduceMotion;
    this.audio.setVolume(s.volume);
  }

  /* ------------------------------------------------------------------------ */
  /* Frame loop                                                                 */
  /* ------------------------------------------------------------------------ */

  private readonly frame = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.frame);
    const dt = Math.min(Math.max((now - this.lastTime) / 1000, 0), MAX_FRAME_TIME);
    this.lastTime = now;

    switch (this.state.phase) {
      case 'playing':
        this.updatePlaying(dt);
        break;
      case 'menu':
        this.updateMenu(dt);
        break;
      default:
        // paused / finished: the world is frozen but keeps rendering (resizes, clouds, overlays).
        this.environment.update(dt, this.player.position, this.cameraRig.camera);
        break;
    }
    this.render();
  };

  private updatePlaying(dt: number): void {
    // Mouse look is applied per frame (not per fixed step) so aiming has no added latency.
    this.input.consumeLook(this.look);
    this.player.applyLook(this.look.x, this.look.y, this.state.settings.mouseSensitivity);

    this.accumulator += dt;
    let steps = 0;
    const snap = this.input.poll();
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME && this.state.phase === 'playing') {
      this.stepFixed(snap);
      // Edge flags (pressed this frame) belong to the first step only; a press that arrives on a
      // frame with zero steps stays latched in Input until a step consumes it.
      snap.jumpPressed = false;
      snap.slidePressed = false;
      snap.vaultPressed = false;
      this.input.consumeEdges();
      this.accumulator -= FIXED_DT;
      steps++;
    }
    if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;

    const alpha = Math.min(1, this.accumulator / FIXED_DT);
    this.presentFrame(dt, alpha);
  }

  /** One fixed physics step plus everything that depends on the player's new position. */
  private stepFixed(snap: InputSnapshot): void {
    const player = this.player;
    player.fixedUpdate(FIXED_DT, snap);
    if (!this.state.runStarted && player.hasMoved) this.state.runStarted = true;
    if (this.state.runStarted) this.state.runTime += FIXED_DT;

    const p = player.position;
    const cp = this.checkpoints.update(p.x, p.y, p.z);
    if (cp) this.onCheckpoint(cp);

    const f = this.level.finish;
    if (p.x >= f.minX && p.x <= f.maxX && p.y >= f.minY && p.y <= f.maxY && p.z >= f.minZ && p.z <= f.maxZ) {
      this.finishRun();
      return;
    }

    const killY = Math.max(
      this.level.lowestRoofY - PLAYER.killBelowRoute,
      this.checkpoints.spawn.position[1] - KILL_BELOW_SPAWN,
    );
    if (p.y < killY) this.respawnAtCheckpoint();
  }

  private onCheckpoint(cp: CheckpointSpec): void {
    this.hud.showCheckpoint(cp.id, this.checkpoints.total, this.state.runTime);
    this.audio.playCheckpoint();
  }

  /** Camera, body, audio and HUD for the frame (shared by the real loop and the debug stepper). */
  private presentFrame(dt: number, alpha: number): void {
    const view = this.player.getView(alpha);
    const events = this.player.events;
    if (events.length > 0) {
      this.cameraRig.handleEvents(events);
      for (const e of events) this.audio.handleEvent(e);
      events.length = 0;
    }
    this.cameraRig.update(dt, view);
    this.environment.update(dt, view.position, this.cameraRig.camera);
    this.body.update(dt, view, this.cameraRig.camera, this.state.settings.reduceMotion);

    const frame: AudioFrame = {
      horizontalSpeed: view.horizontalSpeed,
      verticalSpeed: view.velocity.y,
      sprinting: view.sprinting,
      grounded: view.grounded,
      sliding: view.mode === 'slide',
      wallRunning: view.mode === 'wallrun',
      paused: this.state.phase !== 'playing',
    };
    this.audio.update(dt, frame);

    this.hud.setTimer(this.state.runTime);
    this.hud.setSpeed(view.horizontalSpeed);
    this.hud.setProgress(this.level.progressAt(view.position.x, view.position.z));
    this.hud.setHint(this.checkpoints.hintAt(view.position.x, view.position.y, view.position.z));
  }

  /** Slow cinematic drift over the start roof behind the main menu. */
  private updateMenu(dt: number): void {
    this.menuTime += dt;
    this.player.events.length = 0;
    const t = this.menuTime;
    const cam = this.cameraRig.camera;
    cam.position.set(-6 + Math.sin(t * 0.11) * 2.5, 2.1 + Math.sin(t * 0.17) * 0.12, -44 + Math.sin(t * 0.07) * 3);
    this.menuLookAt.set(7 + Math.sin(t * 0.09) * 5, 3.6 + Math.sin(t * 0.13) * 0.6, -110);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.menuLookAt);
    cam.updateMatrixWorld();
    this.environment.update(dt, cam.position, cam);
  }

  private render(): void {
    const r = this.renderer;
    const cam = this.cameraRig.camera;
    r.clear();
    r.render(this.scene, cam);
    const showBody = this.state.phase !== 'menu';
    if (showBody) {
      // The body lives in its own scene drawn on a cleared depth buffer, so hands and feet can
      // never be swallowed by level geometry.
      r.clearDepth();
      r.render(this.body.scene, cam);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* DOM events                                                                 */
  /* ------------------------------------------------------------------------ */

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    this.renderer.setSize(w, h, false);
    this.cameraRig.setAspect(w / h);
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    // With pointer lock the browser swallows Esc and the lock change pauses the game; this
    // covers the unlocked fallback.
    if (e.code === 'Escape' && this.state.phase === 'playing') this.pause();
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) this.pause();
  };

  private readonly onCanvasClick = (): void => {
    if (this.state.phase === 'playing' && !this.input.locked) this.input.requestLock();
  };

  private readonly onUiClick = (e: MouseEvent): void => {
    const target = e.target as Element | null;
    if (target && target.closest('button')) {
      this.audio.unlock();
      this.audio.playUiClick();
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Debug / test API (window.game)                                             */
  /* ------------------------------------------------------------------------ */

  /** Start a run without needing pointer lock or a click (used by automated checks). */
  debugStart(): void {
    this.state.resetRun();
    this.checkpoints.reset();
    this.player.respawn(this.level.start);
    this.player.hasMoved = false;
    this.cameraRig.reset();
    this.accumulator = 0;
    this.player.events.length = 0;
    this.menu.hide();
    this.hud.setVisible(true);
    this.state.phase = 'playing';
    this.input.enabled = false;
    this.input.sim = {};
  }

  debugTeleport(x: number, y: number, z: number, yaw = 0): void {
    this.player.respawn({ position: [x, y, z], yaw });
    this.cameraRig.reset();
  }

  /**
   * Run the FIXED simulation synchronously for `seconds` with the given held input (edge flags
   * apply to the first step only) and return the resulting state. Deterministic and independent
   * of the display frame rate.
   */
  debugSimulate(seconds: number, input: DebugInput = {}): ReturnType<Game['debugState']> {
    const steps = Math.max(1, Math.round(seconds / FIXED_DT));
    if (input.yaw !== undefined) this.player.yaw = input.yaw;
    if (input.pitch !== undefined) this.player.pitch = input.pitch;
    for (let i = 0; i < steps && this.state.phase === 'playing'; i++) {
      const snap: InputSnapshot = {
        moveX: input.moveX ?? 0,
        moveY: input.moveY ?? 0,
        sprint: input.sprint ?? false,
        jumpHeld: input.jumpHeld ?? false,
        slideHeld: input.slideHeld ?? false,
        jumpPressed: i === 0 && (input.jumpPressed ?? false),
        slidePressed: i === 0 && (input.slidePressed ?? false),
        vaultPressed: i === 0 && (input.vaultPressed ?? false),
      };
      this.stepFixed(snap);
    }
    this.presentFrame(FIXED_DT * steps, 1);
    return this.debugState();
  }

  debugState() {
    const p = this.player;
    return {
      phase: this.state.phase,
      mode: p.mode,
      x: p.position.x,
      y: p.position.y,
      z: p.position.z,
      vx: p.phys.vel.x,
      vy: p.phys.vel.y,
      vz: p.phys.vel.z,
      speed: Math.hypot(p.phys.vel.x, p.phys.vel.z),
      yaw: p.yaw,
      pitch: p.pitch,
      grounded: p.phys.grounded,
      time: this.state.runTime,
      checkpoint: this.checkpoints.reached,
      checkpoints: this.checkpoints.total,
    };
  }

  /* ------------------------------------------------------------------------ */

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.uiRoot.removeEventListener('click', this.onUiClick);
    this.input.detach();
    this.menu.dispose();
    this.hud.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.city.dispose();
    this.level.dispose();
    this.environment.dispose();
    this.materials.dispose();
    this.renderer.dispose();
  }
}
