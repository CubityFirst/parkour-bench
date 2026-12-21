// Ties the simulation to the screen: fixed-step updates, rendering, events and menus.

import * as THREE from 'three';

import { AudioManager } from '../audio/AudioManager.ts';
import { BodyRig } from '../player/BodyRig.ts';
import { FIXED_STEP } from '../player/constants.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { Input } from '../player/Input.ts';
import { findVault, findZip } from '../player/ParkourSystem.ts';
import { PlayerController, type Command, type PlayerEvent } from '../player/PlayerController.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { CheckpointSystem } from '../world/Checkpoints.ts';
import { intersects } from '../world/CollisionWorld.ts';
import { buildCity } from '../world/CityGenerator.ts';
import { buildLevel, type LevelData } from '../world/Level.ts';
import { buildLevelMeshes, type LevelMeshes } from '../world/LevelMeshes.ts';
import { createMaterials, PALETTE } from '../world/Materials.ts';
import { createLights, createSky, type SunLight } from '../world/Sky.ts';
import type { Vec3 } from '../world/types.ts';
import { formatTime, loadRecord, loadSettings, saveRecord, saveSettings, type Phase, type Record, type Settings } from './GameState.ts';

/** Something other than the keyboard steering the runner (used by automated tests). */
export interface Driver {
  command(): Command;
  advance(): void;
}

export class Game {
  phase: Phase = 'menu';
  driver: Driver | null = null;
  time = 0;
  falls = 0;

  readonly level: LevelData = buildLevel();
  readonly player = new PlayerController(this.level.world, this.level.ziplines);
  readonly checkpoints = new CheckpointSystem(this.level);
  readonly input: Input;
  readonly renderer: THREE.WebGLRenderer;

  private readonly scene = new THREE.Scene();
  private readonly view = new FirstPersonCamera();
  private readonly body = new BodyRig();
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly settings: Settings = loadSettings();
  private readonly meshes: LevelMeshes;
  private readonly sky: THREE.Mesh;
  private readonly sun: SunLight;

  private record: Record | null = loadRecord();
  private splits: { name: string; time: number }[] = [];
  private accumulator = 0;
  private last = 0;
  private clock = 0;
  private timing = false;
  private previous: Vec3 = { x: 0, y: 0, z: 0 };
  private seenSections = new Set<string>();
  private respawnDelay = 0;
  private strafe = 0;

  constructor(root: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.autoClear = false;
    root.appendChild(this.renderer.domElement);

    const materials = createMaterials();
    this.meshes = buildLevelMeshes(this.level, materials);
    this.scene.add(this.meshes.group, buildCity(this.level, materials));
    this.scene.fog = new THREE.Fog(PALETTE.haze, 80, 640);
    this.sky = createSky();
    this.scene.add(this.sky);
    this.sun = createLights(this.scene);
    this.createEnvironment();

    this.hud = new HUD(root);
    this.menu = new Menu(root, this.settings, {
      start: () => this.startRun(),
      restart: () => this.startRun(),
      resume: () => this.resume(),
      checkpoint: () => {
        this.respawn();
        this.resume();
      },
      quit: () => this.quit(),
      settingsChanged: () => this.applySettings(),
    });

    this.input = new Input(this.renderer.domElement);
    this.input.onRespawn = () => {
      if (this.phase === 'playing') this.respawn();
    };
    this.input.onPause = () => this.pause();
    this.renderer.domElement.addEventListener('click', () => {
      if (this.phase === 'playing') this.input.requestLock();
    });
    // Ctrl+W cannot be intercepted by a page, so ask before the tab closes mid-run.
    window.addEventListener('beforeunload', (event) => {
      if (this.phase === 'playing' && this.timing) event.preventDefault();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pagehide', (event) => {
      if (!event.persisted) this.dispose();
    });

    this.applySettings();
    this.resize();
    this.player.reset(this.level.checkpoints[0].spawn);
    this.menu.setRecord(this.record);
    this.menu.show('main');
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  /** Reflections and ambient colour come from the sky itself. */
  private createEnvironment(): void {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const environment = new THREE.Scene();
    environment.add(createSky());
    this.scene.environment = pmrem.fromScene(environment, 0.02, 0.1, 1000).texture;
    this.scene.environmentIntensity = 0.4;
    pmrem.dispose();
  }

  // ------------------------------------------------------------ run flow

  startRun(): void {
    this.audio.unlock();
    this.checkpoints.reset();
    this.time = 0;
    this.falls = 0;
    this.timing = false;
    this.splits = [];
    this.seenSections.clear();
    this.hud.reset(this.record?.time ?? null);
    this.spawn();
    this.enterPlay();
  }

  private enterPlay(): void {
    this.phase = 'playing';
    this.accumulator = 0;
    this.input.clear();
    this.input.enabled = true;
    this.menu.show(null);
    this.hud.show(true);
    this.input.requestLock();
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.enabled = false;
    this.input.clear();
    this.input.releaseLock();
    this.audio.pause();
    this.menu.show('pause');
  }

  resume(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.enterPlay();
  }

  private quit(): void {
    this.phase = 'menu';
    this.input.enabled = false;
    this.input.releaseLock();
    this.audio.pause();
    this.hud.show(false);
    this.menu.setRecord(this.record);
    this.menu.show('main');
  }

  private spawn(): void {
    const checkpoint = this.checkpoints.current;
    this.player.reset(checkpoint.spawn);
    this.previous = { ...checkpoint.spawn };
    this.input.yaw = checkpoint.yaw;
    this.input.pitch = -0.04;
    this.input.clear();
    this.view.reset(this.player);
    this.respawnDelay = 0;
    this.strafe = 0;
    this.hud.flash();
  }

  private respawn(): void {
    this.falls++;
    this.spawn();
  }

  private finish(): void {
    this.phase = 'finished';
    this.input.enabled = false;
    this.input.releaseLock();
    this.audio.complete();
    this.audio.update(0, false, false);
    this.splits.push({ name: 'Drop Point', time: this.time });
    const previous = this.record;
    const newBest = !previous || this.time < previous.time;
    if (newBest) {
      this.record = { time: this.time, splits: this.splits.map((s) => s.time) };
      saveRecord(this.record);
    }
    this.hud.show(false);
    this.menu.showFinish({ time: this.time, best: this.record!, previous, newBest, splits: this.splits, falls: this.falls });
  }

  // ------------------------------------------------------------ loop

  private fixedUpdate(): void {
    if (!this.timing && (this.input.moving || this.driver)) this.timing = true;
    if (this.timing) this.time += FIXED_STEP;

    this.previous = { ...this.player.body.pos };
    const command = this.driver ? this.driver.command() : this.input.command();
    if (this.driver) this.input.yaw = command.yaw;
    this.strafe = command.strafe;
    this.player.step(command, FIXED_STEP);
    this.driver?.advance();

    for (const event of this.player.events) this.handle(event);
    this.player.events = [];

    const pos = this.player.body.pos;
    const reached = this.checkpoints.update(pos);
    if (reached) {
      const index = this.checkpoints.index;
      this.splits.push({ name: reached.name, time: this.time });
      const target = this.record?.splits[this.splits.length - 1];
      const delta = target === undefined ? '' : `  ${this.time <= target ? '−' : '+'}${Math.abs(this.time - target).toFixed(2)}`;
      this.hud.showToast(`Checkpoint ${index} / ${this.level.checkpoints.length - 1}`, `${reached.name} · ${formatTime(this.time)}${delta}`);
      this.audio.checkpoint();
    }

    if (this.checkpoints.atFinish(pos)) this.finish();
    else if (this.respawnDelay > 0) {
      if ((this.respawnDelay -= FIXED_STEP) <= 0) this.respawn();
    } else if (this.checkpoints.hasFallen(pos)) {
      this.respawnDelay = 0.25;
      this.audio.fall();
      this.hud.flash();
    }
  }

  private handle(event: PlayerEvent): void {
    this.view.handle(event);
    switch (event.type) {
      case 'step':
        this.audio.step(event.value ?? 6);
        break;
      case 'jump':
      case 'walljump':
        this.audio.jump();
        break;
      case 'land':
        this.audio.land(event.value ?? 4);
        break;
      case 'slide':
      case 'wallrun':
        this.audio.scrape();
        break;
      case 'vault':
      case 'mantle':
        this.audio.whoosh();
        break;
      case 'zip':
      case 'unzip':
        this.audio.clip();
        break;
      case 'spring':
        this.audio.spring();
        break;
    }
  }

  private frame(now: number): void {
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    this.clock += dt;

    if (this.phase === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= FIXED_STEP && this.phase === 'playing') {
        this.accumulator -= FIXED_STEP;
        this.fixedUpdate();
      }
    }
    this.draw(dt);
  }

  private draw(dt: number): void {
    const camera = this.view.camera;
    const playing = this.phase === 'playing';
    if (this.phase === 'menu') {
      // A slow drift over the warm-up deck behind the title.
      const t = this.clock * 0.07;
      camera.position.set(15 + Math.sin(t) * 5, 68.5 + Math.sin(t * 1.7) * 0.8, 22);
      camera.fov = 66;
      camera.updateProjectionMatrix();
      camera.lookAt(-6 + Math.sin(t * 0.8) * 4, 61, -48);
    } else {
      // Blend between the last two physics states for smooth motion at any frame rate.
      const a = playing ? this.accumulator / FIXED_STEP : 1;
      const p = this.player.body.pos;
      const q = this.previous;
      const pos = { x: q.x + (p.x - q.x) * a, y: q.y + (p.y - q.y) * a, z: q.z + (p.z - q.z) * a };
      this.view.update(playing ? dt : 0, this.player, pos, this.input.yaw, this.input.pitch, this.strafe, this.settings.reducedMotion);
    }

    this.sky.position.copy(camera.position);
    (this.sky.material as THREE.ShaderMaterial).uniforms.uTime.value = this.clock;
    this.sun.follow(camera.position);
    this.meshes.update(this.clock, this.checkpoints.index);

    this.renderer.clear();
    this.renderer.render(this.scene, camera);

    if (this.phase !== 'menu') {
      this.body.update(playing ? dt : 0, this.player, camera.rotation.x, this.view.stridePhase, this.view.bobAmount);
      this.body.render(this.renderer);
    }
    if (playing) this.updateHud(dt);
  }

  private updateHud(dt: number): void {
    const b = this.player.body;
    const zipping = this.player.mode === 'zip';
    const speed = zipping ? Math.hypot(b.speed, b.vel.y) : b.speed;
    this.audio.update(speed, this.player.mode === 'slide' && b.grounded, zipping);
    this.hud.update(dt, this.time, speed, this.routeProgress());

    const here = { minX: b.pos.x - 0.35, maxX: b.pos.x + 0.35, minY: b.pos.y, maxY: b.pos.y + 1, minZ: b.pos.z - 0.35, maxZ: b.pos.z + 0.35 };
    this.hud.setHint(this.level.hints.find((h) => intersects(here, h.zone))?.text ?? '');
    for (const section of this.level.sections) {
      if (!this.seenSections.has(section.name) && intersects(here, section.zone)) {
        this.seenSections.add(section.name);
        this.hud.showSection(section.name);
      }
    }

    let prompt = '';
    if (zipping) prompt = this.player.moveProgress > 0.65 ? 'SPACE  let go' : '';
    else if (this.player.mode === 'ground' && findVault(this.level.world, b.pos, -Math.sin(this.input.yaw), -Math.cos(this.input.yaw), speed)) prompt = 'E  vault';
    else if (findZip(this.level.ziplines, b.pos, 1.6)) prompt = 'E  grab cable';
    else if (!this.input.locked && !this.driver) prompt = 'Click to capture the mouse';
    this.hud.setPrompt(prompt);
  }

  /** Rough fraction of the course covered, measured along the route line. */
  private routeProgress(): number {
    const route = this.level.route;
    const p = this.player.body.pos;
    let total = 0;
    let best = Infinity;
    let at = 0;
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[i];
      const ex = route[i + 1].x - a.x;
      const ez = route[i + 1].z - a.z;
      const length = Math.hypot(ex, ez);
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * ex + (p.z - a.z) * ez) / (length * length)));
      const distance = Math.hypot(p.x - a.x - ex * t, p.z - a.z - ez * t);
      if (distance < best) {
        best = distance;
        at = total + t * length;
      }
      total += length;
    }
    return at / total;
  }

  private applySettings(): void {
    this.input.sensitivity = this.settings.sensitivity;
    this.audio.setVolume(this.settings.volume);
    saveSettings(this.settings);
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height);
    this.view.camera.aspect = width / height;
    this.view.camera.updateProjectionMatrix();
    this.body.resize(width / height);
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    for (const scene of [this.scene, this.body.scene]) {
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const material of materials) {
          (material as THREE.MeshStandardMaterial).map?.dispose();
          material.dispose();
        }
      });
    }
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
