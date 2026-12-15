import * as THREE from 'three';
import {
  BEST_TIME_STORAGE_KEY,
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  type GamePhase,
  type GameSettings,
  type Hint,
} from './GameState';
import { Input } from './Input';
import { PlayerController, type PlayerEvent, type PlayerInput } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { ViewModel } from '../player/ViewModel';
import { Level, KILL_Y } from '../world/Level';
import { createCity } from '../world/CityGenerator';
import { createSharedMaterials, type SharedMaterials } from '../world/Materials';
import { SkySystem, SUN_DIRECTION, createSkyEnvironment } from '../world/Sky';
import { CheckpointSystem } from '../world/Checkpoints';
import { HUD } from '../ui/HUD';
import { Menu, type FinishSplit } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

const FIXED_DT = 1 / 120;
const MAX_FRAME_DT = 0.05;
const BASE_FOV = 78;

type FadeState = 'idle' | 'out' | 'in';

const _forward = new THREE.Vector3();
const _sunTarget = new THREE.Vector3();
const _menuTarget = new THREE.Vector3(0, 30, -42);

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

/** Top-level coordinator: renderer, fixed-step loop, game phases, UI wiring. */
export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly canvas: HTMLCanvasElement;
  readonly level: Level;
  readonly mats: SharedMaterials;
  readonly player: PlayerController;
  readonly input: Input;
  readonly cameraRig: FirstPersonCamera;
  readonly viewModel: ViewModel;
  readonly audio: AudioManager;
  readonly hud: HUD;
  readonly menu: Menu;
  readonly checkpoints: CheckpointSystem;
  readonly sky: SkySystem;

  state: GamePhase = 'menu';
  settings: GameSettings = { ...DEFAULT_SETTINGS };
  elapsed = 0;
  bestTime: number | null = null;

  private readonly sun: THREE.DirectionalLight;
  private readonly hemi: THREE.HemisphereLight;
  private readonly fadeEl: HTMLElement;
  private readonly vignetteEl: HTMLElement;

  private accumulator = 0;
  private lastFrame = 0;
  private rafId = 0;
  private menuTime = 0;

  private fadeValue = 0;
  private fadeState: FadeState = 'idle';
  private pendingRespawnReason: 'fall' | 'manual' = 'fall';

  private viewModelVisible = false;
  private disposed = false;

  constructor(args: {
    container: HTMLElement;
    hudRoot: HTMLElement;
    menuRoot: HTMLElement;
    fadeEl: HTMLElement;
    vignetteEl: HTMLElement;
  }) {
    this.fadeEl = args.fadeEl;
    this.vignetteEl = args.vignetteEl;

    this.settings = this.loadSettings();
    this.bestTime = this.loadBestTime();

    // ---- Renderer -----------------------------------------------------------
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.canvas = this.renderer.domElement;
    this.canvas.id = 'game-canvas';
    this.canvas.setAttribute('aria-label', 'ROOFTOP FLOW game view');
    this.canvas.tabIndex = -1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(args.container.clientWidth || window.innerWidth, args.container.clientHeight || window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    args.container.appendChild(this.canvas);

    // ---- Scene, sky & lighting ---------------------------------------------
    this.scene.fog = new THREE.Fog(0xbfe4fb, 88, 560);
    this.scene.background = new THREE.Color(0xbfe4fb);
    this.sky = new SkySystem(this.scene);
    this.scene.environment = createSkyEnvironment(this.renderer);
    this.scene.environmentIntensity = 0.62;

    this.hemi = new THREE.HemisphereLight(0xcfeaff, 0x7f8991, 1.15);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff3dd, 2.65);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -36;
    this.sun.shadow.camera.right = 36;
    this.sun.shadow.camera.top = 36;
    this.sun.shadow.camera.bottom = -36;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 190;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // A gentle, shadowless fill from the opposite side softens the contrast.
    const fill = new THREE.DirectionalLight(0xbfe0ff, 0.42);
    fill.position.set(35, 28, -42);
    this.scene.add(fill);

    this.camera = new THREE.PerspectiveCamera(BASE_FOV, this.aspect(), 0.05, 1300);
    this.scene.add(this.camera);

    // ---- World & player -----------------------------------------------------
    this.mats = createSharedMaterials();
    this.level = new Level(this.scene, this.mats);
    createCity(this.scene, this.mats);

    this.player = new PlayerController(this.level.world);
    this.cameraRig = new FirstPersonCamera(this.camera);
    this.viewModel = new ViewModel(this.camera);
    this.input = new Input();
    this.audio = new AudioManager();
    this.checkpoints = new CheckpointSystem(this.level.checkpoints);

    // ---- UI -----------------------------------------------------------------
    this.hud = new HUD(args.hudRoot);
    this.menu = new Menu(
      args.menuRoot,
      {
        onStart: () => this.startRun(),
        onResume: () => this.resumeGame(),
        onRestartRun: () => this.startRun(),
        onRestartCheckpoint: () => this.restartFromCheckpoint(),
        onMainMenu: () => this.returnToMenu(),
        onSettingsChange: (partial) => this.updateSettings(partial),
        onUiSound: () => {
          this.audio.resume();
          this.audio.uiClick();
        },
      },
      this.settings,
    );

    this.applySettings();
    this.bindEvents();
    this.enterMenu();
    this.lastFrame = performance.now();
    this.rafId = window.requestAnimationFrame(this.frame);
  }

  // ===========================================================================
  // Persistence & settings
  // ===========================================================================

  private loadSettings(): GameSettings {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        sensitivity: clamp(Number(parsed.sensitivity) || 1, 0.4, 2),
        reducedMotion: Boolean(parsed.reducedMotion),
        soundOn: parsed.soundOn !== false,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  private saveSettings(): void {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Storage can be unavailable in private modes; settings simply stay in memory.
    }
  }

  private loadBestTime(): number | null {
    try {
      const raw = window.localStorage.getItem(BEST_TIME_STORAGE_KEY);
      if (!raw) return null;
      const value = parseFloat(raw);
      return Number.isFinite(value) && value > 0 ? value : null;
    } catch {
      return null;
    }
  }

  private saveBestTime(seconds: number): void {
    try {
      window.localStorage.setItem(BEST_TIME_STORAGE_KEY, String(seconds));
    } catch {
      // Ignore storage failures.
    }
  }

  private applySettings(): void {
    this.cameraRig.sensitivity = this.settings.sensitivity;
    this.cameraRig.reducedMotion = this.settings.reducedMotion;
    this.audio.setMuted(!this.settings.soundOn);
    this.menu.setSettings(this.settings);
  }

  private updateSettings(partial: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...partial };
    if (this.settings.soundOn) this.audio.resume();
    this.applySettings();
    this.saveSettings();
  }

  // ===========================================================================
  // Event wiring
  // ===========================================================================

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    document.addEventListener('mousemove', this.onMouseMove);
    // Capture phase so gameplay's Esc-to-pause runs before menu Esc bindings.
    window.addEventListener('keydown', this.onGlobalKeyDown, true);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.addEventListener('click', this.onCanvasClick);
  }

  private aspect(): number {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    return Math.max(0.5, w / Math.max(1, h));
  }

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(w, h);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  };

  private readonly onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas;
    if (!locked && this.state === 'playing' && !this.menu.isControlsOpen()) {
      this.pauseGame();
    }
  };

  private readonly onPointerLockError = (): void => {
    // Pointer lock can be rejected if the browser is busy; the game remains
    // playable and clicking the view will try again.
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (this.state !== 'playing' || this.menu.isControlsOpen()) return;
    if (document.pointerLockElement !== this.canvas) return;
    this.cameraRig.addLook(event.movementX || 0, event.movementY || 0);
  };

  private readonly onCanvasClick = (): void => {
    if (this.state === 'playing' && document.pointerLockElement !== this.canvas && !this.menu.isControlsOpen()) {
      this.requestPointerLock();
    }
  };

  private readonly onGlobalKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) return;
    if (event.code === 'Escape' && this.state === 'playing' && !this.menu.isControlsOpen()) {
      // Browsers with pointer lock usually handle Esc themselves; this covers
      // the moment before the lock change event arrives. Stop the event so the
      // pause menu's own Esc-to-resume binding cannot fire on the same press.
      event.stopImmediatePropagation();
      this.pauseGame();
    }
  };

  private readonly onWindowBlur = (): void => {
    if (this.state === 'playing' && document.pointerLockElement === this.canvas) this.pauseGame();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden && this.state === 'playing') this.pauseGame();
  };

  private requestPointerLock(): void {
    try {
      const result = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          /* Lock can fail without user activation; clicking the view retries. */
        });
      }
    } catch {
      /* Older browsers throw synchronously when lock is denied. */
    }
  }

  // ===========================================================================
  // Phase transitions
  // ===========================================================================

  private enterMenu(): void {
    this.state = 'menu';
    this.input.capturing = false;
    this.input.clear();
    this.elapsed = 0;
    this.accumulator = 0;
    this.fadeState = 'idle';
    this.fadeValue = 0;
    this.setFade(0);
    this.viewModelVisible = false;
    this.viewModel.group.visible = false;
    this.hud.hide(true);
    this.checkpoints.reset();
    const start = this.checkpoints.getRespawn();
    this.player.reset(start.x, start.y, start.z, start.yaw);
    this.cameraRig.reset(start.yaw);
    this.vignetteEl.style.opacity = '0';
    this.menu.showMain(this.bestTime);
    this.menuTime = 0;
    this.camera.fov = 60;
    this.camera.updateProjectionMatrix();
    this.audio.update({
      active: false,
      speed: 0,
      onGround: true,
      sliding: false,
      sprinting: false,
      wallRunActive: false,
    });
  }

  /** Start (or restart) a full timed run from the beginning. */
  startRun(): void {
    this.audio.resume();
    this.input.clear();
    this.input.capturing = true;
    this.elapsed = 0;
    this.accumulator = 0;
    this.fadeState = 'idle';
    this.fadeValue = 0;
    this.setFade(0);
    this.checkpoints.reset();
    const start = this.checkpoints.getRespawn();
    this.player.reset(start.x, start.y, start.z, start.yaw);
    this.cameraRig.reset(start.yaw);
    this.hud.reset();
    this.hud.setBest(this.bestTime);
    this.hud.setCheckpointProgress(0, this.checkpoints.total);
    this.hud.setSection(this.level.getSection(start.z));
    this.hud.show();
    this.menu.hideAll();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this.viewModelVisible = true;
    this.state = 'playing';
    this.updateHudHint(true);
    this.requestPointerLock();
  }

  pauseGame(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.clear();
    this.input.capturing = false;
    this.accumulator = 0;
    this.audio.update({
      active: false,
      speed: 0,
      onGround: true,
      sliding: false,
      sprinting: false,
      wallRunActive: false,
    });
    this.menu.showPause({
      time: this.elapsed,
      checkpointIndex: this.checkpoints.currentIndex,
      checkpointTotal: this.checkpoints.total,
      checkpointName: this.checkpoints.current.index === 0 ? 'Start' : this.checkpoints.current.section,
      best: this.bestTime,
    });
    if (document.pointerLockElement === this.canvas) {
      try {
        document.exitPointerLock();
      } catch {
        /* ignore */
      }
    }
  }

  resumeGame(): void {
    if (this.state !== 'paused' || this.menu.isControlsOpen()) return;
    this.state = 'playing';
    this.menu.hideAll();
    this.input.clear();
    this.input.capturing = true;
    this.accumulator = 0;
    this.audio.resume();
    this.requestPointerLock();
  }

  /** Unpause and return to the latest checkpoint (timer keeps running). */
  restartFromCheckpoint(): void {
    if (this.state !== 'paused' && this.state !== 'playing') return;
    const wasPaused = this.state === 'paused';
    if (wasPaused) {
      this.state = 'playing';
      this.menu.hideAll();
      this.audio.resume();
      this.requestPointerLock();
    }
    this.input.clear();
    this.input.capturing = true;
    this.accumulator = 0;
    this.fadeState = 'idle';
    this.fadeValue = 0;
    this.setFade(0);
    this.respawnPlayer('manual');
  }

  returnToMenu(): void {
    if (document.pointerLockElement === this.canvas) {
      try {
        document.exitPointerLock();
      } catch {
        /* ignore */
      }
    }
    this.enterMenu();
  }

  private respawnPlayer(reason: 'fall' | 'manual'): void {
    const respawn = this.checkpoints.getRespawn();
    this.player.reset(respawn.x, respawn.y, respawn.z, respawn.yaw);
    this.cameraRig.reset(respawn.yaw);
    this.input.clear();
    this.accumulator = 0;
    this.audio.respawn();
    const def = this.checkpoints.current;
    const label = def.index === 0 ? 'START — MOVEMENT TUTORIAL' : `${def.label} — ${def.section.toUpperCase()}`;
    this.hud.showRespawnToast(label);
    this.updateHudHint(true);
    void reason;
  }

  private triggerFadeRespawn(reason: 'fall' | 'manual'): void {
    if (this.state !== 'playing' || this.fadeState !== 'idle') return;
    this.pendingRespawnReason = reason;
    this.fadeState = 'out';
    this.input.clear();
    this.player.velocity.set(0, 0, 0);
  }

  // ===========================================================================
  // Finish handling
  // ===========================================================================

  private finishRun(): void {
    if (this.state !== 'playing') return;
    this.state = 'finished';
    this.input.clear();
    this.input.capturing = false;
    this.accumulator = 0;
    this.viewModelVisible = false;
    this.vignetteEl.style.opacity = '0';

    const time = this.elapsed;
    const isNewBest = this.bestTime === null || time < this.bestTime;
    if (isNewBest) {
      this.bestTime = time;
      this.saveBestTime(time);
    }

    this.audio.finish();
    this.audio.update({
      active: false,
      speed: 0,
      onGround: true,
      sliding: false,
      sprinting: false,
      wallRunActive: false,
    });

    const segmentLabels = ['TUTORIAL', 'ROOFTOPS', 'SLIDES', 'WALL RUN', 'COMBO', 'FINISH'];
    const marks: Array<number | null> = [0, ...this.checkpoints.splits.slice(1), time];
    const splits: FinishSplit[] = segmentLabels.map((label, i) => {
      const from = marks[i];
      const to = marks[i + 1];
      const seconds = from !== null && to !== null && to >= from ? to - from : null;
      return { label, seconds };
    });
    const checkpointsReached = this.checkpoints.splits.filter((s) => s !== null).length - 1;

    if (document.pointerLockElement === this.canvas) {
      try {
        document.exitPointerLock();
      } catch {
        /* ignore */
      }
    }
    this.hud.hide(true);
    this.menu.showFinish({
      time,
      best: this.bestTime,
      isNewBest,
      splits,
      checkpointsReached,
      checkpointTotal: this.checkpoints.total,
    });
  }

  // ===========================================================================
  // Simulation
  // ===========================================================================

  private buildPlayerInput(): PlayerInput {
    const moveX =
      (this.input.isDown('KeyD') || this.input.isDown('ArrowRight') ? 1 : 0) -
      (this.input.isDown('KeyA') || this.input.isDown('ArrowLeft') ? 1 : 0);
    const moveZ =
      (this.input.isDown('KeyW') || this.input.isDown('ArrowUp') ? 1 : 0) -
      (this.input.isDown('KeyS') || this.input.isDown('ArrowDown') ? 1 : 0);
    const jumpPressed = this.input.consumePress('Space');
    const slidePressed = this.input.consumeAnyPress('ControlLeft', 'ControlRight', 'KeyC');
    const vaultPressed = this.input.consumePress('KeyE');
    return {
      moveX: clamp(moveX, -1, 1),
      moveZ: clamp(moveZ, -1, 1),
      sprint: this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight'),
      jumpHeld: this.input.isDown('Space'),
      jumpPressed,
      slidePressed,
      vaultPressed,
    };
  }

  private simulateFixed(dt: number): boolean {
    this.elapsed += dt;
    // The camera owns look direction; movement always follows the current yaw.
    this.player.setYaw(this.cameraRig.yaw);
    const input = this.buildPlayerInput();
    this.player.update(input, dt);

    for (const event of this.player.drainEvents()) this.handlePlayerEvent(event);

    // Checkpoint triggers.
    const hit = this.checkpoints.update(this.player.position, this.elapsed);
    if (hit) {
      this.audio.checkpoint();
      this.hud.setCheckpointProgress(hit.index, this.checkpoints.total);
      this.hud.showCheckpointToast(hit.index, hit.def.section, hit.def.label, hit.splitTime);
    }

    // Finish line crossing.
    const p = this.player.position;
    const f = this.level.finish;
    if (p.z <= f.z && p.x >= f.minX && p.x <= f.maxX && p.y >= f.minY && p.y <= f.maxY) {
      this.finishRun();
      return true;
    }

    // Fell into the city → fade and respawn at the latest checkpoint.
    if (p.y < KILL_Y) {
      this.triggerFadeRespawn('fall');
      return true;
    }
    return false;
  }

  private handlePlayerEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
        this.cameraRig.onJump();
        this.audio.jump();
        break;
      case 'land':
        this.cameraRig.onLand(event.impact);
        this.audio.land(event.impact);
        break;
      case 'footstep':
        this.audio.footstep(event.sprint);
        break;
      case 'slideStart':
        this.audio.slideStart();
        break;
      case 'slideEnd':
        break;
      case 'vaultStart':
        this.audio.vaultStart();
        break;
      case 'vaultEnd':
        this.audio.vaultEnd();
        break;
      case 'mantleStart':
        this.audio.mantleStart();
        break;
      case 'mantleEnd':
        this.audio.vaultEnd();
        break;
      case 'wallRunStart':
        this.audio.wallRunStart();
        break;
      case 'wallRunEnd':
        break;
      case 'wallJump':
        this.cameraRig.onWallJump();
        this.audio.wallJump();
        break;
      default:
        break;
    }
  }

  private updateFade(dt: number): void {
    if (this.fadeState === 'out') {
      this.fadeValue = Math.min(1, this.fadeValue + dt * 7.5);
      if (this.fadeValue >= 1) {
        this.respawnPlayer(this.pendingRespawnReason);
        this.fadeState = 'in';
      }
    } else if (this.fadeState === 'in') {
      this.fadeValue = Math.max(0, this.fadeValue - dt * 2.8);
      if (this.fadeValue <= 0) {
        this.fadeValue = 0;
        this.fadeState = 'idle';
      }
    }
    this.setFade(this.fadeValue);
  }

  private setFade(value: number): void {
    this.fadeEl.style.opacity = value.toFixed(3);
  }

  // ===========================================================================
  // Frame loop
  // ===========================================================================

  private readonly frame = (now: number): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.frame);

    const dt = Math.min(MAX_FRAME_DT, Math.max(0.0001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'menu') {
      this.updateMenu(dt);
    }

    this.sky.follow(this.camera);
    this.renderer.render(this.scene, this.camera);
  };

  private updatePlaying(dt: number): void {
    this.updateFade(dt);

    // Manual checkpoint restart (R).
    if (this.fadeState === 'idle' && this.input.consumePress('KeyR')) {
      this.triggerFadeRespawn('manual');
    }

    // While fading out to respawn, simulation is paused for a beat.
    if (this.fadeState !== 'out') {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 10) {
        this.accumulator -= FIXED_DT;
        steps++;
        this.simulateFixed(FIXED_DT);
        if (this.state !== 'playing') break;
      }
      if (steps >= 10) this.accumulator = 0;
    }

    if (this.state !== 'playing') {
      // finishRun() may have fired inside the fixed loop.
      this.viewModel.update(dt, {
        visible: false,
        onGround: true,
        sliding: false,
        wallRunActive: false,
        wallRunSide: 1,
        sprinting: false,
        speed: 0,
        vaultProgress: null,
        mantleProgress: null,
      });
      return;
    }

    const vaultProgress = this.player.getVaultProgress();
    const mantleProgress = this.player.getMantleProgress();

    // Camera and first-person body feedback are updated per rendered frame.
    this.cameraRig.update(dt, {
      position: this.player.position,
      velocity: this.player.velocity,
      onGround: this.player.onGround,
      sliding: this.player.sliding,
      eyeTarget: this.player.eyeTarget,
      wallRunActive: this.player.wallRunActive,
      wallRunSide: this.player.wallRunSide,
      sprinting: this.player.sprinting,
      vaultProgress,
      mantleProgress,
    });

    this.viewModel.update(dt, {
      visible: this.viewModelVisible,
      onGround: this.player.onGround,
      sliding: this.player.sliding,
      wallRunActive: this.player.wallRunActive,
      wallRunSide: this.player.wallRunSide,
      sprinting: this.player.sprinting,
      speed: this.player.getHorizontalSpeed(),
      vaultProgress,
      mantleProgress,
    });

    // Sun shadow frustum follows the runner for crisp, stable local shadows.
    _sunTarget.copy(this.player.position);
    this.sun.position.copy(_sunTarget).addScaledVector(SUN_DIRECTION, 78);
    this.sun.target.position.copy(_sunTarget);
    this.sun.target.updateMatrixWorld();

    // HUD.
    this.hud.setTime(this.elapsed);
    this.hud.setSection(this.level.getSection(this.player.position.z));
    this.hud.setSpeed(this.player.getSpeedKmh());
    this.updateHudHint(false);

    const speedT = clamp((this.player.getHorizontalSpeed() - 5.2) / 4.2, 0, 1);
    this.vignetteEl.style.opacity = (0.35 + speedT * 0.65).toFixed(2);

    this.audio.update({
      active: true,
      speed: this.player.getHorizontalSpeed(),
      onGround: this.player.onGround,
      sliding: this.player.sliding,
      sprinting: this.player.sprinting,
      wallRunActive: this.player.wallRunActive,
    });
  }

  private updateHudHint(force: boolean): void {
    if (this.state !== 'playing' && !force) return;
    let hint: Hint | null = null;
    const p = this.player;

    if (p.wallRunActive) {
      hint = { keys: 'SPACE', text: 'WALL JUMP OFF THE WALL' };
    } else {
      hint = this.level.getHint(p.position.x, p.position.y, p.position.z);
      if (!hint) {
        const plan = p.parkour.findVaultPlan(p.position, p.getForward(_forward), p.getHorizontalSpeed(), p.height);
        if (plan) hint = { keys: 'E', text: 'VAULT' };
      }
    }
    this.hud.setHint(hint);
  }

  private updateMenu(dt: number): void {
    this.menuTime += dt;
    const t = this.menuTime;
    const camX = 10.2 + Math.sin(t * 0.07) * 1.35;
    const camY = 35.4 + Math.sin(t * 0.09) * 0.35;
    const camZ = 6.4 + Math.cos(t * 0.055) * 0.85;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(-2.4, 29.0, -52);
    if (Math.abs(this.camera.fov - 60) > 0.01) {
      this.camera.fov = 60;
      this.camera.updateProjectionMatrix();
    }
    this.sun.position.copy(_menuTarget).addScaledVector(SUN_DIRECTION, 82);
    this.sun.target.position.copy(_menuTarget);
    this.sun.target.updateMatrixWorld();
    this.vignetteEl.style.opacity = '0';
  }

  // ===========================================================================
  // Test helpers & cleanup
  // ===========================================================================

  /** Places the player at an exact spot (used by automated verification). */
  debugTeleport(x: number, y: number, z: number, yaw = 0): void {
    this.player.reset(x, y, z, yaw);
    this.cameraRig.reset(yaw);
    this.accumulator = 0;
  }

  dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    document.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('keydown', this.onGlobalKeyDown, true);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.input.dispose();
    this.menu.dispose();
    this.audio.dispose();
    this.viewModel.dispose();
    this.sky.dispose();
    this.level.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}
