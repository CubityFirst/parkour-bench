import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { MOVEMENT } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { MenuUI } from '../ui/Menu';
import { CheckpointSystem } from '../world/Checkpoints';
import { buildBackgroundCity, createSkyDome, SUN_DIRECTION } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import {
  CHECKPOINTS,
  FALL_RESPAWN_Y,
  SECTIONS,
  SECTION_BY_NUMBER,
  START_POSITION,
  type CheckpointDef,
  type SectionDef,
} from '../world/LevelData';
import {
  createCloudTexture,
  createSkyTexture,
  createSunTexture,
  MaterialLibrary,
  mulberry32,
  PALETTE,
} from '../world/Materials';
import {
  loadBestRun,
  loadSettings,
  saveBestRun,
  saveSettings,
  type BestRun,
  type GamePhase,
  type GameSettings,
  type RunStats,
} from './GameState';
import { Input } from './Input';

const FIXED_DT = 1 / 120;
const MAX_FRAME_DT = 0.05;
const MAX_STEPS_PER_FRAME = 8;
const RESPAWN_TOTAL = 0.56;
const RESPAWN_TELEPORT_AT = 0.27;
const MENU_FOV = 56;
const MAX_PIXEL_RATIO = 1.5;

interface RespawnTarget {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface DebugState {
  phase: GamePhase;
  time: number;
  checkpoint: number;
  section: number;
  respawning: boolean;
  player: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    speed: number;
    state: string;
    grounded: boolean;
    height: number;
    wallSide: string | null;
  };
  camera: { yaw: number; pitch: number; fov: number; x: number; y: number; z: number };
  stats: RunStats;
  bestRun: BestRun | null;
  settings: GameSettings;
}

export interface RooftopFlowDebugApi {
  getState: () => DebugState;
  key: (code: string, down: boolean) => void;
  tap: (code: string) => void;
  advance: (seconds: number, step?: number) => void;
  setView: (yaw: number, pitch?: number) => void;
  teleport: (x: number, y: number, z: number, yaw?: number) => void;
  freeze: (frozen: boolean) => void;
  render: () => void;
  renderInfo: () => { calls: number; triangles: number; geometries: number; textures: number };
}

declare global {
  interface Window {
    __rooftopFlow?: RooftopFlowDebugApi;
  }
}

/**
 * Top-level game orchestrator: rendering, fixed-timestep simulation, run flow,
 * pointer lock, checkpoints, respawning and HUD/menu synchronisation.
 */
export class Game {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera: PerspectiveCamera;
  private readonly canvas: HTMLCanvasElement;
  private readonly uiRoot: HTMLElement;

  private readonly world = new CollisionWorld();
  private readonly mats: MaterialLibrary;
  private readonly level: Level;
  private readonly checkpoints: CheckpointSystem;
  private readonly checkpointTotal: number;
  private readonly sun: DirectionalLight;
  private readonly skyDome: Mesh;
  private readonly sunSprite: Sprite;

  private readonly input: Input;
  private readonly audio = new AudioManager();
  private readonly player: PlayerController;
  private readonly fpCamera: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly hud: HUD;
  private readonly menu: MenuUI;

  private settings: GameSettings;
  private bestRun: BestRun | null;

  private phase: GamePhase = 'menu';
  private elapsed = 0;
  private runTime = 0;
  private accumulator = 0;
  private lastFrameTime = performance.now();

  private currentCheckpoint = 0;
  private currentSection = 1;
  private runStats: RunStats = { time: 0, checkpoints: 0, falls: 0, topSpeed: 0 };

  private respawning = false;
  private respawnElapsed = 0;
  private respawnTeleported = false;

  private lastPauseAt = -10000;
  private lightInitialized = false;
  private debugFrozen = false;

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.settings = loadSettings();
    this.bestRun = loadBestRun();

    // --- Renderer ---
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;

    // --- Camera & scene atmosphere ---
    this.camera = new PerspectiveCamera(MENU_FOV, window.innerWidth / window.innerHeight, 0.05, 2600);
    this.scene.fog = new FogExp2(PALETTE.fog, 0.00132);

    const hemi = new HemisphereLight(0xdff2ff, 0x8c9eae, 1.25);
    this.scene.add(hemi);

    this.sun = new DirectionalLight(0xfff2dd, 2.65);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -48;
    this.sun.shadow.camera.right = 48;
    this.sun.shadow.camera.top = 48;
    this.sun.shadow.camera.bottom = -48;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 300;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.skyDome = createSkyDome(createSkyTexture());
    this.scene.add(this.skyDome);

    this.sunSprite = new Sprite(
      new SpriteMaterial({
        map: createSunTexture(),
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    );
    this.sunSprite.scale.set(190, 190, 1);
    this.sunSprite.renderOrder = -9;
    this.scene.add(this.sunSprite);

    this.buildClouds();

    // --- World & level ---
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.mats = new MaterialLibrary(anisotropy);
    this.level = new Level(this.scene, this.world, this.mats);
    buildBackgroundCity(this.scene, this.mats);
    this.checkpoints = new CheckpointSystem(this.scene, this.mats);
    this.checkpointTotal = CHECKPOINTS.length;

    // --- Player ---
    this.player = new PlayerController(this.world, {
      onJump: () => {
        this.audio.playJump();
        this.fpCamera.onJump();
      },
      onLand: (impact) => {
        this.audio.playLand(impact);
        this.fpCamera.onLand(impact);
      },
      onSlideStart: () => this.audio.playSlideStart(),
      onWallRunStart: () => this.audio.playWallRunStart(),
      onWallJump: () => {
        this.audio.playWallJump();
        this.fpCamera.onWallJump();
      },
      onVaultStart: () => this.audio.playVault(),
      onVaultEnd: () => this.fpCamera.onVaultEnd(),
      onMantleStart: () => this.audio.playMantle(),
      onMantleEnd: () => this.fpCamera.onMantleEnd(),
      onFootstep: (intensity) => this.audio.playFootstep(intensity),
    });
    this.fpCamera = new FirstPersonCamera(this.camera);
    this.fpCamera.sensitivity = this.settings.mouseSensitivity;
    this.fpCamera.reducedMotion = !this.settings.cameraMotion;
    this.scene.add(this.camera);
    this.body = new PlayerBody(this.camera, this.scene);

    this.input = new Input(canvas);
    this.hud = new HUD(hudRoot);
    this.menu = new MenuUI(uiRoot, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resumeGame(),
      onRestartRun: () => this.startRun(),
      onRestartCheckpoint: () => this.restartCheckpointFromMenu(),
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChange: (settings) => this.applySettings(settings),
    });

    this.resetPlayerAt(START_POSITION.x, START_POSITION.y, START_POSITION.z, START_POSITION.yaw);
    this.menu.showMain(this.bestRun);
    this.hud.hide();
    this.body.setActive(false);

    this.bindEvents();
    this.exposeDebugApi();
    this.enterMenuMode();
    this.updateSkyAndLight();
    this.renderer.render(this.scene, this.camera);

    requestAnimationFrame(this.frame);
  }

  // ---------------------------------------------------------------------------
  // Setup helpers
  // ---------------------------------------------------------------------------

  private buildClouds(): void {
    const tex = createCloudTexture();
    const rng = mulberry32(777);
    const count = 14;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rng() * 0.24;
      const radius = 540 + rng() * 420;
      const height = 150 + rng() * 190;
      const mat = new SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.78 + rng() * 0.14,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      });
      const cloud = new Sprite(mat);
      cloud.position.set(Math.cos(angle) * radius, height, -170 + Math.sin(angle) * radius);
      const width = 190 + rng() * 190;
      cloud.scale.set(width, width * (0.32 + rng() * 0.12), 1);
      cloud.renderOrder = -8;
      this.scene.add(cloud);
    }
  }

  private bindEvents(): void {
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('keydown', this.onGlobalKeyDown);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('click', () => {
      if (this.phase === 'playing' && document.pointerLockElement !== this.canvas) {
        this.requestPointerLock();
      }
    });
    this.uiRoot.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('button')) this.audio.playUiClick();
    });
  }

  private onResize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    this.renderer.setSize(width, height, false);
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas;
    if (locked) {
      if (this.phase === 'playing') this.input.setEnabled(true);
      return;
    }
    if (this.phase === 'playing') {
      this.pauseGame();
    }
  };

  private onGlobalKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Escape') {
      if (this.menu.isControlsOpen()) {
        event.preventDefault();
        this.menu.closeControls();
        return;
      }
      if (this.phase === 'playing') {
        event.preventDefault();
        this.pauseGame();
      } else if (this.phase === 'paused' && performance.now() - this.lastPauseAt > 260) {
        event.preventDefault();
        this.resumeGame();
      }
      return;
    }

    const active = document.activeElement;
    const activeTag = active ? active.tagName : '';
    if ((event.code === 'Enter' || event.code === 'NumpadEnter') && activeTag !== 'BUTTON' && activeTag !== 'INPUT') {
      if (this.phase === 'menu' && !this.menu.isControlsOpen()) {
        event.preventDefault();
        this.startRun();
      } else if (this.phase === 'complete') {
        event.preventDefault();
        this.startRun();
      }
    }
  };

  private onWindowBlur = (): void => {
    if (this.phase === 'playing') this.pauseGame();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden && this.phase === 'playing') this.pauseGame();
  };

  private requestPointerLock(): void {
    if (document.pointerLockElement === this.canvas) return;
    try {
      const result = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Browsers can reject lock requests (for example while the lock cooldown is active).
          // The player can still click the view to re-capture the mouse; keyboard play continues.
        });
      }
    } catch {
      // Pointer lock unavailable — keyboard input still works.
    }
  }

  private releasePointerLock(): void {
    if (document.pointerLockElement === this.canvas) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore browsers that throw when already unlocked.
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Run flow
  // ---------------------------------------------------------------------------

  private applySettings(settings: GameSettings): void {
    this.settings = {
      mouseSensitivity: Math.min(2.5, Math.max(0.3, settings.mouseSensitivity)),
      cameraMotion: settings.cameraMotion,
    };
    this.fpCamera.sensitivity = this.settings.mouseSensitivity;
    this.fpCamera.reducedMotion = !this.settings.cameraMotion;
    this.menu.setSettings(this.settings);
    saveSettings(this.settings);
  }

  private enterMenuMode(): void {
    this.phase = 'menu';
    this.input.setEnabled(false);
    this.input.clearPresses();
    this.audio.stopLoops();
    this.audio.updateMovement(0, false, false, false);
    this.body.setActive(false);
    this.hud.hide();
    this.camera.fov = MENU_FOV;
    this.camera.updateProjectionMatrix();
    this.updateMenuCamera(this.elapsed);
  }

  private resetPlayerAt(x: number, y: number, z: number, yaw: number): void {
    this.player.reset(x, y, z);
    this.fpCamera.reset(yaw);
    this.fpCamera.update(0.001, this.player);
    this.accumulator = 0;
    this.input.clearPresses();
    this.updateSkyAndLight();
  }

  private resetRunState(): void {
    this.runTime = 0;
    this.accumulator = 0;
    this.currentCheckpoint = 0;
    this.currentSection = 1;
    this.respawning = false;
    this.respawnElapsed = 0;
    this.respawnTeleported = false;
    this.runStats = { time: 0, checkpoints: 0, falls: 0, topSpeed: 0 };
    this.checkpoints.reset();
    this.hud.setCheckpointProgress(0);
    this.hud.setSection(SECTIONS[0]);
  }

  private startRun(): void {
    this.audio.unlock();
    this.menu.hideAll();
    this.resetRunState();
    this.phase = 'playing';
    this.input.setEnabled(true);
    this.hud.resetTransient();
    this.hud.show();
    this.hud.setCheckpointProgress(0);
    this.hud.setTimer(0);
    this.hud.setHint(null);
    this.body.setActive(true);
    this.resetPlayerAt(START_POSITION.x, START_POSITION.y, START_POSITION.z, START_POSITION.yaw);
    this.showSectionBanner(SECTIONS[0]);
    this.requestPointerLock();
  }

  private pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.lastPauseAt = performance.now();
    this.phase = 'paused';
    this.input.setEnabled(false);
    this.input.clearPresses();
    this.audio.stopLoops();
    this.audio.updateMovement(0, false, false, false);
    this.menu.showPause(this.runTime, this.currentCheckpoint, this.checkpointTotal);
    this.releasePointerLock();
  }

  private resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.menu.hideAll();
    this.phase = 'playing';
    this.accumulator = 0;
    this.input.setEnabled(true);
    this.input.clearPresses();
    this.requestPointerLock();
  }

  private restartCheckpointFromMenu(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.menu.hideAll();
    this.phase = 'playing';
    this.input.setEnabled(true);
    this.respawning = false;
    this.respawnElapsed = 0;
    this.hud.setFade(false);
    const target = this.getRespawnTarget();
    this.resetPlayerAt(target.x, target.y, target.z, target.yaw);
    this.requestPointerLock();
  }

  private quitToMenu(): void {
    this.menu.hideAll();
    this.releasePointerLock();
    this.respawning = false;
    this.resetRunState();
    this.menu.showMain(this.bestRun);
    this.enterMenuMode();
  }

  private showSectionBanner(section: SectionDef): void {
    this.hud.showBanner(
      `SECTION ${String(section.number).padStart(2, '0')} // ROOFTOP FLOW`,
      section.name,
      section.tagline,
      2300,
    );
  }

  private getRespawnTarget(): RespawnTarget {
    if (this.currentCheckpoint <= 0) {
      return {
        x: START_POSITION.x,
        y: START_POSITION.y,
        z: START_POSITION.z,
        yaw: START_POSITION.yaw,
      };
    }
    const cp = CHECKPOINTS[this.currentCheckpoint - 1];
    return { x: cp.respawnX, y: cp.respawnY, z: cp.respawnZ, yaw: cp.respawnYaw };
  }

  private beginRespawn(message: string): void {
    if (this.respawning || this.phase !== 'playing') return;
    this.respawning = true;
    this.respawnElapsed = 0;
    this.respawnTeleported = false;
    this.input.clearPresses();
    this.hud.setFade(true, message);
    this.hud.setHint(null);
    this.audio.playRespawn();
    this.audio.stopLoops();
  }

  private performRespawnTeleport(): void {
    const target = this.getRespawnTarget();
    this.player.reset(target.x, target.y, target.z);
    this.fpCamera.reset(target.yaw);
    this.accumulator = 0;
    this.input.clearPresses();
    this.fpCamera.update(0.016, this.player);
    this.updateSkyAndLight();
  }

  private handleCheckpoint(cp: CheckpointDef): void {
    this.currentCheckpoint = cp.index;
    this.runStats.checkpoints = cp.index;
    this.hud.setCheckpointProgress(cp.index, cp.index - 1);
    this.hud.showToast(`CHECKPOINT ${cp.index} / ${this.checkpointTotal}`, cp.title);
    this.hud.bumpCheckpoint(true);
    this.audio.playCheckpoint();
  }

  private completeRun(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'complete';
    this.runStats.time = this.runTime;
    this.runStats.checkpoints = Math.max(this.runStats.checkpoints, this.currentCheckpoint);
    this.runStats.topSpeed = Math.max(this.runStats.topSpeed, this.player.horizontalSpeed);

    const isNewBest = !this.bestRun || this.runTime < this.bestRun.time;
    if (isNewBest) {
      this.bestRun = { time: this.runTime, date: new Date().toISOString() };
      saveBestRun(this.bestRun);
    }
    const best = this.bestRun ?? { time: this.runTime, date: new Date().toISOString() };

    this.input.setEnabled(false);
    this.input.clearPresses();
    this.audio.stopLoops();
    this.audio.updateMovement(0, false, false, false);
    this.audio.playFinish();
    this.hud.hide();
    this.body.setActive(false);
    this.menu.showFinish(this.runStats, best, isNewBest);
    this.fpCamera.update(0.001, this.player);
    this.releasePointerLock();
  }

  // ---------------------------------------------------------------------------
  // Simulation
  // ---------------------------------------------------------------------------

  private stepSimulation(dt: number): void {
    if (this.phase !== 'playing' || this.respawning) return;
    this.player.fixedUpdate(dt, this.input, this.fpCamera.yaw);
    const pos = this.player.position;

    const cp = this.checkpoints.tryActivate(pos.x, pos.y, pos.z);
    if (cp) {
      this.checkpoints.triggerPassed();
      this.handleCheckpoint(cp);
    }

    if (this.level.isFinishTriggered(pos.x, pos.y, pos.z)) {
      this.completeRun();
      return;
    }

    if (pos.y < FALL_RESPAWN_Y) {
      this.runStats.falls += 1;
      this.beginRespawn('RESPAWNING AT CHECKPOINT');
    }
  }

  private updatePlaying(dt: number): void {
    if (this.phase !== 'playing') return;

    this.runTime += dt;
    this.hud.setTimer(this.runTime);

    if (this.respawning) {
      this.respawnElapsed += dt;
      if (!this.respawnTeleported && this.respawnElapsed >= RESPAWN_TELEPORT_AT) {
        this.respawnTeleported = true;
        this.performRespawnTeleport();
      }
      if (this.respawnElapsed >= RESPAWN_TOTAL) {
        this.respawning = false;
        this.hud.setFade(false);
      }
      this.fpCamera.update(dt, this.player);
      this.body.update(dt, this.player, this.fpCamera.yaw, this.elapsed);
      this.hud.setMovement(0, 'normal', true);
      this.hud.setHint(null);
      this.audio.updateMovement(0, false, false, true);
      return;
    }

    // Mouse look
    const look = this.input.consumeMouseDelta();
    if (look.dx !== 0 || look.dy !== 0) {
      this.fpCamera.applyLook(look.dx, look.dy);
    }

    // Manual checkpoint respawn
    if (this.input.consumePress('KeyR')) {
      this.beginRespawn('RESPAWNING AT CHECKPOINT');
      return;
    }

    // Fixed-timestep physics
    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
      this.accumulator -= FIXED_DT;
      this.stepSimulation(FIXED_DT);
      steps += 1;
      if (this.phase !== 'playing' || this.respawning) {
        if (this.phase === 'playing') this.accumulator = 0;
        break;
      }
    }
    if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;

    if (this.phase !== 'playing') return;

    if (this.respawning) {
      // The fade-out started this frame; camera stays at the fall location until teleport.
      this.fpCamera.update(dt, this.player);
      this.body.update(dt, this.player, this.fpCamera.yaw, this.elapsed);
      this.hud.setMovement(0, 'normal', true);
      this.hud.setHint(null);
      this.audio.updateMovement(0, false, false, true);
      return;
    }

    const pos = this.player.position;
    const speed = this.player.horizontalSpeed;
    this.runStats.topSpeed = Math.max(this.runStats.topSpeed, speed);

    // Section progression (monotonic) drives the objective card + intro banner.
    const sectionAt = this.level.getSectionAt(pos.x, pos.y, pos.z);
    if (sectionAt !== null && sectionAt > this.currentSection) {
      this.currentSection = sectionAt;
      const section = SECTION_BY_NUMBER[sectionAt];
      if (section) {
        this.hud.setSection(section);
        this.showSectionBanner(section);
      }
    }

    this.fpCamera.update(dt, this.player);
    this.body.update(dt, this.player, this.fpCamera.yaw, this.elapsed);
    this.hud.setMovement(speed, this.player.state, this.player.grounded);
    // Hints stay out of the way while a move is being performed (slide, wall-run, vault, mantle).
    const hint = this.player.state === 'normal' ? this.level.getHint(pos.x, pos.z) : null;
    this.hud.setHint(hint);

    this.audio.updateMovement(
      speed / MOVEMENT.sprintSpeed,
      this.player.state === 'sliding',
      this.player.state === 'wallrun',
      true,
    );
  }

  private updateMenuCamera(time: number): void {
    const driftX = Math.sin(time * 0.07) * 1.7;
    const driftY = Math.sin(time * 0.09) * 0.45;
    const driftZ = Math.cos(time * 0.06) * 1.1;
    this.camera.fov = MENU_FOV;
    this.camera.position.set(15.2 + driftX, 73.2 + driftY, 22.5 + driftZ);
    this.camera.lookAt(-2.0 + Math.sin(time * 0.05) * 0.8, 62.4, -34);
    this.camera.updateProjectionMatrix();
  }

  private updateSkyAndLight(): void {
    this.skyDome.position.copy(this.camera.position);
    this.sunSprite.position.copy(this.camera.position).addScaledVector(SUN_DIRECTION, 1250);

    let fx = 0;
    let fy = 60;
    let fz = -26;
    if (this.phase !== 'menu' && this.lightInitialized) {
      fx = this.player.position.x;
      fy = this.player.position.y;
      fz = this.player.position.z - 10;
    }
    this.lightInitialized = true;
    this.sun.target.position.set(fx, fy, fz);
    this.sun.target.updateMatrixWorld();
    this.sun.position.set(
      fx + SUN_DIRECTION.x * 145,
      fy + SUN_DIRECTION.y * 145,
      fz + SUN_DIRECTION.z * 145,
    );
    this.sun.updateMatrixWorld();
  }

  private animateWorld(dt: number): void {
    this.level.update(this.elapsed, dt);
    this.checkpoints.update(this.elapsed, dt);
  }

  private update(dt: number): void {
    this.elapsed += dt;
    this.animateWorld(dt);

    if (this.phase === 'menu') {
      this.updateMenuCamera(this.elapsed);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt);
    }

    this.updateSkyAndLight();
  }

  private frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.max(0, Math.min(MAX_FRAME_DT, Number.isFinite(rawDt) ? rawDt : 0));
    if (!this.debugFrozen) this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  // ---------------------------------------------------------------------------
  // Automation / test hooks (same simulation & input pipeline as real play)
  // ---------------------------------------------------------------------------

  private exposeDebugApi(): void {
    const api: RooftopFlowDebugApi = {
      getState: () => ({
        phase: this.phase,
        time: this.runTime,
        checkpoint: this.currentCheckpoint,
        section: this.currentSection,
        respawning: this.respawning,
        player: {
          x: this.player.position.x,
          y: this.player.position.y,
          z: this.player.position.z,
          vx: this.player.velocity.x,
          vy: this.player.velocity.y,
          vz: this.player.velocity.z,
          speed: this.player.horizontalSpeed,
          state: this.player.state,
          grounded: this.player.grounded,
          height: this.player.height,
          wallSide: this.player.activeWallSide,
        },
        camera: {
          yaw: this.fpCamera.yaw,
          pitch: this.fpCamera.pitch,
          fov: this.fpCamera.currentFov,
          x: this.camera.position.x,
          y: this.camera.position.y,
          z: this.camera.position.z,
        },
        stats: { ...this.runStats },
        bestRun: this.bestRun ? { ...this.bestRun } : null,
        settings: { ...this.settings },
      }),
      key: (code, down) => {
        window.dispatchEvent(
          new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }),
        );
      },
      tap: (code) => {
        api.key(code, true);
        api.key(code, false);
      },
      advance: (seconds, step = 1 / 120) => {
        const sub = Math.min(MAX_FRAME_DT, Math.max(0.0005, step));
        let remaining = seconds;
        let guard = 0;
        while (remaining > 1e-7 && guard < 400000) {
          const dt = Math.min(sub, remaining);
          this.elapsed += dt;
          this.animateWorld(dt);
          this.updatePlaying(dt);
          this.updateSkyAndLight();
          remaining -= dt;
          guard += 1;
          if (this.phase !== 'playing') break;
        }
      },
      setView: (yaw, pitch = 0) => {
        this.fpCamera.yaw = yaw;
        this.fpCamera.pitch = pitch;
        this.fpCamera.update(0.001, this.player);
      },
      teleport: (x, y, z, yaw = 0) => {
        if (this.phase !== 'playing') return;
        this.respawning = false;
        this.hud.setFade(false);
        this.resetPlayerAt(x, y, z, yaw);
      },
      freeze: (frozen) => {
        this.debugFrozen = frozen;
        this.lastFrameTime = performance.now();
      },
      render: () => {
        this.renderer.render(this.scene, this.camera);
      },
      renderInfo: () => ({
        calls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
      }),
    };
    window.__rooftopFlow = api;
  }
}
