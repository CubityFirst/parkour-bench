import * as THREE from 'three';
import { GameState } from './GameState';
import { PlayerController } from '../player/PlayerController';
import { Level } from '../world/Level';
import { CollisionWorld } from '../world/CollisionWorld';
import { CityGenerator } from '../world/CityGenerator';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

export class Game {
  renderer!: THREE.WebGLRenderer;
  scene!: THREE.Scene;
  camera!: THREE.PerspectiveCamera;
  state = new GameState();
  player!: PlayerController;
  level!: Level;
  collision!: CollisionWorld;
  city!: CityGenerator;
  hud!: HUD;
  menu!: Menu;
  audio!: AudioManager;
  clock = new THREE.Clock();

  init() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0xc8dff0, 200, 800);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1500);

    this.setupLighting();

    this.collision = new CollisionWorld();
    this.level = new Level(this.scene, this.collision);
    this.level.build();

    this.city = new CityGenerator(this.scene);
    this.city.generate();

    this.audio = new AudioManager();
    this.player = new PlayerController(this.camera, this.collision, this.level, this.state, this.audio);

    this.hud = new HUD(this.state);
    this.menu = new Menu(this.state, this);

    window.addEventListener('resize', () => this.onResize());

    this.loop();
  }

  setupLighting() {
    const hemi = new THREE.HemisphereLight(0x87ceeb, 0xf0f0f0, 0.6);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5e6, 1.8);
    sun.position.set(80, 120, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 400;
    sun.shadow.bias = -0.001;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xaaccff, 0.4);
    fill.position.set(-40, 60, -30);
    this.scene.add(fill);
  }

  startGame() {
    this.state.phase = 'playing';
    this.state.timer = 0;
    this.state.currentCheckpoint = 0;
    this.player.reset();
    this.hud.show();
    this.audio.init();
    const canvas = this.renderer.domElement;
    canvas.requestPointerLock();
  }

  resumeGame() {
    this.state.phase = 'playing';
    this.renderer.domElement.requestPointerLock();
  }

  quitToMenu() {
    this.state.phase = 'menu';
    this.hud.hide();
    document.exitPointerLock();
  }

  restartGame() {
    this.startGame();
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.state.phase === 'playing') {
      this.state.timer += dt;
      this.player.update(dt);
      this.hud.update();
    }

    this.renderer.render(this.scene, this.camera);
  }
}
