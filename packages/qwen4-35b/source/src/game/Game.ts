import * as THREE from 'three';
import { GameState } from './GameState';
import { Input } from './Input';
import { AudioManager } from '../audio/AudioManager';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel, CheckpointDef, HintZone } from '../world/Level';
import { buildCity } from '../world/CityGenerator';
import { Checkpoints } from '../world/Checkpoints';
import { makeSkyTexture } from '../world/ProceduralTextures';
import { PlayerPhysics } from '../player/PlayerPhysics';
import { PlayerController, PlayerIntent } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerModel } from '../player/PlayerModel';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

const FIXED_STEP = 1 / 120;
const MAX_FRAME_DT = 0.1;
const MAX_SUBSTEPS = 10;

const SUN_OFFSET = new THREE.Vector3(65, 105, 40);

/**
 * Owns the renderer, scene, game state machine and the fixed-timestep loop.
 */
export class Game {
  // three.js
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private sun: THREE.DirectionalLight;

  // world
  private collisionWorld = new CollisionWorld();
  private levelResult;
  private checkpoints: Checkpoints;

  // player
  private physics: PlayerPhysics;
  private player: PlayerController;
  private fpc: FirstPersonCamera;
  private model: PlayerModel;

  // systems
  private input: Input;
  private audio = new AudioManager();
  private hud = new HUD();
  private menu: Menu;

  // state
  private state: GameState = GameState.Menu;
  private runTimeMs = 0;
  private currentRespawn: CheckpointDef;
  private lastHintZone = -1;
  private respawning = false;

  // input edges
  private pendingJumpPress = false;
  private pendingVaultPress = false;

  // loop
  private lastFrameTime = 0;
  private accumulator = 0;
  private elapsed = 0;

  // scratch
  private intent: PlayerIntent = {
    wishDir: new THREE.Vector3(),
    sprint: false,
    jumpHeld: false,
    jumpPressed: false,
    slideHeld: false,
    vaultPressed: false,
  };

  constructor(canvas: HTMLCanvasElement) {
    // ------------------------------------------------------------ renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;

    // ------------------------------------------------------------ scene
    this.scene.fog = new THREE.Fog(0xd9e7f4, 140, 760);

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(1000, 32, 15),
      new THREE.MeshBasicMaterial({
        map: makeSkyTexture(),
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );
    sky.renderOrder = -2;
    sky.name = 'sky';
    this.scene.add(sky);

    const hemi = new THREE.HemisphereLight(0xc4dcf4, 0x9aa4ae, 1.05);
    this.scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xffffff, 0.14);
    this.scene.add(ambient);

    this.sun = new THREE.DirectionalLight(0xfff3e2, 2.75);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -50;
    this.sun.shadow.camera.right = 50;
    this.sun.shadow.camera.top = 50;
    this.sun.shadow.camera.bottom = -50;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 320;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.5;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // ------------------------------------------------------------ world
    this.levelResult = buildLevel(this.collisionWorld);
    this.scene.add(this.levelResult.group);
    buildCity(this.scene);

    this.checkpoints = new Checkpoints(this.levelResult.checkpoints);
    this.scene.add(this.checkpoints.group);

    // ------------------------------------------------------------ player
    this.physics = new PlayerPhysics(this.collisionWorld);
    this.player = new PlayerController(this.physics, {
      onJump: () => this.audio.jump(),
      onLand: (impact) => this.audio.land(impact / 14),
      onFootstep: (i) => this.audio.footstep(i),
      onSlideStart: () => this.audio.slideStart(),
      onVaultStart: () => this.audio.vault(),
      onWallRunStart: () => this.audio.wallRunStart(),
      onWallRunJump: () => this.audio.wallRunJump(),
      onMantleStart: () => this.audio.mantle(),
    });

    this.fpc = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.model = new PlayerModel();
    this.fpc.camera.add(this.model.group);
    this.scene.add(this.fpc.camera);

    // ------------------------------------------------------------ input/ui
    this.input = new Input(canvas);
    this.input.setKeyDownHandler((code) => {
      if (code === 'Space') this.pendingJumpPress = true;
      if (code === 'KeyE') this.pendingVaultPress = true;
      if (code === 'KeyR' && this.state === GameState.Playing) {
        this.respawnAt(this.currentRespawn);
      }
    });

    document.addEventListener('pointerlockchange', this.handleLockChange);
    document.addEventListener('pointerlockerror', this.handleLockError);

    this.menu = new Menu({
      onStart: () => {
        this.audio.init();
        this.resetRun();
        this.input.requestLock();
      },
      onResume: () => {
        this.input.requestLock();
      },
      onRestartCheckpoint: () => {
        this.resetRunSoft();
        this.input.requestLock();
      },
      onQuitToMenu: () => {
        this.state = GameState.Menu;
        this.input.exitLock();
        this.hud.hide();
        this.menu.showMenu();
      },
      onFinishRestart: () => {
        this.resetRun();
        this.input.requestLock();
      },
      onFinishMenu: () => {
        this.state = GameState.Menu;
        this.hud.hide();
        this.menu.showMenu();
      },
    });

    this.currentRespawn = this.levelResult.spawn;
    this.player.respawn(this.levelResult.spawn.position, this.levelResult.spawn.yaw);
    this.fpc.setYaw(this.levelResult.spawn.yaw);

    window.addEventListener('resize', this.handleResize);
    this.lastFrameTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  // ------------------------------------------------------------- pointers

  private pendingResume = false;

  private handleLockChange = (): void => {
    if (this.input.isLocked()) {
      this.pendingResume = false;
      if (this.state === GameState.Menu || this.state === GameState.Paused) {
        this.enterPlaying();
      }
    } else {
      // browser released the lock (Esc, tab switch, ...)
      if (this.state === GameState.Playing) {
        this.state = GameState.Paused;
        this.hud.hide();
        this.menu.showPause();
      }
    }
  };

  private handleLockError = (): void => {
    // Chrome rejects re-lock requests for ~1.25 s after Esc — retry once.
    if (this.pendingResume || this.state === GameState.Menu) {
      window.setTimeout(() => {
        if (this.state === GameState.Paused || this.state === GameState.Menu) {
          this.input.requestLock();
        }
      }, 1400);
    }
  };

  private enterPlaying(): void {
    this.state = GameState.Playing;
    this.menu.showGame();
    this.hud.show();
    this.applySettings();
  }

  private applySettings(): void {
    this.input.sensitivity = this.menu.sensitivity;
    this.fpc.motionScale = this.menu.reduceMotion ? 0.25 : 1;
  }

  // --------------------------------------------------------------- run mgmt

  /** Full run reset (start / run again). */
  private resetRun(): void {
    this.resetRunSoft();
    this.runTimeMs = 0;
    this.hud.setTimer(0);
  }

  /** Reset player position without touching the timer (checkpoint restart). */
  private resetRunSoft(): void {
    const cp = this.currentRespawn;
    this.player.respawn(cp.position, cp.yaw);
    this.fpc.setYaw(cp.yaw);
    this.checkpoints.reset();
    this.lastHintZone = -1;
    this.hud.hideHint();
    this.pendingJumpPress = false;
    this.pendingVaultPress = false;
    this.accumulator = 0;
  }

  private async respawnAt(cp: CheckpointDef): Promise<void> {
    if (this.respawning) return;
    this.respawning = true;
    this.audio.respawn();
    await this.hud.fade(true);
    this.player.respawn(cp.position, cp.yaw);
    this.fpc.setYaw(cp.yaw);
    this.pendingJumpPress = false;
    this.pendingVaultPress = false;
    this.accumulator = 0;
    await this.hud.fade(false);
    this.respawning = false;
  }

  private finishRun(): void {
    this.state = GameState.Finished;
    this.audio.finish();
    this.input.exitLock();
    this.hud.hide();
    this.menu.showFinish(this.runTimeMs);
  }

  // ----------------------------------------------------------------- loop

  private loop = (now: number): void => {
    requestAnimationFrame(this.loop);

    let dt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    if (dt > MAX_FRAME_DT) dt = MAX_FRAME_DT;
    this.elapsed += dt;

    const playing = this.state === GameState.Playing && !this.respawning;

    if (playing) {
      this.runTimeMs += dt * 1000;

      // ---- fixed timestep simulation ----
      this.accumulator += dt;
      let substeps = 0;
      this.buildIntent();
      while (this.accumulator >= FIXED_STEP && substeps < MAX_SUBSTEPS) {
        this.player.step(FIXED_STEP, this.intent);
        // edge-triggered inputs only fire on the first substep
        this.intent.jumpPressed = false;
        this.intent.vaultPressed = false;
        this.accumulator -= FIXED_STEP;
        substeps++;
      }
      if (substeps >= MAX_SUBSTEPS) this.accumulator = 0;

      this.pendingJumpPress = false;
      this.pendingVaultPress = false;

      this.postPhysics();
    }

    // ---- camera & body (always, so menus show a live scene) ----
    if (this.state !== GameState.Paused) {
      const mouse = this.input.consumeMouse();
      this.fpc.addLook(mouse.dx, mouse.dy);
      this.player.yaw = this.fpc.yaw;
    }
    this.fpc.update(this.player, dt);
    this.model.update(
      dt,
      this.player,
      this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight')
    );

    // ---- sun follows the player so shadows stay crisp ----
    const pp = this.physics.position;
    this.sun.position.set(pp.x + SUN_OFFSET.x, pp.y + SUN_OFFSET.y, pp.z + SUN_OFFSET.z);
    this.sun.target.position.set(pp.x, pp.y, pp.z);
    this.sun.target.updateMatrixWorld();

    // sky dome follows the camera
    const sky = this.scene.getObjectByName('sky');
    if (sky) sky.position.copy(this.fpc.camera.position);

    this.checkpoints.animate(this.elapsed);

    // ---- audio + HUD ----
    this.audio.update(this.player.speed, {
      grounded: this.physics.grounded,
      sliding: this.player.parkour.sliding,
      wallRunning: this.player.parkour.wallRunning,
      playing: this.state === GameState.Playing,
    });

    if (this.state === GameState.Playing) {
      this.hud.setTimer(this.runTimeMs);
      const speedK = THREE.MathUtils.clamp((this.player.speed - 7.5) / 3.5, 0, 1);
      this.hud.setSpeedIntensity(speedK * 0.8);
      this.hud.setCrosshairActive(
        this.player.parkour.wallRunning ||
          this.player.parkour.vaultActive ||
          this.player.parkour.sliding
      );
    }

    this.renderer.render(this.scene, this.fpc.camera);
  };

  /** Convert raw input into a movement intent for this frame. */
  private buildIntent(): void {
    const yaw = this.fpc.yaw;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    // right = fwd × up = (-fz, 0, fx)
    const rightX = -fz;
    const rightZ = fx;

    let mx = 0;
    let mz = 0;
    if (this.input.isDown('KeyW') || this.input.isDown('ArrowUp')) {
      mx += fx;
      mz += fz;
    }
    if (this.input.isDown('KeyS') || this.input.isDown('ArrowDown')) {
      mx -= fx;
      mz -= fz;
    }
    if (this.input.isDown('KeyD') || this.input.isDown('ArrowRight')) {
      mx += rightX;
      mz += rightZ;
    }
    if (this.input.isDown('KeyA') || this.input.isDown('ArrowLeft')) {
      mx -= rightX;
      mz -= rightZ;
    }

    const wish = this.intent.wishDir;
    wish.set(mx, 0, mz);
    if (wish.lengthSq() > 0.0001) wish.normalize();
    else wish.set(0, 0, 0);

    this.intent.sprint =
      this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
    this.intent.jumpHeld = this.input.isDown('Space');
    this.intent.jumpPressed = this.pendingJumpPress;
    this.intent.slideHeld =
      this.input.isDown('ControlLeft') ||
      this.input.isDown('ControlRight') ||
      this.input.isDown('KeyC');
    this.intent.vaultPressed = this.pendingVaultPress;
  }

  /** Triggers, checkpoints, hints and death handling after physics. */
  private postPhysics(): void {
    const p = this.physics.position;

    // ---- fell off the world ----
    if (p.y < this.levelResult.killY) {
      this.respawnAt(this.currentRespawn);
      return;
    }

    // ---- checkpoints ----
    const cp = this.checkpoints.update(p.x, p.y, p.z);
    if (cp) {
      this.currentRespawn = cp;
      this.audio.checkpoint();
      this.hud.showNotification(
        '<span class="accent">CHECKPOINT</span> — progress saved'
      );
    }

    // ---- finish ----
    const f = this.levelResult.finishZone;
    if (
      p.x > f.minX &&
      p.x < f.maxX &&
      p.z > f.minZ &&
      p.z < f.maxZ &&
      p.y > f.minY &&
      p.y < f.maxY
    ) {
      this.finishRun();
      return;
    }

    // ---- contextual hints (edge-triggered by X position) ----
    const zone = this.findHintZone(p.x);
    if (zone !== this.lastHintZone) {
      this.lastHintZone = zone;
      if (zone >= 0) {
        const hint: HintZone = this.levelResult.hints[zone];
        this.hud.showHint(hint.text);
      }
    }
  }

  private findHintZone(x: number): number {
    const hints = this.levelResult.hints;
    for (let i = 0; i < hints.length; i++) {
      if (x >= hints[i].minX && x <= hints[i].maxX) return i;
    }
    return -1;
  }

  private handleResize = (): void => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.fpc.setAspect(window.innerWidth / window.innerHeight);
  };
}