/**
 * The game core: owns the renderer, scene, world, player and UI, and runs the loop.
 *
 * Loop: physics runs at a fixed 120 Hz with an accumulator (deterministic movement at any
 * frame rate); rendering interpolates the feet position between the last two physics
 * states. Mouse look is applied at render rate for the lowest possible latency.
 *
 * Phases: menu (cinematic fly-over) -> playing <-> paused -> finished.
 * Pointer lock is requested inside menu clicks (a user gesture); losing it pauses.
 * A paused or finished frame is static, so it is only redrawn when something changes.
 *
 * Rendering: every quality preset draws straight into the multisampled canvas (world, then
 * the arms over a cleared depth buffer), so edges are resolved after tone mapping. The
 * optional bloom switches to an HDR composer (world, arms, bloom, output, SMAA), anti-aliased
 * in display space after tone mapping. AdaptiveQuality trims the costliest levers when a
 * slower GPU can't keep up.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { AudioManager, type AudioFrame } from '../audio/AudioManager';
import { FirstPersonCamera, type CameraFrame } from '../player/FirstPersonCamera';
import { PlayerBody, type BodyFrame } from '../player/PlayerBody';
import { createInputFrame, PlayerController, type PlayerEvent } from '../player/PlayerController';
import { TUNING } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { Menu, type FinishData } from '../ui/Menu';
import { Checkpoints, createTriggerResult } from '../world/Checkpoints';
import type { Collider } from '../world/CollisionWorld';
import { generateCity, type City } from '../world/CityGenerator';
import { Level } from '../world/Level';
import { createLevel, type LevelDef } from '../world/LevelData';
import { Materials } from '../world/Materials';
import { Sky } from '../world/Sky';
import { AdaptiveQuality, type AdaptiveLevels } from './AdaptiveQuality';
import { loadBest, RunState, saveBest, type BestRecord, type GamePhase } from './GameState';
import { Input } from './Input';
import { MAIN_ROUTE, RouteDriver } from './RouteBot';
import {
  cameraMotionScale,
  DEFAULT_SETTINGS,
  defaultQualityForGpu,
  loadSettings,
  saveSettings,
  type GraphicsQuality,
  type Settings,
} from './Settings';

/** Physics step (s): 120 Hz. */
const STEP = 1 / 120;
/** Longest frame the simulation will try to catch up on (s); beyond that time slows down. */
const MAX_FRAME = 0.25;
const MAX_STEPS_PER_FRAME = 30;
/** Delay between the white respawn flash starting and the actual teleport (s). */
const RESPAWN_DELAY = 0.09;
/** After the finish line the runner coasts (no input) for this long, then freezes (s). */
const FINISH_COAST = 2;
/** The finish camera keeps easing (FOV, dips) this long after the coast; then the frame is static (s). */
const FINISH_SETTLE = 1.5;

interface QualityPreset {
  /** Upper bound for the device pixel ratio. */
  pixelRatio: number;
  shadowMapSize: number;
  /** Half-size (m) of the square the sun's shadow map covers around the player. */
  shadowExtent: number;
  /**
   * PCF softness in texels of the full-size shadow map (scaled with the map, so the penumbra
   * keeps its width in metres). Above 1.5 the smooth 16-tap filter is used (installSmoothShadowFilter).
   */
  shadowRadius: number;
}

// Penumbrae of about 4-7 cm: soft, but a box's contact shadow still starts at its base (a wider
// filter lets light leak under the edge as a pale seam).
const QUALITY: Record<GraphicsQuality, QualityPreset> = {
  low: { pixelRatio: 1, shadowMapSize: 1024, shadowExtent: 34, shadowRadius: 1 },
  medium: { pixelRatio: 1.25, shadowMapSize: 2048, shadowExtent: 46, shadowRadius: 1.6 },
  high: { pixelRatio: 1.5, shadowMapSize: 4096, shadowExtent: 56, shadowRadius: 1.6 },
};

/** Smallest sun shadow map; the adaptive quality never halves below it. */
const MIN_SHADOW_MAP_SIZE = 1024;
/**
 * Depth bias of the sun's shadow in metres along the light (converted to the shadow camera's
 * depth range every frame). Small enough that contact shadows touch their objects: all world
 * geometry is closed and single-sided, and three renders back faces into the shadow map, so
 * lit faces never compare against themselves.
 */
const SHADOW_BIAS_METRES = 0.02;
/** Near plane of the sun's shadow camera and the slack around its fitted depth range (m). */
const SHADOW_NEAR = 1;
const SHADOW_DEPTH_MARGIN = 2;

/** Bloom (opt-in, Settings.bloom): only the sun disc and real glints exceed the threshold. */
const BLOOM_STRENGTH = 0.3;
const BLOOM_RADIUS = 0.3;
/**
 * Scene-linear luminance before exposure. A sunlit white roof is about 0.6 and the sun disc
 * about 10 (Sky SUN_DISC: keep it well above this). Sun glints on the aluminium transoms peak
 * higher still; at 5 only their cores bloom, as short glints instead of glowing bars.
 */
const BLOOM_THRESHOLD = 5;

/** Sun visibility for the first-person body: how far the eye looks for an occluder (m). */
const SUN_RAY_LENGTH = 300;
/** Fade rate (1/s) so the arms don't snap when the eye crosses a shadow edge. */
const SUN_VISIBILITY_RATE = 12;
/** Occluders whose two smaller sizes are below this (m), such as poles, rails and cables, only cast thin lines of shade. */
const THIN_OCCLUDER = 0.12;

/** Menu fly-over: an orbit around the middle of the route. */
const MENU_ORBIT_CENTRE = { x: -62, z: -150 };
const MENU_ORBIT_RADIUS = 118;
const MENU_CAMERA_HEIGHT = 74;
const MENU_TARGET_HEIGHT = 38;
const MENU_FOV = 60;

/** Direction toward the sun (normalised in Sky). */
const SUN_DIRECTION = new THREE.Vector3(0.45, 0.72, 0.53);

export interface GameOptions {
  /** Headless test mode: no unload guard, no adaptive quality, debug API on. */
  testMode?: boolean;
  debug?: boolean;
}

export class Game {
  readonly def: LevelDef;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly sky: Sky;
  private readonly sun: THREE.DirectionalLight;
  private readonly hemi: THREE.HemisphereLight;
  private environment: THREE.Texture | null = null;
  private materials: Materials;
  private readonly level: Level;
  private city: City | null = null;
  private readonly body: PlayerBody;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio = new AudioManager();
  private readonly input: Input;
  private readonly player: PlayerController;
  private readonly view: FirstPersonCamera;
  private readonly checkpoints: Checkpoints;
  private readonly run = new RunState();
  private best: BestRecord | null;
  private settings: Settings;
  private quality: GraphicsQuality;

  // Render pipeline.
  private composer: EffectComposer | null = null;
  private armsPass: RenderPass | null = null;
  private readonly hdrSupported: boolean;
  private readonly adaptive = new AdaptiveQuality();
  /** Levels currently applied to the renderer (normally the adaptive controller's). */
  private renderLevels: AdaptiveLevels = { resolutionScale: 1, bloomPaused: false, shadowReduced: false };
  /** A static (paused / settled finish) frame must be drawn again. */
  private redrawRequested = true;
  private framesRendered = 0;
  /** window.devicePixelRatio the canvas was last sized for (onResize; compared every frame). */
  private sizedForDevicePixelRatio = window.devicePixelRatio || 1;
  /** Highest shadow caster and lowest shadow receiver in the scene (m), for the shadow depth range. */
  private shadowCasterTop = 0;
  private shadowReceiverBottom = 0;

  // Loop state.
  private lastNow = -1;
  private accumulator = 0;
  private elapsed = 0;
  private phaseTime = 0;
  private timeScale = 1;
  private readonly prevFeet = new THREE.Vector3();
  private readonly feet = new THREE.Vector3();
  private readonly frameInput = createInputFrame();
  private readonly mouse = { dx: 0, dy: 0 };
  private readonly trigger = createTriggerResult();
  private respawnTimer = -1;
  private landImpact = 0;
  private lastHint: string | null = null;
  private autopilot: RouteDriver | null = null;
  private finishCoast = 0;

  // Sun visibility of the first-person body.
  private readonly sunOccluders: Float32Array;
  private sunVisibility = 1;
  private snapSunVisibility = true;

  // Rendering helpers.
  private readonly drawSize = new THREE.Vector2();
  private readonly sunRight = new THREE.Vector3();
  private readonly sunUp = new THREE.Vector3();
  private readonly sunForward = new THREE.Vector3();
  private readonly tmp = new THREE.Vector3();
  private readonly cinematicTarget = new THREE.Vector3();
  private fps = 60;
  private readonly ceilingList: Collider[] = [];
  private readonly cameraFrame: CameraFrame;
  private readonly bodyFrame: BodyFrame;
  private readonly audioFrame: AudioFrame = {
    speed: 0,
    verticalSpeed: 0,
    grounded: true,
    sliding: false,
    wallRunning: false,
    ziplining: false,
    paused: true,
  };

  constructor(
    container: HTMLElement,
    hudRoot: HTMLElement,
    menuRoot: HTMLElement,
    private readonly options: GameOptions = {},
  ) {
    installSmoothShadowFilter();
    this.best = loadBest();
    this.def = createLevel();

    // ---- Renderer ---------------------------------------------------------------------
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    // First run: integrated, mobile and software GPUs start on 'medium', everything else on 'high'.
    this.settings = loadSettings({ ...DEFAULT_SETTINGS, quality: defaultQualityForGpu(gpuRendererName(renderer.getContext())) });
    this.quality = this.settings.quality;
    renderer.setPixelRatio(this.basePixelRatio());
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.autoClear = false;
    renderer.info.autoReset = false;
    renderer.domElement.className = 'rf-canvas';
    renderer.domElement.tabIndex = -1;
    container.appendChild(renderer.domElement);
    this.renderer = renderer;
    this.hdrSupported =
      renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');

    // ---- Sky, light, fog ----------------------------------------------------------------
    this.sky = new Sky(SUN_DIRECTION);
    const L = this.sky.lighting;
    renderer.toneMappingExposure = L.exposure;
    this.scene.add(this.sky.object);
    this.scene.fog = new THREE.Fog(this.sky.fogColor.clone(), L.fogNear, L.fogFar);

    this.sun = new THREE.DirectionalLight(L.sunColor, L.sunIntensity);
    this.sun.castShadow = true;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(L.hemiSky, L.hemiGround, L.hemiIntensity);
    this.scene.add(this.hemi);

    this.environment = this.sky.createEnvironment(renderer);
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = L.environmentIntensity;

    // ---- World ----------------------------------------------------------------------------
    this.materials = new Materials(this.quality);
    this.materials.setEnvironment(this.environment);
    this.level = new Level(this.def, this.materials);
    this.scene.add(this.level.group);
    this.buildCity();
    this.sunOccluders = sunOccluderBoxes(this.def);

    // ---- Player ---------------------------------------------------------------------------
    this.view = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.player = new PlayerController(this.level.world);
    this.player.setZiplines(this.def.ziplines);
    this.checkpoints = new Checkpoints(this.def);
    this.body = new PlayerBody();
    this.body.setSunDirection(this.sky.sunDirection);
    this.body.setLighting(L);
    this.scene.add(this.body.legs, this.body.shadowProxy);

    this.cameraFrame = {
      feet: this.feet,
      eyeTarget: TUNING.eyeStand,
      speed: 0,
      verticalSpeed: 0,
      state: 'ground',
      grounded: true,
      stridePhase: 0,
      strafe: 0,
      wallSide: 0,
      moveProgress: 0,
      motionScale: 1,
      baseFov: this.settings.fov,
      ceiling: Infinity,
    };
    this.bodyFrame = {
      dt: 0,
      time: 0,
      move: 'ground',
      moveTime: 0,
      moveProgress: 0,
      speed: 0,
      verticalSpeed: 0,
      grounded: true,
      sprinting: false,
      stridePhase: 0,
      wallSide: 0,
      landImpact: 0,
      pitch: 0,
      motionScale: 1,
    };

    // ---- UI + input -----------------------------------------------------------------------
    this.hud = new HUD(hudRoot);
    this.hud.setVisible(false);
    this.hud.setReducedMotion(this.settings.cameraMotion === 'reduced');
    this.menu = new Menu(menuRoot, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => this.restartFromCheckpoint(),
      onRestartLevel: () => this.startRun(),
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChange: (s) => this.applySettings(s),
      onUiSound: (kind) => (kind === 'click' ? this.audio.uiClick() : this.audio.uiHover()),
    });
    this.input = new Input(renderer.domElement);
    this.input.onRestart = () => this.restartFromCheckpoint();
    this.input.onEscape = () => this.pause();
    this.input.onPointerLockChange = (locked) => this.onPointerLockChange(locked);
    this.audio.setVolume(this.settings.volume);

    this.resetPlayerToSpawn();
    this.resetRenderPipeline();

    window.addEventListener('resize', this.onResize);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    this.setPhase('menu');
    this.menu.showMain(this.best?.time ?? null);
    if (options.debug || options.testMode) this.installDebugApi();
    renderer.setAnimationLoop(this.tick);
  }

  // =====================================================================================
  // Phases
  // =====================================================================================

  private setPhase(phase: GamePhase): void {
    this.run.phase = phase;
    this.phaseTime = 0;
    const playing = phase === 'playing';
    this.input.enabled = playing;
    if (!playing) this.input.releaseAll();
    document.body.classList.toggle('rf-playing', playing);
    this.requestRedraw();
  }

  /** Start (or restart) the level from the beginning. Called from a click or a key press. */
  private startRun(): void {
    this.audio.unlock();
    this.autopilot = null;
    this.run.reset();
    this.run.active = true;
    this.checkpoints.reset();
    this.resetPlayerToSpawn();
    this.respawnTimer = -1;
    this.lastHint = null;
    this.hud.hint(null);
    this.hud.setTime(0);
    this.hud.setCheckpointProgress(0, this.checkpoints.total);
    this.hud.setVisible(true);
    this.body.setVisible(true);
    this.enterPlay();
  }

  /** Requests pointer lock (inside the current user gesture) and starts playing on success. */
  private enterPlay(): void {
    if (this.holdForLostContext()) return;
    this.audio.unlock();
    this.requestFullscreenIfWanted();
    this.input.requestPointerLock().then((ok) => {
      if (!this.run.active) return;
      if (ok || this.input.pointerLocked) this.beginPlaying();
      else {
        this.setPhase('paused');
        this.menu.showResumePrompt();
      }
    });
  }

  /**
   * While the GPU context is lost there is no picture, and playing on would run the clock on a
   * blank screen: stay on the pause menu, which says so until the context is restored.
   */
  private holdForLostContext(): boolean {
    if (!this.renderer.getContext().isContextLost()) return false;
    this.setPhase('paused');
    this.lockKeyboard(false);
    this.input.exitPointerLock();
    this.menu.showPause();
    this.menu.setGraphicsLost(true);
    return true;
  }

  private beginPlaying(): void {
    if (this.run.phase === 'playing') return;
    // A pointer lock granted after the context was lost (the request was already on its way).
    if (this.holdForLostContext()) return;
    this.menu.hide();
    this.setPhase('playing');
    this.accumulator = 0;
    this.lockKeyboard(true);
    // Frames from the menu or the pause screen say nothing about gameplay performance.
    this.adaptive.resetMeasurements();
  }

  private resume(): void {
    if (!this.run.active) {
      this.startRun();
      return;
    }
    this.enterPlay();
  }

  private pause(): void {
    if (this.run.phase !== 'playing') return;
    this.setPhase('paused');
    this.lockKeyboard(false);
    this.input.exitPointerLock();
    this.menu.showPause();
  }

  private restartFromCheckpoint(): void {
    if (!this.run.active) return;
    if (this.checkpoints.current === 0) {
      // Before the first checkpoint, a restart is a clean new attempt: clock, splits and
      // sections reset, and the timer waits for the first input again.
      this.hud.flash('respawn');
      this.audio.respawn();
      this.startRun();
      return;
    }
    this.autopilot = null;
    this.respawnTimer = -1;
    this.respawnNow(false);
    if (this.run.phase !== 'playing') this.enterPlay();
  }

  private quitToMenu(): void {
    this.autopilot = null;
    this.run.active = false;
    this.setPhase('menu');
    this.lockKeyboard(false);
    this.input.exitPointerLock();
    this.hud.hint(null);
    this.hud.setVisible(false);
    this.body.setVisible(false);
    this.menu.showMain(this.best?.time ?? null);
  }

  private finish(): void {
    const time = this.run.time;
    const previousBest = this.best?.time ?? null;
    const isNewBest = previousBest === null || time < previousBest;
    const data: FinishData = {
      time,
      previousBest,
      isNewBest,
      splits: this.run.splits.slice(),
      bestSplits: this.best ? this.best.splits.slice() : null,
      respawns: this.run.respawns,
    };
    if (isNewBest) {
      this.best = { time, splits: this.run.splits.slice() };
      saveBest(this.best);
    }
    this.autopilot = null;
    this.run.active = false;
    this.finishCoast = FINISH_COAST;
    this.setPhase('finished');
    this.lockKeyboard(false);
    this.input.exitPointerLock();
    this.hud.hint(null);
    this.hud.setTime(time);
    this.hud.flash('finish');
    this.audio.finish();
    this.menu.showFinish(data);
  }

  private onPointerLockChange(locked: boolean): void {
    if (locked) {
      if (this.run.active && this.run.phase !== 'playing') this.beginPlaying();
    } else if (this.run.phase === 'playing') {
      this.pause();
    }
  }

  // =====================================================================================
  // Player / run helpers
  // =====================================================================================

  private resetPlayerToSpawn(): void {
    const s = this.def.spawn;
    this.teleport(s.pos[0], s.pos[1], s.pos[2], s.yaw, 0);
  }

  private teleport(x: number, y: number, z: number, yaw: number, pitch: number): void {
    this.player.reset(x, y, z);
    this.prevFeet.copy(this.player.body.pos);
    this.feet.copy(this.player.body.pos);
    this.view.setOrientation(yaw, pitch);
    this.view.snap();
    // A cut: the body starts in the new state's pose (no zipline release swing at a checkpoint).
    this.body.snapPose();
    this.accumulator = 0;
    this.landImpact = 0;
    this.snapSunVisibility = true;
    // Keys the player is still holding stay held: they can keep running out of a respawn.
    this.input.clearPresses();
    this.requestRedraw();
  }

  /** Teleport to the latest checkpoint (or the start) — fall respawn and the R key. */
  private respawnNow(fromFall: boolean): void {
    const rp = this.checkpoints.respawnPoint();
    this.teleport(rp.pos[0], rp.pos[1], rp.pos[2], rp.yaw, 0);
    this.run.respawns++;
    this.audio.respawn();
    if (!fromFall) this.hud.flash('respawn');
  }

  private startFallRespawn(): void {
    if (this.respawnTimer >= 0) return;
    this.respawnTimer = RESPAWN_DELAY;
    this.hud.flash('respawn');
  }

  private motionScale(): number {
    return cameraMotionScale(this.settings);
  }

  // =====================================================================================
  // Main loop
  // =====================================================================================

  private readonly tick = (now: number): void => {
    // The device pixel ratio can change without a resize event (a window dragged to a monitor
    // with another scale). Change events of a `resolution` media query proved unreliable for
    // this, so the ratio is compared every frame instead (a property read).
    if ((window.devicePixelRatio || 1) !== this.sizedForDevicePixelRatio) this.onResize();
    if (this.lastNow < 0) this.lastNow = now;
    const realDt = Math.min(Math.max((now - this.lastNow) / 1000, 0), MAX_FRAME);
    this.lastNow = now;
    const dt = realDt * this.timeScale;
    this.elapsed += realDt;
    this.phaseTime += realDt;
    if (realDt > 0) this.fps += (1 / realDt - this.fps) * 0.05;

    const phase = this.run.phase;
    if (phase === 'playing') this.updatePlaying(dt);
    else if (phase === 'finished') this.updateFinished(dt);
    this.updateAudio(realDt);
    this.hud.update(realDt);
    if (!this.frameNeeded(phase)) return;
    this.redrawRequested = false;

    if (phase === 'menu') this.updateCinematic();
    else {
      this.updateFirstPerson(realDt);
      this.updateSunVisibility(realDt);
    }
    this.updateSunShadow();
    this.sky.update(this.view.camera, this.elapsed);
    this.render(phase !== 'menu');
    if (phase === 'playing') this.updateAdaptiveQuality(realDt);
  };

  /**
   * The menu fly-over and gameplay draw every frame. A paused or finished frame is static:
   * the canvas keeps showing the last image until something changes (requestRedraw), so a
   * pause menu doesn't keep the GPU (and the backdrop blur over the canvas) busy.
   */
  private frameNeeded(phase: GamePhase): boolean {
    if (phase === 'menu' || phase === 'playing') return true;
    if (phase === 'finished' && this.phaseTime < FINISH_COAST + FINISH_SETTLE) return true;
    return this.redrawRequested;
  }

  /** Asks for one more frame while the picture is static (resize, settings, teleport...). */
  private requestRedraw(): void {
    this.redrawRequested = true;
  }

  private updatePlaying(dt: number): void {
    // Mouse look at render rate (autopilot steers on its own).
    this.input.consumeMouse(this.mouse);
    if (!this.autopilot) this.view.look(this.mouse.dx, this.mouse.dy, this.settings.sensitivity, this.settings.invertY);

    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
      this.accumulator -= STEP;
      steps++;
      this.fixedStep();
      if (this.run.phase !== 'playing') {
        this.accumulator = 0;
        break;
      }
    }
    if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;

    // Hints follow the player's position.
    const p = this.player.body.pos;
    const hint = this.settings.showHints && !this.autopilot ? this.checkpoints.hintAt(p.x, p.y, p.z) : null;
    if (hint !== this.lastHint) {
      this.lastHint = hint;
      this.hud.hint(hint);
    }
    this.hud.setTime(this.run.time);
    this.hud.setSpeed(Math.min(1, this.player.body.speedH() / TUNING.slideMaxSpeed));
  }

  private fixedStep(): void {
    const player = this.player;
    this.prevFeet.copy(player.body.pos);

    if (this.respawnTimer >= 0) {
      this.respawnTimer -= STEP;
      if (this.respawnTimer < 0) this.respawnNow(true);
      else {
        // Keep falling behind the flash, but ignore input.
        this.input.sample(this.frameInput, this.view.yaw, this.view.pitch);
        this.neutralInput();
        player.step(this.frameInput, STEP);
        player.events.length = 0;
        if (this.run.timerStarted) this.run.time += STEP;
        return;
      }
    }

    if (this.autopilot) {
      this.input.sample(this.frameInput, this.view.yaw, this.view.pitch); // drop real input
      this.autopilot.next(player, this.frameInput, STEP, this.run.time);
      this.view.yaw = this.autopilot.yaw;
      this.view.pitch = 0;
    } else {
      this.input.sample(this.frameInput, this.view.yaw, this.view.pitch);
    }

    const f = this.frameInput;
    if (!this.run.timerStarted && (f.moveX !== 0 || f.moveZ !== 0 || f.jumpPressed || f.slidePressed || f.vaultPressed)) {
      this.run.timerStarted = true;
    }

    player.step(f, STEP);
    if (this.run.timerStarted) this.run.time += STEP;
    this.handlePlayerEvents();

    const p = player.body.pos;
    this.checkpoints.update(p.x, p.y, p.z, this.trigger);
    const t = this.trigger;
    if (t.checkpoint) {
      const index = t.checkpoint.index;
      // A skipped checkpoint shares this split, so the list never has holes.
      for (let i = 0; i < index; i++) if (this.run.splits[i] === undefined) this.run.splits[i] = this.run.time;
      this.run.splits[index - 1] = this.run.time;
      const bestSplit = this.best?.splits[index - 1];
      const delta = bestSplit !== undefined ? this.run.time - bestSplit : null;
      this.hud.checkpoint(index, this.checkpoints.total, this.run.time, delta);
      this.hud.setCheckpointProgress(this.checkpoints.current, this.checkpoints.total);
      this.audio.checkpoint();
    }
    if (t.section) this.hud.section(t.section.index, t.section.title);
    if (t.finished) {
      this.finish();
      return;
    }
    if (p.y < player.lastGroundY - TUNING.fallRespawnDepth || p.y < this.def.killY) {
      if (this.autopilot) this.autopilot = null;
      this.startFallRespawn();
    }
  }

  private neutralInput(): void {
    const f = this.frameInput;
    f.moveX = 0;
    f.moveZ = 0;
    f.sprint = false;
    f.jumpHeld = false;
    f.jumpPressed = false;
    f.slideHeld = false;
    f.slidePressed = false;
    f.vaultPressed = false;
  }

  private updateFinished(dt: number): void {
    if (this.finishCoast <= 0) return;
    this.finishCoast -= dt;
    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
      this.accumulator -= STEP;
      steps++;
      this.prevFeet.copy(this.player.body.pos);
      this.neutralInput();
      this.frameInput.yaw = this.view.yaw;
      this.frameInput.pitch = this.view.pitch;
      this.player.step(this.frameInput, STEP);
      this.handlePlayerEvents();
    }
    if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;
  }

  private handlePlayerEvents(): void {
    const m = this.motionScale();
    const events = this.player.events as PlayerEvent[];
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      switch (e.type) {
        case 'jump':
          this.audio.jump();
          this.view.onJump(m);
          break;
        case 'land':
          this.audio.land(e.impact);
          this.view.onLand(e.impact, m);
          this.landImpact = Math.max(this.landImpact, Math.min(1, e.impact / 14));
          break;
        case 'footstep':
          this.audio.footstep(e.speed);
          break;
        case 'wallstep':
          this.audio.wallStep();
          break;
        case 'slideStart':
          this.audio.slideStart();
          break;
        case 'wallRunStart':
          this.audio.wallRunStart();
          break;
        case 'wallJump':
          this.audio.wallJump();
          this.view.onJump(m);
          break;
        case 'vault':
          this.audio.vault();
          break;
        case 'mantle':
          this.audio.mantle();
          break;
        case 'zipStart':
          this.audio.ziplineStart();
          break;
        case 'zipEnd':
          this.audio.ziplineEnd(e.jumped);
          break;
        case 'stepUp':
          this.view.onStepUp(e.height);
          break;
        default:
          break;
      }
    }
    events.length = 0;
  }

  /**
   * First-person camera + body for playing / paused / finished. While paused the springs are
   * frozen (dt 0) but the camera is still placed from the current feet, yaw and pitch, so a
   * paused frame always shows the player's own view (also right after a refused pointer lock).
   */
  private updateFirstPerson(dt: number): void {
    const player = this.player;
    const b = player.body;
    const alpha = this.run.phase === 'playing' ? Math.min(1, this.accumulator / STEP) : 1;
    this.feet.lerpVectors(this.prevFeet, b.pos, alpha);
    const m = this.motionScale();
    const simDt = this.run.phase === 'paused' ? 0 : dt;

    const cf = this.cameraFrame;
    cf.eyeTarget = player.eyeHeightTarget();
    cf.speed = b.speedH();
    cf.verticalSpeed = b.vel.y;
    cf.state = player.state;
    cf.grounded = b.grounded;
    cf.stridePhase = player.stridePhase;
    cf.strafe = this.frameInput.moveX;
    cf.wallSide = player.wallSide;
    cf.moveProgress = player.moveProgress();
    cf.motionScale = m;
    cf.baseFov = this.settings.fov;
    cf.ceiling = this.ceilingAbove(this.feet);
    this.view.update(simDt, cf);
    this.view.camera.updateMatrixWorld();

    this.landImpact *= Math.exp(-5 * simDt);
    const bf = this.bodyFrame;
    bf.dt = simDt;
    bf.time = this.elapsed;
    bf.move = player.state;
    bf.moveTime = player.stateTime;
    bf.moveProgress = cf.moveProgress;
    bf.speed = cf.speed;
    bf.verticalSpeed = b.vel.y;
    bf.grounded = b.grounded;
    bf.sprinting = player.sprinting;
    bf.stridePhase = player.stridePhase;
    bf.wallSide = player.wallSide;
    bf.landImpact = this.landImpact;
    bf.pitch = this.view.pitch;
    bf.motionScale = m;
    this.body.update(bf, this.view.camera, this.feet, this.view.yaw, b.height);
  }

  /**
   * Lowest underside of a solid hanging above the head at the camera's position (Infinity if
   * none), for the camera's ceiling clamp. Only boxes starting above the waist count, so walls
   * and floors beside or under the feet are ignored.
   */
  private ceilingAbove(feet: THREE.Vector3): number {
    const r = 0.16;
    const from = feet.y + 0.3;
    const list = this.level.world.query(feet.x - r, from, feet.z - r, feet.x + r, feet.y + TUNING.standHeight + 0.4, feet.z + r, this.ceilingList);
    let ceiling = Infinity;
    for (let i = 0; i < list.length; i++) {
      const bottom = list[i].min[1];
      if (bottom > from && bottom < ceiling) ceiling = bottom;
    }
    list.length = 0;
    return ceiling;
  }

  /**
   * Tells the first-person body how much direct sun reaches the eye (0 in a building's shadow,
   * 1 in full sun), so the arms, lit in their own view-model scene without a shadow map, darken
   * in the shade like the roof around them.
   */
  private updateSunVisibility(dt: number): void {
    const target = this.sunBlocked(this.view.camera.position) ? 0 : 1;
    if (this.snapSunVisibility) {
      this.sunVisibility = target;
      this.snapSunVisibility = false;
    } else {
      this.sunVisibility += (target - this.sunVisibility) * (1 - Math.exp(-SUN_VISIBILITY_RATE * dt));
    }
    this.body.setSunVisibility(this.sunVisibility);
  }

  /** Ray from `origin` toward the sun against the level's shadow-casting boxes (slab test). */
  private sunBlocked(origin: THREE.Vector3): boolean {
    const dir = this.sky.sunDirection;
    const boxes = this.sunOccluders;
    for (let i = 0; i < boxes.length; i += 6) {
      // The ray climbs toward the sun: a box entirely below the eye can't block it.
      if (dir.y > 0 && boxes[i + 4] < origin.y) continue;
      let near = 0;
      let far = SUN_RAY_LENGTH;
      for (let axis = 0; axis < 3 && near <= far; axis++) {
        const o = origin.getComponent(axis);
        const d = dir.getComponent(axis);
        const min = boxes[i + axis];
        const max = boxes[i + 3 + axis];
        if (Math.abs(d) < 1e-9) {
          // Parallel to this slab: inside it or never.
          if (o < min || o > max) far = -1;
          continue;
        }
        const ta = (min - o) / d;
        const tb = (max - o) / d;
        near = Math.max(near, Math.min(ta, tb));
        far = Math.min(far, Math.max(ta, tb));
      }
      if (near <= far) return true;
    }
    return false;
  }

  /** Slow fly-around of the level behind the main menu. */
  private updateCinematic(): void {
    const t = this.elapsed;
    const a = 0.65 + t * 0.035;
    const { x: cx, z: cz } = MENU_ORBIT_CENTRE;
    const cam = this.view.camera;
    cam.position.set(cx + Math.sin(a) * MENU_ORBIT_RADIUS, MENU_CAMERA_HEIGHT + Math.sin(t * 0.11) * 4, cz + Math.cos(a) * MENU_ORBIT_RADIUS);
    this.cinematicTarget.set(cx + Math.sin(a + 0.9) * 22, MENU_TARGET_HEIGHT, cz + Math.cos(a + 0.9) * 22);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.cinematicTarget);
    if (cam.fov !== MENU_FOV) {
      cam.fov = MENU_FOV;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
    // Shadows follow the point of interest.
    this.feet.copy(this.cinematicTarget);
  }

  private updateAudio(dt: number): void {
    const a = this.audioFrame;
    const b = this.player.body;
    const live = this.run.phase === 'playing';
    a.speed = live ? b.speedH() : 0;
    a.verticalSpeed = live ? b.vel.y : 0;
    a.grounded = b.grounded;
    a.sliding = live && this.player.state === 'slide';
    a.wallRunning = live && this.player.state === 'wallrun';
    a.ziplining = live && this.player.state === 'zipline';
    a.paused = !live;
    this.audio.update(dt, a);
  }

  // =====================================================================================
  // Rendering
  // =====================================================================================

  /**
   * Moves the sun's shadow frustum with the player, snapped to shadow texels (no shimmer),
   * and fits its depth range to what can matter: from the tallest shadow caster down to the
   * street, across the box's vertical spread (its up axis tilts with the sun). The depth bias
   * is kept at SHADOW_BIAS_METRES whatever that range is.
   */
  private updateSunShadow(): void {
    const shadow = this.sun.shadow;
    const extent = QUALITY[this.quality].shadowExtent;
    const dir = this.sky.sunDirection;
    const f = this.sunForward.copy(dir).negate();
    this.sunRight.set(0, 1, 0).cross(f).normalize();
    this.sunUp.copy(f).cross(this.sunRight).normalize();
    const texel = (2 * extent) / shadow.mapSize.x;
    const p = this.feet;
    const r = Math.round(p.dot(this.sunRight) / texel) * texel;
    const u = Math.round(p.dot(this.sunUp) / texel) * texel;
    const d = p.dot(f);
    const c = this.tmp
      .copy(this.sunRight)
      .multiplyScalar(r)
      .addScaledVector(this.sunUp, u)
      .addScaledVector(f, d);

    const spread = extent * Math.abs(this.sunUp.y);
    const sinElevation = Math.max(0.05, dir.y);
    const towardSun = Math.max(0, this.shadowCasterTop - c.y + spread) / sinElevation + SHADOW_DEPTH_MARGIN;
    const awayFromSun = Math.max(0, c.y - this.shadowReceiverBottom + spread) / sinElevation + SHADOW_DEPTH_MARGIN;
    const cam = shadow.camera;
    cam.near = SHADOW_NEAR;
    cam.far = SHADOW_NEAR + towardSun + awayFromSun;
    cam.updateProjectionMatrix();
    shadow.bias = -SHADOW_BIAS_METRES / (cam.far - cam.near);

    this.sun.target.position.copy(c);
    this.sun.position.copy(c).addScaledVector(dir, SHADOW_NEAR + towardSun);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  /** Top of the shadow casters and bottom of the receivers, after the world is (re)built. */
  private measureShadowBounds(): void {
    const bounds = new THREE.Box3();
    let top = -Infinity;
    let bottom = Infinity;
    this.scene.updateMatrixWorld();
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || (!mesh.castShadow && !mesh.receiveShadow)) return;
      const instanced = mesh as THREE.Mesh as THREE.InstancedMesh;
      if (instanced.isInstancedMesh) {
        if (!instanced.boundingBox) instanced.computeBoundingBox();
        bounds.copy(instanced.boundingBox as THREE.Box3);
      } else {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        bounds.copy(mesh.geometry.boundingBox as THREE.Box3);
      }
      if (bounds.isEmpty()) return;
      bounds.applyMatrix4(mesh.matrixWorld);
      if (mesh.castShadow) top = Math.max(top, bounds.max.y);
      if (mesh.receiveShadow) bottom = Math.min(bottom, bounds.min.y);
    });
    this.shadowCasterTop = Number.isFinite(top) ? top : this.def.roofHeight + 20;
    this.shadowReceiverBottom = Number.isFinite(bottom) ? bottom : 0;
  }

  /** Draws one frame; `showBody` adds the first-person arms (everything but the menu). */
  private render(showBody: boolean): void {
    const renderer = this.renderer;
    renderer.info.reset();
    // The arms cost a depth clear and a pass: skip them while the rig has nothing on screen.
    const arms = showBody && this.viewModelHasVisibleMesh();
    if (this.bloomActive()) {
      (this.armsPass as RenderPass).enabled = arms;
      (this.composer as EffectComposer).render();
    } else {
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(this.scene, this.view.camera);
      if (arms) {
        renderer.clearDepth();
        renderer.render(this.body.viewModel, this.view.camera);
      }
    }
    this.framesRendered++;
  }

  private viewModelHasVisibleMesh(): boolean {
    return hasVisibleMesh(this.body.viewModel);
  }

  private bloomActive(): boolean {
    return this.composer !== null && !this.renderLevels.bloomPaused;
  }

  private basePixelRatio(): number {
    return Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].pixelRatio);
  }

  /** Drawing-buffer pixels at full adaptive resolution (the size the adaptive quality learns on). */
  private canvasPixels(): number {
    const pr = Math.max(0.5, this.basePixelRatio());
    return window.innerWidth * window.innerHeight * pr * pr;
  }

  /** Canvas (and, while bloom is in use, composer) resolution for the preset and adaptive scale. */
  private applyPixelRatio(): void {
    const pr = Math.max(0.5, this.basePixelRatio() * this.renderLevels.resolutionScale);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (Math.abs(this.renderer.getPixelRatio() - pr) >= 1e-3) {
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(w, h);
    }
    // A paused composer is resized when it comes back (render targets resize only on change).
    if (this.composer && this.bloomActive()) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
  }

  /** Feeds the adaptive quality controller (real play only) and applies what it decides. */
  private updateAdaptiveQuality(dt: number): void {
    if (this.options.testMode || document.hidden) return;
    if (this.adaptive.update(dt)) this.applyRenderLevels(this.adaptive.levels);
    // Once a bloom pause has held up, bloom stays off for the session: free its HDR chain.
    if (this.composer && this.renderLevels.bloomPaused && this.adaptive.status !== 'verifying') this.disposeComposer();
  }

  /** Applies resolution scale, bloom pause and shadow map size + softness (adaptive quality levers). */
  private applyRenderLevels(levels: Readonly<AdaptiveLevels>): void {
    this.renderLevels = { ...levels };
    const preset = QUALITY[this.quality];
    const size = levels.shadowReduced ? Math.max(MIN_SHADOW_MAP_SIZE, preset.shadowMapSize / 2) : preset.shadowMapSize;
    const shadow = this.sun.shadow;
    if (shadow.mapSize.x !== size) {
      // Reallocated at the next shadow render; no material or shader depends on the size.
      shadow.mapSize.set(size, size);
      shadow.map?.dispose();
      shadow.map = null;
    }
    // The penumbra keeps its width in metres: a halved map gets half the radius in texels
    // (which also switches high and medium to the cheaper 5-tap filter).
    shadow.radius = preset.shadowRadius * (size / preset.shadowMapSize);
    this.applyPixelRatio();
    this.requestRedraw();
  }

  /**
   * Bloom path: scene-linear HDR target without MSAA (no multisample resolves), world and
   * arms, bloom, then tone mapping + sRGB (OutputPass) and SMAA, which anti-aliases in
   * display space like the canvas MSAA of the other path.
   */
  private setupComposer(): void {
    this.disposeComposer();
    if (!this.settings.bloom || !this.hdrSupported) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = this.renderer.getPixelRatio();
    const target = new THREE.WebGLRenderTarget(Math.floor(w * pr), Math.floor(h * pr), {
      type: THREE.HalfFloatType,
      samples: 0,
    });
    const composer = new EffectComposer(this.renderer, target);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    const world = new RenderPass(this.scene, this.view.camera);
    const arms = new RenderPass(this.body.viewModel, this.view.camera);
    arms.clear = false;
    arms.clearDepth = true;
    composer.addPass(world);
    composer.addPass(arms);
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), BLOOM_STRENGTH, BLOOM_RADIUS, BLOOM_THRESHOLD));
    composer.addPass(new OutputPass());
    // SMAA clears its edge and weight targets only when `clear` is set (and the renderer does not
    // auto-clear): its edge shader discards non-edge pixels, so without a clear the edges of every
    // earlier frame would stay in the edge texture and smear the image.
    const smaa = new SMAAPass();
    smaa.clear = true;
    composer.addPass(smaa);
    this.composer = composer;
    this.armsPass = arms;
  }

  private disposeComposer(): void {
    if (!this.composer) return;
    for (const pass of this.composer.passes) pass.dispose();
    this.composer.dispose();
    this.composer = null;
    this.armsPass = null;
  }

  /**
   * Builds every shader program the next frames can need, so nothing compiles mid-run: the
   * world and the view model for each output they are drawn into (the composer's HDR target
   * while bloom is on, and the canvas, which is also the fallback when the adaptive quality
   * pauses bloom), with the arms, legs and shadow proxy visible. A warm-up frame, drawn over
   * by the next regular one before it is ever shown, then renders the shadow map, whose depth
   * programs compile() doesn't build.
   */
  private precompileShaders(): void {
    // Nothing compiles on a lost context (a settings change meanwhile): onContextRestored calls this again.
    if (this.renderer.getContext().isContextLost()) return;
    const renderer = this.renderer;
    const bodyShown = this.run.phase !== 'menu';
    this.body.setVisible(true);
    this.updateFirstPerson(0);
    this.updateSunShadow();
    const camera = this.view.camera;
    const previousTarget = renderer.getRenderTarget();
    const outputs: (THREE.WebGLRenderTarget | null)[] = this.composer ? [this.composer.readBuffer, null] : [null];
    for (const output of outputs) {
      renderer.setRenderTarget(output);
      renderer.compile(this.scene, camera);
      renderer.compile(this.body.viewModel, camera);
    }
    renderer.setRenderTarget(previousTarget);
    this.render(true);
    if (!bodyShown) this.body.setVisible(false);
    this.requestRedraw();
  }

  private buildCity(): void {
    if (this.city) {
      this.scene.remove(this.city.group);
      this.city.dispose();
      this.city = null;
    }
    this.city = generateCity(this.materials, {
      exclusions: this.def.cityExclusions,
      playArea: this.def.playArea,
      roofHeight: this.def.roofHeight,
      quality: this.quality,
      seed: 20261213,
    });
    this.scene.add(this.city.group);
  }

  /** Switches the quality preset: new texture resolution and city density, then a fresh pipeline. */
  private applyQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    const old = this.materials;
    this.materials = new Materials(quality);
    this.materials.setEnvironment(this.environment);
    this.level.setMaterials(this.materials);
    this.buildCity();
    old.dispose();
    this.resetRenderPipeline();
  }

  /**
   * (Re)builds the render pipeline for the current preset and bloom setting at full adaptive
   * quality (the player chose a new baseline), then precompiles its shaders.
   */
  private resetRenderPipeline(): void {
    const preset = QUALITY[this.quality];
    const cam = this.sun.shadow.camera;
    cam.left = -preset.shadowExtent;
    cam.right = preset.shadowExtent;
    cam.top = preset.shadowExtent;
    cam.bottom = -preset.shadowExtent;
    cam.updateProjectionMatrix();
    this.measureShadowBounds();
    this.setupComposer();
    this.adaptive.resetSession(
      { bloom: this.composer !== null, shadowStep: preset.shadowMapSize > MIN_SHADOW_MAP_SIZE },
      this.canvasPixels(),
    );
    this.applyRenderLevels(this.adaptive.levels);
    this.precompileShaders();
  }

  private applySettings(s: Settings): void {
    const prev = this.settings;
    this.settings = { ...s };
    saveSettings(this.settings);
    this.audio.setVolume(this.settings.volume);
    this.hud.setReducedMotion(this.settings.cameraMotion === 'reduced');
    if (!this.settings.showHints && this.lastHint !== null) {
      this.lastHint = null;
      this.hud.hint(null);
    }
    if (prev.quality !== this.settings.quality) this.applyQuality(this.settings.quality);
    else if (prev.bloom !== this.settings.bloom) this.resetRenderPipeline();
    if (prev.fullscreen && !this.settings.fullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    }
    this.requestRedraw();
  }

  // =====================================================================================
  // Browser integration
  // =====================================================================================

  private requestFullscreenIfWanted(): void {
    if (!this.settings.fullscreen || document.fullscreenElement) return;
    const el = document.documentElement;
    if (!el.requestFullscreen) return;
    try {
      el.requestFullscreen({ navigationUI: 'hide' })
        .then(() => this.lockKeyboard(this.run.phase === 'playing'))
        .catch(() => undefined);
    } catch {
      /* unsupported */
    }
  }

  /**
   * In fullscreen, Chromium can capture browser shortcuts (Ctrl+W while sliding with Ctrl...)
   * through the Keyboard Lock API. Escape is deliberately left alone.
   */
  private lockKeyboard(on: boolean): void {
    const kb = (navigator as Navigator & { keyboard?: { lock?(codes?: string[]): Promise<void>; unlock?(): void } }).keyboard;
    if (!kb || !document.fullscreenElement) return;
    try {
      if (on && this.settings.fullscreen) {
        kb.lock?.([
          'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'Space',
          'ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'Tab',
        ])?.catch(() => undefined);
      } else {
        kb.unlock?.();
      }
    } catch {
      /* unsupported */
    }
  }

  private readonly onResize = (): void => {
    this.sizedForDevicePixelRatio = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.view.setAspect(w / h);
    // Measuring starts over; a canvas more than 10 % larger (in pixels) than the one a freeze
    // covers ends it, and a quality change still being verified is undone if the size differs by
    // more than that from the one it was decided on once 24 frames and about a second of play are
    // in after the last resize or resume (24 frames if the canvas grew past that margin;
    // AdaptiveQuality.resize).
    this.adaptive.resize(this.canvasPixels());
    this.applyPixelRatio();
    this.requestRedraw();
  };

  private readonly onBeforeUnload = (e: BeforeUnloadEvent): void => {
    // Ctrl is the slide key: a stray Ctrl+W must not silently end a run.
    if (this.options.testMode || !this.run.active) return;
    e.preventDefault();
    e.returnValue = '';
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) this.pause();
  };

  private readonly onContextLost = (e: Event): void => {
    e.preventDefault();
    this.pause();
    this.menu.setGraphicsLost(true);
  };

  /**
   * three.js restores buffers, textures and programs by itself, but the sky's environment map
   * was rendered on the GPU and is gone: rebuild it (glass and shaded faces would turn black),
   * then precompile so the first frames don't hitch.
   */
  private readonly onContextRestored = (): void => {
    const env = this.sky.createEnvironment(this.renderer, true);
    this.environment = env;
    this.scene.environment = env;
    this.materials.setEnvironment(env);
    this.precompileShaders();
    this.menu.setGraphicsLost(false);
  };

  // =====================================================================================
  // Debug / test API (only with ?debug or in headless tests)
  // =====================================================================================

  private installDebugApi(): void {
    const api = {
      state: () => {
        const b = this.player.body;
        return {
          phase: this.run.phase,
          active: this.run.active,
          time: +this.run.time.toFixed(3),
          timerStarted: this.run.timerStarted,
          checkpoint: this.checkpoints.current,
          respawns: this.run.respawns,
          splits: this.run.splits.slice(),
          state: this.player.state,
          pos: [b.pos.x, b.pos.y, b.pos.z].map((v) => +v.toFixed(3)),
          vel: [b.vel.x, b.vel.y, b.vel.z].map((v) => +v.toFixed(3)),
          speed: +b.speedH().toFixed(3),
          grounded: b.grounded,
          height: b.height,
          yaw: +this.view.yaw.toFixed(4),
          pitch: +this.view.pitch.toFixed(4),
          fov: +this.view.camera.fov.toFixed(2),
          camera: this.view.camera.position.toArray().map((v) => +v.toFixed(3)),
          roll: +this.view.camera.rotation.z.toFixed(4),
          sunVisibility: +this.sunVisibility.toFixed(3),
          hint: this.lastHint,
          autopilot: this.autopilot ? { index: this.autopilot.index, label: this.autopilot.target.label } : null,
          best: this.best,
          menuVisible: this.menu.visible,
          pointerLocked: this.input.pointerLocked,
        };
      },
      start: () => this.startRun(),
      pause: () => this.pause(),
      resume: () => this.resume(),
      quit: () => this.quitToMenu(),
      restartCheckpoint: () => this.restartFromCheckpoint(),
      teleport: (x: number, y: number, z: number, yaw = this.view.yaw, pitch = 0) => {
        this.teleport(x, y, z, yaw, pitch);
        this.prevFeet.copy(this.player.body.pos);
      },
      look: (yaw: number, pitch = 0) => {
        this.view.setOrientation(yaw, pitch);
        this.requestRedraw();
      },
      setTimeScale: (k: number) => {
        this.timeScale = Math.max(0.05, Math.min(8, k));
      },
      /** Drives the run with the scripted route (end-to-end test). Call right after start(). */
      autopilot: (on = true) => {
        const p = this.player.body.pos;
        this.autopilot = on ? new RouteDriver(MAIN_ROUTE, p.x, p.z, this.view.yaw) : null;
        return !!this.autopilot;
      },
      autopilotLog: () => (this.autopilot ? this.autopilot.log.slice() : null),
      /** Synchronously simulates `seconds` with a fixed input (tests). */
      simulate: (seconds: number, held: Partial<Record<'forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide', boolean>> = {}) => {
        const f = this.frameInput;
        const n = Math.round(seconds / STEP);
        for (let i = 0; i < n && this.run.phase === 'playing'; i++) {
          this.input.sample(f, this.view.yaw, this.view.pitch);
          f.moveZ = (held.forward ? 1 : 0) - (held.back ? 1 : 0);
          f.moveX = (held.right ? 1 : 0) - (held.left ? 1 : 0);
          f.sprint = !!held.sprint;
          f.jumpHeld = !!held.jump;
          f.jumpPressed = i === 0 && !!held.jump;
          f.slideHeld = !!held.slide;
          f.slidePressed = i === 0 && !!held.slide;
          f.vaultPressed = false;
          this.prevFeet.copy(this.player.body.pos);
          this.player.step(f, STEP);
          this.handlePlayerEvents();
        }
        return api.state();
      },
      perf: () => {
        const info = this.renderer.info;
        const shadowCamera = this.sun.shadow.camera;
        return {
          fps: +this.fps.toFixed(1),
          calls: info.render.calls,
          triangles: info.render.triangles,
          geometries: info.memory.geometries,
          textures: info.memory.textures,
          programs: info.programs?.length ?? 0,
          framesRendered: this.framesRendered,
          pixelRatio: this.renderer.getPixelRatio(),
          quality: this.quality,
          bloom: this.bloomActive(),
          shadowMapSize: this.sun.shadow.mapSize.x,
          shadowRadius: this.sun.shadow.radius,
          shadowDepthRange: [shadowCamera.near, +shadowCamera.far.toFixed(1)],
          adaptive: { status: this.adaptive.status, levels: { ...this.renderLevels } },
          size: this.renderer.getDrawingBufferSize(this.drawSize).toArray(),
        };
      },
      settings: () => ({ ...this.settings }),
      setQuality: (q: GraphicsQuality) => {
        this.applySettings({ ...this.settings, quality: q });
        this.menu.setSettings(this.settings);
      },
      setBloom: (on: boolean) => {
        this.applySettings({ ...this.settings, bloom: on });
        this.menu.setSettings(this.settings);
      },
      /** Forces adaptive-quality levers (the controller itself is off in test mode). */
      setRenderLevels: (levels: Partial<AdaptiveLevels>) => this.applyRenderLevels({ ...this.renderLevels, ...levels }),
      level: () => this.def,
    };
    (window as unknown as { __game: typeof api }).__game = api;
  }
}

// =========================================================================================
// Helpers
// =========================================================================================

/**
 * True if `object` or one of its descendants is a visible mesh, skipping hidden branches as
 * traverseVisible does (without a per-call closure; stops at the first hit).
 */
function hasVisibleMesh(object: THREE.Object3D): boolean {
  if (!object.visible) return false;
  if ((object as THREE.Mesh).isMesh) return true;
  const children = object.children;
  for (let i = 0; i < children.length; i++) if (hasVisibleMesh(children[i])) return true;
  return false;
}

/** The GPU's name as the browser reports it ('' if unavailable). */
function gpuRendererName(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  try {
    const name = String(gl.getParameter(gl.RENDERER) ?? '');
    // Chromium masks RENDERER and exposes the real name through the debug extension; Firefox
    // already reports a sanitised real name here (and warns when that extension is requested).
    if (name && !/^webkit webgl$/i.test(name)) return name;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? '') : name;
  } catch {
    return '';
  }
}

/**
 * Boxes (minX, minY, minZ, maxX, maxY, maxZ) of the visible, shadow-casting level geometry:
 * what the shadow map shows, without invisible collision proxies (railing volumes, skylight
 * tops) or thin poles, rails and cables. Cylinders use their bounding boxes.
 */
function sunOccluderBoxes(def: LevelDef): Float32Array {
  const boxes: number[] = [];
  for (const b of def.blocks) {
    if (!b.visible || !b.castShadow) continue;
    const sizes = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]].sort((x, y) => x - y);
    if (sizes[1] < THIN_OCCLUDER) continue;
    boxes.push(b.min[0], b.min[1], b.min[2], b.max[0], b.max[1], b.max[2]);
  }
  return new Float32Array(boxes);
}

/** Marks the patched chunk so the patch is applied only once (hot module reload). */
const SMOOTH_SHADOW_MARKER = '/* rooftop-flow: smooth PCF */';
/** three r187's 5-tap Vogel-disk PCF sum inside getShadow(). */
const STOCK_PCF_TAPS =
  /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \) \* radius, shadowCoord\.z \) \)[\s\S]*?\) \* 0\.2;/;

/**
 * Smoother soft shadows. three r187's PCF filter takes 5 Vogel-disk taps rotated per pixel by
 * interleaved gradient noise: with a 2-3 texel radius every penumbra becomes a coarse,
 * screen-locked dot pattern. Wide kernels (radius above 1.5 texels: medium and high) take 16
 * taps instead; narrow ones (low, and maps halved by the adaptive quality) keep the stock 5.
 * The branch tests a uniform, so a quality switch never recompiles a shader. If three's chunk
 * ever changes shape, the patch is skipped and the stock filter stays.
 */
function installSmoothShadowFilter(): void {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (chunk.includes(SMOOTH_SHADOW_MARKER)) return;
  if (!STOCK_PCF_TAPS.test(chunk)) {
    if (import.meta.env.DEV) console.warn('Smooth shadow filter not installed: three.js PCF chunk changed');
    return;
  }
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.replace(
    STOCK_PCF_TAPS,
    (stockTaps) => `${SMOOTH_SHADOW_MARKER}
				if ( shadowRadius > 1.5 ) {
					shadow = 0.0;
					for ( int i = 0; i < 16; i ++ ) {
						shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * radius, shadowCoord.z ) );
					}
					shadow *= 0.0625;
				} else {
					${stockTaps}
				}`,
  );
}
