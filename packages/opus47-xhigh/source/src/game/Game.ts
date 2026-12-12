import * as THREE from 'three';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { GameState } from './GameState';
import { AudioManager } from '../audio/AudioManager';
import { buildBackgroundCity } from '../world/CityGenerator';
import { buildLevel, LevelBuild } from '../world/Level';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { InputSnapshot, PlayerController } from '../player/PlayerController';

const FIXED_DT = 1 / 120;      // 120 Hz physics; framerate-independent.

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private cam: FirstPersonCamera;
  private audio: AudioManager;
  private hud: HUD;
  private menu: Menu;
  private state: GameState;
  private level!: LevelBuild;
  private player!: PlayerController;
  private appEl: HTMLElement;

  private input: InputSnapshot = {
    forward: false, back: false, left: false, right: false,
    sprint: false, jump: false, jumpHeld: false, slide: false, vault: false,
  };

  private physAcc = 0;
  private lastFrame = performance.now();
  private running = false;
  private finishPending = false;
  private finishLatch = false;
  private hudHintsShown = { sec1: false, sec2: false, sec3: false, sec4: false, sec5: false };
  private settings = {
    sensitivity: 0.5,
    reducedMotion: false,
    muted: false,
  };

  constructor(appEl: HTMLElement) {
    this.appEl = appEl;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.35;
    appEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xd6e8f3, 160, 720);
    this.scene.background = new THREE.Color(0xbfdef0);

    this.cam = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.audio = new AudioManager();
    this.state = new GameState();
    this.state.loadBest();

    this.hud = new HUD(appEl);
    this.hud.setVisible(false);
    this.menu = new Menu(appEl, this.settings);

    this.setupLighting();
    buildBackgroundCity(this.scene);

    this.level = buildLevel(this.scene);
    this.player = new PlayerController(
      this.level.world, this.cam, this.audio,
      this.level.spawn, this.level.spawnYaw,
    );

    this.level.checkpoints.onActivate(() => {
      this.hud.showCheckpointToast();
      this.audio.playCheckpoint();
    });

    this.wireMenu();
    this.wireInput();
    this.wireResize();
    this.wirePointerLock();

    // Dev handle for runtime inspection (harmless in prod).
    (window as any).__game = this;

    // Kick render loop (even in menu).
    requestAnimationFrame(() => this.loop());

    // Loading overlay vanishes once ready.
    this.menu.hideLoading();
    this.menu.showMain();
    this.cam.setSensitivity(this.settings.sensitivity);
    this.cam.setReducedMotion(this.settings.reducedMotion);
    this.hud.setBestTime(this.state.bestTime);
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xeaf5ff, 0x8a9aa8, 1.1);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff7e0, 2.6);
    sun.position.set(80, 180, 120);
    sun.target.position.set(0, 40, 120);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -160;
    sun.shadow.camera.right = 160;
    sun.shadow.camera.top = 120;
    sun.shadow.camera.bottom = -120;
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 400;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.scene.add(sun.target);

    const fill = new THREE.DirectionalLight(0xa6c5dd, 0.35);
    fill.position.set(-60, 60, -40);
    this.scene.add(fill);
  }

  private wireMenu(): void {
    this.menu.onStart(() => {
      this.audio.start();
      this.audio.setMuted(this.settings.muted);
      this.menu.hideAll();
      this.hud.setVisible(true);
      this.requestPointerLock();
      this.beginRun();
    });
    this.menu.onResume(() => {
      this.menu.hidePause();
      this.requestPointerLock();
      this.resume();
    });
    this.menu.onRestart(() => {
      this.menu.hideAll();
      this.hud.setVisible(true);
      this.requestPointerLock();
      this.beginRun();
    });
    this.menu.onMainMenu(() => {
      this.exitToMainMenu();
    });
    this.menu.onSettings((s) => {
      this.settings = s;
      this.cam.setSensitivity(s.sensitivity);
      this.cam.setReducedMotion(s.reducedMotion);
      this.audio.setMuted(s.muted);
    });
  }

  private wireInput(): void {
    window.addEventListener('keydown', (e) => this.handleKey(e, true));
    window.addEventListener('keyup', (e) => this.handleKey(e, false));

    this.renderer.domElement.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.renderer.domElement) return;
      if (this.state.phase !== 'playing') return;
      this.cam.applyMouse(e.movementX, e.movementY, this.player.state);
    });

    // Prevent context menu stealing the game.
    this.renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private handleKey(e: KeyboardEvent, down: boolean): void {
    const code = e.code;
    if (this.state.phase === 'playing') {
      switch (code) {
        case 'KeyW': case 'ArrowUp': this.input.forward = down; break;
        case 'KeyS': case 'ArrowDown': this.input.back = down; break;
        case 'KeyA': case 'ArrowLeft': this.input.left = down; break;
        case 'KeyD': case 'ArrowRight': this.input.right = down; break;
        case 'ShiftLeft': case 'ShiftRight': this.input.sprint = down; break;
        case 'Space':
          this.input.jumpHeld = down;
          if (down) { this.player.onJumpPressed(); }
          e.preventDefault();
          break;
        case 'ControlLeft': case 'ControlRight': case 'KeyC':
          if (down) this.player.onSlidePressed();
          this.input.slide = down;
          break;
        case 'KeyE':
          if (down) this.player.onVaultPressed();
          break;
        case 'KeyR':
          if (down) this.respawnAtCheckpoint();
          break;
        case 'Escape':
          if (down) this.pause();
          break;
      }
    } else if (this.state.phase === 'paused') {
      if (down && code === 'Escape') {
        this.menu.hidePause();
        this.requestPointerLock();
        this.resume();
      }
    }
  }

  private wireResize(): void {
    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.cam.resize(window.innerWidth / window.innerHeight);
    });
  }

  private wirePointerLock(): void {
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.renderer.domElement;
      if (this.state.phase === 'playing' && !locked) {
        this.pause();
      }
      if (locked) {
        this.menu.hideClickToPlay();
      }
    });
    this.renderer.domElement.addEventListener('click', () => {
      if (this.state.phase === 'playing' && document.pointerLockElement !== this.renderer.domElement) {
        this.requestPointerLock();
      }
    });
  }

  private requestPointerLock(): void {
    const el = this.renderer.domElement as any;
    if (el.requestPointerLock) {
      try { el.requestPointerLock(); } catch {}
    }
  }

  private beginRun(): void {
    this.state.runTime = 0;
    this.finishLatch = false;
    this.finishPending = false;
    this.level.checkpoints.reset();
    this.player.teleport(this.level.spawn, this.level.spawnYaw);
    this.physAcc = 0;
    this.lastFrame = performance.now();
    this.state.phase = 'playing';
    this.resetInput();
    this.hudHintsShown = { sec1: false, sec2: false, sec3: false, sec4: false, sec5: false };
    this.hud.showHint('WASD to move · SHIFT to sprint · SPACE to jump', 5000);
  }

  private respawnAtCheckpoint(): void {
    const { position, yaw } = this.level.checkpoints.getRespawn();
    this.player.teleport(position, yaw);
    this.resetInput();
    // Run time continues; don't reset it.
  }

  private resetInput(): void {
    this.input.forward = this.input.back = this.input.left = this.input.right = false;
    this.input.sprint = this.input.slide = this.input.vault = false;
    this.input.jump = this.input.jumpHeld = false;
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.resetInput();
    this.menu.showPause();
    if (document.pointerLockElement === this.renderer.domElement) {
      try { document.exitPointerLock(); } catch {}
    }
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.state.phase = 'playing';
    this.lastFrame = performance.now();
    this.resetInput();
  }

  private exitToMainMenu(): void {
    this.state.phase = 'menu';
    this.resetInput();
    this.menu.showMain();
    this.hud.setVisible(false);
    if (document.pointerLockElement === this.renderer.domElement) {
      try { document.exitPointerLock(); } catch {}
    }
  }

  private finishRun(): void {
    if (this.finishLatch) return;
    this.finishLatch = true;
    this.state.phase = 'finished';
    const time = this.state.runTime;
    const isNew = this.state.saveBest(time);
    this.audio.playFinish();
    this.hud.setBestTime(this.state.bestTime);
    this.menu.showFinish(time, this.state.bestTime ?? time, isNew);
    if (document.pointerLockElement === this.renderer.domElement) {
      try { document.exitPointerLock(); } catch {}
    }
  }

  private checkFinishTrigger(): void {
    const p = this.player.state.position;
    const f = this.level.finish.position;
    const dx = p.x - f.x;
    const dz = p.z - f.z;
    const dy = p.y - f.y;
    if (Math.abs(dy) > 4) return;
    if (dx * dx + dz * dz <= this.level.finish.radius * this.level.finish.radius) {
      this.finishRun();
    }
  }

  private checkContextualHints(): void {
    const idx = this.level.checkpoints.lastActive;
    if (idx === 1 && !this.hudHintsShown.sec1) {
      this.hudHintsShown.sec1 = true;
      this.hud.showHint('Sprint and jump across the rooftops', 3000);
    } else if (idx === 2 && !this.hudHintsShown.sec2) {
      this.hudHintsShown.sec2 = true;
      this.hud.showHint('Hold SPRINT, press CTRL to slide under beams', 3500);
    } else if (idx === 3 && !this.hudHintsShown.sec3) {
      this.hudHintsShown.sec3 = true;
      this.hud.showHint('Jump toward the red wall · hold W to wall-run', 4000);
    } else if (idx === 4 && !this.hudHintsShown.sec4) {
      this.hudHintsShown.sec4 = true;
      this.hud.showHint('Chain it: vault (E) · wall-run · jump · slide', 4000);
    } else if (idx === 5 && !this.hudHintsShown.sec5) {
      this.hudHintsShown.sec5 = true;
      this.hud.showHint('Final sprint — reach the red gate', 3000);
    }
  }

  private loop(): void {
    requestAnimationFrame(() => this.loop());
    const now = performance.now();
    let dt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    if (dt > 0.1) dt = 0.1; // clamp long stalls

    if (this.state.phase === 'playing') {
      this.state.runTime += dt;

      // Fixed-step physics for frame-independent movement.
      this.physAcc += dt;
      let iters = 0;
      while (this.physAcc >= FIXED_DT && iters < 8) {
        this.player.fixedStep(this.input, FIXED_DT, this.level.deathY);
        this.physAcc -= FIXED_DT;
        iters++;

        if (this.player.state.fellToDeath) {
          this.respawnAtCheckpoint();
          break;
        }
      }
      // Clear one-shot flags.
      this.input.vault = false;
      this.input.slide = false;

      this.level.checkpoints.update(this.player.state.position);
      this.checkFinishTrigger();
      this.checkContextualHints();
    }

    // Camera always updates from current player state.
    this.cam.update(this.player.state, dt);

    // HUD.
    if (this.state.phase === 'playing') {
      this.hud.setTime(this.state.runTime);
      this.hud.setSpeed(this.player.state.speed);
    }
    this.hud.tick(dt);

    this.renderer.render(this.scene, this.cam.camera);
  }
}
