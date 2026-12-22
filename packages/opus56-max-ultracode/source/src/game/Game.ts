import { AudioManager } from '../audio/AudioManager';
import { Input } from '../input/Input';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { idleIntent, type PlayerEvent, type PlayerIntent } from '../player/PlayerState';
import { RunnerBody } from '../player/RunnerBody';
import { Renderer } from '../render/Renderer';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { buildLevel } from '../world/Level';
import { GameState } from './GameState';
import { Settings } from './Settings';

/** The simulation always advances in steps of this length, whatever the frame rate. */
const STEP = 1 / 120;
/** Longest stretch simulated in one frame. After a stall the game slows down instead of leaping. */
const MAX_FRAME = 0.1;
const FADE_OUT = 0.16;
const FADE_IN = 0.4;
/** Pause between crossing the line and the results. */
const FINISH_DELAY = 1.1;

/** Ties input, simulation, presentation and menus together. */
export class Game {
  readonly settings = new Settings();
  readonly state = new GameState();
  readonly level = buildLevel();
  readonly player = new PlayerController(this.level.collision, this.level.ziplines);
  readonly checkpoints = new Checkpoints(this.level.checkpoints);
  readonly renderer: Renderer;
  readonly input: Input;
  readonly view: FirstPersonCamera;
  readonly body = new RunnerBody();
  readonly audio = new AudioManager();
  readonly hud: HUD;
  readonly menu: Menu;

  /** Replaces keyboard input when set. Used by automated runs. */
  autopilot: ((intent: PlayerIntent, dt: number) => void) | null = null;
  /** True once shaders are compiled and frames are being drawn. */
  ready = false;

  private readonly intent = idleIntent();
  /** Handle of the next frame. */
  private request = 0;
  private accumulator = 0;
  private lastFrame = 0;
  private clock = 0;
  /** Feet position and running cycle before the latest step, for drawing in between steps. */
  private readonly previous = { x: 0, y: 0, z: 0, stride: 0 };
  private strafe = 0;
  /** Counts down to a respawn once the runner has fallen; negative when idle. */
  private respawnIn = -1;
  private fade = 0;
  private finishIn = -1;
  /** The world stands still while the browser makes up its mind about handing over the mouse. */
  private waitingForMouse = false;

  constructor(private readonly canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.renderer = new Renderer(canvas, this.level);
    this.renderer.scene.add(this.body.object);
    this.view = new FirstPersonCamera(this.renderer.camera);
    this.input = new Input(canvas);
    this.input.onPointerLost = () => this.pause();
    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.settings, {
      start: () => void this.beginRun(),
      resume: () => void this.resume(),
      retry: () => {
        this.respawn();
        void this.resume();
      },
      quit: () => this.toTitle(),
      click: () => {
        this.audio.unlock();
        this.audio.click();
      },
    });

    this.settings.observe((settings) => {
      this.input.sensitivity = settings.sensitivity;
      this.input.invertY = settings.invertY;
      this.view.baseFov = settings.fov;
      this.view.motion = settings.reduceMotion ? 0.12 : 1;
      this.audio.setVolume(settings.volume);
      this.renderer.setQuality(settings.quality);
    });

    window.addEventListener('resize', () => this.renderer.resize());
    canvas.addEventListener('webglcontextlost', () => this.pause('The graphics driver restarted. Press Resume to carry on.'));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener('beforeunload', (event) => {
      // Ctrl+W while sliding forward would otherwise throw the run away without a word.
      if (this.state.phase === 'playing' && this.state.time > 0) event.preventDefault();
    });
  }

  async start(): Promise<void> {
    this.toTitle();
    this.placeTitleCamera();
    this.hud.rehearse();
    await this.renderer.warmUp();
    this.hud.reset();
    this.hud.setVisible(false);
    this.lastFrame = performance.now();
    this.ready = true;
    this.request = requestAnimationFrame(this.frame);
  }

  /** Stops for good and hands back what the graphics card and the sound system hold for the game. */
  dispose(): void {
    cancelAnimationFrame(this.request);
    this.ready = false;
    this.audio.dispose();
    this.renderer.dispose();
  }

  // --- Flow ---------------------------------------------------------------------

  toTitle(): void {
    this.state.phase = 'menu';
    this.respawnIn = -1;
    this.fade = 0;
    this.input.enabled = false;
    this.input.releasePointer();
    this.leaveFullscreen();
    this.hud.setVisible(false);
    this.checkpoints.reset();
    this.menu.showTitle(this.state.best?.time ?? null);
  }

  async beginRun(): Promise<void> {
    this.checkpoints.reset();
    this.state.startRun();
    this.hud.reset();
    this.respawn();
    await this.takeControl();
  }

  async resume(): Promise<void> {
    if (this.state.phase === 'finished') return;
    // Space was let go to work the menu, not to cut the jump short.
    this.player.commitJump();
    await this.takeControl();
  }

  pause(notice = ''): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.enabled = false;
    this.input.releasePointer();
    this.menu.showPause(notice);
  }

  /** Hands the mouse and keyboard to the runner and starts simulating. */
  private async takeControl(): Promise<void> {
    this.menu.hide();
    this.hud.setVisible(true);
    this.input.forgetPresses();
    this.input.enabled = true;
    this.state.phase = 'playing';
    this.waitingForMouse = true;
    this.canvas.focus({ preventScroll: true });
    await this.enterFullscreen();
    const locked = await this.input.lockPointer();
    this.waitingForMouse = false;
    // Something else, such as switching tabs, may have paused the game in the meantime.
    if (this.state.phase !== 'playing') this.input.releasePointer();
    else if (!locked) this.pause('The browser did not hand over the mouse. Press Resume to try again.');
  }

  /** Back to the latest checkpoint, standing still, with everything reset. */
  respawn(): void {
    const { current, index } = this.checkpoints;
    this.player.spawn(current.x, current.y, current.z);
    this.input.look(current.yaw);
    this.view.reset();
    this.body.reset();
    this.rememberPosition();
    this.accumulator = 0;
    this.respawnIn = -1;
    this.finishIn = -1;
    // Before the first checkpoint there is nothing to lose, so the clock starts over too.
    if (index === 0) this.state.startRun();
  }

  private async enterFullscreen(): Promise<void> {
    if (!this.settings.data.fullscreen || document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      // With the keyboard locked, Ctrl+W reaches the game instead of closing the tab. Esc still works.
      const keyboard = (navigator as Navigator & { keyboard?: { lock?(codes: string[]): Promise<void> } }).keyboard;
      await keyboard?.lock?.(['ControlLeft', 'ControlRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'Space', 'ShiftLeft']);
    } catch {
      // Not allowed here; the game plays the same in a window.
    }
  }

  private leaveFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }

  // --- Frame loop -----------------------------------------------------------------

  private readonly frame = (now: number): void => {
    this.request = requestAnimationFrame(this.frame);
    const elapsed = Math.max(0, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.advance(elapsed);
  };

  /** Moves the game on by `elapsed` seconds and draws it. */
  advance(elapsed: number): void {
    const dt = Math.min(MAX_FRAME, elapsed);
    this.clock += dt;
    const { phase } = this.state;
    const simulating = (phase === 'playing' && !this.waitingForMouse) || phase === 'finished';
    if (simulating) this.simulate(dt);

    if (phase === 'menu') this.placeTitleCamera();
    else this.placeRunnerCamera(simulating ? dt : 0);

    this.updateFade(dt);
    this.updateOverlay();
    const { body } = this.player;
    this.audio.update(dt, {
      mode: body.mode, momentum: body.momentum, surface: body.ground?.surface ?? null, active: simulating,
      speed: body.mode === 'zipline' || body.mode === 'air' ? Math.hypot(body.vx, body.vy, body.vz) : body.speed,
    });
    this.renderer.render({
      dt: elapsed, time: this.clock, yaw: this.renderer.camera.rotation.y,
      rush: phase === 'menu' || this.settings.data.reduceMotion ? 0 : this.view.rush, fade: this.fade,
    });
  }

  private simulate(dt: number): void {
    this.accumulator += dt;
    while (this.accumulator >= STEP) {
      this.accumulator -= STEP;
      this.rememberPosition();
      this.step();
    }
  }

  private step(): void {
    const { player, state, intent } = this;
    const { body } = player;
    if (state.phase === 'finished') {
      // Coast to a stop past the line.
      Object.assign(intent, idleIntent(this.input.yaw));
    } else {
      this.input.sample(intent);
      this.autopilot?.(intent, STEP);
      if (this.input.take('restart')) {
        this.respawn();
        return;
      }
    }
    this.strafe = intent.strafe;

    const { stepOffset } = body;
    player.step(intent, STEP);
    // The camera makes up for this part of the climb itself, so it must not be drawn in between steps as well.
    this.previous.y -= body.stepOffset - stepOffset;
    for (const event of player.events) this.react(event);
    player.events.length = 0;

    if (state.phase === 'finished') {
      this.finishIn -= STEP;
      if (this.finishIn <= 0 && this.finishIn > -STEP) this.showResults();
      return;
    }

    if (!state.clockRunning && body.speed > 0.5) state.clockRunning = true;
    state.tick(STEP);

    if (this.checkpoints.update(body.x, body.y, body.z)) {
      const { index, list, current } = this.checkpoints;
      this.hud.showCheckpoint(current.name, index, list.length - 1, state.split(index));
      this.audio.checkpoint(index);
    }
    if (this.respawnIn < 0 && body.y < this.checkpoints.current.fallY) {
      this.respawnIn = FADE_OUT;
      state.falls++;
      this.audio.fall();
    } else if (this.respawnIn >= 0) {
      this.respawnIn -= STEP;
      if (this.respawnIn < 0) this.respawn();
    }
    if (this.level.finish.contains(body.x, body.y, body.z)) this.completeRun();
  }

  private completeRun(): void {
    this.summary = this.state.finish(this.level.checkpoints.map(({ name }) => name));
    this.finishIn = FINISH_DELAY;
    this.hud.setTime(this.summary.time);
    this.input.enabled = false;
    this.audio.finish(this.summary.isNewBest);
  }

  private summary: ReturnType<GameState['finish']> | null = null;

  private showResults(): void {
    if (!this.summary) return;
    this.input.releasePointer();
    this.hud.setVisible(false);
    this.menu.showFinish(this.summary);
  }

  private react(event: PlayerEvent): void {
    this.view.handle(event);
    this.body.handle(event);
    this.audio.handle(event);
  }

  private rememberPosition(): void {
    const { x, y, z, stride } = this.player.body;
    this.previous.x = x;
    this.previous.y = y;
    this.previous.z = z;
    this.previous.stride = stride;
  }

  // --- Presentation ----------------------------------------------------------------

  private placeRunnerCamera(dt: number): void {
    const { body } = this.player;
    const t = this.accumulator / STEP;
    const x = this.previous.x + (body.x - this.previous.x) * t;
    const y = this.previous.y + (body.y - this.previous.y) * t;
    const z = this.previous.z + (body.z - this.previous.z) * t;
    // The cycle starts over now and then; there is nothing in between those two moments.
    const stride = Math.min(body.stride, this.previous.stride + (body.stride - this.previous.stride) * t);
    const { yaw, pitch } = this.input;
    const { collision } = this.level;
    const headroom = collision.ceiling(x, z, 0.3, y + 0.6) - y;
    const below = collision.ground(x, z, 0.3, y - 3, y + 0.1);
    const clearance = below ? Math.max(0, y - below.height) : Infinity;
    this.view.update({ dt, body, x, y, z, stride, yaw, pitch, strafe: this.strafe, headroom });
    this.body.object.visible = true;
    this.body.update({ dt, body, camera: this.renderer.camera, x, y, z, stride, yaw, pitch, clearance });
  }

  /** Slow drift over the second roof behind the title screen, looking along the route. */
  private placeTitleCamera(): void {
    const { camera } = this.renderer;
    const t = this.clock * 0.05;
    camera.position.set(6.8 + Math.sin(t) * 2.4, 6.3 + Math.sin(t * 0.7) * 0.6, -59 + Math.cos(t) * 2);
    camera.rotation.set(-0.06 + Math.sin(t * 0.9) * 0.012, 0.3 + Math.sin(t * 0.6) * 0.05, 0);
    if (Math.abs(camera.fov - 50) > 0.01) {
      camera.fov = 50;
      camera.updateProjectionMatrix();
    }
    this.body.object.visible = false;
  }

  private updateFade(dt: number): void {
    const leaving = this.respawnIn >= 0;
    if (leaving) this.fade = Math.min(1, this.fade + dt / FADE_OUT);
    else this.fade = Math.max(0, this.fade - dt / FADE_IN);
  }

  private updateOverlay(): void {
    if (this.state.phase !== 'playing') return;
    const { hud, player } = this;
    const { body } = player;
    hud.setTime(this.state.time);
    hud.setMomentum(body.momentum, body.speed);
    const hint = this.level.hints.find(({ zone }) => zone.contains(body.x, body.y, body.z));
    hud.setHint(body.mode === 'zipline' ? null : hint ?? null);
    hud.setPrompt(player.prompt(this.input.yaw));
  }
}
