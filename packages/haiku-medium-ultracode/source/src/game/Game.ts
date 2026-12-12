import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel, sectionAt, type LevelInfo } from '../world/Level';
import { buildCity, buildSky } from '../world/CityGenerator';
import { CheckpointTracker, type SpawnPoint } from '../world/Checkpoints';
import { PlayerController, type ControllerEvents } from '../player/PlayerController';
import { FirstPersonCamera, type CameraFeed } from '../player/FirstPersonCamera';
import { STAND_HEIGHT } from '../player/PlayerPhysics';
import { InputManager } from '../input/InputManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import {
  GameState,
  RunTimer,
  loadBestTime,
  loadSettings,
  saveBestTime,
  saveSettings,
  type Settings,
} from './GameState';

/** Fixed physics rate. Movement does not depend on the display frame rate. */
const PHYSICS_STEP = 1 / 120;
/** Caps catch-up work after a long stall (e.g. a background tab). */
const MAX_STEPS_PER_FRAME = 12;
/** Speed (m/s) at which the wind loop reaches full volume. */
const WIND_FULL_SPEED = 13;

/**
 * Owns the renderer, scene, fixed-step loop, run state and UI wiring. Game
 * logic lives in player/ and world/; this class only connects them.
 */
export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly world = new CollisionWorld();
  private readonly level: LevelInfo;
  private readonly checkpoints: CheckpointTracker;
  private readonly controller: PlayerController;
  private readonly camera: FirstPersonCamera;
  private readonly input: InputManager;
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly audio = new AudioManager();
  private readonly state = new GameState();
  private readonly timer = new RunTimer();
  private readonly sun: THREE.DirectionalLight;
  private settings: Settings;
  private bestTime: number | null;
  private accumulator = 0;
  private lastFrame = 0;
  private idleTime = 0;
  private strafe = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.settings = loadSettings();
    this.bestTime = loadBestTime();

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene.fog = new THREE.Fog(0xcfe6f5, 140, 520);
    this.scene.add(buildSky());

    this.level = buildLevel(this.scene, this.world);
    buildCity(this.scene);
    this.checkpoints = new CheckpointTracker(this.level.start, this.level.checkpoints, this.level.finish);

    // Lighting: soft sky fill plus a warm low-angle sun with shadows.
    this.scene.add(new THREE.HemisphereLight(0xe6f0ff, 0xb9c3cd, 1.1));
    this.sun = new THREE.DirectionalLight(0xfff3dc, 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const shadowCam = this.sun.shadow.camera;
    shadowCam.left = -50;
    shadowCam.right = 50;
    shadowCam.top = 50;
    shadowCam.bottom = -50;
    shadowCam.near = 1;
    shadowCam.far = 300;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    this.controller = new PlayerController(this.world);
    this.controller.events = this.makeEvents();

    this.camera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.camera.applySettings(this.settings);
    this.scene.add(this.camera.camera);

    this.input = new InputManager(canvas);

    this.menu = new Menu(
      {
        onStart: () => this.startRun(),
        onResume: () => this.resume(),
        onRestartCheckpoint: () => this.restartFromCheckpoint(),
        onMainMenu: () => this.toMainMenu(),
        onSettings: (s) => {
          this.settings = s;
          this.camera.applySettings(s);
          saveSettings(s);
        },
      },
      this.settings,
    );
    this.menu.showMain(this.bestTime);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  start(): void {
    this.lastFrame = performance.now();
    requestAnimationFrame(this.frame);
  }

  // ---------------------------------------------------------------------------
  // Run state transitions
  // ---------------------------------------------------------------------------

  private startRun(): void {
    this.audio.resume();
    this.checkpoints.reset();
    this.timer.reset();
    this.timer.start();
    this.placeAt(this.level.start);
    this.enterPlaying();
  }

  private resume(): void {
    this.audio.resume();
    this.timer.start();
    this.enterPlaying();
  }

  private enterPlaying(): void {
    this.state.phase = 'playing';
    this.menu.hide();
    this.hud.show();
    this.requestLock();
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.timer.stop();
    this.hud.hide();
    this.menu.showPause();
    this.releaseLock();
  }

  private toMainMenu(): void {
    this.state.phase = 'menu';
    this.timer.reset();
    this.hud.hide();
    this.menu.showMain(this.bestTime);
    this.releaseLock();
  }

  private finishRun(): void {
    this.state.phase = 'finished';
    this.timer.stop();
    const time = this.timer.seconds;
    const isNewBest = this.bestTime === null || time < this.bestTime;
    if (isNewBest) {
      this.bestTime = time;
      saveBestTime(time);
    }
    this.audio.complete();
    this.hud.hide();
    this.menu.showFinish(time, this.bestTime ?? time, isNewBest);
    this.releaseLock();
  }

  private restartFromCheckpoint(): void {
    this.hud.fade();
    this.placeAt(this.checkpoints.active);
    if (this.state.phase === 'paused') this.resume();
  }

  /** Teleports the player to a spawn point and clears all movement state. */
  private placeAt(sp: SpawnPoint): void {
    this.controller.respawn(sp.x, sp.y, sp.z, sp.yaw);
    this.camera.yaw = sp.yaw;
    this.camera.pitch = 0;
    this.strafe = 0;
    this.camera.snap(this.cameraFeed());
  }

  /** Falling off the rooftops respawns at the latest checkpoint. */
  private respawnAtCheckpoint(): void {
    this.hud.fade();
    this.placeAt(this.checkpoints.active);
  }

  // ---------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------

  private readonly frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    const look = this.input.consumeLook();
    if (this.state.phase === 'playing') {
      this.camera.look(look.dx, look.dy);
      if (this.input.takePressed('KeyR')) this.restartFromCheckpoint();
      this.runFrame(dt);
    } else if (this.state.phase === 'menu') {
      // Slow, idle look-around over the starting rooftop.
      this.idleTime += dt;
      this.camera.yaw = this.level.start.yaw + Math.sin(this.idleTime * 0.12) * 0.35;
      this.camera.pitch = -0.06;
      this.audio.setWind(0);
    }

    this.input.endFrame();
    this.camera.update(dt, this.state.phase === 'menu' ? this.menuFeed() : this.cameraFeed());
    this.updateSunFollow();
    this.renderer.render(this.scene, this.camera.camera);
  };

  /** Runs fixed physics steps for elapsed time, then updates the HUD. */
  private runFrame(dt: number): void {
    this.timer.tick(dt);
    const intent = this.input.readIntent(this.camera.yaw);
    this.strafe = intent.strafe;
    this.controller.queuePresses(intent);

    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= PHYSICS_STEP && steps < MAX_STEPS_PER_FRAME) {
      this.controller.step(PHYSICS_STEP, intent);
      this.accumulator -= PHYSICS_STEP;
      steps++;
      this.afterPhysics();
      if (this.state.phase !== 'playing') break;
    }
    if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;

    this.audio.setWind(Math.min(1, this.controller.speed / WIND_FULL_SPEED));
    this.hud.setTime(this.timer.seconds);
    this.hud.setSpeed(this.controller.speed);
    const section = sectionAt(this.level.sections, this.controller.body.z);
    if (section) this.hud.setSection(section.name, section.hint);
  }

  /** Checks falls, checkpoints and the finish after each physics step. */
  private afterPhysics(): void {
    const b = this.controller.body;
    if (b.y < this.level.fallY) {
      this.respawnAtCheckpoint();
      return;
    }
    const reached = this.checkpoints.update(b.x, b.z);
    if (reached) {
      this.hud.flash(reached.label);
      this.audio.checkpoint();
    }
    if (this.checkpoints.inFinish(b.x, b.z)) this.finishRun();
  }

  private cameraFeed(): CameraFeed {
    const b = this.controller.body;
    const pk = this.controller.parkour;
    return {
      x: b.x,
      y: b.y,
      z: b.z,
      height: b.height,
      speed: this.controller.speed,
      grounded: b.grounded,
      strafe: this.strafe,
      sliding: this.controller.sliding,
      wallSide: pk.wallSide,
      climbKind: pk.climbKind,
      climbProgress: pk.climbProgress,
    };
  }

  private menuFeed(): CameraFeed {
    const s = this.level.start;
    return {
      x: s.x,
      y: s.y,
      z: s.z,
      height: STAND_HEIGHT,
      speed: 0,
      grounded: true,
      strafe: 0,
      sliding: false,
      wallSide: 0,
      climbKind: null,
      climbProgress: 0,
    };
  }

  /** Keeps the shadow frustum centred on the player. */
  private updateSunFollow(): void {
    const f = this.state.phase === 'menu' ? this.level.start : this.controller.body;
    this.sun.position.set(f.x + 60, f.y + 110, f.z + 40);
    this.sun.target.position.set(f.x, f.y, f.z);
    this.sun.target.updateMatrixWorld();
  }

  private makeEvents(): ControllerEvents {
    return {
      onJump: () => {
        this.audio.jump();
        this.camera.kick(-0.15);
      },
      onLand: (impact) => {
        this.audio.land(impact);
        this.camera.kick(Math.min(1, impact / 24));
      },
      onSlide: () => this.audio.slide(),
      onVault: () => this.audio.vault(),
      onWallRun: () => this.audio.wallRun(),
      onFootstep: () => this.audio.footstep(),
    };
  }

  // ---------------------------------------------------------------------------
  // Pointer lock and window events
  // ---------------------------------------------------------------------------

  private requestLock(): void {
    try {
      const result = this.canvas.requestPointerLock() as unknown;
      if (result instanceof Promise) result.catch(() => undefined);
    } catch {
      // Pointer lock can be refused. The game still runs without it.
    }
  }

  private releaseLock(): void {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  /** Losing the pointer lock during play (Esc, alt-tab) opens the pause menu. */
  private readonly onPointerLockChange = (): void => {
    if (!document.pointerLockElement && this.state.phase === 'playing') this.pause();
  };

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.setAspect(w / h);
  };
}
