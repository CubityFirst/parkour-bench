import { MathUtils, Scene, Vector3 } from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { PlayerController } from '../player/PlayerController.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { Checkpoints, contains } from '../world/Checkpoints.ts';
import { CityGenerator } from '../world/CityGenerator.ts';
import { CollisionWorld } from '../world/CollisionWorld.ts';
import { createLevel } from '../world/Level.ts';
import { LevelView } from '../world/LevelView.ts';
import { createMaterials, guideFocus, setGuidePulse } from '../world/Materials.ts';
import { Sky } from '../world/Sky.ts';
import { GameState } from './GameState.ts';
import { Input } from './Input.ts';
import { Renderer } from './Renderer.ts';
import { loadSettings, saveSettings } from './Settings.ts';

/** Physics rate. Rendering interpolates between the last two steps. */
const STEP = 1 / 120;
const MAX_FRAME = 0.1;

/** Wires the modules together and owns the main loop. */
export class Game {
  readonly state = new GameState();
  readonly input: Input;
  readonly player: PlayerController;
  readonly checkpoints: Checkpoints;

  private readonly level = createLevel();
  private readonly settings = loadSettings();
  private readonly scene = new Scene();
  private readonly view = new FirstPersonCamera();
  private readonly renderer: Renderer;
  private readonly sky: Sky;
  private readonly levelView: LevelView;
  private readonly body: PlayerBody;
  private readonly audio = new AudioManager();
  private readonly hud = new HUD();
  private readonly menu: Menu;

  private accumulator = 0;
  private lastFrame = 0;
  private clock = 0;
  private routeIndex = 0;
  private starting = false;
  private strafe = 0;
  private readonly previous = new Vector3();
  private readonly feet = new Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.input = new Input(canvas);
    this.renderer = new Renderer(canvas, this.scene, this.view.camera);
    this.sky = new Sky(this.renderer.gl, this.scene);
    const materials = createMaterials();
    this.levelView = new LevelView(this.scene, this.level, materials);
    new CityGenerator(this.scene, this.level, materials);
    this.player = new PlayerController(new CollisionWorld(this.level.solids), this.level.cables);
    this.checkpoints = new Checkpoints(this.level);
    this.body = new PlayerBody(this.scene, this.view.camera);

    this.menu = new Menu(this.settings, {
      start: () => void this.enter(true),
      resume: () => void this.enter(false),
      checkpoint: () => { this.respawn(); void this.enter(false); },
      restart: () => void this.enter(true),
      quit: () => this.showMenu(),
      settings: (s) => {
        this.input.sensitivity = s.sensitivity;
        this.view.reduceMotion = s.reduceMotion;
        this.renderer.effects = s.effects;
        this.audio.setVolume(s.volume);
        saveSettings(s);
      },
    });

    this.input.onRespawn = () => this.respawn();
    this.input.onLockChange = (locked) => {
      if (!locked && this.state.phase === 'playing') this.pause();
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state.phase === 'playing') this.pause();
    });
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (this.state.phase === 'playing') this.pause();
    });
    // Outside fullscreen, Ctrl+W (slide while running) would close the tab unasked.
    addEventListener('beforeunload', (e) => {
      if (this.state.phase === 'playing') e.preventDefault();
    });
    this.showMenu();
  }

  start(): void {
    this.renderer.gl.setAnimationLoop((now) => this.frame(now));
  }

  // --------------------------------------------------------------- run control

  /** Capture the mouse and play, optionally from the start line. */
  private async enter(fresh: boolean): Promise<void> {
    if (this.starting) return;
    this.starting = true;
    this.audio.unlock();
    this.enterFullscreen();
    const locked = await this.input.lock();
    this.starting = false;
    if (!locked) {
      this.menu.message('The browser needs a moment before it can capture the mouse. Click again.');
      return;
    }
    if (fresh) this.resetRun();
    this.input.clear();
    this.input.active = true;
    this.accumulator = 0;
    this.state.phase = 'playing';
    this.menu.show(null);
    this.hud.visible = true;
  }

  private enterFullscreen(): void {
    if (!this.settings.fullscreen || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen().then(() => {
      // Keeps Ctrl+W, Ctrl+D and friends inside the game where supported.
      const keyboard = (navigator as { keyboard?: { lock?: (keys: string[]) => Promise<void> } }).keyboard;
      return keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyR', 'KeyC', 'Space', 'ControlLeft', 'ControlRight']);
    }).catch(() => {});
  }

  private pause(): void {
    this.state.phase = 'paused';
    this.input.active = false;
    this.input.clear();
    this.input.unlock();
    this.hud.visible = false;
    // Frames stop in a hidden tab, so silence the sound loops right now.
    this.audio.update(this.player, this.view.stride, false);
    this.menu.show('pause');
  }

  private showMenu(): void {
    this.resetRun();
    this.state.phase = 'menu';
    this.input.active = false;
    this.input.unlock();
    this.hud.visible = false;
    this.menu.setBest(this.state.best?.time ?? null);
    this.menu.show('main');
  }

  private resetRun(): void {
    this.state.resetRun();
    this.checkpoints.reset();
    this.hud.clearNotice();
    this.hud.setTime(0);
    this.placeAtCheckpoint();
  }

  private respawn(): void {
    this.placeAtCheckpoint();
    this.hud.flash();
  }

  private placeAtCheckpoint(): void {
    const c = this.checkpoints.current;
    this.player.reset(c.spawn);
    this.previous.copy(c.spawn);
    this.input.yaw = c.yaw;
    this.input.pitch = 0;
    this.view.reset();
    this.routeIndex = 0;
  }

  private complete(): void {
    const record = this.state.finish();
    this.input.active = false;
    this.input.unlock();
    this.audio.complete();
    this.hud.visible = false;
    this.menu.finish(this.state.time, this.state.best!.time, record, this.state.falls);
  }

  // ---------------------------------------------------------------- simulation

  /** One fixed step of the run. */
  private step(): void {
    const input = this.input.sample();
    this.strafe = input.strafe;
    this.previous.copy(this.player.body.pos);
    this.player.step(STEP, input);
    this.state.time += STEP;

    for (const e of this.player.events) {
      this.view.onEvent(e);
      this.audio.onEvent(e);
    }
    this.player.events.length = 0;
    const { body } = this.player;
    if (body.stepLift !== 0) {
      this.view.onStepLift(body.stepLift);
      body.stepLift = 0;
    }

    const { pos } = body;
    const reached = this.checkpoints.update(pos);
    if (reached) {
      const delta = this.state.split(this.checkpoints.index);
      this.hud.checkpoint(reached.name, this.state.time, delta);
      this.audio.checkpoint();
    }
    if (this.checkpoints.finished(pos)) {
      this.complete();
    } else if (pos.y < this.checkpoints.current.killY) {
      this.state.falls++;
      this.audio.fall();
      this.respawn();
    }
  }

  private updateGuide(): void {
    const { route } = this.level;
    const { pos } = this.player.body;
    // The next point is the one after the nearest point already passed.
    let nearest = this.routeIndex, best = Infinity;
    for (let i = 0; i < route.length; i++) {
      const d = route[i].distanceToSquared(pos);
      if (d < best) { best = d; nearest = i; }
    }
    const next = route[Math.min(nearest + 1, route.length - 1)];
    const here = route[nearest];
    const dx = next.x - here.x, dz = next.z - here.z;
    const passed = (pos.x - here.x) * dx + (pos.z - here.z) * dz > 0;
    this.routeIndex = passed ? Math.min(nearest + 1, route.length - 1) : nearest;
    guideFocus.value.lerp(route[this.routeIndex], 0.12);
  }

  private frame(now: number): void {
    const elapsed = this.lastFrame ? (now - this.lastFrame) / 1000 : 0;
    this.lastFrame = now;
    const dt = Math.min(elapsed, MAX_FRAME);
    this.clock += dt;
    const playing = this.state.phase === 'playing';

    if (playing) {
      this.accumulator += dt;
      while (this.accumulator >= STEP && this.state.phase === 'playing') {
        this.accumulator -= STEP;
        this.step();
      }
      this.hud.setTime(this.state.time);
      const { pos } = this.player.body;
      this.hud.setHint(this.level.hints.find((h) => contains(h.zone, pos)) ?? null);
      this.renderer.adapt(elapsed);
    }

    this.draw(dt, playing);
  }

  private draw(dt: number, playing: boolean): void {
    const { player, view, input } = this;
    if (this.state.phase === 'menu') {
      this.menuCamera();
    } else {
      this.feet.lerpVectors(this.previous, player.body.pos, playing ? this.accumulator / STEP : 1);
      const live = playing ? dt : 0;
      view.update(live, player, this.feet, input.yaw, input.pitch, this.strafe);
      this.body.update(live, player, this.feet, input.yaw, view.stride);
    }
    this.body.visible = this.state.phase !== 'menu';
    this.updateGuide();
    setGuidePulse(this.clock);
    this.levelView.update(this.clock);
    this.sky.follow(this.state.phase === 'menu' ? view.camera.position : this.feet, view.direction);
    this.audio.update(player, view.stride, playing);
    const rush = playing && !this.settings.reduceMotion ? MathUtils.smoothstep(player.body.vel.length(), 7, 17) : 0;
    this.renderer.render(rush);
  }

  /** Slow drift over the first roofs behind the title. */
  private menuCamera(): void {
    const { camera } = this.view;
    const t = this.settings.reduceMotion ? 0 : this.clock * 0.06;
    camera.position.set(17 + Math.sin(t) * 3, 9.5 + Math.sin(t * 0.7) * 0.6, 14);
    camera.rotation.set(-0.2, 0.42 + Math.sin(t * 0.8) * 0.05, 0, 'YXZ');
    if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); }
  }
}
