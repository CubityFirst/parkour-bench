/**
 * The game: owns the renderer, the scene, every subsystem and the main loop, and wires
 * menus, HUD, audio, input and checkpoints together.
 *
 * Loop design: rendering runs once per animation frame; the simulation runs in fixed
 * 1/120 s steps drained from an accumulator (at most MAX_STEPS per frame, the backlog is
 * dropped after that so a stalled tab cannot spiral). Input edges are consumed once per
 * step, mouse look is applied once per frame, and the camera interpolates between the last
 * two simulated positions with the accumulator's leftover fraction.
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import type { CheckpointDef, InputState, LevelData, PlayerSnapshot } from '../core/types';
import { Input, createInputState } from '../input/Input';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { SettingsStore, type GameSettings } from '../ui/Settings';
import { Checkpoints } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { Environment, configureRenderer } from '../world/Environment';
import { Level } from '../world/Level';
import { createLevelData } from '../world/LevelData';
import { Materials } from '../world/Materials';
import { GameState, menuCameraPose, type CameraPose, type GamePhase } from './GameState';

export const FIXED_DT = 1 / 120;
export const MAX_STEPS_PER_FRAME = 8;
/** Longest frame time fed into the loop; anything longer (tab switch, breakpoint) is clamped. */
const MAX_FRAME_DT = 0.25;
/** Radians of look per pixel of mouse travel at sensitivity 1. */
const BASE_LOOK_SENSITIVITY = 0.0022;
const MAX_PIXEL_RATIO = 2;
const UNLOCKED_HINT = '[CLICK] TO CAPTURE THE MOUSE';
/** Seconds the "click to capture" hint outranks the level's own hints after the lock is lost or refused. */
const UNLOCKED_HINT_PRIORITY_TIME = 8;
/** A refused pointer lock is asked for again on later key presses: this often, this far apart. */
const LOCK_RETRIES = 4;
const LOCK_RETRY_INTERVAL_MS = 700;

/** One recorded simulation step for the debug replay: [moveX, moveZ, button bits, yaw]. */
export type ReplayFrame = readonly [moveX: number, moveZ: number, buttons: number, yaw: number];
/** Button bits of a ReplayFrame. */
export const REPLAY_BUTTONS = { sprint: 1, jumpHeld: 2, jumpPressed: 4, slideHeld: 8, slidePressed: 16, interactPressed: 32 } as const;

export interface GameOptions {
  /** Installs `window.__rf` and the F3 readout. Only set from the `?debug=1` query flag. */
  debug?: boolean;
}

/** Shape of `window.__rf` when the page is opened with `?debug=1`. */
export interface DebugHook {
  readonly game: Game;
  readonly snapshot: PlayerSnapshot;
  readonly state: GamePhase;
  teleportToCheckpoint(index: number): void;
  /** Restarts the run and feeds these recorded steps to the simulation instead of the keyboard. */
  replay(frames: readonly ReplayFrame[]): void;
  /** Index of the next replay frame, or -1 when no replay is running. */
  readonly replayIndex: number;
}

export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly state = new GameState();
  readonly data: LevelData;
  readonly world: CollisionWorld;
  readonly player: PlayerController;
  readonly checkpoints: Checkpoints;
  readonly input: Input;
  readonly view: FirstPersonCamera;
  readonly body: PlayerBody;
  readonly hud: HUD;
  readonly menu: Menu;
  readonly audio: AudioManager;
  readonly settings: SettingsStore;

  private readonly canvas: HTMLCanvasElement;
  private readonly materials: Materials;
  private readonly environment: Environment;
  private readonly level: Level;
  private readonly city: CityGenerator;
  private readonly unsubscribeSettings: () => void;

  private rafId = 0;
  private running = false;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private accumulator = 0;
  private lookSensitivity = BASE_LOOK_SENSITIVITY;
  private respawnRequested = false;
  /** True between gaining and losing pointer lock; a loss only pauses if the lock was really held. */
  private hadLock = false;
  /** Paused / finished frames are only redrawn when something invalidated them. */
  private needsRender = true;
  /** Seconds of the current run spent playing without the pointer lock (drives the hint priority). */
  private unlockedTime = 0;
  private lockRetries = 0;
  private lastLockRequest = 0;
  /** Debug replay (only ever set through the ?debug=1 hook). */
  private replayFrames: readonly ReplayFrame[] | null = null;
  private replayIndex = 0;
  private readonly replayInput = createInputState();

  private readonly menuPose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0] };
  private readonly menuFocus = { x: 0, y: 0, z: 0 };

  private debugPanel: HTMLDivElement | null = null;
  private debugFps = 60;
  private debugTextTimer = 0;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement, options: GameOptions = {}) {
    this.canvas = canvas;

    // The renderer comes first: if WebGL is unavailable this throws before anything else exists.
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    configureRenderer(this.renderer);

    this.data = createLevelData();
    this.materials = new Materials();
    this.environment = new Environment(this.scene);
    this.level = new Level(this.data, this.materials);
    this.city = new CityGenerator(this.data, this.materials);
    this.scene.add(this.level.group, this.city.group);

    this.world = new CollisionWorld(this.data.boxes);
    this.checkpoints = new Checkpoints(this.data);
    this.player = new PlayerController(this.world);
    this.player.respawn(this.data.spawn.position, this.data.spawn.yaw);

    this.view = new FirstPersonCamera(this.player);
    this.scene.add(this.view.camera);
    this.body = new PlayerBody(this.view.camera);
    this.scene.add(this.body.legs);
    this.body.setVisible(false);

    this.settings = new SettingsStore();
    this.audio = new AudioManager(this.settings.get().volume);
    this.audio.bindPlayer(this.player);

    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartRun: () => this.startRun(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resume();
      },
      onQuit: () => this.quitToMenu(),
      onSettingsChanged: (settings) => this.applySettings(settings),
      onUiClick: () => {
        // Any menu click is a user gesture, so it may create / wake the audio context.
        this.audio.resume();
        this.audio.uiClick();
        if (this.state.phase !== 'playing') this.audio.suspend();
      },
    });
    this.applySettings(this.settings.get());
    this.unsubscribeSettings = this.settings.onChange((settings) => this.applySettings(settings));

    this.input = new Input(canvas);
    this.input.onRestart = () => {
      if (this.state.phase === 'playing') this.respawnRequested = true;
    };
    this.input.onEscape = () => {
      // Only reachable without pointer lock (with it, the browser unlocks and that pauses).
      if (this.state.phase === 'playing') this.pause();
    };
    this.input.onLockChange = (locked) => this.handleLockChange(locked);
    this.input.onGameKey = () => this.retryLock();
    this.input.attach();

    canvas.addEventListener('click', this.handleCanvasClick);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.handleResize();

    if (options.debug) this.installDebug(uiRoot);
  }

  /** Shows the main menu and starts the frame loop. */
  start(): void {
    if (this.running || this.disposed) return;
    this.running = true;
    this.menu.showMain();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  /* ------------------------------------------------------------------ */
  /* Phase transitions                                                   */
  /* ------------------------------------------------------------------ */

  /** Start Run / Restart: back to the spawn with the timer at zero and checkpoints cleared. */
  startRun(): void {
    this.checkpoints.reset();
    this.level.setActiveCheckpoint(-1);
    this.replayFrames = null;
    if (this.state.phase === 'playing') this.state.toMenu();
    this.state.startRun();
    this.respawnRequested = false;
    this.player.respawn(this.data.spawn.position, this.data.spawn.yaw);
    this.view.snap();
    this.body.reset();
    this.body.setVisible(true);
    this.hud.reset();
    this.hud.setProgress(0, this.checkpoints.count + 1);
    this.hud.show();
    this.menu.hide();
    this.enterPlaying();
  }

  pause(): void {
    if (!this.state.pause()) return;
    this.input.setActive(false);
    this.audio.suspend();
    this.menu.showPause();
    this.input.exitLock();
    this.needsRender = true;
  }

  resume(): void {
    if (!this.state.resume()) return;
    this.menu.hide();
    this.enterPlaying();
  }

  quitToMenu(): void {
    this.state.toMenu();
    this.replayFrames = null;
    this.input.setActive(false);
    this.input.exitLock();
    this.audio.suspend();
    this.hud.hide();
    this.body.setVisible(false);
    // Drops the speed FOV and every camera effect of the run before the menu fly-over takes over.
    this.view.snap();
    this.checkpoints.reset();
    this.level.setActiveCheckpoint(-1);
    this.menu.showMain();
  }

  /** Puts the player back at the latest checkpoint. The run timer keeps going. */
  respawnAtCheckpoint(): void {
    const point = this.checkpoints.respawn;
    this.respawnRequested = false;
    this.player.respawn(point.position, point.yaw);
    this.view.snap();
    this.body.reset();
    this.audio.respawn();
    this.hud.flashRespawn();
    this.needsRender = true;
  }

  /** Debug helper: index -1 is the spawn. Later checkpoints activate as the player lands in them. */
  teleportToCheckpoint(index: number): void {
    const list = this.data.checkpoints;
    const i = Math.max(-1, Math.min(list.length - 1, Math.floor(index)));
    const point = i < 0 ? this.data.spawn : list[i];
    this.player.respawn(point.position, point.yaw);
    this.view.snap();
    this.body.reset();
    this.needsRender = true;
  }

  private enterPlaying(): void {
    this.audio.resume();
    // Pausing silenced the slide / wall-run loops; the move itself carries on, so they must too.
    const moveState = this.player.snapshot.state;
    if (moveState === 'slide') this.audio.startSlide();
    else if (moveState === 'wallrun') this.audio.startWallRun();
    this.input.clear();
    this.input.setActive(true);
    this.input.consumeLook();
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.unlockedTime = 0;
    this.lockRetries = LOCK_RETRIES;
    // Called inside the click / key handler of the menu button, so this is a user gesture.
    // The game does not wait for the result: without a lock it runs on keyboard + drag-look.
    this.requestLock();
  }

  private requestLock(): void {
    this.lastLockRequest = performance.now();
    this.input.requestLock();
  }

  /**
   * Browsers refuse a pointer lock for a moment after the player left one with Esc, which is
   * exactly the pause-then-resume path. Any later gameplay key press is a user gesture too,
   * so the lock is simply asked for again (a few times, not on every key forever).
   */
  private retryLock(): void {
    if (this.state.phase !== 'playing' || this.input.isLocked || !this.input.canLock) return;
    if (this.lockRetries <= 0 || performance.now() - this.lastLockRequest < LOCK_RETRY_INTERVAL_MS) return;
    this.lockRetries--;
    this.requestLock();
  }

  private finishRun(): void {
    const time = this.state.finish();
    if (time === null) return;
    this.input.setActive(false);
    const result = this.settings.submitTime(time);
    this.audio.finish();
    this.audio.suspend();
    this.hud.setTime(time);
    this.hud.hide();
    this.input.exitLock();
    this.menu.showFinish({ time, best: result.best, isNewBest: result.isNewBest });
    this.needsRender = true;
  }

  private onCheckpoint(checkpoint: CheckpointDef): void {
    const index = this.checkpoints.currentIndex;
    this.state.reachCheckpoint(index);
    this.level.setActiveCheckpoint(index);
    this.hud.showCheckpoint(checkpoint.name, this.state.timerStarted ? this.state.time : null);
    this.hud.setProgress(index + 1, this.checkpoints.count + 1);
    this.audio.checkpoint();
  }

  private applySettings(settings: GameSettings): void {
    this.lookSensitivity = BASE_LOOK_SENSITIVITY * settings.mouseSensitivity;
    this.view.reduceMotion = settings.reduceMotion;
    this.body.reduceMotion = settings.reduceMotion;
    this.audio.setVolume(settings.volume);
  }

  /* ------------------------------------------------------------------ */
  /* DOM events                                                          */
  /* ------------------------------------------------------------------ */

  private handleLockChange(locked: boolean): void {
    if (locked) {
      this.hadLock = true;
      this.unlockedTime = 0;
      // Granted late, after the run was already paused / left: do not capture the mouse under a menu.
      if (this.state.phase !== 'playing') this.input.exitLock();
      return;
    }
    const wasLocked = this.hadLock;
    this.hadLock = false;
    // Esc while locked makes the browser drop the lock: that is the pause key. A refused
    // request (never locked) must not pause - the run simply continues without the lock.
    if (wasLocked && this.state.phase === 'playing') this.pause();
  }

  private readonly handleCanvasClick = (): void => {
    if (this.state.phase === 'playing' && !this.input.isLocked) this.requestLock();
  };

  /** Focus left the window (alt-tab, address bar): the keys are gone, so stop the clock too. */
  private readonly handleWindowBlur = (): void => {
    if (this.state.phase === 'playing') this.pause();
  };

  /**
   * Ctrl is a slide key and Ctrl+W closes the tab, which no page can prevent. With a run in
   * progress the browser is at least made to ask before it closes or leaves the page.
   */
  private readonly handleBeforeUnload = (event: BeforeUnloadEvent): void => {
    const phase = this.state.phase;
    if (phase !== 'playing' && phase !== 'paused') return;
    event.preventDefault();
    event.returnValue = '';
  };

  private readonly handleVisibility = (): void => {
    if (document.hidden && this.state.phase === 'playing') this.pause();
  };

  private readonly handleResize = (): void => {
    const width = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    // The stylesheet sizes the canvas element; only the drawing buffer is resized here.
    this.renderer.setSize(width, height, false);
    this.view.setAspect(width / height);
    this.needsRender = true;
  };

  /* ------------------------------------------------------------------ */
  /* Main loop                                                           */
  /* ------------------------------------------------------------------ */

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.frame);

    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!(dt > 0)) dt = 0;
    else if (dt > MAX_FRAME_DT) dt = MAX_FRAME_DT;
    this.elapsed += dt;

    const phase = this.state.phase;
    if (phase === 'playing') {
      this.updatePlaying(dt);
      this.render(dt);
    } else if (phase === 'menu') {
      this.updateMenuCamera(dt);
      this.render(dt);
    } else if (this.needsRender) {
      // Paused / finished: the world is frozen, so the last frame is simply left on screen.
      this.render(0);
    }
    if (this.debugPanel) this.updateDebug(dt);
  };

  private updatePlaying(dt: number): void {
    const snapshot = this.player.snapshot;

    // Mouse look once per frame, before the steps, for the lowest latency.
    // Mouse right (+x) turns right (yaw decreases); mouse up (-y) looks up (pitch increases).
    const look = this.input.consumeLook();
    if (look.x !== 0 || look.y !== 0) {
      this.player.addLook(-look.x * this.lookSensitivity, -look.y * this.lookSensitivity);
    }

    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
      this.accumulator -= FIXED_DT;
      steps++;
      if (!this.fixedStep()) break;
    }
    // Still behind after the step budget: drop the backlog, keep only the sub-step fraction.
    if (this.accumulator >= FIXED_DT) this.accumulator %= FIXED_DT;

    if (this.state.phase !== 'playing') {
      // Finished (or paused) during this frame: freeze the view exactly where the step left it.
      this.accumulator = 0;
      this.view.update(0, 1);
      return;
    }

    this.view.update(dt, this.accumulator / FIXED_DT);
    this.body.update(dt, snapshot, this.view);
    this.environment.update(this.view.feet, dt, snapshot.yaw);
    this.level.update(dt, this.elapsed);

    this.hud.setTime(this.state.time);
    this.hud.update(snapshot);
    // Without the lock the mouse does not turn the view: say so, ahead of the level's own
    // hints at first (later they take turns, in case this browser never grants the lock).
    const unlocked = !this.input.isLocked && this.input.canLock && this.replayFrames === null;
    if (unlocked) this.unlockedTime += dt;
    const hint = this.checkpoints.activeHint(snapshot.position);
    if (unlocked && (!hint || this.unlockedTime < UNLOCKED_HINT_PRIORITY_TIME)) this.hud.setHint(UNLOCKED_HINT);
    else this.hud.setHint(hint ? hint.text : null);
    this.audio.setSpeed(snapshot.speed);
  }

  /** One 1/120 s simulation step. Returns false when the run ended and stepping must stop. */
  private fixedStep(): boolean {
    const input = this.replayFrames ? this.sampleReplay(this.replayFrames) : this.input.sample();
    if (
      !this.state.timerStarted &&
      (input.moveX !== 0 || input.moveZ !== 0 || input.jumpPressed || input.slidePressed || input.interactPressed)
    ) {
      this.state.startTimer();
    }

    if (this.respawnRequested) this.respawnAtCheckpoint();

    this.player.step(FIXED_DT, input);
    this.view.postStep();
    this.state.tick(FIXED_DT);

    const feet = this.player.snapshot.position;
    if (this.checkpoints.isBelowKillPlane(feet)) {
      this.respawnAtCheckpoint();
      return true;
    }
    const reached = this.checkpoints.update(feet);
    if (reached) this.onCheckpoint(reached);
    if (this.checkpoints.isInFinish(feet)) {
      this.finishRun();
      return false;
    }
    return true;
  }

  /** Next recorded step of a debug replay; the keyboard takes over again when it runs out. */
  private sampleReplay(frames: readonly ReplayFrame[]): InputState {
    const frame = frames[this.replayIndex++];
    if (this.replayIndex >= frames.length) this.replayFrames = null;
    const bits = frame[2];
    const s = this.replayInput;
    s.moveX = frame[0];
    s.moveZ = frame[1];
    s.sprint = (bits & REPLAY_BUTTONS.sprint) !== 0;
    s.jumpHeld = (bits & REPLAY_BUTTONS.jumpHeld) !== 0;
    s.jumpPressed = (bits & REPLAY_BUTTONS.jumpPressed) !== 0;
    s.slideHeld = (bits & REPLAY_BUTTONS.slideHeld) !== 0;
    s.slidePressed = (bits & REPLAY_BUTTONS.slidePressed) !== 0;
    s.interactPressed = (bits & REPLAY_BUTTONS.interactPressed) !== 0;
    this.player.setLook(frame[3], 0);
    return s;
  }

  private updateMenuCamera(dt: number): void {
    const pose = menuCameraPose(this.elapsed, this.data.spawn.position, this.menuPose);
    const camera = this.view.camera;
    camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    // Shadows are centred on the part of the roof the camera is looking at.
    this.menuFocus.x = pose.position[0];
    this.menuFocus.y = this.data.spawn.position[1];
    this.menuFocus.z = pose.position[2] - 16;
    this.environment.update(this.menuFocus, dt);
    this.level.update(dt, this.elapsed);
  }

  private render(_dt: number): void {
    this.needsRender = false;
    this.renderer.render(this.scene, this.view.camera);
  }

  /* ------------------------------------------------------------------ */
  /* Debug (only with ?debug=1)                                          */
  /* ------------------------------------------------------------------ */

  private installDebug(uiRoot: HTMLElement): void {
    const game = this;
    const hook: DebugHook = {
      game,
      get snapshot(): PlayerSnapshot {
        return game.player.snapshot;
      },
      get state(): GamePhase {
        return game.state.phase;
      },
      teleportToCheckpoint: (index: number) => game.teleportToCheckpoint(index),
      replay: (frames: readonly ReplayFrame[]) => {
        game.startRun();
        game.replayIndex = 0;
        game.replayFrames = frames.length > 0 ? frames : null;
      },
      get replayIndex(): number {
        return game.replayFrames ? game.replayIndex : -1;
      },
    };
    (window as unknown as { __rf?: DebugHook }).__rf = hook;

    const panel = document.createElement('div');
    panel.hidden = true;
    panel.style.cssText =
      'position:absolute;left:12px;bottom:12px;padding:6px 10px;white-space:pre;pointer-events:none;' +
      'font:12px/1.45 ui-monospace,Consolas,monospace;color:#f6f2ea;background:rgba(20,24,28,0.72);' +
      'border-radius:4px;z-index:50;text-transform:none;';
    uiRoot.appendChild(panel);
    this.debugPanel = panel;
    window.addEventListener('keydown', this.handleDebugKey);
  }

  private readonly handleDebugKey = (event: KeyboardEvent): void => {
    if (event.code !== 'F3' || !this.debugPanel) return;
    event.preventDefault();
    if (!event.repeat) this.debugPanel.hidden = !this.debugPanel.hidden;
  };

  private updateDebug(dt: number): void {
    const panel = this.debugPanel;
    if (!panel) return;
    if (dt > 0) this.debugFps += (1 / dt - this.debugFps) * 0.08;
    if (panel.hidden) return;
    this.debugTextTimer -= dt;
    if (this.debugTextTimer > 0) return;
    this.debugTextTimer = 0.1;
    const s = this.player.snapshot;
    const info = this.renderer.info.render;
    panel.textContent =
      `${this.debugFps.toFixed(0)} fps   ${info.calls} calls   ${info.triangles} tris\n` +
      `pos ${s.position.x.toFixed(2)} ${s.position.y.toFixed(2)} ${s.position.z.toFixed(2)}\n` +
      `yaw ${s.yaw.toFixed(2)}  pitch ${s.pitch.toFixed(2)}  speed ${s.speed.toFixed(1)}\n` +
      `${this.state.phase} / ${s.state}  cp ${this.checkpoints.currentIndex}  t ${this.state.time.toFixed(2)}` +
      `  lock ${this.input.isLocked ? 'yes' : 'no'}`;
  }

  /* ------------------------------------------------------------------ */
  /* Teardown                                                            */
  /* ------------------------------------------------------------------ */

  /** Stops the loop, removes every listener and releases GPU and audio resources. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    cancelAnimationFrame(this.rafId);

    this.canvas.removeEventListener('click', this.handleCanvasClick);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    window.removeEventListener('keydown', this.handleDebugKey);
    if (this.debugPanel) {
      this.debugPanel.remove();
      this.debugPanel = null;
      delete (window as unknown as { __rf?: DebugHook }).__rf;
    }

    this.input.exitLock();
    this.input.onRestart = null;
    this.input.onEscape = null;
    this.input.onLockChange = null;
    this.input.onGameKey = null;
    this.input.dispose();
    this.unsubscribeSettings();
    this.menu.dispose();
    this.hud.dispose();
    this.audio.dispose();

    this.body.dispose();
    this.view.dispose();
    this.level.dispose();
    this.city.dispose();
    this.environment.dispose();
    this.materials.dispose();
    this.scene.fog = null;
    this.scene.clear();
    this.renderer.renderLists.dispose();
    this.renderer.dispose();
  }
}
