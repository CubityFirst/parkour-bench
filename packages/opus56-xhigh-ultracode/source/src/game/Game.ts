import { AudioManager } from '../audio/AudioManager';
import { Input, type MoveSource } from '../input/Input';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { createMoveInput } from '../player/MoveInput';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController, type PlayerEvent } from '../player/PlayerController';
import { TUNING } from '../player/tuning';
import { Materials } from '../render/Materials';
import { Stage } from '../render/Stage';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { approach, clamp, smoothstep } from '../util/math';
import { Checkpoints } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel, type Level } from '../world/Level';
import { LevelArt } from '../world/LevelArt';
import type { CheckpointDef } from '../world/types';
import { AutoQuality } from './AutoQuality';
import { GameState } from './GameState';
import { HintGuide, type Hint } from './HintGuide';
import { MouseCapture } from './MouseCapture';
import { loadSettings, saveSettings, type QualitySetting } from './Settings';
import { ShowcaseCamera } from './ShowcaseCamera';

/** Longest frame that is simulated in full; anything slower turns into slow motion, not a jump. */
const MAX_FRAME = 0.1;
/** Seconds between falling and standing at the checkpoint again. */
const RESPAWN_DELAY = 0.42;
const IDLE_INPUT = createMoveInput();

/**
 * Owns all subsystems and the main loop. The simulation runs in fixed steps; everything visual is
 * updated once per rendered frame from the interpolated state.
 */
export class Game {
  readonly level: Level = buildLevel();
  readonly state = new GameState();
  readonly settings = loadSettings();
  readonly stage: Stage;
  readonly player: PlayerController;
  readonly input: Input;
  /** Where movement comes from. Replaceable, e.g. by a scripted runner. */
  moveSource: MoveSource;

  private readonly materials = new Materials();
  private readonly checkpoints: Checkpoints;
  private readonly levelArt: LevelArt;
  private readonly city: CityGenerator;
  private readonly view: FirstPersonCamera;
  private readonly showcase: ShowcaseCamera;
  private readonly body: PlayerBody;
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly mouse: MouseCapture;
  private readonly hints = new HintGuide();
  private readonly autoQuality = new AutoQuality();

  private animationFrame = 0;
  private lastFrame = 0;
  private accumulator = 0;
  private time = 0;
  private respawnTimer = 0;
  private fade = 0;
  private currentHint: Hint | null = null;
  private appliedQuality: QualitySetting | null = null;

  constructor(container: HTMLElement, ui: HTMLElement) {
    this.stage = new Stage(container);
    this.checkpoints = new Checkpoints(this.level);
    this.levelArt = new LevelArt(this.level, this.materials);
    this.city = new CityGenerator(this.level, this.materials);
    this.stage.scene.add(this.levelArt.group, this.city.group);

    const world = new CollisionWorld(this.level.colliders);
    this.player = new PlayerController(world, this.level.ziplines);
    this.player.onEvent = this.onPlayerEvent;
    this.view = new FirstPersonCamera(this.stage.camera);
    this.showcase = new ShowcaseCamera(this.stage.camera, this.level);
    this.body = new PlayerBody(this.materials, world, this.level.ziplines);
    this.stage.scene.add(this.body.group);

    this.input = new Input(this.stage.renderer.domElement);
    this.moveSource = this.input;
    this.input.onLockChange = this.onLockChange;
    this.input.onRestart = () => this.restartFromCheckpoint();

    this.mouse = new MouseCapture(this.input, {
      onWaiting: () => this.menu.setMessage('One moment, the browser is releasing the mouse…'),
      onFailed: () => this.menu.setMessage('The mouse could not be captured. Click again to continue.'),
    });
    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.settings, {
      onStart: () => this.play(() => this.beginRun()),
      onResume: () => this.play(() => this.enterRunning()),
      onRestartCheckpoint: () =>
        this.play(() => {
          this.enterRunning();
          this.restartFromCheckpoint();
        }),
      onRestartRun: () => this.play(() => this.beginRun()),
      onQuit: () => this.quitToMenu(),
      // Whoever opens another page while the mouse is still being captured has changed their mind.
      onNavigate: () => this.mouse.cancel(),
      onSettingsChanged: () => {
        this.applySettings();
        saveSettings(this.settings);
      },
      onHover: () => this.audio.uiHover(),
      onClick: () => {
        this.audio.unlock();
        this.audio.uiClick();
      },
    });
    this.applySettings();
    this.placeAtCheckpoint(0);
    this.menu.showMain(this.state.best?.time ?? null);

    window.addEventListener('beforeunload', this.onBeforeUnload);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  /** Starts the render loop. */
  start(): void {
    this.warmUp();
    this.lastFrame = performance.now();
    const loop = (now: number): void => {
      this.animationFrame = requestAnimationFrame(loop);
      const dt = clamp((now - this.lastFrame) / 1000, 0, 1);
      this.lastFrame = now;
      this.adjustQuality(dt);
      this.advance(Math.min(dt, MAX_FRAME));
      this.stage.render(this.time);
    };
    this.animationFrame = requestAnimationFrame(loop);
  }

  /**
   * Compiles all shaders up front and draws one frame of the run itself, so that neither the start nor
   * the first jump stutters: the menu shows the city, but not the body and its shadow.
   */
  private warmUp(): void {
    this.view.update(0, 1, this.player, this.input.yaw, this.input.pitch, this.settings);
    this.body.group.visible = true;
    this.body.update(0, this.player, this.stage.camera, this.settings.reducedMotion);
    this.stage.renderer.compile(this.stage.scene, this.stage.camera);
    this.stage.render(this.time);
    this.audio.prepare();
  }

  // ---------------------------------------------------------------- game flow

  /** Everything that leads into the run needs the mouse first. */
  private play(action: () => void): void {
    void this.mouse.request(() => {
      action();
      // After the mouse: going fullscreen uses up the click that both of them need.
      if (this.settings.fullscreen && !document.fullscreenElement) void this.enterFullscreen();
    });
  }

  private beginRun(): void {
    this.hud.reset();
    this.placeAtCheckpoint(0);
    this.fade = 1;
    this.enterRunning();
  }

  private enterRunning(): void {
    this.state.phase = 'running';
    this.accumulator = 0;
    this.input.clear();
    this.input.active = true;
    this.menu.hide();
    this.hud.setVisible(true);
  }

  private pause(): void {
    if (this.state.phase !== 'running') return;
    this.state.phase = 'paused';
    this.input.active = false;
    this.input.clear();
    this.menu.showPause();
  }

  private quitToMenu(): void {
    this.mouse.cancel();
    this.state.phase = 'menu';
    this.input.active = false;
    this.hud.setVisible(false);
    this.placeAtCheckpoint(0);
    this.menu.showMain(this.state.best?.time ?? null);
  }

  private finishRun(): void {
    const result = this.state.finish(this.checkpoints.sections);
    // A flash of noon light covers the cut from the runner's eyes to the view of the finish.
    this.fade = 1;
    this.input.active = false;
    this.input.clear();
    this.input.unlock();
    this.hud.setVisible(false);
    this.menu.showFinish(result);
    this.audio.finish(result.isNewBest);
  }

  private async enterFullscreen(): Promise<void> {
    try {
      await document.documentElement.requestFullscreen();
      // Keeps Ctrl+W from closing the tab while sliding. Only available in fullscreen.
      const keyboard = (navigator as { keyboard?: { lock?: (keys: string[]) => Promise<void> } }).keyboard;
      await keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ControlLeft', 'ControlRight']);
    } catch {
      // Fullscreen is a nicety; the game also runs in a window.
    }
  }

  private restartFromCheckpoint(): void {
    if (this.state.phase !== 'running') return;
    this.placeAtCheckpoint(this.state.checkpoint);
    this.fade = 0.85;
    this.audio.respawn();
  }

  private placeAtCheckpoint(index: number): void {
    // Back at the start line everything starts over: clock, falls and splits.
    if (index === 0) this.state.resetRun();
    const checkpoint = this.checkpoints.get(index);
    this.player.respawn(checkpoint.spawn, checkpoint.yaw);
    this.input.setLook(checkpoint.yaw, 0);
    this.input.clearPresses();
    this.view.reset();
    this.body.reset();
    this.accumulator = 0;
    this.respawnTimer = 0;
    this.hints.reset();
    this.showHint(null);
    this.showSection(checkpoint);
  }

  private showSection({ section }: CheckpointDef): void {
    this.hud.setSection(section - 1, this.checkpoints.sections.length);
  }

  private showHint(hint: Hint | null): void {
    if (hint === this.currentHint) return;
    this.currentHint = hint;
    this.hud.setHint(hint);
  }

  // --------------------------------------------------------------- frame loop

  /** Advances the game by one frame. Separate from rendering so it can be driven by tests. */
  advance(dt: number): void {
    this.time += dt;
    if (this.state.phase === 'running') this.simulate(dt);
    const { phase } = this.state;
    const loopFade = this.updateCamera(dt);
    this.audio.update(dt, {
      state: this.player.state,
      speed: this.player.speed,
      verticalSpeed: this.player.velocity.y,
      playing: phase === 'running' && this.respawnTimer <= 0,
    });
    this.levelArt.update(this.time);
    this.city.update(this.time);

    const falling = this.respawnTimer > 0;
    this.fade = approach(this.fade, falling ? 1 : 0, dt * (falling ? 3.4 : 2.6));
    this.stage.post.fade = Math.max(smoothstep(this.fade), loopFade);
    this.stage.post.speed = phase === 'running' && !this.settings.reducedMotion ? this.view.speedEffect : 0;
    if (phase === 'running') this.hud.setTime(this.state.time);
  }

  /** Places the camera for the current phase. Returns a fade to white requested by the camera work. */
  private updateCamera(dt: number): number {
    const { reducedMotion } = this.settings;
    // Read again: the simulation may just have ended the run.
    const { phase } = this.state;
    // Behind the pause menu, an arm or a leg would fill the whole round window.
    this.body.group.visible = phase === 'running';
    if (phase === 'menu') return this.showcase.fly(this.time, this.menu.pictureFrame(), reducedMotion);
    if (phase === 'finished') {
      this.showcase.watchFinish(this.time, this.menu.pictureFrame(), reducedMotion);
      return 0;
    }
    const step = phase === 'paused' ? 0 : dt;
    const alpha = this.accumulator / TUNING.fixedStep;
    this.view.update(step, alpha, this.player, this.input.yaw, this.input.pitch, this.settings);
    this.body.update(step, this.player, this.stage.camera, reducedMotion, alpha);
    return 0;
  }

  private simulate(dt: number): void {
    this.accumulator += dt;
    while (this.accumulator >= TUNING.fixedStep && this.state.phase === 'running') {
      this.accumulator -= TUNING.fixedStep;
      // Respawning resets the accumulator, which also ends the simulation of this frame.
      this.fixedStep(TUNING.fixedStep);
    }
  }

  private fixedStep(dt: number): void {
    const { player, state } = this;
    if (this.respawnTimer > 0) {
      this.respawnTimer -= dt;
      state.tick(dt);
      player.step(dt, IDLE_INPUT);
      if (this.respawnTimer <= 0) {
        this.placeAtCheckpoint(state.checkpoint);
        this.audio.respawn();
      }
      return;
    }

    const move = this.moveSource.sample(dt);
    if (!state.clockRunning && (move.forward !== 0 || move.strafe !== 0 || move.jumpPressed)) {
      state.clockRunning = true;
    }
    player.step(dt, move);
    state.tick(dt);

    const reached = this.checkpoints.reached(player.position, state.checkpoint);
    if (reached > 0) {
      const delta = state.reach(reached);
      const checkpoint = this.checkpoints.get(reached);
      if (checkpoint.name !== null) this.hud.showCheckpoint(checkpoint.name, checkpoint.section - 1, delta);
      this.showSection(checkpoint);
      this.audio.checkpoint();
    }
    if (this.checkpoints.crossedFinish(player.previousPosition, player.position)) {
      this.finishRun();
      return;
    }
    if (this.checkpoints.hasFallen(player.position, state.checkpoint)) {
      state.falls++;
      this.respawnTimer = RESPAWN_DELAY;
      this.audio.fall();
    }
    this.showHint(this.hints.update(dt, player, move.forward > 0, this.checkpoints.hintAt(player.position)));
  }

  /**
   * The menu shows the same city at the same size, so in "auto" the picture has usually found its
   * quality before the first run starts.
   */
  private adjustQuality(dt: number): void {
    if (this.settings.quality !== 'auto') return;
    const next = this.autoQuality.update(dt, this.stage.currentQuality);
    if (next) this.stage.setQuality(next);
  }

  // -------------------------------------------------------------------- events

  private readonly onPlayerEvent = (event: PlayerEvent): void => {
    this.view.handleEvent(event);
    this.body.handleEvent(event);
    this.hints.handleEvent(event);
    if (this.state.phase === 'running') this.audio.handleEvent(event);
  };

  private readonly onLockChange = (locked: boolean): void => {
    if (!locked) this.pause();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) {
      this.input.unlock();
      this.pause();
    }
  };

  /** Ctrl+W is "slide" + "run": ask before a slip of the fingers throws away the run. */
  private readonly onBeforeUnload = (event: BeforeUnloadEvent): void => {
    if (this.state.phase === 'running' && this.state.clockRunning) event.preventDefault();
  };

  private applySettings(): void {
    const { settings } = this;
    this.input.sensitivity = settings.sensitivity;
    this.input.invertY = settings.invertY;
    this.audio.setVolume(settings.volume);
    // Only when this very setting changed: "auto" may have stepped down in the meantime.
    if (settings.quality !== this.appliedQuality) {
      this.appliedQuality = settings.quality;
      this.autoQuality.reset();
      this.stage.setQuality(settings.quality === 'auto' ? 'high' : settings.quality);
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.animationFrame);
    this.mouse.cancel();
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.input.dispose();
    this.audio.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.body.dispose();
    this.levelArt.dispose();
    this.city.dispose();
    this.materials.dispose();
    this.stage.dispose();
  }
}
