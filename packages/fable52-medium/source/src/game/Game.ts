import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { PlayerController } from '../player/PlayerController.ts';
import type { PlayerInput } from '../player/PlayerController.ts';
import { TUNING } from '../player/PlayerPhysics.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { Checkpoints } from '../world/Checkpoints.ts';
import { HAZE_COLOR, createCity, createClouds, createSky } from '../world/CityGenerator.ts';
import { buildLevel } from '../world/Level.ts';
import type { LevelData } from '../world/Level.ts';
import { buildLevelMeshes, disposeGroup } from '../world/LevelMeshes.ts';
import { createMaterials } from '../world/Materials.ts';
import type { LevelMaterials } from '../world/Materials.ts';
import { loadBestTime, loadSettings, saveBestTime } from './GameState.ts';
import type { GamePhase, Settings } from './GameState.ts';
import { Input } from './Input.ts';

/** Physics always advances in steps of this size, whatever the display refresh rate. */
const FIXED_STEP = 1 / 120;
const IDLE_INPUT: PlayerInput = { moveX: 0, moveZ: 0, sprint: false, jump: false, slide: false, interact: false };

export class Game {
  phase: GamePhase = 'menu';
  readonly player: PlayerController;
  readonly level: LevelData;
  runTime = 0;

  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private view: FirstPersonCamera;
  private body: PlayerBody;
  private input: Input;
  private hud = new HUD();
  private menu: Menu;
  private audio = new AudioManager();
  private settings: Settings = loadSettings();
  private checkpoints: Checkpoints;
  private materials: LevelMaterials;
  private levelGroup: THREE.Group;
  private city: THREE.Group;
  private sky: THREE.Mesh;
  private clouds: THREE.Group;
  private sun: THREE.DirectionalLight;
  private sunDir = new THREE.Vector3(-0.62, 0.62, 0.3).normalize();
  private environment: THREE.WebGLRenderTarget;

  private accumulator = 0;
  private lastFrame = 0;
  private frameHandle = 0;
  private menuClock = 0;
  private stepIndex = 0;
  private wallStepTimer = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene.fog = new THREE.Fog(HAZE_COLOR, 110, 900);
    this.scene.background = new THREE.Color(HAZE_COLOR);

    // Sky dome, also baked once into an environment map for ambient light and glass reflections.
    this.sky = createSky(this.sunDir);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.add(this.sky);
    this.environment = pmrem.fromScene(envScene, 0, 1, 3000);
    pmrem.dispose();
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.38;
    this.scene.add(this.sky);
    this.clouds = createClouds();
    this.scene.add(this.clouds);

    this.scene.add(new THREE.HemisphereLight(0xf0f5ff, 0xc6ced8, 0.95));
    this.sun = new THREE.DirectionalLight(0xfff4e2, 3.0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 420;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.06;
    this.scene.add(this.sun, this.sun.target);

    this.level = buildLevel();
    this.materials = createMaterials();
    this.levelGroup = buildLevelMeshes(this.level, this.materials);
    this.scene.add(this.levelGroup);
    this.city = createCity(this.materials);
    this.scene.add(this.city);
    this.checkpoints = new Checkpoints(this.level);
    this.scene.add(this.checkpoints.group);

    this.player = new PlayerController(this.level.collision);
    this.view = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.scene.add(this.view.camera);
    this.body = new PlayerBody(this.view.camera, this.scene);

    this.input = new Input(canvas);
    this.input.onKey = this.onKey;
    this.menu = new Menu(this.settings, {
      start: () => this.startRun(),
      resume: () => this.resume(),
      restartCheckpoint: () => { this.respawn(false); this.resume(); },
      restartRun: () => this.startRun(),
      quitToMenu: () => this.toMenu(),
    });

    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('pointerlockerror', this.onLockError);
    canvas.addEventListener('click', this.onCanvasClick);

    this.resetPlayer();
    this.toMenu();
    this.lastFrame = performance.now();
    this.frameHandle = requestAnimationFrame(this.frame);
  }

  // ------------------------------------------------------------ game flow

  private startRun(): void {
    this.audio.init();
    this.checkpoints.reset();
    this.resetPlayer();
    this.runTime = 0;
    this.phase = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.hud.setTime(0);
    this.requestLock();
  }

  private resetPlayer(): void {
    const cp = this.checkpoints.current;
    this.player.respawn(cp.x, cp.y, cp.z, 0);
    this.view.reset();
    this.accumulator = 0;
    this.input.consumeMouse();
  }

  /** Back to the latest checkpoint with all velocity and movement state cleared. */
  private respawn(fell: boolean): void {
    this.resetPlayer();
    this.audio.setSlide(false);
    this.audio.respawn();
    this.hud.flashScreen();
    if (fell) this.hud.showToast('Back to checkpoint');
  }

  private pause(note = ''): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.clear();
    this.audio.silenceLoops();
    this.menu.showPause(note);
  }

  private resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.menu.hideAll();
    this.lastFrame = performance.now();
    this.requestLock();
  }

  private toMenu(): void {
    this.phase = 'menu';
    this.audio.silenceLoops();
    this.hud.setVisible(false);
    this.body.hide();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.menu.showMenu(loadBestTime());
  }

  private finishRun(): void {
    this.phase = 'finished';
    this.audio.silenceLoops();
    this.audio.finish();
    const previous = loadBestTime();
    const isRecord = previous === null || this.runTime < previous;
    if (isRecord) saveBestTime(this.runTime);
    this.hud.setHint('');
    this.hud.setVisible(false);
    this.body.hide();
    this.menu.showFinish(this.runTime, isRecord ? this.runTime : (previous as number), isRecord);
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  // ---------------------------------------------------------- pointer lock

  private requestLock(): void {
    if (document.pointerLockElement === this.canvas) return;
    try {
      const result = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') result.catch(() => this.onLockError());
    } catch {
      this.onLockError();
    }
  }

  private onLockChange = (): void => {
    if (document.pointerLockElement !== this.canvas && this.phase === 'playing') this.pause();
  };

  private onLockError = (): void => {
    // Browsers refuse to re-capture the mouse for a moment after Esc.
    if (this.phase === 'playing') this.pause('Mouse capture was blocked — press Resume again');
  };

  private onCanvasClick = (): void => {
    if (this.phase === 'playing') this.requestLock();
  };

  private onKey = (code: string): void => {
    if (code === 'KeyR' && this.phase === 'playing') this.respawn(false);
    if (code === 'KeyP' && this.phase === 'playing') {
      if (document.pointerLockElement === this.canvas) document.exitPointerLock();
      else this.pause();
    }
  };

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.view.camera.aspect = w / h;
    this.view.camera.updateProjectionMatrix();
  };

  // ------------------------------------------------------------- main loop

  private frame = (now: number): void => {
    if (this.disposed) return;
    this.frameHandle = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    if (this.phase === 'menu') this.updateMenuCamera(dt);
    else if (this.phase !== 'paused') this.updateGameplay(dt);

    const cam = this.view.camera;
    this.sky.position.copy(cam.position);
    this.clouds.position.set(cam.position.x, 0, cam.position.z);
    // Keep the shadow frustum centred near the camera, snapped to avoid shimmering.
    const tx = Math.round(cam.position.x / 2) * 2;
    const tz = Math.round(cam.position.z / 2) * 2 - 20;
    this.sun.target.position.set(tx, 0, tz);
    this.sun.position.set(tx, 0, tz).addScaledVector(this.sunDir, 200);
    this.renderer.render(this.scene, cam);
  };

  private updateMenuCamera(dt: number): void {
    this.menuClock += dt;
    const cam = this.view.camera;
    cam.fov = 60;
    cam.updateProjectionMatrix();
    cam.position.set(-13 + Math.sin(this.menuClock * 0.12) * 3, 9.5, 16);
    cam.rotation.set(0, 0, 0);
    cam.lookAt(9, -3, -70);
  }

  private updateGameplay(dt: number): void {
    const playing = this.phase === 'playing';
    const player = this.player;
    const input = playing ? this.input.poll() : IDLE_INPUT;
    const motion = this.settings.reducedMotion ? 0.25 : 1;

    if (playing) {
      const mouse = this.input.consumeMouse();
      const sens = 0.0022 * this.settings.sensitivity;
      player.yaw -= mouse.dx * sens;
      player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - mouse.dy * sens));
    }

    this.accumulator += dt;
    while (this.accumulator >= FIXED_STEP) {
      this.accumulator -= FIXED_STEP;
      player.step(FIXED_STEP, input);
      if (playing) this.runTime += FIXED_STEP;
      this.handlePlayerEvents(motion);
      if (this.phase === 'playing') this.checkTriggers();
      if (this.phase !== 'playing' && playing) break;
    }

    const alpha = this.accumulator / FIXED_STEP;
    this.view.update(dt, player, alpha, input.moveX, motion);
    this.body.update(dt, player, this.view.camera, this.view.bobPhase, input.sprint);
    this.updateAudio(dt);

    if (this.phase === 'playing') {
      this.hud.setTime(this.runTime);
      this.hud.setSpeed(player.horizontalSpeed);
      const d = -player.z;
      let hint = '';
      for (const h of this.level.hints) {
        if (d >= h.minD && d < h.maxD) hint = h.text;
      }
      this.hud.setHint(hint);
    }
  }

  private handlePlayerEvents(motion: number): void {
    const events = this.player.events;
    for (const e of events) {
      switch (e.type) {
        case 'jump': this.audio.jump(); this.view.onJump(motion); break;
        case 'wallJump': this.audio.jump(); break;
        case 'land': this.audio.land(e.value); this.view.onLand(e.value, motion); break;
        case 'slideStart': this.audio.setSlide(true, e.value / TUNING.slideMaxSpeed); break;
        case 'slideEnd': this.audio.setSlide(false); break;
        case 'wallStart': this.audio.wallContact(); this.wallStepTimer = 0.2; break;
        case 'vault':
        case 'mantle': this.audio.vault(); break;
        default: break;
      }
    }
    events.length = 0;
  }

  private checkTriggers(): void {
    const player = this.player;
    if (player.y < this.level.killY) {
      this.respawn(true);
      return;
    }
    const reached = this.checkpoints.update(player.x, player.y, player.z, player.grounded);
    if (reached) {
      this.audio.checkpoint();
      this.hud.showToast(`Checkpoint · ${reached.label}`);
    }
    const f = this.level.finish;
    if (player.z <= f.z && player.y > f.y - 1 && player.y < f.y + 6) this.finishRun();
  }

  private updateAudio(dt: number): void {
    const player = this.player;
    const speed = player.horizontalSpeed;
    this.audio.setWind(this.phase === 'playing' ? (speed - 5) / 6 : 0);
    if (this.phase !== 'playing') return;
    // Footsteps follow the same stride phase as the head bob.
    const index = Math.floor(this.view.bobPhase / Math.PI);
    if (index !== this.stepIndex) {
      this.stepIndex = index;
      if (player.state === 'ground' && speed > 1.5) this.audio.footstep(0.6 + 0.4 * Math.min(1, speed / TUNING.sprintSpeed));
    }
    if (player.state === 'wallrun') {
      this.wallStepTimer -= dt;
      if (this.wallStepTimer <= 0) {
        this.wallStepTimer = 0.21;
        this.audio.footstep(1);
      }
    }
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameHandle);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    document.removeEventListener('pointerlockerror', this.onLockError);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.input.dispose();
    disposeGroup(this.levelGroup);
    (this.city.userData.dispose as () => void)();
    this.checkpoints.dispose();
    this.body.dispose();
    this.materials.dispose();
    this.sky.geometry.dispose();
    (this.sky.material as THREE.Material).dispose();
    this.environment.dispose();
    this.renderer.dispose();
  }
}
