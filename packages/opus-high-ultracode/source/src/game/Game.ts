/**
 * Game – owns the renderer, the world and the main loop.
 *
 * Simulation runs at a fixed 120 Hz step (accumulator pattern), independent of
 * the display refresh rate. Rendering interpolates the player's position
 * between the last two simulation states so motion is smooth at any FPS.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { Input, Action } from './Input';
import { GamePhase, Settings, loadSettings, saveSettings, loadBestTime, saveBestTime } from './GameState';
import { PlayerController, InputFrame, MOVE } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody, BodyState } from '../player/PlayerBody';
import { planLedge, planVault } from '../player/ParkourSystem';
import { buildLevel, LevelData, KILL_Y, GROUND_Y } from '../world/Level';
import { Checkpoints, inside } from '../world/Checkpoints';
import { createWorldMaterials, disposeWorldMaterials, WorldMaterials } from '../world/Materials';
import { createSky, SkySystem } from '../world/Sky';
import { generateCity } from '../world/CityGenerator';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

const STEP = 1 / 120;
const MAX_STEPS_PER_FRAME = 15;

export interface SimInput {
  forward?: number;
  strafe?: number;
  sprint?: boolean;
  jump?: boolean;
  slide?: boolean;
  /** One-shot presses at the start of the simulated window. */
  press?: Action[];
  /** Change yaw/pitch before simulating. */
  yaw?: number;
  pitch?: number;
}

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private input: Input;
  private settings: Settings;
  private phase: GamePhase = 'menu';

  private mats!: WorldMaterials;
  private sky!: SkySystem;
  private level!: LevelData;
  private city: { dispose(): void } | null = null;
  private checkpoints!: Checkpoints;
  private player!: PlayerController;
  private fpCam!: FirstPersonCamera;
  private body!: PlayerBody;
  private hud: HUD;
  private menu: Menu;
  private audio = new AudioManager();

  // Loop state
  private clock = new THREE.Clock(false);
  private accumulator = 0;
  private prevPos = new THREE.Vector3();
  private currPos = new THREE.Vector3();
  private renderPos = new THREE.Vector3();
  private time = 0;
  private running = false;

  // Run state
  private runTime = 0;
  private timerStarted = false;
  private bestTime: number | null = loadBestTime();
  private currentHint: string | null = null;
  private interactCheck = 0;
  private respawnCooldown = 0;
  private sectionShown = 0;
  /** Strafe input of the last step (for camera roll). */
  private lastStrafe = 0;
  /** Action to run once pointer lock is granted (start / resume / restart). */
  private pendingPlay: (() => void) | null = null;
  private lockFailures = 0;

  // Perf
  private frameTimes: number[] = [];
  private pixelRatio = 1;
  private lowQuality = false;

  /** Attract-mode camera (menu). */
  private menuCam = new THREE.PerspectiveCamera(70, 1, 0.05, 3000);

  constructor(private canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.settings = loadSettings();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.input = new Input(canvas);
    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => this.resume(() => this.respawn(false)),
      onRestartLevel: () => this.restartLevel(),
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChanged: (s) => this.applySettings(s),
      onUiSound: () => this.audio.uiClick(),
    });
    this.menu.showLoading('Building the city…');
  }

  /** Builds the world. Split from the constructor so the loading text can paint first. */
  init(): void {
    const renderer = this.renderer;
    this.sky = createSky(this.scene, renderer);
    this.mats = createWorldMaterials(this.sky.envMap);
    this.level = buildLevel(this.scene, this.mats);
    this.city = generateCity(this.scene, this.mats, { exclusions: this.level.exclusions, seed: 1337, groundY: GROUND_Y });
    this.checkpoints = new Checkpoints(this.level.checkpoints, this.scene);

    this.player = new PlayerController(this.level.collision);
    this.fpCam = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.body = new PlayerBody();

    this.setupComposer();
    this.applySettings(this.settings, false);
    this.respawnAt(this.level.start.x, this.level.start.y, this.level.start.z, this.level.start.yaw);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    this.canvas.addEventListener('click', this.onCanvasClick);
    window.addEventListener('keydown', this.onKeyDown);
    this.onResize();

    // Compile shaders up front to avoid a hitch on the first frame.
    try {
      renderer.compile(this.scene, this.fpCam.camera);
    } catch {
      /* not critical */
    }

    this.menu.showMain(this.bestTime);
    this.hud.hide();
    this.running = true;
    this.clock.start();
    renderer.setAnimationLoop(this.frame);
  }

  // ------------------------------------------------------------------ setup

  private setupComposer(): void {
    const size = this.renderer.getSize(new THREE.Vector2());
    const composer = new EffectComposer(this.renderer);
    composer.setPixelRatio(this.pixelRatio);
    composer.setSize(size.x, size.y);
    composer.addPass(new RenderPass(this.scene, this.fpCam.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.22, 0.5, 0.92);
    composer.addPass(this.bloomPass);
    composer.addPass(new OutputPass());
    this.composer = composer;
  }

  private applySettings(s: Settings, persist = true): void {
    this.settings = { ...s };
    if (persist) saveSettings(this.settings);
    if (this.fpCam) {
      this.fpCam.sensitivity = s.sensitivity;
      this.fpCam.baseFov = s.fov;
      this.fpCam.motionScale = s.cameraMotion === 'reduced' ? 0.35 : 1;
    }
    this.body?.setMotionScale(s.cameraMotion === 'reduced' ? 0.35 : 1);
    this.audio.setVolume(s.volume);
    if (this.bloomPass) this.bloomPass.enabled = s.bloom;
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.fpCam?.setAspect(w / h);
    this.menuCam.aspect = w / h;
    this.menuCam.updateProjectionMatrix();
  };

  // ------------------------------------------------------------------ state changes

  private startGame(): void {
    this.audio.unlock();
    this.audio.setVolume(this.settings.volume);
    this.playWhenLocked(() => {
      this.resetRun();
      this.menu.hideAll();
      this.hud.show();
      this.setPhase('playing');
      this.hud.showSection(1, 'MOVEMENT');
    });
  }

  /**
   * Gameplay only (re)starts once the pointer is actually locked. Chrome refuses
   * a re-lock for ~1 s after Esc; in that case the menu simply stays open and the
   * player clicks again (we never run the timer without mouse look).
   */
  private playWhenLocked(action: () => void): void {
    if (this.settings.fullscreen && !document.fullscreenElement) this.enterFullscreen();
    if (typeof this.canvas.requestPointerLock !== 'function' || this.lockFailures >= 3) {
      // No pointer lock available at all (or it keeps failing): play anyway.
      this.pendingPlay = null;
      action();
      return;
    }
    if (document.pointerLockElement === this.canvas) {
      this.pendingPlay = null;
      action();
      return;
    }
    this.pendingPlay = action;
    this.requestLock();
  }

  private resetRun(): void {
    this.checkpoints.reset();
    this.runTime = 0;
    this.timerStarted = false;
    this.sectionShown = 1;
    this.currentHint = null;
    this.hud.showHint(null);
    this.hud.setTime(0);
    const s = this.level.start;
    this.respawnAt(s.x, s.y, s.z, s.yaw);
  }

  private restartLevel(): void {
    this.audio.unlock();
    this.playWhenLocked(() => {
      this.resetRun();
      this.menu.hideAll();
      this.hud.show();
      this.setPhase('playing');
      this.hud.showSection(1, 'MOVEMENT');
      this.hud.flash('respawn');
    });
  }

  private resume(then?: () => void): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.playWhenLocked(() => {
      if (this.phase !== 'paused') return;
      this.menu.hideAll();
      this.hud.show();
      this.input.flush();
      this.setPhase('playing');
      then?.();
    });
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.setPhase('paused');
    this.input.releaseAll();
    this.menu.showPause();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private quitToMenu(): void {
    if (document.pointerLockElement) document.exitPointerLock();
    this.setPhase('menu');
    this.hud.hide();
    this.menu.showMain(this.bestTime);
    this.resetRun();
  }

  private finishRun(): void {
    this.setPhase('finished');
    const t = this.runTime;
    const isNewBest = this.bestTime == null || t < this.bestTime;
    if (isNewBest) {
      this.bestTime = t;
      saveBestTime(t);
    }
    this.audio.finish();
    this.hud.flash('finish');
    this.hud.showHint(null);
    this.hud.hide();
    this.input.releaseAll();
    if (document.pointerLockElement) document.exitPointerLock();
    this.menu.showFinish(t, this.bestTime, isNewBest);
  }

  private setPhase(p: GamePhase): void {
    this.phase = p;
    this.input.enabled = p === 'playing';
    this.input.flush();
    this.audio.setPaused(p !== 'playing');
    if (p !== 'playing') {
      this.audio.setSliding(false);
      this.audio.setWind(0);
    } else {
      // Resuming mid-slide: bring the scrape loop back.
      this.audio.setSliding(this.player?.state === 'slide');
    }
    document.body.classList.toggle('is-playing', p === 'playing');
  }

  // ------------------------------------------------------------------ pointer lock

  private requestLock(): void {
    try {
      const r = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (r && typeof r.catch === 'function') r.catch(() => this.onLockFailed());
    } catch {
      this.onLockFailed();
    }
  }

  private onLockFailed(): void {
    this.lockFailures++;
    if (this.pendingPlay) {
      // Typically Chrome's re-lock cooldown right after Esc: stay in the menu.
      this.pendingPlay = null;
      this.menu.setNotice('Mouse capture was blocked by the browser — click again in a moment.');
    } else if (this.phase === 'playing') {
      this.hud.setPauseHint(true);
    }
  }

  private enterFullscreen(): void {
    const el = document.documentElement;
    if (!el.requestFullscreen) return;
    el.requestFullscreen()
      .then(() => {
        const kb = (navigator as unknown as { keyboard?: { lock?: (keys?: string[]) => Promise<void> } }).keyboard;
        kb?.lock?.(['ControlLeft', 'ControlRight', 'KeyW', 'KeyC', 'KeyR', 'KeyE']).catch(() => undefined);
      })
      .catch(() => undefined);
  }

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas;
    this.hud.setPauseHint(false);
    if (locked) {
      this.lockFailures = 0;
      this.menu.setNotice(null);
      if (this.pendingPlay) {
        const action = this.pendingPlay;
        this.pendingPlay = null;
        action();
      } else if (this.phase !== 'playing') {
        // Lock arrived while a menu is open: give the mouse back.
        document.exitPointerLock();
      }
    } else if (this.phase === 'playing') {
      this.pause();
    }
    this.input.flush();
  };

  private onPointerLockError = (): void => {
    this.onLockFailed();
  };

  private onCanvasClick = (): void => {
    if (this.phase === 'playing' && document.pointerLockElement !== this.canvas) this.requestLock();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      if (this.phase === 'playing') this.pause();
      else if (this.phase === 'paused' && e.code === 'KeyP') this.resume();
    }
  };

  // ------------------------------------------------------------------ respawn

  private respawnAt(x: number, y: number, z: number, yaw: number): void {
    this.player.respawn(x, y, z, yaw);
    this.prevPos.set(x, this.player.phys.pos.y, z);
    this.currPos.copy(this.prevPos);
    this.renderPos.copy(this.prevPos);
    this.fpCam.snap(this.player);
    this.accumulator = 0;
    this.audio.setSliding(false);
  }

  private respawn(fell: boolean): void {
    const s = this.checkpoints.spawn;
    this.respawnAt(s.x, s.y, s.z, s.yaw);
    this.input.flush();
    this.hud.flash('respawn');
    this.audio.respawn();
    this.respawnCooldown = 0.25;
    if (fell) this.currentHint = null;
  }

  // ------------------------------------------------------------------ loop

  private frame = (): void => {
    if (!this.running) return;
    let dt = this.clock.getDelta();
    if (dt > 0.1) dt = 0.1; // tab was hidden / long hitch: don't simulate a huge jump
    this.time += dt;
    this.trackPerf(dt);

    if (this.phase === 'playing') {
      // Mouse look is applied per rendered frame for minimum latency.
      const m = this.input.consumeMouse();
      this.fpCam.applyLook(this.player, m.dx, m.dy);

      if (this.input.consumePressed('restart')) this.respawn(false);

      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
        this.fixedStep();
        this.accumulator -= STEP;
        steps++;
        if (this.phase !== 'playing') break;
      }
      if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;
    }

    this.render(dt);
  };

  private readInputFrame(): InputFrame {
    const i = this.input;
    const forward = (i.held('forward') ? 1 : 0) - (i.held('back') ? 1 : 0);
    const right = (i.held('right') ? 1 : 0) - (i.held('left') ? 1 : 0);
    return {
      forward,
      right,
      sprint: i.held('sprint'),
      jumpHeld: i.held('jump'),
      jumpPressed: i.consumePressed('jump'),
      slideHeld: i.held('slide'),
      slidePressed: i.consumePressed('slide'),
      vaultPressed: i.consumePressed('vault'),
    };
  }

  /** One 120 Hz simulation tick. */
  private fixedStep(): void {
    const p = this.player;
    const inp = this.readInputFrame();
    this.lastStrafe = inp.right;

    // Timer starts on the first movement input.
    if (!this.timerStarted && (inp.forward !== 0 || inp.right !== 0 || inp.jumpPressed)) this.timerStarted = true;
    if (this.timerStarted) this.runTime += STEP;

    this.prevPos.copy(this.currPos);
    p.update(STEP, inp);
    const pos = p.phys.pos;
    this.currPos.set(pos.x, pos.y, pos.z);

    this.handleEvents();
    this.respawnCooldown = Math.max(0, this.respawnCooldown - STEP);

    // Fell off the rooftops
    if (pos.y < KILL_Y && this.respawnCooldown <= 0) {
      this.respawn(true);
      return;
    }

    // Checkpoints
    const cp = this.checkpoints.check(pos.x, pos.y, pos.z);
    if (cp > 0) {
      const def = this.level.checkpoints[cp];
      this.hud.showCheckpoint(def.label);
      this.audio.checkpoint();
      if (def.section > this.sectionShown) {
        this.sectionShown = def.section;
        this.hud.showSection(def.section, def.sectionName);
      }
    }

    // Finish
    if (inside(this.level.finishZone, pos.x, pos.y, pos.z)) {
      this.finishRun();
    }
  }

  private handleEvents(): void {
    const p = this.player;
    for (const e of p.events) {
      switch (e.type) {
        case 'footstep':
          this.audio.footstep(e.value);
          break;
        case 'jump':
          this.audio.jump();
          this.fpCam.onJump();
          break;
        case 'land':
          this.audio.land(e.value);
          this.fpCam.onLand(e.value);
          break;
        case 'slideStart':
          this.audio.setSliding(true);
          break;
        case 'slideEnd':
          this.audio.setSliding(false);
          break;
        case 'wallrunStart':
          this.audio.wallRunStep();
          break;
        case 'wallStep':
          this.audio.wallRunStep();
          break;
        case 'wallJump':
          this.audio.wallJump();
          this.fpCam.onJump();
          break;
        case 'vault':
          this.audio.vault();
          break;
        case 'mantle':
          this.audio.mantle();
          break;
        default:
          break;
      }
    }
    p.events.length = 0;
  }

  private render(dt: number): void {
    const renderer = this.renderer;
    let camera: THREE.PerspectiveCamera;

    if (this.phase === 'menu') {
      camera = this.updateMenuCamera();
      this.sky.update(camera.position, dt);
    } else {
      const alpha = this.phase === 'playing' ? Math.min(1, this.accumulator / STEP) : 1;
      this.renderPos.lerpVectors(this.prevPos, this.currPos, alpha);
      this.fpCam.update(dt, this.player, this.renderPos.x, this.renderPos.y, this.renderPos.z, this.lastStrafe);
      camera = this.fpCam.camera;
      this.sky.update(this.renderPos, dt);
      this.updateHud(dt);
    }

    this.checkpoints.update(this.time);
    this.animateFinishGate();

    // Main scene
    const renderPass = this.composer?.passes[0] as RenderPass | undefined;
    if (renderPass) renderPass.camera = camera;
    if (this.composer && this.settings.bloom && !this.lowQuality) {
      this.composer.render(dt);
    } else {
      renderer.setRenderTarget(null);
      renderer.render(this.scene, camera);
    }

    // First-person body overlay
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.body.setVisible(true);
      this.body.update(dt, this.bodyPose(), this.fpCam.camera.fov, this.fpCam.camera.aspect);
      this.body.render(renderer);
    } else {
      this.body.setVisible(false);
    }
  }

  private bodyPose() {
    const p = this.player;
    let state: BodyState;
    switch (p.state) {
      case 'ground':
        state = p.speed > MOVE.walkSpeed + 0.8 ? 'sprint' : p.speed > 0.5 ? 'walk' : 'idle';
        break;
      case 'air':
        state = 'air';
        break;
      default:
        state = p.state;
    }
    return {
      state,
      speed01: p.speed / MOVE.sprintSpeed,
      phase: p.stridePhase,
      wallSide: p.wallSide,
      actionT: p.actionT,
      pitch: p.pitch,
      verticalVel: p.phys.vel.y,
    };
  }

  private updateMenuCamera(): THREE.PerspectiveCamera {
    const t = this.time * 0.05;
    const cam = this.menuCam;
    cam.fov = 62;
    cam.updateProjectionMatrix();
    cam.position.set(Math.sin(t) * 6 - 4, 7 + Math.sin(t * 0.7) * 0.8, 18);
    cam.lookAt(2 + Math.sin(t * 0.8) * 4, -2, -70);
    return cam;
  }

  private updateHud(dt: number): void {
    const p = this.player;
    this.hud.setTime(this.runTime);
    this.hud.setSpeed(p.speed, MOVE.sprintSpeed * 1.25);
    this.audio.setWind(this.phase === 'playing' ? Math.min(1, Math.max(0, (p.speed - 3) / (MOVE.sprintSpeed + 2 - 3)) + Math.max(0, -p.phys.vel.y - 6) / 20) : 0);

    // Contextual hints
    if (this.phase === 'playing') {
      const pos = p.phys.pos;
      let text: string | null = null;
      for (const h of this.level.hints) {
        if (!inside(h.zone, pos.x, pos.y, pos.z)) continue;
        if (h.untilStat && h.untilCount != null && p.stats[h.untilStat] >= h.untilCount) continue;
        text = h.text;
        break;
      }
      if (text !== this.currentHint) {
        this.currentHint = text;
        this.hud.showHint(text);
      }

      // Crosshair reacts when a vault or ledge is available.
      this.interactCheck -= dt;
      if (this.interactCheck <= 0) {
        this.interactCheck = 0.1;
        const f = p.forwardVec();
        let can = false;
        if (p.state === 'ground' || p.state === 'air') {
          const v = planVault(p.phys, f.x, f.z, p.speed);
          can = !!v && v.reach < p.phys.radius + 1.1;
          if (!can && p.state === 'air') can = !!planLedge(p.phys, f.x, f.z);
        }
        this.hud.setCrosshair(can ? 'interact' : 'normal');
      }
    }
  }

  private animateFinishGate(): void {
    const g = this.level.finishGate;
    const bar = g.children[0] as THREE.Mesh | undefined;
    if (bar) {
      const m = bar.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 1.2 + Math.sin(this.time * 3) * 0.5;
    }
  }

  private trackPerf(dt: number): void {
    if (this.phase !== 'playing') return;
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 120) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    // Adaptive quality: drop resolution and bloom when the frame rate is poor.
    if (avg > 1 / 40 && !this.lowQuality) {
      this.lowQuality = true;
      this.pixelRatio = 1;
      this.renderer.setPixelRatio(1);
      this.composer?.setPixelRatio(1);
      this.sky.setShadowQuality(false);
      this.onResize();
    }
  }

  // ------------------------------------------------------------------ debug / test API

  /** Deterministic hooks for automated headless tests (no real input needed). */
  debugApi() {
    return {
      start: () => {
        this.audio.unlock();
        this.resetRun();
        this.menu.hideAll();
        this.hud.show();
        this.setPhase('playing');
      },
      teleport: (x: number, y: number, z: number, yaw = 0) => this.respawnAt(x, y, z, yaw),
      state: () => ({
        ...this.player.snapshot(),
        phase: this.phase,
        runTime: +this.runTime.toFixed(3),
        checkpoint: this.checkpoints.current,
        stats: { ...this.player.stats },
      }),
      /**
       * Steps the fixed simulation synchronously for `seconds` with the given inputs.
       * Returns a compact trace of states visited.
       */
      simulate: (seconds: number, sim: SimInput = {}) => {
        if (sim.yaw != null) this.player.yaw = sim.yaw;
        if (sim.pitch != null) this.player.pitch = sim.pitch;
        const held: Action[] = [];
        if ((sim.forward ?? 0) > 0) held.push('forward');
        if ((sim.forward ?? 0) < 0) held.push('back');
        if ((sim.strafe ?? 0) > 0) held.push('right');
        if ((sim.strafe ?? 0) < 0) held.push('left');
        if (sim.sprint) held.push('sprint');
        if (sim.jump) held.push('jump');
        if (sim.slide) held.push('slide');
        this.input.setSim(held, sim.press ?? []);
        const visited: string[] = [];
        const n = Math.round(seconds / STEP);
        for (let i = 0; i < n && this.phase === 'playing'; i++) {
          this.fixedStep();
          const s = this.player.state;
          if (visited[visited.length - 1] !== s) visited.push(s);
        }
        this.input.setSim(null);
        return { visited, ...this.player.snapshot(), phase: this.phase, checkpoint: this.checkpoints.current };
      },
      renderer: this.renderer,
    };
  }

  dispose(): void {
    this.running = false;
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.input.dispose();
    this.level.dispose();
    this.city?.dispose();
    this.checkpoints.dispose();
    this.body.dispose();
    this.sky.dispose();
    disposeWorldMaterials(this.mats);
    this.composer?.dispose();
    this.renderer.dispose();
  }
}
