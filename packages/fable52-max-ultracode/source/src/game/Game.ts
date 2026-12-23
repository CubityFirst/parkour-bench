/**
 * The game: owns every subsystem, runs the fixed-timestep loop and moves between the menu, a live
 * run, the pause menu and the finish screen. Subsystems never talk to each other directly; all
 * wiring between input, simulation, presentation, audio and UI happens here.
 */
import * as THREE from 'three';
import { GAME } from '../core/Meta';
import { Settings } from '../core/Settings';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { emptyInput, type InputFrame, type PlayerEvent } from '../player/PlayerTypes';
import { TUNING } from '../player/Tuning';
import { HUD } from '../ui/HUD';
import { Menu, type FinishView } from '../ui/Menu';
import { CheckpointSystem, type CourseEvent } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { Environment } from '../world/Environment';
import { createLevel } from '../world/Level';
import type { Checkpoint, LevelData } from '../world/LevelTypes';
import { WorldRenderer } from '../world/WorldRenderer';
import { FrameRateWatch } from './FrameRateWatch';
import { BestTimes, RunState, type GamePhase } from './GameState';
import { Input, PointerLock, type InputAction } from './Input';
import { RenderPipeline } from './RenderPipeline';

/** Longest frame the simulation will try to catch up on; longer stalls (tab switch) are dropped. */
const MAX_FRAME_TIME = 0.1;
/** Upper bound on physics ticks per rendered frame. */
const MAX_TICKS_PER_FRAME = Math.ceil(MAX_FRAME_TIME / TUNING.FIXED_DT) + 1;
/** Seconds between crossing the finish line and the finish screen appearing. */
const FINISH_SCREEN_DELAY = 1.1;
/** Slow look-around on the menu, in radians. */
const MENU_SWAY_YAW = 0.1;
const MENU_SWAY_PITCH = 0.025;

export class Game {
  readonly settings = new Settings(GAME.storagePrefix + '.settings');
  readonly bestTimes = new BestTimes(GAME.storagePrefix + '.best');
  readonly run = new RunState();
  readonly level: LevelData;
  readonly collision: CollisionWorld;
  readonly player: PlayerController;
  readonly checkpoints: CheckpointSystem;

  readonly scene = new THREE.Scene();
  readonly pipeline: RenderPipeline;
  readonly environment: Environment;
  readonly world: WorldRenderer;
  readonly city: CityGenerator;
  readonly view: FirstPersonCamera;
  readonly body: PlayerBody;
  readonly audio: AudioManager;
  readonly hud: HUD;
  readonly menu: Menu;
  readonly input: Input;
  readonly pointerLock: PointerLock;

  private currentPhase: GamePhase = 'menu';
  private readonly frameInput: InputFrame = emptyInput();
  private readonly idleInput: InputFrame = emptyInput();
  private readonly look = { yaw: 0, pitch: 0 };
  private readonly viewPosition = new THREE.Vector3();
  private readonly viewDirection = new THREE.Vector3();
  private accumulator = 0;
  private lastFrameTime = 0;
  private clock = 0;
  private finishTimer = 0;
  private finishView: FinishView | null = null;
  /** Best-run splits as they were when this run began, for the checkpoint deltas. */
  private referenceSplits: number[] = [];
  private frameHandle = 0;
  private running = false;
  /** Set when shaders may be missing (at the start, after a change of quality): the next frame builds them all. */
  private shadersStale = true;
  private readonly frameRateWatch = new FrameRateWatch();
  /** True while the watch itself changes the quality, to tell its change from one the player makes. */
  private watchChangingQuality = false;
  private readonly abort = new AbortController();

  /** Tools only (see dev/DebugTools): stop the real-time simulation, observe player events, act before each live tick. */
  debugFrozen = false;
  debugEventTap: ((event: PlayerEvent) => void) | null = null;
  debugBeforeTick: (() => void) | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.level = createLevel();
    this.collision = new CollisionWorld(this.level.solids);
    this.player = new PlayerController(this.collision);
    this.checkpoints = new CheckpointSystem(this.level);

    this.pipeline = new RenderPipeline(canvas, this.settings);
    this.environment = new Environment(this.scene, this.settings);
    this.world = new WorldRenderer(this.scene, this.level);
    this.city = new CityGenerator(this.scene, this.level);
    this.view = new FirstPersonCamera(this.settings);
    // The camera reads the world to keep the eye clear of whatever hangs over the hull (a late slide under a duct).
    this.view.setObstacles(this.collision);
    this.scene.add(this.view.camera);
    this.body = new PlayerBody(this.scene, this.view.camera);
    this.audio = new AudioManager(this.settings);

    this.hud = new HUD(uiRoot, this.level);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.requestResume(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint(false);
        this.requestResume();
      },
      onRestartRun: () => this.startRun(),
      onQuitToMenu: () => this.showMainMenu(),
      onSound: (cue) => this.audio.play(cue),
    });

    this.input = new Input(this.settings);
    this.input.onAction = (action) => this.handleAction(action);
    this.pointerLock = new PointerLock(
      canvas,
      (locked) => this.handlePointerLock(locked),
      () => this.handlePointerLockRefused(),
    );

    const options = { signal: this.abort.signal } as const;
    window.addEventListener('resize', () => this.resize(), options);
    window.addEventListener('keydown', (event) => this.handleMenuKey(event), options);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.currentPhase === 'playing') this.pause();
    }, options);
    canvas.addEventListener('click', () => {
      // Clicking the view while paused is the quickest way back in.
      if (this.currentPhase === 'paused') this.requestResume();
    }, options);
    // The audio context is made on the first press anywhere on the page, not on Start: making one can stall
    // the page for a moment (most of a second on some audio devices), and a stall belongs behind the menu, not
    // in the first frame of a run. Later presses only retry an unlock the browser refused.
    const unlockAudio = (): void => this.audio.unlock();
    window.addEventListener('pointerdown', unlockAudio, { ...options, capture: true });
    window.addEventListener('keydown', unlockAudio, { ...options, capture: true });
    this.settings.onChange((_data, changed) => {
      if (changed !== null && changed !== 'quality') return;
      this.shadersStale = true;
      this.frameRateWatch.qualityChanged(this.watchChangingQuality);
      if (this.watchChangingQuality) return;
      // A quality the player picked by hand is theirs to keep: the frame-rate watch stops lowering it.
      if (changed === 'quality') this.settings.set('autoQuality', false);
    });
    // The browser can take the WebGL context away (the GPU process restarts, the laptop sleeps). The view is
    // blank until it comes back, so a run must not go on meanwhile; and what comes back has no shaders.
    canvas.addEventListener('webglcontextlost', () => this.pause(), options);
    canvas.addEventListener('webglcontextrestored', () => {
      this.shadersStale = true;
    }, options);
    window.addEventListener('beforeunload', (event) => {
      // Slide (Ctrl) with forward (W) is the browser's close-tab shortcut. Asking for confirmation
      // while a timed run is under way is the only protection a page has outside fullscreen.
      const runUnderWay = (this.currentPhase === 'playing' || this.currentPhase === 'paused') && this.run.started;
      if (runUnderWay) event.preventDefault();
    }, options);

    this.resize();
    this.placeAtStart();
    this.showMainMenu();
  }

  get phase(): GamePhase {
    return this.currentPhase;
  }

  /** Start the render loop. */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrameTime = performance.now();
    this.frameHandle = requestAnimationFrame(this.frame);
  }

  dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.frameHandle);
    this.abort.abort();
    this.pointerLock.exit();
    this.pointerLock.dispose();
    this.input.dispose();
    this.menu.dispose();
    this.hud.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.city.dispose();
    this.world.dispose();
    this.environment.dispose();
    this.pipeline.dispose();
  }

  // ------------------------------------------------------------------ phase changes

  /** Begin a fresh run from the first checkpoint. Must be called from a user gesture. */
  startRun(): void {
    this.audio.unlock();
    this.run.reset();
    this.checkpoints.reset();
    this.referenceSplits = this.bestTimes.best ? [...this.bestTimes.best.splits] : [];
    this.finishView = null;
    this.finishTimer = 0;
    this.placeAtStart();
    this.world.setProgress(0, false);
    this.hud.reset();
    this.hud.setVisible(true);
    this.menu.hide();
    this.audio.play('start');
    this.setPhase('playing');
    this.pointerLock.request();
  }

  pause(): void {
    if (this.currentPhase !== 'playing') return;
    this.setPhase('paused', true);
    this.menu.showPause({
      time: this.run.elapsed,
      checkpointIndex: this.checkpoints.activeId,
      checkpointCount: this.checkpoints.count,
      checkpointName: this.checkpoints.active.name,
    });
    this.pointerLock.exit();
  }

  /** Ask the browser for the mouse again; the run resumes when the lock arrives. */
  requestResume(): void {
    if (this.currentPhase !== 'paused') return;
    this.audio.unlock();
    this.menu.setNotice(null);
    if (this.pointerLock.locked) this.resume();
    else this.pointerLock.request();
  }

  showMainMenu(): void {
    this.pointerLock.exit();
    this.run.reset();
    this.checkpoints.reset();
    this.placeAtStart();
    this.world.setProgress(0, false);
    this.hud.setVisible(false);
    this.setPhase('menu');
    this.menu.showMain(this.bestTimes.best);
  }

  private resume(): void {
    this.menu.hide();
    this.setPhase('playing', true);
  }

  /**
   * `sameRun` is true where the run in progress carries on (pause, resume, the finish): the partial tick is
   * then kept, so the picture, which is drawn between the last two ticks, neither jumps ahead on the frame a
   * run is paused nor back on the frame it resumes.
   */
  private setPhase(phase: GamePhase, sameRun = false): void {
    this.currentPhase = phase;
    if (!sameRun) this.accumulator = 0;
    this.syncInput();
  }

  /** Movement keys are live only during a run with the mouse captured. */
  private syncInput(): void {
    this.input.setGameplayEnabled(this.currentPhase === 'playing' && this.pointerLock.locked);
  }

  private handlePointerLock(locked: boolean): void {
    if (locked) {
      if (this.currentPhase === 'paused') this.resume();
      else if (this.currentPhase !== 'playing') this.pointerLock.exit();
    } else if (this.currentPhase === 'playing') {
      this.pause();
    }
    this.syncInput();
  }

  private handlePointerLockRefused(): void {
    // Browsers refuse a lock for about a second after Escape, and embedded frames may block it.
    if (this.currentPhase === 'playing') this.pause();
    if (this.currentPhase === 'paused') {
      this.menu.setNotice('The browser did not release the mouse yet. Click Resume again.');
    }
  }

  private handleAction(action: InputAction): void {
    if (this.currentPhase !== 'playing') return;
    if (action === 'pause') this.pause();
    else if (action === 'restartCheckpoint') this.respawnAtCheckpoint(false);
    else if (action === 'restartRun') this.startRun();
  }

  /** Keyboard shortcuts that work while a menu is open (gameplay keys are handled by `Input`). */
  private handleMenuKey(event: KeyboardEvent): void {
    if (event.repeat || this.currentPhase === 'playing') return;
    const target = event.target;
    const typing = target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement;
    if (this.menu.handleKey(event)) return;
    if (typing) return;
    // Nothing here acts on the finish: until its screen is up no key does anything (R, pressed all run long to
    // go back to a stop, would otherwise restart the run before the time was ever shown), and once it is up the
    // screen takes its own keys.
    if (this.currentPhase === 'paused' && (event.code === 'Escape' || event.code === 'KeyP')) {
      event.preventDefault();
      this.requestResume();
    }
  }

  // ------------------------------------------------------------------ course events

  private placeAtStart(): void {
    this.placeAt(this.level.checkpoints[0]!);
  }

  private placeAt(checkpoint: Checkpoint): void {
    this.player.respawn(checkpoint.spawn.pos, checkpoint.spawn.yaw, 0);
    this.player.drainEvents();
    this.view.reset(this.player.state);
    this.body.reset();
    this.accumulator = 0;
  }

  /** Put the player back at the active checkpoint. The clock keeps running. */
  private respawnAtCheckpoint(fell: boolean): void {
    if (this.run.finished) return;
    const checkpoint = this.checkpoints.active;
    this.run.respawns++;
    this.checkpoints.noteRespawn();
    this.placeAt(checkpoint);
    this.hud.flashRespawn(checkpoint.name, fell);
    this.audio.play('respawn');
  }

  private handleCourseEvent(event: CourseEvent): void {
    if (event.type === 'fell') {
      this.respawnAtCheckpoint(true);
    } else if (event.type === 'checkpoint') {
      const id = event.checkpoint.id;
      if (!this.run.reachCheckpoint(id)) return;
      const split = this.run.elapsed;
      const reference = this.referenceSplits[id];
      this.hud.showCheckpoint({
        index: id,
        name: event.checkpoint.name,
        split,
        delta: reference !== undefined ? split - reference : null,
      });
      this.world.setProgress(id, false);
      this.audio.play('checkpoint');
    } else {
      this.finishRun();
    }
  }

  private finishRun(): void {
    if (this.run.finished) return;
    this.run.finished = true;
    const time = this.run.elapsed;
    const result = this.bestTimes.submit(time, this.run.splits, this.run.respawns);
    const checkpoints = this.level.checkpoints;
    const stops = checkpoints.slice(1).map((checkpoint) => {
      const split = this.run.splits[checkpoint.id];
      const reference = this.referenceSplits[checkpoint.id];
      return {
        name: checkpoint.name,
        split: split ?? null,
        delta: split !== undefined && reference !== undefined ? split - reference : null,
      };
    });
    this.finishView = { result, stops };
    this.finishTimer = FINISH_SCREEN_DELAY;
    this.world.setProgress(checkpoints.length, true);
    this.hud.showFinish(time, result.isNewBest);
    this.audio.play(result.isNewBest ? 'newBest' : 'finish');
    this.setPhase('finished', true);
    this.pointerLock.exit();
  }

  // ------------------------------------------------------------------ loop

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    this.frameHandle = requestAnimationFrame(this.frame);
    const elapsed = Math.max((now - this.lastFrameTime) / 1000, 0);
    const dt = Math.min(elapsed, MAX_FRAME_TIME);
    this.lastFrameTime = now;
    if (!this.debugFrozen) {
      this.watchFrameRate(elapsed);
      this.advance(dt);
    }
    this.render(this.debugFrozen ? 0 : dt);
  };

  /**
   * The quality setting starts at its highest. On a machine that cannot hold the frame rate there it steps down
   * by itself, one level at a time and never back up, until the player picks a quality in the menu. The rules
   * are FrameRateWatch's; here its steps become settings.
   */
  private watchFrameRate(elapsed: number): void {
    const { autoQuality, quality } = this.settings.value;
    if (!autoQuality) return;
    const step = this.frameRateWatch.frame(elapsed, quality);
    if (!step) return;
    this.watchChangingQuality = true;
    this.settings.set('quality', step.quality);
    this.watchChangingQuality = false;
    if (step.over) this.settings.set('autoQuality', false);
  }

  /** Tools only: run exactly one fixed tick of a live run. */
  debugTick(): void {
    if (this.currentPhase === 'playing') this.tick(true);
  }

  /** Tools only: draw a frame now, `dt` seconds after the last one (camera and body effects advance by that much). */
  debugRender(dt = 0): void {
    this.render(dt);
  }

  /** Advance the game by `dt` seconds of real time. */
  advance(dt: number): void {
    this.clock += dt;
    this.pointerLock.poll();

    if (this.currentPhase === 'playing') {
      this.input.consumeLook(this.look);
      this.player.addLook(this.look.yaw, this.look.pitch);
      this.simulate(dt, true);
    } else if (this.currentPhase === 'finished') {
      // Let the player coast to a stop behind the finish screen.
      this.simulate(dt, false);
      if (this.finishTimer > 0) {
        this.finishTimer -= dt;
        if (this.finishTimer <= 0 && this.finishView) {
          this.hud.setVisible(false);
          this.menu.showFinish(this.finishView);
        }
      }
    } else if (this.currentPhase === 'menu') {
      // A slow look-around from the start mark behind the main menu.
      const spawn = this.level.checkpoints[0]!.spawn;
      const state = this.player.state;
      state.yaw = spawn.yaw + Math.sin(this.clock * 0.21) * MENU_SWAY_YAW;
      state.pitch = Math.sin(this.clock * 0.13) * MENU_SWAY_PITCH;
    }
  }

  private simulate(dt: number, live: boolean): void {
    this.accumulator += dt;
    let ticks = 0;
    while (this.accumulator >= TUNING.FIXED_DT && ticks < MAX_TICKS_PER_FRAME) {
      this.accumulator -= TUNING.FIXED_DT;
      ticks++;
      this.tick(live);
      if (this.currentPhase !== 'playing' && live) break; // the run ended or paused inside this tick
    }
    // After a long stall, drop the backlog instead of fast-forwarding the player.
    if (this.accumulator > TUNING.FIXED_DT * 2) this.accumulator = 0;
  }

  /** One fixed physics tick. */
  private tick(live: boolean): void {
    if (live) this.debugBeforeTick?.();
    const input = live ? this.input.sampleFrame(this.frameInput) : this.idleInput;
    // The clock starts on the player's first move, not when the menu closes. Looking around is free.
    if (live && !this.run.started && (input.moveX !== 0 || input.moveZ !== 0 || input.jumpPressed || input.slidePressed)) {
      this.run.started = true;
    }

    this.player.step(input, TUNING.FIXED_DT);
    this.run.tick(TUNING.FIXED_DT);

    const state = this.player.state;
    const events = this.player.drainEvents();
    for (const event of events) this.dispatchPlayerEvent(event);

    if (live) {
      const courseEvent = this.checkpoints.update(state);
      if (courseEvent) this.handleCourseEvent(courseEvent);
    }
  }

  private dispatchPlayerEvent(event: PlayerEvent): void {
    this.view.onPlayerEvent(event);
    this.body.onPlayerEvent(event);
    this.audio.onPlayerEvent(event, this.player.state);
    this.hud.onPlayerEvent(event);
    this.checkpoints.notePlayerEvent(event);
    this.debugEventTap?.(event);
  }

  private render(dt: number): void {
    const state = this.player.state;
    // A paused run is drawn exactly where it stopped: between its last two ticks.
    const alpha = this.currentPhase === 'menu' ? 1 : Math.min(this.accumulator / TUNING.FIXED_DT, 1);

    this.view.update(state, alpha, dt);
    this.body.setVisible(this.currentPhase !== 'menu');
    this.body.update(state, alpha, dt);

    const camera = this.view.camera;
    camera.getWorldPosition(this.viewPosition);
    camera.getWorldDirection(this.viewDirection);
    this.environment.update(this.viewPosition, this.viewDirection, dt);
    this.world.update(dt, this.clock, this.viewPosition);
    this.city.update(dt, this.clock);
    this.audio.update(state, dt, this.currentPhase === 'playing');

    if (this.shadersStale) {
      // Build every shader now, also those of parts that are hidden or out of view until a run is under way
      // (the arms and legs): three compiles a shader when it first draws with it, and compiling one in the
      // middle of a run costs two or three dropped frames.
      this.shadersStale = false;
      // Both shadow filters, since a change of quality swaps one for the other.
      this.environment.compileShadowFilters(() => this.pipeline.renderer.compile(this.scene, camera));
      // Building them marks every material as changed. What the course keeps out of view is drawn once more
      // with this frame, so that it is not left for the first frame of the next run.
      this.world.primeMaterials();
      // The same goes for the sound's noise data: rendered here, not on the press that starts the audio.
      this.audio.prepare();
    }

    if (this.currentPhase === 'playing') {
      const hint = this.checkpoints.hintAt(state);
      this.hud.update({
        time: this.run.elapsed,
        clockRunning: this.run.started,
        speed: state.speed,
        flow: state.flow,
        mode: state.mode,
        interactHint: state.interactHint,
        zoneHint: hint,
        checkpointIndex: this.checkpoints.activeId,
        dt,
      });
    }

    this.pipeline.render(this.scene, camera, dt);
  }

  private resize(): void {
    const width = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.pipeline.setSize(width, height);
    this.view.setAspect(width / height);
  }
}
