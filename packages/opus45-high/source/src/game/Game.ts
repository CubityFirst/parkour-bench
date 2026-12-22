import * as THREE from 'three';
import { PlayerController } from '../player/PlayerController';
import { Level } from '../world/Level';
import { CollisionWorld } from '../world/CollisionWorld';
import { CityGenerator } from '../world/CityGenerator';
import { AudioManager } from '../audio/AudioManager';

export class Game {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private player: PlayerController;
  private level: Level;
  private collisionWorld: CollisionWorld;
  private cityGenerator: CityGenerator;
  private audioManager: AudioManager;

  private running = false;
  private paused = false;
  private startTime = 0;
  private elapsedTime = 0;
  private pausedTime = 0;

  private clock = new THREE.Clock();
  private fixedTimeStep = 1 / 60;
  private accumulator = 0;

  onPause: () => void = () => {};
  onCheckpoint: () => void = () => {};
  onFinish: (time: number, bestTime: number) => void = () => {};

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 200, 800);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

    this.collisionWorld = new CollisionWorld();
    this.level = new Level(this.scene, this.collisionWorld);
    this.cityGenerator = new CityGenerator(this.scene);
    this.audioManager = new AudioManager();

    this.player = new PlayerController(
      this.camera,
      this.canvas,
      this.collisionWorld,
      this.audioManager
    );

    this.setupLighting();
    this.setupResizeHandler();
  }

  private setupLighting() {
    const ambient = new THREE.HemisphereLight(0x87ceeb, 0xffffff, 0.6);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfffaf0, 1.4);
    sun.position.set(100, 150, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 500;
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
  }

  private setupResizeHandler() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  init() {
    this.level.build();
    this.cityGenerator.generate();
    this.player.setSpawnPoint(this.level.getSpawnPoint());
    this.player.setCheckpoints(this.level.getCheckpoints());
    this.player.setFinishZone(this.level.getFinishZone());

    this.player.onCheckpoint = () => this.onCheckpoint();
    this.player.onFinish = () => this.handleFinish();

    this.animate();
  }

  start() {
    this.running = true;
    this.paused = false;
    this.startTime = performance.now();
    this.elapsedTime = 0;
    this.pausedTime = 0;
    this.player.spawn();
    this.player.lockPointer();
    this.clock.start();
  }

  resume() {
    this.paused = false;
    this.pausedTime += performance.now() - this.pauseStartTime;
    this.player.lockPointer();
    this.clock.start();
  }

  private pauseStartTime = 0;

  pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    this.pauseStartTime = performance.now();
    this.player.unlockPointer();
    this.clock.stop();
    this.onPause();
  }

  restart() {
    this.startTime = performance.now();
    this.elapsedTime = 0;
    this.pausedTime = 0;
    this.paused = false;
    this.running = true;
    this.player.spawn();
    this.player.lockPointer();
    this.clock.start();
  }

  stop() {
    this.running = false;
    this.paused = false;
    this.player.unlockPointer();
    this.player.spawn();
    this.clock.stop();
  }

  private handleFinish() {
    const time = this.getTime();
    const bestKey = 'skyline-sprint-best';
    let best = parseFloat(localStorage.getItem(bestKey) || '999999999');
    if (time < best) {
      best = time;
      localStorage.setItem(bestKey, time.toString());
    }
    this.running = false;
    this.player.unlockPointer();
    this.onFinish(time, best);
  }

  isRunning() {
    return this.running && !this.paused;
  }

  getTime() {
    if (!this.running) return this.elapsedTime;
    return performance.now() - this.startTime - this.pausedTime;
  }

  setSensitivity(value: number) {
    this.player.setSensitivity(value);
  }

  setReduceMotion(value: boolean) {
    this.player.setReduceMotion(value);
  }

  private animate = () => {
    requestAnimationFrame(this.animate);

    if (!this.running || this.paused) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const delta = Math.min(this.clock.getDelta(), 0.1);
    this.accumulator += delta;

    while (this.accumulator >= this.fixedTimeStep) {
      this.player.fixedUpdate(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
    }

    this.player.update(delta);
    this.renderer.render(this.scene, this.camera);
  };
}
