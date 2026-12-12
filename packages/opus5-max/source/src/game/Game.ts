/**
 * Game shell: renderer, scene, fixed-step loop, and the glue between the
 * player, the level and the interface.
 *
 * Movement runs at a fixed 120 Hz regardless of frame rate; rendering
 * interpolates between the last two steps, so the game plays identically on a
 * 60 Hz laptop and a 240 Hz monitor.
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { Input } from '../core/Input';
import { Settings } from '../core/Settings';
import { clamp } from '../core/MathUtils';
import { MaterialLibrary, makeSkyTexture, SKY } from '../world/Materials';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel, type LevelData, type HintZone } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { CheckpointSystem } from '../world/Checkpoints';
import { PlayerController, MoveState, MOVE } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import { GameState, Phase } from './GameState';

const FIXED_STEP = 1 / 120;
/** Enough steps that even a 10 fps machine keeps up with real time. */
const MAX_STEPS = 12;
/** Direction from the scene towards the sun. */
const SUN_DIR = new THREE.Vector3(-0.42, 0.78, 0.47).normalize();
const SHADOW_EXTENT = 40;
const SHADOW_MAP = 2048;

const nextFrame = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => r()));

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;

  private readonly sun: THREE.DirectionalLight;
  private readonly sunTarget = new THREE.Object3D();
  private skyTexture: THREE.Texture | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private readonly lib = new MaterialLibrary();
  private readonly collision = new CollisionWorld();
  private level!: LevelData;
  private city!: CityGenerator;
  private checkpoints!: CheckpointSystem;

  private readonly input: Input;
  private player!: PlayerController;
  private fpsCamera!: FirstPersonCamera;
  private body!: PlayerBody;

  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio = new AudioManager();
  private readonly state = new GameState();
  private readonly settings: Settings;

  private accumulator = 0;
  private lastTime = 0;
  private running = false;
  private fps = 60;
  private readonly shownHints = new Set<string>();
  private readonly tmpVec = new THREE.Vector3();
  private rafId = 0;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement, settings: Settings) {
    this.settings = settings;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(this.targetPixelRatio());
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.26;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, 0.08, 2600);
    this.scene.add(this.camera);
    this.scene.fog = new THREE.Fog(SKY.fog.getHex(), 260, 2300);

    // ---- lighting ---------------------------------------------------------
    const hemi = new THREE.HemisphereLight(0xa9cdf0, 0xe6ecf2, 0.82);
    this.scene.add(hemi);

    this.sun = new THREE.DirectionalLight(0xfff4dd, 2.75);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 320;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.075;
    const cam = this.sun.shadow.camera;
    cam.left = -SHADOW_EXTENT; cam.right = SHADOW_EXTENT;
    cam.top = SHADOW_EXTENT; cam.bottom = -SHADOW_EXTENT;
    cam.updateProjectionMatrix();
    this.scene.add(this.sun, this.sunTarget);
    this.sun.target = this.sunTarget;

    this.input = new Input(canvas);
    // Chrome refuses a pointer-lock request made too soon after an unlock, so
    // clicking the view always re-captures the mouse while a run is live.
    canvas.addEventListener('click', () => {
      if (this.state.phase === Phase.Playing && !this.input.locked) this.input.requestLock();
    });
    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartRun: () => this.startRun(),
      onRestartCheckpoint: () => { this.respawn(false); this.resume(); },
      onQuitToMenu: () => this.toMenu(),
      onSettingsChanged: () => this.applySettings(),
    });

    window.addEventListener('resize', this.onResize);
  }

  /* ------------------------------------------------------------- loading */

  async load(): Promise<void> {
    this.menu.show('loading');
    this.menu.setLoadingProgress(0.08);
    await nextFrame();

    // Sky + environment map (also used for the glass reflections).
    this.skyTexture = makeSkyTexture(SUN_DIR);
    this.scene.background = this.skyTexture;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.envRT = pmrem.fromEquirectangular(this.skyTexture);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();
    this.menu.setLoadingProgress(0.26);
    await nextFrame();

    this.level = buildLevel(this.lib, this.collision);
    this.scene.add(this.level.root);
    this.menu.setLoadingProgress(0.56);
    await nextFrame();

    this.city = new CityGenerator(this.lib, this.level.bounds);
    this.scene.add(this.city.group);
    this.menu.setLoadingProgress(0.76);
    await nextFrame();

    this.checkpoints = new CheckpointSystem(this.level);
    this.scene.add(this.checkpoints.group);
    this.checkpoints.onReached = (spec) => {
      this.hud.toast('Checkpoint', spec.label);
      this.audio.checkpoint();
    };

    this.player = new PlayerController(this.collision, this.input);
    this.fpsCamera = new FirstPersonCamera(this.camera, this.player, this.input, this.settings);
    this.body = new PlayerBody(this.player, this.camera, this.scene);
    this.wirePlayerEvents();

    this.input.onLockChange = (locked) => {
      if (!locked && this.state.phase === Phase.Playing) this.pause();
    };
    this.input.onPause = () => {
      if (this.state.phase === Phase.Playing) this.pause();
    };
    this.input.onRestart = () => {
      if (this.state.phase === Phase.Playing) this.respawn(false);
    };

    this.buildComposer();
    this.applySettings();
    this.menu.setLoadingProgress(0.92);
    await nextFrame();

    // Park the player at the spawn so the menu has a real view behind it.
    this.player.respawn(this.level.spawn.position, this.level.spawn.yaw);
    this.player.pitch = -0.06;
    this.updateSun();
    this.renderer.compile(this.scene, this.camera);
    this.menu.setLoadingProgress(1);
    await nextFrame();

    this.state.phase = Phase.Menu;
    this.menu.show('main');
    this.hud.setActive(false);
    this.start();
  }

  private buildComposer(): void {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const target = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      samples: 4,
      colorSpace: THREE.LinearSRGBColorSpace,
    });
    const composer = new EffectComposer(this.renderer, target);
    composer.addPass(new RenderPass(this.scene, this.camera));
    // Threshold sits above a sunlit white roof so only the sky, glints and the
    // red runner-vision markers actually bloom.
    const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.24, 0.5, 1.28);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    this.composer = composer;
    this.bloom = bloom;
  }

  private wirePlayerEvents(): void {
    this.player.events = {
      onJump: (kind) => this.audio.jump(kind),
      onLand: (impact, rolled) => {
        this.audio.land(impact, rolled);
        if (impact > MOVE.hardLandSpeed) this.hud.flash('white', 0.16, 4);
      },
      onFootstep: (speed) => this.audio.footstep(speed),
      onSlideStart: (speed) => this.audio.setSliding(true, speed),
      onSlideEnd: () => this.audio.setSliding(false),
      onWallRunStart: () => this.audio.wallRun(),
      onWallRunEnd: () => undefined,
      onVault: () => this.audio.vault(),
      onMantle: () => this.audio.mantle(),
    };
  }

  /* ------------------------------------------------------------ settings */

  private targetPixelRatio(): number {
    const dpr = window.devicePixelRatio || 1;
    return Math.min(dpr, this.settings?.highQuality ? 1.75 : 1.1);
  }

  private applySettings(): void {
    this.audio.setVolume(this.settings.volume);
    this.hud.setFpsVisible(this.settings.showFps);
    const pr = this.targetPixelRatio();
    if (Math.abs(this.renderer.getPixelRatio() - pr) > 0.001) {
      this.renderer.setPixelRatio(pr);
      this.onResize();
    }
  }

  /* --------------------------------------------------------- run control */

  private startRun(): void {
    this.audio.unlock();
    this.shownHints.clear();
    this.checkpoints.reset();
    this.state.startRun();
    this.state.phase = Phase.Playing;
    this.player.respawn(this.level.spawn.position, this.level.spawn.yaw);
    this.fpsCamera.reset();
    this.menu.show('none');
    this.hud.setActive(true);
    this.hud.hideHint();
    this.hud.flash('white', 0.85, 3);
    this.input.enabled = true;
    this.input.requestLock();
    this.audio.resume();
  }

  private resume(): void {
    if (this.state.phase !== Phase.Paused) return;
    this.state.phase = Phase.Playing;
    this.menu.show('none');
    this.hud.setActive(true);
    this.input.enabled = true;
    this.input.reset();
    this.input.requestLock();
    this.audio.resume();
    this.accumulator = 0;
  }

  private pause(): void {
    if (this.state.phase !== Phase.Playing) return;
    this.state.phase = Phase.Paused;
    this.input.enabled = false;
    this.input.releaseLock();
    this.menu.show('pause');
    this.hud.setActive(false);
    this.audio.setSliding(false);
    this.audio.setWind(0);
  }

  private toMenu(): void {
    this.state.phase = Phase.Menu;
    this.state.running = false;
    this.input.enabled = false;
    this.input.releaseLock();
    this.checkpoints.reset();
    this.player.respawn(this.level.spawn.position, this.level.spawn.yaw);
    this.player.pitch = -0.06;
    this.fpsCamera.reset();
    this.menu.show('main');
    this.hud.setActive(false);
    this.audio.setSliding(false);
    this.audio.setWind(0);
  }

  private respawn(counted: boolean): void {
    const point = this.checkpoints.respawn;
    this.player.respawn(point.position, point.yaw);
    this.fpsCamera.reset();
    this.audio.setSliding(false);
    this.audio.respawn();
    this.hud.flash('red', 0.4, 3.2);
    if (counted) this.state.deaths++;
    this.accumulator = 0;
  }

  private finishRun(): void {
    if (this.state.phase !== Phase.Playing) return;
    this.state.finishRun();
    this.state.phase = Phase.Finished;
    this.input.enabled = false;
    this.input.releaseLock();
    this.audio.setSliding(false);
    this.audio.setWind(0);
    this.audio.finish();
    this.hud.setActive(false);
    this.hud.flash('white', 0.7, 2);
    this.menu.showFinish(this.state.lastTime, this.state.best, this.state.deaths, this.state.lastWasRecord);
  }

  /* ----------------------------------------------------------- main loop */

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  private frame = (now: number): void => {
    this.rafId = requestAnimationFrame(this.frame);
    const raw = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = clamp(raw, 0, 0.1);
    this.fps += (1 / Math.max(raw, 0.0001) - this.fps) * 0.08;

    const playing = this.state.phase === Phase.Playing;

    if (playing) {
      // Look is applied per rendered frame so the mouse never feels quantised.
      this.fpsCamera.applyLook();
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_STEP && steps < MAX_STEPS) {
        this.player.update(FIXED_STEP);
        this.state.tick(FIXED_STEP);
        this.accumulator -= FIXED_STEP;
        steps++;
      }
      if (steps === MAX_STEPS) this.accumulator = 0;   // we are behind; drop the backlog
      this.afterSteps(dt);
    } else {
      this.accumulator = 0;
      if (this.state.phase === Phase.Menu) this.orbitMenuCamera(dt);
    }

    const alpha = playing ? this.accumulator / FIXED_STEP : 1;
    this.fpsCamera.update(dt, alpha);
    this.body.update(dt, alpha);
    this.checkpoints.update(dt, this.player.position, this.player.height);
    this.updateSun();

    if (playing) {
      this.hud.setLockPrompt(!this.input.locked);
      this.hud.update(dt, {
        time: this.state.time,
        speed: this.player.speed,
        maxSpeed: MOVE.sprintSpeed,
        state: this.player.state,
        prompt: this.player.prompt,
        section: this.checkpoints.label,
        checkpointsReached: this.checkpoints.reachedCount,
        checkpointsTotal: this.checkpoints.total,
        fps: this.fps,
      });
    }

    this.render();
  };

  /** Triggers, hints, respawns and the finish check — once per rendered frame. */
  private afterSteps(dt: number): void {
    const p = this.player;

    this.audio.setWind(p.speed);
    this.audio.setSliding(p.state === MoveState.Slide, p.speed);

    if (p.position.y < this.level.killY || !this.insideBounds(p.position)) {
      this.respawn(true);
      return;
    }

    for (const zone of this.level.hints) {
      if (this.shownHints.has(zone.id)) continue;
      if (this.inBox(zone, p.position)) {
        this.shownHints.add(zone.id);
        this.hud.showHint(zone.text, zone.hold);
      }
    }

    if (this.checkpoints.update(dt, p.position, p.height)) this.finishRun();
  }

  private inBox(zone: HintZone, p: THREE.Vector3): boolean {
    const b = zone.box;
    return p.x >= b.min.x && p.x <= b.max.x && p.y >= b.min.y && p.y <= b.max.y && p.z >= b.min.z && p.z <= b.max.z;
  }

  private insideBounds(p: THREE.Vector3): boolean {
    const b = this.level.bounds;
    return p.x > b.min.x - 90 && p.x < b.max.x + 90 && p.z > b.min.z - 90 && p.z < b.max.z + 90;
  }

  /** Slow drift across the start roof while the main menu is up. */
  private menuTime = 0;
  private orbitMenuCamera(dt: number): void {
    this.menuTime += dt;
    this.player.yaw = -Math.PI / 2 + Math.sin(this.menuTime * 0.12) * 0.42;
    this.player.pitch = -0.05 + Math.sin(this.menuTime * 0.09) * 0.04;
    this.player.position.set(-46 + Math.sin(this.menuTime * 0.1) * 1.6, 40, Math.cos(this.menuTime * 0.08) * 1.4);
    this.player.prevPosition.copy(this.player.position);
  }

  /**
   * Keeps the shadow camera tight around the player and snaps it to the shadow
   * map's texel grid so the shadows do not crawl while running.
   */
  private updateSun(): void {
    const texel = (SHADOW_EXTENT * 2) / SHADOW_MAP;
    const focus = this.tmpVec.copy(this.player.position).addScaledVector(this.player.forward, 14);
    focus.x = Math.round(focus.x / texel) * texel;
    focus.y = Math.round(focus.y / texel) * texel;
    focus.z = Math.round(focus.z / texel) * texel;
    this.sunTarget.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 150);
    this.sunTarget.updateMatrixWorld();
    this.sun.updateMatrixWorld();
  }

  private render(): void {
    if (this.settings.highQuality && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private onResize = (): void => {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.targetPixelRatio());
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setSize(w, h);
      const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.bloom?.resolution.set(size.x, size.y);
    }
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.running = false;
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.audio.dispose();
    this.body?.dispose();
    this.city?.dispose();
    this.checkpoints?.dispose();
    this.lib.dispose();
    this.skyTexture?.dispose();
    this.envRT?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}
