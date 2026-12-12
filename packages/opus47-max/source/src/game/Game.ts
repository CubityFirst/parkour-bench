import * as THREE from "three";
import { AudioManager } from "../audio/AudioManager";
import { InputManager } from "../player/Input";
import { PlayerBody } from "../player/PlayerBody";
import { PlayerController } from "../player/PlayerController";
import {
  PLAYER_STAND_HEIGHT,
  SPRINT_SPEED,
  WALK_SPEED,
} from "../player/PlayerPhysics";
import { HUD } from "../ui/HUD";
import { Menu } from "../ui/Menu";
import { CollisionWorld } from "../world/CollisionWorld";
import { buildLevel, LevelBuildResult } from "../world/Level";
import { buildSky } from "../world/Sky";
import { GameState } from "./GameState";

const FIXED_DT = 1 / 120;
const MAX_ACCUM = 0.1;

export class Game {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private world: CollisionWorld;
  private level!: LevelBuildResult;
  private updateSun!: (center: THREE.Vector3) => void;
  private player!: PlayerController;
  private body!: PlayerBody;
  private input: InputManager;
  private audio: AudioManager;
  private hud: HUD;
  private menu: Menu;
  private state: GameState;

  private accumulator = 0;
  private lastT = performance.now();
  private running = false;

  private firstTimeHintShown = false;
  private sectionHintShown: Record<string, boolean> = {};

  constructor() {
    this.canvas = document.getElementById("view") as HTMLCanvasElement;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0xcadbea, 1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();

    this.world = new CollisionWorld();
    this.world.killY = -18;

    this.state = new GameState();
    this.input = new InputManager(this.canvas);
    this.audio = new AudioManager();
    this.hud = new HUD();
    this.menu = new Menu(this.state.settings, {
      onStart: () => this.start(),
      onResume: () => this.resume(),
      onRestartRun: () => { this.resume(); this.respawnAtCheckpoint(); },
      onRestartLevel: () => { this.resume(); this.respawnAtStart(); this.state.reset(); },
      onQuitToMenu: () => this.quitToMenu(),
      onFinishRetry: () => { this.respawnAtStart(); this.state.reset(); this.resume(); },
      onSensitivityChange: (v) => {
        this.state.settings.sensitivity = v;
        if (this.player) this.player.camera.config.sensitivity = v;
        this.state.saveSettings();
      },
      onMotionChange: (on) => {
        this.state.settings.cameraMotion = on;
        if (this.player) this.player.camera.config.motionEnabled = on;
        this.state.saveSettings();
      },
    });

    this.input.onPauseToggle = () => {
      if (this.state.mode === "playing") this.pause();
      else if (this.state.mode === "paused" || this.state.mode === "unfocused") this.resume();
    };

    window.addEventListener("resize", this.onResize);
  }

  async boot(): Promise<void> {
    this.menu.setLoading(0.05, "building city…");
    await this.nextFrame();

    const { updateSun } = buildSky(this.scene);
    this.updateSun = updateSun;

    this.menu.setLoading(0.3, "building rooftops…");
    await this.nextFrame();

    this.level = buildLevel(this.scene, this.world);

    this.menu.setLoading(0.75, "preparing runner…");
    await this.nextFrame();

    this.player = new PlayerController(
      this.world,
      window.innerWidth / window.innerHeight,
      {
        onJump: () => this.audio.playJump(),
        onLand: (impact) => this.audio.playLand(impact),
        onFootstep: (fast) => this.audio.playFootstep(fast),
        onSlideStart: () => this.audio.startSlide(),
        onWallStart: () => this.audio.playFootstep(true),
        onVault: () => this.audio.playFootstep(false),
        onDeath: () => this.respawnAtCheckpoint(),
      },
      this.state.settings.sensitivity,
      this.state.settings.cameraMotion,
    );
    this.player.respawnAt(this.level.startPosition, this.level.startYaw);

    this.body = new PlayerBody();
    this.body.attachToCamera(this.player.camera.camera);
    this.scene.add(this.player.camera.camera);

    this.menu.setLoading(1, "ready");
    await this.nextFrame();
    await this.wait(200);
    this.menu.setLoading(null);
    this.menu.showMenu();

    // Begin render loop (physics only runs in play mode)
    this.running = true;
    this.lastT = performance.now();
    requestAnimationFrame(this.frame);
  }

  // ---------- Loop ----------
  private frame = (t: number) => {
    if (!this.running) return;
    requestAnimationFrame(this.frame);

    const dtRaw = Math.min(0.1, (t - this.lastT) / 1000);
    this.lastT = t;

    const playing = this.state.mode === "playing";

    if (playing) {
      // Fixed timestep physics
      this.accumulator += dtRaw;
      if (this.accumulator > MAX_ACCUM) this.accumulator = MAX_ACCUM;
      while (this.accumulator >= FIXED_DT) {
        this.player.tickPhysics(FIXED_DT, performance.now() / 1000, this.input);
        this.accumulator -= FIXED_DT;
      }
      this.state.runTime += dtRaw;
      // Checkpoint / finish detection
      this.checkTriggers();
      // Restart key
      if (this.input.state.restart) {
        this.respawnAtCheckpoint();
      }
      // HUD
      this.updateHUD();
      // Audio
      this.audio.updateWind(this.player.player.horizontalSpeed(), SPRINT_SPEED);
      // Slide loop cues
      if (this.player.player.state === "slide") {
        // (sliding sound already started on slide event)
      } else {
        this.audio.stopSlide();
      }
    }

    // Visual updates (camera, body) run every frame
    if (this.player) {
      this.player.updateFrame(dtRaw);
      this.body.update(dtRaw, this.player.player);
      this.updateSun(this.player.player.position);
    }

    this.renderer.render(this.scene, this.player.camera.camera);
  };

  private onResize = () => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.player) this.player.camera.setAspect(window.innerWidth / window.innerHeight);
  };

  // ---------- Transitions ----------
  async start(): Promise<void> {
    this.audio.ensure();
    this.state.reset();
    this.respawnAtStart();
    this.menu.hideMenu();
    this.menu.hideFinish();
    this.hud.show();
    this.hud.setTimer(0);
    this.state.mode = "playing";
    this.input.enable();
    this.lockPointer();
    this.firstTimeHintShown = false;
    this.sectionHintShown = {};
    this.showStartupHints();
  }

  resume(): void {
    if (this.state.mode === "menu" || this.state.mode === "finished") return;
    this.menu.hidePause();
    this.menu.hideFocusPrompt();
    this.state.mode = "playing";
    this.input.enable();
    this.lockPointer();
  }

  pause(): void {
    if (this.state.mode === "finished") return;
    if (this.state.mode === "menu") return;
    this.state.mode = "paused";
    this.menu.showPause();
    this.input.disable();
    this.input.releasePointerLock();
    this.audio.stopSlide();
    this.audio.stopWind();
  }

  quitToMenu(): void {
    this.state.mode = "menu";
    this.menu.hidePause();
    this.menu.hideFinish();
    this.menu.showMenu();
    this.hud.hide();
    this.input.disable();
    this.input.releasePointerLock();
    this.audio.stopAll();
  }

  private respawnAtStart(): void {
    this.state.lastCheckpointTime = 0;
    this.state.activeCheckpoint = -1;
    this.state.runTime = 0;
    this.player.respawnAt(this.level.startPosition, this.level.startYaw);
    this.hud.setStateTag("");
    this.hud.clearHint();
  }

  private respawnAtCheckpoint(): void {
    if (this.state.activeCheckpoint < 0) {
      this.respawnAtStart();
      this.hud.toast("RESPAWN");
      return;
    }
    const cp = this.level.checkpoints.getActive(this.state.activeCheckpoint);
    if (!cp) {
      this.respawnAtStart();
      return;
    }
    this.player.respawnAt(cp.position, cp.yaw);
    this.state.runTime = this.state.lastCheckpointTime;
    this.hud.setStateTag("");
    this.hud.toast("RESPAWN");
    this.audio.stopSlide();
  }

  // ---------- Updates ----------
  private checkTriggers(): void {
    const p = this.player.player;
    const cp = this.level.checkpoints.checkTrigger(p.aabbMin, p.aabbMax, this.state.activeCheckpoint);
    if (cp) {
      if (cp.isFinish) {
        this.onFinish();
      } else {
        this.state.activeCheckpoint = cp.id;
        this.state.lastCheckpointTime = this.state.runTime;
        this.audio.playCheckpoint();
        this.hud.toast("CHECKPOINT");
      }
    }
  }

  private onFinish(): void {
    const t = this.state.runTime;
    const { pb, delta } = this.state.commitBest(t);
    this.audio.playFinish();
    this.audio.stopAll();
    this.state.mode = "finished";
    this.input.disable();
    this.input.releasePointerLock();
    this.hud.hide();
    this.menu.showFinish(t, this.state.bestTime, pb, delta);
  }

  private updateHUD(): void {
    this.hud.setTimer(this.state.runTime);
    const pz = this.player.player.position.z;
    // Find section
    let label = "";
    for (const s of this.level.sectionLabels) {
      if (pz <= s.z + 0.5) label = s.label;
    }
    this.hud.setSection(label);

    const p = this.player.player;
    const sp = p.horizontalSpeed();
    this.hud.setSpeed(sp, this.stateReadable(p.state));

    // Live state tag (e.g. WALL RUN, SLIDE, VAULT)
    let tag = "";
    switch (p.state) {
      case "slide": tag = "SLIDE"; break;
      case "wallrun": tag = "WALL RUN"; break;
      case "vault": tag = "VAULT"; break;
      case "mantle": tag = "MANTLE"; break;
      case "air":
        if (p.velocity.y > 2) tag = "JUMP";
        else if (p.velocity.y < -4) tag = "FALLING";
        break;
      default:
        if (sp > WALK_SPEED * 1.05) tag = "SPRINT";
    }
    this.hud.setStateTag(tag);

    // Section hints
    const section = label;
    if (section && !this.sectionHintShown[section]) {
      this.sectionHintShown[section] = true;
      const map: Record<string, string> = {
        "02 · ROOFTOP JUMPS": "sprint + jump across the rooftops",
        "03 · SLIDE TUNNEL": "hold ctrl while sprinting to slide under",
        "04 · WALL RUN": "jump into the red wall while sprinting",
        "05 · PARKOUR COMBO": "vault, mantle, slide, sprint — chain it",
        "06 · FINAL SPRINT": "clear the last jumps and hit the gate",
      };
      if (map[section]) this.hud.hint(map[section], 3600);
    }
  }

  private stateReadable(s: string): string {
    if (s === "ground") return "RUN";
    return s;
  }

  // ---------- Pointer lock / focus ----------
  private lockPointer(): void {
    this.input.enable();
    this.input.requestPointerLock();
    // Watch for lock being lost (user Esc-ed out in the middle)
    setTimeout(() => {
      if (this.state.mode === "playing" && !this.input.isPointerLocked()) {
        // Show focus prompt — browser blocked lock; user must click
        this.state.mode = "unfocused";
        this.menu.showFocusPrompt();
      }
    }, 120);
    // Monitor loss of focus live
    document.addEventListener("pointerlockchange", this.onPointerLockChange);
  }

  private onPointerLockChange = () => {
    if (!this.input.isPointerLocked() && this.state.mode === "playing") {
      this.state.mode = "unfocused";
      this.menu.showFocusPrompt();
      this.input.disable();
    } else if (this.input.isPointerLocked() && this.state.mode === "unfocused") {
      this.state.mode = "playing";
      this.menu.hideFocusPrompt();
      this.input.enable();
    }
  };

  // ---------- Startup hints ----------
  private showStartupHints(): void {
    if (this.firstTimeHintShown) return;
    this.firstTimeHintShown = true;
    this.hud.hint("WASD to move · shift to sprint · space to jump · ctrl to slide", 5500);
  }

  // ---------- helpers ----------
  private nextFrame(): Promise<void> {
    return new Promise(r => requestAnimationFrame(() => r()));
  }
  private wait(ms: number): Promise<void> {
    return new Promise(r => setTimeout(r, ms));
  }
}

// Keep tsc happy about unused symbol imports
export const _unused = PLAYER_STAND_HEIGHT;
