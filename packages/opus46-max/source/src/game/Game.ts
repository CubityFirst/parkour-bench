import * as THREE from 'three';
import { GameState, GamePhase } from './GameState';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { ParkourSystem } from '../player/ParkourSystem';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { Checkpoints } from '../world/Checkpoints';
import { AudioManager } from '../audio/AudioManager';
import { Menu } from '../ui/Menu';
import { HUD } from '../ui/HUD';

const FIXED_DT = 1 / 60;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private fpCamera: FirstPersonCamera;
  private sunLight: THREE.DirectionalLight;

  private collision: CollisionWorld;
  private player: PlayerController;
  private checkpointSystem: Checkpoints;
  private audio: AudioManager;

  private state: GameState;
  private menu: Menu;
  private hud: HUD;

  private lastTime = 0;
  private accumulator = 0;
  private canvas: HTMLCanvasElement;

  constructor() {
    const app = document.getElementById('app')!;

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'game-canvas';
    app.appendChild(this.canvas);

    const overlay = document.createElement('div');
    overlay.id = 'overlay';
    app.appendChild(overlay);

    // ── Renderer ──
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    // ── Scene ──
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.FogExp2(0xc0d8e8, 0.0025);

    // ── Lights ──
    this.sunLight = new THREE.DirectionalLight(0xfff8e7, 1.6);
    this.sunLight.position.set(50, 80, 30);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -60;
    this.sunLight.shadow.camera.right = 60;
    this.sunLight.shadow.camera.top = 60;
    this.sunLight.shadow.camera.bottom = -60;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 200;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0xb97a56, 0.5);
    this.scene.add(hemiLight);

    // ── Camera ──
    this.fpCamera = new FirstPersonCamera(window.innerWidth / window.innerHeight);

    // ── World ──
    this.collision = new CollisionWorld();
    const level = new Level();
    const checkpointData = level.build(this.scene, this.collision);

    const city = new CityGenerator();
    city.generate(this.scene);

    // ── State ──
    this.state = new GameState();
    this.state.checkpoints = checkpointData;

    // ── Audio ──
    this.audio = new AudioManager();

    // ── Player ──
    const parkour = new ParkourSystem();
    this.player = new PlayerController(this.fpCamera, this.collision, parkour, this.audio);

    // ── Checkpoints ──
    this.checkpointSystem = new Checkpoints(
      this.collision,
      this.state,
      (id) => this.onCheckpoint(id),
      () => this.onFinish(),
      () => this.onKill(),
    );

    // ── UI ──
    this.menu = new Menu(overlay);
    this.hud = new HUD(overlay);

    this.menu.onStart = () => this.startGame();
    this.menu.onResume = () => this.resume();
    this.menu.onRestart = () => this.restart();
    this.menu.onBackToMenu = () => this.backToMenu();
    this.menu.onSensitivityChange = (v) => this.fpCamera.setSensitivity(v * 0.001);
    this.menu.onMotionChange = (r) => this.fpCamera.setReducedMotion(r);

    // ── Events ──
    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('keydown', (e) => this.onGlobalKey(e));
    this.canvas.addEventListener('click', () => this.onCanvasClick());
    document.addEventListener('pointerlockchange', () => this.onPointerLockChange());

    // ── Position camera for menu ──
    this.fpCamera.camera.position.set(0, 6, -5);
    this.fpCamera.camera.lookAt(0, 2, 30);
    this.updateShadowCamera(new THREE.Vector3(0, 0, 20));

    this.menu.showMain();

    // ── Start loop ──
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  // ════════ GAME LOOP ════════

  private gameLoop(currentTime: number) {
    requestAnimationFrame((t) => this.gameLoop(t));

    const rawDt = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;
    if (rawDt > 0.15 || rawDt <= 0) return;

    if (this.state.phase === GamePhase.PLAYING) {
      this.accumulator += rawDt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 5) {
        this.fixedUpdate(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
      }
      if (steps >= 5) this.accumulator = 0;

      this.state.time += rawDt;
      this.hud.updateTimer(this.state.formatTime(this.state.time));
      this.hud.updateSpeedEffect(this.player.getSpeed());

      this.updateShadowCamera(this.player.physics.position);

      const hint = this.checkpointSystem.getHint(
        this.player.physics.position,
        this.player.physics.HALF_WIDTH,
        this.player.physics.currentHeight,
      );
      if (hint) this.hud.showHint(hint);
      else this.hud.hideHint();
    }

    if (this.state.phase === GamePhase.MENU) {
      this.updateMenuCamera(currentTime);
    }

    this.renderer.render(this.scene, this.fpCamera.camera);
  }

  private fixedUpdate(dt: number) {
    this.player.update(dt);
    this.checkpointSystem.update(
      this.player.physics.position,
      this.player.physics.HALF_WIDTH,
      this.player.physics.currentHeight,
    );
  }

  private updateMenuCamera(time: number) {
    const t = time * 0.00008;
    const r = 20;
    this.fpCamera.camera.position.set(
      Math.sin(t) * r,
      7 + Math.sin(t * 1.3) * 1.5,
      Math.cos(t) * r + 20,
    );
    this.fpCamera.camera.lookAt(0, 1, 30);
  }

  private updateShadowCamera(target: THREE.Vector3) {
    this.sunLight.position.set(target.x + 40, target.y + 70, target.z + 25);
    this.sunLight.target.position.copy(target);
    this.sunLight.target.updateMatrixWorld();
  }

  // ════════ STATE MANAGEMENT ════════

  private startGame() {
    this.menu.hideAll();
    this.hud.show();
    this.state.reset();
    this.checkpointSystem.reset();

    const spawn = this.state.getCurrentSpawn();
    this.player.respawn(spawn);
    this.player.setupInput();

    this.audio.init();
    this.audio.resume();

    this.requestPointerLock();
  }

  private pause() {
    this.state.phase = GamePhase.PAUSED;
    this.releasePointerLock();
    this.menu.showPause();
  }

  private resume() {
    this.menu.hidePause();
    this.state.phase = GamePhase.PLAYING;
    this.requestPointerLock();
    this.audio.resume();
  }

  private restart() {
    this.menu.hideAll();
    this.hud.show();
    this.state.reset();
    this.checkpointSystem.reset();

    const spawn = this.state.getCurrentSpawn();
    this.player.respawn(spawn);
    this.state.phase = GamePhase.PLAYING;

    this.requestPointerLock();
    this.audio.resume();
  }

  private backToMenu() {
    this.menu.hideAll();
    this.hud.hide();
    this.player.teardownInput();
    this.state.phase = GamePhase.MENU;
    this.releasePointerLock();
    this.menu.showMain();
  }

  private respawnAtCheckpoint() {
    const spawn = this.state.getCurrentSpawn();
    this.player.respawn(spawn);
  }

  // ════════ EVENTS ════════

  private onCheckpoint(id: number) {
    this.hud.showCheckpoint();
    this.audio.playCheckpoint();
  }

  private onFinish() {
    this.state.finish();
    this.releasePointerLock();
    this.hud.hide();

    const time = this.state.formatTime(this.state.time);
    const best = this.state.bestTime !== null ? this.state.formatTime(this.state.bestTime) : null;
    const isNew = this.state.bestTime === this.state.time;
    this.menu.showFinish(time, best, isNew);
    this.audio.playFinish();
  }

  private onKill() {
    this.respawnAtCheckpoint();
  }

  private onGlobalKey(e: KeyboardEvent) {
    if (e.code === 'Escape') {
      if (this.state.phase === GamePhase.PLAYING) {
        this.pause();
      } else if (this.state.phase === GamePhase.PAUSED) {
        this.resume();
      }
    }
    if (e.code === 'KeyR' && this.state.phase === GamePhase.PLAYING) {
      this.respawnAtCheckpoint();
    }
  }

  private onCanvasClick() {
    if (this.state.phase === GamePhase.PLAYING && !this.isLocked()) {
      this.requestPointerLock();
    }
  }

  private onPointerLockChange() {
    if (!document.pointerLockElement && this.state.phase === GamePhase.PLAYING) {
      this.pause();
    }
  }

  private onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.fpCamera.resize(w / h);
  }

  // ════════ POINTER LOCK ════════

  private requestPointerLock() {
    this.canvas.requestPointerLock();
  }

  private releasePointerLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private isLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }
}
