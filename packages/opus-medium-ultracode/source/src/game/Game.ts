/**
 * Top-level game: owns the renderer, world, player, UI and audio, runs the fixed-timestep
 * simulation and the render loop, and handles menus / pointer lock / respawns / finish.
 */
import * as THREE from 'three';
import { Input } from '../core/Input';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { createMaterials, disposeMaterials, type Materials } from '../world/Materials';
import { createSky, type SkySystem } from '../world/Sky';
import { generateCity } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel, type LevelData } from '../world/Level';
import { Checkpoints } from '../world/Checkpoints';
import { PlayerController, type PlayerInput } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PHYS, clamp } from '../player/PlayerPhysics';
import { GameMode, loadBestTime, loadSettings, saveSettings, submitTime, type Settings } from './GameState';

const BASE_MOUSE = 0.0022;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private materials: Materials;
  private sky: SkySystem;
  private sun: THREE.DirectionalLight;
  private world = new CollisionWorld();
  private level: LevelData;
  private checkpoints: Checkpoints;
  private city: { dispose(): void };
  private player: PlayerController;
  private fpCam: FirstPersonCamera;
  private body: PlayerBody;
  private input: Input;
  private audio = new AudioManager();
  private hud: HUD;
  private menu: Menu;
  private settings: Settings;

  mode: GameMode = GameMode.Menu;
  private accumulator = 0;
  private lastFrame = performance.now();
  private prevPos = { x: 0, y: 0, z: 0 };
  private runTime = 0;
  private runStarted = false;
  private finished = false;
  private currentSection = -1;
  private wasSliding = false;
  private wasWallRunning = false;
  private rafId = 0;
  /** Set by tests to run without real pointer lock. */
  private lockOverride = false;
  /** Debug: render without advancing the simulation (for screenshots of a frozen moment). */
  private frozen = false;

  constructor(private readonly container: HTMLElement, uiRoot: HTMLElement) {
    this.settings = loadSettings();

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.tabIndex = 0;

    this.materials = createMaterials();
    this.sky = createSky(this.scene, this.renderer);
    // The PMREM sky lights everything; keep it modest so sun shadows stay readable.
    this.scene.environmentIntensity = 0.4;

    // Lighting: strong warm sun + cool sky fill.
    const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x8d96a3, 0.75);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff1dc, 3.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -48;
    sc.right = 48;
    sc.top = 48;
    sc.bottom = -48;
    sc.near = 1;
    sc.far = 320;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target);

    this.level = buildLevel(this.scene, this.world, this.materials);
    this.checkpoints = new Checkpoints(this.level.checkpoints, this.level.finish, this.scene, this.materials);
    this.city = generateCity(this.scene, this.materials, { exclusion: this.level.exclusion, seed: 7 });

    this.player = new PlayerController(this.world, this.level.ziplines);
    this.fpCam = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.scene.add(this.fpCam.camera);
    this.body = new PlayerBody(this.fpCam.camera, this.scene);
    this.applySettings(this.settings);

    this.input = new Input(this.renderer.domElement);
    this.input.onPausePressed = () => this.onPauseKey();

    this.hud = new HUD(uiRoot);
    this.hud.setClickToResumeHandler(() => this.requestPlay());
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.requestPlay(),
      onRestartCheckpoint: () => {
        this.respawn(false);
        this.requestPlay();
      },
      onRestartLevel: () => {
        this.resetRun();
        this.requestPlay();
      },
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChanged: (s) => {
        this.settings = s;
        saveSettings(s);
        this.applySettings(s);
      },
      onUiClick: () => this.audio.uiClick(),
    });

    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    window.addEventListener('resize', this.onResize);

    this.resetRun();
    this.mode = GameMode.Menu;
    this.input.enabled = false;
    this.menu.showMain(loadBestTime());
    this.hud.hide();
    this.rafId = requestAnimationFrame(this.frame);
  }

  // ------------------------------------------------------------------ settings / flow

  private applySettings(s: Settings): void {
    this.fpCam.baseFov = s.fov;
    this.fpCam.motionScale = s.cameraMotion === 'reduced' ? 0.3 : 1;
    this.audio.setVolume(s.volume);
  }

  private startGame(): void {
    this.audio.init();
    this.audio.setVolume(this.settings.volume);
    this.resetRun();
    this.requestPlay();
    this.hud.showMessage('GO', 900);
  }

  private enterFullscreen(): void {
    const el = document.documentElement;
    if (document.fullscreenElement || !el.requestFullscreen) return;
    el.requestFullscreen()
      .then(() => {
        // Keyboard lock keeps Ctrl+W / Ctrl+S etc. from reaching the browser while sliding.
        const kb = (navigator as Navigator & { keyboard?: { lock?: (codes?: string[]) => Promise<void> } }).keyboard;
        kb?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'Space', 'ControlLeft', 'ControlRight', 'ShiftLeft']).catch(() => {});
      })
      .catch(() => {
        /* fullscreen denied: play windowed */
      });
  }

  private onPointerLockError = (): void => {
    if (document.pointerLockElement !== this.renderer.domElement && this.mode !== GameMode.Playing) {
      this.mode = GameMode.Paused;
      this.hud.setClickToResume(true);
    }
  };

  /** Ask for pointer lock; the game resumes once it is granted. */
  private requestPlay(): void {
    // Leave the finished/menu state right away so a granted lock always resumes play.
    if (this.mode !== GameMode.Playing) this.mode = GameMode.Paused;
    if (this.settings.fullscreen) this.enterFullscreen();
    this.menu.hideAll();
    this.hud.show();
    if (this.lockOverride || document.pointerLockElement === this.renderer.domElement) {
      this.setPlaying();
      return;
    }
    const canvas = this.renderer.domElement;
    let p: Promise<void> | void;
    try {
      p = (canvas.requestPointerLock as (o?: unknown) => Promise<void> | void).call(canvas, { unadjustedMovement: true });
    } catch {
      p = undefined;
    }
    const fail = (): void => {
      if (document.pointerLockElement !== canvas) {
        // Browsers refuse re-locking right after Esc; let the player click again.
        this.mode = GameMode.Paused;
        this.hud.setClickToResume(true);
      }
    };
    // Browsers that report failure only via 'pointerlockerror' (or not at all):
    // fall back to the click-to-resume prompt if no lock arrives shortly.
    window.setTimeout(() => {
      if (this.mode === GameMode.Paused && !this.menu.isOpen() && document.pointerLockElement !== canvas) fail();
    }, 700);
    if (p && typeof (p as Promise<void>).catch === 'function') {
      (p as Promise<void>).catch(() => {
        // unadjustedMovement unsupported on some platforms → retry plain.
        try {
          const p2 = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
          p2?.catch?.(fail);
        } catch {
          fail();
        }
      });
    }
  }

  private setPlaying(): void {
    this.mode = GameMode.Playing;
    this.input.enabled = true;
    this.input.clearEdges();
    this.menu.hideAll();
    this.hud.show();
    this.hud.setClickToResume(false);
    this.audio.setPaused(false);
    this.lastFrame = performance.now();
    this.accumulator = 0;
  }

  private pause(): void {
    if (this.mode !== GameMode.Playing) return;
    this.mode = GameMode.Paused;
    this.input.enabled = false;
    this.input.clearEdges();
    this.audio.setPaused(true);
    this.hud.setClickToResume(false);
    this.menu.showPause();
  }

  private onPauseKey(): void {
    if (this.mode === GameMode.Playing) {
      if (document.pointerLockElement) document.exitPointerLock();
      this.pause();
    } else if (this.mode === GameMode.Paused) {
      if (this.menu.isOpen()) this.requestPlay();
      else {
        // Stuck waiting for pointer lock: bring the pause menu back.
        this.hud.setClickToResume(false);
        this.menu.showPause();
      }
    }
  }

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    if (locked) {
      // Lock is only ever requested to (re)enter play, so granting it always resumes.
      if (this.mode !== GameMode.Playing) this.setPlaying();
    } else if (this.mode === GameMode.Playing && !this.lockOverride) {
      this.pause();
    }
  };

  private quitToMenu(): void {
    if (document.pointerLockElement) document.exitPointerLock();
    this.mode = GameMode.Menu;
    this.input.enabled = false;
    this.audio.setPaused(true);
    this.hud.hide();
    this.resetRun();
    this.menu.showMain(loadBestTime());
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.fpCam.camera.aspect = w / h;
    this.fpCam.camera.updateProjectionMatrix();
  };

  // ------------------------------------------------------------------ run state

  private resetRun(): void {
    this.checkpoints.reset();
    for (const h of this.level.hints) h.shown = false;
    this.runTime = 0;
    this.runStarted = false;
    this.finished = false;
    this.currentSection = -1;
    this.hud.setTime(0);
    this.hud.clearHint();
    this.respawn(true);
  }

  private respawn(silent: boolean): void {
    const cp = this.checkpoints.active;
    this.player.reset(cp.x, cp.y + 0.01, cp.z, cp.yaw);
    this.prevPos = { ...this.player.pos };
    this.fpCam.snap();
    this.audio.setSliding(false);
    this.audio.setWallRunning(false);
    this.audio.setWind(0);
    this.wasSliding = false;
    this.wasWallRunning = false;
    if (!silent) {
      this.hud.flashRespawn();
      this.audio.respawn();
    }
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.runTime = Math.round(this.runTime);
    this.hud.setTime(this.runTime);
    const prevBest = loadBestTime();
    const isNew = submitTime(this.runTime);
    const best = loadBestTime() ?? prevBest;
    this.mode = GameMode.Finished;
    this.input.enabled = false;
    this.audio.finish();
    this.audio.setSliding(false);
    this.audio.setWallRunning(false);
    this.audio.setWind(0);
    if (document.pointerLockElement) document.exitPointerLock();
    this.hud.setClickToResume(false);
    this.menu.showFinish(this.runTime, best, isNew);
  }

  // ------------------------------------------------------------------ simulation

  private readInput(): PlayerInput {
    const i = this.input;
    return {
      forward: (i.isHeld('forward') ? 1 : 0) - (i.isHeld('back') ? 1 : 0),
      strafe: (i.isHeld('right') ? 1 : 0) - (i.isHeld('left') ? 1 : 0),
      sprint: i.isHeld('sprint'),
      jumpHeld: i.isHeld('jump'),
      jumpPressed: i.wasPressed('jump'),
      slideHeld: i.isHeld('slide'),
      slidePressed: i.wasPressed('slide'),
      vaultPressed: i.wasPressed('vault'),
    };
  }

  /** One fixed simulation step. */
  private fixedStep(dt: number): void {
    const p = this.player;
    if (this.input.wasPressed('restart')) {
      this.input.consumePressed();
      this.respawn(false);
      return;
    }
    const inp = this.readInput();
    this.input.consumePressed();
    if (!this.runStarted && (inp.forward !== 0 || inp.strafe !== 0 || inp.jumpPressed)) this.runStarted = true;
    if (this.runStarted && !this.finished) this.runTime += dt * 1000;

    this.prevPos.x = p.pos.x;
    this.prevPos.y = p.pos.y;
    this.prevPos.z = p.pos.z;
    p.step(inp, dt);

    // Checkpoints, hints, finish, falling.
    const cpIndex = this.checkpoints.check(p.pos.x, p.pos.y, p.pos.z);
    if (cpIndex > 0) {
      const d = this.checkpoints.defs[cpIndex];
      this.hud.showCheckpoint(d.name);
      this.audio.checkpoint();
    }
    for (const h of this.level.hints) {
      if (h.shown) continue;
      const b = h.box;
      if (p.pos.x >= b.minX && p.pos.x <= b.maxX && p.pos.z >= b.minZ && p.pos.z <= b.maxZ && p.pos.y >= b.minY && p.pos.y <= b.maxY) {
        h.shown = true;
        this.hud.showHint(h.text, 5000);
      }
    }
    if (this.checkpoints.isFinish(p.pos.x, p.pos.y, p.pos.z)) {
      this.finish();
      return;
    }
    const killY = Math.min(this.checkpoints.active.y - 16, -14);
    if (p.pos.y < killY && p.state !== 'zipline') this.respawn(false);

    this.handleEvents();
  }

  private handleEvents(): void {
    const p = this.player;
    const sprint = PHYS.SPRINT_SPEED;
    for (const e of p.events) {
      switch (e.type) {
        case 'jump':
          this.audio.jump();
          this.fpCam.impulse('jump');
          break;
        case 'walljump':
          this.audio.jump();
          this.fpCam.impulse('walljump');
          break;
        case 'land':
          this.audio.land(e.intensity);
          this.fpCam.impulse('land', e.intensity);
          break;
        case 'footstep':
          this.audio.footstep(e.speed / sprint);
          break;
        case 'slideStart':
          this.fpCam.impulse('slide');
          break;
        case 'vault':
          this.audio.vault();
          this.fpCam.impulse('vault');
          break;
        case 'mantle':
          this.audio.mantle();
          this.fpCam.impulse('mantle');
          break;
        case 'zipStart':
          this.audio.vault();
          break;
        default:
          break;
      }
    }
    p.events.length = 0;
    const sliding = p.state === 'slide' && !p.crouchTrapped;
    if (sliding !== this.wasSliding) {
      this.audio.setSliding(sliding);
      this.wasSliding = sliding;
    }
    const wr = p.state === 'wallrun';
    if (wr !== this.wasWallRunning) {
      this.audio.setWallRunning(wr);
      this.wasWallRunning = wr;
    }
  }

  private frame = (now: number): void => {
    this.rafId = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.renderFrame(dt);
  };

  /** Advance simulation by real time dt and draw. */
  private renderFrame(dt: number): void {
    const p = this.player;
    if (this.mode === GameMode.Playing && !this.frozen) {
      // Mouse look is applied per frame for minimal latency.
      const { dx, dy } = this.input.takeMouseDelta();
      const k = BASE_MOUSE * this.settings.sensitivity;
      p.yaw -= dx * k;
      p.pitch -= dy * k * (this.settings.invertY ? -1 : 1);
      p.pitch = clamp(p.pitch, -1.5, 1.5);

      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= PHYS.FIXED_DT && steps < 24) {
        this.fixedStep(PHYS.FIXED_DT);
        this.accumulator -= PHYS.FIXED_DT;
        steps++;
        if (this.mode !== GameMode.Playing) break;
      }
      if (steps >= 24) this.accumulator = 0;
    } else {
      this.input.takeMouseDelta();
    }

    // Interpolate between the last two physics states for smooth rendering.
    const a = this.mode === GameMode.Playing ? clamp(this.accumulator / PHYS.FIXED_DT, 0, 1) : 1;
    const ip = {
      x: this.prevPos.x + (p.pos.x - this.prevPos.x) * a,
      y: this.prevPos.y + (p.pos.y - this.prevPos.y) * a,
      z: this.prevPos.z + (p.pos.z - this.prevPos.z) * a,
    };
    // Teleports (respawn/scripted snaps) shouldn't smear.
    if (Math.abs(p.pos.x - this.prevPos.x) + Math.abs(p.pos.y - this.prevPos.y) + Math.abs(p.pos.z - this.prevPos.z) > 3) {
      ip.x = p.pos.x;
      ip.y = p.pos.y;
      ip.z = p.pos.z;
    }

    const live = this.mode === GameMode.Playing;
    this.fpCam.update(p, ip, live ? dt : 0);
    this.body.update(p, ip, this.fpCam.camera.rotation.x, live ? dt : 0);
    this.checkpoints.update(dt);

    // Sun + shadow frustum follow the player (snapped to texels to avoid shimmering).
    const sd = this.sky.sunDirection;
    const texel = 96 / 2048;
    const cx = Math.round(ip.x / texel) * texel;
    const cz = Math.round(ip.z / texel) * texel;
    this.sun.target.position.set(cx, ip.y, cz - 10);
    this.sun.position.set(cx + sd.x * 150, ip.y + sd.y * 150, cz - 10 + sd.z * 150);
    this.sun.target.updateMatrixWorld();

    // HUD + audio.
    if (live) {
      this.hud.setTime(this.runTime);
      this.hud.setSpeed(p.speedH);
      this.hud.setCrosshairState(p.state === 'vault' || p.state === 'mantle' ? 'hidden' : p.actionAvailable ? 'action' : 'normal');
      const motion = this.settings.cameraMotion === 'reduced' ? 0.4 : 1;
      this.hud.setSpeedEffect(clamp((Math.max(p.speedH, -p.vel.y) - 9.5) / 6, 0, 1) * 0.8 * motion);
      this.audio.setWind(Math.max(p.speedH, Math.abs(p.vel.y)) / PHYS.SPRINT_SPEED);
      if (p.state === 'slide') this.audio.setSlideSpeed(p.speedH / PHYS.SPRINT_SPEED);
      let sec = 0;
      for (let i = 0; i < this.level.sections.length; i++) if (p.pos.z < this.level.sections[i].startZ) sec = i;
      if (sec !== this.currentSection) {
        this.currentSection = sec;
        this.hud.setSection(sec + 1, this.level.sections.length, this.level.sections[sec].name);
      }
    }

    this.sky.update(this.fpCam.camera);
    this.renderer.render(this.scene, this.fpCam.camera);
  }

  // ------------------------------------------------------------------ debug / test API

  /**
   * Deterministic hooks for automated headless tests: `window.__SF`.
   * simulate() steps the fixed loop synchronously with scripted input.
   */
  debugApi() {
    type SimInput = { forward?: number; strafe?: number; sprint?: boolean; jump?: boolean; slide?: boolean; vault?: boolean; jumpPress?: boolean; slidePress?: boolean; vaultPress?: boolean };
    const self = this;
    return {
      start(): void {
        self.lockOverride = true;
        self.input.pointerLockOverride = true;
        self.resetRun();
        self.setPlaying();
      },
      state() {
        const p = self.player;
        return {
          mode: self.mode,
          state: p.state,
          x: p.pos.x,
          y: p.pos.y,
          z: p.pos.z,
          vx: p.vel.x,
          vy: p.vel.y,
          vz: p.vel.z,
          speed: p.speedH,
          height: p.height,
          yaw: p.yaw,
          checkpoint: self.checkpoints.current,
          time: self.runTime,
          finished: self.finished,
          wallTime: p.wallTime,
        };
      },
      teleport(x: number, y: number, z: number, yaw = 0): void {
        self.player.reset(x, y, z, yaw);
        self.prevPos = { ...self.player.pos };
      },
      setCheckpoint(i: number): void {
        self.checkpoints.current = i;
      },
      look(yaw: number, pitch = 0): void {
        self.player.yaw = yaw;
        self.player.pitch = pitch;
      },
      /** Steps `seconds` of simulation with held input; *Press fields fire on the first step. */
      simulate(seconds: number, inp: SimInput = {}) {
        const held: ('forward' | 'back' | 'left' | 'right' | 'sprint' | 'jump' | 'slide' | 'vault')[] = [];
        if ((inp.forward ?? 0) > 0) held.push('forward');
        if ((inp.forward ?? 0) < 0) held.push('back');
        if ((inp.strafe ?? 0) > 0) held.push('right');
        if ((inp.strafe ?? 0) < 0) held.push('left');
        if (inp.sprint) held.push('sprint');
        if (inp.jump) held.push('jump');
        if (inp.slide) held.push('slide');
        if (inp.vault) held.push('vault');
        const pressed: ('jump' | 'slide' | 'vault')[] = [];
        if (inp.jumpPress) pressed.push('jump');
        if (inp.slidePress) pressed.push('slide');
        if (inp.vaultPress) pressed.push('vault');
        self.input.setSim(held, pressed);
        const n = Math.round(seconds / PHYS.FIXED_DT);
        const states = new Set<string>();
        for (let i = 0; i < n && self.mode === GameMode.Playing; i++) {
          self.fixedStep(PHYS.FIXED_DT);
          states.add(self.player.state);
        }
        self.input.setSim(null);
        return { ...this.state(), states: [...states] };
      },
      /** Render n frames of dt seconds; with freeze(true) physics stays paused. */
      render(n = 1, dt = 1 / 60): void {
        for (let i = 0; i < n; i++) self.renderFrame(dt);
      },
      freeze(on: boolean): void {
        self.frozen = on;
      },
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.checkpoints.dispose();
    this.city.dispose();
    this.level.dispose();
    this.sky.dispose();
    disposeMaterials(this.materials);
    this.renderer.dispose();
    this.container.removeChild(this.renderer.domElement);
  }
}
