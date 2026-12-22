/**
 * The game: owns every subsystem and runs the frame loop.
 *
 * Simulation runs on a fixed 120 Hz step (see `player/Tuning.ts`); rendering happens
 * once per display frame and interpolates between the last two steps, so movement is
 * identical at any frame rate.
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { Input } from '../core/Input.ts';
import { loadSettings, saveSettings, verticalFov } from '../core/Settings.ts';
import type { Settings } from '../core/Settings.ts';
import { clamp, damp, moveToward } from '../core/math.ts';
import { ClosedPath } from '../core/spline.ts';
import { FirstPersonCamera, MAX_FOV_KICK } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { PlayerController, createInput } from '../player/PlayerController.ts';
import type { PlayerInput } from '../player/PlayerController.ts';
import { FIXED_DT } from '../player/Tuning.ts';
import { Renderer } from '../render/Renderer.ts';
import type { QualityName } from '../render/Renderer.ts';
import { WorldView } from '../render/WorldView.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import type { FinishResult, SectionResult } from '../ui/Menu.ts';
import { CheckpointTracker } from '../world/Checkpoints.ts';
import { generateCity } from '../world/CityGenerator.ts';
import { createLevel } from '../world/Level.ts';
import type { HintZone } from '../world/LevelTypes.ts';
import { buildCollisionWorld } from '../world/buildCollision.ts';
import { createRunStats, loadRecords, resetRunStats, submitRun } from './GameState.ts';
import type { GameStateName } from './GameState.ts';

/** Most physics steps simulated in one frame; beyond this the game slows down instead. */
const MAX_STEPS = 14;
const MENU_FOV = 58;
const MENU_SPEED = 7.5;

export interface GameOptions {
  /** Fixed graphics quality (overrides the saved setting, disables auto). */
  quality?: QualityName;
  /** Do not start the frame loop; frames are advanced through `tick` (tests). */
  manual?: boolean;
}

export class Game {
  state: GameStateName = 'loading';

  readonly level = createLevel();
  readonly city = generateCity(this.level);
  readonly world = buildCollisionWorld(this.level, this.city.solids);
  readonly player = new PlayerController(this.world);
  readonly tracker = new CheckpointTracker(this.level);
  /** What the physics step reads. Filled from the keyboard (or a test driver). */
  readonly pinput: PlayerInput = createInput();
  readonly settings: Settings = loadSettings();
  readonly stats = createRunStats(this.level.checkpoints.length);
  readonly records = loadRecords(this.level.checkpoints.length);

  readonly renderer: Renderer;
  readonly view: WorldView;
  readonly fp: FirstPersonCamera;
  readonly body: PlayerBody;
  readonly input: Input;
  readonly hud: HUD;
  readonly menu: Menu;
  readonly audio = new AudioManager();

  /** Test hook: called before every physics step and may overwrite `pinput`. */
  driver: ((input: PlayerInput, player: PlayerController) => void) | null = null;
  /** Rolling frame statistics for the performance check. */
  readonly frameStats = { frames: 0, time: 0, worst: 0 };

  private readonly options: GameOptions;
  private readonly flyPath: ClosedPath;
  private flyDistance = 40;
  private flyYaw = 0;
  private flyPitch = 0;
  private flyReady = false;

  private accumulator = 0;
  private lastTime = 0;
  private elapsed = 0;
  private timeScale = 1;
  private fade = 1;
  private fadeTarget = 0;
  private fadeRate = 2;
  /** Seconds since a respawn was triggered; negative when none is pending. */
  private respawnTimer = -1;
  private respawnDelay = 0.3;
  private finishTimer = 0;
  private finishShown = false;
  private finishResult: FinishResult | null = null;
  /** Until this time (ms) a lost pointer lock is re-requested instead of pausing. */
  private lockGraceUntil = 0;
  private autoQuality: QualityName = 'high';
  private currentHint: HintZone | null = null;
  private readonly look = { x: 0, y: 0 };
  private readonly gripL = new THREE.Vector3();
  private readonly gripR = new THREE.Vector3();
  private readonly tmpA = { x: 0, y: 0, z: 0 };
  private readonly tmpB = { x: 0, y: 0, z: 0 };

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, options: GameOptions = {}) {
    this.options = options;
    this.player.setWorld(this.world, this.level.ziplines);
    this.flyPath = new ClosedPath(this.level.flyPath);

    this.renderer = new Renderer(canvas);
    this.autoQuality = this.renderer.suggestQuality();
    this.fp = new FirstPersonCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this.view = new WorldView(this.renderer.three, this.level, this.city);
    this.body = new PlayerBody(this.view.scene, this.fp.camera);
    this.view.scene.add(this.fp.camera);
    this.renderer.onQualityChange = () => this.applyShadowQuality();

    this.input = new Input(canvas);
    this.input.onLockChange = (locked) => this.onLockChange(locked);
    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => this.resume(true),
      onRestartRun: () => this.startRun(),
      onQuit: () => this.toMenu(),
      onSettingsChanged: () => this.applySettings(),
      onClick: () => {
        this.audio.unlock();
        this.audio.click();
      },
    });

    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener('blur', () => this.pause());
    // Clicking the view while running recaptures the mouse if the lock was lost.
    canvas.addEventListener('click', () => {
      if (this.state === 'playing' && !this.input.locked && !this.input.dragLook) void this.input.requestLock();
    });

    this.resize();
    this.applySettings();
    this.respawnNow();
    this.menu.showMain(this.records.best);
    this.hud.setBest(this.records.best);
    this.hud.setFade(0);
    this.fade = 0;
    this.updateMenuCamera(0);
  }

  // =========================================================================== boot

  /** Compiles the shaders, shows the title screen and starts the frame loop. */
  async start(): Promise<void> {
    try {
      await this.renderer.three.compileAsync(this.view.scene, this.fp.camera);
    } catch {
      // Not fatal: shaders will simply compile on first use.
    }
    this.state = 'menu';
    this.lastTime = performance.now();
    this.tick(0);
    this.menu.setReady();
    if (!this.options.manual) requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const dt = clamp((now - this.lastTime) / 1000, 0, 0.1);
    this.lastTime = now;
    this.tick(dt);
  };

  // ======================================================================= settings

  private applySettings(): void {
    const s = this.settings;
    this.fp.baseFov = verticalFov(s.fov);
    this.fp.motion = s.reduceMotion ? 0.3 : 1;
    this.audio.setVolume(s.volume);
    if (this.options.quality) this.renderer.setQuality(this.options.quality, false);
    else if (s.quality === 'auto') this.renderer.setQuality(this.autoQuality, true);
    else this.renderer.setQuality(s.quality, false);
    this.applyShadowQuality();
    saveSettings(s);
  }

  private applyShadowQuality(): void {
    this.view.configureShadows(this.renderer.profile.shadowSize, this.fp.baseFov + MAX_FOV_KICK + 1);
  }

  private resize(): void {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.renderer.resize(w, h);
    this.fp.setAspect(w / h);
    this.body.setAspect(w / h);
  }

  // ==================================================================== run control

  /** Starts a fresh run from the first checkpoint. Must be called from a user gesture. */
  startRun(): void {
    this.audio.unlock();
    this.audio.setMuted(false);
    this.audio.start();
    this.tracker.reset();
    resetRunStats(this.stats);
    this.stats.splits[0] = 0;
    this.respawnNow();
    this.view.setCheckpoint(0);
    this.hud.reset();
    this.hud.setBest(this.records.best);
    this.hud.setVisible(true);
    this.updateSectionLabel();
    this.menu.hide();
    this.finishShown = false;
    this.finishResult = null;
    this.timeScale = 1;
    this.respawnTimer = -1;
    this.fade = 1;
    this.fadeTarget = 0;
    this.fadeRate = 2.4;
    this.accumulator = 0;
    this.state = 'playing';
    this.input.releaseAll();
    this.input.enabled = true;
    this.capturePointer();
  }

  /** Mouse capture (and fullscreen, if wanted). Has to run inside a user gesture. */
  private capturePointer(): void {
    this.lockGraceUntil = performance.now() + 1500;
    if (this.settings.fullscreen) void this.input.enterFullscreen();
    void this.input.requestLock().then((ok) => {
      if (ok) {
        this.input.dragLook = false;
      } else if (this.state === 'playing' && !this.input.locked) {
        // No pointer lock here (some embedded frames): fall back to drag-to-look.
        this.input.dragLook = true;
        this.hud.showNotice('Mouse capture is unavailable here - hold the left mouse button to look around.', 7);
      }
    });
  }

  private onLockChange(locked: boolean): void {
    if (locked || this.state !== 'playing' || this.input.dragLook) return;
    if (performance.now() < this.lockGraceUntil) {
      // A fullscreen transition can drop the lock right after it was granted: try once more.
      this.lockGraceUntil = 0;
      void this.input.requestLock().then((ok) => {
        if (!ok && this.state === 'playing') this.pause();
      });
      return;
    }
    this.pause();
  }

  pause(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.enabled = false;
    this.input.releaseAll();
    this.input.exitLock();
    this.audio.setMuted(true);
    this.menu.showPause();
  }

  /** Leaves the pause screen; optionally restarts from the checkpoint first. */
  resume(fromCheckpoint = false): void {
    if (this.state !== 'paused') return;
    this.audio.unlock();
    if (this.settings.fullscreen && !document.fullscreenElement) void this.input.enterFullscreen();
    const go = (): void => {
      this.state = 'playing';
      this.input.releaseAll();
      this.input.enabled = true;
      this.audio.setMuted(false);
      this.menu.hide();
      this.lockGraceUntil = performance.now() + 1500;
      this.lastTime = performance.now();
      if (fromCheckpoint) {
        this.stats.resets++;
        this.respawnNow();
        this.fade = 1;
        this.fadeTarget = 0;
        this.fadeRate = 3;
      }
    };
    if (this.input.dragLook) {
      go();
      return;
    }
    void this.input.requestLock().then((ok) => {
      if (this.state !== 'paused') return;
      if (ok) go();
      else this.menu.setPauseNote('The browser needs another click to capture the mouse - press RESUME again.');
    });
  }

  toMenu(): void {
    this.state = 'menu';
    this.input.enabled = false;
    this.input.releaseAll();
    this.input.exitLock();
    this.input.exitFullscreen();
    this.audio.setMuted(false);
    this.hud.setVisible(false);
    this.hud.reset();
    this.fade = 0.6;
    this.fadeTarget = 0;
    this.fadeRate = 1.6;
    this.flyReady = false;
    this.timeScale = 1;
    this.body.setVisible(false);
    this.view.parkTrolley();
    this.menu.showMain(this.records.best);
  }

  private respawnNow(): void {
    const c = this.tracker.active;
    this.player.teleport(c.spawnX, c.spawnY, c.spawnZ);
    this.fp.reset(c.spawnYaw);
    this.pinput.yaw = c.spawnYaw;
    this.pinput.pitch = 0;
    this.input.clearPresses();
    this.input.restartPressed = false;
    this.accumulator = 0;
    this.view.parkTrolley();
    this.body.reset();
  }

  private beginRespawn(fell: boolean): void {
    if (this.respawnTimer >= 0) return;
    this.respawnTimer = 0;
    this.respawnDelay = fell ? 0.34 : 0.13;
    this.fadeTarget = 1;
    this.fadeRate = fell ? 4 : 9;
    if (fell) {
      this.stats.falls++;
      this.audio.fall();
    } else {
      this.stats.resets++;
    }
  }

  private updateSectionLabel(): void {
    const c = this.tracker.active;
    this.hud.setSection(c.section, c.name);
  }

  // ========================================================================= frame

  /** Advances the game by `dt` seconds of real time and renders one frame. */
  tick(dt: number): void {
    this.elapsed += dt;
    if (dt > 0) {
      const f = this.frameStats;
      f.frames++;
      f.time += dt;
      if (dt > f.worst) f.worst = dt;
    }

    this.handleGlobalKeys();
    switch (this.state) {
      case 'playing':
        this.updatePlaying(dt);
        break;
      case 'finished':
        this.updateFinished(dt);
        break;
      case 'menu':
        this.updateMenuCamera(dt);
        break;
      default:
        break;
    }

    this.fade = moveToward(this.fade, this.fadeTarget, this.fadeRate * dt);
    this.hud.setFade(this.fade);
    this.hud.update(dt);
    this.view.update(this.elapsed);

    const inRun = this.state === 'playing' || this.state === 'finished';
    this.audio.update(this.player, inRun);
    this.renderer.post.rush = inRun ? this.fp.rush * 0.9 : 0;
    this.renderer.render(this.view.scene, this.fp.camera);

    const lowered = this.renderer.monitor(dt);
    if (lowered) {
      this.autoQuality = lowered;
      if (inRun) this.hud.showNotice(`Graphics lowered to ${lowered} to keep the frame rate up.`);
    }
  }

  private handleGlobalKeys(): void {
    const input = this.input;
    if (input.escapePressed) {
      input.escapePressed = false;
      if (this.state === 'playing') this.pause();
    }
    if (input.pauseTogglePressed) {
      input.pauseTogglePressed = false;
      if (this.state === 'playing') this.pause();
      else if (this.state === 'paused') this.resume();
    }
  }

  // ----------------------------------------------------------------------- playing

  private readInput(): void {
    const input = this.input;
    const p = this.pinput;
    input.consumeLook(this.look);
    this.fp.applyLook(this.look.x, this.look.y, this.settings.sensitivity, this.settings.invertY);
    p.moveX = input.moveX;
    p.moveZ = input.moveZ;
    p.sprint = input.sprint;
    p.jumpHeld = input.jumpHeld;
    p.crouchHeld = input.slideHeld;
    if (input.jumpPressed) p.jumpPressed = true;
    if (input.slidePressed) p.crouchPressed = true;
    if (input.interactPressed) p.interactPressed = true;
    input.clearPresses();
    p.yaw = this.fp.yaw;
    p.pitch = this.fp.pitch;
  }

  private updatePlaying(dt: number): void {
    this.readInput();
    if (this.input.restartPressed) {
      this.input.restartPressed = false;
      this.beginRespawn(false);
    }

    this.simulate(dt);

    if (this.respawnTimer >= 0) {
      this.respawnTimer += dt;
      if (this.respawnTimer >= this.respawnDelay && this.fade >= 0.92) {
        this.respawnNow();
        this.audio.respawn();
        this.respawnTimer = -1;
        this.fadeTarget = 0;
        this.fadeRate = 3.2;
      }
    }

    this.presentPlayer(dt);
    this.updateHud();
  }

  /** Runs as many fixed physics steps as the elapsed time calls for. */
  private simulate(dt: number): void {
    const player = this.player;
    const p = this.pinput;
    this.accumulator += dt * this.timeScale;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS) {
      this.accumulator -= FIXED_DT;
      steps++;
      if (this.driver) {
        this.driver(p, player);
        this.fp.yaw = p.yaw;
        this.fp.pitch = p.pitch;
      }
      // The clock starts with the first input of the run, so reading the hints is free.
      if (!this.stats.running && this.stats.time === 0 && this.state === 'playing') {
        if (p.moveX !== 0 || p.moveZ !== 0 || p.jumpPressed || p.crouchPressed || p.interactPressed) this.stats.running = true;
      }
      player.update(p, FIXED_DT);
      p.jumpPressed = false;
      p.crouchPressed = false;
      p.interactPressed = false;

      for (const e of player.events) {
        this.fp.handleEvent(e);
        this.audio.handleEvent(e);
        this.body.handleEvent(e);
      }
      player.events.length = 0;

      if (this.state !== 'playing') continue;
      if (this.stats.running) this.stats.time += FIXED_DT;
      if (player.speed > this.stats.topSpeed) this.stats.topSpeed = player.speed;

      const b = player.body;
      const reached = this.tracker.update(b.x, b.y, b.z);
      if (reached) {
        this.stats.splits[reached.index] = this.stats.time;
        const bestSplit = this.records.splits ? this.records.splits[reached.index] : -1;
        const delta = bestSplit !== undefined && bestSplit >= 0 ? this.stats.time - bestSplit : null;
        const title = reached.startsSection ? `${reached.section.toString().padStart(2, '0')}  ${reached.name}` : 'CHECKPOINT';
        this.hud.checkpoint(title, this.stats.time, delta);
        this.audio.checkpoint();
        this.view.setCheckpoint(reached.index);
        this.updateSectionLabel();
      }
      if (this.tracker.inFinish(b.x, b.y, b.z)) {
        this.finishRun();
      } else if (this.respawnTimer < 0 && this.tracker.isOutOfBounds(b.y)) {
        this.beginRespawn(true);
      }
    }
    // Too far behind (a long hitch): drop the backlog rather than fast-forwarding.
    if (steps === MAX_STEPS) this.accumulator = 0;
  }

  private presentPlayer(dt: number): void {
    const alpha = clamp(this.accumulator / FIXED_DT, 0, 1);
    this.fp.update(this.player, alpha, dt);
    const zip = this.player.zip;
    if (zip) {
      // The trolley rides a little ahead of the rider, so the hands on its bar are in view.
      this.view.placeTrolley(zip, this.player.zipDist - this.player.zipSpeed * FIXED_DT * (1 - alpha) + 0.34);
      this.view.getGrips(this.gripL, this.gripR);
      this.body.setGrips(this.gripL, this.gripR);
    } else {
      this.body.setGrips(null, null);
    }
    this.body.update(this.player, this.fp, alpha, dt);
  }

  private updateHud(): void {
    const player = this.player;
    const b = player.body;
    this.hud.setTime(this.stats.time, this.stats.running);
    this.hud.setSpeed(player.speed, player.flow);
    this.hud.setPrompt(this.respawnTimer < 0 ? player.prompt : null);

    // Contextual hint for the area the player is in.
    let hint = this.currentHint;
    if (!hint || !this.insideHint(hint, b.x, b.y, b.z)) {
      hint = null;
      for (const h of this.level.hints) {
        if (this.insideHint(h, b.x, b.y, b.z)) {
          hint = h;
          break;
        }
      }
      this.currentHint = hint;
    }
    this.hud.setHint(hint ? hint.text : null);
  }

  private insideHint(h: HintZone, x: number, y: number, z: number): boolean {
    return x >= h.minX && x <= h.maxX && z >= h.minZ && z <= h.maxZ && y >= h.minY && y <= h.maxY;
  }

  // ------------------------------------------------------------------------ finish

  private finishRun(): void {
    if (this.state !== 'playing') return;
    this.state = 'finished';
    this.stats.running = false;
    this.finishTimer = 0;
    this.finishShown = false;
    this.timeScale = 0.3;
    this.audio.finish();
    this.hud.setHint(null);
    this.hud.setPrompt(null);
    this.hud.setTime(this.stats.time, true);

    const time = this.stats.time;
    const previousBest = this.records.best;
    const previousSections = this.records.splits && previousBest !== null ? this.sectionTimes(this.records.splits, previousBest) : null;
    const sections = this.sectionTimes(this.stats.splits, time);
    const names = new Map<number, string>();
    for (const c of this.level.checkpoints) if (!names.has(c.section)) names.set(c.section, c.name);
    const results: SectionResult[] = sections.map((t, i) => ({
      index: i + 1,
      name: names.get(i + 1) ?? '',
      time: t,
      delta: previousSections ? t - previousSections[i] : null,
    }));
    const newBest = submitRun(this.records, time, this.stats.splits);
    this.finishResult = {
      time,
      previousBest,
      newBest,
      sections: results,
      falls: this.stats.falls,
      resets: this.stats.resets,
      topSpeed: this.stats.topSpeed,
    };
  }

  /** Time spent in each section, from checkpoint times and the finish time. */
  private sectionTimes(splits: number[], finish: number): number[] {
    const cps = this.level.checkpoints;
    let count = 0;
    for (const c of cps) count = Math.max(count, c.section);
    // Start time of each section (the first checkpoint of a section marks its start).
    const starts = new Array<number>(count + 1).fill(-1);
    starts[0] = 0;
    for (const c of cps) {
      const i = c.section - 1;
      if (c.startsSection && starts[i] < 0 && splits[c.index] >= 0) starts[i] = splits[c.index];
    }
    starts[count] = finish;
    // A checkpoint that was never touched: its section starts where the next one does.
    for (let i = count - 1; i >= 0; i--) if (starts[i] < 0) starts[i] = starts[i + 1];
    const out: number[] = [];
    for (let i = 0; i < count; i++) out.push(Math.max(0, starts[i + 1] - starts[i]));
    return out;
  }

  private updateFinished(dt: number): void {
    this.finishTimer += dt;
    // Carry the momentum through the gate in slow motion, then ease to a stop.
    this.timeScale = damp(this.timeScale, 1, 1.2, dt);
    const p = this.pinput;
    if (this.finishTimer > 0.8) {
      p.moveX = 0;
      p.moveZ = 0;
      p.sprint = false;
      p.jumpHeld = false;
      p.crouchHeld = false;
    }
    p.jumpPressed = false;
    p.crouchPressed = false;
    p.interactPressed = false;
    this.input.consumeLook(this.look);
    this.simulate(dt);
    this.presentPlayer(dt);
    this.hud.setSpeed(this.player.speed, this.player.flow);

    if (!this.finishShown && this.finishTimer > 1.25 && this.finishResult) {
      this.finishShown = true;
      this.input.enabled = false;
      this.input.releaseAll();
      this.input.exitLock();
      this.hud.setVisible(false);
      this.menu.showFinish(this.finishResult);
    }
  }

  // -------------------------------------------------------------------------- menu

  /** Slow fly-through of the course behind the title screen. */
  private updateMenuCamera(dt: number): void {
    this.flyDistance += dt * MENU_SPEED;
    const a = this.flyPath.atDistance(this.flyDistance, this.tmpA);
    const b = this.flyPath.atDistance(this.flyDistance + 16, this.tmpB);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz)) - 0.07;
    let turn = 0;
    if (!this.flyReady) {
      this.flyReady = true;
      this.flyYaw = yaw;
      this.flyPitch = pitch;
    } else {
      let d = (yaw - this.flyYaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      const k = 1 - Math.exp(-2.2 * dt);
      turn = dt > 0 ? (d * k) / dt : 0;
      this.flyYaw += d * k;
      this.flyPitch += (pitch - this.flyPitch) * k;
    }
    const cam = this.fp.camera;
    cam.position.set(a.x, a.y, a.z);
    cam.rotation.set(this.flyPitch, this.flyYaw, clamp(turn * 0.22, -0.16, 0.16), 'YXZ');
    if (cam.fov !== MENU_FOV) {
      cam.fov = MENU_FOV;
      cam.updateProjectionMatrix();
    }
    this.body.setVisible(false);
  }
}
