/**
 * Game — renderer, scene, main loop and all the glue.
 *
 * The simulation advances on a fixed 120 Hz accumulator so movement is
 * identical on a 60 Hz laptop and a 240 Hz monitor; rendering and camera
 * animation happen once per displayed frame.
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { Level } from '../world/Level';
import { Sky, SUN_DIR } from '../world/Sky';
import { zoneContains } from '../world/Checkpoints';
import { PlayerController } from '../player/PlayerController';
import { TUNE } from '../player/PlayerState';
import { Input } from './Input';
import { GameState } from './GameState';
import { HUD } from '../ui/HUD';
import { Menu, Settings } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import { clamp } from '../core/Util';

const FIXED = 1 / 120;
const MAX_FRAME = 0.25;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private sky = new Sky();
  private sun = new THREE.DirectionalLight(0xfff2e2, 3.3);
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private level!: Level;
  private player!: PlayerController;
  private input = new Input();
  private state = new GameState();
  private hud = new HUD();
  private menu = new Menu();
  private audio = new AudioManager();

  private accumulator = 0;
  private menuTime = 0;
  private lastTime = 0;
  private running = false;
  private lockRequestAt = 0;
  private sunTarget = new THREE.Object3D();
  private frameTimes: number[] = [];
  private dynamicScale = 1;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
  }

  // =================================================================== setup

  async init(): Promise<void> {
    this.menu.showLoading(true);
    await frame();

    this.buildScene();
    this.level = new Level();
    this.scene.add(this.level.group);

    this.player = new PlayerController(this.level.collision, this.input, window.innerWidth / window.innerHeight);
    this.scene.add(this.player.body.body);
    this.scene.add(this.player.camera);
    this.player.sink = {
      onFootstep: (s) => this.audio.footstep(s),
      onJump: () => this.audio.jump(),
      onLand: (i) => this.audio.land(i),
      onSlideStart: () => this.audio.slideStart(),
      onSlideEnd: () => this.audio.slideEnd(),
      onWallRun: () => this.audio.wallRun(),
      onVault: () => this.audio.vault(),
      onMantle: () => this.audio.mantle(),
    };
    this.player.teleport(this.level.spawn.position, this.level.spawn.yaw);

    this.setupPostFx();
    this.applySettings(this.menu.settings);
    this.bindUi();
    this.input.attach();

    // warm the shader cache so the first seconds do not hitch
    this.renderer.compile(this.scene, this.player.camera);
    await frame();

    this.exposeDebugHook();
    this.menu.showLoading(false);
    this.state.phase = 'menu';
    this.menu.showMenu(true);
    this.start();
  }

  /**
   * Development-only inspection/teleport hook (removed by the production
   * build). Handy for jumping straight to a section while tuning movement.
   */
  private exposeDebugHook(): void {
    if (!import.meta.env.DEV) return;
    (window as unknown as Record<string, unknown>).__rf = {
      state: () => {
        const s = this.player.state;
        return {
          phase: this.state.phase,
          mode: s.mode,
          x: +s.position.x.toFixed(2),
          y: +s.position.y.toFixed(2),
          z: +s.position.z.toFixed(2),
          speed: +s.speed.toFixed(2),
          vy: +s.velocity.y.toFixed(2),
          grounded: s.grounded,
          wallSide: s.wallSide,
          height: +s.height.toFixed(2),
          cp: this.level.checkpoints.current,
          time: +this.state.time.toFixed(2),
          falls: this.state.falls,
        };
      },
      teleport: (x: number, y: number, z: number, yaw = -Math.PI / 2) => {
        this.player.teleport(new THREE.Vector3(x, y, z), yaw);
      },
      checkpoint: (i: number) => {
        this.level.checkpoints.current = i;
        const cp = this.level.checkpoints.active;
        this.player.teleport(new THREE.Vector3(cp.position.x, cp.position.y + 0.05, cp.position.z), cp.yaw);
      },
      checkpoints: () => this.level.checkpoints.list.map((c) => ({
        i: c.index, label: c.label, x: c.position.x, y: c.position.y, z: c.position.z,
      })),
      look: (yaw: number, pitch: number) => {
        this.player.state.yaw = yaw;
        this.player.state.pitch = pitch;
      },
      boxes: () => this.level.collision.boxes.length,
    };
  }

  private buildScene(): void {
    this.scene.background = null;
    this.scene.fog = new THREE.Fog(0xd2e4f4, 150, 1250);
    this.scene.add(this.sky.mesh);

    const env = this.sky.buildEnvironment(this.renderer);
    this.scene.environment = env;
    this.scene.environmentIntensity = 0.38;

    const hemi = new THREE.HemisphereLight(0xb6d4f0, 0xe8e6e2, 0.62);
    this.scene.add(hemi);

    this.sun.position.copy(SUN_DIR).multiplyScalar(130);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const cam = this.sun.shadow.camera;
    cam.left = -62;
    cam.right = 62;
    cam.top = 62;
    cam.bottom = -62;
    cam.near = 1;
    cam.far = 320;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun);
    this.scene.add(this.sunTarget);
    this.sun.target = this.sunTarget;
  }

  private setupPostFx(): void {
    try {
      const size = new THREE.Vector2();
      this.renderer.getDrawingBufferSize(size);
      const target = new THREE.WebGLRenderTarget(size.x, size.y, {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      const composer = new EffectComposer(this.renderer, target);
      composer.addPass(new RenderPass(this.scene, this.player.camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.16, 0.55, 1.05);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
    } catch (err) {
      console.warn('Post-processing unavailable, falling back to direct rendering.', err);
      this.composer = null;
    }
  }

  private bindUi(): void {
    this.menu.onStart = () => this.startRun();
    this.menu.onResume = () => this.resume();
    this.menu.onRestartCheckpoint = () => {
      this.respawn(false);
      this.resume();
    };
    this.menu.onRestartRun = () => this.startRun();
    this.menu.onQuit = () => this.toMenu();
    this.menu.onSettingsChanged = (s) => this.applySettings(s);

    window.addEventListener('resize', () => this.resize());
    document.addEventListener('pointerlockchange', () => this.onPointerLockChange());
    document.addEventListener('pointerlockerror', () => {
      // the browser refuses locks requested too soon after an unlock
      this.lockRequestAt = 0;
    });
    this.canvas.addEventListener('click', () => {
      if (this.state.phase === 'playing' && document.pointerLockElement !== this.canvas) this.requestLock();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state.phase === 'paused') this.resume();
        // normally the browser drops the pointer lock and that pauses us; this
        // covers the case where the lock was never granted in the first place
        else if (this.state.phase === 'playing' && document.pointerLockElement !== this.canvas) this.pause();
      }
    });
  }

  private applySettings(s: Settings): void {
    this.player.view.settings.sensitivity = s.sensitivity;
    this.player.view.settings.motion = s.motion;
    this.player.view.settings.baseFov = s.fov;
    if (this.renderer.shadowMap.enabled !== s.shadows) {
      this.renderer.shadowMap.enabled = s.shadows;
      this.sun.castShadow = s.shadows;
      // toggling shadows changes every program, so materials must recompile
      this.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.material) (m.material as THREE.Material).needsUpdate = true;
      });
    }
    if (this.bloomPass) this.bloomPass.enabled = s.bloom;
    this.audio.setEnabled(s.audio);
    this.player.body.setVisible(s.hands);
  }

  // ============================================================= run control

  private startRun(): void {
    this.audio.init();
    this.audio.setEnabled(this.menu.settings.audio);
    this.menu.showMenu(false);
    this.menu.showPause(false, 0);
    this.menu.hideFinish();
    this.hud.show();
    this.state.reset();
    this.state.phase = 'playing';
    this.level.checkpoints.reset();
    this.level.resetHints();
    this.input.clearAll();
    this.player.teleport(this.level.spawn.position, this.level.spawn.yaw);
    this.hud.setSection(this.level.checkpoints.list[0].label);
    this.hud.setTime(0);
    this.hud.toast('GO', 'SPRINT EAST');
    this.requestLock();
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.menu.showPause(false, 0);
    this.state.phase = 'playing';
    this.input.clearAll();
    this.audio.resume();
    this.requestLock();
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.audio.slideEnd();
    this.menu.showPause(true, this.state.time);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private toMenu(): void {
    this.state.phase = 'menu';
    this.menu.showPause(false, 0);
    this.menu.hideFinish();
    this.hud.hide();
    this.menu.showMenu(true);
    this.audio.slideEnd();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private finishRun(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'finished';
    this.audio.finish();
    this.audio.slideEnd();
    this.hud.flashScreen(false, 0.6);
    this.menu.showFinish(this.state.time, this.state.falls);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private requestLock(): void {
    const now = performance.now();
    if (now - this.lockRequestAt < 300) return;
    this.lockRequestAt = now;
    const res = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
    if (res && typeof res.catch === 'function') res.catch(() => {});
  }

  private onPointerLockChange(): void {
    const locked = document.pointerLockElement === this.canvas;
    this.input.enabled = locked;
    if (!locked && this.state.phase === 'playing') this.pause();
  }

  private respawn(counted = true): void {
    const cp = this.level.checkpoints.active;
    if (counted) {
      this.state.falls++;
      this.hud.flashScreen(true, 0.45);
    }
    this.audio.slideEnd();
    this.audio.respawn();
    const p = cp.position;
    this.player.teleport(new THREE.Vector3(p.x, p.y + 0.05, p.z), cp.yaw);
  }

  // ==================================================================== loop

  private start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now: number): void => {
      requestAnimationFrame(loop);
      const dt = Math.min((now - this.lastTime) / 1000, MAX_FRAME);
      this.lastTime = now;
      this.frame(dt);
    };
    requestAnimationFrame(loop);
  }

  private frame(dt: number): void {
    const playing = this.state.phase === 'playing';

    const scenic = this.state.phase === 'menu' || this.state.phase === 'loading';
    this.player.body.setVisible(this.menu.settings.hands && !scenic);

    if (playing) {
      this.player.beginFrame();
      if (!this.state.started) {
        const moved = Math.abs(this.input.mouseDX) > 0 || this.input.isDown('KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space');
        if (moved) this.state.started = true;
      }
      if (this.input.wasPressed('KeyR')) this.respawn(true);

      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED && steps < 40) {
        this.player.step(FIXED);
        this.state.tick(FIXED);
        this.accumulator -= FIXED;
        steps++;
      }
      if (steps >= 40) this.accumulator = 0;

      this.checkTriggers(dt);
      this.player.render(dt);
    } else {
      this.accumulator = 0;
      this.player.render(dt);
      // menu and loading get a slow scenic fly-by of the course instead of
      // a frozen first-person view behind the panel
      if (this.state.phase === 'menu' || this.state.phase === 'loading') {
        this.updateMenuCamera(dt);
      }
    }

    this.updateHud(dt);
    this.updateSunAndSky();
    this.input.endFrame();
    this.renderFrame(dt);
  }

  /**
   * Lazy drift above the first rooftops, looking down the length of the run.
   * Height is well clear of the tallest near-background block so the shot
   * never clips through a tower.
   */
  private updateMenuCamera(dt: number): void {
    this.menuTime += dt;
    const t = this.menuTime * 0.08;
    const cam = this.player.camera;
    cam.position.set(-28 + Math.sin(t) * 14, 56 + Math.sin(t * 0.7) * 2.5, 46 + Math.cos(t) * 11);
    cam.lookAt(135, 32, 2);
    cam.fov = 60;
    cam.updateProjectionMatrix();
  }

  private checkTriggers(dt: number): void {
    const s = this.player.state;
    const pos = s.position;

    // fell off the city
    if (pos.y < this.level.killY) {
      this.respawn(true);
      return;
    }

    const reached = this.level.checkpoints.update(pos, dt);
    if (reached > 0) {
      this.audio.checkpoint();
      const cp = this.level.checkpoints.list[reached];
      this.hud.setSection(cp.label);
      this.hud.toast('CHECKPOINT', cp.label);
      this.hud.flashScreen(false, 0.18);
    }

    for (const h of this.level.hints) {
      if (!h.shown && zoneContains(h, pos)) {
        h.shown = true;
        this.hud.setHint(h.text);
      }
    }

    if (zoneContains(this.level.finishZone, pos)) this.finishRun();
  }

  private updateHud(dt: number): void {
    const s = this.player.state;
    this.hud.setTime(this.state.time);
    this.hud.setSpeed(s.speed, TUNE.sprintSpeed);
    this.hud.setState(this.player.stateLabel);
    const speed01 = clamp((s.speed - 3) / (TUNE.sprintSpeed + 1), 0, 1);
    const fallDanger = clamp((-s.velocity.y - 12) / 22, 0, 1);
    this.hud.setIntensity(speed01, fallDanger * 0.8);
    this.audio.updateWind(speed01, fallDanger);
    this.hud.update(dt);
  }

  private updateSunAndSky(): void {
    const p = this.player.camera.position;
    this.sky.follow(p);
    // snap the shadow frustum to a grid so shadow texels do not crawl
    const gx = Math.round(p.x / 2) * 2;
    const gz = Math.round(p.z / 2) * 2;
    const gy = Math.round(p.y / 2) * 2;
    this.sunTarget.position.set(gx, gy, gz);
    this.sun.position.set(gx + SUN_DIR.x * 130, gy + SUN_DIR.y * 130, gz + SUN_DIR.z * 130);
  }

  private renderFrame(dt: number): void {
    this.adaptResolution(dt);
    if (this.composer && this.bloomPass?.enabled) {
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.player.camera);
    }
  }

  /** Light-touch dynamic resolution so weak GPUs keep a smooth frame rate. */
  private adaptResolution(dt: number): void {
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 60) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    const base = Math.min(window.devicePixelRatio, 2);
    let scale = this.dynamicScale;
    if (avg > 1 / 45) scale = Math.max(0.62, scale - 0.12);
    else if (avg < 1 / 57) scale = Math.min(1, scale + 0.08);
    if (Math.abs(scale - this.dynamicScale) > 0.01) {
      this.dynamicScale = scale;
      this.renderer.setPixelRatio(base * scale);
      this.composer?.setPixelRatio(base * scale);
    }
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.player.view.resize(w / h);
    this.composer?.setSize(w, h);
  }
}

const frame = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => resolve()));
