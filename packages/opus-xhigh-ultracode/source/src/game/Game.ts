import * as THREE from 'three';
import { RenderPipeline } from './RenderPipeline';
import { GameState } from './GameState';
import { Input, type Action } from './Input';
import type { Settings } from './types';
import { createMaterials, disposeMaterials, type MaterialLibrary } from '../world/Materials';
import { Environment } from '../world/Environment';
import { CityGenerator } from '../world/CityGenerator';
import { Level, SECTION_NAMES, type HintDef } from '../world/Level';
import { Checkpoints } from '../world/Checkpoints';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

/** Physics runs at a fixed 120 Hz regardless of the display refresh rate. */
const FIXED_DT = 1 / 120;
const MAX_STEPS_PER_FRAME = 12;

/** Input description used by the debug/test API. */
export interface DebugInput {
  forward?: boolean;
  back?: boolean;
  left?: boolean;
  right?: boolean;
  sprint?: boolean;
  jump?: boolean;
  slide?: boolean;
  vault?: boolean;
}

/**
 * Owns every subsystem and the main loop:
 * input -> fixed-step player simulation -> triggers (checkpoints / finish / falls)
 * -> presentation (camera effects, body, HUD, audio) -> render.
 */
export class Game {
  private readonly state = new GameState();
  private readonly pipeline: RenderPipeline;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly materials: MaterialLibrary;
  private readonly environment: Environment;
  private readonly level: Level;
  private readonly city: CityGenerator;
  private readonly checkpoints: Checkpoints;
  private readonly input: Input;
  private readonly player: PlayerController;
  private readonly fpCamera: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly gameRoot: HTMLElement;

  private accumulator = 0;
  private lastFrame = 0;
  private elapsed = 0;
  private rafId = 0;
  private awaitingLock = false;
  private lockWasAcquired = false;
  private currentHint: HintDef | null = null;
  private lastSection = -1;
  private respawnFade = 0;
  private readonly renderFeet = new THREE.Vector3();
  private readonly attractLook = new THREE.Vector3();
  private fpsFrames = 0;
  private fpsTime = 0;
  fps = 0;

  constructor(gameRoot: HTMLElement, uiRoot: HTMLElement) {
    this.gameRoot = gameRoot;
    const settings = this.state.settings;

    // Rendering core.
    this.pipeline = new RenderPipeline(gameRoot, settings.quality);
    const renderer = this.pipeline.renderer;
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 3200);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera); // first-person arms are parented to the camera

    // World.
    this.materials = createMaterials(renderer);
    this.environment = new Environment(this.scene, renderer, settings.quality);
    this.level = new Level(this.scene, this.materials);
    this.city = new CityGenerator(this.scene, this.materials);
    this.city.generate({
      exclusions: this.level.exclusions,
      center: { x: 0, z: -250 },
      radius: 1700,
      routeHeight: this.level.routeHeight,
      seed: 20261213,
    });
    this.checkpoints = new Checkpoints(this.level);

    // Player.
    this.input = new Input(renderer.domElement);
    this.player = new PlayerController(this.level.world);
    this.fpCamera = new FirstPersonCamera(this.camera, settings);
    this.body = new PlayerBody(this.scene, this.camera);
    this.body.setVisible(false);
    this.wirePlayerEvents();

    // UI.
    this.hud = new HUD(uiRoot);
    this.hud.setVisible(false);
    this.hud.setBest(this.state.bestTime);
    this.menu = new Menu(uiRoot, settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.resume();
        this.respawn(false);
      },
      onRestartRun: () => this.startRun(),
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });
    this.audio.setVolume(settings.volume);
    window.addEventListener('ui-sound', this.handleUiSound as EventListener);

    // Browser integration.
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    gameRoot.addEventListener('click', this.handleCanvasClick);
    this.pipeline.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.pipeline.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.input.onAction = (a) => this.handleAction(a);
    this.handleResize();

    // Attract mode behind the main menu.
    this.player.teleport(this.level.start.spawn.x, this.level.start.spawn.y, this.level.start.spawn.z, this.level.start.yaw);
    this.menu.showMain(this.state.bestTime);
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  // ===========================================================================
  // Run flow
  // ===========================================================================

  /** Start (or restart) a run from the start line. Called from a click handler. */
  startRun(): void {
    this.audio.unlock();
    this.requestLock();
    this.state.resetRun();
    this.checkpoints.reset();
    const s = this.level.start;
    this.player.teleport(s.spawn.x, s.spawn.y, s.spawn.z, s.yaw);
    this.fpCamera.onRespawn();
    // Drop the wind / scrape state left over from the previous run.
    this.audio.resetMovement();
    this.accumulator = 0;
    this.input.clearPressed();
    this.currentHint = null;
    this.lastSection = -1;
    this.hud.hideHint();
    this.hud.setTime(0);
    this.hud.setBest(this.state.bestTime);
    this.enterPlaying();
    this.hud.showMessage('GO', 'Reach the red beacon', 1400);
  }

  private enterPlaying(): void {
    this.state.phase = 'playing';
    this.menu.hide();
    this.hud.setVisible(true);
    this.body.setVisible(true);
    this.input.gameplayEnabled = true;
    this.audio.setPaused(false);
    const active = document.activeElement as HTMLElement | null;
    if (active && typeof active.blur === 'function') active.blur();
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.audio.unlock();
    this.requestLock();
    this.input.clearPressed();
    this.enterPlaying();
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.gameplayEnabled = false;
    this.awaitingLock = false;
    this.hud.setLockPrompt(false);
    this.audio.setPaused(true);
    this.input.exitPointerLock();
    this.menu.showPause();
  }

  private quitToMenu(): void {
    this.state.phase = 'menu';
    this.input.gameplayEnabled = false;
    this.input.exitPointerLock();
    this.awaitingLock = false;
    this.hud.setLockPrompt(false);
    this.hud.setVisible(false);
    this.body.setVisible(false);
    this.audio.setPaused(true);
    this.menu.showMain(this.state.bestTime);
  }

  private finish(): void {
    const result = this.state.finishRun();
    this.state.phase = 'finished';
    this.input.gameplayEnabled = false;
    this.audio.finish();
    this.audio.setPaused(true);
    this.hud.flash('finish');
    this.hud.setLockPrompt(false);
    this.hud.setVisible(false);
    this.body.setVisible(false);
    this.awaitingLock = false;
    this.input.exitPointerLock();
    this.hud.setBest(this.state.bestTime);
    this.menu.showFinish(result);
  }

  /** Respawn at the active checkpoint. `fell` counts a fall. */
  private respawn(fell: boolean): void {
    const cp = this.checkpoints.active;
    this.player.teleport(cp.spawn.x, cp.spawn.y, cp.spawn.z, cp.yaw);
    this.fpCamera.onRespawn();
    this.input.clearPressed();
    this.accumulator = 0;
    if (fell) this.state.falls++;
    this.respawnFade = 1;
    this.hud.flash('respawn');
    this.audio.respawn();
  }

  private applySettings(settings: Settings): void {
    const prev = this.state.settings;
    this.state.setSettings(settings);
    const s = this.state.settings;
    this.fpCamera.setSettings(s);
    this.audio.setVolume(s.volume);
    if (s.quality !== prev.quality) {
      this.pipeline.setQuality(s.quality);
      this.environment.setQuality(s.quality);
      this.handleResize();
    }
  }

  // ===========================================================================
  // Main loop
  // ===========================================================================

  private readonly frame = (now: number): void => {
    this.rafId = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.elapsed += dt;
    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 0.5) {
      this.fps = this.fpsFrames / this.fpsTime;
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }

    const phase = this.state.phase;
    if (phase === 'playing') {
      this.updatePlaying(dt);
    } else if (phase === 'menu') {
      this.updateAttract(dt);
    }
    this.level.update(this.elapsed);
    this.environment.update(this.camera.position, dt);
    this.hud.update(dt);
    this.audio.update(dt);
    this.pipeline.setSpeedEffect(phase === 'playing' ? this.fpCamera.speedEffect(this.player.getPose()) : 0);
    this.pipeline.render(this.scene, this.camera);
  };

  private updatePlaying(dt: number): void {
    const simulating = !this.awaitingLock || this.input.simulated;

    // Mouse look at render rate for minimal latency.
    const mouse = this.input.consumeMouse();
    if (simulating) this.fpCamera.applyMouse(mouse.dx, mouse.dy, this.player);

    if (simulating) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
        this.fixedUpdate(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
        if (this.state.phase !== 'playing') break;
      }
      // Never spiral: drop time we could not simulate.
      if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;
    }
    if (this.state.phase !== 'playing') return;

    this.present(dt, this.accumulator / FIXED_DT);
  }

  /** One fixed simulation step. Public through the debug API. */
  private fixedUpdate(dt: number): void {
    const player = this.player;
    player.update(dt, this.input);

    // The timer starts with the first movement.
    if (!this.state.timerRunning && this.checkpoints.current === 0 && this.state.runTime === 0) {
      if (player.horizontalSpeed > 0.3 || player.mode !== 'ground') this.state.timerRunning = true;
    }
    if (this.state.timerRunning) this.state.runTime += dt;

    const pos = player.position;
    const reached = this.checkpoints.update(pos);
    if (reached) {
      this.state.checkpoint = reached.index;
      this.hud.showCheckpoint(reached.name);
      this.hud.flash('checkpoint');
      this.audio.checkpoint();
    }

    const fm = this.level.finishMin;
    const fx = this.level.finishMax;
    if (pos.x >= fm.x && pos.x <= fx.x && pos.y >= fm.y && pos.y <= fx.y && pos.z >= fm.z && pos.z <= fx.z) {
      this.finish();
      return;
    }

    if (pos.y < this.level.killYAt(pos.z)) this.respawn(true);
  }

  /** Per-frame presentation: interpolated camera, body, HUD, continuous audio. */
  private present(dt: number, alpha: number): void {
    const player = this.player;
    const pose = player.getPose();
    this.renderFeet.copy(player.prevPos).lerp(player.position, Math.min(1, alpha));
    this.fpCamera.update(dt, player, this.renderFeet, pose);
    this.body.update(dt, pose, this.renderFeet, player.yaw, this.state.settings.cameraMotion);

    // HUD.
    this.hud.setTime(this.state.runTime);
    this.hud.setSpeed(pose.speed);
    const zone = this.level.sectionAt(player.position.z);
    const cpSection = this.checkpoints.active.section;
    const section = Math.max(zone, cpSection);
    if (section !== this.lastSection) {
      this.lastSection = section;
      this.state.section = section;
      this.hud.setSection(section + 1, SECTION_NAMES.length, SECTION_NAMES[section]);
    }
    const hint = this.level.hintAt(player.position.x, player.position.z);
    if (hint !== this.currentHint) {
      this.currentHint = hint;
      if (hint) this.hud.showHint(hint.text, hint.keys);
      else this.hud.hideHint();
    }
    const action = player.contextAction;
    this.hud.setActionPrompt(action === 'vault' ? 'VAULT' : action === 'climb' ? 'CLIMB' : null, 'E');

    // Continuous audio.
    this.audio.setWind(Math.hypot(pose.speed, pose.verticalSpeed * 0.8), !pose.grounded);
    if (pose.mode === 'slide') this.audio.setSlideIntensity(pose.speed);
    this.respawnFade = Math.max(0, this.respawnFade - dt * 2);
  }

  /** Slow fly-over of the course behind the main menu. */
  private updateAttract(dt: number): void {
    void dt;
    const t = this.elapsed * 0.035;
    const u = (Math.sin(t) * 0.5 + 0.5) * 0.88 + 0.06; // ping-pong along the route
    const z = 30 - u * 520;
    // Fly above the course, clear of the wall-run towers (their tops are at
    // 90 m and 96 m).
    const x = 2 + 3 * Math.sin(t * 2.1);
    const y = 104 + 3 * Math.sin(t * 1.3);
    // Heading follows the direction of travel and pans smoothly across the
    // skyline at each turn-around instead of snapping.
    const heading = Math.PI * (0.5 - 0.5 * Math.tanh(3 * Math.cos(t)));
    const fx = Math.sin(heading);
    const fz = -Math.cos(heading);
    // Aim a little to the left of the route so the course sits in the part
    // of the screen the menu panel does not cover (right vector = (-fz, fx)).
    this.camera.position.set(x, y, z);
    this.attractLook.set(x + fx * 110 + fz * 17, 56, z + fz * 110 - fx * 17);
    this.camera.lookAt(this.attractLook);
    const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.state.settings.fov) / 2) / this.camera.aspect));
    if (Math.abs(this.camera.fov - vfov) > 0.01) {
      this.camera.fov = vfov;
      this.camera.updateProjectionMatrix();
    }
  }

  // ===========================================================================
  // Events
  // ===========================================================================

  private wirePlayerEvents(): void {
    const audio = this.audio;
    const cam = this.fpCamera;
    this.player.events = {
      jump: (kind) => {
        audio.jump();
        cam.onJump(kind);
      },
      land: (impact, kind) => {
        if (kind === 'roll') audio.roll();
        else audio.land(impact);
        cam.onLand(impact, kind);
      },
      footstep: (surface, speed) => audio.footstep(speed, surface),
      slideStart: () => audio.slideStart(),
      slideEnd: () => audio.slideStop(),
      wallRunStart: () => audio.wallRunStart(),
      wallRunEnd: () => audio.wallRunStop(),
      wallStep: () => audio.wallStep(),
      vault: () => audio.vault(),
      climb: () => audio.mantle(),
      stepUp: (h) => cam.onStepUp(h),
    };
  }

  private handleAction(action: Action): void {
    const phase = this.state.phase;
    if (action === 'pause') {
      if (phase === 'playing') this.pause();
      return;
    }
    if (action === 'restart') {
      if (phase === 'playing') this.respawn(false);
      // The pause menu advertises R on "Restart from checkpoint". A keydown is a
      // user activation, so resume() may request pointer lock here.
      else if (phase === 'paused' && !this.menu.controlsOpen) {
        this.resume();
        this.respawn(false);
      }
    }
  }

  private requestLock(): void {
    this.awaitingLock = false;
    void this.input.requestPointerLock().then((ok) => {
      if (!ok && this.state.phase === 'playing' && !this.input.pointerLocked) {
        this.awaitingLock = true;
        this.hud.setLockPrompt(true);
      }
    });
  }

  private readonly handlePointerLockChange = (): void => {
    if (this.input.pointerLocked) {
      this.lockWasAcquired = true;
      this.awaitingLock = false;
      this.hud.setLockPrompt(false);
      return;
    }
    // Lock lost while playing (Esc or focus loss): pause like a desktop game.
    if (this.state.phase === 'playing' && this.lockWasAcquired) this.pause();
  };

  private readonly handleCanvasClick = (): void => {
    if (this.state.phase === 'playing' && !this.input.pointerLocked) {
      this.audio.unlock();
      this.requestLock();
    }
  };

  private readonly handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.pipeline.resize(w, h);
    this.fpCamera.setAspect(w / h);
    this.camera.updateProjectionMatrix();
  };

  private readonly handleWindowBlur = (): void => {
    if (this.state.phase === 'playing' && !this.input.simulated) this.pause();
  };

  private readonly handleVisibility = (): void => {
    if (document.hidden && this.state.phase === 'playing' && !this.input.simulated) this.pause();
  };

  // three.js already calls preventDefault on context loss so the context can be restored.
  private readonly handleContextLost = (): void => {
    // The screen freezes while the context is gone; don't let the run timer keep going.
    this.pause();
  };

  private readonly handleContextRestored = (): void => {
    // Runs after three's own restore handler. Render-target textures are not re-uploaded,
    // so the sky environment map has to be rendered again.
    this.environment.rebuildEnvironmentMap();
  };

  private readonly handleBeforeUnload = (e: BeforeUnloadEvent): void => {
    // Protects runs from Ctrl+W (Ctrl is the slide key) - the browser asks before closing.
    if (this.state.phase === 'playing' || this.state.phase === 'paused') {
      e.preventDefault();
      e.returnValue = '';
    }
  };

  private readonly handleUiSound = (e: CustomEvent<string>): void => {
    if (e.detail === 'hover') this.audio.uiHover();
    else {
      // Clicks are dispatched synchronously inside a real click/change handler
      // (a user gesture), so the AudioContext can be created here; this also
      // makes the very first Start click audible.
      this.audio.unlock();
      this.audio.uiClick();
    }
  };

  // ===========================================================================
  // Debug / automated test API (window.__redline)
  // ===========================================================================

  debugState() {
    const p = this.player;
    return {
      phase: this.state.phase,
      pos: { x: +p.position.x.toFixed(3), y: +p.position.y.toFixed(3), z: +p.position.z.toFixed(3) },
      vel: { x: +p.velocity.x.toFixed(3), y: +p.velocity.y.toFixed(3), z: +p.velocity.z.toFixed(3) },
      speed: +p.horizontalSpeed.toFixed(3),
      mode: p.mode,
      grounded: p.body.grounded,
      height: p.body.height,
      yaw: p.yaw,
      pitch: p.pitch,
      checkpoint: this.checkpoints.current,
      section: this.state.section,
      time: +this.state.runTime.toFixed(3),
      timerRunning: this.state.timerRunning,
      falls: this.state.falls,
      best: this.state.bestTime,
      contextAction: p.contextAction,
      fps: +this.fps.toFixed(1),
      locked: this.input.pointerLocked,
      menu: this.menu.current,
    };
  }

  /** Starts a run without pointer lock (tests). */
  debugStart(): void {
    this.startRun();
    this.awaitingLock = false;
    this.hud.setLockPrompt(false);
  }

  debugTeleport(x: number, y: number, z: number, yaw = 0, checkpoint?: number): void {
    if (checkpoint !== undefined) this.checkpoints.force(checkpoint);
    this.player.teleport(x, y, z, yaw);
    this.fpCamera.onRespawn();
  }

  /**
   * Steps the fixed simulation synchronously with scripted input.
   * `press` lists actions pressed on the first step. `yaw`/`pitch` optionally set the view first.
   * Stops early when the phase leaves 'playing'. Returns a compact trace.
   */
  debugSimulate(seconds: number, held: DebugInput, press: Action[] = [], view?: { yaw?: number; pitch?: number }) {
    if (view?.yaw !== undefined) this.player.yaw = view.yaw;
    if (view?.pitch !== undefined) this.player.pitch = view.pitch;
    const steps = Math.round(seconds / FIXED_DT);
    const trace: { t: number; x: number; y: number; z: number; mode: string; speed: number }[] = [];
    const modes = new Set<string>();
    const falls0 = this.state.falls;
    this.input.setSim({ held: { ...held } }, press);
    try {
      for (let i = 0; i < steps; i++) {
        if (this.state.phase !== 'playing') break;
        this.fixedUpdate(FIXED_DT);
        modes.add(this.player.mode);
        if (i % 12 === 0) {
          const p = this.player.position;
          trace.push({ t: +(i * FIXED_DT).toFixed(2), x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), mode: this.player.mode, speed: +this.player.horizontalSpeed.toFixed(2) });
        }
      }
    } finally {
      this.input.setSim(null);
    }
    this.present(0, 1);
    return { state: this.debugState(), modes: [...modes], fell: this.state.falls - falls0, trace };
  }

  /** Renders one frame immediately (for screenshots in tests). */
  debugRender(): void {
    this.present(1 / 60, 1);
    this.environment.update(this.camera.position, 1 / 60);
    this.pipeline.render(this.scene, this.camera);
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    window.removeEventListener('ui-sound', this.handleUiSound as EventListener);
    this.gameRoot.removeEventListener('click', this.handleCanvasClick);
    this.pipeline.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.pipeline.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.input.dispose();
    this.body.dispose();
    this.city.dispose();
    this.level.dispose();
    this.environment.dispose();
    disposeMaterials(this.materials);
    this.audio.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.pipeline.dispose();
  }
}
