import * as THREE from 'three';
import { GamePhase, createInitialState, type GameState } from './GameState.js';
import { CollisionWorld } from '../world/CollisionWorld.js';
import { Level } from '../world/Level.js';
import { CityGenerator } from '../world/CityGenerator.js';
import { Checkpoints } from '../world/Checkpoints.js';
import { PlayerController } from '../player/PlayerController.js';
import { AudioManager } from '../audio/AudioManager.js';
import { HUD } from '../ui/HUD.js';
import { Menu } from '../ui/Menu.js';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private state: GameState;

  private world: CollisionWorld;
  private checkpoints: Checkpoints;
  private level: Level;
  private city: CityGenerator;
  private player: PlayerController;
  private audio: AudioManager;
  private hud: HUD;
  private menu: Menu;

  private rafId = 0;
  private lastTime = 0;
  private isPointerLocked = false;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.state = createInitialState();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0xc5dff0, 180, 600);

    this.buildLighting();

    // Systems
    this.world = new CollisionWorld();
    this.checkpoints = new Checkpoints();
    this.audio = new AudioManager();
    this.player = new PlayerController(this.world, this.audio);

    this.level = new Level(this.scene, this.world, this.checkpoints);
    this.city = new CityGenerator(this.scene);

    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot);

    // Build world
    this.level.build();
    this.city.build(0, 220);

    // Wire up events
    this.checkpoints.onCheckpoint = (cp) => {
      this.state.currentCheckpoint = cp.index;
      if (cp.name !== 'START') {
        this.hud.showCheckpoint(cp.name);
        this.audio.playCheckpoint();
      }
    };
    this.checkpoints.onFinish = () => this.onLevelFinished();

    this.menu.onStartGame = () => this.startGame();
    this.menu.onResume = () => this.resume();
    this.menu.onRestart = () => this.startGame();
    this.menu.onSettingsChange = (s) => {
      Object.assign(this.state.settings, s);
      this.menu.updateSettings(this.state.settings);
    };

    this.player.attachInputListeners(canvas);
    this.audio.init();
    this.audio.startWind();

    this.setupPointerLock(canvas);
    window.addEventListener('resize', () => this.onResize());

    // Set initial spawn
    this.player.respawn(new THREE.Vector3(0, 16, 5));
    this.player.fpCamera.yaw = 0;

    this.startLoop();
  }

  private buildLighting() {
    // Hemisphere sky/ground light
    const hemi = new THREE.HemisphereLight(0xb5d8f7, 0xc8c0a0, 0.6);
    this.scene.add(hemi);

    // Directional sun
    const sun = new THREE.DirectionalLight(0xfff5e0, 2.0);
    sun.position.set(60, 80, 40);
    sun.castShadow = true;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 500;
    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    // Fill light from opposite side
    const fill = new THREE.DirectionalLight(0xd0e8ff, 0.4);
    fill.position.set(-40, 30, -20);
    this.scene.add(fill);
  }

  private setupPointerLock(canvas: HTMLElement) {
    canvas.addEventListener('click', () => {
      if (this.state.phase === GamePhase.PLAYING) {
        canvas.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === canvas;
      if (!this.isPointerLocked && this.state.phase === GamePhase.PLAYING) {
        this.pause();
      }
    });
  }

  private startGame() {
    this.state.phase = GamePhase.PLAYING;
    this.state.startTime = performance.now();
    this.state.elapsedTime = 0;
    this.state.currentCheckpoint = 0;
    this.checkpoints.reset();
    const spawn = this.checkpoints.getCurrentSpawn();
    this.player.respawn(spawn);
    this.player.fpCamera.yaw = 0;
    this.player.fpCamera.pitch = 0;

    this.menu.hide();
    this.hud.show();
    this.hud.setHint('WASD to move · SPACE to jump · SHIFT to sprint · CTRL to slide');

    // Request pointer lock
    this.renderer.domElement.requestPointerLock().catch(() => {});

    setTimeout(() => this.hud.clearHint(), 5000);
  }

  private pause() {
    if (this.state.phase !== GamePhase.PLAYING) return;
    this.state.phase = GamePhase.PAUSED;
    this.menu.showPause();
    this.hud.hide();
  }

  private resume() {
    this.state.phase = GamePhase.PLAYING;
    this.menu.hide();
    this.hud.show();
    this.renderer.domElement.requestPointerLock().catch(() => {});
  }

  private onLevelFinished() {
    if (this.state.phase !== GamePhase.PLAYING) return;
    this.state.phase = GamePhase.FINISHED;
    const elapsed = this.state.elapsedTime;
    const isNewBest = this.state.bestTime === null || elapsed < this.state.bestTime;
    if (isNewBest) {
      this.state.bestTime = elapsed;
      localStorage.setItem('rooftopflow_best', String(elapsed));
    }
    this.audio.playFinish();
    this.hud.hide();
    this.menu.showFinish(elapsed, this.state.bestTime, isNewBest);
    document.exitPointerLock();
  }

  private onResize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.player.fpCamera.resize();
  }

  private startLoop() {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      this.rafId = requestAnimationFrame(loop);
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05); // cap to avoid spiral
      this.update(dt);
      this.render();
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private update(dt: number) {
    if (this.state.phase === GamePhase.PLAYING) {
      this.state.elapsedTime = (performance.now() - this.state.startTime) / 1000;
      this.hud.updateTimer(this.state.elapsedTime);

      this.player.update(dt, this.state.settings);

      // Check restart key
      if (this.player.isRestartPressed()) {
        const spawn = this.checkpoints.getCurrentSpawn();
        this.player.respawn(spawn);
      }

      // Fall death: respawn if too low
      if (this.player.physics.position.y < 8) {
        const spawn = this.checkpoints.getCurrentSpawn();
        this.player.respawn(spawn);
      }

      // Check checkpoints
      this.checkpoints.check(this.player.physics.position);

      // Escape to pause
    }
  }

  private render() {
    this.renderer.render(this.scene, this.player.fpCamera.camera);
  }

  handleEscape() {
    if (this.state.phase === GamePhase.PLAYING) {
      this.pause();
    } else if (this.state.phase === GamePhase.PAUSED) {
      this.resume();
    }
  }
}
