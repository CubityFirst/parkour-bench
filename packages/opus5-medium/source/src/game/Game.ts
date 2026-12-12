import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { Input } from '../player/Input';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController, TUNING, type Intent } from '../player/PlayerController';
import { createCity } from '../world/CityGenerator';
import { buildLevel, type LevelData } from '../world/Level';
import { createSky, type SkyRig } from '../world/Sky';
import { disposeMaterials, MAT } from '../world/Materials';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import {
  loadBestTime, loadSettings, RunStats, saveBestTime, saveSettings,
  type Phase, type Settings,
} from './GameState';

const FIXED_DT = 1 / 120;
const MAX_STEPS = 6;
const SECTION_COUNT = 6;

export class Game {
  private canvas: HTMLCanvasElement;
  private renderer!: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private sky!: SkyRig;
  private level!: LevelData;
  private fpCam!: FirstPersonCamera;
  private player!: PlayerController;
  private playerBody = new PlayerBody();
  private input!: Input;
  private audio = new AudioManager();
  private hud = new HUD();
  private menu!: Menu;

  private settings: Settings = loadSettings();
  private stats = new RunStats();
  private best: number | null = loadBestTime();
  private phase: Phase = 'menu';

  private accumulator = 0;
  private lastTime = 0;
  private running = false;
  private elapsed = 0;

  private intent: Intent = {
    moveX: 0, moveZ: 0, sprint: false, jumpPressed: false,
    jumpHeld: false, slidePressed: false, slideHeld: false, interactPressed: false,
  };

  private sunTargetObject = new THREE.Object3D();
  private respawnFlashTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  // ------------------------------------------------------------------ setup

  async init() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Neutral tone mapping keeps the white architecture clean and the reds saturated;
    // ACES desaturates exactly the two colours this art direction depends on.
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // --- sky, light, fog ---
    // Sun sits ahead-left of the route so the faces the player runs towards are lit
    // and shadows stretch away down the course.
    const sunDir = new THREE.Vector3(-0.40, 0.66, 0.63).normalize();
    this.sky = createSky(sunDir);
    this.scene.add(this.sky.mesh, this.sky.hemi, this.sky.sun, this.sunTargetObject);
    this.sky.sun.target = this.sunTargetObject;
    this.scene.fog = new THREE.Fog(this.sky.horizonColor.clone().lerp(new THREE.Color('#ffffff'), 0.35), 110, 980);

    const shadowCam = this.sky.sun.shadow.camera as THREE.OrthographicCamera;
    shadowCam.left = -60; shadowCam.right = 60;
    shadowCam.top = 60; shadowCam.bottom = -60;
    shadowCam.updateProjectionMatrix();

    // The environment map is applied only to reflective surfaces — putting it on the
    // white architecture as well blows the whole scene out.
    const env = this.sky.buildEnvironment(this.renderer);
    MAT.glass.envMap = env;
    MAT.glassDark.envMap = env;
    MAT.metal.envMap = env;

    // --- level + city ---
    this.level = buildLevel();
    this.scene.add(this.level.group);
    this.scene.add(createCity(this.level.bounds, env));

    // --- camera, player ---
    this.fpCam = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.fpCam.baseFov = this.settings.fov;
    this.fpCam.motion = this.settings.motion;
    this.fpCam.camera.add(this.playerBody.group);
    this.scene.add(this.fpCam.camera);

    this.player = new PlayerController(this.level.collision, this.fpCam, this.audio);
    this.player.respawn(this.level.spawn, this.level.spawnYaw);

    // --- input ---
    this.input = new Input(this.canvas);
    this.input.sensitivity = this.settings.sensitivity;
    this.input.onPause = () => this.togglePause();
    this.input.onPointerLockChange = (locked) => {
      if (!locked && this.phase === 'playing') this.setPhase('paused');
    };

    // --- post-processing ---
    this.setupComposer();

    // --- UI ---
    this.menu = new Menu(this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => { this.respawnAtCheckpoint(false); this.resume(); },
      onRestartRun: () => this.startRun(),
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChanged: (s) => this.applySettings(s),
    });
    this.hud.setBest(this.best);
    this.menu.showMenu(this.best);
    this.applySettings(this.settings);

    window.addEventListener('resize', () => this.onResize());
    this.canvas.addEventListener('click', () => {
      if (this.phase === 'playing' && !this.input.locked) this.input.requestLock();
    });

    // Warm up shaders so the first seconds of the run are not stuttery.
    this.renderer.compile(this.scene, this.fpCam.camera);
    this.renderer.render(this.scene, this.fpCam.camera);
    this.menu.hideLoading();

    this.lastTime = performance.now();
    this.running = true;
    requestAnimationFrame(this.frame);
  }

  private setupComposer() {
    if (!this.settings.bloom) { this.composer = null; return; }
    const size = new THREE.Vector2(window.innerWidth, window.innerHeight);
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.composer.setSize(size.x, size.y);
    this.composer.addPass(new RenderPass(this.scene, this.fpCam.camera));
    this.bloomPass = new UnrealBloomPass(size, 0.22, 0.6, 1.0);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  private applySettings(s: Settings) {
    this.settings = s;
    saveSettings(s);
    this.input.sensitivity = s.sensitivity;
    this.fpCam.motion = s.motion;
    if (Math.abs(this.fpCam.baseFov - s.fov) > 0.01) {
      this.fpCam.baseFov = s.fov;
    }
    this.playerBody.setVisible(s.hands);
    this.audio.setEnabled(s.audio);
    const wantComposer = s.bloom;
    if (wantComposer && !this.composer) this.setupComposer();
    else if (!wantComposer && this.composer) { this.composer.dispose(); this.composer = null; this.bloomPass = null; }
  }

  private onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.fpCam.setAspect(w / h);
    this.composer?.setSize(w, h);
    this.bloomPass?.setSize(w, h);
  }

  // ------------------------------------------------------------------ flow

  private setPhase(p: Phase) {
    this.phase = p;
    if (p === 'playing') {
      this.hud.setVisible(true);
      this.menu.hideAll();
      this.audio.resume();
      if (!this.input.locked) this.input.requestLock();
    } else if (p === 'paused') {
      this.menu.showPause();
      this.input.exitLock();
      this.audio.setWind(0);
      this.audio.slideStop();
    } else if (p === 'menu') {
      this.hud.setVisible(false);
      this.menu.showMenu(this.best);
      this.input.exitLock();
    } else if (p === 'finished') {
      this.input.exitLock();
      this.audio.setWind(0);
      this.audio.slideStop();
    }
  }

  private startRun() {
    this.audio.init();
    this.audio.setEnabled(this.settings.audio);
    this.stats.reset();
    this.elapsed = 0;
    this.level.checkpoints.reset();
    for (const h of this.level.hints) h.shown = false;
    this.player.respawn(this.level.spawn, this.level.spawnYaw);
    this.player.distanceTravelled = 0;
    this.hud.setTime(0);
    this.hud.setBest(this.best);
    this.hud.setSection(1, SECTION_COUNT);
    this.hud.hideHint();
    this.stats.running = true;
    this.setPhase('playing');
    this.hud.toast('GO', 1.1);
  }

  private resume() {
    if (this.phase !== 'paused') return;
    this.setPhase('playing');
  }

  private togglePause() {
    if (this.phase === 'playing') this.setPhase('paused');
    else if (this.phase === 'paused') this.resume();
  }

  private quitToMenu() {
    this.stats.running = false;
    this.setPhase('menu');
  }

  private respawnAtCheckpoint(countFall: boolean) {
    const cp = this.level.checkpoints.currentSpawn;
    this.player.respawn(cp.position, cp.yaw);
    if (countFall) {
      this.stats.falls++;
      this.hud.flash();
      this.audio.respawn();
    }
  }

  private onFinish() {
    this.stats.running = false;
    this.stats.time = this.elapsed;
    const isRecord = this.best === null || this.elapsed < this.best;
    if (isRecord) { this.best = this.elapsed; saveBestTime(this.elapsed); }
    this.hud.setBest(this.best);
    this.audio.finish();
    this.setPhase('finished');
    this.menu.showFinish(this.elapsed, this.best, isRecord, {
      'top speed': Math.round(this.stats.topSpeed * 3.6) + ' km/h',
      'falls': this.stats.falls,
      'wall runs': this.stats.wallRuns,
      'vaults': this.stats.vaults,
    });
  }

  // ------------------------------------------------------------------ loop

  private frame = (now: number) => {
    if (!this.running) return;
    requestAnimationFrame(this.frame);

    const raw = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(raw, 0.25);

    if (this.phase === 'playing') {
      this.stepGame(dt);
    } else {
      // Keep the world alive behind the menus, but do not advance the player.
      this.level.checkpoints.animate(now / 1000);
      this.playerBody.update(dt, {
        speed: 0, grounded: true, sprinting: false, sliding: false,
        wallSide: 0, scripted: 0, verticalVelocity: 0,
      }, this.fpCam.motion);
      this.fpCam.update(dt, {
        eyeTarget: TUNING.standEye, wallSide: 0, strafe: 0, speed: 0,
        grounded: true, sprinting: false, sliding: false,
      }, this.player.position);
    }

    this.hud.update(dt);
    this.updateSunShadow();
    this.render();
    this.input.endFrame();
  };

  private stepGame(dt: number) {
    // --- look (applied at render rate for minimum latency) ---
    this.fpCam.look(this.input.mouseDX, this.input.mouseDY);

    // --- gather intent once per rendered frame ---
    const i = this.intent;
    i.moveX = this.input.moveX;
    i.moveZ = this.input.moveZ;
    i.sprint = this.input.sprint;
    i.jumpHeld = this.input.jumpHeld;
    i.slideHeld = this.input.slideHeld;
    if (this.input.pressed('Space')) i.jumpPressed = true;
    if (this.input.pressed('ControlLeft', 'ControlRight', 'KeyC')) i.slidePressed = true;
    if (this.input.pressed('KeyE')) i.interactPressed = true;
    if (this.input.pressed('KeyR')) this.respawnAtCheckpoint(false);

    // --- fixed-timestep physics ---
    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS) {
      this.player.update(FIXED_DT, i);
      this.accumulator -= FIXED_DT;
      steps++;
      this.collectActionStats();
    }
    if (steps === MAX_STEPS) this.accumulator = 0; // never spiral on a hitch

    this.elapsed += dt;
    this.stats.topSpeed = Math.max(this.stats.topSpeed, this.player.horizontalSpeed);

    // --- fell off the city ---
    if (this.player.position.y < this.level.killY) {
      this.respawnAtCheckpoint(true);
      this.respawnFlashTimer = 0.4;
    }
    if (this.respawnFlashTimer > 0) this.respawnFlashTimer -= dt;

    // --- checkpoints ---
    const ev = this.level.checkpoints.update(this.player.position, this.player.body.radius, TUNING.standHeight);
    if (ev) {
      if (ev.finish) {
        this.onFinish();
        return;
      }
      this.stats.checkpoints++;
      this.hud.toast(ev.def.name);
      this.hud.setSection(Math.min(SECTION_COUNT, ev.def.section), SECTION_COUNT);
      this.audio.checkpoint();
    }

    // --- contextual hints ---
    const p = this.player.position;
    for (const h of this.level.hints) {
      if (h.shown) continue;
      if (p.x > h.min.x && p.x < h.max.x && p.z > h.min.y && p.z < h.max.y) {
        h.shown = true;
        this.hud.showHint(h.text);
        break;
      }
    }

    // --- camera + body + HUD ---
    const speed = this.player.horizontalSpeed;
    this.fpCam.update(dt, {
      eyeTarget: this.player.eyeTarget,
      wallSide: this.player.wallSide,
      strafe: this.input.moveX,
      speed,
      grounded: this.player.grounded,
      sprinting: this.input.sprint,
      sliding: this.player.isSliding,
    }, this.player.position);

    this.playerBody.update(dt, {
      speed,
      grounded: this.player.grounded,
      sprinting: this.input.sprint,
      sliding: this.player.isSliding,
      wallSide: this.player.wallSide,
      scripted: this.player.state === 'scripted' ? 1 : 0,
      verticalVelocity: this.player.velocity.y,
    }, this.fpCam.motion);

    this.level.checkpoints.animate(this.elapsed);
    this.audio.setWind(speed);

    this.hud.setTime(this.elapsed);
    this.hud.setSpeed(speed);
    this.hud.setState(this.stateLabel());
  }

  private collectActionStats() {
    switch (this.player.lastAction) {
      case 'wallrun': this.stats.wallRuns++; break;
      case 'vault': this.stats.vaults++; break;
      default: break;
    }
  }

  private stateLabel(): string {
    switch (this.player.state) {
      case 'wallrun': return 'WALL RUN';
      case 'slide': return 'SLIDE';
      case 'scripted': return this.player.lastAction === 'mantle' ? 'CLIMB' : 'VAULT';
      default:
        if (!this.player.grounded && this.player.airTime > 0.35) return 'AIRBORNE';
        return '';
    }
  }

  /** Keeps the shadow frustum tight around the player for crisp contact shadows. */
  private updateSunShadow() {
    const p = this.player.position;
    this.sunTargetObject.position.set(p.x, p.y, p.z);
    this.sunTargetObject.updateMatrixWorld();
    this.sky.sun.position.set(p.x - 88, p.y + 145, p.z + 139);
    this.sky.sun.updateMatrixWorld();
    this.sky.mesh.position.set(p.x, 0, p.z);
  }

  private render() {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.fpCam.camera);
  }

  dispose() {
    this.running = false;
    this.input.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    this.playerBody.dispose();
    disposeMaterials();
  }
}
