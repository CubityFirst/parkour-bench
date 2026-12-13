import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import type { InputFrame } from '../player/InputFrame';
import { Input } from '../player/Input';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { TUNING as T } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { generateSkyline, type Skyline } from '../world/CityGenerator';
import { Level } from '../world/Level';
import { createGroundTexture, createLevelMaterials, type LevelMaterials } from '../world/Materials';
import { PALETTE, createSky, type Sky } from '../world/Sky';
import { GameState } from './GameState';
import { loadSettings, type Settings } from './Settings';

/** Options for the scripted test / debug helpers exposed on `window.game`. */
export interface DebugSimInput extends Partial<InputFrame> {
  yaw?: number;
  pitch?: number;
}

/**
 * Owns the renderer, the world and the main loop. Simulation runs on a fixed
 * timestep (TUNING.fixedDt); rendering interpolates between the last two
 * simulation states, so movement feels identical at 30, 60 or 240 fps.
 */
export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly view = new FirstPersonCamera();
  private readonly body = new PlayerBody();
  private readonly sun: THREE.DirectionalLight;
  private readonly sky: Sky;
  private readonly skyline: Skyline;
  private readonly materials: LevelMaterials;
  private readonly groundTex: THREE.Texture;
  private readonly groundGeo: THREE.PlaneGeometry;
  private readonly groundMat: THREE.MeshBasicMaterial;
  private readonly level: Level;
  private readonly checkpoints: Checkpoints;

  private readonly player: PlayerController;
  private readonly input = new Input();
  private readonly audio = new AudioManager();
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly state = new GameState();
  private readonly settings: Settings = loadSettings();

  private accumulator = 0;
  private lastFrame = 0;
  private menuTime = 0;
  private rafId = 0;
  private fallFade = 0;
  private readonly shownHints = new Set<string>();
  private wantLock = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    // ---- renderer -------------------------------------------------------
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.autoClear = false;

    // ---- atmosphere -----------------------------------------------------
    this.scene.fog = new THREE.FogExp2(PALETTE.horizon.getHex(), PALETTE.fogDensity);
    this.sky = createSky(this.renderer);
    this.scene.add(this.sky.mesh);
    this.scene.environment = this.sky.environment;
    this.scene.environmentIntensity = 0.62;

    this.scene.add(new THREE.HemisphereLight(0xb8d4f4, 0xeef0f3, 0.3));
    this.sun = new THREE.DirectionalLight(PALETTE.sunColor, 5.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -42;
    sc.right = 42;
    sc.top = 42;
    sc.bottom = -42;
    sc.near = 10;
    sc.far = 260;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun, this.sun.target);

    // ---- world ----------------------------------------------------------
    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    this.materials = createLevelMaterials(aniso);
    this.level = new Level(this.materials);
    this.scene.add(this.level.root);
    this.skyline = generateSkyline(this.level.layout);
    this.scene.add(this.skyline.group);

    this.groundTex = createGroundTexture(aniso);
    this.groundTex.repeat.set(8000 / 240, 8000 / 240);
    this.groundGeo = new THREE.PlaneGeometry(8000, 8000);
    this.groundMat = new THREE.MeshBasicMaterial({ map: this.groundTex, color: 0xdfe6ee });
    const ground = new THREE.Mesh(this.groundGeo, this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, this.level.layout.bottom - 0.05, -250);
    this.scene.add(ground);

    this.checkpoints = new Checkpoints(this.level.layout.checkpoints, this.level.layout.spawn);
    this.scene.add(this.checkpoints.group);

    // ---- player ---------------------------------------------------------
    this.player = new PlayerController(this.level.world);
    this.resetPlayerToSpawn();

    // ---- UI -------------------------------------------------------------
    this.audio.setVolume(this.settings.volume);
    this.menu = new Menu(this.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.resume();
        this.respawn();
      },
      onRestartLevel: () => this.startGame(),
      onMainMenu: () => this.goToMenu(),
      onSettingsChanged: (s) => this.audio.setVolume(s.volume),
      onClick: () => this.audio.init(),
    });
    this.menu.showMenu(this.state.best);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('pointerlockerror', this.onLockError);
    canvas.addEventListener('click', this.onCanvasClick);
    this.onResize();
    this.view.update(0, this.player.state, 1, 1);
  }

  // ------------------------------------------------------------ lifecycle

  run(): void {
    this.lastFrame = performance.now();
    const loop = (now: number): void => {
      this.rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.frame(dt);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    document.removeEventListener('pointerlockerror', this.onLockError);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.input.dispose();
    this.audio.dispose();
    this.level.dispose();
    this.skyline.dispose();
    this.checkpoints.dispose();
    this.materials.dispose();
    this.sky.dispose();
    this.body.dispose();
    this.groundGeo.dispose();
    this.groundMat.dispose();
    this.groundTex.dispose();
    this.renderer.dispose();
  }

  // ---------------------------------------------------------- game flow

  private startGame(): void {
    this.audio.init();
    this.state.resetRun();
    this.checkpoints.reset();
    this.shownHints.clear();
    this.hud.reset();
    this.resetPlayerToSpawn();
    this.state.phase = 'playing';
    this.menu.hide();
    this.hud.show(true);
    this.hud.setCheckpoint(-1, this.checkpoints.count);
    this.input.clear();
    this.input.enabled = true;
    this.accumulator = 0;
    this.fallFade = 0;
    this.requestLock();
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.enabled = false;
    this.input.clear();
    this.audio.silence();
    this.hud.contextHint(null);
    this.menu.setLockNote(false);
    this.menu.showPause();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.state.phase = 'playing';
    this.menu.hide();
    this.input.clear();
    this.input.enabled = true;
    this.lastFrame = performance.now();
    this.requestLock();
  }

  private goToMenu(): void {
    this.state.phase = 'menu';
    this.input.enabled = false;
    this.audio.silence();
    this.hud.show(false);
    this.menu.setLockNote(false);
    this.menu.showMenu(this.state.best);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private finishLevel(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'finished';
    this.state.finishRun();
    this.input.enabled = false;
    this.audio.silence();
    this.audio.complete();
    this.hud.contextHint(null);
    if (document.pointerLockElement) document.exitPointerLock();
    this.menu.showFinish(this.state.runTime, this.state.best, this.state.newBest);
  }

  private requestLock(): void {
    this.wantLock = true;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') p.catch(() => this.menu.setLockNote(true));
    } catch {
      this.menu.setLockNote(true);
    }
  }

  private readonly onCanvasClick = (): void => {
    if (this.state.phase === 'playing' && !document.pointerLockElement) this.requestLock();
  };

  private readonly onLockChange = (): void => {
    if (document.pointerLockElement === this.canvas) {
      this.menu.setLockNote(false);
    } else if (this.state.phase === 'playing' && this.wantLock) {
      // Esc (or alt-tab) released the mouse: pause.
      this.pause();
    }
  };

  private readonly onLockError = (): void => {
    if (this.state.phase === 'playing') this.menu.setLockNote(true);
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape' && this.state.phase === 'playing') {
      this.pause();
    } else if (e.code === 'KeyR' && this.state.phase === 'playing' && !e.ctrlKey && !e.metaKey && !e.repeat) {
      this.respawn();
    }
  };

  // --------------------------------------------------------------- player

  private resetPlayerToSpawn(): void {
    const sp = this.checkpoints.spawn();
    this.player.respawn(sp.x, sp.y, sp.z, sp.yaw);
    this.player.state.events.length = 0;
    this.view.snap(this.player.state);
  }

  /** Put the player back at the latest checkpoint with all movement state cleared. */
  private respawn(): void {
    this.resetPlayerToSpawn();
    this.input.clear();
    this.accumulator = 0;
    this.fallFade = 0;
    this.hud.flash(0);
    this.audio.respawn();
  }

  private get motion(): number {
    return this.settings.reduceMotion ? 0.25 : 1;
  }

  /** One fixed simulation step. */
  private simulate(dt: number, forced?: InputFrame): void {
    const s = this.player.state;
    const inp = forced ?? this.input.sample();

    if (!this.state.clockRunning && (inp.moveX !== 0 || inp.moveZ !== 0 || inp.jumpPressed)) {
      this.state.clockRunning = true;
    }
    this.player.step(dt, inp);
    if (this.state.clockRunning) this.state.runTime += dt;

    this.handleEvents();

    const p = s.pos;
    // Checkpoints
    const hit = this.checkpoints.update(p.x, p.y, p.z);
    if (hit !== null) {
      this.state.checkpoint = hit;
      this.hud.toast(`CHECKPOINT  ${hit + 1} / ${this.checkpoints.count}`);
      this.hud.setCheckpoint(hit, this.checkpoints.count);
      this.audio.checkpoint();
    }
    // Contextual hints
    for (const h of this.level.layout.hints) {
      if (this.shownHints.has(h.id)) continue;
      if (p.x > h.min[0] && p.x < h.max[0] && p.y > h.min[1] && p.y < h.max[1] && p.z > h.min[2] && p.z < h.max[2]) {
        this.shownHints.add(h.id);
        this.hud.hint(h.text, 5);
      }
    }
    // Finish
    const f = this.level.layout.finish;
    if (p.x > f.min[0] && p.x < f.max[0] && p.y > f.min[1] && p.y < f.max[1] && p.z > f.min[2] && p.z < f.max[2]) {
      this.finishLevel();
      return;
    }
    // Falling off the rooftops
    const killY = this.checkpoints.killY(T.killDepth);
    if (p.y < killY + 12) this.fallFade = Math.min(1, (killY + 12 - p.y) / 10);
    else this.fallFade = 0;
    if (p.y < killY) this.respawn();
  }

  private handleEvents(): void {
    const s = this.player.state;
    const m = this.motion;
    for (const ev of s.events) {
      switch (ev.type) {
        case 'jump':
          this.audio.jump();
          this.view.onJump(m);
          break;
        case 'wallJump':
          this.audio.wallJump();
          this.view.onJump(m);
          break;
        case 'land':
          this.audio.land(ev.impact);
          this.view.onLand(ev.impact, m);
          break;
        case 'step':
          this.audio.step(ev.speed);
          break;
        case 'slideStart':
          this.audio.setSliding(true);
          break;
        case 'slideEnd':
          this.audio.setSliding(false);
          break;
        case 'wallrunStart':
          this.audio.setWallRunning(true);
          break;
        case 'wallrunEnd':
          this.audio.setWallRunning(false);
          break;
        case 'vault':
        case 'mantle':
          this.audio.vault();
          break;
        case 'respawn':
          break;
      }
    }
    s.events.length = 0;
  }

  // ---------------------------------------------------------------- frame

  private frame(dt: number): void {
    const s = this.player.state;
    const playing = this.state.phase === 'playing';

    if (playing) {
      // Mouse look is applied once per rendered frame (not per fixed step).
      const look = this.input.consumeLook();
      const k = 0.0022 * this.settings.sensitivity;
      s.yaw -= look.x * k;
      s.pitch = Math.max(-1.5, Math.min(1.5, s.pitch - look.y * k));

      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= T.fixedDt && steps < 20) {
        this.simulate(T.fixedDt);
        this.accumulator -= T.fixedDt;
        steps++;
        if (this.state.phase !== 'playing') break;
      }
      if (steps >= 20) this.accumulator = 0; // never spiral after a long stall
    }

    this.updateAndRender(dt);
  }

  private updateAndRender(dt: number): void {
    const s = this.player.state;
    const phase = this.state.phase;
    const inWorld = phase !== 'menu';
    const alpha = phase === 'playing' ? Math.min(1, this.accumulator / T.fixedDt) : 1;

    if (inWorld) {
      this.view.update(dt, s, alpha, this.motion);
      this.body.update(dt, s, this.view, this.motion);
    } else {
      this.updateMenuCamera(dt);
    }

    // HUD
    if (inWorld) {
      this.hud.setTime(this.state.runTime);
      this.hud.setSpeed(s.speed, this.motion);
      this.hud.contextHint(phase === 'playing' && s.vaultHint ? 'PRESS  E' : null);
      this.hud.flash(this.fallFade);
      this.hud.update(dt);
      this.audio.updateLoops(Math.hypot(s.vel.x, s.vel.y * 0.7, s.vel.z), s.speed, s.grounded, phase === 'playing');
    }

    this.updateSun();
    this.sky.mesh.position.copy(this.view.camera.position);

    this.renderer.clear();
    this.renderer.render(this.scene, this.view.camera);
    if (inWorld) {
      this.renderer.clearDepth();
      this.renderer.render(this.body.scene, this.body.camera);
    }
  }

  private updateMenuCamera(dt: number): void {
    this.menuTime += dt;
    const t = this.menuTime;
    const cam = this.view.camera;
    cam.position.set(3.5 + Math.sin(t * 0.13) * 1.6, 2.4 + Math.sin(t * 0.21) * 0.15, 13);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(-0.02, 0.2 + Math.sin(t * 0.1) * 0.05, 0);
    if (cam.fov !== 74) {
      cam.fov = 74;
      cam.updateProjectionMatrix();
    }
  }

  private updateSun(): void {
    const cam = this.view.camera.position;
    // Snap the shadow focus to a grid so shadows do not shimmer while moving.
    const snap = 1;
    const tx = Math.round(cam.x / snap) * snap;
    const ty = Math.round(cam.y / snap) * snap;
    const tz = Math.round(cam.z / snap) * snap;
    this.sun.target.position.set(tx, ty - 4, tz);
    this.sun.position.set(tx + PALETTE.sunDir.x * 130, ty - 4 + PALETTE.sunDir.y * 130, tz + PALETTE.sunDir.z * 130);
    this.sun.target.updateMatrixWorld();
  }

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.view.camera.aspect = w / h;
    this.view.camera.updateProjectionMatrix();
    this.body.setAspect(w / h);
  };

  // ------------------------------------------------------------ debugging

  /** Test hook: begin a run without the menu or pointer lock. */
  debugStart(): void {
    this.startGame();
    this.menu.setLockNote(false);
  }

  /** Test hook: place the player and clear movement state. */
  debugTeleport(x: number, y: number, z: number, yaw = 0): void {
    this.player.respawn(x, y, z, yaw);
    this.player.state.events.length = 0;
    this.view.snap(this.player.state);
  }

  /**
   * Test hook: advance the fixed simulation synchronously. Headless browsers
   * run at unpredictable frame rates, so scripted checks call this instead of
   * waiting on real time.
   */
  debugSimulate(seconds: number, input: DebugSimInput = {}): ReturnType<Game['debugState']> {
    const s = this.player.state;
    if (input.yaw !== undefined) s.yaw = input.yaw;
    if (input.pitch !== undefined) s.pitch = input.pitch;
    const steps = Math.round(seconds / T.fixedDt);
    for (let i = 0; i < steps && this.state.phase === 'playing'; i++) {
      const f: InputFrame = {
        moveX: input.moveX ?? 0,
        moveZ: input.moveZ ?? 0,
        sprint: input.sprint ?? false,
        jumpHeld: input.jumpHeld ?? false,
        jumpPressed: i === 0 && (input.jumpPressed ?? false),
        slideHeld: input.slideHeld ?? false,
        slidePressed: i === 0 && (input.slidePressed ?? false),
        vaultPressed: i === 0 && (input.vaultPressed ?? false),
      };
      this.simulate(T.fixedDt, f);
    }
    this.accumulator = 0;
    return this.debugState();
  }

  debugState() {
    const s = this.player.state;
    return {
      phase: this.state.phase,
      pos: { x: +s.pos.x.toFixed(3), y: +s.pos.y.toFixed(3), z: +s.pos.z.toFixed(3) },
      vel: { x: +s.vel.x.toFixed(3), y: +s.vel.y.toFixed(3), z: +s.vel.z.toFixed(3) },
      speed: +s.speed.toFixed(3),
      mode: s.mode,
      grounded: s.grounded,
      yaw: s.yaw,
      time: +this.state.runTime.toFixed(3),
      checkpoint: this.state.checkpoint,
    };
  }
}
