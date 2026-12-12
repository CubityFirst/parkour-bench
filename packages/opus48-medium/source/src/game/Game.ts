import * as THREE from "three";
import { CFG } from "../config";
import { Input } from "../core/Input";
import { Level } from "../world/Level";
import { CityGenerator } from "../world/CityGenerator";
import { PlayerController } from "../player/PlayerController";
import { PlayerBody } from "../player/PlayerBody";
import { PlayerMode } from "../player/types";
import { AudioManager } from "../audio/AudioManager";
import { GameState, State } from "./GameState";
import { HUD } from "../ui/HUD";
import { Menu } from "../ui/Menu";

const HINTS: Record<string, string> = {
  Tutorial: "Hold SHIFT to sprint, SPACE to jump. Press E to vault the red duct.",
  "Rooftop Jumps": "Sprint off the edges and jump the gaps — red flags mark them.",
  "Slide Run": "Press CTRL (or C) while sprinting to slide under the red ducts.",
  "The Gap": "Too far to jump! Sprint along the red wall to wall-run across.",
  Combination: "Chain it: vault, wall-run, then slide. Keep your speed.",
  "Final Sprint": "Final stretch — sprint to the big red finish gate!",
};

/** Top-level game: scene, render loop, state flow and system wiring. */
export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private sun!: THREE.DirectionalLight;

  private input: Input;
  private audio = new AudioManager();
  private gameState = new GameState();
  private hud: HUD;
  private menu: Menu;
  private level: Level;
  private player: PlayerController;
  private body: PlayerBody;

  private accumulator = 0;
  private lastTime = 0;
  private shownHints = new Set<string>();

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(
      CFG.fovBase,
      window.innerWidth / window.innerHeight,
      0.05,
      1200
    );
    this.scene.add(this.camera); // so the FP body (camera child) renders

    this.setupSky();
    this.setupLights();

    // World
    this.level = new Level();
    this.scene.add(this.level.group);
    this.scene.add(new CityGenerator(7).group);

    // Input + player
    this.input = new Input(this.renderer.domElement);
    this.player = new PlayerController(this.camera, this.level.collision, this.input, this.audio);
    this.body = new PlayerBody(this.camera);

    // UI
    this.hud = new HUD(container);
    this.menu = new Menu(container, {
      onStart: () => this.startGame(),
      onResume: () => this.resume(),
      onRestart: () => this.restart(),
      onQuit: () => this.toMenu(),
      onSensitivity: (m) => (this.player.cam.sensitivity = CFG.mouseSensitivity * m),
      onReduceMotion: (r) => (this.player.cam.reduceMotion = r),
    });
    // apply persisted settings
    this.player.cam.sensitivity = CFG.mouseSensitivity * this.menu.sensMultiplier;
    this.player.cam.reduceMotion = this.menu.reduceMotion;

    this.player.respawn(this.level.spawnPos, this.level.spawnYaw);

    // Events
    window.addEventListener("resize", this.onResize);
    document.addEventListener("pointerlockchange", this.onLockChange);

    // Boot
    this.menu.showMenu();
    this.gameState.state = State.Menu;
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  // ------------------------------------------------------------- setup
  private setupSky() {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, "#3d85cc");
    g.addColorStop(0.45, "#8ec6f0");
    g.addColorStop(0.8, "#d8ecfb");
    g.addColorStop(1.0, "#eef6fd");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = tex;
    this.scene.fog = new THREE.Fog(0xdcebfb, 70, 340);
  }

  private setupLights() {
    const hemi = new THREE.HemisphereLight(0xcfe6ff, 0xf2f4f6, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e6, 2.1);
    sun.position.set(40, 80, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 220;
    const s = 46;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;
  }

  // ------------------------------------------------------------- state flow
  private startGame() {
    this.audio.init();
    this.beginRun();
  }

  private restart() {
    this.audio.init();
    this.level.checkpoints.reset();
    this.beginRun();
  }

  private beginRun() {
    this.shownHints.clear();
    this.player.respawn(this.level.checkpoints.spawn.spawnPos, this.level.checkpoints.spawn.yaw);
    this.gameState.startRun();
    this.menu.hideAll();
    this.hud.show();
    this.body.setVisible(true);
    this.input.requestLock();
    this.maybeShowSectionHint(true);
  }

  private resume() {
    if (this.gameState.state !== State.Paused) return;
    this.menu.hideAll();
    this.hud.show();
    this.gameState.state = State.Playing;
    this.input.requestLock();
  }

  private pause() {
    if (this.gameState.state !== State.Playing) return;
    this.gameState.state = State.Paused;
    this.menu.showPause();
    this.audio.setWind(0);
  }

  private toMenu() {
    this.gameState.state = State.Menu;
    this.input.exitLock();
    this.hud.hide();
    this.body.setVisible(false);
    this.menu.showMenu();
    this.audio.setWind(0);
  }

  private finishLevel() {
    const isBest = this.gameState.finish();
    this.input.exitLock();
    this.hud.hide();
    this.body.setVisible(false);
    this.audio.setWind(0);
    this.audio.finish();
    this.menu.showFinish(
      GameState.format(this.gameState.runTime),
      GameState.format(this.gameState.bestTime),
      isBest
    );
  }

  private respawnToCheckpoint() {
    const cp = this.level.checkpoints.spawn;
    this.player.respawn(cp.spawnPos, cp.yaw);
    this.hud.flash();
    this.audio.setWind(0);
  }

  private onLockChange = () => {
    if (!document.pointerLockElement && this.gameState.state === State.Playing) {
      this.pause();
    }
  };

  // ------------------------------------------------------------- loop
  private loop = (now: number) => {
    requestAnimationFrame(this.loop);
    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (dt > 0.1) dt = 0.1; // clamp after tab-outs

    // Mouse look once per frame (before physics so wish-dir is current).
    if (this.input.locked && this.gameState.state === State.Playing) {
      this.player.cam.addLook(this.input.mouseDX, this.input.mouseDY);
    }

    if (this.gameState.state === State.Playing) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= CFG.fixedDt && steps < 8) {
        this.player.fixedUpdate(CFG.fixedDt);
        this.gameState.tick(CFG.fixedDt);
        this.accumulator -= CFG.fixedDt;
        steps++;
      }
      if (this.accumulator > CFG.fixedDt * 8) this.accumulator = 0;

      this.postStep();
      if (this.input.pressed("KeyR")) this.respawnToCheckpoint();
    }

    // Camera + body effects at render rate.
    this.player.updateCamera(dt);
    this.body.update(this.player.speed, this.player.grounded, this.player.mode, dt);

    // Sun follows the player for crisp local shadows.
    const p = this.player.pos;
    this.sun.position.set(p.x + 40, p.y + 80, p.z + 30);
    this.sun.target.position.set(p.x, p.y, p.z);

    // HUD + audio.
    if (this.gameState.state === State.Playing) {
      const sec = this.level.sectionAt(p.z);
      const idx = this.level.sections.indexOf(sec) + 1;
      this.hud.update(this.gameState.runTime, this.player.speed, sec.name, idx, dt);
      const windLevel = THREE.MathUtils.clamp(
        (this.player.speed - CFG.walkSpeed) / (CFG.sprintSpeed - CFG.walkSpeed),
        0,
        1
      );
      this.audio.setWind(windLevel);
    }

    this.input.endFrame();
    this.renderer.render(this.scene, this.camera);
  };

  private postStep() {
    const p = this.player.pos;

    // Fall off the world.
    if (p.y < CFG.killY) {
      this.respawnToCheckpoint();
      return;
    }

    // Checkpoints.
    const cp = this.level.checkpoints.test(p);
    if (cp) {
      this.hud.popCheckpoint(cp.name);
      this.audio.checkpoint();
    }

    // Section hint.
    this.maybeShowSectionHint(false);

    // Finish.
    if (
      p.x >= this.level.finishMin.x &&
      p.x <= this.level.finishMax.x &&
      p.y >= this.level.finishMin.y &&
      p.y <= this.level.finishMax.y &&
      p.z >= this.level.finishMin.z &&
      p.z <= this.level.finishMax.z
    ) {
      this.finishLevel();
    }
  }

  private maybeShowSectionHint(force: boolean) {
    const sec = this.level.sectionAt(this.player.pos.z);
    if (force) this.shownHints.clear();
    if (!this.shownHints.has(sec.name)) {
      this.shownHints.add(sec.name);
      const hint = HINTS[sec.name];
      if (hint) this.hud.showHint(hint, 5);
    }
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };
}
