import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FIXED_STEP } from '../player/Config';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { Input } from '../player/Input';
import { emptyInput, MoveInput, PlayerController } from '../player/PlayerController';
import { PlayerBody } from '../player/PlayerBody';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { createCity, createEnvironmentScene, createSky, HORIZON_COLOR, Sky, SUN_DIR, City } from '../world/CityGenerator';
import { Level } from '../world/Level';
import { BestTime, Phase, RunTimer, Settings } from './GameState';

const SHADOW_EXTENT = 46;
const SHADOW_MAP = 2048;

/**
 * Game - owns the renderer, scene and every subsystem and runs the main loop.
 *
 * Frame order: mouse look -> fixed-step physics (PlayerController.advance) ->
 * gameplay checks (checkpoints, hints, finish, falling) -> camera -> render.
 */
export class Game {
  readonly settings = new Settings();
  readonly best = new BestTime();
  readonly timer = new RunTimer();

  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly level: Level;
  private readonly city: City;
  private readonly sky: Sky;
  private readonly checkpoints: Checkpoints;
  private readonly player: PlayerController;
  private readonly fpCamera: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly input: Input;
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly audio = new AudioManager();
  private readonly sun: THREE.DirectionalLight;
  private envTarget: THREE.WebGLRenderTarget | null = null;

  phase: Phase = 'menu';
  private lastTime = 0;
  private clock = 0;
  private alpha = 1;
  private lastMoveX = 0;
  private respawnDelay = 0;
  private respawnAfter: (() => void) | null = null;
  private readonly seenHints = new Set<string>();
  private pixelRatioCap: number;
  private pixelRatio: number;
  private perfTime = 0;
  private perfFrames = 0;
  private running = true;
  private rafId = 0;
  private sunRight = new THREE.Vector3();
  private sunUp = new THREE.Vector3();
  private noLock = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.pixelRatioCap = Math.min(window.devicePixelRatio || 1, 1.75);
    this.pixelRatio = this.pixelRatioCap;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.autoClear = false;
    this.renderer.setClearColor(HORIZON_COLOR, 1);
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // ---- sky, fog, environment lighting
    this.sky = createSky();
    this.scene.add(this.sky.mesh);
    this.scene.fog = new THREE.Fog(HORIZON_COLOR, 70, 900);
    this.buildEnvironment();

    // ---- lights
    this.scene.add(new THREE.HemisphereLight('#bfdcff', '#ece8e0', 1.05));
    this.sun = new THREE.DirectionalLight('#fff2de', 3.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    const sc = this.sun.shadow.camera;
    sc.left = -SHADOW_EXTENT; sc.right = SHADOW_EXTENT; sc.top = SHADOW_EXTENT; sc.bottom = -SHADOW_EXTENT;
    sc.near = 10; sc.far = 260;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun, this.sun.target);
    this.sunRight.crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize();
    this.sunUp.crossVectors(SUN_DIR, this.sunRight).normalize();

    // ---- world
    this.level = new Level(maxAniso);
    this.scene.add(this.level.root);
    this.city = createCity(this.level.data.roofs, this.level.materials, maxAniso);
    this.scene.add(this.city.group);
    this.checkpoints = new Checkpoints(this.level.data.checkpoints, this.level.data.spawn);
    this.scene.add(this.checkpoints.group);

    // ---- player
    this.player = new PlayerController(this.level.world);
    this.fpCamera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.body = new PlayerBody(this.scene.environment as THREE.Texture | null);
    this.wirePlayerEvents();

    // ---- input / ui
    this.input = new Input(canvas, {
      onLockChange: locked => this.onLockChange(locked),
      onLockError: () => this.onLockError(),
      onRestartCheckpoint: () => this.restartFromCheckpoint(),
    });
    this.menu = new Menu(this.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => { this.restartFromCheckpoint(); this.resume(); },
      onRestartLevel: () => { this.resetRun(); this.resume(); },
      onFinishRestart: () => { this.resetRun(); this.startGame(); },
      onMainMenu: () => this.showMainMenu(),
      onSettingsChanged: () => this.audio.setVolume(this.settings.volume),
      onClick: () => this.audio.resume(),
    });
    this.audio.setVolume(this.settings.volume);

    window.addEventListener('resize', this.onResize);
    this.resetRun();
    this.showMainMenu();
    this.onResize();

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  // ------------------------------------------------------------------ setup helpers

  private buildEnvironment(): void {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = createEnvironmentScene(this.sky);
    this.envTarget = pmrem.fromScene(envScene, 0.02);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.55;
    envScene.traverse(o => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
    pmrem.dispose();
  }

  private wirePlayerEvents(): void {
    const ev = this.player.events;
    const motion = () => this.settings.motionScale;
    ev.onJump = () => { this.audio.jump(); this.fpCamera.onJump(motion()); };
    ev.onLand = (impact, hard) => { this.audio.land(impact, hard); this.fpCamera.onLand(impact, motion()); };
    ev.onSlideStart = () => this.audio.slideStart();
    ev.onVault = () => this.audio.vault();
    ev.onMantle = () => this.audio.mantle();
    ev.onWallRunStart = () => this.audio.wallRunStart();
    ev.onWallJump = () => { this.audio.wallJump(); this.fpCamera.onJump(motion()); };
    ev.onFootstep = (sprint, wall) => this.audio.footstep(sprint, wall);
  }

  private readonly onResize = (): void => {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.fpCamera.setAspect(w / Math.max(1, h));
  };

  // ------------------------------------------------------------------ phases

  private showMainMenu(): void {
    this.phase = 'menu';
    this.input.exitLock();
    this.audio.silenceLoops();
    this.hud.setVisible(false);
    this.menu.showMain(this.best.get());
  }

  private startGame(): void {
    this.audio.resume();
    this.resetRun();
    this.requestPlay();
  }

  private resume(): void {
    this.audio.resume();
    this.requestPlay();
  }

  /** Pointer lock must be requested from the click handler that calls this. */
  private requestPlay(): void {
    if (this.noLock) { this.enterPlaying(); return; }
    this.input.requestLock();
  }

  private enterPlaying(): void {
    this.phase = 'playing';
    this.menu.hide();
    this.hud.setVisible(true);
    this.input.clearLatches();
    this.lastTime = performance.now();
  }

  private onLockChange(locked: boolean): void {
    if (locked) {
      if (this.phase === 'menu' || this.phase === 'paused') this.enterPlaying();
    } else if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.silenceLoops();
      this.menu.showPause(this.best.get());
    }
  }

  private onLockError(): void {
    // Chrome refuses a re-lock right after Esc; ask the player to click again.
    const note = 'The browser blocked mouse capture. Click again to continue.';
    if (this.phase === 'menu') this.menu.setNote(note);
    else if (this.phase === 'paused') this.menu.setNote(note);
  }

  private resetRun(): void {
    const s = this.level.data.spawn;
    this.player.respawn(s.pos[0], s.pos[1], s.pos[2]);
    this.player.hasMoved = false;
    this.fpCamera.setLook(s.yaw, 0);
    this.fpCamera.snapTo(s.pos[1]);
    this.checkpoints.reset();
    this.timer.reset();
    this.seenHints.clear();
    this.respawnDelay = 0;
    this.respawnAfter = null;
    this.hud.reset();
    this.hud.fadeIn();
    this.alpha = 1;
  }

  private restartFromCheckpoint(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.beginRespawn(false);
  }

  /** Quick white flash, then put the player back at the last checkpoint with all movement state reset. */
  private beginRespawn(fell: boolean): void {
    if (this.respawnDelay > 0) return;
    this.respawnDelay = 0.2;
    this.audio.respawn();
    void this.hud.fadeOut();
    this.respawnAfter = () => {
      const r = this.checkpoints.respawnPoint();
      this.player.respawn(r.pos[0], r.pos[1], r.pos[2]);
      this.fpCamera.setLook(r.yaw, 0);
      this.fpCamera.snapTo(r.pos[1]);
      this.alpha = 1;
      this.input.clearLatches();
      this.hud.fadeIn();
      if (fell) this.hud.showToast('BACK TO CHECKPOINT', 1400);
    };
  }

  private completeLevel(): void {
    this.phase = 'finished';
    this.timer.stop();
    this.audio.silenceLoops();
    this.audio.complete();
    const t = this.timer.elapsed;
    const isNew = this.best.submit(t);
    const best = this.best.get() ?? t;
    this.input.exitLock();
    this.hud.clearHint();
    this.hud.setVisible(false);
    this.menu.showFinish(t, best, isNew);
  }

  // ------------------------------------------------------------------ per-frame gameplay

  /** Gameplay checks that follow a physics step. Cheap enough to run every frame. */
  private afterPhysics(): void {
    const p = this.player.physics;
    if (!this.timer.running && this.player.hasMoved && this.phase === 'playing') this.timer.start();

    const cp = this.checkpoints.update(p.x, p.y, p.z);
    if (cp) {
      this.audio.checkpoint();
      this.hud.showToast(`${cp.name.toUpperCase()} REACHED`);
    }

    for (const h of this.level.data.hints) {
      if (this.seenHints.has(h.id)) continue;
      if (p.x > h.lo[0] && p.x < h.hi[0] && p.y > h.lo[1] && p.y < h.hi[1] && p.z > h.lo[2] && p.z < h.hi[2]) {
        this.seenHints.add(h.id);
        this.hud.showHint(h.text);
      }
    }

    const f = this.level.data.finish;
    if (this.phase === 'playing' && p.x > f.lo[0] && p.x < f.hi[0] && p.y > f.lo[1] - 1 && p.y < f.hi[1] && p.z > f.lo[2] && p.z < f.hi[2]) {
      this.completeLevel();
      return;
    }

    if (p.y < this.level.data.killY) this.beginRespawn(true);
  }

  private frame = (now: number): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.clock += dt;
    this.update(dt);
    this.render();
    this.governResolution(dt);
  };

  private update(dt: number): void {
    const motion = this.settings.motionScale;
    const mouse = this.input.consumeMouse();

    if (this.phase === 'playing') {
      this.fpCamera.look(mouse.dx, mouse.dy, dt, this.input.baseSensitivity * this.settings.sensitivity);

      if (this.respawnDelay > 0) {
        this.respawnDelay -= dt;
        if (this.respawnDelay <= 0) { this.respawnDelay = 0; this.respawnAfter?.(); this.respawnAfter = null; }
      } else {
        this.alpha = this.player.advance(dt, first => {
          const inp = this.input.poll(first);
          inp.yaw = this.fpCamera.yaw;
          this.lastMoveX = inp.moveX;
          return inp;
        });
        this.afterPhysics();
      }

      this.timer.update(dt);
      this.hud.setTimer(this.timer.elapsed);
      this.hud.setSpeed(this.player.speed);
      const s = this.level.data.spawn.pos[2], e = this.level.data.finish.z;
      this.hud.setProgress((s - this.player.physics.z) / (s - e));
      this.audio.updateLoops(this.player.speed, !this.player.grounded, this.player.mode === 'slide', this.player.mode === 'wallrun');
      this.fpCamera.update(dt, this.player, this.alpha, this.lastMoveX, motion);
    } else if (this.phase === 'paused' || this.phase === 'finished') {
      this.fpCamera.update(dt, this.player, 1, 0, motion);
    } else {
      this.updateIdleCamera();
    }
    this.checkpoints.animate(this.clock);
  }

  /** Slow drift over the starting rooftop behind the main menu. */
  private updateIdleCamera(): void {
    const s = this.level.data.spawn.pos;
    const cam = this.fpCamera.camera;
    cam.position.set(s[0] + Math.sin(this.clock * 0.15) * 1.2, s[1] + 1.65, s[2] - 2);
    cam.rotation.set(-0.05 + Math.sin(this.clock * 0.2) * 0.02, Math.sin(this.clock * 0.12) * 0.1 + 0.05, 0, 'YXZ');
    this.fpCamera.eyePosition.copy(cam.position);
  }

  private render(): void {
    const cam = this.fpCamera.camera;
    this.sky.update(cam, this.clock);

    // keep the shadow frustum centred on the player, snapped to shadow-map texels (no shimmer)
    const tex = (SHADOW_EXTENT * 2) / SHADOW_MAP;
    const px = cam.position.x, py = cam.position.y, pz = cam.position.z;
    const tr = px * this.sunRight.x + py * this.sunRight.y + pz * this.sunRight.z;
    const tu = px * this.sunUp.x + py * this.sunUp.y + pz * this.sunUp.z;
    const td = px * SUN_DIR.x + py * SUN_DIR.y + pz * SUN_DIR.z;
    const sr = Math.round(tr / tex) * tex, su = Math.round(tu / tex) * tex;
    this.sun.target.position.set(
      this.sunRight.x * sr + this.sunUp.x * su + SUN_DIR.x * td,
      this.sunRight.y * sr + this.sunUp.y * su + SUN_DIR.y * td,
      this.sunRight.z * sr + this.sunUp.z * su + SUN_DIR.z * td,
    );
    this.sun.position.copy(this.sun.target.position).addScaledVector(SUN_DIR, 130);
    this.sun.target.updateMatrixWorld();

    this.renderer.clear();
    this.renderer.render(this.scene, cam);

    if (this.phase === 'playing' || this.phase === 'paused') {
      this.body.update(this.lastDt(), this.player, cam, this.alpha);
      this.renderer.clearDepth();
      this.renderer.render(this.body.scene, cam);
    }
  }

  private lastRenderTime = 0;
  private lastDt(): number {
    const now = performance.now();
    const d = Math.min(0.1, (now - (this.lastRenderTime || now)) / 1000);
    this.lastRenderTime = now;
    return d || 1 / 60;
  }

  /** Adaptive resolution: trade pixels for a steady frame rate on slower machines. */
  private governResolution(dt: number): void {
    this.perfTime += dt; this.perfFrames++;
    if (this.perfTime < 1.5) return;
    const fps = this.perfFrames / this.perfTime;
    this.perfTime = 0; this.perfFrames = 0;
    if (this.phase !== 'playing') return;
    let next = this.pixelRatio;
    if (fps < 45 && next > 0.7) next = Math.max(0.7, next - 0.15);
    else if (fps > 57 && next < this.pixelRatioCap) next = Math.min(this.pixelRatioCap, next + 0.1);
    if (Math.abs(next - this.pixelRatio) > 0.001) {
      this.pixelRatio = next;
      this.onResize();
    }
  }

  // ------------------------------------------------------------------ debug / test hooks

  /** Starts a run without pointer lock (automated checks). */
  debugStart(): void {
    this.noLock = true;
    this.audio.resume();
    this.resetRun();
    this.enterPlaying();
  }

  debugTeleport(x: number, y: number, z: number, yaw = 0): void {
    this.player.respawn(x, y, z);
    this.fpCamera.setLook(yaw, 0);
    this.fpCamera.snapTo(y);
  }

  /** Steps the fixed-timestep simulation synchronously with a constant input. */
  debugSimulate(seconds: number, input: Partial<MoveInput> = {}, edges: Partial<MoveInput> = {}): Record<string, number | string | boolean> {
    const steps = Math.round(seconds / FIXED_STEP);
    for (let i = 0; i < steps; i++) {
      const inp: MoveInput = { ...emptyInput(), moveZ: 1, sprint: true, yaw: this.fpCamera.yaw, ...input };
      if (i === 0) Object.assign(inp, edges);
      this.player.step(FIXED_STEP, inp);
      this.afterPhysics();
      if (this.respawnDelay > 0) { this.respawnDelay = 0; this.respawnAfter?.(); this.respawnAfter = null; }
    }
    this.player.prevX = this.player.physics.x; this.player.prevY = this.player.physics.y; this.player.prevZ = this.player.physics.z;
    this.alpha = 1;
    return this.debugState();
  }

  debugState(): Record<string, number | string | boolean> {
    const p = this.player.physics;
    return {
      x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3),
      vx: +p.vx.toFixed(2), vy: +p.vy.toFixed(2), vz: +p.vz.toFixed(2),
      speed: +this.player.speed.toFixed(2), mode: this.player.mode, grounded: p.grounded,
      phase: this.phase, timer: +this.timer.elapsed.toFixed(2), checkpoint: this.checkpoints.active,
      yaw: +this.fpCamera.yaw.toFixed(3), pitch: +this.fpCamera.pitch.toFixed(3),
    };
  }

  debugLook(yaw: number, pitch: number): void {
    this.fpCamera.setLook(yaw, pitch);
  }

  debugRenderNow(): void {
    this.fpCamera.update(1 / 60, this.player, 1, 0, this.settings.motionScale);
    this.render();
  }

  // ------------------------------------------------------------------ teardown

  dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.checkpoints.dispose();
    this.city.dispose();
    this.level.dispose();
    this.sky.dispose();
    this.envTarget?.dispose();
    this.renderer.dispose();
    void this.canvas;
  }
}
