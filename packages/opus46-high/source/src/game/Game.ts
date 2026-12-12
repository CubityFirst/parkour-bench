import * as THREE from 'three';
import { GameState } from './GameState';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import type { MotionLevel } from '../player/FirstPersonCamera';

const FIXED_DT = 1 / 60;
const MAX_FRAME_TIME = 0.1;

export class Game {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private state = GameState.MENU;
  private player!: PlayerController;
  private fpCamera!: FirstPersonCamera;
  private collisionWorld!: CollisionWorld;
  private level!: Level;
  private audio!: AudioManager;
  private hud!: HUD;
  private menu!: Menu;
  private runTimer = 0;
  private accumulator = 0;
  private bestTime: number | null = null;
  private hintShown = new Set<string>();
  private dirLight!: THREE.DirectionalLight;

  init(): void {
    this.initRenderer();
    this.initScene();
    this.initWorld();
    this.initPlayer();
    this.initUI();
    this.initInput();

    this.loadBestTime();
    this.animate(0);
  }

  private initRenderer(): void {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  private initScene(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.FogExp2(0x9dc8e8, 0.0025);

    this.dirLight = new THREE.DirectionalLight(0xfff8e7, 2.5);
    this.dirLight.position.set(60, 100, 40);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 0.5;
    this.dirLight.shadow.camera.far = 250;
    this.dirLight.shadow.camera.left = -60;
    this.dirLight.shadow.camera.right = 60;
    this.dirLight.shadow.camera.top = 60;
    this.dirLight.shadow.camera.bottom = -60;
    this.dirLight.shadow.bias = -0.001;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    const hemi = new THREE.HemisphereLight(0x87ceeb, 0x556655, 0.7);
    this.scene.add(hemi);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  }

  private initWorld(): void {
    this.collisionWorld = new CollisionWorld();
    this.level = new Level(this.scene, this.collisionWorld);
    this.level.build();

    const city = new CityGenerator();
    city.generate(this.scene);
  }

  private initPlayer(): void {
    this.player = new PlayerController();
    this.fpCamera = new FirstPersonCamera(this.camera);
    this.audio = new AudioManager();

    this.player.setStart(
      this.level.startPosition.x,
      this.level.startPosition.y,
      this.level.startPosition.z,
      this.level.startYaw
    );
  }

  private initUI(): void {
    this.hud = new HUD();
    this.menu = new Menu();

    this.menu.bind({
      onStart: () => this.startGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartGame(),
      onQuit: () => this.quitToMenu(),
      onSensitivityChange: (v) => {
        this.player.sensitivity = v * 0.0004;
      },
      onMotionChange: (v) => {
        this.fpCamera.motionLevel = v as MotionLevel;
      },
    });
  }

  private initInput(): void {
    document.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      if (e.code === 'Escape') {
        if (this.state === GameState.PLAYING) {
          this.pauseGame();
        } else if (this.state === GameState.PAUSED) {
          this.resumeGame();
        }
        return;
      }

      if (e.code === 'KeyR' && this.state === GameState.PLAYING) {
        this.player.respawn();
        return;
      }

      this.player.onKeyDown(e.code);
    });

    document.addEventListener('keyup', (e) => {
      this.player.onKeyUp(e.code);
    });

    document.addEventListener('mousemove', (e) => {
      if (this.state !== GameState.PLAYING) return;
      if (!document.pointerLockElement) return;
      this.player.onMouseMove(e.movementX, e.movementY);
    });

    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state === GameState.PLAYING) {
        this.pauseGame();
      }
    });
  }

  private startGame(): void {
    this.state = GameState.PLAYING;
    this.runTimer = 0;
    this.accumulator = 0;
    this.hintShown.clear();
    this.level.checkpoints.reset();
    this.player.setStart(
      this.level.startPosition.x,
      this.level.startPosition.y,
      this.level.startPosition.z,
      this.level.startYaw
    );
    this.fpCamera.reset();
    this.menu.hideAll();
    this.hud.show();
    this.audio.init();

    const canvas = this.renderer.domElement;
    canvas.requestPointerLock();
  }

  private pauseGame(): void {
    this.state = GameState.PAUSED;
    this.menu.showPause();
    document.exitPointerLock();
  }

  private resumeGame(): void {
    this.state = GameState.PLAYING;
    this.menu.hideAll();
    this.renderer.domElement.requestPointerLock();
    this.audio.resume();
  }

  private restartGame(): void {
    this.startGame();
  }

  private quitToMenu(): void {
    this.state = GameState.MENU;
    this.hud.hide();
    this.menu.showMenu();
    document.exitPointerLock();
  }

  private finishGame(): void {
    this.state = GameState.FINISHED;
    document.exitPointerLock();

    let prevBest: number | null = null;
    if (this.bestTime !== null && this.bestTime < this.runTimer) {
      prevBest = this.bestTime;
    } else if (this.bestTime !== null) {
      prevBest = null;
    }

    if (this.bestTime === null || this.runTimer < this.bestTime) {
      this.bestTime = this.runTimer;
      this.saveBestTime();
    }

    this.hud.hide();
    this.menu.showFinish(this.runTimer, prevBest);
    this.audio.playFinish();
  }

  private loadBestTime(): void {
    const stored = localStorage.getItem('rooftop-flow-best');
    if (stored) this.bestTime = parseFloat(stored);
  }

  private saveBestTime(): void {
    if (this.bestTime !== null) {
      localStorage.setItem('rooftop-flow-best', this.bestTime.toString());
    }
  }

  private showContextHints(): void {
    const z = this.player.position.z;

    const hints: Array<{ key: string; z: number; text: string }> = [
      { key: 'move', z: 8, text: 'WASD TO MOVE  —  SHIFT TO SPRINT' },
      { key: 'jump', z: 25, text: 'SPACE TO JUMP  —  E TO VAULT' },
      { key: 'slide', z: 115, text: 'CTRL TO SLIDE UNDER OBSTACLES' },
      { key: 'wallrun', z: 168, text: 'SPRINT AND JUMP NEAR WALLS TO WALL RUN' },
    ];

    for (const hint of hints) {
      if (!this.hintShown.has(hint.key) && z > hint.z - 3 && z < hint.z + 5) {
        this.hintShown.add(hint.key);
        this.hud.showHint(hint.text, 4000);
      }
    }
  }

  private updateShadowCamera(): void {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    this.dirLight.position.set(px + 60, 100, pz + 40);
    this.dirLight.target.position.set(px, 20, pz);
    this.dirLight.target.updateMatrixWorld();
  }

  private lastTime = 0;

  private animate = (time: number): void => {
    requestAnimationFrame(this.animate);

    const dt = Math.min((time - this.lastTime) / 1000, MAX_FRAME_TIME);
    this.lastTime = time;

    if (this.state === GameState.PLAYING) {
      this.accumulator += dt;

      while (this.accumulator >= FIXED_DT) {
        this.player.fixedUpdate(FIXED_DT, this.collisionWorld, this.runTimer, this.audio);
        this.accumulator -= FIXED_DT;
      }

      this.runTimer += dt;

      if (!this.player.alive) {
        this.player.respawn();
      }

      if (this.level.checkpoints.check(this.player.position)) {
        const cp = this.level.checkpoints.getCurrent();
        this.player.setCheckpoint(cp.position.x, cp.position.y, cp.position.z, cp.yaw);
        this.hud.showCheckpoint();
        this.audio.playCheckpoint();
      }

      if (this.player.position.z > this.level.finishZ) {
        this.finishGame();
      }

      this.hud.updateTimer(this.runTimer);
      this.hud.setSpeed(this.player.horizontalSpeed / 12);
      this.showContextHints();

      this.audio.setWindIntensity(this.player.horizontalSpeed, 12);
    }

    this.fpCamera.update({
      position: this.player.position,
      yaw: this.player.yaw,
      pitch: this.player.pitch,
      horizontalSpeed: this.player.horizontalSpeed,
      grounded: this.player.grounded,
      sprinting: this.player.sprinting,
      sliding: this.player.sliding,
      wallRunning: this.player.wallRunning,
      wallRunSide: this.player.wallRunSide,
      vaulting: this.player.vaulting,
      mantling: this.player.mantling,
      eyeHeight: this.player.eyeHeight,
      strafeInput: this.player.strafeInput,
      justLanded: this.player.justLanded,
      landingSpeed: this.player.landingSpeed,
    }, dt);

    this.updateShadowCamera();
    this.renderer.render(this.scene, this.camera);
  };
}
