import * as THREE from 'three';
import { GameState } from './GameState';
import { CollisionWorld } from '../world/CollisionWorld';
import { Checkpoints } from '../world/Checkpoints';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { PlayerController } from '../player/PlayerController';
import { PHYSICS } from '../player/PlayerPhysics';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

const FIXED_DT = 1 / 120;
const MAX_SUBSTEPS = 8;
const FALL_RESPAWN_Y = -25;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private sunLight: THREE.DirectionalLight;
  private clock = new THREE.Clock();
  private accumulator = 0;

  private state = new GameState();
  private world = new CollisionWorld();
  private checkpoints = new Checkpoints();
  private level: Level;
  private player: PlayerController;
  private audio = new AudioManager();
  private hud: HUD;
  private menu: Menu;

  private canvas: HTMLCanvasElement;
  private pointerLocked = false;
  private runStartSpawn: { position: THREE.Vector3; yaw: number };

  constructor(private root: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.canvas = this.renderer.domElement;
    root.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fc6ec);
    this.scene.fog = new THREE.Fog(0xbfe0f5, 70, 420);

    const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x4a5560, 0.9);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff3df, 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.camera.left = -38;
    this.sunLight.shadow.camera.right = 38;
    this.sunLight.shadow.camera.top = 38;
    this.sunLight.shadow.camera.bottom = -38;
    this.sunLight.shadow.bias = -0.0015;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.scene.add(new CityGenerator().group);

    this.level = new Level(this.scene, this.world, this.checkpoints);
    this.runStartSpawn = { position: this.level.spawn.position.clone(), yaw: this.level.spawn.yaw };

    this.player = new PlayerController(
      this.world,
      this.audio,
      window.innerWidth / window.innerHeight,
      this.scene,
      this.level.spawn.position,
      this.level.spawn.yaw
    );

    this.hud = new HUD(root);
    this.menu = new Menu(root, this.state.settings);
    this.player.camera.sensitivity = this.state.settings.mouseSensitivity;
    this.player.camera.reduceMotion = this.state.settings.reduceCameraMotion;

    this.wireUi();
    this.wireInput();
    window.addEventListener('resize', this.onResize);

    this.renderer.setAnimationLoop(this.tick);
  }

  private wireUi() {
    this.menu.onStart = () => this.startRun();
    this.menu.onSettingsChange = (s) => {
      Object.assign(this.state.settings, s);
      this.state.saveSettings();
      if (s.mouseSensitivity !== undefined) this.player.camera.sensitivity = s.mouseSensitivity;
      if (s.reduceCameraMotion !== undefined) this.player.camera.reduceMotion = s.reduceCameraMotion;
    };

    this.hud.onResume = () => this.resume();
    this.hud.onRestart = () => this.restartRun();
    this.hud.onQuitToMenu = () => this.quitToMenu();
  }

  private wireInput() {
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (!this.pointerLocked && this.state.mode === 'playing') {
        this.pause();
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked || this.state.mode !== 'playing') return;
      this.player.handleMouseMove(e.movementX, e.movementY);
    });

    this.canvas.addEventListener('click', () => {
      if (this.state.mode === 'playing' && !this.pointerLocked) {
        this.canvas.requestPointerLock();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state.mode === 'playing') this.pause();
        else if (this.state.mode === 'paused') this.resume();
      } else if (e.code === 'KeyR' && this.state.mode === 'playing') {
        this.respawnAtCheckpoint();
      }
    });
  }

  private startRun() {
    this.audio.ensureStarted();
    this.state.reset();
    this.menu.hide();
    this.hud.show();
    this.hud.hideFinish();
    this.player.reset(this.runStartSpawn.position, this.runStartSpawn.yaw);
    this.state.mode = 'playing';
    this.clock.getDelta();
    this.canvas.requestPointerLock();
  }

  private restartRun() {
    this.state.reset();
    this.hud.hidePause();
    this.hud.hideFinish();
    this.player.reset(this.runStartSpawn.position, this.runStartSpawn.yaw);
    this.state.mode = 'playing';
    this.canvas.requestPointerLock();
  }

  private respawnAtCheckpoint() {
    const { pos, yaw } = this.checkpoints.respawnPointFor(
      this.state.checkpointIndex - 1,
      this.runStartSpawn.position,
      this.runStartSpawn.yaw
    );
    this.player.reset(pos, yaw);
  }

  private pause() {
    if (this.state.mode !== 'playing') return;
    this.state.mode = 'paused';
    this.hud.showPause();
    this.player.clearInput();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private resume() {
    if (this.state.mode !== 'paused') return;
    this.state.mode = 'playing';
    this.hud.hidePause();
    this.clock.getDelta();
    this.canvas.requestPointerLock();
  }

  private quitToMenu() {
    this.state.mode = 'menu';
    this.hud.hide();
    this.hud.hidePause();
    this.hud.hideFinish();
    this.menu.show();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private finishLevel() {
    this.state.mode = 'finished';
    const time = this.state.elapsedTime;
    const isNewBest = this.state.saveBestTimeIfBetter(time);
    this.hud.showFinish(time, this.state.bestTime, isNewBest);
    this.audio.playFinish();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private onResize = () => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.player.onResize(window.innerWidth / window.innerHeight);
  };

  private tick = () => {
    const frameDt = Math.min(this.clock.getDelta(), 0.1);

    if (this.state.mode === 'playing') {
      this.state.elapsedTime += frameDt;
      this.hud.setTimer(this.state.elapsedTime);
      this.hud.setSpeedReadout(this.player.physics.horizontalSpeed);

      this.accumulator += frameDt;
      let substeps = 0;
      while (this.accumulator >= FIXED_DT && substeps < MAX_SUBSTEPS) {
        this.player.fixedStep(FIXED_DT);
        this.accumulator -= FIXED_DT;
        substeps++;
        this.checkWorldEvents();
      }

      this.player.updateVisuals(frameDt);
      this.updateSun();
      this.hud.setVignette(this.player.physics.isSliding || this.player.physics.isWallRunning);
    }

    this.renderer.render(this.scene, this.player.camera.camera);
  };

  private checkWorldEvents() {
    const feet = this.player.physics.position;

    if (feet.y < FALL_RESPAWN_Y) {
      this.respawnAtCheckpoint();
      return;
    }

    const reached = this.checkpoints.checkReached(feet, this.state.checkpointIndex);
    if (reached >= 0) {
      this.state.checkpointIndex = reached + 1;
      this.hud.showCheckpointToast(this.checkpoints.list[reached].label);
      this.audio.playCheckpoint();
    }

    if (this.checkpoints.checkFinish(feet)) {
      this.finishLevel();
    }
  }

  private updateSun() {
    const p = this.player.physics.position;
    this.sunLight.position.set(p.x + 70, p.y + 120, p.z + 50);
    this.sunLight.target.position.set(p.x, p.y, p.z);
    this.sunLight.target.updateMatrixWorld();
  }
}
