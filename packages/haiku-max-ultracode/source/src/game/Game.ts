import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LEVEL_LAYOUT } from '../world/LevelLayout.js';
import { CollisionWorld } from '../world/CollisionWorld.js';
import { CheckpointTracker, hintFor, overlapsZone } from '../world/Checkpoints.js';
import { buildLevel, updateRunnerVision, type RouteMarker } from '../world/LevelBuilder.js';
import { buildCityBackdrop, buildSky } from '../world/CityBackdrop.js';
import { createMaterials } from '../render/Materials.js';
import { PlayerController, type PlayerEvent } from '../player/PlayerController.js';
import { boundsOf } from '../player/PlayerPhysics.js';
import { FirstPersonCamera, damp } from '../player/FirstPersonCamera.js';
import { InputController } from '../input/InputController.js';
import { AudioManager } from '../audio/AudioManager.js';
import { HUD } from '../ui/HUD.js';
import { Menu, type MenuCallbacks } from '../ui/Menu.js';
import {
  RunState,
  loadBestTime,
  loadSettings,
  saveBestTime,
  saveSettings,
  type GameSettings,
  type KeyValueStorage,
} from './GameState.js';

/** Physics runs at a fixed 120 Hz, so movement does not depend on the display frame rate. */
const FIXED_STEP = 1 / 120;
const MAX_FRAME_TIME = 0.1;
/** Black-out time before respawning after a fall, and after a manual restart. */
const RESPAWN_FALL_DELAY = 0.55;
const RESPAWN_MANUAL_DELAY = 0.2;
/** Offset from the player to the sun. The shadow camera follows the player with this offset. */
const SUN_OFFSET = new THREE.Vector3(-46, 78, 34);
const SKY_COLOUR = 0xcfe8f7;

function safeStorage(): KeyValueStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Owns the renderer, the fixed-step simulation, the run state and the UI wiring. It is the only
 * module that knows about all the others; each system stays independent of the rest.
 */
export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly world = new CollisionWorld(LEVEL_LAYOUT.solids);
  private readonly controller = new PlayerController(this.world, LEVEL_LAYOUT.start);
  private readonly tracker = new CheckpointTracker(LEVEL_LAYOUT.checkpoints);
  private readonly cameraRig: FirstPersonCamera;
  private readonly input: InputController;
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly sun: THREE.DirectionalLight;
  private readonly markers: RouteMarker[];
  private readonly storage: KeyValueStorage | null;
  private readonly run: RunState;
  private settings: GameSettings;
  private lastFrame = 0;
  private accumulator = 0;
  private time = 0;
  private respawnTimer = 0;
  private fade = 0;

  constructor(container: HTMLElement) {
    this.storage = safeStorage();
    this.settings = loadSettings(this.storage);
    this.run = new RunState(loadBestTime(this.storage));

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'game-canvas';
    container.appendChild(this.canvas);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene.background = new THREE.Color(SKY_COLOUR);
    this.scene.fog = new THREE.Fog(SKY_COLOUR, 180, 950);
    // A studio environment gives the glass and the white roofs soft, believable reflections.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.35;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xdff1ff, 0x8f9aa6, 1.6));
    this.sun = new THREE.DirectionalLight(0xfff3df, 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const shadowCamera = this.sun.shadow.camera;
    shadowCamera.left = -75;
    shadowCamera.right = 75;
    shadowCamera.top = 75;
    shadowCamera.bottom = -75;
    shadowCamera.near = 1;
    shadowCamera.far = 320;
    shadowCamera.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sun.target);

    const mats = createMaterials(this.renderer.capabilities.getMaxAnisotropy());
    const level = buildLevel(LEVEL_LAYOUT, mats);
    this.markers = level.markers;
    this.scene.add(level.group, buildCityBackdrop(), buildSky());

    this.cameraRig = new FirstPersonCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this.input = new InputController(this.canvas);
    this.input.onLockChange = (locked) => {
      // Losing the mouse capture (Esc, alt-tab) pauses the run instead of leaving the player stuck.
      if (!locked && this.run.phase === 'playing') this.pauseRun();
    };

    this.hud = new HUD(container);
    const callbacks: MenuCallbacks = {
      onStart: () => this.startRun(),
      onResume: () => this.resumeRun(),
      onRestartCheckpoint: () => {
        this.resumeRun();
        this.beginRespawn(RESPAWN_MANUAL_DELAY);
      },
      onRestartRun: () => this.startRun(),
      onMainMenu: () => this.toMainMenu(),
      onSettingsChanged: (settings) => {
        this.settings = settings;
        saveSettings(this.storage, settings);
      },
    };
    this.menu = new Menu(container, callbacks, this.settings, this.run.bestTimeMs);
    this.menu.show('main');
    window.addEventListener('resize', this.onResize);
  }

  start(): void {
    this.lastFrame = performance.now();
    requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    const dt = Math.min(MAX_FRAME_TIME, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.time += dt;

    const look = this.input.takeLook();
    if (look && this.run.phase === 'playing') {
      this.cameraRig.look(this.controller, look.dx, look.dy, this.settings.sensitivity);
    }

    this.accumulator += dt;
    while (this.accumulator >= FIXED_STEP) {
      this.fixedStep(FIXED_STEP);
      this.accumulator -= FIXED_STEP;
    }

    this.updateView(dt, this.accumulator / FIXED_STEP);
    this.renderer.render(this.scene, this.cameraRig.camera);
    requestAnimationFrame(this.frame);
  };

  private fixedStep(dt: number): void {
    if (this.run.phase !== 'playing') {
      this.input.clearEdges();
      return;
    }
    this.run.advance(dt * 1000);

    if (this.input.consumeEdge('Escape')) {
      this.pauseRun();
      return;
    }
    if (this.respawnTimer > 0) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) this.performRespawn();
      return;
    }
    if (this.input.consumeEdge('KeyR')) {
      this.beginRespawn(RESPAWN_MANUAL_DELAY);
      return;
    }

    this.controller.tick(dt, this.input.sample());
    for (const event of this.controller.drainEvents()) this.onPlayerEvent(event);

    if (this.controller.body.y < LEVEL_LAYOUT.killY) {
      this.beginRespawn(RESPAWN_FALL_DELAY);
      return;
    }
    const box = boundsOf(this.controller.body);
    const reached = this.tracker.update(box);
    if (reached) {
      this.hud.announceCheckpoint(reached.title);
      this.audio.checkpoint();
    }
    if (overlapsZone(box, LEVEL_LAYOUT.finish)) this.finishRun();
  }

  private onPlayerEvent(event: PlayerEvent): void {
    this.cameraRig.onEvent(event);
    switch (event.type) {
      case 'jump':
      case 'wallJump':
        this.audio.jump();
        break;
      case 'land':
        if (event.impact > 1) this.audio.land(event.impact);
        break;
      case 'slide':
        this.audio.slide();
        break;
      case 'vault':
      case 'mantle':
        this.audio.vault();
        break;
      case 'wallRun':
        this.audio.wallRun();
        break;
      case 'footstep':
        this.audio.footstep(event.sprinting);
        break;
      default:
        break;
    }
  }

  private beginRespawn(delay: number): void {
    if (this.respawnTimer > 0) return;
    this.respawnTimer = delay;
    this.audio.respawn();
  }

  /** Returns the player to the latest checkpoint. The run timer keeps running through respawns. */
  private performRespawn(): void {
    this.controller.respawn(this.tracker.active, LEVEL_LAYOUT.start);
    this.controller.drainEvents();
    this.input.clearEdges();
    this.cameraRig.onEvent({ type: 'respawn' });
  }

  private startRun(): void {
    this.audio.unlock();
    this.run.beginRun();
    this.tracker.reset();
    this.respawnTimer = 0;
    this.controller.respawn(null, LEVEL_LAYOUT.start);
    this.controller.drainEvents();
    this.input.clearEdges();
    this.cameraRig.pitch = 0;
    this.hud.setTime(0);
    this.hud.setVisible(true);
    this.menu.show('hidden');
    this.input.requestLock();
  }

  private resumeRun(): void {
    if (this.run.phase !== 'paused') return;
    this.audio.unlock();
    this.run.resume();
    this.hud.setVisible(true);
    this.menu.show('hidden');
    this.input.requestLock();
  }

  private pauseRun(): void {
    if (this.run.phase !== 'playing') return;
    this.run.pause();
    this.hud.setVisible(false);
    this.input.releaseAll();
    this.input.exitLock();
    this.menu.show('pause');
  }

  private finishRun(): void {
    const result = this.run.complete();
    if (result.newBest) saveBestTime(this.storage, result.timeMs);
    this.audio.finish();
    this.hud.setVisible(false);
    this.input.releaseAll();
    this.input.exitLock();
    this.menu.setBestTime(result.bestMs);
    this.menu.show('finish', result);
  }

  private toMainMenu(): void {
    this.run.toMenu();
    this.respawnTimer = 0;
    this.hud.setVisible(false);
    this.input.releaseAll();
    this.input.exitLock();
    this.menu.setBestTime(this.run.bestTimeMs);
    this.menu.show('main');
  }

  private updateView(dt: number, alpha: number): void {
    const body = this.controller.body;
    this.cameraRig.update(this.controller, dt, alpha, this.input.moveStrafe(), this.settings.reducedMotion);
    this.placeSun(body.x, body.y, body.z);

    this.fade = damp(this.fade, this.respawnTimer > 0 ? 1 : 0, 10, dt);
    this.hud.setFade(this.fade);
    this.hud.update(dt);
    this.hud.setSpeed(this.controller.horizontalSpeed);
    this.hud.setTime(this.run.elapsedMs);
    this.hud.setHint(hintFor(LEVEL_LAYOUT.hints, boundsOf(body)));
    updateRunnerVision(this.markers, body.x, this.time);
    this.audio.setWind(this.run.phase === 'playing' ? this.controller.horizontalSpeed : 0);
  }

  private placeSun(x: number, y: number, z: number): void {
    this.sun.target.position.set(x, y, z);
    this.sun.position.set(x + SUN_OFFSET.x, y + SUN_OFFSET.y, z + SUN_OFFSET.z);
  }

  private readonly onResize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height);
    this.cameraRig.setAspect(width / Math.max(1, height));
  };
}
