import { PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FIXED_DT } from '../config';
import { Input } from '../core/Input';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints, boxContains } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { Environment } from '../world/Environment';
import { Level } from '../world/Level';
import { createLevelLayout } from '../world/LevelLayout';
import { AdaptiveResolution } from './AdaptiveResolution';
import { type RunResult, RunState } from './GameState';
import { loadBest, loadSettings, saveBest, saveSettings } from './Settings';

/** Longer frames than this are treated as a hitch, not as time to simulate. */
const MAX_FRAME = 0.1;
const RESPAWN_FADE = 0.28;

/** Owns the loop and the flow between menu, run, pause and finish. */
export class Game {
  readonly progress = new RunState();
  private readonly settings = loadSettings();
  private readonly layout = createLevelLayout();
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(78, 1, 0.05, 2600);
  private readonly environment: Environment;
  private readonly level: Level;
  private readonly city: CityGenerator;
  private readonly checkpoints: Checkpoints;
  readonly player: PlayerController;
  private readonly view: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly input: Input;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio = new AudioManager();

  private best = loadBest();
  private accumulator = 0;
  private lastFrame = 0;
  private elapsed = 0;
  private frameHandle = 0;
  /** Counts down through a respawn: the screen is white at the halfway point. */
  private respawnTimer = 0;
  private hintIndex = -1;
  /** Last sampled strafe, kept because fast displays draw frames with no step. */
  private strafe = 0;
  private readonly eye = new Vector3();
  private capturing = false;

  private readonly resolution = new AdaptiveResolution(() => this.resize());

  constructor(private readonly canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.environment = new Environment(this.scene, this.renderer);
    this.level = new Level(this.layout);
    this.city = new CityGenerator(this.layout);
    this.scene.add(this.level.group, this.city.group, this.camera);

    this.checkpoints = new Checkpoints(this.layout);
    this.player = new PlayerController(new CollisionWorld(this.layout.solids, this.layout.ramps), this.layout.zipLines);
    this.view = new FirstPersonCamera(this.camera);
    this.view.setMotion(this.settings.cameraMotion);
    this.body = new PlayerBody(this.scene, this.camera);
    this.audio.setVolume(this.settings.volume);

    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.settings, {
      start: () => void this.startRun(),
      resume: () => void this.resume(),
      restartCheckpoint: () => void this.resume(true),
      restartRun: () => void this.startRun(),
      quit: () => this.showMainMenu(),
      settingsChanged: () => this.applySettings(),
      uiSound: (kind) => this.audio.ui(kind),
    });
    this.input = new Input(canvas, this.settings, {
      lockLost: () => this.pause(),
      restart: () => this.beginRespawn(false),
    });

    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    window.addEventListener('resize', this.resize);
    window.addEventListener('beforeunload', this.guardUnload);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resize();
    this.placeAtSpawn();
    this.showMainMenu();
  }

  run(): void {
    this.lastFrame = performance.now();
    this.frameHandle = requestAnimationFrame(this.frame);
  }

  dispose(): void {
    cancelAnimationFrame(this.frameHandle);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('beforeunload', this.guardUnload);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.input.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.level.dispose();
    this.city.dispose();
    this.environment.dispose();
    this.renderer.dispose();
  }

  // --------------------------------------------------------------------- flow

  private showMainMenu(): void {
    this.progress.phase = 'menu';
    this.input.enabled = false;
    this.input.release();
    this.hud.setVisible(false);
    this.hud.setFade(0);
    this.menu.showMain(this.best?.time ?? null);
  }

  private async startRun(): Promise<void> {
    if (!(await this.captureMouse())) return;
    this.progress.resetRun();
    this.checkpoints.reset();
    this.level.setActiveCheckpoint(-1);
    this.respawnTimer = 0;
    this.hud.setFade(0);
    this.hud.hideNotice();
    this.placeAtSpawn();
    this.enterPlay();
  }

  private async resume(respawn = false): Promise<void> {
    if (!(await this.captureMouse())) return;
    this.enterPlay();
    if (respawn) this.beginRespawn(false);
  }

  private async captureMouse(): Promise<boolean> {
    if (this.capturing) return false;
    this.capturing = true;
    this.audio.unlock();
    // Lock the mouse first: it is the one that needs the fresh click.
    const captured = await this.input.capture();
    this.capturing = false;
    if (!captured) {
      this.menu.showNotice('The browser needs a moment before it can take the mouse again. Click once more.');
      return false;
    }
    void this.input.enterFullscreen();
    return true;
  }

  private enterPlay(): void {
    this.progress.phase = 'playing';
    this.accumulator = 0;
    this.input.clear();
    this.input.adoptHeldKeys();
    this.resolution.restartMeasuring();
    this.input.enabled = true;
    this.menu.hide();
    this.hud.setVisible(true);
  }

  private pause(): void {
    if (this.progress.phase !== 'playing') return;
    this.progress.phase = 'paused';
    this.input.enabled = false;
    this.input.clear();
    this.input.release();
    this.menu.showPause();
  }

  private finish(): void {
    const run = this.progress;
    const previousBest = this.best?.time ?? null;
    const isRecord = previousBest === null || run.time < previousBest;
    if (isRecord) {
      this.best = { time: run.time, splits: [...run.splits] };
      saveBest(this.best);
    }
    const result: RunResult = {
      time: run.time,
      best: this.best!.time,
      previousBest,
      isRecord,
      falls: run.falls,
      topSpeed: run.topSpeed,
    };
    run.phase = 'finished';
    this.input.enabled = false;
    this.input.release();
    this.hud.setVisible(false);
    this.audio.finish();
    this.menu.showFinish(result);
  }

  private beginRespawn(fell: boolean): void {
    if (this.respawnTimer > 0 || this.progress.phase !== 'playing') return;
    if (fell) this.progress.falls++;
    this.respawnTimer = RESPAWN_FADE * 2;
    this.audio.respawn();
  }

  private placeAtSpawn(): void {
    const { position, yaw } = this.checkpoints.spawn;
    this.player.respawn(position);
    this.input.setView(yaw);
    this.view.reset();
    this.body.reset();
  }

  private applySettings(): void {
    saveSettings(this.settings);
    this.view.setMotion(this.settings.cameraMotion);
    this.audio.setVolume(this.settings.volume);
    if (!this.settings.fullscreen) this.input.leaveFullscreen();
  }

  // --------------------------------------------------------------------- loop

  private readonly frame = (now: number): void => {
    this.frameHandle = requestAnimationFrame(this.frame);
    const raw = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    if (this.progress.phase === 'playing' && !document.hidden) this.resolution.sample(raw);
    this.tick(Math.min(MAX_FRAME, Math.max(0, raw)));
    this.renderer.render(this.scene, this.camera);
  };

  /** One frame of everything except drawing. */
  private tick(dt: number): void {
    const { progress: run, player } = this;
    this.elapsed += dt;

    if (run.phase === 'playing') {
      this.updateRespawn(dt);
      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT && this.isPlaying()) {
        this.accumulator -= FIXED_DT;
        this.fixedStep();
      }
    }

    const { state } = player;
    if (run.phase === 'menu') {
      this.updateMenuCamera();
    } else if (run.phase === 'playing') {
      this.view.update(state, this.input.yaw, this.input.pitch, this.strafe, this.accumulator / FIXED_DT, dt);
    }
    this.body.setVisible(run.phase !== 'menu');
    if (run.phase === 'playing') this.body.update(state, this.input.yaw, this.input.pitch, dt);

    this.eye.copy(this.camera.position);
    this.environment.update(this.eye, dt);
    this.level.update(dt, this.elapsed, run.phase === 'menu' ? this.eye : state.position);
    this.city.update(dt, this.elapsed);
    this.audio.update(state, run.phase === 'playing', dt);
    if (run.phase === 'playing') this.updateHud(dt);
  }

  private isPlaying(): boolean {
    return this.progress.phase === 'playing';
  }

  private fixedStep(): void {
    const { progress: run, player, checkpoints } = this;
    const input = this.input.sample();
    this.strafe = input.strafe;
    if (!run.started && (input.forward || input.strafe || input.jumpPressed || input.crouchPressed)) run.started = true;
    if (run.started) run.time += FIXED_DT;

    player.step(input, FIXED_DT);
    for (const event of player.events) {
      this.view.handleEvent(event);
      this.body.handleEvent(event);
      this.audio.handleEvent(event);
    }
    player.events.length = 0;

    const { position } = player.state;
    run.topSpeed = Math.max(run.topSpeed, player.state.horizontalSpeed);
    if (this.respawnTimer > 0) return;

    const reached = checkpoints.update(position);
    if (reached) {
      const index = checkpoints.active;
      run.splits[index] = run.time;
      const bestSplit = this.best?.splits[index];
      this.level.setActiveCheckpoint(index);
      this.audio.checkpoint();
      this.hud.showCheckpoint(reached.name, index + 1, checkpoints.total, typeof bestSplit === 'number' ? run.time - bestSplit : null);
    }
    if (checkpoints.hasFinished(position)) this.finish();
    else if (checkpoints.hasFallen(position)) this.beginRespawn(true);
  }

  /** Fades to white, swaps the runner back to the checkpoint, fades in. */
  private updateRespawn(dt: number): void {
    if (this.respawnTimer <= 0) return;
    const before = this.respawnTimer;
    this.respawnTimer = Math.max(0, before - dt);
    if (before > RESPAWN_FADE && this.respawnTimer <= RESPAWN_FADE) this.placeAtSpawn();
    this.hud.setFade(1 - Math.abs(this.respawnTimer - RESPAWN_FADE) / RESPAWN_FADE);
    if (this.respawnTimer === 0) this.hud.setFade(0);
  }

  private updateHud(dt: number): void {
    const { state } = this.player;
    this.hud.update({
      time: this.progress.time,
      speed: state.mode === 'zip' ? state.velocity.length() : state.horizontalSpeed,
      canVault: state.grounded && this.player.parkour.canVault(this.input.peek()),
    }, dt);
    const index = this.layout.hints.findIndex(({ zone, keys }) => boxContains(zone, state.position)
      && !(this.settings.autoSprint && keys[0] === 'Shift'));
    if (index !== this.hintIndex) {
      this.hintIndex = index;
      this.hud.setHint(index < 0 ? null : this.layout.hints[index]);
    }
  }

  /** A slow drift over the first rooftops behind the main menu. */
  private updateMenuCamera(): void {
    const t = this.elapsed * 0.05;
    this.camera.position.set(-15 + Math.sin(t) * 3, 9 + Math.sin(t * 0.7) * 1.2, 40 + Math.cos(t) * 2);
    this.camera.lookAt(10 + Math.sin(t * 0.8) * 4, 0, -70);
    if (this.camera.fov !== 60) {
      this.camera.fov = 60;
      this.camera.updateProjectionMatrix();
    }
  }

  // ------------------------------------------------------------------ browser

  private readonly resize = (): void => {
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * this.resolution.scale);
    this.renderer.setSize(width, height, false);
  };

  private readonly onContextLost = (): void => this.pause();

  /** Three re-uploads meshes itself, but baked sky and reflections are gone. */
  private readonly onContextRestored = (): void => this.environment.rebake(this.renderer);

  private readonly onVisibility = (): void => {
    if (document.hidden) this.pause();
  };

  /** Closing the tab loses the run, and Ctrl+W mid-slide is easy to hit. */
  private readonly guardUnload = (event: BeforeUnloadEvent): void => {
    const { phase, started } = this.progress;
    if (started && (phase === 'playing' || phase === 'paused')) event.preventDefault();
  };

  // -------------------------------------------------------------------- checks

  /** For automated checks: starts a run without touching the real mouse. */
  debugStart(): void {
    this.progress.resetRun();
    this.checkpoints.reset();
    this.level.setActiveCheckpoint(-1);
    this.placeAtSpawn();
    this.enterPlay();
  }

  /** For automated checks: puts the camera anywhere and draws one frame. */
  debugLook(x: number, y: number, z: number, yaw: number, pitch = 0): void {
    this.player.respawn(new Vector3(x, y, z));
    this.input.setView(yaw, pitch);
  }

  get debugInfo(): { calls: number; triangles: number; phase: string; canvas: string } {
    const { calls, triangles } = this.renderer.info.render;
    return { calls, triangles, phase: this.progress.phase, canvas: `${this.canvas.width}x${this.canvas.height}` };
  }
}
