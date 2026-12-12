import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel, LevelData } from '../world/Level';
import { Input } from '../player/Input';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu, Settings } from '../ui/Menu';

export class Game {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: FirstPersonCamera;
  world: CollisionWorld;
  level!: LevelData;
  input: Input;
  player!: PlayerController;
  hud: HUD;
  menu: Menu;
  audio: AudioManager;

  running = false;
  paused = false;
  completed = false;
  runTime = 0;
  lastCheckpoint = -1;

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    document.body.appendChild(this.renderer.domElement);
    this.renderer.domElement.tabIndex = 1;

    this.scene = new THREE.Scene();
    this.camera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.world = new CollisionWorld();

    this.audio = new AudioManager();
    this.input = new Input(this.renderer.domElement);

    this.hud = new HUD();
    this.menu = new Menu();

    this.wireMenu();

    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('pointerlockchange', () => {
      if (this.running && document.pointerLockElement !== this.renderer.domElement) {
        this.setPaused(true);
      }
    });

    this.level = buildLevel(this.scene, this.world);
    this.player = new PlayerController(this.world, this.input, this.audio);
    // Attach arms rig to camera
    this.camera.camera.add(this.player.armGroup);
    this.scene.add(this.camera.camera);

    this.applySettings(this.menu.settings);
    this.player.spawn(this.level.spawn, this.level.spawnYaw);

    this.loop();
  }

  private wireMenu() {
    this.menu.onStart = () => this.start();
    this.menu.onResume = () => this.setPaused(false);
    this.menu.onRestart = () => this.restartFromCheckpoint(true);
    this.menu.onQuit = () => this.quitToMenu();
    this.menu.onSettingsChange = (s) => this.applySettings(s);
  }

  applySettings(s: Settings) {
    this.input.sensitivity = s.sensitivity;
    this.player.cameraMotionScale = s.cameraMotion;
  }

  start() {
    this.audio.init();
    this.running = true;
    this.completed = false;
    this.runTime = 0;
    this.lastCheckpoint = -1;
    for (const cp of this.level.checkpoints) cp.activated = false;
    this.player.spawn(this.level.spawn, this.level.spawnYaw);
    this.hud.show(true);
    this.hud.showHint('WASD to move · SHIFT to sprint · SPACE to jump · CTRL to slide', 5000);
    this.menu.hide();
    this.menu.hideFinish();
    this.requestLock();
  }

  quitToMenu() {
    this.running = false;
    this.paused = false;
    this.completed = false;
    this.hud.show(false);
    this.menu.showPause(false);
    this.menu.hideFinish();
    this.menu.show();
    if (document.pointerLockElement) (document as any).exitPointerLock?.();
  }

  setPaused(on: boolean) {
    if (!this.running || this.completed) { this.menu.showPause(false); return; }
    this.paused = on;
    this.menu.showPause(on);
    if (!on) this.requestLock();
    else if (document.pointerLockElement) (document as any).exitPointerLock?.();
  }

  private requestLock() {
    const el = this.renderer.domElement as any;
    el.requestPointerLock?.();
  }

  restartFromCheckpoint(unpause = false) {
    if (unpause) this.setPaused(false);
    if (this.lastCheckpoint < 0) {
      this.player.spawn(this.level.spawn, this.level.spawnYaw);
    } else {
      const cp = this.level.checkpoints[this.lastCheckpoint];
      // Respawn slightly above the checkpoint pos, facing +Z
      this.player.spawn(cp.pos.clone().add(new THREE.Vector3(0, 0.05, 0)), Math.PI);
    }
  }

  private onResize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.camera.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.camera.updateProjectionMatrix();
  }

  // --- Main loop with fixed-timestep physics ---
  private clock = new THREE.Clock();
  private accumulator = 0;
  private readonly fixedDt = 1 / 120;

  private loop = () => {
    requestAnimationFrame(this.loop);
    const frameDt = Math.min(this.clock.getDelta(), 0.1);

    if (this.running && !this.paused && !this.completed) {
      this.accumulator += frameDt;
      let steps = 0;
      while (this.accumulator >= this.fixedDt && steps < 10) {
        this.tick(this.fixedDt);
        this.accumulator -= this.fixedDt;
        steps++;
      }
      this.runTime += frameDt;
      this.hud.setTimer(this.runTime);
      const spd = Math.hypot(this.player.vel.x, this.player.vel.z);
      this.hud.setSpeed(spd);
      this.audio.setWindIntensity(spd / this.player.maxSprint);
      if (this.player.state === 'ground' && spd > 1.5) {
        this.audio.footstep(this.clock.elapsedTime, spd / this.player.maxSprint);
      }
    }

    this.camera.update(this.player);
    this.renderer.render(this.scene, this.camera.camera);
  };

  private tick(dt: number) {
    this.player.update(dt);

    // Restart requested
    if (this.input.consumeRestart()) {
      this.restartFromCheckpoint();
      return;
    }

    // Fell off world
    if (this.player.pos.y < this.level.killY) {
      this.restartFromCheckpoint();
      return;
    }

    // Checkpoint pickup
    for (const cp of this.level.checkpoints) {
      if (cp.activated) continue;
      const dx = this.player.pos.x - cp.pos.x;
      const dz = this.player.pos.z - cp.pos.z;
      const dy = this.player.pos.y - cp.pos.y;
      if (dx * dx + dz * dz < cp.radius * cp.radius && Math.abs(dy) < 4) {
        cp.activated = true;
        this.lastCheckpoint = cp.index;
        this.audio.checkpoint();
        this.hud.showCheckpoint();
      }
    }

    // Finish
    const f = this.level.finish;
    const dx = this.player.pos.x - f.pos.x;
    const dz = this.player.pos.z - f.pos.z;
    const dy = this.player.pos.y - f.pos.y;
    if (dx * dx + dz * dz < f.radius * f.radius && Math.abs(dy) < 4) {
      this.completeLevel();
    }
  }

  private completeLevel() {
    if (this.completed) return;
    this.completed = true;
    this.audio.finish();
    this.hud.show(false);
    this.menu.showFinish(this.runTime);
    if (document.pointerLockElement) (document as any).exitPointerLock?.();
  }
}
