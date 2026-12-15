import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { InputManager } from '../input/InputManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { MOVE, MoveMode, PlayerController, PlayerEvent } from '../player/PlayerController';
import { ParkourSystem } from '../player/ParkourSystem';
import { PlayerPhysics } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { FinishResult, Menu } from '../ui/Menu';
import { clamp, formatTime } from '../utils/math';
import { CheckpointSystem } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { createMaterials, MaterialLibrary } from '../world/materials';
import { Level } from '../world/Level';
import {
  GamePhase,
  loadBestTime,
  loadSettings,
  saveBestTime,
  saveSettings,
  SECTIONS,
  Settings,
  TOTAL_CHECKPOINTS,
} from './GameState';

const FIXED_DT = 1 / 120;
const MAX_STEPS_PER_FRAME = 8;
const SUN_DIR = new THREE.Vector3(-0.44, 0.74, -0.3).normalize();
const MENU_FOV = 52;

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vDir;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm4(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = rot * p * 2.03 + vec2(17.1, 3.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 zenith = vec3(0.035, 0.245, 0.66);
    vec3 mid = vec3(0.19, 0.55, 0.925);
    vec3 horizon = vec3(0.76, 0.905, 0.985);

    float t = clamp(h, 0.0, 1.0);
    vec3 col = mix(horizon, mid, smoothstep(0.0, 0.26, t));
    col = mix(col, zenith, smoothstep(0.16, 0.86, t));

    // Below the horizon: soft ground haze so gaps and distant streets melt into mist.
    col = mix(col, vec3(0.68, 0.82, 0.93), smoothstep(0.0, -0.32, h));

    vec3 sunDir = normalize(uSunDir);
    float sd = max(dot(d, sunDir), 0.0);
    col += vec3(1.0, 0.92, 0.78) * (pow(sd, 720.0) * 2.7 + pow(sd, 30.0) * 0.2 + pow(sd, 4.0) * 0.045);

    if (h > 0.004) {
      vec2 uv = d.xz / (h + 0.145);
      vec2 wind = vec2(uTime * 0.005, uTime * 0.0016);
      float base = fbm4(uv * 0.92 + wind);
      float detail = fbm4(uv * 2.55 + wind * 1.7 + base * 1.25);
      float cloud = base * 0.74 + detail * 0.33;
      float cover = smoothstep(0.49, 0.72, cloud);
      float lit = smoothstep(0.54, 0.86, cloud + detail * 0.12);
      float fade = smoothstep(0.0, 0.17, h);
      vec3 cloudCol = mix(vec3(0.67, 0.80, 0.93), vec3(1.0, 1.0, 1.0), lit);
      col = mix(col, cloudCol, cover * fade * 0.94);

      // Low horizon puffs to build depth behind the skyline.
      float band = smoothstep(0.02, 0.10, h) * (1.0 - smoothstep(0.16, 0.34, h));
      float puff = smoothstep(0.52, 0.74, fbm4(vec2(uv.x * 0.55 + uTime * 0.003, uv.y * 2.2 + 5.0)));
      col = mix(col, vec3(0.95, 0.98, 1.0), band * puff * 0.55);
    }

    float mist = exp(-max(h, 0.0) * 9.0);
    col = mix(col, horizon, mist * 0.36);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export interface DebugState {
  phase: GamePhase;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  mode: MoveMode;
  grounded: boolean;
  sliding: boolean;
  crouchLocked: boolean;
  wallRunning: boolean;
  wallSide: number;
  yaw: number;
  pitch: number;
  checkpoint: number;
  section: number;
  time: number;
  started: boolean;
  vaultReady: boolean;
  respawning: boolean;
  respawns: number;
  best: number | null;
  topSpeed: number;
  pointerLocked: boolean;
}

/**
 * Top-level game orchestrator: renderer, scene, lights, loop, state transitions,
 * checkpoints, finish flow and debug hooks. Movement lives in PlayerController.
 */
export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly mats: MaterialLibrary;
  readonly cameraFP: FirstPersonCamera;
  readonly camera: THREE.PerspectiveCamera;
  readonly collision: CollisionWorld;
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly controller: PlayerController;
  readonly playerBody: PlayerBody;
  readonly input = new InputManager();
  readonly audio = new AudioManager();
  readonly hud: HUD;
  readonly menu: Menu;
  readonly level: Level;
  readonly city: CityGenerator;
  readonly checkpoints = new CheckpointSystem();
  readonly settings: Settings;

  phase: GamePhase = 'menu';
  runTime = 0;
  runStarted = false;
  respawnCount = 0;
  respawning = false;
  bestTime: number | null = null;
  currentSection = 1;
  hasPointerLock = false;

  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sky: THREE.Mesh;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly shownHints = new Set<string>();
  private readonly canvas: HTMLCanvasElement;

  private accumulator = 0;
  private lastTime = 0;
  private elapsed = 0;
  private runTopSpeed = 0;
  private finishOverlayTimer: number | null = null;
  /** When true (headless tests), the realtime loop renders only; debugSimulate advances physics. */
  private manualSim = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // ---------------- Renderer ----------------
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    // ---------------- Scene, sky, fog and lighting ----------------
    this.scene.fog = new THREE.FogExp2(0xc2e1f6, 0.00145);
    this.scene.background = new THREE.Color(0x8ec7f2);

    this.mats = createMaterials(this.renderer);
    this.scene.environment = this.mats.textures.environment;
    this.scene.environmentIntensity = 0.62;

    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: SUN_DIR.clone() },
        uTime: { value: 0 },
      },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1450, 32, 20), this.skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -100;
    this.scene.add(this.sky);

    this.hemiLight = new THREE.HemisphereLight(0xdcf1ff, 0x8797a8, 1.1);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1da, 2.75);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -52;
    this.sunLight.shadow.camera.right = 52;
    this.sunLight.shadow.camera.top = 52;
    this.sunLight.shadow.camera.bottom = -52;
    this.sunLight.shadow.camera.near = 12;
    this.sunLight.shadow.camera.far = 250;
    this.sunLight.shadow.bias = -0.00025;
    this.sunLight.shadow.normalBias = 0.045;
    this.sunLight.shadow.camera.updateProjectionMatrix();
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // ---------------- World ----------------
    this.city = new CityGenerator(this.mats);
    this.scene.add(this.city.build());
    this.level = new Level(this.mats);
    this.scene.add(this.level.group);
    this.collision = this.level.collision;

    // ---------------- Player ----------------
    this.cameraFP = new FirstPersonCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this.camera = this.cameraFP.camera;
    this.scene.add(this.camera);

    this.physics = new PlayerPhysics(this.collision);
    this.parkour = new ParkourSystem(this.collision, this.physics);
    this.controller = new PlayerController(this.collision, this.physics, this.parkour);
    this.controller.reset(this.level.spawn);
    this.cameraFP.reset(this.level.spawn.yaw);
    this.playerBody = new PlayerBody(this.scene, this.mats);
    this.playerBody.hide();

    // ---------------- Settings, HUD, audio, menus ----------------
    this.settings = loadSettings();
    this.cameraFP.sensitivity = this.settings.sensitivity;
    this.cameraFP.reducedMotion = this.settings.reducedMotion;
    this.bestTime = loadBestTime();

    this.hud = new HUD();
    this.menu = new Menu(this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => this.restartFromCheckpoint(),
      onRestartRun: () => this.startRun(),
      onQuit: () => this.quitToMenu(),
      onFinishRestart: () => this.startRun(),
      onFinishMenu: () => this.quitToMenu(),
      onSensitivity: (value) => {
        this.settings.sensitivity = value;
        this.cameraFP.sensitivity = value;
        saveSettings(this.settings);
      },
      onReducedMotion: (reduced) => {
        this.settings.reducedMotion = reduced;
        this.cameraFP.reducedMotion = reduced;
        saveSettings(this.settings);
      },
      onUiClick: () => this.audio.uiClick(),
      onUiBack: () => this.audio.uiBack(),
    });
    this.menu.setBest(this.bestTime);
    this.hud.setBest(this.bestTime);

    // ---------------- Global listeners ----------------
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    document.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('click', this.onCanvasClick);
    this.canvas.addEventListener('contextmenu', (e) => {
      if (this.phase === 'playing') e.preventDefault();
    });

    this.input.onEscape = () => this.handleEscape();
    this.input.onActionKey = (code) => this.handleActionKey(code);

    // Menu state.
    this.phase = 'menu';
    this.controller.reset(this.level.spawn);
    this.menu.showMenu();
    this.hud.setVisible(false);
    this.playerBody.hide();
    this.lastTime = performance.now();
    requestAnimationFrame(this.frame);
    requestAnimationFrame(() => this.menu.hideBoot());
  }

  /* ------------------------------------------------------------------ */
  /* Event handlers                                                     */
  /* ------------------------------------------------------------------ */

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(w, h, false);
    this.cameraFP.setAspect(w / h);
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas;
    const was = this.hasPointerLock;
    this.hasPointerLock = locked;
    if (locked) {
      this.menu.setLockPrompt(false);
    } else if (was && this.phase === 'playing') {
      // Escape or browser UI released the mouse mid-run.
      this.pause();
    }
  };

  private onPointerLockError = (): void => {
    this.hasPointerLock = false;
    if (this.phase === 'playing') this.menu.setLockPrompt(true);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing' || this.respawning) return;
    const locked = this.hasPointerLock || document.pointerLockElement === this.canvas;
    if (!locked) return;
    this.input.addLook(e.movementX, e.movementY);
  };

  private onCanvasClick = (): void => {
    if (this.phase === 'playing' && !this.hasPointerLock) {
      this.audio.unlock();
      this.requestPointerLock();
    }
  };

  private handleEscape(): void {
    if (this.menu.controlsOpen) {
      this.menu.closeControls();
      this.audio.uiBack();
      return;
    }
    if (this.phase === 'playing') {
      this.pause();
    } else if (this.phase === 'paused') {
      this.resume();
    }
  }

  private handleActionKey(code: string): void {
    if (this.phase !== 'playing') return;
    if (code === 'KeyR') {
      if (!this.respawning) this.beginRespawn('manual');
    } else if (code === 'KeyM') {
      const muted = this.audio.toggleMute();
      this.hud.showToast(muted ? 'AUDIO MUTED' : 'AUDIO ON', 1.4);
    }
  }

  private requestPointerLock(): void {
    if (document.pointerLockElement === this.canvas) return;
    try {
      const result = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          this.hasPointerLock = false;
          if (this.phase === 'playing') this.menu.setLockPrompt(true);
        });
      }
    } catch {
      this.hasPointerLock = false;
      if (this.phase === 'playing') this.menu.setLockPrompt(true);
    }
  }

  private releasePointerLock(): void {
    const locked = document.pointerLockElement === this.canvas;
    this.hasPointerLock = false;
    if (locked) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore browsers that throw when unlocking without a lock.
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Phase transitions                                                  */
  /* ------------------------------------------------------------------ */

  private clearFinishOverlayTimer(): void {
    if (this.finishOverlayTimer !== null) {
      window.clearTimeout(this.finishOverlayTimer);
      this.finishOverlayTimer = null;
    }
  }

  startRun(): void {
    this.audio.unlock();
    this.audio.uiClick();
    this.clearFinishOverlayTimer();
    this.menu.clearFade();
    this.menu.hideFinish();
    this.menu.hidePause();
    this.menu.hideMenu();
    this.menu.setLockPrompt(false);

    this.checkpoints.reset();
    this.level.resetCheckpointVisuals();
    this.runTime = 0;
    this.runStarted = false;
    this.runTopSpeed = 0;
    this.respawnCount = 0;
    this.respawning = false;
    this.currentSection = 1;
    this.shownHints.clear();

    this.controller.reset(this.level.spawn);
    this.cameraFP.reset(this.level.spawn.yaw);
    this.playerBody.snapRigTo(this.level.spawn.x, this.level.spawn.y, this.level.spawn.z, 0);
    this.playerBody.resetRig();
    this.playerBody.setArmsVisible(true);

    this.hud.clearTransient();
    this.hud.setVisible(true);
    this.hud.setChapter(1, SECTIONS[0].name);
    this.hud.updateTimer(0);
    this.hud.setCheckpoint(0);
    this.hud.setBest(this.bestTime);

    this.phase = 'playing';
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.input.clear();
    this.input.setActive(true);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.requestPointerLock();
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.clear();
    this.input.setActive(false);
    this.menu.setLockPrompt(false);
    this.releasePointerLock();
    this.menu.showPause({
      time: this.runTime,
      chapterIndex: this.currentSection,
      chapterName: SECTIONS[this.currentSection - 1].name,
      checkpoints: this.checkpoints.current,
    });
  }

  private resume(): void {
    if (this.phase !== 'paused' || this.menu.controlsOpen) return;
    this.phase = 'playing';
    this.menu.hidePause();
    this.input.clear();
    this.input.setActive(true);
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.audio.unlock();
    this.requestPointerLock();
  }

  private restartFromCheckpoint(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.menu.hidePause();
    this.input.clear();
    this.input.setActive(true);
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.audio.unlock();
    this.requestPointerLock();
    this.beginRespawn('manual');
  }

  private quitToMenu(): void {
    this.phase = 'menu';
    this.respawning = false;
    this.clearFinishOverlayTimer();
    this.menu.clearFade();
    this.input.clear();
    this.input.setActive(false);
    this.releasePointerLock();
    this.menu.setLockPrompt(false);
    this.menu.hidePause();
    this.menu.hideFinish();
    this.menu.hideMenu();
    this.menu.showMenu();
    this.menu.setBest(this.bestTime);
    this.hud.setVisible(false);
    this.playerBody.hide();
    this.controller.reset(this.level.spawn);
    this.cameraFP.reset(this.level.spawn.yaw);
    this.audio.uiBack();
    this.accumulator = 0;
    this.lastTime = performance.now();
  }

  private beginRespawn(reason: 'fall' | 'manual'): void {
    if (this.respawning || this.phase !== 'playing') return;
    this.respawning = true;
    this.input.setActive(false);
    if (reason === 'fall') this.respawnCount++;
    this.audio.respawn();
    this.menu.fadeRespawn(
      () => {
        const spawn = this.checkpoints.respawn;
        this.controller.reset(spawn);
        this.cameraFP.reset(spawn.yaw);
        this.playerBody.snapRigTo(spawn.x, spawn.y, spawn.z, spawn.yaw);
        this.playerBody.resetRig();
        this.input.clear();
        const cp = this.checkpoints.current;
        if (this.phase === 'playing') {
          this.hud.showToast(cp > 0 ? `BACK ON TRACK — CHECKPOINT ${String(cp).padStart(2, '0')}` : 'BACK TO THE START', 1.9);
        }
      },
      () => {
        this.respawning = false;
        this.accumulator = 0;
        this.lastTime = performance.now();
        if (this.phase === 'playing') this.input.setActive(true);
      },
    );
  }

  private finishRun(): void {
    if (this.phase !== 'playing') return;
    // Frame a hero shot of the finish arch for the Level Complete screen. The flash
    // overlay conceals the cut, and the frozen camera stays until the player restarts.
    this.cameraFP.update(1 / 60, this.controller, this.input);
    this.camera.position.set(7.4, 47.9, -418.2);
    this.camera.lookAt(-1.6, 45.2, -432.0);
    this.camera.fov = 56;
    this.camera.updateProjectionMatrix();
    this.phase = 'finished';
    this.input.setActive(false);
    this.input.clear();
    this.menu.setLockPrompt(false);
    this.releasePointerLock();

    const time = this.runTime;
    const previousBest = this.bestTime;
    const isNewBest = previousBest === null || time < previousBest;
    if (isNewBest) {
      this.bestTime = time;
      saveBestTime(time);
    }
    const best = this.bestTime ?? time;
    this.menu.setBest(best);
    this.hud.setBest(best);
    this.hud.setCheckpoint(TOTAL_CHECKPOINTS);
    this.hud.setProgressComplete();
    this.hud.updateTimer(time);

    this.audio.finish();
    this.menu.flashFinish();

    const result: FinishResult = {
      time,
      best,
      isNewBest,
      topSpeed: Math.max(this.runTopSpeed, this.controller.topSpeed),
      respawns: this.respawnCount,
      splits: [...this.checkpoints.splits],
    };

    this.clearFinishOverlayTimer();
    this.finishOverlayTimer = window.setTimeout(() => {
      this.finishOverlayTimer = null;
      if (this.phase !== 'finished') return;
      this.hud.setVisible(false);
      this.playerBody.hide();
      this.menu.showFinish(result);
    }, 280);
  }

  /* ------------------------------------------------------------------ */
  /* Simulation                                                         */
  /* ------------------------------------------------------------------ */

  private drainPlayerEvents(): void {
    for (const ev of this.controller.events) this.handlePlayerEvent(ev);
  }

  private handlePlayerEvent(ev: PlayerEvent): void {
    switch (ev.type) {
      case 'jump':
        this.audio.jump(ev.fromSlide);
        this.cameraFP.onJump();
        break;
      case 'land':
        this.audio.land(ev.impact);
        this.cameraFP.onLand(ev.impact);
        break;
      case 'step':
        this.audio.footstep(ev.speed, ev.speed > 8.2);
        break;
      case 'slideStart':
        this.audio.slideStart();
        break;
      case 'slideEnd':
        this.audio.slideEnd();
        break;
      case 'vaultStart':
        this.audio.vaultStart();
        this.cameraFP.onVaultStart();
        break;
      case 'vaultEnd':
        this.audio.vaultEnd();
        break;
      case 'mantleStart':
        this.audio.mantleStart();
        this.cameraFP.onMantleStart();
        break;
      case 'mantleEnd':
        this.audio.mantleEnd();
        break;
      case 'wallRunStart':
        this.audio.wallRunStart(ev.side);
        break;
      case 'wallJump':
        this.audio.wallJump();
        this.cameraFP.onWallJump();
        break;
      case 'wallRunEnd':
        break;
      case 'bonk':
        this.audio.bonk();
        break;
    }
  }

  private fixedUpdate(dt: number): void {
    const input = this.input;
    const b = this.controller.body;

    this.controller.step(dt, input, this.cameraFP.yaw);
    if (this.controller.topSpeed > this.runTopSpeed) this.runTopSpeed = this.controller.topSpeed;

    if (
      !this.runStarted &&
      (input.anyMoveKey || !b.grounded || this.controller.speed > 0.05 || this.controller.jumpBuffer > 0)
    ) {
      this.runStarted = true;
    }
    if (this.runStarted) this.runTime += dt;

    this.drainPlayerEvents();
    input.endPhysicsStep();

    // Contextual tutorial hints.
    for (const zone of this.level.hints) {
      if (!this.shownHints.has(zone.id) && b.z >= zone.minZ && b.z <= zone.maxZ) {
        this.shownHints.add(zone.id);
        this.hud.setHint(zone);
        break;
      }
    }

    // Checkpoints arm in sequence as the runner crosses each gate zone.
    const cp = this.checkpoints.update(b.x, b.y, b.z, this.runTime);
    if (cp) {
      this.level.setCheckpointActive(cp.index, true);
      this.hud.setCheckpoint(cp.index);
      this.hud.showCheckpointBanner(cp);
      this.audio.checkpoint();
      this.currentSection = Math.min(SECTIONS.length, cp.index + 1);
      this.hud.setChapter(this.currentSection, SECTIONS[this.currentSection - 1].name);
    }

    // Finish line.
    if (this.checkpoints.current >= TOTAL_CHECKPOINTS) {
      const f = this.level.finish;
      if (b.z <= f.z && b.x >= f.minX && b.x <= f.maxX && b.y > f.topY - 1.6 && b.y < f.topY + 4.5) {
        this.finishRun();
        return;
      }
    }

    // Falling off the rooftops.
    if (b.y < this.level.killY) {
      this.beginRespawn('fall');
    }
  }

  private currentHudState(): string {
    const mode = this.controller.motionState;
    switch (mode) {
      case 'wallrun':
        return 'WALL RUN';
      case 'vault':
        return 'VAULT';
      case 'mantle':
        return 'LEDGE MANTLE';
      case 'slide':
        return this.controller.crouchLocked ? 'LOW CROUCH' : 'SLIDE';
      default:
        return '';
    }
  }

  private updateMenuCamera(): void {
    const t = this.elapsed;
    const cam = this.camera;
    cam.position.set(
      12.6 + Math.sin(t * 0.075) * 1.7,
      48.9 + Math.sin(t * 0.12) * 0.42,
      27.2 + Math.cos(t * 0.055) * 1.1,
    );
    cam.lookAt(-3.6 + Math.sin(t * 0.1) * 0.35, 44.2, -32 + Math.cos(t * 0.07) * 1.2);
    if (cam.fov !== MENU_FOV) {
      cam.fov = MENU_FOV;
      cam.updateProjectionMatrix();
    }
  }

  private updateEnvironment(dt: number): void {
    this.elapsed += dt;
    this.sky.position.copy(this.camera.position);
    this.skyMat.uniforms.uTime.value = this.elapsed;

    // Shadow frustum follows the runner (or the menu hero view) for crisp nearby shadows.
    let ax: number;
    let ay: number;
    let az: number;
    if (this.phase === 'menu') {
      ax = -1.5;
      ay = 44;
      az = -14;
    } else {
      const b = this.controller.body;
      ax = b.x;
      ay = b.y;
      az = b.z - 12;
    }
    this.sunLight.target.position.set(ax, ay, az);
    this.sunLight.position.copy(this.sunLight.target.position).addScaledVector(SUN_DIR, 118);
  }

  private readonly frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0.016, 0, 0.05);

    if (this.phase === 'playing') {
      // Apply mouse look first so the latest aim direction is available to movement.
      const look = this.input.consumeLook();
      if (look.x !== 0 || look.y !== 0) this.cameraFP.addLook(look.x, look.y);

      if (!this.manualSim) {
        if (!this.respawning) {
          this.accumulator += dt;
          let steps = 0;
          while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME && this.phase === 'playing') {
            this.fixedUpdate(FIXED_DT);
            this.accumulator -= FIXED_DT;
            steps++;
          }
          if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;
        } else if (this.runStarted) {
          // Respawn fade never pauses the clock.
          this.runTime += dt;
        }
      }

      this.updateEnvironment(dt);
      this.cameraFP.update(dt, this.controller, this.input);
      this.playerBody.setArmsVisible(true);
      this.playerBody.update(dt, this.controller, this.cameraFP.yaw, this.cameraFP.pitch, true);

      this.hud.updateTimer(this.runTime);
      const vaultReady = this.controller.vaultCandidate !== null && !this.controller.sliding;
      this.hud.update(dt, this.controller.speed, !this.respawning, this.currentHudState(), vaultReady);
    } else if (this.phase === 'paused' || this.phase === 'finished') {
      // Frozen world; keep sky/shadows stable and let audio loops fade out.
      this.updateEnvironment(dt);
      this.playerBody.update(0, this.controller, this.cameraFP.yaw, this.cameraFP.pitch, false);
    } else {
      // Main menu fly-by.
      this.updateEnvironment(dt);
      this.updateMenuCamera();
      this.playerBody.hide();
    }

    this.level.update(this.elapsed);
    this.audio.update(dt, {
      active: this.phase === 'playing' && !this.respawning,
      speed: this.phase === 'playing' ? this.controller.speed : 0,
      sliding: this.phase === 'playing' && this.controller.sliding,
      grounded: this.controller.body.grounded,
      sprinting: this.phase === 'playing' && this.controller.sprintingNow,
      wallRunning: this.phase === 'playing' && this.controller.isWallRunning,
    });

    this.renderer.render(this.scene, this.camera);
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.playerBody.renderOverlay(this.renderer, this.camera);
    }
  };

  /* ------------------------------------------------------------------ */
  /* Debug / test hooks                                                 */
  /* ------------------------------------------------------------------ */

  debugTeleport(x: number, y: number, z: number, yaw = 0, pitch = 0): void {
    this.controller.reset({ x, y, z, yaw });
    this.cameraFP.reset(yaw, pitch);
    this.playerBody.snapRigTo(x, y, z, yaw);
    this.playerBody.resetRig();
    this.input.clear();
    this.accumulator = 0;
  }

  /** Freeze realtime simulation so tests can advance physics deterministically. */
  debugSetManual(manual: boolean): void {
    this.manualSim = manual;
    this.accumulator = 0;
    this.input.clear();
    this.lastTime = performance.now();
  }

  /**
   * Advance physics by a fixed number of 120 Hz ticks with virtual keys held and
   * one-shot presses delivered on the first tick. Used only by headless tests.
   */
  debugSimulate(seconds: number, keys: string[] = [], pressKeys: string[] = []): DebugState {
    const steps = Math.max(1, Math.round(seconds / FIXED_DT));
    const saved = this.input.debugSnapshot();
    for (let i = 0; i < steps; i++) {
      if (this.phase !== 'playing' || this.respawning) break;
      this.input.debugSet(keys, i === 0 ? pressKeys : []);
      this.fixedUpdate(FIXED_DT);
    }
    this.input.debugRestore(saved);
    return this.debugState();
  }

  debugSetCheckpoint(index: number): void {
    const n = clamp(Math.round(index), 0, TOTAL_CHECKPOINTS);
    this.checkpoints.current = n;
    this.checkpoints.splits = this.checkpoints.checkpoints.slice(0, n).map((c, i) => ({
      index: c.index,
      name: c.name,
      time: (this.runTime * (i + 1)) / Math.max(1, n + 1),
    }));
    for (let i = 1; i <= TOTAL_CHECKPOINTS; i++) this.level.setCheckpointActive(i, i <= n);
    this.hud.setCheckpoint(n);
    this.currentSection = Math.min(SECTIONS.length, n + 1);
    this.hud.setChapter(this.currentSection, SECTIONS[this.currentSection - 1].name);
  }

  debugState(): DebugState {
    const b = this.controller.body;
    return {
      phase: this.phase,
      x: b.x,
      y: b.y,
      z: b.z,
      vx: b.vx,
      vy: b.vy,
      vz: b.vz,
      speed: this.controller.speed,
      mode: this.controller.motionState,
      grounded: b.grounded,
      sliding: this.controller.sliding,
      crouchLocked: this.controller.crouchLocked,
      wallRunning: this.controller.isWallRunning,
      wallSide: this.controller.wallRunSide,
      yaw: this.cameraFP.yaw,
      pitch: this.cameraFP.pitch,
      checkpoint: this.checkpoints.current,
      section: this.currentSection,
      time: this.runTime,
      started: this.runStarted,
      vaultReady: this.controller.vaultCandidate !== null,
      respawning: this.respawning,
      respawns: this.respawnCount,
      best: this.bestTime,
      topSpeed: this.controller.topSpeed,
      pointerLocked: this.hasPointerLock,
    };
  }

  debugFormatTime(seconds: number): string {
    return formatTime(seconds);
  }
}

export const GAMEPLAY_CONSTANTS = { FIXED_DT, SUN_DIR, MOVE };
