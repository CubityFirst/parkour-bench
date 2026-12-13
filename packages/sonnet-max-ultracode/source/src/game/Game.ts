/**
 * Game - the application: renderer, world, player, UI and the main loop.
 *
 *   boot -> menu -> playing <-> paused -> finished -> menu ...
 *
 * Frame structure while playing:
 *   1. mouse look is applied immediately (render rate, no added latency)
 *   2. fixed 120 Hz simulation steps (input sampled per step, run rules evaluated per step)
 *   3. the camera / viewmodel / audio / HUD are driven from the interpolated state
 *   4. world render, then the viewmodel pass on top
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { CAMERA, RUN, SIM } from '../config';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import type { LevelData, PlayerInput } from '../types';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { clamp, clamp01 } from '../utils/math';
import { configureRenderer, createAtmosphere } from '../world/Atmosphere';
import type { Atmosphere } from '../world/Atmosphere';
import { createGates } from '../world/Checkpoints';
import type { GateSet } from '../world/Checkpoints';
import { CollisionWorld } from '../world/CollisionWorld';
import { generateCity } from '../world/CityGenerator';
import type { BuiltCity } from '../world/CityGenerator';
import { createLevel } from '../world/Level';
import { buildLevelMeshes } from '../world/LevelMeshes';
import type { BuiltLevel } from '../world/LevelMeshes';
import { validateLevel } from '../world/LevelValidation';
import { createMaterials } from '../world/Materials';
import type { MaterialLibrary } from '../world/Materials';
import { RunTracker } from './GameState';
import type { GamePhase } from './GameState';
import { InputManager } from './InputManager';
import { loadBestTime, saveBestTime, SettingsStore } from './Settings';

const DT = SIM.FIXED_DT;
const MAX_PIXEL_RATIO = 1.75;
/** Longest we wait for the GPU driver to report every shader program ready during loading. */
const COMPILE_TIMEOUT_MS = 6000;
const MENU_FOV = 56;
const FADE_OUT_FALL = 0.4;
const FADE_OUT_RESTART = 0.16;
const FADE_IN = 0.35;
/** Seconds the run keeps going (input ignored) after crossing the line, before the result screen. */
const FINISH_DELAY = 0.8;
/** Speed that counts as "top speed" for the HUD speed lines (sprint speed). */
const HUD_TOP_SPEED = 10.5;

const IDLE_INPUT: PlayerInput = {
  moveX: 0, moveY: 0, sprint: false, jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, vaultPressed: false,
};

export interface GameDom {
  canvas: HTMLCanvasElement;
  hudRoot: HTMLElement;
  menuRoot: HTMLElement;
  bootEl: HTMLElement | null;
  bootStatus: HTMLElement | null;
}

/** Small, optional convenience API exposed as `window.game` (nothing in the game depends on it). */
export interface GameDebugApi {
  phase(): GamePhase;
  /** Start a run without the menu (no pointer lock; mouse look falls back to dragging). */
  start(): void;
  state(): {
    phase: GamePhase;
    time: number;
    clockStarted: boolean;
    finished: boolean;
    checkpointsReached: number;
    respawns: number;
    x: number;
    y: number;
    z: number;
    speed: number;
    mode: string;
    yaw: number;
    pitch: number;
    fps: number;
  };
  /** Put the player somewhere (feet position) facing `yaw` radians. */
  teleport(x: number, y: number, z: number, yaw?: number): void;
  level(): LevelData;
}

declare global {
  interface Window {
    game?: GameDebugApi;
  }
}

interface RespawnFx {
  kind: 'fall' | 'restart';
  stage: 'out' | 'in';
  t: number;
  outTime: number;
}

/** Let the browser paint (loading text) between heavy start-up steps. */
const yieldToPaint = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20));

export class Game {
  phase: GamePhase = 'boot';

  readonly settings = new SettingsStore();
  readonly level: LevelData;

  private readonly world: CollisionWorld;
  private readonly player: PlayerController;
  private readonly tracker: RunTracker;
  private readonly cam: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly input: InputManager;
  private readonly audio: AudioManager;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly scene = new THREE.Scene();

  private renderer!: THREE.WebGLRenderer;
  private atmosphere!: Atmosphere;
  private materials!: MaterialLibrary;
  private built!: BuiltLevel;
  private city!: BuiltCity;
  private gates!: GateSet;

  private raf = 0;
  private lastTime = 0;
  private clock = 0;
  private acc = 0;
  private fps = 60;
  private loaded = false;
  private bodyVisible = false;

  private respawnFx: RespawnFx | null = null;
  /** >= 0 while the finish line has been crossed and the result screen has not appeared yet. */
  private finishTimer = -1;
  private readonly shownHints = new Set<string>();
  /** Checkpoints reached when each hint was shown: a respawn replays (re-arms) the hints of the stretch it restarts. */
  private readonly hintStage = new Map<string, number>();

  private hadLock = false;
  private lockPending = false;
  private lockFailures = 0;
  private lastRelockTry = -Infinity;
  private lastHoverEl: Element | null = null;

  private readonly look = { x: 0, y: 0 };
  private readonly renderPos = new THREE.Vector3();
  private readonly focus = new THREE.Vector3();

  constructor(private readonly dom: GameDom) {
    this.level = createLevel();
    if (import.meta.env.DEV) {
      const problems = validateLevel(this.level);
      if (problems.length > 0) console.warn('[ROOFTOP FLOW] level validation:\n  ' + problems.join('\n  '));
    }
    this.world = new CollisionWorld(this.level.solids);
    this.player = new PlayerController(this.world);
    this.tracker = new RunTracker(this.level);
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.cam = new FirstPersonCamera(aspect);
    this.body = new PlayerBody();
    this.body.setVisible(false);
    this.audio = new AudioManager(this.settings);
    this.hud = new HUD(dom.hudRoot);
    this.hud.hide();
    this.menu = new Menu(dom.menuRoot, this.settings, {
      onStart: () => this.startRun(true),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.resume();
        this.restartFromCheckpoint();
      },
      onRestartLevel: () => this.startRun(false),
      onQuitToMenu: () => this.quitToMenu(),
    });
    this.input = new InputManager(dom.canvas, {
      onRestart: () => this.restartFromCheckpoint(),
      onEscape: () => this.onEscape(),
      onFocusLost: () => this.onFocusLost(),
    });
    this.wirePlayerEvents();
    this.wireMenuSounds();
    this.wireDocumentEvents();
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Boot                                                                                        */
  /* ------------------------------------------------------------------------------------------ */

  /** Build the renderer and the whole world (heavy: yields between steps so the loading text updates). */
  async load(): Promise<void> {
    const status = (s: string): void => {
      if (this.dom.bootStatus) this.dom.bootStatus.textContent = s;
    };
    status('Starting renderer');
    await yieldToPaint();
    const renderer = new THREE.WebGLRenderer({ canvas: this.dom.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    configureRenderer(renderer);
    this.resize();

    status('Painting the sky');
    await yieldToPaint();
    this.atmosphere = createAtmosphere(renderer, this.scene);

    status('Building the rooftops');
    await yieldToPaint();
    this.materials = createMaterials(renderer, this.atmosphere.envMap);
    this.built = buildLevelMeshes(this.level, this.materials);
    this.scene.add(this.built.root);
    this.gates = createGates(this.level);
    this.scene.add(this.gates.root);

    status('Raising the skyline');
    await yieldToPaint();
    this.city = generateCity(this.level, this.atmosphere.envMap);
    this.scene.add(this.city.root);

    status('Compiling shaders');
    await yieldToPaint();
    // Compile every shader program (world and viewmodel) now, so nothing hitches when it first comes into view.
    // The wait is capped: a driver that never reports "ready" must not keep the loading screen up.
    let compileTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<void>((resolve) => {
        compileTimer = setTimeout(resolve, COMPILE_TIMEOUT_MS);
      });
      await Promise.race([
        Promise.all([renderer.compileAsync(this.scene, this.cam.camera), renderer.compileAsync(this.body.scene, this.body.viewCamera)]),
        timeout,
      ]);
    } catch {
      /* the programs then compile on first use instead */
    } finally {
      clearTimeout(compileTimer);
    }

    status('Almost there');
    await yieldToPaint();
    // Draw everything once with culling off while the loading screen is still up: all geometry and textures are
    // uploaded to the GPU now instead of when they first scroll into view.
    this.enterMenuCamera();
    this.placeMenuCamera(0);
    const culled: THREE.Object3D[] = [];
    this.scene.traverse((o) => {
      if (o.frustumCulled) {
        o.frustumCulled = false;
        culled.push(o);
      }
    });
    renderer.render(this.scene, this.cam.camera);
    for (const o of culled) o.frustumCulled = true;

    this.loaded = true;
    this.enterMenu();
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.frame);

    const boot = this.dom.bootEl;
    if (boot) {
      boot.classList.add('done');
      setTimeout(() => boot.remove(), 900);
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.input.dispose();
    this.menu.dispose();
    this.hud.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.gates?.dispose();
    this.city?.dispose();
    this.built?.dispose();
    this.materials?.dispose();
    this.atmosphere?.dispose();
    this.renderer?.dispose();
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  State transitions                                                                           */
  /* ------------------------------------------------------------------------------------------ */

  private enterMenu(): void {
    this.phase = 'menu';
    this.input.active = false;
    this.input.clear();
    this.finishTimer = -1;
    this.respawnFx = null;
    this.hud.setFade(0);
    this.hud.hide();
    this.bodyVisible = false;
    this.body.setVisible(false);
    this.audio.setPaused(true);
    this.enterMenuCamera();
    this.menu.showMain(loadBestTime());
  }

  /** Begin a fresh run (from the menu: `freshHints` replays the tutorial hints). */
  private startRun(freshHints: boolean, lockPointer = true): void {
    if (!this.loaded) return;
    if (freshHints) {
      this.shownHints.clear();
      this.hintStage.clear();
    }
    this.tracker.reset();
    this.gates.setReached(0);
    this.respawnFx = null;
    this.finishTimer = -1;
    this.hud.setFade(0);
    this.hud.hideHint();
    this.player.respawn(this.level.start);
    this.cam.reset(this.player.state, this.settings.get());
    this.acc = 0;
    this.input.clear();
    this.input.active = true;
    this.menu.hide();
    this.hud.show();
    this.hud.setTime(0);
    this.hud.setReady(true);
    this.bodyVisible = true;
    this.body.setVisible(true);
    this.phase = 'playing';
    this.audio.unlock();
    this.audio.setPaused(false);
    if (lockPointer) this.requestLock();
  }

  private pause(): void {
    if (this.phase !== 'playing' || this.finishTimer >= 0) return;
    this.phase = 'paused';
    this.input.active = false;
    this.input.clear();
    this.audio.setPaused(true);
    this.exitLock();
    this.hud.hide();
    this.menu.showPause(this.tracker.time, this.tracker.label);
  }

  private resume(): void {
    if (this.phase !== 'paused') return;
    this.menu.hide();
    this.hud.show();
    this.phase = 'playing';
    this.input.active = true;
    this.input.clearEdges();
    this.acc = 0;
    this.audio.unlock();
    this.audio.setPaused(false);
    this.requestLock();
  }

  private quitToMenu(): void {
    this.exitLock();
    this.enterMenu();
  }

  /** R (and the pause menu): back to the last checkpoint. Before the first checkpoint it restarts the clock too. */
  private restartFromCheckpoint(): void {
    if (this.phase !== 'playing' || this.finishTimer >= 0 || this.respawnFx) return;
    this.beginRespawn('restart');
  }

  private beginRespawn(kind: 'fall' | 'restart'): void {
    if (this.respawnFx || this.finishTimer >= 0) return;
    this.respawnFx = { kind, stage: 'out', t: 0, outTime: kind === 'fall' ? FADE_OUT_FALL : FADE_OUT_RESTART };
    if (kind === 'fall') this.hud.showMessage('YOU FELL', 1.2);
  }

  private updateRespawnFx(dt: number): void {
    const fx = this.respawnFx;
    if (!fx) return;
    fx.t += dt;
    if (fx.stage === 'out') {
      this.hud.setFade(clamp01(fx.t / fx.outTime));
      if (fx.t >= fx.outTime) {
        this.performRespawn(fx.kind);
        fx.stage = 'in';
        fx.t = 0;
      }
    } else {
      this.hud.setFade(1 - clamp01(fx.t / FADE_IN));
      if (fx.t >= FADE_IN) {
        this.respawnFx = null;
        this.hud.setFade(0);
      }
    }
  }

  private performRespawn(kind: 'fall' | 'restart'): void {
    if (kind === 'restart' && this.tracker.reached === 0) {
      // Restarting from the very start is a full restart: the clock is reset and waits for the first move.
      this.tracker.reset();
      this.hud.setReady(true);
    } else {
      this.tracker.noteRespawn();
    }
    this.player.respawn(this.tracker.spawn);
    this.cam.reset(this.player.state, this.settings.get());
    this.input.clearEdges();
    this.acc = 0;
    this.audio.respawn();
    // Replaying a stretch (e.g. retrying the wall run): its hints are shown again on the way.
    for (const [id, stage] of this.hintStage) {
      if (stage >= this.tracker.reached) {
        this.shownHints.delete(id);
        this.hintStage.delete(id);
      }
    }
  }

  private onCheckpoint(index: number): void {
    const cp = this.level.checkpoints[index];
    this.gates.setReached(this.tracker.reached);
    this.hud.showCheckpoint(index + 1, this.level.checkpoints.length, cp.label);
    this.audio.checkpoint();
  }

  private onFinishLine(): void {
    this.finishTimer = 0;
    this.respawnFx = null;
    this.hud.setFade(0);
    this.hud.showMessage('FINISH', 1.4);
  }

  private completeRun(): void {
    const time = this.tracker.time;
    const isNew = saveBestTime(time);
    const best = loadBestTime();
    this.phase = 'finished';
    this.finishTimer = -1;
    this.input.active = false;
    this.input.clear();
    this.exitLock();
    this.hud.hide();
    this.audio.setPaused(true);
    this.audio.finish(); // after setPaused: a one-shot wakes the context for the fanfare
    this.menu.showFinish(time, best, isNew);
  }

  private onEscape(): void {
    if (this.phase === 'playing') this.pause();
  }

  private onFocusLost(): void {
    if (this.phase === 'playing') this.pause();
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Pointer lock                                                                                */
  /* ------------------------------------------------------------------------------------------ */

  private requestLock(): void {
    const canvas = this.dom.canvas;
    if (document.pointerLockElement === canvas) return;
    this.lockPending = true;
    try {
      const result = canvas.requestPointerLock() as unknown;
      if (result instanceof Promise) result.catch(() => this.onLockError());
    } catch {
      this.onLockError();
    }
  }

  private exitLock(): void {
    if (document.pointerLockElement === this.dom.canvas) document.exitPointerLock();
  }

  private readonly onLockChange = (): void => {
    this.lockPending = false;
    if (document.pointerLockElement === this.dom.canvas) {
      this.hadLock = true;
      this.lockFailures = 0;
      this.input.dragLook = false;
      return;
    }
    // Lost the lock (usually Esc): pause. A lock request that has not resolved yet is not a "loss".
    if (this.phase === 'playing' && this.finishTimer < 0) this.pause();
  };

  private readonly onLockError = (): void => {
    if (!this.lockPending) return;
    this.lockPending = false;
    if (this.phase !== 'playing') return;
    this.lockFailures++;
    if (this.hadLock && this.lockFailures <= 2) {
      // Right after Esc browsers refuse an immediate re-lock: ask for another click.
      this.pause();
      this.menu.showResumePrompt();
      return;
    }
    // Pointer lock is not available (or keeps being refused): keep playing, look around by dragging the mouse.
    // A later click tries the lock again (see onCanvasMouseDown), so this is never a dead end.
    const first = !this.input.dragLook;
    this.input.dragLook = true;
    if (first) this.hud.showMessage('Pointer lock unavailable - hold the left mouse button to look around', 6);
  };

  /** In drag-look mode a click is a user gesture: give pointer lock another chance (at most every 1.5 s). */
  private readonly onCanvasMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0 || this.phase !== 'playing' || !this.input.dragLook) return;
    const now = performance.now();
    if (now - this.lastRelockTry < 1500) return;
    this.lastRelockTry = now;
    this.requestLock();
  };

  /* ------------------------------------------------------------------------------------------ */
  /*  Wiring                                                                                      */
  /* ------------------------------------------------------------------------------------------ */

  private wirePlayerEvents(): void {
    const ev = this.player.events;
    const a = this.audio;
    const c = this.cam;
    ev.on('footstep', (e) => a.footstep(e));
    ev.on('jump', (e) => {
      a.jump(e);
      c.onJump(e);
    });
    ev.on('land', (e) => {
      a.land(e);
      c.onLand(e);
    });
    ev.on('slideStart', (e) => {
      a.slideStart(e);
      c.onSlideStart(e);
    });
    ev.on('slideEnd', () => a.slideEnd());
    ev.on('wallRunStart', (e) => a.wallRunStart(e));
    ev.on('wallRunEnd', (e) => a.wallRunEnd(e));
    ev.on('vault', (e) => {
      a.vault(e);
      c.onVault();
    });
    ev.on('mantle', (e) => {
      a.mantle(e);
      c.onMantle();
    });
    ev.on('bump', (e) => {
      a.bump(e);
      c.onBump(e);
    });
  }

  /** Click / hover sounds for every button in the menus (the Menu itself knows nothing about audio). */
  private wireMenuSounds(): void {
    const root = this.dom.menuRoot;
    root.addEventListener('click', (e) => {
      if ((e.target as Element | null)?.closest('button, [role="button"], input')) {
        this.audio.unlock();
        this.audio.uiClick();
      }
    });
    root.addEventListener('mouseover', (e) => {
      const el = (e.target as Element | null)?.closest('button, [role="button"]') ?? null;
      if (el && el !== this.lastHoverEl) this.audio.uiHover();
      this.lastHoverEl = el;
    });
  }

  private wireDocumentEvents(): void {
    window.addEventListener('resize', this.resize);
    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('pointerlockerror', this.onLockError);
    this.dom.canvas.addEventListener('mousedown', this.onCanvasMouseDown);
    this.dom.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.pause();
    });
    this.dom.canvas.addEventListener('webglcontextrestored', () => window.location.reload());
  }

  private readonly resize = (): void => {
    if (!this.renderer) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    this.renderer.setSize(w, h, false);
    this.cam.setAspect(w / h);
    this.body.setAspect(w / h);
  };

  /* ------------------------------------------------------------------------------------------ */
  /*  Frame                                                                                       */
  /* ------------------------------------------------------------------------------------------ */

  private readonly frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = clamp(Number.isFinite(raw) ? raw : 0, 0, SIM.MAX_FRAME_DT);
    this.clock += dt;
    if (dt > 0) this.fps += (1 / dt - this.fps) * Math.min(1, dt * 2);

    if (this.phase === 'playing') this.updatePlaying(dt);
    else this.updateIdle(dt);

    this.built.update(dt, this.clock);
    this.city.update(dt, this.clock);
    this.gates.update(dt, this.clock);
    this.renderer.render(this.scene, this.cam.camera);
    if (this.bodyVisible) this.body.render(this.renderer);
  };

  private updatePlaying(dt: number): void {
    const settings = this.settings.get();
    const player = this.player;

    // 1. mouse look
    this.input.takeLook(this.look);
    if (this.look.x !== 0 || this.look.y !== 0) {
      const k = CAMERA.MOUSE_RAD_PER_PIXEL * settings.sensitivity;
      player.addLook(-this.look.x * k, -this.look.y * k);
    }

    // 2. fixed steps
    this.updateRespawnFx(dt);
    this.acc += dt;
    let steps = 0;
    while (this.acc >= DT && steps < SIM.MAX_STEPS_PER_FRAME) {
      this.stepOnce();
      this.acc -= DT;
      steps++;
      if (this.phase !== 'playing') break;
    }
    if (steps >= SIM.MAX_STEPS_PER_FRAME) this.acc = 0; // never try to catch up a long stall
    if (this.phase !== 'playing') return;
    if (this.finishTimer >= 0) {
      this.finishTimer += dt;
      if (this.finishTimer >= FINISH_DELAY) {
        this.completeRun();
        return;
      }
    }

    // 3. camera, viewmodel, audio, HUD from the interpolated state
    const alpha = clamp01(this.acc / DT);
    this.renderPos.lerpVectors(player.prevPosition, player.body.pos, alpha);
    this.cam.update(dt, player.state, this.renderPos, settings);
    this.body.update(dt, player.state, this.cam);
    this.atmosphere.update(dt, this.cam.camera.position);
    this.audio.update(dt, player.state);

    const hud = this.hud;
    hud.setTime(this.tracker.time);
    hud.setReady(!this.tracker.started);
    hud.setSpeed(settings.reduceMotion ? 0 : player.state.speed / HUD_TOP_SPEED); // speed lines are a motion effect too
    this.checkHints(this.renderPos);
  }

  private stepOnce(): void {
    const finishing = this.finishTimer >= 0;
    const tracker = this.tracker;
    let input: PlayerInput = IDLE_INPUT;
    if (!finishing) {
      const intent = !tracker.started && this.input.hasMoveIntent();
      input = this.input.sample();
      if (intent) tracker.start();
    }
    this.player.step(DT, input);

    const r = tracker.update(DT, this.player.body.getBounds());
    if (r.checkpointReached >= 0) this.onCheckpoint(r.checkpointReached);
    if (r.finished) {
      this.onFinishLine();
      return;
    }
    if (!finishing && !this.respawnFx) {
      const y = this.player.body.pos.y;
      if (y < this.level.killY || y < this.player.lastSupportedY - RUN.FALL_RESPAWN_DEPTH) this.beginRespawn('fall');
    }
  }

  private checkHints(p: THREE.Vector3): void {
    const hints = this.level.hints;
    for (let i = 0; i < hints.length; i++) {
      const h = hints[i];
      if (this.shownHints.has(h.id)) continue;
      const b = h.box;
      if (p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY && p.z >= b.minZ && p.z <= b.maxZ) {
        // The HUD keeps the previous hint up for a minimum time; until it accepts this one we simply ask again
        // next frame (as long as the player is still inside the box).
        if (this.hud.showHint(h.text, h.duration)) {
          this.shownHints.add(h.id);
          this.hintStage.set(h.id, this.tracker.reached);
        }
        break;
      }
    }
  }

  /** Menu / pause / finish: the world keeps animating; the menu orbits, the other screens keep the last view. */
  private updateIdle(dt: number): void {
    if (this.phase === 'menu' || this.phase === 'boot') {
      this.placeMenuCamera(this.clock);
      const t = this.level.menuView.target;
      this.focus.set(t[0], t[1], t[2]);
      this.atmosphere?.update(dt, this.focus);
    } else {
      this.atmosphere?.update(dt, this.cam.camera.position);
    }
  }

  private enterMenuCamera(): void {
    const cam = this.cam.camera;
    cam.fov = MENU_FOV;
    cam.rotation.set(0, 0, 0);
    cam.updateProjectionMatrix();
  }

  private placeMenuCamera(t: number): void {
    const v = this.level.menuView;
    const a = 0.5 + t * 0.04;
    const cam = this.cam.camera;
    cam.position.set(v.target[0] + Math.cos(a) * v.radius, v.target[1] + v.height, v.target[2] + Math.sin(a) * v.radius);
    cam.lookAt(v.target[0], v.target[1], v.target[2]);
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Debug API (optional)                                                                        */
  /* ------------------------------------------------------------------------------------------ */

  debugApi(): GameDebugApi {
    return {
      phase: () => this.phase,
      start: () => {
        this.input.dragLook = true;
        this.startRun(true, false);
      },
      state: () => {
        const p = this.player.body.pos;
        const s = this.player.state;
        return {
          phase: this.phase,
          time: this.tracker.time,
          clockStarted: this.tracker.started,
          finished: this.tracker.finished,
          checkpointsReached: this.tracker.reached,
          respawns: this.tracker.respawns,
          x: p.x,
          y: p.y,
          z: p.z,
          speed: s.speed,
          mode: s.mode,
          yaw: s.yaw,
          pitch: s.pitch,
          fps: this.fps,
        };
      },
      teleport: (x, y, z, yaw) => {
        this.player.respawn({ x, y, z, yaw: yaw ?? this.player.state.yaw });
        this.cam.reset(this.player.state, this.settings.get());
        this.acc = 0;
      },
      level: () => this.level,
    };
  }
}
