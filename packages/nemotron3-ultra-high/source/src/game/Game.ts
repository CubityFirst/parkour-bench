import * as THREE from 'three';
import { gameState, GameStateType } from './GameState';
import { PlayerController } from '../player/PlayerController';
import { Level } from '../world/Level';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import { CollisionWorld } from '../world/CollisionWorld';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private player: PlayerController;
  private level: Level;
  private hud: HUD;
  private menu: Menu;
  private audio: AudioManager;
  private collisionWorld: CollisionWorld;
  private animationId: number | null = null;
  private lastTime: number = 0;
  private fixedTimeAccumulator: number = 0;
  private readonly fixedTimeStep: number = 1 / 60;
  private readonly maxSubSteps: number = 5;
  private isPointerLocked: boolean = false;

  constructor() {
    this.renderer = this.createRenderer();
    this.scene = new THREE.Scene();
    this.camera = this.createCamera();
    this.collisionWorld = new CollisionWorld();
    this.level = new Level(this.scene, this.collisionWorld);
    this.player = new PlayerController(this.camera, this.collisionWorld, this.level);
    this.audio = new AudioManager();
    this.hud = new HUD(this.player);
    this.menu = new Menu(this);

    this.setupScene();
    this.setupEventListeners();
    this.loadBestTime();
  }

  private createRenderer(): THREE.WebGLRenderer {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x87CEEB, 1); // Blue sky fallback
    return renderer;
  }

  private createCamera(): THREE.PerspectiveCamera {
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 1.7, 0);
    return camera;
  }

  private setupScene(): void {
    const container = document.getElementById('game-container');
    if (container) {
      container.appendChild(this.renderer.domElement);
    }

    // Sky
    this.setupSky();

    // Fog
    this.scene.fog = new THREE.Fog(0x87CEEB, 100, 800);

    // Lights
    this.setupLights();

    // Level builds itself
    this.level.build();
  }

  private setupSky(): void {
    // Sky dome
    const skyGeometry = new THREE.SphereGeometry(1000, 32, 16);
    skyGeometry.scale(-1, 1, 1);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0x87CEEB,
      side: THREE.BackSide,
      depthWrite: false
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    this.scene.add(sky);

    // Sun
    const sunGeometry = new THREE.SphereGeometry(30, 16, 16);
    const sunMaterial = new THREE.MeshBasicMaterial({
      color: 0xFFF8E7,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.set(-300, 400, -200);
    this.scene.add(sun);
  }

  private setupLights(): void {
    // Sun light
    const sunLight = new THREE.DirectionalLight(0xFFF8E7, 2.5);
    sunLight.position.set(-100, 300, -50);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 500;
    sunLight.shadow.camera.left = -200;
    sunLight.shadow.camera.right = 200;
    sunLight.shadow.camera.top = 200;
    sunLight.shadow.camera.bottom = -200;
    sunLight.shadow.bias = -0.001;
    sunLight.shadow.normalBias = 0.02;
    this.scene.add(sunLight);

    // Ambient light
    const ambientLight = new THREE.HemisphereLight(0x87CEEB, 0xE8F4FD, 0.8);
    this.scene.add(ambientLight);

    // Fill light
    const fillLight = new THREE.DirectionalLight(0xB0D4E8, 0.5);
    fillLight.position.set(100, 100, 100);
    this.scene.add(fillLight);
  }

  private setupEventListeners(): void {
    window.addEventListener('resize', () => this.onResize());

    gameState.on('statechange', (state: GameStateType) => {
      if (state === GameStateType.PLAYING) {
        this.requestPointerLock();
      } else if (state === GameStateType.PAUSED || state === GameStateType.MENU) {
        this.exitPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
      if (!this.isPointerLocked && gameState.getState() === GameStateType.PLAYING) {
        gameState.pause();
      }
    });
  }

  private requestPointerLock(): void {
    this.renderer.domElement.requestPointerLock?.();
  }

  private exitPointerLock(): void {
    document.exitPointerLock?.();
  }

  private onResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.hud.onResize();
    this.menu.onResize();
  }

  private loadBestTime(): void {
    gameState.loadBestTime();
  }

  public start(): void {
    if (this.animationId === null) {
      this.lastTime = performance.now();
      this.animate();
    }
  }

  private animate(): void {
    this.animationId = requestAnimationFrame(() => this.animate());

    const now = performance.now();
    const delta = (now - this.lastTime) / 1000;
    this.lastTime = now;

    if (gameState.getState() === GameStateType.PLAYING) {
      this.fixedTimeAccumulator += delta;
      let subSteps = 0;
      while (this.fixedTimeAccumulator >= this.fixedTimeStep && subSteps < this.maxSubSteps) {
        this.fixedUpdate(this.fixedTimeStep);
        this.fixedTimeAccumulator -= this.fixedTimeStep;
        subSteps++;
      }
      if (subSteps === this.maxSubSteps) {
        this.fixedTimeAccumulator = 0;
      }

      this.update(delta);
      gameState.updateTime();
    }

    this.render();
  }

  private fixedUpdate(dt: number): void {
    this.player.fixedUpdate(dt);
    this.level.fixedUpdate(dt);
  }

  private update(dt: number): void {
    this.player.update(dt);
    this.level.update(dt);
    this.hud.update(dt);
    this.audio.update(dt, this.player.getVelocity());
  }

  private render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public restart(): void {
    this.player.reset();
    this.level.reset();
    gameState.startGame();
    this.requestPointerLock();
  }

  public getPlayer(): PlayerController {
    return this.player;
  }

  public getLevel(): Level {
    return this.level;
  }

  public getAudio(): AudioManager {
    return this.audio;
  }

  public getHUD(): HUD {
    return this.hud;
  }

  public getMenu(): Menu {
    return this.menu;
  }

  public dispose(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.renderer.dispose();
    this.scene.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}