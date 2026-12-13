import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { Level } from '../world/Level';
import { createSkyTexture } from '../world/Textures';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController, PLAYER, type PlayerEvent } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import {
  loadBestTime,
  loadSettings,
  makeRunState,
  saveBestTime,
  saveSettings,
  type GamePhase,
  type RunState,
  type Settings,
} from './GameState';
import { Input } from './Input';
import { clamp, formatTime, smoothstep } from '../utils/math';

const FIXED_DT = 1 / 120;
const CHECKPOINT_TOTAL = 5;
const FALL_Y = 11.5;

interface TestInput {
  forward?: boolean;
  back?: boolean;
  left?: boolean;
  right?: boolean;
  sprint?: boolean;
  crouch?: boolean;
  jump?: boolean;
}

interface TestApi {
  ready: boolean;
  version: number;
  start: () => void;
  restart: () => void;
  advance: (seconds: number) => void;
  state: () => Record<string, unknown>;
  teleport: (x: number, y: number, z: number, yaw?: number) => void;
  look: (yaw: number, pitch?: number) => void;
  setInput: (input: TestInput) => void;
  press: (action: 'jump' | 'crouch' | 'interact' | 'restart') => void;
  releaseAll: () => void;
  route: () => unknown;
  sections: () => unknown;
  checkpoints: () => unknown;
  finishBox: () => unknown;
  collisions: () => unknown;
}

type WindowWithApi = Window & { __parkour?: TestApi };

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly level: Level;
  private readonly scene: THREE.Scene;
  private readonly player: PlayerController;
  private readonly fpCamera: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio = new AudioManager();
  private readonly input = new Input();
  private readonly settings: Settings;
  private readonly testMode: boolean;

  private phase: GamePhase = 'loading';
  private run: RunState;
  private bestTime: number | null;
  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyTexture: THREE.CanvasTexture;
  private envTexture: THREE.Texture;
  private readonly sunOffset = new THREE.Vector3(58, 96, 40);
  private readonly shadowFocus = new THREE.Vector3();

  private lastTimestamp = 0;
  private accumulator = 0;
  private visualTime = 0;
  private menuTime = 0;
  private finishTime = 0;
  private finishBlend = 0;
  private finishTargetQuat = new THREE.Quaternion();
  private finishTargetPos = new THREE.Vector3();
  private readonly finishLookAt = new THREE.Vector3(84, 23.2, -162);
  private readonly finishCamStartPos = new THREE.Vector3();
  private readonly finishCamStartQuat = new THREE.Quaternion();
  private readonly lookDummy = new THREE.Object3D();
  private readonly sectionSeen = new Set<number>();
  private readonly hintSeen = new Set<string>();
  private respawnTimer = 0;
  private fallFadeActive = false;
  private lastSectionIndex = 1;
  private lastActionPrompt: string | null = null;
  private cameraMode: 'menu' | 'play' | 'finish' = 'menu';
  private rafId = 0;
  private frameCount = 0;

  private readonly fadeElement: HTMLElement;
  private readonly loadingElement: HTMLElement;
  private readonly lockPrompt: HTMLElement;

  constructor(canvas: HTMLCanvasElement, testMode: boolean) {
    this.canvas = canvas;
    this.testMode = testMode;
    this.settings = loadSettings();
    this.bestTime = loadBestTime();
    this.run = makeRunState(CHECKPOINT_TOTAL);

    this.fadeElement = document.getElementById('fade')!;
    this.loadingElement = document.getElementById('loading')!;
    this.lockPrompt = document.getElementById('lock-prompt')!;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, testMode ? 1 : 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.level = new Level(this.renderer);
    this.scene = this.level.scene;

    const sky = createSkyTexture();
    this.skyTexture = sky;
    this.sky = this.createSky(sky);
    this.scene.add(this.sky);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.envTexture = pmrem.fromEquirectangular(sky).texture;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.38;
    pmrem.dispose();

    this.sun = this.createSun();
    this.addLights();

    this.player = new PlayerController(this.level.world);
    this.player.reset(this.level.spawn, 0);
    this.fpCamera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.fpCamera.snap(this.player);
    this.body = new PlayerBody(this.scene);
    this.body.setVisible(false);

    this.hud = new HUD();
    this.menu = new Menu(this.settings, this.bestTime);
    this.applySettings(this.settings, false);
    this.wireMenu();

    this.input.bind(this.canvas, testMode);
    this.input.onPause = () => this.pause();
    this.input.onInteraction = () => this.audio.uiClick();
    if (testMode) this.input.setTestMode(true);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', () => {
      if (this.phase === 'playing' && !this.testMode) this.pause();
    });

    this.menu.showMenu(this.bestTime);
    this.hud.hide();
    this.phase = 'menu';
    this.cameraMode = 'menu';
    this.updateMenuCamera(0);

    this.loadingElement.classList.add('done');
    window.setTimeout(() => this.loadingElement.remove(), 700);

    if (testMode) {
      this.installTestApi();
      document.body.dataset.gameReady = 'true';
    }

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  /* ---------------------------------------------------------------- */
  /*  Setup                                                            */
  /* ---------------------------------------------------------------- */

  private createSky(texture: THREE.Texture): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(1000, 48, 24);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: false,
    });
    const sky = new THREE.Mesh(geometry, material);
    sky.name = 'sky';
    sky.frustumCulled = false;
    sky.renderOrder = -1000;
    return sky;
  }

  private createSun(): THREE.DirectionalLight {
    const sun = new THREE.DirectionalLight(0xfff2da, 2.75);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 260;
    sun.shadow.camera.left = -52;
    sun.shadow.camera.right = 52;
    sun.shadow.camera.top = 52;
    sun.shadow.camera.bottom = -52;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.035;
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.set(0, 30, 55);
    this.scene.add(sun);
    this.scene.add(sun.target);
    return sun;
  }

  private addLights(): void {
    const hemisphere = new THREE.HemisphereLight(0xd8eeff, 0x77838a, 0.62);
    this.scene.add(hemisphere);

    const fill = new THREE.DirectionalLight(0xbfe0f5, 0.32);
    fill.position.set(-60, 45, -80);
    fill.castShadow = false;
    this.scene.add(fill);
  }

  private applySettings(settings: Settings, persist = true): void {
    this.settings.sensitivity = settings.sensitivity;
    this.settings.reducedMotion = settings.reducedMotion;
    this.settings.sound = settings.sound;
    document.body.classList.toggle('reduced-motion', settings.reducedMotion);
    this.audio.setEnabled(settings.sound);
    this.menu?.applySettings(this.settings);
    if (persist) saveSettings(this.settings);
  }

  private wireMenu(): void {
    this.menu.onStart = () => this.startRun();
    this.menu.onResume = () => this.resumeRun();
    this.menu.onRestartCheckpoint = () => this.restartFromCheckpoint(true);
    this.menu.onRestartLevel = () => this.restartLevel(true);
    this.menu.onQuitToMenu = () => this.toMenu();
    this.menu.onAgain = () => this.startRun();
    this.menu.onFinishMenu = () => this.toMenu();
    this.menu.onSettingsChange = (settings) => this.applySettings(settings);
  }

  /* ---------------------------------------------------------------- */
  /*  Main loop                                                        */
  /* ---------------------------------------------------------------- */

  private frame = (timestamp: number): void => {
    this.rafId = requestAnimationFrame(this.frame);
    const rawDt = Math.min(0.1, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    this.visualTime += rawDt;

    if (this.phase === 'playing' || this.phase === 'respawning') {
      const look = this.input.consumeMouseDelta();
      if (look.x !== 0 || look.y !== 0) {
        this.player.look(look.x, look.y, this.settings.sensitivity);
      }
      if (this.input.restartPressed && this.phase === 'playing') {
        this.restartFromCheckpoint(false);
      }

      this.accumulator += rawDt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 8) {
        this.fixedUpdate(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
      }
      if (steps === 8) this.accumulator = 0;
      this.processEvents();
      this.updateHud();
      this.fpCamera.update(rawDt, this.player, this.settings);
      this.body.update(rawDt, this.player, this.settings.reducedMotion);
      this.updateAudio();
    } else {
      this.input.consumeMouseDelta();
    }

    if (this.phase === 'menu') {
      this.updateMenuCamera(rawDt);
      this.body.group.visible = false;
    } else if (this.phase === 'complete') {
      this.updateFinishCamera(rawDt);
      this.body.group.visible = false;
    } else if (this.phase === 'paused') {
      this.body.group.visible = true;
    } else if (this.phase === 'playing' || this.phase === 'respawning') {
      this.body.group.visible = true;
    }

    this.level.update(rawDt, this.visualTime);
    this.updateSun();
    this.sky.position.copy(this.fpCamera.camera.position);
    const needsMouse =
      this.phase === 'playing' && !this.testMode && !this.input.pointerLocked;
    this.lockPrompt.classList.toggle('hidden', !needsMouse);
    this.renderer.render(this.scene, this.fpCamera.camera);
    this.frameCount++;
    this.input.endFrame();
  };

  private fixedUpdate(dt: number): void {
    if (this.phase === 'respawning') {
      this.run.time += dt;
      this.respawnTimer += dt;
      if (this.respawnTimer >= 0.5) {
        this.placeAtCheckpoint();
      }
      return;
    }
    if (this.phase !== 'playing') return;

    this.run.time += dt;
    this.player.update(dt, this.input.playerInput);

    const pos = this.player.position;
    if (!Number.isFinite(pos.x) || pos.y < FALL_Y || pos.x < -90 || pos.x > 190 || pos.z > 150 || pos.z < -280) {
      this.beginRespawn();
      return;
    }

    this.checkCheckpoint(pos);
    this.checkSections(pos);
    this.checkHints(pos);
    if (this.level.isInFinish(pos)) {
      this.completeRun();
    }
  }

  private processEvents(): void {
    const events = this.player.drainEvents();
    for (const event of events) this.handlePlayerEvent(event);
    this.audio.setSliding(this.player.isSliding && this.phase === 'playing');
  }

  private handlePlayerEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
        this.audio.jump();
        break;
      case 'land':
        this.audio.land(event.strength ?? 0.5);
        break;
      case 'slide':
        this.audio.slideStart();
        break;
      case 'wallrun':
        this.audio.wallRun();
        break;
      case 'walljump':
        this.audio.wallJump();
        break;
      case 'vault':
        this.audio.vault();
        break;
      case 'mantle':
        this.audio.mantle();
        break;
      case 'step':
        this.audio.footstep(event.strength ?? 0.5);
        break;
      default:
        break;
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Run lifecycle                                                    */
  /* ---------------------------------------------------------------- */

  private startRun(): void {
    if (this.phase === 'playing' || this.phase === 'respawning') return;
    void this.audio.init().then(() => {
      this.audio.setEnabled(this.settings.sound);
      this.audio.setPaused(false);
    });

    this.run = makeRunState(CHECKPOINT_TOTAL);
    this.sectionSeen.clear();
    this.hintSeen.clear();
    this.level.resetCheckpoints();
    this.lastSectionIndex = 1;
    this.lastActionPrompt = null;
    this.respawnTimer = 0;

    this.menu.hideAllScreens();
    this.finishTime = 0;
    this.finishBlend = 0;
    this.hud.show();
    this.hud.dim(false);
    this.hud.resetHints();
    this.hud.setTimer(0);
    this.hud.setCheckpoint(0, CHECKPOINT_TOTAL);
    this.hud.setSection(1, 'FIRST STEPS');
    this.hud.setSpeed(0);
    this.body.setVisible(true);
    this.player.reset(this.level.spawn, 0);
    this.fpCamera.snap(this.player);
    this.phase = 'playing';
    this.cameraMode = 'play';
    this.accumulator = 0;
    this.lastTimestamp = performance.now();
    this.fadeElement.classList.remove('on');

    this.input.clearVirtual();
    this.input.requestPointerLock();
    this.triggerSection(1);
  }

  private restartLevel(fromPause: boolean): void {
    this.menu.hideAllScreens();
    this.hud.show();
    this.hud.dim(false);
    this.phase = 'playing';
    this.audio.setPaused(false);
    this.audio.setSliding(false);
    if (fromPause) this.input.requestPointerLock();

    this.run = makeRunState(CHECKPOINT_TOTAL);
    this.sectionSeen.clear();
    this.hintSeen.clear();
    this.level.resetCheckpoints();
    this.lastSectionIndex = 1;
    this.lastActionPrompt = null;
    this.player.reset(this.level.spawn, 0);
    this.fpCamera.snap(this.player);
    this.hud.resetHints();
    this.hud.setTimer(0);
    this.hud.setCheckpoint(0, CHECKPOINT_TOTAL);
    this.hud.setSection(1, 'FIRST STEPS');
    this.hud.setSpeed(0);
    this.hud.show();
    this.hud.dim(false);
    this.body.setVisible(true);
    this.body.group.visible = true;
    this.phase = 'playing';
    this.cameraMode = 'play';
    this.accumulator = 0;
    this.lastTimestamp = performance.now();
    this.fadeElement.classList.remove('on');
    this.triggerSection(1);
    this.audio.uiClick();
  }

  private restartFromCheckpoint(fromPause: boolean): void {
    if (this.phase === 'complete') return;
    if (fromPause) {
      this.menu.hidePause();
      this.hud.dim(false);
      this.phase = 'playing';
      this.audio.setPaused(false);
      this.input.requestPointerLock();
    } else if (this.phase === 'paused') {
      return;
    }
    this.placeAtCheckpoint();
    this.hud.resetHints();
    this.audio.uiClick();
  }

  private beginRespawn(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'respawning';
    this.respawnTimer = 0;
    this.run.falls += 1;
    this.fallFadeActive = true;
    this.fadeElement.classList.add('on');
    this.hud.showFallToast();
    this.audio.setSliding(false);
    this.audio.setWind(0);
    this.audio.land(0.5);
  }

  private placeAtCheckpoint(): void {
    const checkpoint = this.level.checkpoints[this.run.checkpointIndex] ?? this.level.checkpoints[0]!;
    this.player.reset(checkpoint.position, checkpoint.yaw);
    this.player.drainEvents();
    this.fpCamera.snap(this.player);
    this.phase = 'playing';
    this.fallFadeActive = false;
    this.fadeElement.classList.remove('on');
    this.level.activateCheckpoint(this.run.checkpointIndex);
    this.hud.setCheckpoint(this.run.checkpointIndex, CHECKPOINT_TOTAL);
    const section = this.level.sectionAt(checkpoint.position);
    if (section) {
      this.lastSectionIndex = section.index;
      this.hud.setSection(section.index, section.title);
    }
    this.hud.setTimer(this.run.time);
    this.accumulator = 0;
    this.lastTimestamp = performance.now();
    this.input.requestPointerLock();
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.cameraMode = 'play';
    this.input.releasePointerLock();
    this.menu.showPause(this.run.time);
    this.menu.applySettings(this.settings);
    this.hud.dim(true);
    this.audio.setPaused(true);
    this.audio.setWind(0);
    this.audio.setSliding(false);
    this.player.drainEvents();
  }

  private resumeRun(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.cameraMode = 'play';
    this.menu.hidePause();
    this.hud.dim(false);
    this.audio.setPaused(false);
    this.audio.setEnabled(this.settings.sound);
    this.input.requestPointerLock();
    this.lastTimestamp = performance.now();
    this.accumulator = 0;
  }

  private completeRun(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'complete';
    this.cameraMode = 'finish';
    this.run.finished = true;
    this.finishTime = 0;
    this.finishBlend = 0;
    this.finishCamStartPos.copy(this.fpCamera.camera.position);
    this.finishCamStartQuat.copy(this.fpCamera.camera.quaternion);
    this.input.releasePointerLock();
    this.audio.setWind(0);
    this.audio.setSliding(false);
    this.audio.finish();
    this.hud.hide();
    this.body.group.visible = false;
    this.fadeElement.classList.remove('on');

    const previousBest = this.bestTime;
    const newBest = previousBest === null || this.run.time < previousBest;
    if (newBest) {
      this.bestTime = this.run.time;
      saveBestTime(this.run.time);
      this.menu.setBest(this.bestTime);
    }

    this.menu.showFinish({
      time: this.run.time,
      best: this.bestTime ?? this.run.time,
      newBest,
      falls: this.run.falls,
      checkpoints: CHECKPOINT_TOTAL,
    });
  }

  private toMenu(): void {
    this.phase = 'menu';
    this.cameraMode = 'menu';
    this.input.releasePointerLock();
    this.menu.showMenu(this.bestTime);
    this.hud.hide();
    this.hud.resetHints();
    this.body.setVisible(false);
    this.audio.setPaused(true);
    this.audio.setWind(0);
    this.audio.setSliding(false);
    this.run = makeRunState(CHECKPOINT_TOTAL);
    this.player.reset(this.level.spawn, 0);
    this.level.resetCheckpoints();
    this.sectionSeen.clear();
    this.hintSeen.clear();
    this.fadeElement.classList.remove('on');
    this.menuTime = 0;
    this.accumulator = 0;
    this.lastTimestamp = performance.now();
  }

  /* ---------------------------------------------------------------- */
  /*  Route feedback                                                   */
  /* ---------------------------------------------------------------- */

  private checkCheckpoint(position: THREE.Vector3): void {
    const index = this.level.checkpointAt(position);
    if (index > this.run.checkpointIndex) {
      this.run.checkpointIndex = index;
      this.level.activateCheckpoint(index);
      this.hud.setCheckpoint(index, CHECKPOINT_TOTAL);
      this.hud.showCheckpointToast(index + 1, CHECKPOINT_TOTAL);
      this.audio.checkpoint();
    }
  }

  private checkSections(position: THREE.Vector3): void {
    for (const section of this.level.sections) {
      if (this.sectionSeen.has(section.index)) continue;
      if (
        position.x > section.minX &&
        position.x < section.maxX &&
        position.z > section.minZ &&
        position.z < section.maxZ
      ) {
        this.sectionSeen.add(section.index);
        this.triggerSection(section.index);
        break;
      }
    }
  }

  private triggerSection(index: number): void {
    const section = this.level.sections.find((s) => s.index === index);
    if (!section) return;
    this.lastSectionIndex = index;
    this.hud.setSection(index, section.title);
    this.hud.showSectionToast(index, section.title);
    if (!this.sectionSeen.has(index)) this.sectionSeen.add(index);
  }

  private checkHints(position: THREE.Vector3): void {
    for (const hint of this.level.hints) {
      if (this.hintSeen.has(hint.id)) continue;
      if (
        position.x > hint.minX &&
        position.x < hint.maxX &&
        position.z > hint.minZ &&
        position.z < hint.maxZ
      ) {
        this.hintSeen.add(hint.id);
        this.hud.showHint(hint.text, 3.8);
        break;
      }
    }
  }

  private updateHud(): void {
    this.hud.setTimer(this.run.time);
    this.hud.setSpeed(this.player.horizontalSpeed * 3.6);
    this.hud.setCheckpoint(this.run.checkpointIndex, CHECKPOINT_TOTAL);

    let prompt: string | null = null;
    let key = 'E';
    if (this.phase === 'playing') {
      if (this.player.isWallRunning) {
        prompt = 'WALL JUMP';
        key = 'SPACE';
      } else if (this.player.findVaultTarget()) {
        prompt = 'VAULT';
        key = 'E';
      }
    }
    const promptKey = prompt ? `${key}:${prompt}` : null;
    if (promptKey !== this.lastActionPrompt) {
      this.lastActionPrompt = promptKey;
      this.hud.setActionPrompt(prompt, key);
    }
  }
  private updateAudio(): void {
    const intensity = clamp(this.player.horizontalSpeed / PLAYER.sprintSpeed, 0, 1);
    this.audio.setWind(this.phase === 'playing' ? intensity * (this.player.grounded ? 0.65 : 1) : 0);
    this.audio.setSliding(this.player.isSliding && this.phase === 'playing');
  }

  /* ---------------------------------------------------------------- */
  /*  Cameras                                                          */
  /* ---------------------------------------------------------------- */

  private updateMenuCamera(dt: number): void {
    this.menuTime += dt;
    const camera = this.fpCamera.camera;
    const drift = Math.sin(this.menuTime * 0.05) * 2.2;
    camera.position.set(-22 + drift, 34.2 + Math.sin(this.menuTime * 0.1) * 0.2, 80);
    camera.lookAt(4, 30.8, 45);
    if (camera.fov !== 55) {
      camera.fov = 55;
      camera.updateProjectionMatrix();
    }
  }

  private updateFinishCamera(dt: number): void {
    this.finishTime += dt;
    this.finishBlend = Math.min(1, this.finishBlend + dt / 1.0);
    const angle = 0.25 + this.finishTime * 0.055;
    this.finishTargetPos.set(
      84 + Math.sin(angle) * 25,
      30.2 + Math.sin(this.finishTime * 0.3) * 0.3,
      -164 + Math.cos(angle) * 25,
    );
    this.lookDummy.position.copy(this.finishTargetPos);
    this.lookDummy.lookAt(this.finishLookAt);
    this.finishTargetQuat.copy(this.lookDummy.quaternion);

    const blend = smoothstep(this.finishBlend);
    const camera = this.fpCamera.camera;
    camera.position.lerpVectors(this.finishCamStartPos, this.finishTargetPos, blend);
    camera.quaternion.slerpQuaternions(this.finishCamStartQuat, this.finishTargetQuat, blend);
    const targetFov = 55;
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = camera.fov + (targetFov - camera.fov) * Math.min(1, dt * 4);
      camera.updateProjectionMatrix();
    }
  }

  private updateSun(): void {
    if (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'respawning') {
      this.shadowFocus.copy(this.player.position);
    } else if (this.phase === 'complete') {
      this.shadowFocus.copy(this.finishLookAt);
    } else {
      this.shadowFocus.set(0, 30, 56);
    }
    // Snap to a small grid to prevent shadow shimmer while moving.
    this.shadowFocus.x = Math.round(this.shadowFocus.x / 2) * 2;
    this.shadowFocus.z = Math.round(this.shadowFocus.z / 2) * 2;
    this.sun.position.copy(this.shadowFocus).add(this.sunOffset);
    this.sun.target.position.copy(this.shadowFocus);
    this.sun.target.updateMatrixWorld();
  }

  private handleResize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.testMode ? 1 : 1.75));
    this.renderer.setSize(width, height, false);
    this.fpCamera.setAspect(width / height);
  };

  /* ---------------------------------------------------------------- */
  /*  Test harness                                                     */
  /* ---------------------------------------------------------------- */

  private installTestApi(): void {
    const api: TestApi = {
      ready: true,
      version: 1,
      start: () => {
        if (this.phase !== 'playing') this.startRun();
      },
      restart: () => this.restartLevel(false),
      advance: (seconds: number) => {
        const steps = Math.min(1200, Math.max(1, Math.round(seconds / FIXED_DT)));
        for (let i = 0; i < steps; i++) {
          if (this.phase === 'playing' || this.phase === 'respawning') this.fixedUpdate(FIXED_DT);
          // Test time can cover many simulated frames at once; make key presses
          // one-shot like they are across real animation frames.
          this.input.clearPressedEdges();
        }
        this.processEvents();
        this.updateHud();
        if (this.phase === 'playing' || this.phase === 'respawning') {
          this.fpCamera.update(seconds, this.player, this.settings);
          this.body.update(seconds, this.player, this.settings.reducedMotion);
        }
        this.input.endFrame();
      },
      state: () => this.snapshot(),
      teleport: (x, y, z, yaw = this.player.yaw) => {
        this.player.reset(new THREE.Vector3(x, y, z), yaw);
        this.fpCamera.snap(this.player);
      },
      look: (yaw, pitch = 0) => {
        this.player.setLook(yaw, pitch);
      },
      setInput: (input) => {
        const mapping: [keyof TestInput, 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'crouch' | 'jump'][] = [
          ['forward', 'forward'],
          ['back', 'back'],
          ['left', 'left'],
          ['right', 'right'],
          ['sprint', 'sprint'],
          ['crouch', 'crouch'],
          ['jump', 'jump'],
        ];
        for (const [key, action] of mapping) {
          if (input[key] !== undefined) this.input.setVirtual(action, input[key] === true);
        }
      },
      press: (action) => {
        if (action === 'restart') {
          this.restartFromCheckpoint(false);
          return;
        }
        this.input.pressVirtual(action);
      },
      releaseAll: () => this.input.clearVirtual(),
      route: () => this.level.route,
      sections: () => this.level.sections,
      checkpoints: () =>
        this.level.checkpoints.map((checkpoint) => ({
          index: checkpoint.index,
          x: checkpoint.position.x,
          y: checkpoint.position.y,
          z: checkpoint.position.z,
          yaw: checkpoint.yaw,
          label: checkpoint.label,
        })),
      finishBox: () => ({
        minX: this.level.finish.min.x,
        maxX: this.level.finish.max.x,
        minY: this.level.finish.min.y,
        maxY: this.level.finish.max.y,
        minZ: this.level.finish.min.z,
        maxZ: this.level.finish.max.z,
      }),
      collisions: () => ({
        count: this.level.world.count,
        boxes: this.level.world.boxes.map((box) => ({
          minX: box.minX,
          minY: box.minY,
          minZ: box.minZ,
          maxX: box.maxX,
          maxY: box.maxY,
          maxZ: box.maxZ,
          tag: box.tag,
          canWallRun: box.canWallRun,
        })),
      }),
    };
    (window as WindowWithApi).__parkour = api;
  }

  private snapshot(): Record<string, unknown> {
    const player = this.player.snapshot();
    return {
      phase: this.phase,
      time: this.run.time,
      formattedTime: formatTime(this.run.time),
      falls: this.run.falls,
      checkpoint: this.run.checkpointIndex,
      finished: this.run.finished,
      best: this.bestTime,
      section: this.lastSectionIndex,
      player,
      hintVisible: document.getElementById('hud-hint')?.classList.contains('show') ?? false,
      camera: {
        x: this.fpCamera.camera.position.x,
        y: this.fpCamera.camera.position.y,
        z: this.fpCamera.camera.position.z,
        fov: this.fpCamera.camera.fov,
        mode: this.cameraMode,
      },
      render: {
        calls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        frames: this.frameCount,
        pixelRatio: this.renderer.getPixelRatio(),
      },
      audioReady: this.settings.sound,
      fadeActive: this.fallFadeActive,
      collisions: this.level.world.count,
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.input.dispose();
    window.removeEventListener('resize', this.handleResize);
    this.audio.dispose();
    this.renderer.dispose();
    this.skyTexture.dispose();
    this.envTexture.dispose();
  }
}
