import * as THREE from 'three';
import { GameState } from './GameState';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel } from '../world/Level';
import { PlayerController } from '../player/PlayerController';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private state: GameState;
  private world: CollisionWorld;
  private player: PlayerController;
  private audio: AudioManager;
  private hud: HUD;
  private menu: Menu;
  private uiOverlay: HTMLElement;
  private menuOverlay: HTMLElement;

  private lastTime = 0;
  private prevCheckpoint = 0;

  constructor(canvas: HTMLCanvasElement, uiOverlay: HTMLElement) {
    this.uiOverlay = uiOverlay;

    // Split UI: hud layer + menu layer
    this.uiOverlay.innerHTML = '<div id="hud-layer" style="position:absolute;inset:0;pointer-events:none"></div><div id="menu-layer" style="position:absolute;inset:0"></div>';
    const hudLayer = this.uiOverlay.querySelector('#hud-layer') as HTMLElement;
    this.menuOverlay = this.uiOverlay.querySelector('#menu-layer') as HTMLElement;

    // State
    this.state = new GameState();
    this.audio = new AudioManager();
    this.world = new CollisionWorld();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0xc5dff0, 150, 400);

    // Lights
    const sun = new THREE.DirectionalLight(0xfff8e7, 2.5);
    sun.position.set(60, 120, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 500;
    sun.shadow.camera.left = -120;
    sun.shadow.camera.right = 120;
    sun.shadow.camera.top = 120;
    sun.shadow.camera.bottom = -120;
    sun.shadow.bias = -0.001;
    this.scene.add(sun);

    const hemi = new THREE.HemisphereLight(0x87ceeb, 0x445544, 0.8);
    this.scene.add(hemi);

    const ambient = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(ambient);

    // Build level
    buildLevel(this.scene, this.world, this.state);

    // Player
    this.player = new PlayerController(this.world, this.state, this.audio);
    this.player.fpCam.onResize();
    this.scene.add(this.player.root);

    // HUD
    this.hud = new HUD(hudLayer);

    // Menu
    this.menu = new Menu(this.menuOverlay, this.state, () => this.startGame());

    // Input: Esc for pause
    window.addEventListener('keydown', e => {
      if (e.code === 'Escape') {
        if (this.state.phase === 'playing') {
          this.pause();
        } else if (this.state.phase === 'paused') {
          this.resume();
        }
      }
    });

    // Click to lock pointer
    canvas.addEventListener('click', () => {
      if (this.state.phase === 'playing' && !document.pointerLockElement) {
        canvas.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state.phase === 'playing') {
        this.pause();
      }
    });

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.player.fpCam.onResize();
    });

    this.loop(0);
  }

  private startGame() {
    this.audio.init();
    this.state.startRun();
    this.state.checkpoints = this.state.checkpoints; // already populated
    this.player.spawnAt(new THREE.Vector3(0, 3.5, 2));
    this.prevCheckpoint = 0;
    this.hud.showHUD(true);
    // Lock pointer
    this.renderer.domElement.requestPointerLock();
  }

  private pause() {
    this.state.phase = 'paused';
    document.exitPointerLock();
    this.menu.showPause(this.state, () => this.resume());
  }

  private resume() {
    this.state.phase = 'playing';
    this.menu.hide();
    this.renderer.domElement.requestPointerLock();
  }

  private restartRun() {
    // Clear and rebuild triggers by resetting checkpoint index
    this.state.startRun();
    this.player.spawnAt(new THREE.Vector3(0, 3.5, 2));
    this.prevCheckpoint = 0;
    this.hud.showHUD(true);
    this.renderer.domElement.requestPointerLock();
  }

  private loop(time: number) {
    requestAnimationFrame(t => this.loop(t));
    const rawDt = Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;

    const wasPlaying = this.state.phase === 'playing';
    if (wasPlaying) {
      this.player.update(rawDt);

      // Checkpoint flash
      if (this.state.currentCheckpoint > this.prevCheckpoint) {
        this.hud.flashCheckpoint('CHECKPOINT');
        this.prevCheckpoint = this.state.currentCheckpoint;
      }

      // Update HUD
      const isFalling = this.player.physics.vel.y < -6;
      this.hud.update(rawDt, this.state, this.player.horizontalSpeed, 12, isFalling);
    }

    // Finish (phase may have changed during update)
    if (wasPlaying && this.state.phase === 'finished') {
      this.hud.showHUD(false);
      document.exitPointerLock();
      this.menu.showFinish(this.state, () => this.restartRun());
    }

    this.renderer.render(this.scene, this.player.camera);
  }
}
