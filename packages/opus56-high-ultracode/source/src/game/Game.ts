import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { Input } from '../input/Input.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { PlayerController } from '../player/PlayerController.ts';
import type { PlayerInput } from '../player/PlayerController.ts';
import type { PlayerEvent, PlayerView } from '../player/PlayerState.ts';
import { TUNING } from '../player/Tuning.ts';
import { AdaptiveResolution } from '../render/AdaptiveResolution.ts';
import { RenderPipeline } from '../render/RenderPipeline.ts';
import { Sun } from '../render/Sun.ts';
import type { HUD } from '../ui/HUD.ts';
import type { Menu, MenuActions } from '../ui/Menu.ts';
import { createFog, SKY_LIGHT } from '../world/Atmosphere.ts';
import { Checkpoints } from '../world/Checkpoints.ts';
import { createCity } from '../world/CityGenerator.ts';
import { CollisionWorld } from '../world/CollisionWorld.ts';
import { addColliders, HINTS, ROOFS, ZIPLINES } from '../world/Course.ts';
import type { HintZone } from '../world/Course.ts';
import { Level } from '../world/Level.ts';
import { createMaterials, disposeMaterials } from '../world/Materials.ts';
import type { MaterialSet } from '../world/Materials.ts';
import { Sky } from '../world/Sky.ts';
import { RunState } from './GameState.ts';
import type { Phase } from './GameState.ts';
import { saveSettings } from './Settings.ts';
import type { Settings } from './Settings.ts';

/** Physics steps allowed per frame; a longer stall slows the game instead of freezing it. */
const MAX_STEPS_PER_FRAME = 16;
/** Falling this far below the last floor starts the fade, and then the respawn. */
const FALL_FADE_START = 5;
const FALL_RESPAWN = 11;

/** Owns every system and runs the frame loop: input, fixed-step physics, camera, picture. */
export class Game implements MenuActions {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly pipeline: RenderPipeline;
  private readonly sun: Sun;
  private readonly sky: Sky;
  private readonly city: ReturnType<typeof createCity>;
  private readonly materials: MaterialSet;
  private readonly level: Level;
  private readonly checkpoints = new Checkpoints();
  private readonly player: PlayerController;
  private readonly view: PlayerView = createView();
  private readonly eyes: FirstPersonCamera;
  private readonly playerBody = new PlayerBody();
  private readonly input: Input;
  private readonly stepInput: PlayerInput = createInput();
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly settings: Settings;
  private readonly run = new RunState();
  private readonly listeners = new AbortController();

  private phase: Phase = 'menu';
  private accumulator = 0;
  private lastFrame = 0;
  private elapsed = 0;
  /** Height of the last floor (or cable) the runner was on. */
  private safeY = 0;
  private fade = 0;
  private falling = false;
  private hint: HintZone | null = null;
  private speedBlur = 0;
  private readonly resolution = new AdaptiveResolution();
  /** Quality the picture is currently set up for. */
  private appliedQuality: Settings['quality'] | null = null;
  /** True from asking for the pointer until the browser answers. */
  private entering = false;
  private frameHandle = 0;

  constructor(canvas: HTMLCanvasElement, hud: HUD, menu: Menu, settings: Settings) {
    this.hud = hud;
    this.menu = menu;
    this.settings = settings;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // The final pass of the pipeline does the tone mapping.
    this.renderer.toneMapping = THREE.NoToneMapping;

    const world = new CollisionWorld();
    addColliders(world);
    this.player = new PlayerController(world, ZIPLINES);
    this.eyes = new FirstPersonCamera(window.innerWidth / window.innerHeight);

    this.materials = createMaterials();
    this.sky = new Sky(this.renderer);
    this.sun = new Sun(4096);
    this.level = new Level(this.materials);
    this.city = createCity({ materials: this.materials, keepOut: ROOFS.filter((roof) => roof.base === undefined) });
    this.scene.fog = createFog();
    this.scene.environment = this.sky.environment;
    this.scene.environmentIntensity = SKY_LIGHT.environmentIntensity;
    this.eyes.camera.add(this.playerBody.armsRoot);
    this.scene.add(
      this.sky.object, this.sun.object, this.level.object, this.city.object,
      this.checkpoints.object, this.playerBody.legsRoot, this.eyes.camera);
    this.pipeline = new RenderPipeline(this.renderer, this.scene, this.eyes.camera);

    this.input = new Input(canvas, {
      lockChanged: (locked) => this.onLockChanged(locked),
      lockFailed: () => this.onLockFailed(),
      restart: () => this.restartFromCheckpoint(),
    });
    const { signal } = this.listeners;
    window.addEventListener('resize', () => this.resize(), { signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    }, { signal });
    window.addEventListener('beforeunload', (event) => {
      // Ctrl+W while sliding would close the tab; this gives a chance to stay.
      if (this.phase === 'playing') event.preventDefault();
    }, { signal });

    this.applySettings();
    this.resetRun();
    this.showMainMenu();
    // Compile shaders now rather than on the first frame that needs them.
    this.renderer.compile(this.scene, this.eyes.camera);
    this.frameHandle = requestAnimationFrame(this.frame);
  }

  dispose(): void {
    cancelAnimationFrame(this.frameHandle);
    this.listeners.abort();
    this.input.dispose();
    this.audio.dispose();
    this.level.dispose();
    this.city.dispose();
    this.checkpoints.dispose();
    this.playerBody.dispose();
    this.sky.dispose();
    this.sun.dispose();
    this.pipeline.dispose();
    disposeMaterials(this.materials);
    this.renderer.dispose();
  }

  // ------------------------------------------------------------ menu actions

  start(): void {
    this.resetRun();
    void this.enterPlay();
  }

  resume(): void {
    void this.enterPlay();
  }

  restartRun(): void {
    this.start();
  }

  restartCheckpoint(): void {
    this.restartFromCheckpoint();
    void this.enterPlay();
  }

  quit(): void {
    this.showMainMenu();
  }

  settingsChanged(settings: Settings): void {
    Object.assign(this.settings, settings);
    saveSettings(this.settings);
    this.applySettings();
    if (!this.settings.fullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  uiSound(kind: 'hover' | 'click'): void {
    // Browsers only allow sound after a click or key press; hovering is not enough.
    if (kind === 'click') this.audio.unlock();
    this.audio.ui(kind);
  }

  // -------------------------------------------------------------------- flow

  /** Locks the pointer; the game starts moving once the browser confirms. */
  private async enterPlay(): Promise<void> {
    this.entering = true;
    this.audio.unlock();
    this.menu.setMessage(null);
    if (this.settings.fullscreen) await enterFullscreen();
    // The player may have chosen "Quit to menu" in the meantime.
    if (!this.entering) return;
    if (this.input.locked) this.onLockChanged(true);
    else await this.input.lock();
  }

  private onLockChanged(locked: boolean): void {
    if (!locked) {
      this.pause();
      return;
    }
    if (!this.entering) {
      this.input.unlock();
      return;
    }
    this.entering = false;
    this.menu.setMessage(null);
    this.phase = 'playing';
    this.playerBody.setVisible(true);
    this.input.clearPresses();
    this.input.enabled = true;
    this.accumulator = 0;
    this.menu.show('none');
    this.hud.setVisible(true);
    this.audio.setPaused(false);
  }

  private onLockFailed(): void {
    if (!this.entering) return;
    this.entering = false;
    // Browsers refuse a new lock for about a second after Esc.
    if (this.phase === 'menu') this.menu.setMessage('The browser did not release the mouse yet. Press Start again.');
    else {
      if (this.phase !== 'finished') this.menu.show('pause');
      this.menu.setMessage('The browser needs a moment after Esc. Press Resume again.');
    }
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.enabled = false;
    this.input.release();
    this.input.unlock();
    this.audio.setPaused(true);
    this.hud.setVisible(false);
    this.menu.show('pause');
  }

  private showMainMenu(): void {
    this.phase = 'menu';
    this.entering = false;
    this.menu.setMessage(null);
    this.input.enabled = false;
    this.input.unlock();
    this.audio.setPaused(true);
    this.hud.setVisible(false);
    this.playerBody.setVisible(false);
    this.menu.setBest(this.run.best);
    this.menu.show('main');
  }

  private finish(): void {
    this.phase = 'finished';
    this.input.enabled = false;
    this.input.release();
    this.input.unlock();
    this.audio.finish();
    this.hud.setVisible(false);
    this.menu.showFinish(this.run.finish(this.checkpoints.list.length));
  }

  private resetRun(): void {
    this.run.reset();
    this.checkpoints.showProgress(0);
    this.hud.reset();
    this.hint = null;
    this.placeAtCheckpoint();
  }

  private restartFromCheckpoint(): void {
    if (this.run.checkpoint === 0) {
      this.resetRun();
      return;
    }
    this.placeAtCheckpoint();
    this.fade = Math.max(this.fade, 0.6);
    this.audio.respawn();
  }

  private placeAtCheckpoint(): void {
    const { x, y, z, yaw } = this.checkpoints.list[this.run.checkpoint];
    this.player.respawn(x, y, z, yaw);
    this.input.setView(yaw, 0);
    this.input.clearPresses();
    this.player.writeView(this.view, 1);
    this.eyes.reset(this.view);
    this.accumulator = 0;
    this.safeY = y;
    this.falling = false;
    this.speedBlur = 0;
  }

  // -------------------------------------------------------------- frame loop

  private readonly frame = (now: number): void => {
    this.frameHandle = requestAnimationFrame(this.frame);
    const dt = Math.min(0.25, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.update(dt);
    this.pipeline.render();
    this.adaptResolution(dt);
  };

  private update(dt: number): void {
    this.elapsed += this.phase === 'paused' ? 0 : dt;
    if (this.phase === 'menu') {
      this.updateMenuCamera();
    } else if (this.phase !== 'paused') {
      this.simulate(dt);
      this.updatePresentation(dt);
    }
    const { camera } = this.eyes;
    this.sky.update(camera.position, this.elapsed);
    this.level.update(this.elapsed);
    this.city.update(dt, this.elapsed);
    this.sun.follow(camera.position, camera.rotation.y);
  }

  /** Advances physics in fixed steps, so movement is the same at any frame rate. */
  private simulate(dt: number): void {
    this.accumulator = Math.min(this.accumulator + dt, MAX_STEPS_PER_FRAME * TUNING.step);
    while (this.accumulator >= TUNING.step) {
      this.accumulator -= TUNING.step;
      this.step(TUNING.step);
    }
  }

  private step(dt: number): void {
    if (this.phase === 'playing' && !this.run.started && this.input.wantsToMove) this.run.started = true;
    this.input.sample(this.stepInput);
    this.player.step(dt, this.stepInput);
    this.player.drainEvents(this.onPlayerEvent);
    if (this.phase !== 'playing') return;

    const { body, mode } = this.player;
    this.run.tick(dt, body.speed);
    if (body.grounded || mode === 'zipline' || mode === 'wallrun') {
      this.safeY = body.y;
      this.falling = false;
    }
    this.checkProgress();
    this.checkFall();
  }

  private checkProgress(): void {
    const { body } = this.player;
    if (this.checkpoints.crossedFinish(body.x, body.y, body.z)) {
      this.finish();
      return;
    }
    const index = this.checkpoints.reached(this.run.checkpoint, body.x, body.y, body.z);
    if (index === null) return;
    const { name } = this.checkpoints.list[index];
    const split = this.run.reachCheckpoint(index, name);
    this.checkpoints.showProgress(index);
    this.hud.notifyCheckpoint(name, split.time, split.delta);
    this.audio.checkpoint();
  }

  private checkFall(): void {
    const drop = this.safeY - this.player.body.y;
    if (!this.falling && drop > FALL_FADE_START && this.player.mode === 'air') {
      this.falling = this.player.body.world.groundAt(
        this.player.body.x, this.player.body.z, 1, this.safeY - 20, this.player.body.y) === null;
      if (this.falling) this.audio.fall();
    }
    if (drop < FALL_RESPAWN) return;
    this.run.falls++;
    this.placeAtCheckpoint();
    this.fade = 1;
    this.audio.respawn();
  }

  private readonly onPlayerEvent = (event: PlayerEvent): void => {
    this.eyes.onEvent(event);
    this.playerBody.onEvent(event);
    this.audio.handle(event);
  };

  /** Everything that only affects what is seen and heard. */
  private updatePresentation(dt: number): void {
    const { view, eyes } = this;
    this.player.writeView(view, this.accumulator / TUNING.step);
    // Aim is applied straight from the mouse, not at the physics rate.
    view.yaw = this.input.yaw;
    view.pitch = this.input.pitch;
    eyes.update(dt, view);
    this.playerBody.legsRoot.position.set(view.x, view.y, view.z);
    this.playerBody.legsRoot.rotation.y = view.yaw;
    this.playerBody.update(dt, view, eyes.reducedMotion);
    this.audio.update(dt, view);

    const rush = Math.min(1, Math.max(0, (view.speed - 8.2) / 6));
    this.speedBlur += ((eyes.reducedMotion ? 0 : rush) - this.speedBlur) * (1 - Math.exp(-5 * dt));
    this.pipeline.speedBlur = this.speedBlur;

    this.fade = this.falling ? Math.min(1, this.fade + dt * 2.6) : Math.max(0, this.fade - dt * 2.8);
    this.hud.setFade(this.fade);
    if (this.phase !== 'playing') return;
    this.hud.update({
      time: this.run.time,
      speed: view.speed,
      maxSpeed: TUNING.slideMaxBoosted,
      progress: this.run.checkpoint / this.checkpoints.list.length,
      checkpoint: this.run.checkpoint,
      checkpointCount: this.checkpoints.list.length - 1,
    });
    this.hud.setPrompt(this.player.availableAction());
    this.updateHint();
  }

  private updateHint(): void {
    const { x, y, z } = this.view;
    const zone = this.view.mode === 'zipline' ? null : HINTS.find((hint) =>
      x > hint.minX && x < hint.maxX && z > hint.minZ && z < hint.maxZ && y > this.safeY - 3) ?? null;
    if (zone === this.hint) return;
    this.hint = zone;
    this.hud.setHint(zone);
  }

  /** Slow drift over the first rooftop behind the main menu. */
  private updateMenuCamera(): void {
    const { camera } = this.eyes;
    const sway = this.settings.cameraMotion === 'reduced' ? 0 : this.elapsed * 0.11;
    camera.position.set(-6.5 + Math.sin(sway) * 1.6, 4.4 + Math.sin(sway * 0.7) * 0.3, -3 + Math.cos(sway) * 1.2);
    camera.rotation.set(-0.13, -0.3 + Math.sin(sway * 0.8) * 0.05, 0);
    camera.fov = 58;
    camera.updateProjectionMatrix();
    this.pipeline.speedBlur = 0;
    this.hud.setFade(0);
  }

  // ----------------------------------------------------------------- display

  private applySettings(): void {
    const { settings } = this;
    this.input.sensitivity = settings.sensitivity;
    this.input.invertY = settings.invertY;
    this.input.autoSprint = settings.autoSprint;
    this.eyes.baseFov = settings.fov;
    this.eyes.reducedMotion = settings.cameraMotion === 'reduced';
    this.audio.setVolume(settings.volume);
    if (settings.quality === this.appliedQuality) return;
    this.appliedQuality = settings.quality;
    const low = settings.quality === 'low';
    this.sun.setShadowMapSize(low ? 2048 : 4096);
    this.pipeline.configure({ samples: low ? 2 : 4, glow: !low });
    this.resolution.reset();
    this.resize();
  }

  private resize(): void {
    const { innerWidth: width, innerHeight: height } = window;
    const cap = this.settings.quality === 'low' ? 1 : this.settings.quality === 'high' ? 2 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, cap) * this.resolution.scale);
    this.renderer.setSize(width, height, false);
    this.eyes.camera.aspect = width / height;
    this.eyes.camera.updateProjectionMatrix();
    this.pipeline.resize();
  }

  /** On automatic quality, lowers the resolution when frames keep arriving late. */
  private adaptResolution(dt: number): void {
    if (this.settings.quality !== 'auto' || this.phase !== 'playing') return;
    if (this.resolution.update(dt)) this.resize();
  }
}

/** Full screen lets the page keep Ctrl+W; without it the game still works. */
async function enterFullscreen(): Promise<void> {
  if (document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    const { keyboard } = navigator as Navigator & { keyboard?: { lock(keys: string[]): Promise<void> } };
    await keyboard?.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'ControlLeft', 'ControlRight']);
  } catch {
    // Not allowed here (embedded page, browser policy): play in the window.
  }
}

function createInput(): PlayerInput {
  return {
    forward: 0, strafe: 0, sprint: false, jumpHeld: false, jumpPressed: false,
    slideHeld: false, slidePressed: false, actionPressed: false, yaw: 0, pitch: 0,
  };
}

function createView(): PlayerView {
  return {
    mode: 'ground', modeTime: 0, actionProgress: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    speed: 0, strafeSpeed: 0, yaw: 0, pitch: 0, grounded: true, crouched: false,
    strideDistance: 0, wallSide: 0, height: TUNING.standHeight,
  };
}
