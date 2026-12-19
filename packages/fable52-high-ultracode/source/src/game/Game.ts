/**
 * The game: owns every module and runs the main loop.
 *
 *   Input ──> fixed-step simulation (PlayerController + CheckpointSystem)
 *                   │ events                       │ snapshot
 *                   v                              v
 *        camera / body / audio feedback     rendering with interpolation
 *
 * The simulation always advances in FIXED_DT steps taken from an accumulator;
 * rendering happens once per display frame and interpolates between the last
 * two steps, so movement is identical at every frame rate. Mouse look is the
 * one thing that is NOT quantised to steps: the newest look direction is
 * written into the snapshot right before every rendered frame.
 *
 * Phases (see GameState): menu (cinematic camera behind the main menu),
 * playing, paused (frozen view behind the pause menu) and finished.
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FIXED_DT, MAX_STEPS_PER_FRAME } from '../core/constants';
import type {
  CheckpointDef,
  GamePhase,
  InputFrame,
  LevelLayout,
  PlayerSnapshot,
  Settings,
  SpawnPoint,
} from '../core/types';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { TUNING } from '../player/Tuning';
import { GameRenderer } from '../render/Renderer';
import type { FrameStats } from '../render/Renderer';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { CheckpointSystem } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { buildLevelLayout } from '../world/LevelLayout';
import { GameState } from './GameState';
import { Input, createInputFrame, hasMovementInput } from './Input';
import { SettingsStore } from './Settings';

// ---------------------------------------------------------------------------
// Tuning of the loop and the presentation (not of the movement: see Tuning.ts)
// ---------------------------------------------------------------------------

/** A rendered frame never feeds more than this much time into the simulation. */
const MAX_FRAME_DT = MAX_STEPS_PER_FRAME * FIXED_DT;
/** After the finish line the runner keeps simulating (without input) for this long, so the view eases to a stop. */
const FINISH_COAST_TIME = 1.1;
/** The finish screen appears this long after the line was crossed (lets the finish flash and the first notes land). */
const FINISH_SCREEN_DELAY = 0.55;
/** A pointer-lock request that got no answer after this long counts as refused (ms). */
const POINTER_LOCK_TIMEOUT_MS = 1500;
/** The speed at which the HUD speed bar is full. */
const SPEED_BAR_MAX = TUNING.slideMaxSpeed;

/** Framing of the main-menu camera, relative to the level start (meters). */
const MENU_CAMERA = {
  fov: 52,
  /** How far to the west of the start line, above the start roof and behind the spawn the camera floats. */
  side: 25,
  height: 15,
  back: 27,
  /** The camera looks at a point this far along the route. */
  lookAhead: 70,
  /** Where the look-at point sits on screen, as a fraction of the width (0.5 = centre). */
  screenFocusX: 0.7,
} as const;

/**
 * Shown once, the first time Ctrl is used to slide: with W held, Ctrl is the browser's
 * close-tab shortcut, which a page cannot block (see onBeforeUnload).
 */
const CTRL_SLIDE_TIP = '[C] slides too - [CTRL] + [W] closes the browser tab';
const CTRL_SLIDE_TIP_TIME = 6;

/**
 * Level hints that teach the slide name the C key first, for the same reason.
 * The Ctrl key keeps working and stays listed in the controls.
 */
function preferSafeSlideKey(hint: string): string {
  if (hint.includes('[C]')) return hint.replace('[CTRL] or [C]', '[C] or [CTRL]');
  return hint.replace('[CTRL]', '[C]');
}

const NOTICE_LOCK_REFUSED = 'The browser did not release the mouse yet. Wait a moment, then click again.';
const NOTICE_LOCK_UNSUPPORTED = 'This browser cannot capture the mouse, which the game needs for looking around.';

/** What should happen once the pointer lock has been granted. */
type PlayAction = 'start' | 'resume' | 'checkpoint';

// ---------------------------------------------------------------------------
// System message (WebGL problems). Shared with main.ts.
// ---------------------------------------------------------------------------

const SYSTEM_MESSAGE_ID = 'system-message';

/**
 * Shows a centred card over everything (used when WebGL is unavailable or the
 * graphics context was lost). Styled inline so it works even when the
 * stylesheet or the menu could not be created.
 */
export function showSystemMessage(title: string, text: string, action?: { label: string; run: () => void }): void {
  hideSystemMessage();
  const overlay = document.createElement('div');
  overlay.id = SYSTEM_MESSAGE_ID;
  overlay.setAttribute('role', 'alert');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;' +
    'background:rgba(244,246,248,0.82);font-family:Bahnschrift,"DIN Alternate","Helvetica Neue","Segoe UI",Arial,sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'max-width:34rem;margin:1.5rem;padding:2rem 2.4rem;background:#ffffff;color:#14171c;' +
    'border-left:0.4rem solid #e5231b;box-shadow:0 1.2rem 3.5rem rgba(18,42,78,0.25);';

  const heading = document.createElement('h2');
  heading.textContent = title;
  heading.style.cssText = 'margin:0 0 0.7rem;font-size:1.5rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;';

  const body = document.createElement('p');
  body.textContent = text;
  body.style.cssText = 'margin:0;font-size:1rem;line-height:1.5;color:#2a2f36;';

  card.append(heading, body);
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.style.cssText =
      'margin-top:1.4rem;padding:0.7rem 1.6rem;border:0;background:#e5231b;color:#ffffff;cursor:pointer;' +
      'font:600 0.95rem/1 inherit;letter-spacing:0.14em;text-transform:uppercase;';
    button.addEventListener('click', action.run);
    card.append(button);
  }
  overlay.append(card);
  document.body.append(overlay);
}

export function hideSystemMessage(): void {
  document.getElementById(SYSTEM_MESSAGE_ID)?.remove();
}

// ---------------------------------------------------------------------------
// Debug / test handle
// ---------------------------------------------------------------------------

export interface DebugState {
  phase: GamePhase;
  /** Run clock in milliseconds. */
  timeMs: number;
  /** Index of the active checkpoint. */
  checkpoint: number;
  finished: boolean;
  /** Respawns in this run (falls and manual restarts). */
  falls: number;
  /** Plain-object copy of the player snapshot. */
  player: PlayerSnapshot;
}

/**
 * Small handle for headless checks (`window.__rf.debug`). It drives the same
 * code paths as real play and changes nothing unless it is called.
 */
export interface DebugApi {
  /** Exactly what the Start Game button does (including the pointer-lock request). */
  start(): void;
  phase(): GamePhase;
  state(): DebugState;
  /** Respawns the player at an arbitrary place. */
  teleport(x: number, y: number, z: number, yaw: number, pitch?: number): void;
  /** Activates that checkpoint and respawns the player at it. */
  teleportCheckpoint(index: number): void;
  /**
   * Synchronously runs fixed steps with the given held input, using the same
   * per-step logic as the real loop. Yaw / pitch default to the current look.
   * `*Pressed` fields apply to the first step only. Only runs while playing.
   */
  simulate(seconds: number, input?: Partial<InputFrame>): DebugState;
  /** Overrides the real input in the normal real-time loop (null = back to keyboard and mouse). */
  setInput(held: Partial<InputFrame> | null): void;
  /** Renders one frame now. */
  render(): void;
}

declare global {
  interface Window {
    __rf?: { game: Game; debug: DebugApi };
  }
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function copySnapshot(snap: PlayerSnapshot): PlayerSnapshot {
  return {
    ...snap,
    position: { ...snap.position },
    prevPosition: { ...snap.prevPosition },
    velocity: { ...snap.velocity },
    wallNormal: { ...snap.wallNormal },
  };
}

function resetInputFrame(frame: InputFrame, yaw: number, pitch: number): void {
  frame.moveX = 0;
  frame.moveZ = 0;
  frame.sprint = false;
  frame.jumpHeld = false;
  frame.jumpPressed = false;
  frame.slideHeld = false;
  frame.slidePressed = false;
  frame.interactPressed = false;
  frame.yaw = yaw;
  frame.pitch = pitch;
}

export class Game {
  readonly debug: DebugApi;

  private readonly canvas: HTMLCanvasElement;
  private readonly settings: SettingsStore;
  private readonly state = new GameState();

  // World
  private readonly layout: LevelLayout;
  private readonly renderer: GameRenderer;
  private readonly level: Level;
  private readonly city: CityGenerator;
  private readonly world: CollisionWorld;
  private readonly checkpoints: CheckpointSystem;

  // Player
  private readonly player: PlayerController;
  private readonly fpCamera: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly input: Input;

  // Presentation
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio: AudioManager;
  private readonly menuCamera: THREE.PerspectiveCamera;
  private readonly menuCameraTarget = new THREE.Vector3();

  // Loop
  private frameRequest = 0;
  private lastFrameTime: number | null = null;
  /** Simulation time not yet turned into fixed steps (seconds, always below FIXED_DT after a frame). */
  private accumulator = 0;
  /** Seconds of world animation (fans, beacons, the menu camera). Stops while paused. */
  private worldTime = 0;
  private readonly stepInput: InputFrame = createInputFrame();
  private readonly rayOrigin = { x: 0, y: 0, z: 0 };
  private readonly rayDirection = { x: 0, y: 0, z: 0 };

  // Run bookkeeping
  private currentHint: string | null = null;
  /** The level's hint text as authored, and the same text as it is shown (see preferSafeSlideKey). */
  private rawHint: string | null = null;
  private ctrlTipShown = false;
  /** Seconds the Ctrl tip stays in the hint line. */
  private ctrlTipLeft = 0;
  private restartQueued = false;
  private finishCoastLeft = 0;
  private finishScreenDelay = 0;
  private finishScreenShown = false;

  // Pointer lock
  private pendingPlay: PlayAction | null = null;
  private pendingPlaySince = 0;
  /** Bumped for every lock request, so the answer to an older request can be told apart. */
  private lockRequestId = 0;
  /** True once requestPointerLock has returned a promise (failures then arrive there, not as events). */
  private lockAnswersWithPromise = false;

  private contextLost = false;
  private disposed = false;
  private debugHeld: Partial<InputFrame> | null = null;
  private readonly unsubscribers: Array<() => void> = [];

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement, menuRoot: HTMLElement) {
    this.canvas = canvas;
    this.settings = new SettingsStore();

    // --- World ---------------------------------------------------------------
    this.renderer = new GameRenderer(canvas);
    this.layout = buildLevelLayout();
    this.level = new Level(this.layout, this.renderer.materials);
    this.renderer.scene.add(this.level.group);
    this.city = CityGenerator.forLayout(this.layout, this.renderer.materials);
    this.renderer.scene.add(this.city.group);
    this.world = new CollisionWorld(this.layout.boxes);
    this.checkpoints = new CheckpointSystem(this.layout);

    // --- Player ----------------------------------------------------------------
    this.player = new PlayerController(this.world);
    this.fpCamera = new FirstPersonCamera();
    this.body = new PlayerBody();
    this.renderer.scene.add(this.body.root);
    this.input = new Input(canvas, {
      onPause: () => this.pause(),
      onRestart: () => {
        this.restartQueued = true;
      },
      onCtrlSlide: () => {
        if (this.ctrlTipShown) return;
        this.ctrlTipShown = true;
        this.ctrlTipLeft = CTRL_SLIDE_TIP_TIME;
      },
    });

    // --- Presentation ------------------------------------------------------------
    this.hud = new HUD(hudRoot);
    this.audio = new AudioManager();
    this.menu = new Menu(menuRoot, this.settings, {
      onStart: () => this.handleStart(),
      onResume: () => this.requestPlay('resume'),
      onRestartCheckpoint: () => this.requestPlay('checkpoint'),
      onRestartRun: () => this.requestPlay('start'),
      onQuitToMenu: () => this.quitToMenu(),
      onUiSound: (kind) => {
        // A click is a user gesture, so sound can be switched on from it; hovering is not.
        if (kind === 'click') this.audio.unlock();
        this.audio.playUi(kind);
      },
    });
    this.menuCamera = new THREE.PerspectiveCamera(MENU_CAMERA.fov, 16 / 9, 0.5, 3000);

    this.applySettings(this.settings.get());
    this.unsubscribers.push(this.settings.subscribe((settings) => this.applySettings(settings)));
    this.audio.setPaused(true);

    // --- Events ------------------------------------------------------------------
    this.listen(window, 'resize', this.onResize);
    this.listen(window, 'blur', this.onWindowBlur);
    this.listen(window, 'beforeunload', this.onBeforeUnload);
    this.listen(document, 'visibilitychange', this.onVisibilityChange);
    this.listen(document, 'pointerlockchange', this.onPointerLockChange);
    this.listen(document, 'pointerlockerror', this.onPointerLockError);
    this.listen(canvas, 'webglcontextlost', this.onContextLost);
    this.listen(canvas, 'webglcontextrestored', this.onContextRestored);

    // --- Initial state -------------------------------------------------------------
    this.onResize();
    this.resetRun();
    this.body.root.visible = false;
    this.hud.setVisible(false);
    this.menu.showMain();
    this.updateMenuCamera();

    // Compile every shader up front (the runner's body too), so neither the
    // first menu frame nor the first frame of the run hitches.
    this.body.root.visible = true;
    this.renderer.precompile(this.menuCamera);
    this.body.root.visible = false;

    this.debug = this.createDebugApi();
    window.__rf = { game: this, debug: this.debug };

    this.frameRequest = requestAnimationFrame(this.onFrame);
  }

  /** Draw calls and triangles of the last rendered frame (all passes). */
  getFrameStats(): FrameStats {
    return this.renderer.getFrameStats();
  }

  /** Stops the loop, removes every listener and frees all GPU / audio resources. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameRequest);
    for (const unsubscribe of this.unsubscribers) unsubscribe();
    this.unsubscribers.length = 0;
    this.pendingPlay = null;
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();

    this.input.dispose();
    this.menu.hide();
    this.menu.dispose();
    this.hud.setVisible(false);
    this.audio.dispose();
    this.body.dispose();
    this.level.dispose();
    this.city.dispose();
    // Browsers only allow a handful of live WebGL contexts: give this one back right away
    // instead of waiting for the garbage collector (matters when hot reloading many times).
    const webgl = this.renderer.renderer;
    this.renderer.dispose();
    webgl.forceContextLoss();
    hideSystemMessage();
    if (window.__rf?.game === this) delete window.__rf;
  }

  // ---------------------------------------------------------------------------
  // Main loop
  // ---------------------------------------------------------------------------

  private readonly onFrame = (now: number): void => {
    if (this.disposed) return;
    this.frameRequest = requestAnimationFrame(this.onFrame);

    // The first frame, and the first one after a long gap (hidden tab, a
    // breakpoint, a stalled GPU), must not turn into a burst of simulation:
    // the delta is clamped, so the worst case is one slightly slow frame.
    const elapsed = this.lastFrameTime === null ? 0 : (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = clamp(Number.isFinite(elapsed) ? elapsed : 0, 0, MAX_FRAME_DT);

    if (this.pendingPlay !== null && performance.now() - this.pendingPlaySince > POINTER_LOCK_TIMEOUT_MS) {
      this.failPendingPlay(NOTICE_LOCK_REFUSED);
    }
    if (this.contextLost) return;

    switch (this.state.phase) {
      case 'menu':
        this.worldTime += dt;
        this.updateMenuCamera();
        this.level.update(dt, this.worldTime, this.menuCameraTarget);
        this.renderer.updateShadowFocus(this.menuCameraTarget);
        this.renderer.render(this.menuCamera, dt);
        break;

      case 'playing':
        this.worldTime += dt;
        this.runSimulation(dt);
        // The simulation may have paused or finished the run; the view is drawn either way.
        this.renderPlayerView(dt, this.accumulator / FIXED_DT);
        break;

      case 'paused':
        // Frozen: the camera is left exactly where the last played frame put it.
        this.renderer.render(this.fpCamera.camera, 0);
        break;

      case 'finished':
        this.worldTime += dt;
        this.runFinishCoast(dt);
        this.renderPlayerView(dt, this.finishCoastLeft > 0 ? this.accumulator / FIXED_DT : 1);
        if (!this.finishScreenShown) {
          this.finishScreenDelay -= dt;
          if (this.finishScreenDelay <= 0) this.showFinishScreen();
        }
        break;
    }
  };

  /** Turns the frame time into fixed steps, fed with the real keyboard / mouse input. */
  private runSimulation(dt: number): void {
    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME && this.state.phase === 'playing') {
      const frame = this.input.sample(this.stepInput);
      this.applyDebugInput(frame);
      this.stepSimulation(frame);
      this.accumulator -= FIXED_DT;
      steps++;
    }
    // The finish line was crossed part-way through the frame: the rest of the frame belongs to the
    // coast that follows, so the view advances by a whole frame there too.
    if (this.state.phase === 'finished') this.runFinishCoast(0);
    // Otherwise only possible after a clamped frame or a pause: whole steps that could not be run
    // are dropped, never queued.
    if (this.accumulator >= FIXED_DT) this.accumulator %= FIXED_DT;
  }

  /**
   * ONE fixed simulation step: player, events, checkpoints. Used by the real
   * loop and by `debug.simulate`, so both behave identically.
   */
  private stepSimulation(frame: InputFrame): void {
    const snap = this.player.snapshot;

    if (this.restartQueued) {
      // R: back to the latest checkpoint. The clock keeps running.
      this.restartQueued = false;
      this.state.recordFall();
      this.respawnAtCheckpoint(true);
      resetInputFrame(frame, this.input.yaw, this.input.pitch);
    }

    // The clock starts with the first step that carries movement input.
    if (this.state.clock === 'armed' && hasMovementInput(frame)) this.state.startClock();

    this.player.step(FIXED_DT, frame);
    this.state.tickStep();
    this.dispatchPlayerEvents(true);

    const update = this.checkpoints.update(snap.position, snap.height);
    if (update.fell) {
      this.state.recordFall();
      this.respawnAtCheckpoint(true);
      return;
    }
    if (update.reached) this.onCheckpointReached(update.reached);
    this.setLevelHint(update.hint);
    if (update.finished) this.onFinish();
  }

  private setLevelHint(hint: string | null): void {
    if (hint === this.rawHint) return;
    this.rawHint = hint;
    this.currentHint = hint === null ? null : preferSafeSlideKey(hint);
  }

  /** Hands the controller's events of the last step to everything that reacts to them. */
  private dispatchPlayerEvents(audible: boolean): void {
    const snap = this.player.snapshot;
    for (const event of this.player.drainEvents()) {
      this.fpCamera.handleEvent(event, snap);
      this.body.handleEvent(event, snap);
      if (event.type === 'vaultStart') this.plantVaultHand();
      // A silent respawn (start of a run, teleport) still forwards everything else, so sound loops are released.
      if (audible || event.type !== 'respawn') this.audio.handlePlayerEvent(event, snap);
    }
  }

  /**
   * A vault has just started: finds the top of the obstacle and tells the body where the
   * supporting hand goes - on the top surface, a hand's length in from the near edge and a
   * little to the left of the runner's line.
   */
  private plantVaultHand(): void {
    const snap = this.player.snapshot;
    // The first step of the vault has been taken already: prevPosition is where it started,
    // and the velocity is the motion along its path.
    const start = snap.prevPosition;
    let dirX = snap.velocity.x;
    let dirZ = snap.velocity.z;
    const length = Math.hypot(dirX, dirZ);
    if (length > 1e-6) {
      dirX /= length;
      dirZ /= length;
    } else {
      dirX = -Math.sin(snap.yaw);
      dirZ = -Math.cos(snap.yaw);
    }

    const topY = start.y + snap.actionHeight;
    this.rayOrigin.x = start.x;
    this.rayOrigin.y = topY - 0.05;
    this.rayOrigin.z = start.z;
    this.rayDirection.x = dirX;
    this.rayDirection.y = 0;
    this.rayDirection.z = dirZ;
    const hit = this.world.raycast(this.rayOrigin, this.rayDirection, TUNING.radius + TUNING.vaultReach + 0.6);
    if (hit === null) return;

    const box = hit.collider;
    const inset = 0.06;
    // 0.14 m past the near edge, 0.18 m to the left of the line (left = (dirZ, -dirX)), kept on the top face.
    const x = hit.point.x + dirX * 0.14 + dirZ * 0.18;
    const z = hit.point.z + dirZ * 0.14 - dirX * 0.18;
    this.rayOrigin.x = box.maxX - box.minX > 2 * inset ? clamp(x, box.minX + inset, box.maxX - inset) : (box.minX + box.maxX) / 2;
    this.rayOrigin.y = Math.abs(box.maxY - topY) < 0.25 ? box.maxY : topY;
    this.rayOrigin.z = box.maxZ - box.minZ > 2 * inset ? clamp(z, box.minZ + inset, box.maxZ - inset) : (box.minZ + box.maxZ) / 2;
    this.body.setVaultPlant(this.rayOrigin, dirX, dirZ);
  }

  /** After the finish line: a short stretch of simulation without input, so the runner eases to a stop. */
  private runFinishCoast(dt: number): void {
    if (this.finishCoastLeft <= 0) return;
    this.finishCoastLeft -= dt;
    this.accumulator += dt;
    const snap = this.player.snapshot;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
      resetInputFrame(this.stepInput, this.input.yaw, this.input.pitch);
      this.player.step(FIXED_DT, this.stepInput);
      this.dispatchPlayerEvents(true);
      this.accumulator -= FIXED_DT;
      steps++;
      // Nobody respawns after the finish: a runner sliding off the roof simply freezes.
      if (snap.position.y < this.checkpoints.killHeight) this.finishCoastLeft = 0;
    }
    if (this.accumulator >= FIXED_DT) this.accumulator %= FIXED_DT;
    if (this.finishCoastLeft <= 0) this.accumulator = 0;
  }

  /** Camera, body, sound layers, HUD and the frame itself for the first-person view. */
  private renderPlayerView(dt: number, alpha: number): void {
    const snap = this.player.snapshot;
    if (this.state.phase === 'playing') {
      // Newest look direction, straight from the mouse: the view never waits for a simulation step.
      snap.yaw = this.input.yaw;
      snap.pitch = this.input.pitch;
    }
    if (this.ctrlTipLeft > 0) this.ctrlTipLeft -= dt;
    this.fpCamera.update(dt, snap, alpha);
    this.body.update(dt, snap, this.fpCamera.camera);
    this.audio.update(dt, snap);

    const camera = this.fpCamera.camera;
    this.level.update(dt, this.worldTime, camera.position);
    this.renderer.updateShadowFocus(camera.position);
    this.updateHud();
    this.renderer.render(camera, dt);
  }

  private updateHud(): void {
    const snap = this.player.snapshot;
    const playing = this.state.phase === 'playing';
    this.hud.setTimer(this.state.lastResult?.timeMs ?? this.state.timeMs);
    this.hud.setSpeed(snap.speed, SPEED_BAR_MAX);
    this.hud.setProgress(this.checkpoints.activeIndex, this.layout.checkpoints.length);
    this.hud.setHint(playing ? (this.ctrlTipLeft > 0 ? CTRL_SLIDE_TIP : this.currentHint) : null);
    this.hud.setActionPrompt(playing && snap.canVault ? this.interactPromptText() : null);
  }

  /**
   * `snapshot.canVault` is raised both for a vault and for a ledge that E
   * would climb. Something solid at chest height right ahead means it is too
   * tall to vault, so the prompt says "Climb".
   */
  private interactPromptText(): string {
    const snap = this.player.snapshot;
    this.rayOrigin.x = snap.position.x;
    this.rayOrigin.y = snap.position.y + TUNING.vaultMaxHeight + 0.1;
    this.rayOrigin.z = snap.position.z;
    this.rayDirection.x = -Math.sin(snap.yaw);
    this.rayDirection.y = 0;
    this.rayDirection.z = -Math.cos(snap.yaw);
    const reach = TUNING.radius + TUNING.vaultReach + 0.3;
    return this.world.raycast(this.rayOrigin, this.rayDirection, reach) ? '[E] Climb' : '[E] Vault';
  }

  // ---------------------------------------------------------------------------
  // Menu backdrop
  // ---------------------------------------------------------------------------

  /**
   * Slow glide beside and above the start roof, looking north along the route
   * at the skyline. The projection is shifted sideways (see onResize), so the
   * point the camera looks at sits in the right part of the picture, clear of
   * the menu sheet on the left.
   */
  private updateMenuCamera(): void {
    const start = this.layout.checkpoints[0]!.spawn.position;
    const t = this.worldTime;
    // Two slow, unrelated periods: the move never visibly repeats.
    const sway = Math.sin(t * 0.085);
    const drift = Math.sin(t * 0.052 + 1.3);

    this.menuCamera.position.set(
      start[0] - MENU_CAMERA.side + sway * 8,
      start[1] + MENU_CAMERA.height + drift * 2.5,
      start[2] + MENU_CAMERA.back - drift * 5,
    );
    this.menuCameraTarget.set(start[0] + 5 - sway * 4, start[1] - 3, start[2] - MENU_CAMERA.lookAhead);
    this.menuCamera.lookAt(this.menuCameraTarget);
  }

  // ---------------------------------------------------------------------------
  // Run flow
  // ---------------------------------------------------------------------------

  /** Start Game button (and `debug.start`). */
  private handleStart(): void {
    this.requestPlay('start');
  }

  /**
   * Start / Resume / Restart all need the mouse first. The request is made
   * here, inside the click, and the game only switches to `playing` once the
   * browser has granted it (see onPointerLockChange). If it refuses - browsers
   * do that for about a second after Esc - a notice asks to click again.
   */
  private requestPlay(action: PlayAction): void {
    if (this.disposed || this.contextLost) return;
    // Sound may only be switched on from a user gesture: this click is one.
    this.audio.unlock();
    this.pendingPlay = action;
    this.pendingPlaySince = performance.now();

    if (document.pointerLockElement === this.canvas) {
      this.completePendingPlay();
      return;
    }
    if (typeof this.canvas.requestPointerLock !== 'function') {
      this.failPendingPlay(NOTICE_LOCK_UNSUPPORTED);
      return;
    }
    this.requestPointerLock(true);
  }

  /**
   * Asks for the pointer lock. `raw` asks for unaccelerated mouse movement
   * first (steadier aim); where that is not supported the plain request is
   * made instead.
   */
  private requestPointerLock(raw: boolean): void {
    const requestId = ++this.lockRequestId;
    let answer: unknown;
    try {
      answer = raw ? this.canvas.requestPointerLock({ unadjustedMovement: true }) : this.canvas.requestPointerLock();
    } catch {
      this.failPendingPlay(NOTICE_LOCK_REFUSED);
      return;
    }
    // Newer browsers answer with a promise; older ones only fire pointerlockchange / pointerlockerror.
    if (answer instanceof Promise) {
      this.lockAnswersWithPromise = true;
      answer.catch((error: unknown) => {
        if (this.disposed || requestId !== this.lockRequestId || this.pendingPlay === null) return;
        const unsupportedOption = raw && error instanceof DOMException && error.name === 'NotSupportedError';
        if (unsupportedOption) this.requestPointerLock(false);
        else this.failPendingPlay(NOTICE_LOCK_REFUSED);
      });
    }
  }

  private failPendingPlay(notice: string): void {
    if (this.pendingPlay === null) return;
    this.pendingPlay = null;
    this.menu.setNotice(notice);
  }

  /** The pointer lock is ours: do what the click asked for and play. */
  private completePendingPlay(): void {
    const action = this.pendingPlay;
    if (action === null) return;
    this.pendingPlay = null;

    if (action === 'start') {
      this.resetRun();
      // A short white fade covers the cut from the menu camera (or the old run) to the start line.
      this.hud.flash('respawn');
    } else if (action === 'checkpoint') {
      this.state.recordFall();
      this.respawnAtCheckpoint(false);
    }
    if (!this.state.setPhase('playing')) return;

    this.menu.hide();
    this.hud.setVisible(true);
    this.body.root.visible = true;
    this.input.setEnabled(true);
    this.audio.setPaused(false);
    // Whatever time passed in the menu must not reach the simulation.
    this.lastFrameTime = null;
  }

  /** Puts everything back to the start of the level: checkpoints, clock, player. */
  private resetRun(): void {
    this.state.resetRun();
    this.checkpoints.reset();
    this.level.setActiveCheckpoint(this.checkpoints.activeIndex);
    this.restartQueued = false;
    this.finishCoastLeft = 0;
    this.finishScreenDelay = 0;
    this.finishScreenShown = false;
    this.placePlayer(this.checkpoints.respawnPoint, 0, false);
    this.ctrlTipLeft = 0;
    this.hud.clearTransient();
    this.updateHud();
  }

  /**
   * Teleports the player to a spawn point with velocity and movement state
   * reset, and snaps the camera and body there.
   */
  private placePlayer(spawn: SpawnPoint, pitch: number, audible: boolean): void {
    const snap = this.player.snapshot;
    this.player.respawn(spawn);
    this.input.setLook(spawn.yaw, pitch);
    // Presses made before the respawn (a jump mashed while falling) must not fire at the spawn.
    this.input.clearPresses();
    snap.yaw = this.input.yaw;
    snap.pitch = this.input.pitch;
    this.dispatchPlayerEvents(audible);
    this.fpCamera.reset(snap);
    this.body.reset(snap);
    this.setLevelHint(null);
  }

  /** Falling off, R, and "Restart from Checkpoint": back to the latest checkpoint. The clock is not touched. */
  private respawnAtCheckpoint(withFeedback: boolean): void {
    this.placePlayer(this.checkpoints.respawnPoint, 0, withFeedback);
    if (withFeedback) {
      this.hud.flash('respawn');
      this.audio.playRespawn();
    }
  }

  private onCheckpointReached(checkpoint: CheckpointDef): void {
    const splitMs = this.state.recordSplit(checkpoint.index);
    this.level.setActiveCheckpoint(checkpoint.index);
    this.hud.setProgress(checkpoint.index, this.layout.checkpoints.length);
    this.hud.showCheckpoint(checkpoint.label, splitMs);
    this.audio.playCheckpoint();
  }

  /** The finish trigger was entered: stop the clock, keep the result, hand the mouse back. */
  private onFinish(): void {
    this.state.completeRun();
    if (!this.state.setPhase('finished')) return;
    this.input.setEnabled(false);
    this.debugHeld = null;
    this.hud.setHint(null);
    this.hud.setActionPrompt(null);
    this.hud.flash('finish');
    this.audio.playFinish();
    // Wind and slide layers fade out; the finish chord and the last footsteps still play.
    this.audio.setPaused(true);
    this.finishCoastLeft = FINISH_COAST_TIME;
    this.finishScreenDelay = FINISH_SCREEN_DELAY;
    this.finishScreenShown = false;
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private showFinishScreen(): void {
    this.finishScreenShown = true;
    const result = this.state.lastResult;
    if (result === null) return;
    this.hud.setVisible(false);
    this.menu.showFinish(result);
  }

  /** Esc, a lost pointer lock, a lost window focus: freeze the run and show the pause menu. */
  private pause(notice: string | null = null): void {
    if (this.state.phase !== 'playing') return;
    this.state.setPhase('paused');
    // Input stops reaching the run. Keys released while paused are forgotten; a movement key that
    // is still held when play resumes counts again at once (see Input.setEnabled).
    this.input.setEnabled(false);
    this.debugHeld = null;
    this.audio.setPaused(true);
    // The HUD would show through the pause sheet as a ghost; the frozen view alone stays behind the menu.
    this.hud.setVisible(false);
    this.menu.showPause();
    if (notice !== null) this.menu.setNotice(notice);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private quitToMenu(): void {
    this.pendingPlay = null;
    if (!this.state.setPhase('menu')) return;
    this.input.setEnabled(false);
    this.debugHeld = null;
    this.audio.setPaused(true);
    this.hud.setVisible(false);
    this.body.root.visible = false;
    this.resetRun();
    this.menu.showMain();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------

  private applySettings(settings: Readonly<Settings>): void {
    this.input.setSensitivity(settings.sensitivity);
    this.fpCamera.setReduceMotion(settings.reduceMotion);
    this.body.setReduceMotion(settings.reduceMotion);
    this.audio.setVolume(settings.volume);
    if (this.renderer.bloomActive !== settings.bloom) this.renderer.setBloom(settings.bloom);
  }

  // ---------------------------------------------------------------------------
  // Browser events
  // ---------------------------------------------------------------------------

  private listen(target: EventTarget, type: string, handler: (event: Event) => void): void {
    target.addEventListener(type, handler);
    this.unsubscribers.push(() => target.removeEventListener(type, handler));
  }

  private readonly onResize = (): void => {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    this.renderer.resize(width, height);
    this.fpCamera.setAspect(width / height);
    this.menuCamera.aspect = width / height;
    // Off-centre projection: the optical centre moves from the middle of the screen to `screenFocusX`.
    this.menuCamera.setViewOffset(width, height, (0.5 - MENU_CAMERA.screenFocusX) * width, 0, width, height);
  };

  private readonly onWindowBlur = (): void => {
    this.pause();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) this.pause();
    // The time spent hidden must not arrive as one giant frame.
    this.lastFrameTime = null;
  };

  private readonly onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas;
    if (locked) {
      if (this.pendingPlay !== null) this.completePendingPlay();
      // A lock nobody is waiting for (a request answered after it timed out): give the cursor back.
      else if (this.state.phase !== 'playing') document.exitPointerLock();
    } else if (this.state.phase === 'playing') {
      // Esc or alt-tab took the mouse away mid-run.
      this.pause();
    }
  };

  private readonly onPointerLockError = (): void => {
    // Browsers that answer the request with a promise report the failure there, where a refused
    // "raw input" request can still be retried (see requestPointerLock). On older browsers this
    // event is the only signal.
    if (this.lockAnswersWithPromise) return;
    this.failPendingPlay(NOTICE_LOCK_REFUSED);
  };

  private readonly onBeforeUnload = (event: Event): void => {
    // Ctrl+W (slide + forward!) closes the tab and cannot be intercepted by a
    // page; asking for confirmation while a run is going is the next best thing.
    if (!this.state.runInProgress) return;
    event.preventDefault();
    (event as BeforeUnloadEvent).returnValue = '';
  };

  private readonly onContextLost = (event: Event): void => {
    // preventDefault tells the browser we want the context back.
    event.preventDefault();
    this.contextLost = true;
    this.pendingPlay = null;
    this.pause();
    showSystemMessage(
      'Graphics paused',
      'The browser took the graphics context away (this can happen after the computer sleeps or the graphics driver restarts). Waiting for it to come back...',
    );
  };

  private readonly onContextRestored = (): void => {
    // The sky reflection map and other GPU-generated textures do not survive a
    // context loss, so the clean way back is a fresh start. The best time is
    // already stored; only the run in progress is lost.
    showSystemMessage(
      'Graphics restored',
      'The graphics context is back, but the scene has to be rebuilt. Your best time is saved.',
      { label: 'Reload', run: () => window.location.reload() },
    );
  };

  // ---------------------------------------------------------------------------
  // Debug handle
  // ---------------------------------------------------------------------------

  /** Overlays the debug-held input (if any) on a sampled frame. Its `*Pressed` fields fire once. */
  private applyDebugInput(frame: InputFrame): void {
    const held = this.debugHeld;
    if (held === null) return;
    Object.assign(frame, held);
    if (held.yaw !== undefined || held.pitch !== undefined) this.input.setLook(frame.yaw, frame.pitch);
    held.jumpPressed = false;
    held.slidePressed = false;
    held.interactPressed = false;
  }

  private debugState(): DebugState {
    return {
      phase: this.state.phase,
      timeMs: this.state.lastResult?.timeMs ?? this.state.timeMs,
      checkpoint: this.checkpoints.activeIndex,
      finished: this.checkpoints.finished,
      falls: this.state.falls,
      player: copySnapshot(this.player.snapshot),
    };
  }

  private createDebugApi(): DebugApi {
    return {
      start: () => this.handleStart(),
      phase: () => this.state.phase,
      state: () => this.debugState(),

      teleport: (x, y, z, yaw, pitch = 0) => {
        this.placePlayer({ position: [x, y, z], yaw }, pitch, false);
        this.accumulator = 0;
      },

      teleportCheckpoint: (index) => {
        const ordered = [...this.layout.checkpoints].sort((a, b) => a.index - b.index);
        if (!ordered.some((checkpoint) => checkpoint.index === index)) throw new Error(`No checkpoint ${index}`);
        // Checkpoints only move forward, so start over and walk through the triggers in route order.
        this.checkpoints.reset();
        for (const checkpoint of ordered) {
          if (checkpoint.index === 0 || checkpoint.index > index) continue;
          const { min, max } = checkpoint.trigger;
          this.checkpoints.update({ x: (min[0] + max[0]) / 2, y: min[1] + 0.6, z: (min[2] + max[2]) / 2 }, TUNING.standHeight);
        }
        this.level.setActiveCheckpoint(this.checkpoints.activeIndex);
        this.placePlayer(this.checkpoints.respawnPoint, 0, false);
        this.accumulator = 0;
        this.updateHud();
      },

      simulate: (seconds, held = {}) => {
        const steps = Math.max(0, Math.round(seconds / FIXED_DT));
        const frame = createInputFrame();
        for (let i = 0; i < steps && this.state.phase === 'playing'; i++) {
          resetInputFrame(frame, this.input.yaw, this.input.pitch);
          Object.assign(frame, held);
          if (i > 0) {
            frame.jumpPressed = false;
            frame.slidePressed = false;
            frame.interactPressed = false;
          }
          this.input.setLook(frame.yaw, frame.pitch);
          this.stepSimulation(frame);
        }
        return this.debugState();
      },

      setInput: (held) => {
        this.debugHeld = held === null ? null : { ...held };
      },

      render: () => {
        if (this.contextLost || this.disposed) return;
        if (this.state.phase === 'menu') {
          this.updateMenuCamera();
          this.renderer.updateShadowFocus(this.menuCameraTarget);
          this.renderer.render(this.menuCamera, 0);
        } else {
          this.renderPlayerView(0, 1);
        }
      },
    };
  }
}
