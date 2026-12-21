import { PerspectiveCamera, Vector3 } from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { FixedStep } from '../core/FixedStep.ts';
import { Input } from '../core/Input.ts';
import { approach, lerp, smoothstep } from '../core/math.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { PlayerController, type PlayerEvent, type PlayerInput } from '../player/PlayerController.ts';
import { TICK } from '../player/tuning.ts';
import { RenderPipeline } from '../render/RenderPipeline.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { installAtmosphere } from '../world/atmosphere.ts';
import { Checkpoints } from '../world/Checkpoints.ts';
import { buildLevel, fallLimit, type CheckpointSpec } from '../world/Level.ts';
import { WorldView } from '../world/WorldView.ts';
import { parseBestRun, RunState, type BestRun, type GamePhase, type RunResult } from './GameState.ts';
import { HintGuide } from './HintGuide.ts';
import { MenuCamera } from './MenuCamera.ts';
import { loadSettings, readJson, saveSettings, writeJson } from './Settings.ts';

const BEST_KEY = 'parapet.best';

/** Longest step the simulation takes for one frame; slower machines run slow. */
const MAX_FRAME = 0.1;
/** Time for the screen to turn white after a fall, before the respawn. */
const FALL_FADE = 0.16;
const RESPAWN_FADE = 0.42;
/** A tap on R goes back to the checkpoint; holding it starts the run again. */
const RESTART_HOLD = 0.9;
const RESTART_SHOWN_AFTER = 0.25;
/** Time between crossing the line and the result sheet sliding in. */
const FINISH_DELAY = 1.15;
/** Pointer lock can drop while the browser changes to fullscreen. */
const CAPTURE_GRACE_MS = 1500;
const SHADOW_LEAD = 24;

const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

/**
 * Ties everything together: owns the phases of the game, runs the simulation at
 * a fixed rate, and passes what happened on to camera, sound, HUD and menus.
 */
export class Game {
  readonly level = buildLevel();
  readonly run = new RunState();
  readonly input: Input;
  readonly player: PlayerController;
  readonly eyes: FirstPersonCamera;
  phase: GamePhase = 'loading';

  private readonly canvas: HTMLCanvasElement;
  private readonly settings = loadSettings();
  private readonly camera = new PerspectiveCamera(66, 1, 0.08, 4000);
  private readonly menuCamera = new MenuCamera();
  private readonly checkpoints: Checkpoints;
  private readonly hints: HintGuide;
  private readonly audio = new AudioManager();
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private pipeline!: RenderPipeline;
  private world!: WorldView;
  private body!: PlayerBody;

  private best: BestRun | null = parseBestRun(readJson(BEST_KEY));
  private result: RunResult | null = null;

  private readonly steps = new FixedStep(TICK);
  // Where the player was one tick ago, for drawing the moments in between.
  private readonly before = new Vector3();
  private strideBefore = 0;

  private clock = 0;
  private veil = 0;
  private fallTimer = 0;
  private restartHeld = 0;
  private finishTimer = 0;
  private lastFrame = 0;
  private frameRequest = 0;
  private stale = true;
  private busy = false;
  private graceUntil = 0;
  private readonly listeners = new AbortController();
  private readonly feet = new Vector3();
  private readonly focus = new Vector3();

  constructor(canvas: HTMLCanvasElement, interfaceRoot: HTMLElement) {
    this.canvas = canvas;
    this.player = new PlayerController(this.level.kit.collision, this.level.kit.ziplines);
    this.player.onEvent = this.onPlayerEvent;
    this.eyes = new FirstPersonCamera(this.player);
    this.checkpoints = new Checkpoints(this.level);
    this.hints = new HintGuide(this.level.hints);

    this.input = new Input(canvas);
    this.input.onReleased = this.onMouseReleased;
    this.input.onPauseKey = this.onPauseKey;

    this.menu = new Menu(this.level, this.settings, {
      start: () => void this.enterRun(() => this.restartRun()),
      resume: () => void this.enterRun(() => {}),
      restartFromCheckpoint: () => void this.enterRun(() => this.respawn()),
      restartRun: () => void this.enterRun(() => this.restartRun()),
      quit: () => this.openMainMenu(),
      settingsChanged: () => this.applySettings(true),
      click: () => {
        this.audio.unlock();
        this.audio.click();
      },
    });
    interfaceRoot.append(this.hud.element, this.menu.element);
    this.applySettings(false);
  }

  // --------------------------------------------------------------- loading

  /** Builds the world, with a progress line, and opens the main menu. */
  async load(): Promise<void> {
    installAtmosphere();
    this.pipeline = new RenderPipeline(this.canvas);
    this.listen();
    this.resize();

    // Signs in the city are drawn with the game's font, so it has to be there.
    // Waiting has a limit: a fallback font beats an endless loading screen.
    await Promise.race([
      Promise.all(['700 40px "Archivo Variable"', '900 40px "Archivo Variable"'].map((font) => document.fonts.load(font))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    this.menu.setProgress(0.08);
    await nextTask();
    this.world = new WorldView(this.level);
    this.menu.setProgress(0.2);
    await nextTask();
    for (const share of this.world.prepare(this.pipeline.renderer)) {
      this.menu.setProgress(lerp(0.2, 0.9, share));
      await nextTask();
    }
    // The runner joins after the city's fixed shadows have been drawn.
    this.body = new PlayerBody(this.player);
    this.world.scene.add(this.body.group);
    await this.pipeline.warmUp(this.world.scene, this.camera);
    this.menu.setProgress(1);

    this.openMainMenu();
    this.frame(1 / 60);
    this.lastFrame = performance.now();
    this.frameRequest = requestAnimationFrame(this.loop);
  }

  private listen(): void {
    const { signal } = this.listeners;
    window.addEventListener('resize', () => this.resize(), { signal });
    document.addEventListener('visibilitychange', () => document.hidden && this.pause(), { signal });
    // Ctrl slides and W runs, and together they close the tab. Ask first.
    window.addEventListener(
      'beforeunload',
      (event) => {
        if (this.phase === 'playing' && this.run.started) event.preventDefault();
      },
      { signal },
    );
    this.canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        this.stop();
        this.menu.showError('Graphics stopped', 'The browser took the graphics chip away from the game.', 'Reload');
      },
      { signal },
    );
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width === 0 || height === 0) return;
    this.pipeline.resize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.stale = true;
  }

  private applySettings(save: boolean): void {
    this.input.sensitivity = this.settings.sensitivity;
    this.eyes.reducedMotion = this.settings.cameraMotion === 'reduced';
    this.audio.setVolume(this.settings.volume);
    if (save) saveSettings(this.settings);
  }

  // ---------------------------------------------------------------- phases

  private openMainMenu(): void {
    this.phase = 'menu';
    this.input.active = false;
    this.input.release();
    this.audio.setPaused(false);
    this.hud.setVisible(false);
    this.hud.showHint(null);
    this.hud.hideNotice();
    this.checkpoints.reset();
    this.world.markers.setReached(-1);
    this.body.group.visible = false;
    this.menuCamera.restart();
    this.menu.setBest(this.best);
    this.menu.show('main');
  }

  /** Takes over mouse and screen, then starts or continues playing. */
  private async enterRun(prepare: () => void): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.audio.unlock();
    this.menu.setWaiting(true);
    // The mouse first: it needs the click that brought us here.
    await this.input.capture();
    if (this.settings.fullscreen) await this.input.enterFullscreen();
    this.menu.setWaiting(false);
    this.busy = false;
    // Without the keyboard, Ctrl+W still belongs to the browser: suggest C only.
    this.hud.avoidedKey = this.input.ownsKeyboard ? null : 'Ctrl';
    this.hud.showHint(null);

    this.graceUntil = performance.now() + CAPTURE_GRACE_MS;
    this.camera.clearViewOffset();
    this.body.group.visible = true;
    this.input.clear();
    this.input.active = true;
    this.phase = 'playing';
    prepare();
    this.audio.setPaused(false);
    this.menu.hide();
    this.hud.setVisible(true);
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.stale = true;
    this.input.active = false;
    this.input.clear();
    this.input.release();
    this.audio.setPaused(true);
    this.hud.showRestart(0);
    this.hud.setVisible(false);
    this.menu.setPauseTime(this.run.time, `in ${this.checkpoints.respawnPoint.name}`);
    this.menu.show('pause');
  }

  private readonly onPauseKey = (): void => {
    if (this.phase === 'playing') this.pause();
    else if (this.menu.back()) return;
    else if (this.phase === 'paused' && !this.busy) void this.resumeByKey();
  };

  /** Esc does not count as a click, so the browser may refuse the mouse. */
  private async resumeByKey(): Promise<void> {
    if (document.fullscreenElement) await this.enterRun(() => {});
  }

  private readonly onMouseReleased = (): void => {
    if (this.phase !== 'playing') return;
    if (performance.now() < this.graceUntil && document.hasFocus()) {
      this.graceUntil = 0;
      void this.input.capture();
      return;
    }
    this.pause();
  };

  /** A completely new attempt from the first roof. */
  private restartRun(): void {
    this.run.reset();
    this.result = null;
    this.checkpoints.reset();
    this.world.markers.setReached(-1);
    this.hud.hideNotice();
    this.respawn();
  }

  /** Back to the latest checkpoint with a clean slate; the clock runs on. */
  private respawn(): void {
    const at = this.checkpoints.respawnPoint;
    this.player.respawn(at.spawn);
    this.eyes.reset(at.yaw);
    this.body.reset();
    this.before.copy(at.spawn);
    this.strideBefore = 0;
    this.steps.reset();
    this.fallTimer = 0;
    this.veil = 1;
    this.audio.respawn();
  }

  private finish(): void {
    const { run } = this;
    this.phase = 'finished';
    this.finishTimer = 0;
    this.input.active = false;
    this.input.clear();
    const previousBest = this.best;
    const isRecord = !previousBest || run.time < previousBest.time;
    this.result = { time: run.time, falls: run.falls, previousBest, isRecord };
    if (isRecord) {
      this.best = { time: run.time, splits: [...run.splits] };
      writeJson(BEST_KEY, this.best);
    }
    this.world.markers.setReached(this.level.checkpoints.length);
    this.hud.showHint(null);
    this.hud.showRestart(0);
    this.audio.finish();
  }

  // ------------------------------------------------------------ simulation

  private readonly loop = (now: number): void => {
    this.frameRequest = requestAnimationFrame(this.loop);
    const elapsed = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    if (elapsed <= 0) return;
    if (this.phase === 'playing' || (this.phase === 'menu' && this.clock > 1)) this.pipeline.adapt(elapsed);
    this.frame(Math.min(elapsed, MAX_FRAME));
  };

  /** Advances the game by `dt` seconds and draws it. */
  frame(dt: number): void {
    // Nothing moves behind the pause menu, so there is nothing to redraw.
    if (this.phase === 'paused' && !this.stale) return;
    this.stale = false;
    if (this.phase === 'paused') dt = 0;
    this.clock += dt;

    if (this.phase === 'menu') this.showMenuScene(dt);
    else this.showRun(dt);
    this.pipeline.render(
      this.world.scene,
      this.camera,
      {
        edgeBlur: this.phase === 'menu' ? 0 : this.eyes.streaks,
        focusX: this.eyes.streakFocus.x,
        focusY: this.eyes.streakFocus.y,
        veil: smoothstep(0, 1, this.phase === 'menu' ? this.menuCamera.veil : this.veil),
      },
      this.clock,
    );
  }

  private showMenuScene(dt: number): void {
    const width = window.innerWidth;
    this.menuCamera.update(dt, this.camera, width, window.innerHeight, this.menu.coveredWidth / width);
    this.focus.copy(this.camera.position);
    this.leadFocus(this.camera.rotation.y);
    this.world.update(dt, this.clock, this.focus);
    this.audio.update(dt, null);
  }

  private showRun(dt: number): void {
    const { player, eyes } = this;
    if (this.phase === 'playing') {
      const look = this.input.takeLook();
      eyes.look(look.yaw, look.pitch);
      this.watchRestartKey(dt);
    } else if (this.phase === 'finished') {
      this.finishTimer += dt;
      if (this.finishTimer >= FINISH_DELAY && this.result && this.menu.current !== 'finish') {
        this.input.release();
        this.hud.setVisible(false);
        this.menu.showFinish(this.result, this.run.splits);
      }
    }

    // The world slows down for a moment after the finish line.
    const pace = this.phase === 'finished' ? lerp(1, 0.32, smoothstep(0, 0.7, this.finishTimer)) : 1;
    const alpha = this.steps.advance(dt * pace, () => this.tick());
    this.veil = approach(this.veil, this.fallTimer > 0 ? 1 : 0, dt / (this.fallTimer > 0 ? FALL_FADE : RESPAWN_FADE));

    // Draw the moment between the last two ticks that matches this frame.
    this.feet.lerpVectors(this.before, player.body.position, alpha);
    eyes.apply(this.camera, alpha);
    const stride = lerp(this.strideBefore, player.stride, alpha);
    this.body.update(dt * pace, eyes.eye, this.feet, eyes.yaw, eyes.pitch, stride);
    this.focus.copy(this.feet);
    this.leadFocus(eyes.yaw);
    this.world.update(dt, this.clock, this.focus);

    const { velocity } = player.body;
    this.audio.update(dt, {
      state: player.state,
      speed: player.body.planarSpeed * pace,
      falling: Math.max(0, -velocity.y) * pace,
      ziplineSpeed: player.state === 'zipline' ? player.ziplineSpeed : 0,
    });
    this.hud.update(this.run.time, player.momentum);
    this.hud.showHint(this.phase === 'playing' ? this.hints.current : null);
  }

  /** Sharp shadows are spent on what lies ahead of the camera. */
  private leadFocus(yaw: number): void {
    this.focus.x -= Math.sin(yaw) * SHADOW_LEAD;
    this.focus.z -= Math.cos(yaw) * SHADOW_LEAD;
  }

  /** One step of 1/120 second. Everything that affects a run happens here. */
  private tick(): void {
    const { player, run } = this;
    const { position } = player.body;
    this.before.copy(position);
    this.strideBefore = player.stride;

    const input = this.phase === 'playing' ? this.input.takeTick(this.eyes.yaw) : this.coast();
    if (!run.started && (input.forward !== 0 || input.strafe !== 0 || input.jumpPressed)) run.started = true;
    player.update(TICK, input);
    this.eyes.update(TICK);
    if (this.phase !== 'playing') return;

    if (run.started) run.time += TICK;
    if (this.fallTimer > 0) {
      this.fallTimer -= TICK;
      if (this.fallTimer <= 0) this.recoverFromFall();
      return;
    }
    if (position.y < fallLimit(this.level, position.x, position.z)) {
      this.fallTimer = FALL_FADE;
      return;
    }

    if (player.sprinting && player.body.planarSpeed > 7) this.hints.note('sprint');
    this.hints.update(position);
    const reached = this.checkpoints.update(position, player.body.grounded);
    if (reached) this.passCheckpoint(reached);
    if (this.checkpoints.isFinished(position)) this.finish();
  }

  /** After the finish line the runner jogs on for a moment and stops. */
  private coast(): PlayerInput {
    const input = this.input.takeTick(this.eyes.yaw);
    input.forward = this.finishTimer < 0.9 ? 1 : 0;
    input.strafe = 0;
    input.sprint = false;
    return input;
  }

  private passCheckpoint(checkpoint: CheckpointSpec): void {
    const index = this.checkpoints.current;
    const delta = this.run.recordSplit(index, this.best);
    this.world.markers.setReached(index, checkpoint);
    this.hud.showCheckpoint(index + 1, checkpoint.name, delta);
    this.audio.checkpoint();
  }

  private recoverFromFall(): void {
    // Without a checkpoint there is nothing to keep, so the clock restarts too.
    if (this.checkpoints.current < 0) this.restartRun();
    else {
      this.run.falls++;
      this.respawn();
    }
  }

  private watchRestartKey(dt: number): void {
    if (this.input.takeRestart()) {
      if (this.checkpoints.current < 0) this.restartRun();
      else this.respawn();
    }
    if (!this.input.restartHeld) this.restartHeld = 0;
    else this.restartHeld += dt;
    if (this.restartHeld >= RESTART_HOLD) {
      // Wait for the key to come up before counting again.
      this.restartHeld = -Infinity;
      this.restartRun();
    }
    const shown = (this.restartHeld - RESTART_SHOWN_AFTER) / (RESTART_HOLD - RESTART_SHOWN_AFTER);
    this.hud.showRestart(Math.max(0, shown));
  }

  private readonly onPlayerEvent = (event: PlayerEvent, strength: number): void => {
    this.eyes.react(event, strength);
    this.audio.play(event, strength, this.player.surface);
    this.hints.note(event);
  };

  // --------------------------------------------------------------- the end

  private stop(): void {
    cancelAnimationFrame(this.frameRequest);
    this.phase = 'loading';
    this.input.active = false;
    this.input.release();
    this.audio.setPaused(true);
  }

  dispose(): void {
    this.stop();
    this.listeners.abort();
    this.input.dispose();
    this.audio.dispose();
    this.body?.dispose();
    this.world?.dispose();
    this.pipeline?.dispose();
    this.hud.element.remove();
    this.menu.element.remove();
  }
}
