import * as THREE from 'three';
import { GameState } from './GameState';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private state: GameState;
  private fpCamera: FirstPersonCamera;
  private player: PlayerController;
  private level: Level;
  private audio: AudioManager;
  private hud: HUD;
  private menu: Menu;
  private clock = new THREE.Clock(false);
  private fixedTimeAccumulator = 0;
  private readonly FIXED_DT = 1 / 60;
  private pointerLocked = false;
  private hintsShown = new Set<number>();

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.scene = new THREE.Scene();
    this.state = new GameState();
    this.fpCamera = new FirstPersonCamera(canvas);
    this.audio = new AudioManager();
    this.level = new Level();
    this.hud = new HUD();
    this.menu = new Menu();

    this.player = new PlayerController(this.fpCamera, this.level.collisionWorld, this.audio);

    this.setupScene();
    this.setupInput(canvas);
    this.setupMenuCallbacks();

    this.menu.showMenu();
    this.loop();
  }

  private setupScene() {
    // Sky
    this.scene.background = new THREE.Color(0x87CEEB);
    this.scene.fog = new THREE.Fog(0x87CEEB, 100, 350);

    // Lights
    const sun = new THREE.DirectionalLight(0xffffff, 2.5);
    sun.position.set(50, 80, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -60;
    sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -60;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 200;
    sun.shadow.bias = -0.001;
    this.scene.add(sun);

    const hemi = new THREE.HemisphereLight(0x87CEEB, 0xd0c8b0, 0.6);
    this.scene.add(hemi);

    const ambient = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(ambient);

    // Build level
    this.level.build(this.scene);

    // Background city
    const city = new CityGenerator();
    city.generate(this.scene);
  }

  private setupInput(canvas: HTMLCanvasElement) {
    canvas.addEventListener('click', () => {
      if (this.state.phase === 'playing') {
        canvas.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
      if (!this.pointerLocked && this.state.phase === 'playing') {
        this.pause();
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (this.pointerLocked && this.state.phase === 'playing') {
        this.fpCamera.handleMouseMove(e.movementX, e.movementY, this.state.mouseSensitivity);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state.phase === 'playing') {
          this.pause();
        } else if (this.state.phase === 'paused') {
          this.resume();
        }
      }
      if (e.code === 'KeyR' && this.state.phase === 'playing') {
        this.respawnAtCheckpoint();
      }
    });
  }

  private setupMenuCallbacks() {
    this.menu.onStart = () => this.startGame();
    this.menu.onResume = () => this.resume();
    this.menu.onRestart = () => this.startGame();
    this.menu.onQuit = () => this.quitToMenu();
    this.menu.onSensitivityChange = (val) => { this.state.mouseSensitivity = val; };
    this.menu.onMotionChange = (val) => {
      this.state.cameraMotion = val;
      this.fpCamera.cameraMotionScale = val;
    };
  }

  private startGame() {
    this.state.phase = 'playing';
    this.state.resetRun();
    this.hintsShown.clear();
    this.menu.hideAll();
    this.hud.show();
    this.clock.start();
    this.player.reset(this.level.startPosition);
    this.audio.init();

    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    canvas.requestPointerLock();

    this.showContextHint(0);
  }

  private pause() {
    this.state.phase = 'paused';
    this.clock.stop();
    document.exitPointerLock();
    this.menu.showPause();
  }

  private resume() {
    this.state.phase = 'playing';
    this.menu.hidePause();
    this.clock.start();
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    canvas.requestPointerLock();
  }

  private quitToMenu() {
    this.state.phase = 'menu';
    this.clock.stop();
    document.exitPointerLock();
    this.hud.hide();
    this.menu.showMenu();
  }

  private respawnAtCheckpoint() {
    const pos = this.level.checkpoints.getSpawnPosition(this.state.currentCheckpoint);
    this.player.reset(pos);
  }

  private showContextHint(checkpoint: number) {
    if (this.hintsShown.has(checkpoint)) return;
    this.hintsShown.add(checkpoint);
    const hints: Record<number, string> = {
      0: 'WASD to move · SHIFT to sprint · SPACE to jump',
      1: 'Sprint and jump across rooftops',
      2: 'CTRL to slide under obstacles',
      3: 'Wall run: sprint + jump near a red-striped wall',
      4: 'Combine moves: vault (E), wall run, slide',
      5: 'Sprint to the finish!',
    };
    if (hints[checkpoint]) this.hud.showHint(hints[checkpoint], 4000);
  }

  private finishLevel() {
    this.state.phase = 'finished';
    this.state.saveBest(this.state.timer);
    this.clock.stop();
    document.exitPointerLock();
    this.hud.hide();
    this.menu.showFinish(this.state.timer, this.state.bestTime);
    this.audio.finish();
  }

  private loop = () => {
    requestAnimationFrame(this.loop);

    if (this.state.phase === 'playing') {
      const rawDt = this.clock.getDelta();
      this.state.timer += rawDt;

      this.fixedTimeAccumulator += rawDt;
      let steps = 0;
      while (this.fixedTimeAccumulator >= this.FIXED_DT && steps < 4) {
        const result = this.player.update(this.FIXED_DT);
        if (result === 'fell') {
          this.respawnAtCheckpoint();
          this.fixedTimeAccumulator = 0;
          break;
        }
        this.fixedTimeAccumulator -= this.FIXED_DT;
        steps++;
      }
      if (this.fixedTimeAccumulator > this.FIXED_DT * 4) {
        this.fixedTimeAccumulator = 0;
      }

      // Checkpoints
      const reached = this.level.checkpoints.checkReached(this.player.position, this.state.currentCheckpoint);
      if (reached !== null) {
        this.state.currentCheckpoint = reached;
        this.hud.showCheckpoint(reached);
        this.audio.checkpoint();
        this.showContextHint(reached);
      }

      // Finish
      if (this.level.checkpoints.checkFinish(this.player.position)) {
        this.finishLevel();
      }

      // HUD updates
      this.hud.updateTimer(this.state.timer);
      this.hud.updateSpeed(this.player.getSpeed(), 14);

      // Animate checkpoints
      this.level.checkpoints.update(this.clock.elapsedTime);
    }

    this.renderer.render(this.scene, this.fpCamera.camera);
  };
}
