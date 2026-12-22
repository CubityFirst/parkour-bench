/**
 * The application: owns the renderer and every subsystem, runs the fixed-step loop and moves
 * between the title, playing, paused and finished screens.
 */
import { Scene, Vector3, WebGLRenderer } from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { Input } from '../core/Input.ts';
import { FIXED_DT } from '../player/constants.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { horizontalSpeed } from '../player/PlayerPhysics.ts';
import { emptyInput, type PlayerState, type SimEvent } from '../player/types.ts';
import { createEnvironment } from '../render/Environment.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import type { FinishResult } from '../ui/types.ts';
import { createCity } from '../world/CityGenerator.ts';
import { playerInVolume } from '../world/Checkpoints.ts';
import { ResolutionGovernor } from '../core/ResolutionGovernor.ts';
import { createLevel } from '../world/Level.ts';
import { buildLevelMeshes } from '../world/LevelMeshes.ts';
import { GameState } from './GameState.ts';
import { loadRecords, loadSettings, saveRecords, saveSettings, type Records, type Settings } from './Settings.ts';

export type Phase = 'title' | 'playing' | 'paused' | 'finished';

/** Longest real frame the simulation will try to catch up on. */
const MAX_FRAME = 0.1;
const FINISH_SCREEN_DELAY = 1.1;

export class Game {
  phase: Phase = 'title';

  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly state: GameState;
  private readonly input: Input;
  private readonly rig: FirstPersonCamera;
  private readonly body = new PlayerBody();
  private readonly audio = new AudioManager();
  private readonly environment;
  private readonly levelView;
  private readonly city;
  private readonly hud: HUD;
  private readonly menu: Menu;

  private settings: Settings = loadSettings();
  private records: Records = loadRecords();
  private events: SimEvent[] = [];
  private accumulator = 0;
  private lastTime = 0;
  private clock = 0;
  private restartRequested = false;
  private finishTimer = 0;
  private finishResult: FinishResult | null = null;
  private readonly governor = new ResolutionGovernor();
  private lockReportsByPromise = false;
  private adaptResolution = true;
  private readonly focus = new Vector3();

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;

    this.state = new GameState(createLevel());
    this.environment = createEnvironment(this.renderer, this.scene);
    this.levelView = buildLevelMeshes(this.state.level);
    this.city = createCity(this.state.level);
    this.scene.add(this.levelView.group, this.city.group);

    this.rig = new FirstPersonCamera(this.settings.fov);
    this.input = new Input(window, canvas);
    this.input.onRestart = () => {
      this.restartRequested = true;
    };

    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, { ...this.settings }, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.restartRequested = true;
        this.resume();
      },
      onRestartRun: () => this.startRun(),
      onQuitToMenu: () => this.showTitle(),
      onSettingsChange: (s) => this.applySettings(s),
      onToggleFullscreen: () => void this.toggleFullscreen(),
      onClick: () => {
        this.audio.unlock();
        this.audio.click();
      },
    });
    this.applySettings(this.settings);
    this.bindBrowserEvents();
    this.resize();
    this.showTitle();
  }

  start(): void {
    this.lastTime = performance.now();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  // ---------------------------------------------------------------------------------------
  // Screens
  // ---------------------------------------------------------------------------------------

  private showTitle(): void {
    this.phase = 'title';
    this.finishResult = null;
    this.input.active = false;
    this.input.clear();
    this.releaseLock();
    this.state.restart();
    this.levelView.setCheckpoint(0);
    this.hud.setVisible(false);
    this.hud.reset();
    this.menu.showMain(this.records.bestTime);
    this.audio.resume();
  }

  private startRun(): void {
    this.audio.unlock();
    this.audio.resume();
    this.state.restart();
    this.events = [];
    this.accumulator = 0;
    this.restartRequested = false;
    this.finishResult = null;
    this.body.reset();
    this.hud.reset();
    this.levelView.setCheckpoint(0);
    this.faceCheckpoint();
    this.enterPlay();
  }

  private resume(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.audio.resume();
    this.enterPlay();
  }

  private enterPlay(): void {
    this.phase = 'playing';
    this.menu.setNotice(null);
    this.menu.hide();
    this.hud.setVisible(true);
    this.input.clear();
    this.input.active = true;
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.canvas.focus();
    this.requestLock();
  }

  private pause(notice: string | null = null): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.active = false;
    this.input.clear();
    this.releaseLock();
    this.audio.suspend();
    this.menu.showPause();
    this.menu.setNotice(notice);
  }

  private finish(time: number): void {
    const previousBest = this.records.bestTime;
    const previousSplits = this.records.bestSplits;
    const isNewBest = previousBest === null || time < previousBest;
    const splits = this.state.level.checkpoints.slice(1).flatMap((c, i) => {
      const at = this.state.splits[i + 1];
      if (at === undefined) return [];
      const before = previousSplits[i + 1];
      return [{ name: c.name, time: at, delta: before === undefined ? null : at - before }];
    });
    splits.push({ name: 'Finish', time, delta: previousBest === null ? null : time - previousBest });

    if (isNewBest) {
      this.records = { bestTime: time, bestSplits: [...this.state.splits] };
      saveRecords(this.records);
    }
    this.finishResult = {
      time,
      best: this.records.bestTime ?? time,
      isNewBest,
      previousBest,
      falls: this.state.falls,
      topSpeed: this.state.topSpeed,
      splits,
    };
    this.finishTimer = FINISH_SCREEN_DELAY;
    this.phase = 'finished';
    this.input.active = false;
    this.input.clear();
  }

  // ---------------------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------------------

  private frame(now: number): void {
    const elapsed = Math.max(0, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const dt = Math.min(elapsed, MAX_FRAME);
    this.adapt(elapsed);
    this.advance(dt);
  }

  /** Advance the simulation and presentation by `dt` seconds, then draw. */
  private advance(dt: number): void {
    if (this.phase !== 'paused') this.clock += dt;

    let alpha = 1;
    if (this.phase === 'playing' || this.phase === 'finished') {
      if (this.restartRequested && this.phase === 'playing') {
        this.state.respawn('manual', this.events);
        this.faceCheckpoint();
      }
      this.restartRequested = false;
      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT) {
        const before = this.events.length;
        const input = this.phase === 'playing' ? this.input.sample() : { ...emptyInput(), yaw: this.input.yaw, pitch: this.input.pitch };
        this.state.step(input, FIXED_DT, this.events);
        this.accumulator -= FIXED_DT;
        for (let i = before; i < this.events.length; i++) {
          const type = this.events[i].type;
          if (type === 'respawn') this.faceCheckpoint();
        }
      }
      alpha = this.accumulator / FIXED_DT;
    }
    const player = this.state.player.state;
    this.dispatchEvents(player);

    const reduced = this.settings.reducedMotion;
    if (this.phase === 'title') {
      this.titleShot();
    } else {
      this.rig.update(player, alpha, this.phase === 'paused' ? 0 : dt, reduced);
      this.body.update(player, this.rig.camera, this.phase === 'paused' ? 0 : dt, reduced);
    }

    if (this.phase === 'finished' && this.finishResult) {
      this.finishTimer -= dt;
      if (this.finishTimer <= 0) {
        this.releaseLock();
        this.hud.setVisible(false);
        this.menu.showFinish(this.finishResult);
        this.finishResult = null;
      }
    }

    this.focus.copy(this.rig.camera.position);
    this.environment.update(this.focus, this.clock);
    this.levelView.update(this.clock, player.pos);
    this.city.update(this.clock);
    if (this.phase === 'playing' || this.phase === 'finished') this.audio.update(player, dt);
    if (this.phase === 'playing' || this.phase === 'finished') this.updateHud(player, dt);
    this.render();
  }

  private render(): void {
    this.renderer.clear();
    this.renderer.render(this.scene, this.rig.camera);
    if (this.phase !== 'title') {
      this.renderer.clearDepth();
      this.renderer.render(this.body.scene, this.rig.camera);
    }
  }

  private dispatchEvents(player: PlayerState): void {
    if (!this.events.length) return;
    for (const event of this.events) {
      this.audio.onEvent(event);
      this.rig.onEvent(event);
      this.body.onEvent(event);
      switch (event.type) {
        case 'checkpoint': {
          const best = this.records.bestSplits[event.index];
          this.hud.checkpoint(event.name, event.time, best === undefined ? null : event.time - best);
          this.levelView.setCheckpoint(event.index);
          break;
        }
        case 'respawn':
          this.rig.reset(player);
          this.body.reset();
          this.hud.respawnFlash(event.reason);
          break;
        case 'finish':
          this.finish(event.time);
          break;
      }
    }
    this.events.length = 0;
  }

  private updateHud(player: PlayerState, dt: number): void {
    let prompt: string | null = null;
    if (player.mode === 'zip') prompt = 'SPACE  JUMP OFF  ·  C  DROP';
    else if (player.mode === 'wallrun' && this.state.player.wallKickReady()) prompt = 'SPACE  KICK OFF';
    else if (player.canZip) prompt = 'E  GRAB CABLE';
    else if (player.canVault) prompt = 'E  VAULT';

    const hint = this.state.level.hints.find((h) => playerInVolume(player, h))?.text ?? null;
    this.hud.update(
      {
        time: this.state.time,
        running: this.state.running,
        speed: player.mode === 'zip' ? player.vel.length() : horizontalSpeed(player),
        flow: player.flow,
        mode: player.mode,
        prompt,
        hint,
        checkpoint: this.state.checkpoint,
        checkpointCount: this.state.level.checkpoints.length,
      },
      dt,
    );
  }

  /** A slow drifting view over the course behind the main menu. */
  private titleShot(): void {
    const camera = this.rig.camera;
    const t = this.settings.reducedMotion ? 0 : this.clock;
    camera.position.set(-19 + Math.sin(t * 0.06) * 5, 55 + Math.sin(t * 0.09) * 1.2, 24);
    camera.lookAt(9, 40, -70);
    if (camera.fov !== 60) {
      camera.fov = 60;
      camera.updateProjectionMatrix();
    }
  }

  // ---------------------------------------------------------------------------------------
  // Browser plumbing
  // ---------------------------------------------------------------------------------------

  /** Point the view the way the current checkpoint faces and reset camera smoothing. */
  private faceCheckpoint(): void {
    const checkpoint = this.state.level.checkpoints[this.state.checkpoint];
    this.input.setLook(checkpoint.yaw, 0);
    const player = this.state.player.state;
    player.yaw = checkpoint.yaw;
    player.pitch = 0;
    this.rig.reset(player);
  }

  private applySettings(settings: Settings): void {
    this.settings = { ...settings };
    saveSettings(this.settings);
    this.input.sensitivity = this.settings.sensitivity;
    this.audio.setVolume(this.settings.volume);
    this.rig.setBaseFov(this.settings.fov);
    document.documentElement.classList.toggle('reduced-motion', this.settings.reducedMotion);
  }

  private requestLock(): void {
    if (document.pointerLockElement === this.canvas) return;
    const refused = (): void => this.pause('Click Resume to capture the mouse');
    const lock = (options?: { unadjustedMovement: boolean }): Promise<void> | undefined => {
      const result = this.canvas.requestPointerLock(options) as unknown as Promise<void> | undefined;
      this.lockReportsByPromise = result !== undefined;
      return result;
    };
    try {
      // Raw mouse input where the browser offers it, plain pointer lock where it does not.
      lock({ unadjustedMovement: true })?.catch((error: unknown) => {
        if ((error as Error | undefined)?.name === 'NotSupportedError') lock()?.catch(refused);
        else refused();
      });
    } catch {
      refused();
    }
  }

  private releaseLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private async toggleFullscreen(): Promise<void> {
    const keyboard = (navigator as Navigator & { keyboard?: { lock?(codes: string[]): Promise<void>; unlock?(): void } })
      .keyboard;
    try {
      if (document.fullscreenElement) {
        keyboard?.unlock?.();
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
        // Lets Ctrl be used for sliding without Ctrl+W closing the tab. Escape stays with the browser.
        await keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'ControlLeft', 'ControlRight']);
      }
    } catch {
      // Fullscreen is a convenience; the game works windowed.
    }
  }

  private bindBrowserEvents(): void {
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== this.canvas) this.pause();
    });
    // Browsers with a promise also fire this event, including for a refusal that is about to
    // be retried, so only listen to it where it is the sole report.
    document.addEventListener('pointerlockerror', () => {
      if (!this.lockReportsByPromise) this.pause('Click Resume to capture the mouse');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener('keydown', (e) => {
      // While the mouse is locked the browser keeps Escape; this covers the unlocked cases.
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.phase === 'playing') this.pause();
      }
    });
    this.canvas.addEventListener('mousedown', () => {
      if (this.phase === 'playing') this.requestLock();
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('beforeunload', (e) => {
      // Guards an active run against an accidental Ctrl+W.
      if ((this.phase === 'playing' || this.phase === 'paused') && this.state.running) e.preventDefault();
    });
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.pause('The graphics context was lost. Reload the page if the view stays black.');
    });
  }

  private maxPixelRatio(): number {
    return Math.min(window.devicePixelRatio || 1, 1.5);
  }

  private resize(): void {
    // Read the device ratio every time: zooming or changing monitor alters it.
    const max = this.maxPixelRatio();
    this.governor.floor = Math.max(0.5, Math.min(0.75, max) / max);
    this.renderer.setPixelRatio(max * Math.max(this.governor.quality, this.governor.floor));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.rig.setAspect(window.innerWidth / Math.max(1, window.innerHeight));
  }

  /** Trade resolution for frame rate on slower machines, and take it back when there is room. */
  private adapt(frameSeconds: number): void {
    if (!this.adaptResolution || document.hidden || this.phase !== 'playing' || frameSeconds > 0.25) return;
    if (this.governor.sample(frameSeconds)) this.resize();
  }

  // ---------------------------------------------------------------------------------------
  // Test hooks (only exposed when the page is opened with ?debug, see main.ts)
  // ---------------------------------------------------------------------------------------

  debugHooks() {
    return {
      state: this.state,
      input: this.input,
      renderer: this.renderer,
      phase: (): Phase => this.phase,
      /** Stop the real-time loop so a test can step frames itself. */
      freeze: (): void => {
        this.adaptResolution = false;
        this.renderer.setAnimationLoop(null);
      },
      frame: (dt: number): void => this.advance(dt),
      teleport: (x: number, y: number, z: number, yaw: number, pitch = 0): void => {
        this.state.player.spawn(x, y, z, yaw);
        this.input.setLook(yaw, pitch);
        this.state.player.state.pitch = pitch;
        this.rig.reset(this.state.player.state);
        this.body.reset();
      },
      startRun: (): void => this.startRun(),
    };
  }
}
