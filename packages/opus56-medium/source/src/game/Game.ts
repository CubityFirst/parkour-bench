import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { Input } from '../core/Input.ts';
import { loadBest, loadSettings, saveBest, saveSettings } from '../core/Settings.ts';
import { STEP_DT } from '../player/config.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { PlayerController } from '../player/PlayerController.ts';
import type { MoveCommand } from '../player/PlayerController.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { Checkpoints } from '../world/Checkpoints.ts';
import { Level } from '../world/Level.ts';
import { GameState } from './GameState.ts';

/** Longest frame simulated in full; anything slower drops time instead of spiralling. */
const MAX_FRAME = 0.1;
const IDLE: MoveCommand = {
  forward: 0, right: 0, sprint: false, jumpHeld: false, slideHeld: false,
  jumpPressed: false, slidePressed: false, usePressed: false,
};

/** Wires input, simulation, rendering and screens together. */
export class Game {
  readonly state = new GameState();
  readonly player: PlayerController;
  readonly view = new FirstPersonCamera();
  readonly renderer: THREE.WebGLRenderer;
  private readonly level: Level;
  private readonly checkpoints: Checkpoints;
  private readonly body = new PlayerBody();
  private readonly input: Input;
  private readonly audio = new AudioManager();
  private readonly settings = loadSettings();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly timer = new THREE.Timer();
  private readonly previous = new THREE.Vector3();
  private readonly feet = new THREE.Vector3();
  private accumulator = 0;
  private elapsed = 0;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.level = new Level(this.renderer);
    this.player = new PlayerController(this.level.collision, this.level.course.lines);
    this.checkpoints = new Checkpoints(this.level.course);
    this.view.camera.add(this.body.arms);
    this.level.scene.add(this.view.camera, this.body.legs);
    this.player.onEvent = (event, strength) => {
      this.audio.play(event, strength);
      this.view.react(event, strength);
    };

    this.input = new Input(canvas);
    this.input.onLockChange = (locked) => this.lockChanged(locked);
    this.input.onLockError = () => this.lockFailed();
    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.settings, {
      start: () => { this.resetRun(); this.capture(); },
      resume: () => this.capture(),
      restart: () => { this.resetRun(); this.capture(); },
      quit: () => this.toMenu(),
      settings: (s) => { saveSettings(s); this.applySettings(); },
    });
    this.applySettings();
    this.resize();
    addEventListener('resize', () => this.resize());
    this.toMenu();
    this.renderer.compile(this.level.scene, this.view.camera);
    this.timer.connect(document);
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  private applySettings(): void {
    this.view.reducedMotion = this.settings.reducedMotion;
    this.audio.setVolume(this.settings.volume);
  }

  private resize(): void {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.view.camera.aspect = innerWidth / innerHeight;
    this.view.camera.updateProjectionMatrix();
  }

  // --- Phases ---------------------------------------------------------------

  private capture(): void {
    this.audio.unlock();
    void this.input.capture(this.settings.fullscreen);
  }

  private lockChanged(locked: boolean): void {
    if (locked) {
      this.state.phase = 'playing';
      this.input.active = true;
      this.accumulator = 0;
      this.menu.hide();
      this.hud.setVisible(true);
    } else if (this.state.phase === 'playing') {
      this.pause();
    }
  }

  private lockFailed(): void {
    if (this.state.phase === 'playing') return;
    this.pause('The browser refused the mouse. Wait a second, then press Resume.');
  }

  private pause(notice = ''): void {
    this.state.phase = 'paused';
    this.input.active = false;
    this.audio.suspend();
    this.hud.setVisible(false);
    this.menu.pause(notice);
  }

  private toMenu(): void {
    this.state.phase = 'menu';
    this.resetRun();
    this.hud.setVisible(false);
    this.menu.main(loadBest()?.time ?? null);
  }

  private resetRun(): void {
    this.state.resetRun();
    this.checkpoints.reset();
    this.hud.clear();
    this.respawn();
  }

  private respawn(): void {
    const c = this.checkpoints.current;
    this.player.respawn(c.spawn.x, c.spawn.y, c.spawn.z);
    this.previous.copy(this.player.position);
    this.view.reset(c.yaw);
    this.body.snap();
    this.accumulator = 0;
  }

  private finish(): void {
    const { state } = this;
    state.phase = 'finished';
    state.running = false;
    this.input.active = false;
    this.input.release();
    this.audio.finish();
    this.audio.quiet();
    const previous = loadBest();
    if (!previous || state.time < previous.time) saveBest({ time: state.time, splits: state.splits });
    this.hud.setVisible(false);
    this.menu.finish({
      time: state.time, falls: state.falls,
      previous: previous?.time ?? null, best: Math.min(state.time, previous?.time ?? Infinity),
    });
  }

  // --- Frame ------------------------------------------------------------------

  private frame(now: number): void {
    this.timer.update(now);
    const dt = Math.min(this.timer.getDelta(), MAX_FRAME);
    this.elapsed += dt;
    const phase = this.state.phase;
    if (phase === 'menu') this.frameMenu();
    else if (phase !== 'paused') this.framePlay(dt);
    this.renderer.render(this.level.scene, this.view.camera);
  }

  /** Slow drift over the opening rooftops behind the title. */
  private frameMenu(): void {
    const cam = this.view.camera;
    const t = this.settings.reducedMotion ? 0 : this.elapsed * 0.07;
    this.body.legs.visible = this.body.arms.visible = false;
    cam.position.set(-23 + Math.sin(t) * 3, 10 + Math.sin(t * 1.3) * 0.8, 4 + Math.cos(t) * 3);
    cam.up.set(0, 1, 0);
    cam.lookAt(-13, -2, -46);
    this.level.update(_focus.set(-2, 0, -28), this.elapsed);
  }

  private framePlay(dt: number): void {
    const { player, view, input, state } = this;
    const playing = state.phase === 'playing';
    this.body.legs.visible = this.body.arms.visible = true;
    const look = input.takeLook();
    if (playing) {
      view.look(look.x, look.y, this.settings.sensitivity);
      if (input.takePress('KeyR')) {
        this.respawn();
        this.hud.flash();
      }
    }

    this.accumulator += dt;
    while (this.accumulator >= STEP_DT) {
      this.accumulator -= STEP_DT;
      this.previous.copy(player.position);
      const cmd = state.phase === 'playing' ? input.command() : IDLE;
      input.consumePresses(); // a press belongs to exactly one step
      player.step(STEP_DT, cmd, view.yaw);
      if (state.phase === 'playing') this.advanceRun(cmd);
    }

    const alpha = this.accumulator / STEP_DT;
    this.feet.lerpVectors(this.previous, player.position, alpha);
    const stepped = player.physics.stepOffset;
    player.physics.stepOffset = 0;
    view.update(player, this.feet, stepped, dt);
    this.body.update(player, this.feet, view.yaw, dt, this.elapsed);
    this.level.update(this.feet, this.elapsed);
    if (state.phase === 'playing') {
      this.audio.update(player);
      this.hud.update(state.time, this.checkpoints.hintAt(player.position), player.vaultReady, dt);
    }
  }

  /** Clock, checkpoints, falls and the finish line, checked every physics step. */
  private advanceRun(cmd: MoveCommand): void {
    const { state, player } = this;
    if (!state.running && (cmd.forward || cmd.right || cmd.jumpPressed)) state.running = true;
    if (state.running) state.time += STEP_DT;

    const reached = this.checkpoints.update(player.position);
    if (reached) {
      const i = this.checkpoints.index;
      state.splits[i - 1] = state.time;
      const best = loadBest()?.splits[i - 1];
      this.hud.checkpoint(reached.name, i, this.checkpoints.total - 1, best ? state.time - best : null);
      this.audio.checkpoint();
    }
    if (this.checkpoints.hasFallen(player.position)) {
      state.falls++;
      this.audio.fall();
      this.hud.flash();
      this.respawn();
    } else if (this.checkpoints.hasFinished(player.position)) {
      this.finish();
    }
  }
}

const _focus = new THREE.Vector3();
