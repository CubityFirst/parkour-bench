/**
 * Game - ties everything together: renderer, scene, lighting, the fixed-step
 * simulation loop, the camera, UI flow (menu / playing / paused / finished),
 * pointer lock and audio. Rendering is interpolated between physics steps so
 * movement stays smooth at any frame rate while the simulation itself runs at
 * a constant 120 Hz regardless of display refresh.
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { Input } from './Input.ts';
import { RunSimulation } from './RunSimulation.ts';
import { canTransition } from './GameState.ts';
import type { GameState } from './GameState.ts';
import { loadBestTime, loadSettings, saveBestTime, saveSettings } from './Settings.ts';
import type { Settings } from './Settings.ts';
import { buildLevel } from '../world/Level.ts';
import { generateCity } from '../world/CityGenerator.ts';
import { MaterialLibrary } from '../world/Materials.ts';
import { LevelMeshes } from '../world/LevelMeshes.ts';
import { Sky } from '../world/Sky.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { AudioManager } from '../audio/AudioManager.ts';
import { RouteBot } from '../dev/RouteBot.ts';
import { MOVE } from '../player/PlayerController.ts';

export const FIXED_DT = 1 / 120;
const MAX_STEPS_PER_FRAME = 6;
const SHADOW_HALF = 58;

/** Renders the first-person body on top of the world with a cleared depth buffer. */
class BodyPass extends Pass {
  private readonly bodyScene: THREE.Scene;
  private readonly camera: THREE.Camera;

  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    super();
    this.bodyScene = scene;
    this.camera = camera;
    this.needsSwap = false;
  }

  override render(renderer: THREE.WebGLRenderer, _writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    const prev = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    renderer.clearDepth();
    renderer.render(this.bodyScene, this.camera);
    renderer.autoClear = prev;
  }
}

export interface DebugState {
  state: GameState;
  playerState: string;
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  speed: number;
  yaw: number;
  pitch: number;
  grounded: boolean;
  time: number;
  checkpoint: number;
  finished: boolean;
  respawns: number;
  locked: boolean;
  fps: number;
  drawCalls: number;
}

export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly cameraRig: FirstPersonCamera;
  readonly sim: RunSimulation;
  readonly input: Input;
  readonly hud: HUD;
  readonly menu: Menu;
  readonly audio = new AudioManager();
  readonly settings: Settings;
  readonly level = buildLevel();

  state: GameState = 'menu';
  private readonly canvas: HTMLCanvasElement;
  private readonly materials: MaterialLibrary;
  private readonly meshes: LevelMeshes;
  private readonly sky: Sky;
  private readonly sun: THREE.DirectionalLight;
  private readonly body: PlayerBody;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly bot: RouteBot;
  private botEnabled = false;

  private best: number | null = loadBestTime();
  private accumulator = 0;
  private lastTime = 0;
  private clock = 0;
  private raf = 0;
  private fps = 60;
  private menuYaw = 0;
  private readonly sunTarget = new THREE.Vector3();
  private readonly tmpV = new THREE.Vector3();
  private readonly lightBasis = new THREE.Matrix4();
  private readonly lightBasisInv = new THREE.Matrix4();
  private readonly disposers: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.settings = loadSettings();

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.sky = new Sky();
    this.scene.add(this.sky.mesh);
    this.scene.fog = new THREE.Fog(this.sky.horizonColor.clone(), 70, 1050);
    this.scene.environment = this.sky.buildEnvironment(this.renderer);
    this.scene.environmentIntensity = 0.5;

    this.sun = new THREE.DirectionalLight(0xfff3e2, 2.7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -SHADOW_HALF;
    sc.right = SHADOW_HALF;
    sc.top = SHADOW_HALF;
    sc.bottom = -SHADOW_HALF;
    sc.near = 1;
    sc.far = 420;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.06;
    this.scene.add(this.sun, this.sun.target);
    this.scene.add(new THREE.HemisphereLight(0xbcd9ff, 0x8a9096, 1.0));

    this.materials = new MaterialLibrary();
    this.meshes = new LevelMeshes(this.level, generateCity(this.level), this.materials);
    this.scene.add(this.meshes.group);
    this.disposers.push(() => this.meshes.dispose(), () => this.materials.dispose(), () => this.sky.dispose());

    this.sim = new RunSimulation(this.level);
    this.cameraRig = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.cameraRig.reducedMotion = this.settings.cameraMotion === 'reduced';
    this.cameraRig.onFootstep = (speed) => this.audio.footstep(speed);
    this.body = new PlayerBody(this.sky.sunDirection);
    this.disposers.push(() => this.body.dispose());

    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.cameraRig.camera));
    this.composer.addPass(new BodyPass(this.body.scene, this.cameraRig.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.32, 0.45, 0.9);
    this.bloom.enabled = this.settings.bloom;
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.input = new Input(canvas);
    this.hud = new HUD(document);
    this.menu = new Menu(document, this.settings, {
      onStart: () => this.start(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => this.restartFromCheckpoint(),
      onRestartRun: () => this.start(),
      onQuit: () => this.quitToMenu(),
      onFinishRestart: () => this.start(),
      onFinishMenu: () => this.quitToMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });
    this.bot = new RouteBot(this.level.route);
    this.applySettings(this.settings);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    window.addEventListener('keydown', this.onKeyDown);
    canvas.addEventListener('click', this.onCanvasClick);

    this.cameraRig.snap(this.sim.player);
    this.menu.showMenu(this.best);
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.loop);

    if (new URLSearchParams(window.location.search).has('bot')) this.setBot(true);
  }

  // ------------------------------------------------------------------ flow

  private setState(next: GameState): void {
    if (!canTransition(this.state, next)) return;
    this.state = next;
  }

  /** Starts (or restarts) a run from the beginning. */
  start(): void {
    this.sim.reset();
    this.audio.unlock();
    this.input.reset();
    this.input.setLook(this.level.spawn.yaw, 0);
    this.cameraRig.snap(this.sim.player);
    if (this.botEnabled) this.bot.resetTo(this.level.spawn.x, this.level.spawn.z);
    this.accumulator = 0;
    this.hud.show();
    this.hud.setTimer(0);
    this.menu.hideAll();
    // Starting is valid from the menu, the pause menu and the finish screen.
    this.state = 'playing';
    this.requestLock();
  }

  pause(lockLost: boolean): void {
    if (this.state !== 'playing') return;
    this.setState('paused');
    this.input.reset();
    this.menu.showPause(lockLost);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  resume(): void {
    if (this.state !== 'paused') return;
    this.setState('playing');
    this.menu.hidePause();
    this.input.reset();
    this.audio.unlock();
    this.requestLock();
  }

  restartFromCheckpoint(): void {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    this.sim.respawn(true);
    this.cameraRig.snap(this.sim.player);
    if (this.botEnabled) this.bot.resetTo(this.sim.player.pos.x, this.sim.player.pos.z);
    if (this.state === 'paused') this.resume();
  }

  quitToMenu(): void {
    this.setState('menu');
    this.input.reset();
    this.hud.hide();
    this.menu.showMenu(this.best);
    this.menuYaw = 0;
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private finishRun(): void {
    this.setState('finished');
    this.input.reset();
    this.hud.hide();
    const time = this.sim.time;
    const isNew = this.best === null || time < this.best;
    if (isNew) {
      this.best = time;
      saveBestTime(time);
    }
    this.audio.finish();
    this.menu.showFinish(time, this.best ?? time, isNew);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  applySettings(s: Settings): void {
    Object.assign(this.settings, s);
    saveSettings(this.settings);
    this.input.sensitivity = this.settings.sensitivity;
    this.cameraRig.reducedMotion = this.settings.cameraMotion === 'reduced';
    this.bloom.enabled = this.settings.bloom;
    this.audio.setVolume(this.settings.volume);
  }

  // ---------------------------------------------------------- pointer lock

  private requestLock(): void {
    try {
      const result = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => this.onLockLost());
      }
    } catch {
      this.onLockLost();
    }
  }

  private onLockLost(): void {
    if (this.state === 'playing') this.hud.showHint('lock', 'CLICK', 'CAPTURE MOUSE');
  }

  private readonly onPointerLockChange = (): void => {
    if (document.pointerLockElement === this.canvas) {
      if (this.state === 'playing') this.hud.hideHint();
    } else if (this.state === 'playing') {
      this.pause(true);
    }
  };

  private readonly onPointerLockError = (): void => {
    this.onLockLost();
  };

  private readonly onCanvasClick = (): void => {
    if (this.state === 'playing' && document.pointerLockElement !== this.canvas) this.requestLock();
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape' && this.state === 'playing') {
      e.preventDefault();
      this.pause(false);
    } else if (e.code === 'KeyR' && this.state === 'playing') {
      this.restartFromCheckpoint();
    }
  };

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
    this.cameraRig.camera.aspect = w / h;
    this.cameraRig.camera.updateProjectionMatrix();
  };

  // ------------------------------------------------------------------ loop

  private readonly loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clock += dt;
    this.fps += (1 / Math.max(dt, 1e-4) - this.fps) * 0.05;

    if (this.state === 'playing') {
      this.input.applyMouse();
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME && this.state === 'playing') {
        const frameInput = this.botEnabled ? this.bot.update(this.sim.player, FIXED_DT) : this.input.poll();
        this.sim.step(frameInput, FIXED_DT);
        this.consumeEvents();
        this.accumulator -= FIXED_DT;
        steps++;
      }
      if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;
    } else {
      this.accumulator = 0;
      this.input.poll();
    }

    const player = this.sim.player;
    const alpha = this.state === 'playing' ? Math.min(1, this.accumulator / FIXED_DT) : 1;
    if (this.state === 'menu') {
      this.menuYaw += dt * 0.08;
      const yaw = this.level.spawn.yaw + Math.sin(this.menuYaw) * 0.35;
      this.cameraRig.update(player, yaw, -0.05 + Math.sin(this.menuYaw * 0.7) * 0.03, dt, 1);
    } else {
      this.cameraRig.update(player, this.input.yaw, this.input.pitch, dt, alpha);
    }
    this.body.update(player, this.cameraRig.camera, this.input.pitch, dt);
    this.sky.update(this.cameraRig.camera.position, this.clock);
    this.updateSun(this.cameraRig.camera.position);

    if (this.state === 'playing') {
      this.hud.setTimer(this.sim.time);
      this.hud.update(dt);
      const k = Math.min(1, Math.max(0, (player.speed - MOVE.WALK_SPEED) / (MOVE.SLIDE_MAX_SPEED - MOVE.WALK_SPEED)));
      this.hud.setVignette(k * 0.85 + (player.state === 'slide' ? 0.2 : 0));
      this.audio.update(player, dt);
    }

    this.composer.render();
  };

  /** Keeps the shadow frustum centred on the player, snapped to texels to avoid shimmering. */
  private updateSun(cameraPos: THREE.Vector3): void {
    const dir = this.sky.sunDirection;
    this.lightBasis.lookAt(new THREE.Vector3(0, 0, 0), this.tmpV.copy(dir).negate(), THREE.Object3D.DEFAULT_UP);
    this.lightBasisInv.copy(this.lightBasis).invert();
    const local = this.tmpV.copy(cameraPos).applyMatrix4(this.lightBasis);
    const texel = (SHADOW_HALF * 2) / 2048;
    local.x = Math.round(local.x / texel) * texel;
    local.y = Math.round(local.y / texel) * texel;
    local.applyMatrix4(this.lightBasisInv);
    this.sunTarget.copy(local);
    this.sun.target.position.copy(this.sunTarget);
    this.sun.target.updateMatrixWorld();
    this.sun.position.copy(this.sunTarget).addScaledVector(dir, 240);
    this.sun.updateMatrixWorld();
  }

  private consumeEvents(): void {
    const player = this.sim.player;
    const ev = player.events;
    const audio = this.audio;
    if (ev.jumped) audio.jump(ev.jumped);
    if (ev.landed > 3) audio.land(ev.landed);
    if (ev.vaultStart) audio.vault();
    if (ev.mantleStart) audio.mantle();

    for (const e of this.sim.events) {
      if (e.type === 'checkpoint') {
        this.hud.showCheckpoint(e.checkpoint.label, e.checkpoint.id + 1, this.level.checkpoints.length);
        audio.checkpoint();
      } else if (e.type === 'respawn') {
        this.cameraRig.snap(player);
        audio.respawn();
        if (this.botEnabled) this.bot.resetTo(player.pos.x, player.pos.z);
      } else if (e.type === 'finish') {
        this.finishRun();
        return;
      }
    }

    if (this.state !== 'playing') return;
    const p = player.pos;
    for (const h of this.level.hints) {
      const b = h.box;
      if (p.x > b.minX && p.x < b.maxX && p.y > b.minY && p.y < b.maxY && p.z > b.minZ && p.z < b.maxZ) {
        this.hud.showHint(h.id, h.text, h.sub);
        break;
      }
    }
  }

  // ------------------------------------------------------------ automation

  setBot(enabled: boolean): void {
    this.botEnabled = enabled;
    if (enabled) this.bot.resetTo(this.sim.player.pos.x, this.sim.player.pos.z);
    else this.input.reset();
  }

  getDebugState(): DebugState {
    const p = this.sim.player;
    return {
      state: this.state,
      playerState: p.state,
      pos: { x: p.pos.x, y: p.pos.y, z: p.pos.z },
      vel: { x: p.vel.x, y: p.vel.y, z: p.vel.z },
      speed: p.speed,
      yaw: this.input.yaw,
      pitch: this.input.pitch,
      grounded: p.physics.grounded,
      time: this.sim.time,
      checkpoint: this.sim.checkpoints.current,
      finished: this.sim.finished,
      respawns: this.sim.respawnCount,
      locked: document.pointerLockElement === this.canvas,
      fps: Math.round(this.fps),
      drawCalls: this.renderer.info.render.calls,
    };
  }

  /** Teleports the player (automation / debugging only). */
  teleport(x: number, y: number, z: number, yaw = 0): void {
    this.sim.player.respawn({ x, y, z, yaw });
    this.input.setLook(yaw, 0);
    this.cameraRig.snap(this.sim.player);
  }

  /** Renders a frame immediately and returns simple pixel statistics of the canvas. */
  sampleFrame(): { mean: number[]; variance: number; spread: number } {
    this.composer.render();
    const gl = this.renderer.getContext();
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 40000)));
    const pw = Math.floor(w / step);
    const ph = Math.floor(h / step);
    const pixels = new Uint8Array(pw * ph * 4);
    gl.readPixels(0, 0, pw * step, ph * step, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const rowStride = pw * step * 4;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        const i = y * step * rowStride + x * step * 4;
        r += pixels[i];
        g += pixels[i + 1];
        b += pixels[i + 2];
        n++;
      }
    }
    r /= n;
    g /= n;
    b /= n;
    let variance = 0;
    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        const i = y * step * rowStride + x * step * 4;
        variance += (pixels[i] - r) ** 2 + (pixels[i + 1] - g) ** 2 + (pixels[i + 2] - b) ** 2;
      }
    }
    variance /= n;
    return { mean: [Math.round(r), Math.round(g), Math.round(b)], variance: Math.round(variance), spread: Math.round(Math.sqrt(variance)) };
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    window.removeEventListener('keydown', this.onKeyDown);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.input.dispose();
    this.audio.dispose();
    this.composer.dispose();
    for (const d of this.disposers) d();
    this.renderer.dispose();
  }
}
