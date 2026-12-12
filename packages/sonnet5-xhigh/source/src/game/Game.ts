import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GameState } from './GameState';
import { PlayerPhysics, MoveInput } from '../player/PlayerPhysics';
import { ParkourSystem } from '../player/ParkourSystem';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { buildLevel, LevelData } from '../world/Level';
import { generateCity } from '../world/CityGenerator';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

const PHYSICS_DT = 1 / 120;
const MAX_ACCUMULATED = PHYSICS_DT * 8;

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly sun: THREE.DirectionalLight;
  private readonly sunOffset = new THREE.Vector3(45, 75, 35);

  private readonly state = new GameState();
  private readonly level: LevelData;
  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;
  private readonly controller: PlayerController;
  private readonly fpCamera: FirstPersonCamera;
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly audio = new AudioManager();

  private accumulator = 0;
  private lastTime = performance.now();
  private footstepTimer = 0;
  private hasShownControlHint = false;
  private pointerLockRetried = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fc3e8);
    this.scene.fog = new THREE.Fog(0xcfe6f7, 70, 260);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const hemi = new THREE.HemisphereLight(0xdcefff, 0x8d8378, 0.85);
    this.scene.add(hemi);

    this.sun = new THREE.DirectionalLight(0xfff2de, 2.3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 150;
    this.sun.shadow.camera.left = -35;
    this.sun.shadow.camera.right = 35;
    this.sun.shadow.camera.top = 35;
    this.sun.shadow.camera.bottom = -35;
    this.sun.shadow.bias = -0.0015;
    this.scene.add(this.sun, this.sun.target);

    this.level = buildLevel();
    this.scene.add(this.level.group);
    generateCity(this.scene);

    this.physics = new PlayerPhysics(this.level.spawnPoint.clone());
    this.parkour = new ParkourSystem(this.physics);
    this.controller = new PlayerController(canvas);
    this.fpCamera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.fpCamera.yaw = this.level.spawnYaw;

    this.menu = new Menu(this.state.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartFromMenu(),
      onQuit: () => this.quitToMenu(),
      onSettingsChange: () => this.state.saveSettings(),
    });

    canvas.addEventListener('click', () => {
      if (this.state.mode === 'playing' && !this.controller.isPointerLocked) {
        this.controller.requestPointerLock();
      }
    });

    // React to the actual locked->unlocked transition (Esc, alt-tab, browser chrome) rather
    // than polling isPointerLocked every frame, which would race requestPointerLock()'s async grant.
    this.controller.onLockLost(() => this.pauseGame());
    this.controller.onLockAcquired(() => {
      this.pointerLockRetried = false;
    });
    this.controller.onLockError(() => {
      // A request can be rejected if the document hasn't taken OS focus yet (e.g. a window that
      // just opened) even though the user genuinely clicked Start. Give it one quick retry before
      // falling back to the pause screen, so a real player isn't stuck there over a transient blip.
      if (!this.pointerLockRetried && this.state.mode === 'playing') {
        this.pointerLockRetried = true;
        window.setTimeout(() => {
          if (this.state.mode === 'playing' && !this.controller.isPointerLocked) {
            this.controller.requestPointerLock();
          }
        }, 150);
      } else {
        this.pauseGame();
      }
    });

    window.addEventListener('resize', () => this.onResize());

    this.menu.hideLoading();
    this.menu.showMenu();
  }

  start(): void {
    this.lastTime = performance.now();
    requestAnimationFrame(this.frame);
  }

  private onResize(): void {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.fpCamera.setAspect(window.innerWidth / window.innerHeight);
  }

  private startGame(): void {
    this.state.mode = 'playing';
    this.state.elapsed = 0;
    this.state.checkpointIndex = 0;
    this.pointerLockRetried = false;
    this.physics.teleport(this.level.spawnPoint);
    this.parkour.reset();
    this.fpCamera.yaw = this.level.spawnYaw;
    this.fpCamera.pitch = 0;
    this.menu.hideMenu();
    this.hud.show();
    if (!this.hasShownControlHint) {
      this.hud.showHint('WASD to move · SHIFT to sprint · SPACE to jump · CTRL to slide', 6);
      this.hasShownControlHint = true;
    }
    this.audio.unlock();
    this.controller.requestPointerLock();
  }

  private respawn(): void {
    const target = this.level.respawnPoints[this.state.checkpointIndex] ?? this.level.spawnPoint;
    this.physics.teleport(target);
    this.parkour.reset();
  }

  private restartFromMenu(): void {
    this.menu.hidePause();
    this.menu.hideFinish();
    this.startGame();
  }

  private pauseGame(): void {
    if (this.state.mode !== 'playing') return;
    this.state.mode = 'paused';
    this.controller.exitPointerLock();
    this.menu.showPause();
  }

  private resumeGame(): void {
    if (this.state.mode !== 'paused') return;
    this.state.mode = 'playing';
    this.pointerLockRetried = false;
    this.menu.hidePause();
    this.controller.requestPointerLock();
  }

  private quitToMenu(): void {
    this.state.mode = 'menu';
    this.controller.exitPointerLock();
    this.hud.hide();
    this.menu.showMenu();
  }

  private finishLevel(): void {
    this.state.mode = 'finished';
    this.state.finishTime = this.state.elapsed;
    const best = this.state.getBestTime();
    if (best === null || this.state.elapsed < best) this.state.setBestTime(this.state.elapsed);
    this.controller.exitPointerLock();
    this.hud.hide();
    this.audio.finishSound();
    this.menu.showFinish(this.state.elapsed, best !== null ? Math.min(best, this.state.elapsed) : this.state.elapsed);
  }

  private handlePersistentInput(): void {
    if (this.controller.consumeRestartEdge() && this.state.mode === 'playing') this.respawn();
    if (this.controller.consumePauseEdge()) {
      if (this.state.mode === 'playing') this.pauseGame();
      else if (this.state.mode === 'paused') this.resumeGame();
    }
  }

  private stepPhysics(rawDt: number): void {
    this.accumulator = Math.min(this.accumulator + rawDt, MAX_ACCUMULATED);
    const jumpEdge = this.controller.consumeJumpEdge();
    const vaultEdge = this.controller.consumeVaultEdge();
    while (this.accumulator >= PHYSICS_DT) {
      this.physicsStep(PHYSICS_DT, jumpEdge, vaultEdge);
      this.accumulator -= PHYSICS_DT;
    }
  }

  private physicsStep(dt: number, jumpEdge: boolean, vaultEdge: boolean): void {
    const input: MoveInput = {
      forward: this.controller.forward,
      right: this.controller.right,
      sprint: this.controller.sprintHeld,
      jumpPressed: jumpEdge,
      jumpHeld: this.controller.jumpHeld,
      slideHeld: this.controller.slideHeld,
      vaultPressed: vaultEdge,
      yaw: this.fpCamera.yaw,
    };

    const events = this.parkour.update(dt, input, this.level.world);

    if (events.justJumped) {
      this.audio.jump();
      this.fpCamera.notifyJumped();
    }
    if (events.justLanded) {
      this.audio.land(events.landedImpactSpeed);
      this.fpCamera.notifyLanded(events.landedImpactSpeed);
    }
    if (events.vaultStarted) {
      this.audio.vault();
      this.fpCamera.notifyVault();
    }
    if (events.mantleStarted) {
      this.fpCamera.notifyMantle();
    }

    this.audio.updateSlide(this.physics.sliding, this.physics.horizontalSpeed);
    const falling = !this.physics.grounded && this.physics.velocity.y < -7;
    const windActive = (input.sprint && this.physics.grounded && this.physics.horizontalSpeed > 6) || falling;
    this.audio.updateWind(windActive, Math.max(this.physics.horizontalSpeed, -this.physics.velocity.y));

    if (this.physics.grounded && this.physics.horizontalSpeed > 1 && this.parkour.action === 'none' && !this.physics.sliding) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.audio.footstep(input.sprint ? 1.15 : 0.8);
        this.footstepTimer = Math.max(0.17, 0.5 - this.physics.horizontalSpeed * 0.022);
      }
    } else {
      this.footstepTimer = 0;
    }

    const r = this.physics.radius;
    const pMin = new THREE.Vector3(this.physics.position.x - r, this.physics.position.y, this.physics.position.z - r);
    const pMax = new THREE.Vector3(this.physics.position.x + r, this.physics.position.y + this.physics.height, this.physics.position.z + r);
    const hit = this.level.checkpoints.update(dt, this.level.world, pMin, pMax, this.state.checkpointIndex);
    if (hit) {
      if (hit.type === 'checkpoint') {
        this.state.checkpointIndex = hit.index;
        this.hud.flashCheckpoint();
        this.audio.checkpointSound();
      } else if (hit.type === 'finish') {
        this.finishLevel();
      }
    }

    if (this.physics.position.y < this.level.killY) {
      this.respawn();
    }
  }

  private readonly frame = (time: number): void => {
    requestAnimationFrame(this.frame);
    const rawDt = Math.min(0.1, (time - this.lastTime) / 1000);
    this.lastTime = time;

    this.handlePersistentInput();

    const mouse = this.controller.consumeMouseDelta();
    if (this.state.mode === 'playing') {
      this.fpCamera.handleMouseMove(mouse.dx, mouse.dy, this.state.settings.mouseSensitivity);
      this.stepPhysics(rawDt);
      this.state.elapsed += rawDt;
      this.hud.setTimer(this.state.elapsed);
      this.hud.setSpeed(this.physics.horizontalSpeed);
    }

    this.fpCamera.update(
      rawDt,
      this.physics,
      this.parkour,
      { forward: this.controller.forward, right: this.controller.right, sprint: this.controller.sprintHeld },
      this.state.settings.reducedCameraMotion,
    );
    this.hud.update(rawDt);

    this.sun.position.copy(this.physics.position).add(this.sunOffset);
    this.sun.target.position.copy(this.physics.position);

    this.renderer.render(this.scene, this.fpCamera.camera);
  };
}
