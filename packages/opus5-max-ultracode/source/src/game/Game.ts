/**
 * Composition root.
 *
 * Owns the renderer, the scene, the fixed-timestep loop, and the wiring between
 * the simulation (which knows nothing about Three.js) and everything that draws,
 * sounds or reacts.
 *
 * The loop is a classic accumulator: the simulation always advances in exact
 * FIXED_DT slices, and rendering interpolates between the last two states, so
 * movement is identical at 30, 60 or 144 FPS.
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  FIXED_DT,
  MAX_STEPS_PER_FRAME,
  MAX_FRAME_DELTA,
  FOG_COLOR,
  FOG_DENSITY,
  SUN_DIRECTION,
  KILL_PLANE_Y,
  FALL_RESPAWN_DEPTH,
  SPRINT_SPEED,
  WALK_SPEED,
  MOUSE_SENSITIVITY_BASE,
} from '../core/Constants.ts';
import type { GameSettings, InputState, PlayerSnapshot } from '../core/Types.ts';
import { clamp } from '../core/MathUtils.ts';
import { Input, createInputState } from '../core/Input.ts';

import { CollisionWorld } from '../world/CollisionWorld.ts';
import { LEVEL } from '../world/LevelData.ts';
import { buildLevelMeshes, buildMarkers, disposeGroup } from '../world/Level.ts';
import { MaterialLibrary } from '../world/Materials.ts';
import { createSky } from '../world/Sky.ts';
import type { SkySystem } from '../world/Sky.ts';
import { createCity } from '../world/CityGenerator.ts';
import type { CityBackdrop } from '../world/CityGenerator.ts';
import { CheckpointSystem } from '../world/Checkpoints.ts';

import { PlayerController, createSnapshot } from '../player/PlayerController.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { RouteRunner } from '../dev/RouteRunner.ts';

import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { AudioManager } from '../audio/AudioManager.ts';
import { GameState } from './GameState.ts';
import { loadSettings, saveSettings } from './Settings.ts';

/** Half-size of the sun's shadow frustum. It follows the player to stay sharp. */
const SHADOW_EXTENT = 46;
/** How long a contextual hint stays on screen. */
const HINT_SECONDS = 4.5;
/** Distance the sun sits from its target. */
const SUN_DISTANCE = 190;

export interface GameRoots {
  canvas: HTMLCanvasElement;
  hudRoot: HTMLElement;
  menuRoot: HTMLElement;
}

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;

  private readonly sky: SkySystem;
  private readonly materials: MaterialLibrary;
  private readonly levelGroup: THREE.Group;
  private readonly markers: { group: THREE.Group; update: (t: number, cp: number) => void };
  private readonly city: CityBackdrop;
  private readonly sun: THREE.DirectionalLight;
  private readonly hemi: THREE.HemisphereLight;

  private readonly world: CollisionWorld;
  private readonly controller: PlayerController;
  private readonly checkpoints: CheckpointSystem;
  private readonly fpsCamera: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly runner: RouteRunner;

  private readonly input: Input;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio: AudioManager;
  private readonly state = new GameState();
  private settings: GameSettings;

  private composer: EffectComposer | null = null;

  /** Scratch input reused every frame; `stepInput` is the edge-cleared copy. */
  private readonly frameInput: InputState = createInputState();
  private readonly stepInput: InputState = createInputState();
  private readonly renderSnap: PlayerSnapshot = createSnapshot();

  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private elapsed = 0;
  private timeScale = 1;
  private autopilotOn = false;
  private disposed = false;

  /** Rolling frame-rate estimate for the HUD and the perf test. */
  private fpsEstimate = 60;
  private hintTimer = 0;
  private currentHint: string | null = null;
  /** True while a pointer-lock request has been refused and not yet recovered. */
  private awaitingLock = false;
  private progress = 0;

  constructor(roots: GameRoots) {
    this.canvas = roots.canvas;
    this.settings = loadSettings();

    /* ---------------- renderer ---------------- */
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // High, because the scene is lit DIM on purpose.
    //
    // On High quality the frame goes through UnrealBloomPass, which passes any
    // pixel whose LINEAR luma clears 0.92 and adds it back at about 1x. Lighting
    // the scene so sunlit concrete sat near 1.0 therefore smeared a bloom veil
    // over the entire frame and filled every shadow back in - that, not the
    // light rig, was what made the whole image one flat white value. So ordinary
    // sunlit surfaces are kept near 0.55 linear, well under the threshold, only
    // the sun disc and the brightest cloud tops are allowed to bloom, and the
    // exposure does the lifting afterwards in OutputPass.
    this.renderer.toneMappingExposure = 3.3;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Reset the counters ourselves, once per frame, so renderInfo() reports the
    // whole frame (scene + post) rather than just the last pass.
    this.renderer.info.autoReset = false;

    /* ---------------- scene, sky, fog ---------------- */
    // Thin, and blue: distance has to read as haze with the skyline still
    // legible through it rather than dissolving into flat white. FOG_COLOR is
    // authored as linear radiance - see the note on it in Constants.
    this.scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);
    this.sky = createSky(this.renderer, this.scene);

    this.camera = new THREE.PerspectiveCamera(82, window.innerWidth / window.innerHeight, 0.06, 4200);
    this.scene.add(this.camera);

    /* ---------------- lighting ----------------
     * One hard warm key and almost nothing else. The reference's defining
     * feature is CRISP BLUE SHADOW on near-white deck, so the fill has to be
     * weak - about a tenth of the key in blue and a thirtieth in red - and it
     * has to be sky-coloured, with a cool, much darker ground bounce. That
     * lopsided fill is what sends a shadowed white deck to blue rather than to
     * grey. The old rig had a near-white fill at 1.15 against a key of 3.1,
     * which simply painted the shadows back in.
     */
    this.hemi = new THREE.HemisphereLight(0x86bdf7, 0x6e7378, 0.38);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff4e4, 4.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.settings.highQuality ? 2048 : 1024, this.settings.highQuality ? 2048 : 1024);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = SUN_DISTANCE * 2.2;
    this.sun.shadow.camera.left = -SHADOW_EXTENT;
    this.sun.shadow.camera.right = SHADOW_EXTENT;
    this.sun.shadow.camera.top = SHADOW_EXTENT;
    this.sun.shadow.camera.bottom = -SHADOW_EXTENT;
    this.sun.shadow.bias = -0.0009;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    /* ---------------- world ---------------- */
    this.materials = new MaterialLibrary(this.renderer, this.sky.envMap);
    this.levelGroup = buildLevelMeshes(LEVEL, this.materials);
    this.scene.add(this.levelGroup);
    this.markers = buildMarkers(LEVEL, this.materials);
    this.scene.add(this.markers.group);
    this.city = createCity(LEVEL.bounds, this.materials);
    this.scene.add(this.city.group);

    this.world = new CollisionWorld(LEVEL.brushes);
    this.controller = new PlayerController(this.world);
    this.checkpoints = new CheckpointSystem(LEVEL);
    this.runner = new RouteRunner(LEVEL.route);

    this.fpsCamera = new FirstPersonCamera(this.camera);
    this.body = new PlayerBody(this.camera);
    this.body.setVisible(false);

    /* ---------------- interface ---------------- */
    this.audio = new AudioManager();
    this.hud = new HUD(roots.hudRoot);
    this.hud.setVisible(false);
    this.menu = new Menu(roots.menuRoot, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartLevel: () => this.restartLevel(),
      onRestartCheckpoint: () => this.restartCheckpoint(),
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });

    this.input = new Input(this.canvas);
    this.input.onPauseKey = () => this.togglePause();
    this.input.onRestartKey = () => {
      if (this.state.phase === 'playing') this.restartCheckpoint();
    };
    this.input.onLockChange = (locked) => {
      // Losing the pointer mid-run (Esc, alt-tab) always pauses rather than
      // leaving the player running blind.
      if (!locked && this.state.phase === 'playing') this.pause();
      if (locked && this.awaitingLock) {
        this.awaitingLock = false;
        this.hud.showHint(null);
      }
    };
    this.input.onLockFailed = () => {
      // Chrome refuses a re-lock for about a second after Escape, so clicking
      // RESUME straight away can leave the player with dead mouse-look. Tell
      // them what to do instead of failing silently.
      if (this.state.phase !== 'playing') return;
      this.awaitingLock = true;
      this.currentHint = null;
      this.hintTimer = 0;
      this.hud.showHint('CLICK TO LOOK');
    };

    this.applySettings(this.settings);
    this.resetPlayerToStart();
    this.state.loadBest();
    // The menu owns the keyboard while it is up: Input swallows Space and Tab
    // for the game, which would otherwise make the main menu unusable by
    // keyboard on the very first screen the player sees.
    this.input.setEnabled(false);
    this.menu.showMain(this.state.bestTime);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);

    this.installTestHook();
  }

  /* ================================================================== */
  /* lifecycle                                                           */
  /* ================================================================== */

  start(): void {
    if (this.rafId) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.input.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.city.dispose();
    disposeGroup(this.markers.group);
    disposeGroup(this.levelGroup);
    this.sky.dispose();
    this.materials.dispose();
    this.teardownComposer();
    this.renderer.dispose();
    delete (window as unknown as Record<string, unknown>).__rf;
  }

  /* ================================================================== */
  /* phase transitions                                                   */
  /* ================================================================== */

  private startRun(): void {
    this.audio.resume();
    this.audio.setVolume(this.settings.volume);
    this.checkpoints.reset();
    this.state.reset();
    this.resetPlayerToStart();
    this.state.startRun();
    this.progress = 0;
    this.awaitingLock = false;
    this.currentHint = null;
    this.hintTimer = 0;
    this.hud.showHint(null);
    this.hud.setProgress(0);
    this.hud.setVisible(true);
    this.body.setVisible(true);
    this.menu.hide();
    this.input.setEnabled(true);
    this.input.requestLock();
    this.fpsCamera.reset(this.controller.snapshot);
  }

  private restartLevel(): void {
    this.startRun();
  }

  private restartCheckpoint(): void {
    const sp = this.checkpoints.spawn();
    this.controller.respawn(sp.x, sp.y, sp.z, sp.yaw);
    this.fpsCamera.reset(this.controller.snapshot);
    this.hud.flashRespawn();
    this.syncRunnerToPlayer();
    if (this.state.phase === 'paused') this.resume();
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.setEnabled(false);
    this.input.exitLock();
    this.audio.suspendAmbient();
    // Forget the displayed hint so that, if the player is still standing in the
    // volume when they resume, it is shown again rather than silently skipped.
    this.currentHint = null;
    this.hintTimer = 0;
    this.hud.showHint(null);
    this.menu.showPause();
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.state.phase = 'playing';
    this.menu.hide();
    this.input.setEnabled(true);
    this.input.requestLock();
    this.audio.resume();
    // Drop the backlog so the player does not get a burst of simulation on resume.
    this.accumulator = 0;
    this.lastTime = performance.now();
  }

  private togglePause(): void {
    if (this.state.phase === 'playing') this.pause();
    else if (this.state.phase === 'paused') this.resume();
  }

  private quitToMenu(): void {
    this.state.phase = 'menu';
    this.state.reset();
    this.checkpoints.reset();
    this.resetPlayerToStart();
    this.autopilotOn = false;
    this.input.setEnabled(false);
    this.input.exitLock();
    this.audio.suspendAmbient();
    this.hud.setVisible(false);
    this.body.setVisible(false);
    this.awaitingLock = false;
    this.currentHint = null;
    this.hintTimer = 0;
    this.hud.showHint(null);
    this.menu.showMain(this.state.bestTime);
  }

  private finishRun(): void {
    if (this.state.phase !== 'playing') return;
    const result = this.state.finish();
    this.state.phase = 'finished';
    this.input.setEnabled(false);
    this.input.exitLock();
    this.audio.finish();
    this.audio.suspendAmbient();
    this.hud.setVisible(false);
    this.currentHint = null;
    this.hintTimer = 0;
    this.hud.showHint(null);
    this.body.setVisible(false);
    this.menu.showFinish(result.time, result.best, result.isNewBest);
  }

  private resetPlayerToStart(): void {
    const start = LEVEL.checkpoints[0];
    this.controller.respawn(start.spawn[0], start.spawn[1], start.spawn[2], start.yaw);
    this.fpsCamera.reset(this.controller.snapshot);
    this.runner.reset(0);
    this.controller.events.length = 0;
  }

  /* ================================================================== */
  /* settings                                                            */
  /* ================================================================== */

  private applySettings(s: GameSettings): void {
    this.settings = s;
    saveSettings(s);
    this.fpsCamera.setMotionScale(s.cameraMotion);
    this.audio.setVolume(s.volume);
    this.hud.setStats(this.fpsEstimate, s.showStats);

    const size = s.highQuality ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.setupComposer();
  }

  /**
   * EffectComposer.dispose() frees its own two render targets and the copy pass,
   * but NOT the passes added to it - an UnrealBloomPass owns eleven half-float
   * render targets, so dropping a composer without disposing its passes leaks
   * tens of megabytes of GPU memory every time High quality is switched off.
   */
  private teardownComposer(): void {
    if (!this.composer) return;
    for (const pass of this.composer.passes) {
      (pass as { dispose?: () => void }).dispose?.();
    }
    this.composer.dispose();
    this.composer = null;
  }

  /** Bloom is only built on the High quality setting; otherwise we render direct. */
  private setupComposer(): void {
    if (!this.settings.highQuality) {
      this.teardownComposer();
      return;
    }
    if (this.composer) return;
    try {
      const composer = new EffectComposer(this.renderer);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      composer.setSize(window.innerWidth, window.innerHeight);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.32, // strength - just a sun-glow lift, not a haze
        0.65, // radius
        0.92 // threshold: only the brightest highlights
      );
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
    } catch {
      // A composer failure must never cost us the game; fall back to direct render.
      this.composer = null;
    }
  }

  /* ================================================================== */
  /* main loop                                                           */
  /* ================================================================== */

  private readonly tick = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.tick);

    let frameDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!Number.isFinite(frameDt) || frameDt < 0) frameDt = 0;
    frameDt = Math.min(frameDt, MAX_FRAME_DELTA);

    // Exponential moving average; stable enough to display and to assert on.
    if (frameDt > 0) this.fpsEstimate += (1 / frameDt - this.fpsEstimate) * 0.08;

    this.elapsed += frameDt;

    const simulating = this.state.phase === 'playing';
    if (simulating) {
      this.accumulator += frameDt * this.timeScale;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
        this.fixedStep(steps === 0);
        this.accumulator -= FIXED_DT;
        steps++;
        // Crossing the finish line (or quitting) inside this frame ends the run
        // immediately; do not keep simulating the player past it.
        if (this.state.phase !== 'playing') break;
      }
      // If we hit the cap we are falling behind; drop the backlog rather than
      // spiralling (the alternative is an ever-growing debt at low frame rates).
      if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;
    } else {
      this.accumulator = 0;
      // Keep the real input drained so nothing is stale when play resumes.
      this.input.consume(this.frameInput);
    }

    this.render(frameDt, simulating ? this.accumulator / FIXED_DT : 1);
  };

  /**
   * One fixed simulation slice.
   * `firstOfFrame` carries the one-shot edge flags (jump/slide/interact presses)
   * so a single key press can never fire twice in one rendered frame.
   */
  private fixedStep(firstOfFrame: boolean): void {
    const snap = this.controller.snapshot;

    if (this.autopilotOn) {
      const out = this.runner.update(snap, FIXED_DT);
      this.controller.setLook(out.desiredYaw, out.desiredPitch);
      this.controller.step(out.input, FIXED_DT);
    } else {
      if (firstOfFrame) {
        this.input.consume(this.frameInput);
        this.controller.applyLook(
          this.frameInput.lookX,
          this.frameInput.lookY,
          this.settings.sensitivity
        );
        copyInput(this.frameInput, this.stepInput);
      } else {
        // Repeat the held keys but not the presses.
        this.stepInput.jumpPressed = false;
        this.stepInput.slidePressed = false;
        this.stepInput.interactPressed = false;
      }
      this.stepInput.lookX = 0;
      this.stepInput.lookY = 0;
      this.controller.step(this.stepInput, FIXED_DT);
    }

    this.state.tick(FIXED_DT);
    this.postStep();
  }

  /** Checkpoints, hints, respawn and the finish line, evaluated every fixed step. */
  private postStep(): void {
    const s = this.controller.snapshot;

    if (this.checkpoints.atFinish(s.x, s.y, s.z)) {
      this.finishRun();
      return;
    }

    const cp = this.checkpoints.update(s.x, s.y, s.z);
    if (cp) {
      this.state.checkpoint = cp.id;
      this.hud.showCheckpoint(cp.name, cp.id, this.checkpoints.total - 1);
      this.audio.checkpoint();
    }

    // Hints: show once when a NEW hint becomes active, hide it after a few
    // seconds, and do not show it again until a different hint comes along.
    // (Comparing against the displayed text alone made a hint the player was
    // standing inside blink back on the step after it was hidden.)
    const hint = this.checkpoints.hintAt(s.x, s.y, s.z);
    if (hint && hint.text !== this.currentHint) {
      this.currentHint = hint.text;
      this.hintTimer = HINT_SECONDS;
      this.hud.showHint(hint.text);
    } else if (this.hintTimer > 0) {
      this.hintTimer -= FIXED_DT;
      if (this.hintTimer <= 0) this.hud.showHint(null);
    }
    if (this.awaitingLock && this.input.locked) {
      this.awaitingLock = false;
      this.hud.showHint(null);
    }

    const spawnY = this.checkpoints.spawn().y;
    if (s.y < KILL_PLANE_Y || s.y < spawnY - FALL_RESPAWN_DEPTH) {
      const sp = this.checkpoints.spawn();
      this.controller.respawn(sp.x, sp.y, sp.z, sp.yaw);
      this.fpsCamera.reset(this.controller.snapshot);
      this.hud.flashRespawn();
      this.syncRunnerToPlayer();
    }
  }

  /** Put the autopilot back on the nearest route node (used after a respawn). */
  private syncRunnerToPlayer(): void {
    const s = this.controller.snapshot;
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < LEVEL.route.length; i++) {
      const p = LEVEL.route[i].pos;
      const d = (p[0] - s.x) * (p[0] - s.x) + (p[2] - s.z) * (p[2] - s.z);
      if (d < bestD) { bestD = d; best = i; }
    }
    this.runner.reset(best);
  }

  /* ================================================================== */
  /* rendering                                                           */
  /* ================================================================== */

  private render(dt: number, alpha: number): void {
    this.renderer.info.reset();
    const playing = this.state.phase === 'playing';

    if (playing || this.state.phase === 'paused') {
      const snap = this.controller.getInterpolated(alpha, this.renderSnap);
      this.fpsCamera.update(snap, dt);
      this.body.update(snap, dt);
      this.updateHud(snap);
      this.fitShadowCamera(snap.x, snap.y, snap.z);

      // Drain the simulation's events once per frame into everything that reacts.
      const events = this.controller.events;
      for (let i = 0; i < events.length; i++) {
        this.fpsCamera.onEvent(events[i]);
        this.body.onEvent(events[i]);
        this.audio.handle(events[i]);
      }
      events.length = 0;

      const windLevel = clamp((snap.speed - WALK_SPEED * 0.7) / (SPRINT_SPEED - WALK_SPEED * 0.7), 0, 1);
      this.audio.setWind(playing ? windLevel : 0);
    } else {
      this.controller.events.length = 0;
      this.updateMenuCamera(dt);
    }

    this.sky.update(dt);
    this.markers.update(this.elapsed, this.checkpoints.active);

    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }

  private updateHud(snap: PlayerSnapshot): void {
    this.hud.setTime(this.state.time);
    this.hud.setSpeed(snap.speed);
    this.hud.setState(snap.state, snap.sprinting);
    this.hud.setStats(this.fpsEstimate, this.settings.showStats);

    // Progress is the furthest route node reached, so it never goes backwards.
    const route = LEVEL.route;
    let nearest = 0;
    let bestD = Infinity;
    for (let i = 0; i < route.length; i++) {
      const p = route[i].pos;
      const d = (p[0] - snap.x) * (p[0] - snap.x) + (p[2] - snap.z) * (p[2] - snap.z);
      if (d < bestD) { bestD = d; nearest = i; }
    }
    const p = nearest / Math.max(1, route.length - 1);
    if (p > this.progress) {
      this.progress = p;
      this.hud.setProgress(p);
    }
  }

  /**
   * Keep the shadow frustum centred just ahead of the player. A single frustum
   * covering the whole 270 m level would give ~0.13 m shadow texels; this gives
   * ~0.045 m, which is what makes the rooftop shadows read crisp.
   */
  private fitShadowCamera(x: number, y: number, z: number): void {
    const t = this.sun.target;
    t.position.set(x, y, z);
    t.updateMatrixWorld();
    this.sun.position.set(
      x + SUN_DIRECTION[0] * SUN_DISTANCE,
      y + SUN_DIRECTION[1] * SUN_DISTANCE,
      z + SUN_DIRECTION[2] * SUN_DISTANCE
    );
    this.sun.updateMatrixWorld();
    this.sun.shadow.camera.updateProjectionMatrix();
  }

  /** Slow drift over the start of the level while the main menu is open. */
  private updateMenuCamera(_dt: number): void {
    const cam = LEVEL.menuCamera;
    const a = this.elapsed * 0.045;
    const radius = 13;
    this.camera.position.set(
      cam.pos[0] + Math.cos(a) * radius,
      cam.pos[1] + Math.sin(a * 0.7) * 1.6,
      cam.pos[2] + Math.sin(a) * radius
    );
    this.camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
    if (this.camera.fov !== 68) {
      this.camera.fov = 68;
      this.camera.updateProjectionMatrix();
    }
    this.fitShadowCamera(cam.target[0], cam.target[1], cam.target[2]);
  }

  /* ================================================================== */
  /* events                                                              */
  /* ================================================================== */

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    // EffectComposer.setSize already forwards width*pixelRatio to every pass, so
    // resizing the bloom pass again here would undo that and quietly drop the
    // post chain to logical resolution. Just keep the ratio in sync (browser
    // zoom changes it) and let the composer do the rest.
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
  };

  private readonly onVisibility = (): void => {
    if (document.hidden && this.state.phase === 'playing') this.pause();
  };

  private readonly onCanvasPointerDown = (): void => {
    // Clicking the view during play re-captures the mouse after an Esc.
    if (this.state.phase === 'playing' && !this.input.locked) {
      this.audio.resume();
      this.input.requestLock();
    }
  };

  /* ================================================================== */
  /* test hook                                                           */
  /* ================================================================== */

  /**
   * A small automation surface used by tests/browser.test.mjs. It drives the
   * same code paths a player does - it does not bypass the simulation - and it
   * adds no behaviour the player can reach by accident.
   */
  private installTestHook(): void {
    const hook = {
      start: () => this.startRun(),
      restartLevel: () => this.restartLevel(),
      autopilot: (on: boolean) => {
        this.autopilotOn = !!on;
        if (on) {
          if (this.state.phase === 'menu' || this.state.phase === 'finished') this.startRun();
          this.syncRunnerToPlayer();
        }
      },
      snapshot: () => {
        const s = this.controller.snapshot;
        return {
          x: s.x, y: s.y, z: s.z,
          vx: s.vx, vy: s.vy, vz: s.vz,
          yaw: s.yaw, pitch: s.pitch,
          state: s.state, grounded: s.grounded, speed: s.speed,
        };
      },
      state: () => this.state.phase,
      time: () => this.state.time,
      checkpoint: () => this.checkpoints.active,
      finished: () => this.state.phase === 'finished',
      teleport: (x: number, y: number, z: number, yaw: number) => {
        this.controller.respawn(x, y, z, yaw);
        this.fpsCamera.reset(this.controller.snapshot);
      },
      fps: () => this.fpsEstimate,
      setTimeScale: (s: number) => { this.timeScale = clamp(s, 0.1, 8); },
      /**
       * Advance the simulation by `seconds` of game time synchronously, without
       * rendering. Identical code path to play - same fixed steps, checkpoints,
       * respawns and finish detection - it simply skips drawing, so a headless
       * run is not bottlenecked by software rasterisation. Capped per call so it
       * can never lock the page up.
       */
      advance: (seconds: number) => {
        if (this.state.phase !== 'playing') return this.state.time;
        const budget = clamp(seconds, 0, 5);
        const steps = Math.floor(budget / FIXED_DT);
        for (let i = 0; i < steps; i++) {
          if (this.state.phase !== 'playing') break;
          this.fixedStep(i === 0);
        }
        return this.state.time;
      },
      renderInfo: () => ({
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        programs: this.renderer.info.programs?.length ?? 0,
      }),
      sensitivityBase: MOUSE_SENSITIVITY_BASE,
    };
    (window as unknown as Record<string, unknown>).__rf = hook;
  }
}

function copyInput(src: InputState, dst: InputState): void {
  dst.forward = src.forward;
  dst.back = src.back;
  dst.left = src.left;
  dst.right = src.right;
  dst.jump = src.jump;
  dst.jumpPressed = src.jumpPressed;
  dst.sprint = src.sprint;
  dst.slide = src.slide;
  dst.slidePressed = src.slidePressed;
  dst.interact = src.interact;
  dst.interactPressed = src.interactPressed;
  dst.lookX = 0;
  dst.lookY = 0;
}
