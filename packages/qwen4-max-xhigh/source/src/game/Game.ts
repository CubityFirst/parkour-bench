import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { BodyView } from '../player/BodyView';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { ParkourSystem } from '../player/ParkourSystem';
import { PlayerController, PlayerEvents } from '../player/PlayerController';
import { PHYS } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { buildCity } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel, LevelData } from '../world/Level';
import { createMaterials } from '../world/Materials';
import { GamePhase, loadBest, saveBest, Settings } from './GameState';
import { Input } from './Input';

/**
 * Owns the renderer, the fixed-timestep simulation loop and the phase
 * machine (menu -> playing -> paused/finished). Rendering runs once per
 * animation frame; physics always steps at 120 Hz regardless of frame rate.
 */
export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly world = new CollisionWorld();
  readonly level: LevelData;
  readonly checkpoints: Checkpoints;
  readonly player: PlayerController;
  readonly parkour: ParkourSystem;
  readonly input = new Input();
  readonly audio = new AudioManager();
  readonly hud = new HUD();
  readonly menu: Menu;
  readonly cameraRig: FirstPersonCamera;

  phase: GamePhase = 'menu';
  runTime = 0;
  settings: Settings;

  private body: BodyView;
  get bodyView(): BodyView {
    return this.body;
  }
  private sun: THREE.DirectionalLight;
  private sunDir: THREE.Vector3;
  private clock = new THREE.Clock();
  private accumulator = 0;
  private orbitAngle = 0.6;
  private disposed = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.settings = { sensitivity: 1, motion: 'full', sound: true };

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.scene.fog = new THREE.Fog(0xd7e6f5, 90, 480);

    const mats = createMaterials();
    const city = buildCity(this.renderer);
    this.scene.environment = city.environment;
    this.scene.add(city.group);
    this.sunDir = city.sunDir;

    const hemi = new THREE.HemisphereLight(0xbdd7ff, 0xe8e4dc, 0.6);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff2df, 2.3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -48;
    sc.right = 48;
    sc.top = 48;
    sc.bottom = -48;
    sc.near = 10;
    sc.far = 340;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    this.level = buildLevel(this.world, mats);
    this.scene.add(this.level.group);
    this.checkpoints = new Checkpoints(this.level.checkpoints, this.level.spawn);

    const events: PlayerEvents = {
      jump: () => {
        this.audio.jump();
        this.cameraRig.takeoff();
      },
      land: (impact) => {
        this.audio.land(impact);
        this.cameraRig.kick(impact);
      },
      step: () => this.audio.step(this.player.speed > PHYS.walkSpeed + 0.8),
      slideStart: () => this.audio.setSliding(true),
      slideEnd: () => this.audio.setSliding(false),
      wallRunStart: () => this.audio.wallRun(),
      wallRunEnd: () => {},
      vault: () => this.audio.vault(),
      mantle: () => this.audio.vault(),
      fell: () => this.respawn(),
    };
    const parkour = new ParkourSystem(this.world);
    this.parkour = parkour;
    this.player = new PlayerController(this.world, parkour, events);
    this.player.reset(this.level.spawn.pos, this.level.spawn.yaw);

    this.cameraRig = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.body = new BodyView();
    this.cameraRig.camera.add(this.body.group);
    this.scene.add(this.cameraRig.camera);

    this.menu = new Menu({
      start: () => this.startRun(),
      resume: () => this.resume(),
      restartCheckpoint: () => {
        this.respawn();
        if (this.phase === 'paused') this.resume();
      },
      quit: () => this.quitToMenu(),
      again: () => this.startRun(),
      settingsChanged: (s) => {
        this.settings = s;
        this.audio.setEnabled(s.sound);
      },
    });
    this.settings = this.menu.settings;
    this.audio.setEnabled(this.settings.sound);

    this.input.attach(canvas);
    this.input.onLockChange = (locked) => {
      if (!locked && this.phase === 'playing') this.pause();
      else if (locked && this.phase === 'paused') {
        this.phase = 'playing';
        this.menu.hideAll();
        this.hud.show();
      }
    };

    window.addEventListener('resize', this.onResize);
    this.menu.showMenu();
    this.renderer.setAnimationLoop(this.frame);
  }

  // ------------------------------------------------------------- phases

  startRun(): void {
    this.phase = 'playing';
    this.runTime = 0;
    this.accumulator = 0;
    this.checkpoints.reset();
    this.player.reset(this.level.spawn.pos, this.level.spawn.yaw);
    this.menu.hideAll();
    this.hud.show();
    this.hud.setCheckpoint(0, this.checkpoints.total);
    this.hud.setTimer(0);
    this.audio.resume();
    this.audio.setEnabled(this.settings.sound);
    this.input.requestLock();
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.audio.setSliding(false);
    this.audio.setWind(0);
    this.input.exitLock();
    this.menu.showPause();
    this.hud.setClickToPlay(false);
  }

  resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.menu.hideAll();
    this.hud.show();
    this.audio.resume();
    this.input.requestLock();
  }

  quitToMenu(): void {
    this.phase = 'menu';
    this.input.exitLock();
    this.hud.hide();
    this.menu.showMenu();
    this.player.reset(this.level.spawn.pos, this.level.spawn.yaw);
  }

  private finishRun(): void {
    this.phase = 'finished';
    this.audio.setSliding(false);
    this.audio.setWind(0);
    this.audio.finish();
    this.input.exitLock();
    this.hud.hide();
    const prev = loadBest();
    const record = prev === null || this.runTime < prev;
    if (record) saveBest(this.runTime);
    this.menu.showFinish(this.runTime, prev ?? this.runTime, record);
  }

  respawn(): void {
    const cp = this.checkpoints.respawn;
    this.player.reset(cp.pos, cp.yaw);
    this.audio.respawn();
    this.audio.setSliding(false);
    this.hud.toast('RESPAWN');
  }

  // --------------------------------------------------------------- loop

  private onResize = (): void => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.cameraRig.resize(window.innerWidth / window.innerHeight);
  };

  private frame = (): void => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.25);
    const t = this.clock.elapsedTime;

    if (this.phase === 'playing') {
      const mouse = this.input.consumeMouse();
      this.player.look(mouse.dx, mouse.dy, this.settings.sensitivity);

      if (this.input.escapePressed) this.pause();
      if (this.input.restartPressed) this.respawn();

      if (this.phase === 'playing') {
        this.accumulator += dt;
        let steps = 0;
        while (this.accumulator >= PHYS.fixedDt && steps < 32) {
          this.step(PHYS.fixedDt);
          this.accumulator -= PHYS.fixedDt;
          steps++;
          if (this.phase !== 'playing') break;
        }
        this.input.clearEdges();
      } else {
        this.input.clearEdges();
      }

      this.hud.setTimer(this.runTime);
      this.hud.setSpeed(this.player.speed / PHYS.sprintSpeed);
      this.hud.setClickToPlay(!this.input.locked);
      this.audio.setWind(Math.min(1, this.player.speed / PHYS.sprintSpeed));
    } else {
      this.input.clearEdges();
      this.audio.setWind(0);
    }

    // Camera + body.
    if (this.phase === 'menu') {
      this.orbitAngle += dt * 0.045;
      const cam = this.cameraRig.camera;
      cam.position.set(Math.cos(this.orbitAngle) * 75, 58, 80 + Math.sin(this.orbitAngle) * 75);
      cam.lookAt(0, 30, 80);
      cam.fov = 62;
      cam.updateProjectionMatrix();
      this.body.update(dt, this.player, 0, false);
    } else {
      this.cameraRig.update(dt, this.player, this.settings.motion, this.phase === 'playing');
      this.body.update(dt, this.player, this.cameraRig.bobPhase, this.phase === 'playing');
    }

    // Sun shadow frustum follows the player (snapped to reduce shimmer).
    const focus = this.phase === 'menu' ? new THREE.Vector3(0, 30, 80) : this.player.pos;
    const tx = Math.round(focus.x / 4) * 4;
    const tz = Math.round(focus.z / 4) * 4;
    this.sun.target.position.set(tx, 28, tz);
    this.sun.position.set(tx + this.sunDir.x * 150, 28 + this.sunDir.y * 150, tz + this.sunDir.z * 150);
    this.sun.target.updateMatrixWorld();

    // Waving flags.
    for (const flag of this.level.animated) {
      flag.rotation.y = Math.sin(t * 2.1 + (flag.userData.phase as number)) * 0.3;
    }

    this.renderer.render(this.scene, this.cameraRig.camera);
  };

  private step(dt: number): void {
    const input = this.input;
    this.player.update(dt, {
      moveX: input.moveX,
      moveY: input.moveY,
      sprint: input.sprint,
      jumpHeld: input.jumpHeld,
      jumpPressed: input.jumpPressed,
      slideHeld: input.slideHeld,
      slidePressed: input.slidePressed,
      vaultPressed: input.vaultPressed,
    });
    if (this.phase !== 'playing') return; // respawn/finish may have fired

    this.runTime += dt;

    const cp = this.checkpoints.update(this.player.pos);
    if (cp !== null) {
      this.audio.checkpoint();
      this.hud.setCheckpoint(cp + 1, this.checkpoints.total);
      this.hud.toast(`CHECKPOINT ${cp + 1}/${this.checkpoints.total}`);
    }

    const f = this.level.finish;
    const p = this.player.pos;
    if (p.x > f.minX && p.x < f.maxX && p.z > f.minZ && p.z < f.maxZ && Math.abs(p.y - f.y) < 4) {
      this.finishRun();
      return;
    }

    // Contextual hints near tutorial landmarks.
    let hint: string | null = null;
    for (const h of this.level.hints) {
      const dx = p.x - h.pos.x;
      const dz = p.z - h.pos.z;
      if (dx * dx + dz * dz < h.radius * h.radius && Math.abs(p.y - h.pos.y) < 4) {
        hint = h.text;
        break;
      }
    }
    this.hud.hint(hint);
  }

  dispose(): void {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.onResize);
    this.input.detach();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.dispose();
      }
    });
    this.renderer.dispose();
  }
}
