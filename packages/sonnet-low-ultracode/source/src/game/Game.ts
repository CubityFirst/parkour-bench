/**
 * Game - owns the renderer, scene, level, player and UI, runs the fixed-timestep loop and the
 * menu / play / pause / finish state machine.
 */
import * as THREE from 'three';
import { Input } from '../input/Input';
import { PlayerController } from '../player/PlayerController';
import { Level } from '../world/Level';
import { buildLevelData, LevelData } from '../world/LevelLayout';
import { CityGenerator } from '../world/CityGenerator';
import { Checkpoints } from '../world/Checkpoints';
import { createMaterials } from '../world/Materials';
import { createClouds, createEnvironment, createSkyDome, HAZE_COLOR, SUN_DIR } from '../world/Sky';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { GamePhase, RunState, Settings, loadBest, loadSettings, saveBest } from './GameState';

const FIXED_DT = 1 / 120;
const SHADOW_EXTENT = 55;
const SHADOW_MAP = 2048;

export class Game {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly input: Input;
  readonly player: PlayerController;
  readonly audio = new AudioManager();
  readonly hud = new HUD();
  readonly menu: Menu;
  readonly data: LevelData;
  readonly checkpoints: Checkpoints;
  readonly run = new RunState();

  phase: GamePhase = 'menu';
  private settings: Settings;
  private best: number | null;
  private level: Level;
  private city: CityGenerator;
  private sun: THREE.DirectionalLight;
  private disposeList: { dispose(): void }[] = [];
  private acc = 0;
  private last = performance.now();
  private raf = 0;
  private menuTime = 0;
  private lastHintSection = -1;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.settings = loadSettings();
    this.best = loadBest();

    // ---- renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.autoClear = false;

    // ---- scene: sky, fog, lights
    this.scene.fog = new THREE.Fog(HAZE_COLOR, 140, 980);
    const sky = createSkyDome();
    const clouds = createClouds();
    this.scene.add(sky, clouds);
    const env = createEnvironment(renderer);
    this.scene.environment = env;
    this.scene.environmentIntensity = 0.6;
    this.disposeList.push(env);

    const hemi = new THREE.HemisphereLight(0xcfe5ff, 0xe3ddd2, 1.15);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff1dc, 3.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    const sc = this.sun.shadow.camera;
    sc.left = -SHADOW_EXTENT; sc.right = SHADOW_EXTENT; sc.top = SHADOW_EXTENT; sc.bottom = -SHADOW_EXTENT;
    sc.near = 10; sc.far = 340;
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sun.target);

    // ---- world
    this.data = buildLevelData();
    const mats = createMaterials(renderer);
    this.disposeList.push(...Object.values(mats));
    this.level = new Level(this.data, mats);
    this.scene.add(this.level.group);
    this.city = new CityGenerator(this.data.footprints, mats, renderer);
    this.scene.add(this.city.group);
    this.checkpoints = new Checkpoints(this.data);

    // ---- player + input
    this.input = new Input(canvas);
    this.player = new PlayerController(this.data.world, this.input, window.innerWidth / window.innerHeight);
    this.player.onEvent = (e) => this.onPlayerEvent(e);
    this.player.onFootstep = (s) => this.audio.footstep(s);
    this.applySettings();
    this.input.onLockChange = (locked) => this.onLockChange(locked);
    this.input.onKeyAction = (code) => this.onKey(code);
    canvas.addEventListener('click', () => {
      if (this.phase === 'playing' && !this.input.locked) this.input.requestLock();
    });

    // ---- UI
    this.menu = new Menu(this.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => { this.resume(); this.respawn('RESTARTED FROM CHECKPOINT'); },
      onRestartRun: () => this.restartRun(),
      onFinishRestart: () => this.restartRun(),
      onSettingsChanged: (s) => { this.settings = s; this.applySettings(); },
    });
    this.menu.setBest(this.best);
    this.menu.showMain();

    // initial placement
    const sp = this.data.spawn;
    this.player.respawn(sp.x, sp.y, sp.z, sp.yaw);
    window.addEventListener('resize', this.onResize);
    this.onResize();
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------------------------------------------------------------------------------------------
  // settings / lifecycle
  // ---------------------------------------------------------------------------------------------

  private applySettings(): void {
    this.player.cam.sensitivity = this.settings.sensitivity;
    this.player.cam.motionScale = this.settings.reduceMotion ? 0.2 : 1;
    this.audio.setMuted(this.settings.muted);
  }

  private onResize = (): void => {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.player.cam.setAspect(w / h);
    this.player.view.setAspect(w / h);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.level.dispose();
    this.city.dispose();
    this.player.view.dispose();
    for (const d of this.disposeList) d.dispose();
    this.renderer.dispose();
  }

  // ---------------------------------------------------------------------------------------------
  // state transitions
  // ---------------------------------------------------------------------------------------------

  private startGame(): void {
    this.audio.ensure();
    this.audio.click();
    this.restartRun(true);
  }

  private restartRun(fromMenu = false): void {
    void fromMenu;
    this.audio.ensure();
    this.run.reset();
    this.checkpoints.reset();
    const sp = this.data.spawn;
    this.player.respawn(sp.x, sp.y, sp.z, sp.yaw);
    this.acc = 0;
    this.phase = 'playing';
    this.input.enabled = true;
    this.input.clearLatched();
    this.menu.hideAll();
    this.hud.show(true);
    this.hud.setTimer(0);
    this.hud.setHint('');
    this.lastHintSection = -1;
    this.input.requestLock();
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.enabled = false;
    this.menu.showPause();
  }

  private resume(): void {
    this.audio.ensure();
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.input.enabled = true;
      this.input.clearLatched();
      this.menu.hideAll();
      this.last = performance.now();
      this.acc = 0;
    }
    this.input.requestLock();
  }

  private onLockChange(locked: boolean): void {
    if (!locked && this.phase === 'playing') this.pause();
  }

  private onKey(code: string): void {
    if (code === 'Escape' && this.phase === 'playing' && !this.input.locked) this.pause();
    else if (code === 'KeyR' && this.phase === 'playing') this.respawn('RESTARTED FROM CHECKPOINT');
    else if (code === 'KeyM') { this.settings.muted = !this.settings.muted; this.applySettings(); }
  }

  /** Put the player back at the active checkpoint. */
  respawn(message?: string): void {
    const cp = this.checkpoints.current;
    this.player.respawn(cp.x, cp.y, cp.z, cp.yaw);
    this.hud.flash();
    this.audio.respawn();
    if (message) this.hud.toast(message, 'bad');
    this.run.falls++;
  }

  private complete(): void {
    this.phase = 'finished';
    this.input.enabled = false;
    const t = this.run.time;
    const isNew = this.best === null || t < this.best;
    if (isNew) { this.best = t; saveBest(t); }
    this.hud.show(false);
    this.input.exitLock();
    this.audio.finish();
    this.menu.setBest(this.best);
    this.menu.showFinish(t, this.best!, isNew);
  }

  private onPlayerEvent(e: { type: string; impact?: number }): void {
    switch (e.type) {
      case 'jump': this.audio.jump(); break;
      case 'land': if ((e.impact ?? 0) > 3) this.audio.land(e.impact ?? 0); break;
      case 'slideStart': this.audio.slideStart(); break;
      case 'vault': this.audio.vault(); break;
      case 'mantle': this.audio.mantle(); break;
      case 'wallStart': this.audio.wallStart(); break;
      case 'wallJump': this.audio.wallJump(); break;
    }
  }

  // ---------------------------------------------------------------------------------------------
  // main loop
  // ---------------------------------------------------------------------------------------------

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;

    const aspect = window.innerWidth / window.innerHeight;
    let alpha = 1;
    if (this.phase === 'playing') {
      this.acc += dt;
      let guard = 0;
      while (this.acc >= FIXED_DT && guard++ < 12) {
        this.fixedUpdate(FIXED_DT);
        this.acc -= FIXED_DT;
        if (this.phase !== 'playing') break;
      }
      alpha = this.acc / FIXED_DT;
      this.player.frame(dt, alpha, aspect);
      this.updateHud();
    } else if (this.phase === 'menu' || this.phase === 'finished') {
      this.menuCamera(dt, aspect);
    } else {
      // paused: freeze the world, keep the last camera pose
    }

    this.audio.update(this.player.speed, this.player.body.mode, this.player.body.onGround, this.phase === 'playing');
    this.updateSun();
    this.render();
  };

  private fixedUpdate(dt: number): void {
    const p = this.player;
    p.fixedStep(dt);
    const b = p.body;

    if (!this.run.started && (b.speed > 0.8 || this.input.isDown('KeyW', 'Space'))) this.run.started = true;
    if (this.run.started) this.run.time += dt;

    const cp = this.checkpoints.update(b.x, b.y, b.z);
    if (cp) {
      this.hud.toast(cp.name.toUpperCase() + ' · SAVED');
      this.audio.checkpoint();
    }

    const f = this.data.finish;
    if (b.x > f.min[0] && b.x < f.max[0] && b.z > f.min[2] && b.z < f.max[2] && b.y < f.max[1] && b.y > f.min[1] - 1.5) {
      this.complete();
      return;
    }

    if (b.y < Math.max(this.data.killY, this.checkpoints.current.y - 12)) this.respawn('YOU FELL');
  }

  private updateHud(): void {
    const b = this.player.body;
    this.hud.setTimer(this.run.time);
    this.hud.setSpeed(b.speed);
    const f = -b.z;
    let hint = '';
    for (const h of this.data.hints) if (f >= h.fMin && f <= h.fMax) { hint = h.text; break; }
    this.hud.setHint(hint);
    for (let i = 0; i < this.data.sections.length; i++) {
      if (f < this.data.sections[i].fMax) {
        if (i !== this.lastHintSection) { this.lastHintSection = i; this.hud.setSection(this.data.sections[i].name); }
        break;
      }
    }
    const motion = this.settings.reduceMotion ? 0.3 : 1;
    this.hud.setVignette(Math.max(0, (b.speed - 8.5) / 4) * 0.55 * motion);
  }

  /** Slow cinematic sweep from the start roof behind the menu. */
  private menuCamera(dt: number, aspect: number): void {
    this.menuTime += dt;
    const cam = this.player.camera;
    const t = this.menuTime;
    cam.position.set(Math.sin(t * 0.15) * 1.5, this.data.spawn.y + 1.7, this.data.spawn.z + 2);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(-0.06, Math.sin(t * 0.12) * 0.45 - 0.15, 0);
    cam.fov = 74;
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
  }

  /** Keep the shadow frustum centred on the camera, snapped to shadow texels to avoid shimmer. */
  private updateSun(): void {
    const target = this.player.camera.position;
    const up = new THREE.Vector3(0, 1, 0);
    const r = new THREE.Vector3().crossVectors(up, SUN_DIR).normalize();
    const u = new THREE.Vector3().crossVectors(SUN_DIR, r).normalize();
    const texel = (SHADOW_EXTENT * 2) / SHADOW_MAP;
    const px = target.dot(r), py = target.dot(u);
    const sx = Math.round(px / texel) * texel, sy = Math.round(py / texel) * texel;
    const center = target.clone().addScaledVector(r, sx - px).addScaledVector(u, sy - py);
    this.sun.target.position.copy(center);
    this.sun.position.copy(center).addScaledVector(SUN_DIR, 170);
    this.sun.target.updateMatrixWorld();
  }

  private render(): void {
    const r = this.renderer;
    r.clear();
    r.render(this.scene, this.player.camera);
    if (this.phase === 'playing' || this.phase === 'paused') this.player.view.render(r);
  }
}
