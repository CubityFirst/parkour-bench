import * as THREE from 'three';
import { AppScreen, Settings, loadSettings, saveSettings, loadBestTime, saveBestTime } from './GameState';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { PlayerController } from '../player/PlayerController';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

const FIXED_DT = 1 / 120;
const MAX_FRAME_DT = 0.1;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private clock = new THREE.Clock();
  private accumulator = 0;

  private settings: Settings = loadSettings();
  private audio = new AudioManager();
  private level: Level;
  private controller: PlayerController;

  private hud: HUD;
  private menu: Menu;

  private screen: AppScreen = AppScreen.Menu;
  private runTime = 0;
  private bestTime: number | null = loadBestTime();
  private pointerLocked = false;

  private keys = new Set<string>();

  constructor(private canvas: HTMLCanvasElement, private root: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.setupSceneBasics();

    this.level = new Level();
    this.scene.add(this.level.group);

    const city = new CityGenerator(95);
    this.scene.add(city.group);

    this.controller = new PlayerController(window.innerWidth / window.innerHeight, this.audio, this.settings);
    this.controller.events.onCheckpoint = (box) => {
      if (this.level.checkpoints.activate(box.index ?? 0)) {
        this.hud.showCheckpointToast(`Checkpoint ${box.index}`);
        this.audio.checkpoint();
      }
    };
    this.controller.events.onFinish = () => this.finishRun();
    this.controller.events.onRespawn = () => this.respawn();

    this.controller.spawn(this.level.startPosition, this.level.startYaw);

    this.hud = new HUD(this.root);
    this.hud.setVisible(false);

    this.menu = new Menu(this.root, this.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartLevel(),
      onQuitToMenu: () => this.quitToMenu(),
      onSettingsChanged: (s) => saveSettings(s),
    });

    this.setupInput();
    this.setupResize();
  }

  private setupSceneBasics() {
    this.scene.background = new THREE.Color(0x8fcdf0);
    this.scene.fog = new THREE.Fog(0xbfe3fb, 55, 220);

    const hemi = new THREE.HemisphereLight(0xdcefff, 0x8d8f92, 0.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(40, 70, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 220;
    sun.shadow.camera.left = -90;
    sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 120;
    sun.shadow.camera.bottom = -40;
    sun.shadow.bias = -0.0015;
    this.scene.add(sun);
    this.scene.add(sun.target);
    sun.target.position.set(0, 0, 90);

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(400, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0x8fcdf0, side: THREE.BackSide, fog: false })
    );
    this.scene.add(sky);
  }

  private setupInput() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (!this.pointerLocked && this.screen === AppScreen.Playing) {
        this.pauseGame();
      }
    });

    this.canvas.addEventListener('click', () => {
      if (this.screen === AppScreen.Playing) this.canvas.requestPointerLock();
    });
  }

  private setupResize() {
    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.controller.camera.setAspect(window.innerWidth / window.innerHeight);
    });
  }

  private onKeyDown(e: KeyboardEvent) {
    if (e.repeat) return;
    const code = e.code;
    this.keys.add(code);

    if (code === 'Escape') {
      if (this.screen === AppScreen.Playing) this.pauseGame();
      else if (this.screen === AppScreen.Paused) this.resumeGame();
      return;
    }

    if (this.screen !== AppScreen.Playing) return;

    if (code === 'Space') this.controller.requestJump();
    if (code === 'KeyE') this.controller.requestVault(this.level.world);
    if (code === 'KeyR') this.respawn();
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') this.controller.setSlideHeld(true);
  }

  private onKeyUp(e: KeyboardEvent) {
    const code = e.code;
    this.keys.delete(code);
    if (code === 'Space') this.controller.releaseJump();
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') this.controller.setSlideHeld(false);
  }

  private onMouseMove(e: MouseEvent) {
    if (!this.pointerLocked || this.screen !== AppScreen.Playing) return;
    this.controller.camera.applyMouseLook(e.movementX, e.movementY, this.settings.mouseSensitivity);
  }

  private readInputAxes() {
    let forward = 0;
    let right = 0;
    if (this.keys.has('KeyW')) forward += 1;
    if (this.keys.has('KeyS')) forward -= 1;
    if (this.keys.has('KeyD')) right += 1;
    if (this.keys.has('KeyA')) right -= 1;
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this.controller.setInput(forward, right, sprint);
  }

  // ---------------------------------------------------------------------
  // Screen transitions
  // ---------------------------------------------------------------------

  private startGame() {
    this.audio.unlock();
    this.restartLevel();
    this.screen = AppScreen.Playing;
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.canvas.requestPointerLock();
  }

  private resumeGame() {
    this.screen = AppScreen.Playing;
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.canvas.requestPointerLock();
  }

  private pauseGame() {
    this.screen = AppScreen.Paused;
    this.menu.showPause();
    this.hud.setVisible(false);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private restartLevel() {
    this.level.checkpoints.reset();
    this.controller.resetToCheckpoint(this.level.startPosition, this.level.startYaw);
    this.runTime = 0;
    this.keys.clear();
  }

  private quitToMenu() {
    this.screen = AppScreen.Menu;
    this.menu.showMain();
    this.hud.setVisible(false);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private respawn() {
    const cp = this.level.checkpoints.current;
    this.controller.resetToCheckpoint(cp.position, cp.yaw);
  }

  private finishRun() {
    if (this.screen !== AppScreen.Playing) return;
    this.screen = AppScreen.Finished;
    this.audio.finish();
    const best = this.bestTime === null ? this.runTime : Math.min(this.bestTime, this.runTime);
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime;
      saveBestTime(this.runTime);
    }
    this.menu.showFinish(this.runTime, best);
    this.hud.setVisible(false);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  // ---------------------------------------------------------------------
  // Main loop
  // ---------------------------------------------------------------------

  start() {
    this.renderer.setAnimationLoop(() => this.frame());
  }

  private frame() {
    const frameDt = Math.min(this.clock.getDelta(), MAX_FRAME_DT);

    if (this.screen === AppScreen.Playing) {
      this.runTime += frameDt;
      this.readInputAxes();

      this.accumulator += frameDt;
      while (this.accumulator >= FIXED_DT) {
        this.controller.fixedUpdate(FIXED_DT, this.level.world);
        this.accumulator -= FIXED_DT;
      }
      this.controller.renderUpdate(frameDt);
      this.hud.updateTimer(this.runTime);
    }

    this.renderer.render(this.scene, this.controller.camera.camera);
  }
}
