import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PCFSoftShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  HalfFloatType,
  SRGBColorSpace,
  Scene,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { CFG, FIXED_STEP, MAX_STEPS_PER_FRAME } from '../player/PlayerConfig';
import { PlayerController } from '../player/PlayerController';
import type { PlayerEvent } from '../player/PlayerState';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { CityGenerator } from '../world/CityGenerator';
import { CheckpointSystem } from '../world/Checkpoints';
import { Level } from '../world/Level';
import { createMaterials, type GameMaterials } from '../world/Materials';
import { PALETTE } from '../world/Palette';
import { Sky } from '../world/Sky';
import { START_HINT } from '../world/levelData';
import { GameState } from './GameState';
import { Input } from './Input';
import { loadSettings, saveSettings, type GameSettings } from './Settings';

/**
 * Game wires everything together: renderer, world, player, UI and audio.
 *
 * The simulation runs on a fixed 120 Hz step with an accumulator, and the
 * camera interpolates between the last two steps, so movement is identical at
 * any refresh rate and still looks smooth on a 144 Hz monitor.
 */
export class Game {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera: PerspectiveCamera;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private sun: DirectionalLight;
  private envMap: WebGLRenderTarget;
  private outputPass: OutputPass;

  private materials: GameMaterials;
  private sky: Sky;
  private city: CityGenerator;
  private level: Level;

  private controller: PlayerController;
  private fpCam: FirstPersonCamera;
  private body: PlayerBody;
  private checkpoints: CheckpointSystem;

  private input: Input;
  private hud: HUD;
  private menu: Menu;
  private audio = new AudioManager();
  private state = new GameState();
  private settings: GameSettings;

  private accumulator = 0;
  private lastFrame = 0;
  private renderPos = new Vector3();
  private events: PlayerEvent[] = [];
  private fps = 60;
  private qualityTimer = 0;
  private qualityReduced = false;
  private vaultCue = false;
  private cueCountdown = 0;
  private disposed = false;

  constructor(private readonly canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.settings = loadSettings();

    // ---- renderer ------------------------------------------------------
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.86;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;

    // ---- scene ---------------------------------------------------------
    this.scene.background = new Color(PALETTE.haze);
    this.scene.fog = new FogExp2(0xd8e9f7, 0.0013);

    this.camera = new PerspectiveCamera(this.settings.fov, window.innerWidth / window.innerHeight, 0.05, 5200);

    this.materials = createMaterials();
    this.sky = new Sky();
    this.scene.add(this.sky.group);

    this.level = new Level(this.materials);
    this.scene.add(this.level.group);

    this.city = new CityGenerator(this.materials, this.level.data.bounds);
    this.scene.add(this.city.group);

    // ---- lighting ------------------------------------------------------
    const hemi = new HemisphereLight(0xc8e2f8, 0x8d969e, 1.05);
    this.scene.add(hemi);

    this.sun = new DirectionalLight(0xfff2db, 2.75);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 20;
    this.sun.shadow.camera.far = 320;
    this.sun.shadow.camera.left = -48;
    this.sun.shadow.camera.right = 48;
    this.sun.shadow.camera.top = 48;
    this.sun.shadow.camera.bottom = -48;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sun.target);

    // Reflections for the glass towers, baked once from the sky dome.
    const pmrem = new PMREMGenerator(this.renderer);
    const envScene = new Scene();
    const envSky = new Sky();
    envScene.add(envSky.group);
    this.envMap = pmrem.fromScene(envScene, 0, 1, 5000);
    this.scene.environment = this.envMap.texture;
    envSky.dispose();
    pmrem.dispose();

    // ---- player --------------------------------------------------------
    this.controller = new PlayerController(this.level.world);
    const spawn = this.level.data.spawn;
    this.controller.setSpawn(spawn.x, spawn.y, spawn.z, spawn.yaw);
    this.controller.respawn(true);
    this.fpCam = new FirstPersonCamera(this.camera);
    this.fpCam.reset(spawn.yaw, CFG.eyeStand);
    this.body = new PlayerBody();
    this.checkpoints = new CheckpointSystem(this.level.data);

    // ---- post processing -------------------------------------------------
    // EffectComposer allocates its own non-multisampled targets by default, so
    // the renderer's `antialias: true` would never apply - everything is drawn
    // through the composer. Give it a 4x multisampled target instead.
    const dpr = Math.min(window.devicePixelRatio, 2);
    const rt = new WebGLRenderTarget(
      Math.max(1, Math.floor(window.innerWidth * dpr)),
      Math.max(1, Math.floor(window.innerHeight * dpr)),
      { type: HalfFloatType, samples: 4 },
    );
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    const viewPass = new RenderPass(this.body.scene, this.camera);
    viewPass.clear = false;
    viewPass.clearDepth = true;
    this.composer.addPass(viewPass);
    // Threshold sits above the brightness of a sunlit white roof, so only the
    // sky and specular highlights bloom. A lower threshold washes out the
    // whole image, because in this game almost everything *is* white.
    this.bloom = new UnrealBloomPass(
      { x: window.innerWidth, y: window.innerHeight } as unknown as never,
      0.2,
      0.45,
      1.3,
    );
    this.bloom.enabled = this.settings.bloom;
    this.composer.addPass(this.bloom);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(window.innerWidth, window.innerHeight);

    // ---- ui / input -------------------------------------------------------
    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartRun: () => this.startRun(),
      onRestartCheckpoint: () => {
        this.respawn(false);
        this.resume();
      },
      onMainMenu: () => this.toMainMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });

    this.input = new Input(canvas);
    this.input.attach();
    this.input.on('pause', () => this.togglePause());
    this.input.on('restart', () => {
      if (this.state.phase === 'playing') this.respawn(false);
    });
    this.input.on('lockLost', () => {
      if (this.state.phase === 'playing') this.pause();
    });
    this.input.on('lockGained', () => this.hud.hideHint());

    canvas.addEventListener('click', this.onCanvasClick);
    window.addEventListener('resize', this.onResize);

    this.applySettings(this.settings);
    // Menus do not own the keyboard: without this, a Space pressed on the
    // title screen stays armed and fires a jump on the run's first step.
    this.input.captureMovement = false;
    this.menu.show('main');
    this.hud.setVisible(false);
  }

  // =====================================================================
  // lifecycle
  // =====================================================================
  start(): void {
    this.lastFrame = performance.now();
    requestAnimationFrame(this.frame);
  }

  private startRun(): void {
    this.audio.init();
    this.audio.resume();
    this.checkpoints.reset();
    this.level.resetMarkers();
    this.controller.setSpawn(
      this.level.data.spawn.x,
      this.level.data.spawn.y,
      this.level.data.spawn.z,
      this.level.data.spawn.yaw,
    );
    this.controller.respawn(true);
    this.fpCam.reset(this.level.data.spawn.yaw, CFG.eyeStand);
    this.controller.pendingYaw = null;
    this.state.startRun();
    this.accumulator = 0;
    this.menu.hide();
    this.hud.setVisible(true);
    this.hud.showHint(START_HINT, 7);
    this.input.captureMovement = true;
    this.input.requestLock();
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.captureMovement = false;
    this.input.releaseLock();
    this.audio.slideEnd();
    this.menu.showPause();
    this.hud.setVisible(false);
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.state.phase = 'playing';
    this.input.captureMovement = true;
    this.menu.hide();
    this.hud.setVisible(true);
    this.accumulator = 0;
    this.lastFrame = performance.now();
    this.audio.resume();
    this.input.requestLock();
    // Browsers refuse a pointer-lock request made right after ESC released it.
    window.setTimeout(() => {
      if (this.state.phase === 'playing' && !this.input.locked) {
        this.hud.showHint('Click to capture the mouse', 6);
      }
    }, 350);
  }

  private togglePause(): void {
    if (this.state.phase === 'playing') this.pause();
    else if (this.state.phase === 'paused') this.resume();
  }

  private toMainMenu(): void {
    this.state.phase = 'menu';
    this.input.captureMovement = false;
    this.input.releaseLock();
    this.audio.slideEnd();
    this.hud.setVisible(false);
    this.menu.show('main');
  }

  private finishRun(): void {
    if (this.state.phase !== 'playing') return;
    this.state.finish();
    this.audio.finish();
    this.audio.slideEnd();
    this.input.captureMovement = false;
    this.input.releaseLock();
    this.hud.setVisible(false);
    this.menu.showFinish(this.state.lastTime ?? 0, this.state.bestTime, this.state.isNewBest, this.state.respawns);
  }

  private respawn(fell: boolean): void {
    const point = this.checkpoints.respawnPoint();
    this.controller.setSpawn(point.x, point.y, point.z, point.yaw);
    this.controller.respawn();
    if (this.controller.pendingYaw !== null) {
      this.fpCam.reset(this.controller.pendingYaw, CFG.eyeStand);
      this.controller.pendingYaw = null;
    }
    this.accumulator = 0;
    this.audio.slideEnd();
    if (fell) {
      this.state.respawns++;
      this.hud.flashFall();
      this.hud.showToast('Respawn', 'back to the last checkpoint', 1.5);
    }
  }

  private applySettings(settings: GameSettings): void {
    this.settings = settings;
    saveSettings(settings);
    this.audio.setVolume(settings.volume);
    this.bloom.enabled = settings.bloom && !this.qualityReduced;
    if (Math.abs(this.camera.fov - settings.fov) > 0.01 && this.state.phase !== 'playing') {
      this.camera.fov = settings.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  /** Re-acquires pointer lock after the browser drops it mid-run. */
  private onCanvasClick = (): void => {
    if (this.state.phase === 'playing' && !this.input.locked) {
      this.audio.init();
      this.input.requestLock();
    }
  };

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    // composer.setSize() already forwards the device-pixel size to every pass;
    // calling bloom.setSize(w, h) again would re-build its mip chain from CSS
    // pixels and halve the bloom resolution.
    this.composer.setSize(w, h);
  };

  // =====================================================================
  // frame
  // =====================================================================
  private frame = (now: number): void => {
    if (this.disposed) return;
    requestAnimationFrame(this.frame);

    const rawDt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    this.fps += (1 / Math.max(rawDt, 1e-4) - this.fps) * 0.08;

    const playing = this.state.phase === 'playing';

    // ---- look ----------------------------------------------------------
    const mouse = this.input.takeMouseDelta();
    if (playing && this.input.locked) {
      this.fpCam.applyMouse(mouse.dx, this.settings.invertY ? -mouse.dy : mouse.dy, this.settings.sensitivity);
    }

    // ---- simulate -------------------------------------------------------
    const inputState = this.input.sample(this.fpCam.yaw, this.settings.autoSprint);
    if (playing) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_STEP && steps < MAX_STEPS_PER_FRAME) {
        this.controller.fixedStep(FIXED_STEP, inputState);
        this.accumulator -= FIXED_STEP;
        steps++;
        this.checkTriggers();
        if (this.state.phase !== 'playing') break;
      }
      // If the tab stalled, drop the backlog instead of fast-forwarding.
      if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;
      // Only consume edge-triggered presses once the simulation has actually
      // seen them. On a display faster than the 120 Hz fixed step some frames
      // run zero steps, and clearing there would silently drop jump/slide/
      // vault taps instead of buffering them.
      if (steps > 0) this.input.clearEdges();
      this.state.tick(dt);
    }

    // ---- reactions -------------------------------------------------------
    this.controller.drainEvents(this.events);
    if (playing) {
      this.audio.handleEvents(this.events);
      this.fpCam.handleEvents(this.events, this.settings.cameraMotion);
    }
    this.audio.update(this.controller.state, playing);

    // ---- camera + world ---------------------------------------------------
    const alpha = Math.min(this.accumulator / FIXED_STEP, 1);
    this.controller.getRenderPosition(alpha, this.renderPos);
    this.fpCam.update(dt, this.controller.state, playing ? inputState.right : 0, this.renderPos, {
      sensitivity: this.settings.sensitivity,
      motion: this.settings.cameraMotion,
      fov: this.settings.fov,
    });
    this.body.update(dt, this.controller.state, this.camera, playing);
    this.sky.update(dt);
    this.sky.follow(this.camera.position.x, this.camera.position.z);
    this.updateSun();

    // ---- hud ---------------------------------------------------------------
    this.cueCountdown -= dt;
    if (this.cueCountdown <= 0) {
      this.cueCountdown = 0.1;
      this.vaultCue = playing && this.controller.parkour.canVault(this.controller.state, this.fpCam.yaw);
    }
    this.hud.update(dt, {
      time: this.state.runTime,
      speed: this.controller.state.horizontalSpeed,
      mode: this.controller.state.mode,
      checkpoint: this.checkpoints.current,
      checkpointTotal: this.checkpoints.total,
      fps: this.fps,
      showSpeed: this.settings.showSpeed,
      showFps: false,
      canVault: this.vaultCue,
    });

    this.maybeReduceQuality(dt);
    this.composer.render();
  };

  private checkTriggers(): void {
    const s = this.controller.state;
    const cp = this.checkpoints.update(s.prevPos, s.pos);
    if (cp) {
      this.state.checkpointIndex = cp.index;
      this.level.setCheckpointActivated(cp.index, true);
      this.controller.setSpawn(cp.spawnX, cp.spawnY + 0.05, cp.spawnZ, cp.yaw);
      this.audio.checkpoint();
      this.hud.showToast(cp.label, `checkpoint ${cp.index + 1} of ${this.checkpoints.total}`);
      this.hud.showHint(cp.hint, 5);
    }
    if (this.checkpoints.finished(s.prevPos, s.pos)) {
      this.finishRun();
      return;
    }
    if (this.controller.hasFallen) this.respawn(true);
  }

  private updateSun(): void {
    const dir = this.sky.sunDirection;
    const p = this.renderPos;
    this.sun.position.set(p.x + dir.x * 140, p.y + dir.y * 140, p.z + dir.z * 140);
    this.sun.target.position.set(p.x, p.y, p.z);
    this.sun.target.updateMatrixWorld();
  }

  /** One-shot graceful degradation if the machine cannot hold a decent rate. */
  private maybeReduceQuality(dt: number): void {
    if (this.qualityReduced || this.state.phase !== 'playing') return;
    this.qualityTimer += dt;
    if (this.qualityTimer < 4) return;
    if (this.fps < 45) {
      this.qualityReduced = true;
      this.bloom.enabled = false;
      const ratio = Math.min(window.devicePixelRatio, 1);
      this.renderer.setPixelRatio(ratio);
      this.composer.setPixelRatio(ratio);
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.qualityTimer = 0;
  }

  dispose(): void {
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.input.detach();
    this.audio.dispose();
    this.level.dispose();
    this.city.dispose();
    this.sky.dispose();
    this.body.dispose();
    for (const m of this.materials.all()) m.dispose();
    for (const t of this.materials.textures) t.dispose();
    this.envMap.dispose();
    this.scene.environment = null;
    // EffectComposer.dispose() only frees its own two targets - each pass owns
    // render targets and materials it must release itself.
    this.bloom.dispose();
    this.outputPass.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }

  /**
   * Development helper, reachable from the console as `game.jumpToCheckpoint(n)`.
   * Not wired to any UI - it exists for tuning the level and for the automated
   * screenshot pass. Pass -1 to go back to the start roof.
   */
  jumpToCheckpoint(index: number): void {
    const list = this.level.data.checkpoints;
    const clamped = Math.max(-1, Math.min(index, list.length - 1));
    this.checkpoints.current = clamped;
    for (let i = 0; i < list.length; i++) this.level.setCheckpointActivated(i, i <= clamped);
    const point = this.checkpoints.respawnPoint();
    this.controller.setSpawn(point.x, point.y, point.z, point.yaw);
    this.controller.respawn(true);
    this.fpCam.reset(point.yaw, CFG.eyeStand);
    this.controller.pendingYaw = null;
    this.state.checkpointIndex = clamped;
    this.accumulator = 0;
  }

  /** Exposed for the automated smoke test. */
  get debug(): Record<string, unknown> {
    return {
      phase: this.state.phase,
      time: this.state.runTime,
      checkpoint: this.checkpoints.current,
      pos: this.controller.state.pos.toArray(),
      mode: this.controller.state.mode,
      speed: this.controller.state.horizontalSpeed,
      fps: this.fps,
      parts: this.level.data.parts.length,
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }
}
