import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { InputManager } from '../input/InputManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController, type InputFrame } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { buildCity, buildSky } from '../world/CityGenerator';
import { CheckpointTracker } from '../world/Checkpoints';
import { buildLevel, contactShadowTexture, type LevelBuild } from '../world/Level';
import {
  GameState,
  loadBestTime,
  loadSettings,
  saveBestTime,
  type GameSettings,
} from './GameState';

const FIXED_DT = 1 / 120;
const DOWN = new THREE.Vector3(0, -1, 0);

interface HintZone {
  zMin: number;
  zMax: number;
  html: string;
  /** Only show hints near this height band (relative to the route). */
  yMin?: number;
}

const HINT_ZONES: HintZone[] = [
  { zMin: -1, zMax: 8, html: 'HOLD <kbd>SHIFT</kbd> TO SPRINT' },
  { zMin: -5.2, zMax: -1, html: '<kbd>SPACE</kbd> OR <kbd>E</kbd> — VAULT THE RED CRATE' },
  { zMin: -12.5, zMax: -7, html: 'HOLD <kbd>CTRL</kbd> — SLIDE UNDER THE DUCT' },
  { zMin: -34, zMax: -13, html: 'JUMP AT THE EDGE — SPRINT MOMENTUM CARRIES YOU' },
  { zMin: -101.5, zMax: -97, html: 'SLIDE THROUGH THE VENT TUNNELS' },
  { zMin: -133, zMax: -125, html: 'JUMP BESIDE THE RED WALL — KEEP RUNNING TO WALL RUN' },
  { zMin: -198, zMax: -193, html: 'WALL RUN LEFT ACROSS THE GAP' },
  { zMin: -286, zMax: -279, html: 'FINAL SPRINT — HIT THE RED GATE' },
];

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private sun: THREE.DirectionalLight;
  private level: LevelBuild;
  private player: PlayerController;
  private fpCamera: FirstPersonCamera;
  private body: PlayerBody;
  private input: InputManager;
  private hud: HUD;
  private menu: Menu;
  private audio = new AudioManager();
  private checkpoints: CheckpointTracker;

  private state: GameState = GameState.Menu;
  private elapsed = 0;
  private falls = 0;
  private bestTime: number | null = null;
  private accumulator = 0;
  private lastFrame = 0;
  private menuTime = 0;
  private respawnLock = 0;
  private settings: GameSettings;
  private playerShadow: THREE.Mesh;

  constructor(canvas: HTMLCanvasElement) {
    this.bestTime = loadBestTime();
    this.settings = loadSettings();

    // ---- renderer --------------------------------------------------------
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.fog = new THREE.Fog(0xcfe4f3, 110, 520);

    // ---- camera ----------------------------------------------------------
    this.camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, 0.08, 2400);
    this.camera.position.set(0, 1.6, 3);
    this.scene.add(this.camera);

    // ---- lighting --------------------------------------------------------
    const hemi = new THREE.HemisphereLight(0xcfe7ff, 0xb9c6cf, 0.78);
    this.scene.add(hemi);

    this.sun = new THREE.DirectionalLight(0xfff4e2, 3.0);
    this.sun.position.set(58, 52, 38);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 220;
    this.sun.shadow.camera.left = -55;
    this.sun.shadow.camera.right = 55;
    this.sun.shadow.camera.top = 55;
    this.sun.shadow.camera.bottom = -55;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.045;
    this.sun.shadow.camera.updateProjectionMatrix();
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    const fill = new THREE.DirectionalLight(0xbcd9f2, 0.22);
    fill.position.set(-60, 30, -50);
    this.scene.add(fill);

    // ---- world -----------------------------------------------------------
    this.scene.add(buildSky());
    this.scene.add(buildCity());

    this.level = buildLevel();
    this.scene.add(this.level.group);

    this.checkpoints = new CheckpointTracker(this.level.checkpoints);

    // soft blob that tracks the runner across rooftops
    const blobTex = contactShadowTexture();
    this.playerShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: blobTex ?? null,
        color: blobTex ? 0xffffff : 0x000000,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.scale.set(1.25, 1.6, 1);
    this.playerShadow.renderOrder = 3;
    this.playerShadow.visible = false;
    this.scene.add(this.playerShadow);

    // ---- player ----------------------------------------------------------
    this.player = new PlayerController(this.level.world, {
      onJump: () => this.audio.jump(),
      onLand: (impact) => this.audio.land(impact),
      onStep: (speed) => this.audio.footstep(speed),
      onSlideStart: () => this.hud.flashMove('SLIDE', 0.6),
      onWallRunStart: () => {
        this.audio.wallRun();
        this.hud.flashMove('WALL RUN', 1.1);
      },
      onWallJump: () => this.hud.flashMove('WALL JUMP', 0.8),
      onVault: () => {
        this.audio.vault();
        this.hud.flashMove('VAULT', 0.7);
      },
      onMantle: () => {
        this.audio.vault();
        this.hud.flashMove('MANTLE', 0.7);
      },
      onDeath: () => this.respawn(),
    });
    this.player.killY = this.level.killY;

    this.fpCamera = new FirstPersonCamera(this.camera);
    this.body = new PlayerBody(this.camera);

    // ---- input / UI ------------------------------------------------------
    this.input = new InputManager(canvas);
    this.hud = new HUD();
    this.menu = new Menu(this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestart: () => this.startRun(),
      onMenu: () => this.toMenu(),
      onSettingsChange: (s) => this.applySettings(s),
    });

    this.input.onRestart = () => {
      if (this.state === GameState.Playing) this.respawn(true);
    };
    this.input.onPause = () => {
      if (this.state === GameState.Playing) this.pause();
    };
    this.input.onLockChange = (locked) => {
      if (locked) {
        this.menu.hideClickToPlay();
      } else if (this.state === GameState.Playing) {
        // losing the pointer means the player wanted out: pause gracefully
        this.pause();
      }
    };

    window.addEventListener('resize', this.onResize);

    this.applySettings(this.settings);
    this.player.spawn(this.level.spawn.x, this.level.spawn.y, this.level.spawn.z, this.level.spawn.yaw);
    this.menu.showMenu(this.bestTime);
    this.hud.hide();

    this.lastFrame = performance.now();
  }

  // ---------------------------------------------------------------------
  // lifecycle
  // ---------------------------------------------------------------------

  start(): void {
    this.renderer.setAnimationLoop(() => this.frame());
    requestAnimationFrame(() => {
      const loading = document.getElementById('loading');
      if (loading) {
        loading.classList.add('fade');
        setTimeout(() => loading.remove(), 550);
      }
    });
  }

  private startRun(): void {
    this.audio.init();
    this.menu.hideMenu();
    this.menu.hideFinish();
    this.menu.hidePause();
    this.hud.resetTransient();
    this.hud.show(this.bestTime);

    this.checkpoints.reset();
    this.elapsed = 0;
    this.falls = 0;
    this.accumulator = 0;
    this.respawnLock = 0;

    const s = this.level.spawn;
    this.player.spawn(s.x, s.y, s.z, s.yaw);
    this.input.setLook(s.yaw, 0);
    this.fpCamera.reset();

    this.state = GameState.Playing;
    this.input.enabled = true;
    this.input.requestLock();
    this.lastFrame = performance.now();
  }

  private pause(): void {
    if (this.state !== GameState.Playing) return;
    this.state = GameState.Paused;
    this.input.enabled = false;
    this.input.releaseLock();
    this.menu.showPause();
  }

  private resume(): void {
    if (this.state !== GameState.Paused) return;
    this.state = GameState.Playing;
    this.menu.hidePause();
    this.menu.hideClickToPlay();
    this.input.enabled = true;
    this.input.requestLock();
    this.lastFrame = performance.now();
  }

  private toMenu(): void {
    this.state = GameState.Menu;
    this.input.enabled = false;
    this.input.releaseLock();
    this.hud.hide();
    this.menu.hidePause();
    this.menu.hideFinish();
    this.menu.showMenu(this.bestTime);
    this.player.spawn(this.level.spawn.x, this.level.spawn.y, this.level.spawn.z, this.level.spawn.yaw);
    this.input.setLook(this.level.spawn.yaw, 0);
    this.fpCamera.reset();
  }

  private finishRun(): void {
    if (this.state !== GameState.Playing) return;
    this.state = GameState.Finished;
    this.input.enabled = false;
    this.input.releaseLock();
    this.audio.finish();

    const isBest = this.bestTime === null || this.elapsed < this.bestTime;
    if (isBest) {
      this.bestTime = this.elapsed;
      saveBestTime(this.elapsed);
    }
    this.hud.setBest(this.bestTime);
    this.hud.setHint(null);
    this.menu.showFinish(this.elapsed, this.bestTime ?? this.elapsed, this.falls);
  }

  private respawn(manual = false): void {
    if (this.state !== GameState.Playing) return;
    if (!manual && this.respawnLock > 0) return;
    this.respawnLock = 0.4;
    this.falls += 1;

    const cp = this.checkpoints.spawn;
    this.player.spawn(cp.x, cp.top, cp.z, cp.yaw);
    this.input.setLook(cp.yaw, 0);
    this.fpCamera.reset();
    this.audio.respawn();

    const app = document.getElementById('app');
    if (app) {
      app.classList.remove('flash');
      // force restart of the CSS animation
      void app.offsetWidth;
      app.classList.add('flash');
      setTimeout(() => app.classList.remove('flash'), 520);
    }
    if (manual) this.hud.flashMove('CHECKPOINT RESET', 0.9);
  }

  // ---------------------------------------------------------------------
  // frame loop
  // ---------------------------------------------------------------------

  private frame(): void {
    const now = performance.now();
    let dt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    if (!Number.isFinite(dt)) dt = 0;
    dt = Math.min(dt, 0.1);

    if (this.state === GameState.Menu) {
      this.menuTime += dt;
      this.updateMenuCamera(this.menuTime);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.state === GameState.Paused) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.respawnLock = Math.max(0, this.respawnLock - dt);

    if (this.state === GameState.Playing) {
      const frame = this.input.update(dt);
      this.step(frame, dt);
      this.elapsed += dt;
      if (this.state === GameState.Playing && this.player.pos.z <= this.level.finishZ) {
        this.finishRun();
      }
    } else {
      // finished: let the camera settle, no player control
      this.stepFrozen(dt);
    }

    this.renderer.render(this.scene, this.camera);
  }

  private step(frame: InputFrame, dt: number): void {
    this.accumulator += dt;
    let steps = 0;
    let first = true;
    while (this.accumulator >= FIXED_DT && steps < 8) {
      this.player.update(FIXED_DT, first ? frame : { ...frame, jumpPressed: false, interactPressed: false });
      this.accumulator -= FIXED_DT;
      steps++;
      first = false;
    }
    if (steps === 0 && (frame.jumpPressed || frame.interactPressed)) {
      this.player.update(FIXED_DT, frame);
    }
    if (this.accumulator > FIXED_DT * 8) this.accumulator = 0;

    this.fpCamera.update(dt, this.player, frame.yaw, frame.pitch);
    this.body.update(dt, this.player, frame.pitch);
    this.audio.update(this.player.speed, this.player.sliding, !this.player.grounded);

    // checkpoints
    const reached = this.checkpoints.update(
      this.player.pos.x,
      this.player.pos.y,
      this.player.pos.z,
      this.elapsed,
    );
    if (reached) {
      this.audio.checkpoint();
      this.hud.flashCheckpoint(reached.label, this.elapsed);
    }

    // HUD
    const total = this.level.spawn.z - this.level.finishZ;
    const progress = (this.level.spawn.z - this.player.pos.z) / total;
    this.hud.update(
      dt,
      this.elapsed,
      this.player.speed,
      progress,
      this.progressLabel(this.player.pos.z),
    );

    this.hud.setHint(this.hintFor(this.player.pos.z, this.player.pos.y));
    this.updateSun();
  }

  private stepFrozen(dt: number): void {
    // keep the camera alive on the finish screen
    this.fpCamera.update(dt, this.player, this.input.yaw, this.input.pitch);
    this.body.update(dt, this.player, this.input.pitch);
    this.audio.update(0, false, false);
    this.updateSun();
  }

  private updateSun(): void {
    const p = this.player.pos;
    this.sun.target.position.set(p.x, p.y, p.z + 8);
    this.sun.position.set(p.x + 58, p.y + 52, p.z + 38);
    this.sun.target.updateMatrixWorld();
    this.updatePlayerShadow();
  }

  /** Projects a soft blob to the surface under the runner. */
  private updatePlayerShadow(): void {
    const p = this.player.pos;
    const origin = new THREE.Vector3(p.x, p.y + 0.2, p.z);
    const hit = this.level.world.raycast(origin, DOWN, 40);
    if (!hit) {
      this.playerShadow.visible = false;
      return;
    }
    const dist = hit.t;
    const mat = this.playerShadow.material as THREE.MeshBasicMaterial;
    mat.opacity = THREE.MathUtils.clamp(0.4 - dist * 0.09, 0.05, 0.4);
    const scale = 1.15 + Math.min(dist, 12) * 0.035;
    this.playerShadow.scale.set(scale, scale * 1.28, 1);
    this.playerShadow.position.set(p.x - 0.4, origin.y - dist + 0.09, p.z - 0.3);
    this.playerShadow.visible = true;
  }

  private updateMenuCamera(t: number): void {
    const sway = Math.sin(t * 0.13) * 0.7;
    const lift = Math.sin(t * 0.19) * 0.3;
    this.camera.position.set(13 + sway, 7.6 + lift, 20);
    this.camera.rotation.set(-0.2, 0.42 + Math.sin(t * 0.11) * 0.03, 0.01);
    this.camera.fov = 66;
    this.camera.updateProjectionMatrix();
    this.input.setLook(this.camera.rotation.y, this.camera.rotation.x);
  }

  private progressLabel(z: number): string {
    const marks = this.level.routeProgress;
    let label = marks[0].label;
    for (const m of marks) {
      if (z <= m.z + 4) label = m.label;
    }
    return label;
  }

  private hintFor(z: number, y: number): string | null {
    for (const zone of HINT_ZONES) {
      if (z <= zone.zMax && z >= zone.zMin) {
        if (zone.yMin !== undefined && y < zone.yMin) continue;
        return zone.html;
      }
    }
    return null;
  }

  private applySettings(s: GameSettings): void {
    this.settings = { ...s };
    this.input.sensitivity = s.sensitivity;
    this.fpCamera.motion = s.motion;
    this.audio.setVolume(s.volume);
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.setSize(w, h);
  };

  /** Exposed for the headless smoke test and debugging. */
  get debug(): {
    state: GameState;
    elapsed: number;
    player: PlayerController;
    best: number | null;
    settings: GameSettings;
  } {
    return {
      state: this.state,
      elapsed: this.elapsed,
      player: this.player,
      best: this.bestTime,
      settings: this.settings,
    };
  }

  /** Test hook: place the runner somewhere on the route. */
  teleport(x: number, y: number, z: number, yaw = 0): void {
    this.player.spawn(x, y, z, yaw);
    this.input.setLook(yaw, 0);
    this.fpCamera.reset();
  }
}
