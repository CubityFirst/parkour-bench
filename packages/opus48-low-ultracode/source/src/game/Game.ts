import * as THREE from 'three';
import { GameState } from './GameState';
import { Input } from '../input/Input';
import { CollisionWorld } from '../world/CollisionWorld';
import { CityGenerator } from '../world/CityGenerator';
import { Level } from '../world/Level';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { GameEvent } from '../player/ParkourSystem';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import { PHYS } from '../player/PlayerPhysics';

const FIXED = 1 / 120;

const SECTION_HINTS: Record<string, string> = {
  'Movement Tutorial': 'Hold SHIFT to sprint · SPACE to jump · CTRL to slide · E to vault',
  'Rooftop Jumps': 'Sprint off the edge — keep momentum for longer jumps',
  'Sliding Challenge': 'Hold CTRL while running to slide under the red ducts',
  'Wall Run': 'Sprint, jump toward the red wall, then SPACE to leap off',
  'Parkour Combination': 'Chain it all: vault, jump, slide, wall-run',
  'Final Sprint': 'Go! Reach the red finish gate',
};

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private threeCam: THREE.PerspectiveCamera;
  private cam: FirstPersonCamera;
  private world = new CollisionWorld();
  private level: Level;
  private player: PlayerController;
  private input: Input;
  private hud: HUD;
  private menu: Menu;
  private audio = new AudioManager();
  private sun!: THREE.DirectionalLight;

  private acc = 0;
  private lastTime = 0;
  private tmpVec = new THREE.Vector3();

  constructor(private parent: HTMLElement, private state: GameState) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.parent.appendChild(this.renderer.domElement);

    this.threeCam = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 2000);
    this.scene.add(this.threeCam);
    this.cam = new FirstPersonCamera(this.threeCam);

    this.setupScene();

    this.level = new Level(this.scene, this.world);
    this.level.build();

    this.input = new Input(this.renderer.domElement);
    this.player = new PlayerController(this.world, this.cam, (e) => this.onEvent(e));

    this.hud = new HUD(this.parent, this.state);
    this.menu = new Menu(this.parent, this.state, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestart: () => this.restartCheckpoint(),
      onQuitToMenu: () => this.quitToMenu(),
    });

    this.player.respawn(this.level.spawn, this.level.spawnYaw);

    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('pointerlockchange', () => this.onLockChange());

    this.menu.hideLoading();
    this.menu.show('main');

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private setupScene() {
    this.scene.fog = new THREE.Fog(0xdcecf7, 120, 620);

    const hemi = new THREE.HemisphereLight(0xdff1ff, 0x95a3b0, 0.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6e8, 2.1);
    sun.position.set(60, 110, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 400;
    const s = 90;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;

    const city = new CityGenerator(this.scene);
    city.build();
  }

  // ---------------- phase control ----------------
  private startRun() {
    this.audio.init();
    this.audio.resume();
    // full reset of the course progress
    this.world; // colliders persist
    this.level.checkpoints.reset();
    this.player.respawn(this.level.spawn, this.level.spawnYaw);
    this.state.startRun();
    this.menu.show('none');
    this.hud.show();
    this.input.requestLock();
    this.hud.showSection('Movement Tutorial');
    this.hud.showHint(SECTION_HINTS['Movement Tutorial'], 6);
  }

  private resume() {
    if (this.state.phase !== 'paused') return;
    this.state.phase = 'playing';
    this.menu.show('none');
    this.input.requestLock();
  }

  private pause() {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.menu.show('pause');
    this.input.releaseLock();
  }

  private restartCheckpoint() {
    const { pos, yaw } = this.level.checkpoints.activeSpawn;
    this.player.respawn(pos, yaw);
    if (this.state.phase === 'paused') this.resume();
  }

  private quitToMenu() {
    this.state.phase = 'menu';
    this.state.running = false;
    this.input.releaseLock();
    this.hud.hide();
    this.menu.show('main');
  }

  private finish() {
    this.state.running = false;
    this.state.phase = 'finished';
    const isBest = this.state.recordTime(this.state.runTime);
    this.audio.finish();
    this.hud.flash();
    this.input.releaseLock();
    this.menu.showFinish(this.state.runTime, isBest);
  }

  private onLockChange() {
    // Losing the lock mid-run (Esc) pauses.
    if (!document.pointerLockElement && this.state.phase === 'playing') {
      this.pause();
    }
  }

  // ---------------- events / audio ----------------
  private onEvent(e: GameEvent) {
    switch (e) {
      case 'jump': this.audio.jump(); break;
      case 'land': this.audio.land(); break;
      case 'slide': this.audio.slide(); break;
      case 'wallrun': this.audio.wallrun(); break;
      case 'walljump': this.audio.walljump(); break;
      case 'vault': this.audio.vault(); break;
      case 'mantle': this.audio.mantle(); break;
    }
  }

  // ---------------- main loop ----------------
  private loop(now: number) {
    requestAnimationFrame((t) => this.loop(t));
    let frameDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (frameDt > 0.05) frameDt = 0.05; // clamp after tab-outs

    this.player.reducedMotion = this.state.settings.reducedMotion;

    if (this.state.phase === 'playing') {
      // Mouse look (variable rate for smoothness).
      const [dx, dy] = this.input.consumeMouse();
      if (dx || dy) this.cam.look(dx, dy, this.state.settings.sensitivity);

      if (this.input.restartPressed) this.restartCheckpoint();

      // Fixed-timestep physics.
      this.acc += frameDt;
      let steps = 0;
      while (this.acc >= FIXED && steps < 8) {
        this.player.update(FIXED, this.input);
        this.state.tick(FIXED);
        this.postStep();
        this.acc -= FIXED;
        steps++;
      }

      // Audio feedback.
      const frac = this.player.speed / PHYS.sprintSpeed;
      this.audio.setWind(frac);
      this.audio.footstepTimer(
        frameDt,
        frac,
        this.player.grounded,
        this.player.moveState === 'ground' && this.player.speed > 1.5
      );

      this.hud.update(frameDt, this.player.speed);
    } else {
      this.audio.setWind(0);
    }

    this.input.endFrame();

    // Keep the sun following the player so shadows stay crisp along the course.
    this.sun.position.set(this.threeCam.position.x + 60, 110, this.threeCam.position.z + 40);
    this.sun.target.position.copy(this.threeCam.position);

    this.renderer.render(this.scene, this.threeCam);
  }

  /** Per-physics-step gameplay checks: checkpoints, finish, fall. */
  private postStep() {
    const pos = this.player.pos;

    // Fell off the rooftops.
    if (pos.y < this.level.killY) {
      this.hud.toast('FELL', '');
      this.restartCheckpoint();
      return;
    }

    // Checkpoint reached.
    this.tmpVec.set(pos.x, pos.y + 0.5, pos.z);
    const cp = this.level.checkpoints.test(this.tmpVec);
    if (cp) {
      this.audio.checkpoint();
      this.hud.toast('CHECKPOINT', cp.name);
      this.hud.showSection(cp.name);
      const hint = SECTION_HINTS[cp.name];
      if (hint) this.hud.showHint(hint, 5);
    }

    // Finish line.
    if (this.state.phase === 'playing' && this.level.finishTrigger.containsPoint(this.tmpVec)) {
      this.finish();
    }
  }

  private onResize() {
    this.threeCam.aspect = window.innerWidth / window.innerHeight;
    this.threeCam.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
