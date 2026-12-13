import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GameState } from "./GameState";
import { Input } from "../input/Input";
import { PlayerController } from "../player/PlayerController";
import { AudioManager } from "../audio/AudioManager";
import { HUD } from "../ui/HUD";
import { Menu } from "../ui/Menu";
import { CollisionWorld } from "../world/CollisionWorld";
import { buildLevelData, buildLevelScene, LevelData } from "../world/Level";
import { buildCity } from "../world/CityGenerator";
import { formatTime, clamp } from "../util/math";
import { v3, V3 } from "../util/vec";

const FIXED_DT = 1 / 120;
const MAX_STEPS = 8;

export interface RFDebug {
  pos(): V3;
  vel(): V3;
  onGround(): boolean;
  sliding(): boolean;
  wallrun(): boolean;
  hSpeed(): number;
  phase(): string;
  time(): number;
  checkpoint(): number;
  best(): number | null;
  teleport(x: number, y: number, z: number, fx?: number, fz?: number): void;
}

/** Boots rendering, simulation and UI; owns the main loop. */
export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private controller: PlayerController;
  private input = new Input();
  private audio = new AudioManager();
  private hud = new HUD();
  private menu: Menu;
  private state = new GameState();
  private level: LevelData;

  private sun: THREE.DirectionalLight;
  private accum = 0;
  private lastT = 0;
  private dyingTimer = 0;
  private footAcc = 0;
  private lastFeet: V3 = v3();
  private currentHintId: string | null = null;
  private raf = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      // Keep the backbuffer readable so canvas snapshots (screenshots,
      // headless test probes) work; negligible cost for this scene.
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene.background = new THREE.Color(0xa9d4ea);
    this.scene.fog = new THREE.Fog(0xbcd9e8, 320, 1150);

    // Environment reflections (for glass) — generated, no assets.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lights.
    const hemi = new THREE.HemisphereLight(0xcfe8f7, 0xd9dcdf, 0.65);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff3e0, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -55;
    sc.right = 55;
    sc.top = 55;
    sc.bottom = -55;
    sc.near = 20;
    sc.far = 320;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target);

    // World.
    this.level = buildLevelData();
    const world = new CollisionWorld(this.level.colliders);
    this.scene.add(buildLevelScene(this.level));
    this.scene.add(buildCity().group);

    // Player (camera is a child of the scene; the visible body rides the cam).
    this.controller = new PlayerController(world);
    this.scene.add(this.controller.camera.camera);
    this.controller.camera.camera.add(this.controller.body.group);

    // Input & wiring.
    this.input.attach(canvas);
    this.input.onLockChange((locked) => {
      if (!locked && this.state.phase === "playing") this.pause();
    });
    this.menu = new Menu({
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestart: () => this.startRun(),
      onToMenu: () => this.toMenu(),
      onSensitivity: (v) => {
        this.controller.camera.sensitivity = clamp(v, 0.2, 3);
      },
      onMotionReduce: (v) => {
        this.controller.camera.motionReduce = v;
      },
      onSound: (v) => {
        this.audio.setEnabled(v);
        this.hud.setMutedTag(!v);
      },
    });
    this.controller.camera.sensitivity = this.menu.sensitivity;
    this.controller.camera.motionReduce = this.menu.motionReduce;
    this.audio.setEnabled(this.menu.sound);

    // Global keys (pause / mute / restart / re-lock).
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyM") {
        this.menu.sound = !this.menu.sound;
        this.menu.setSound(this.menu.sound);
        this.audio.setEnabled(this.menu.sound);
        this.hud.setMutedTag(!this.menu.sound);
      }
      if (this.state.phase === "playing" && !this.dyingTimer) {
        if (e.code === "Escape") this.pause();
        if (e.code === "KeyR") this.respawnAtCheckpoint();
      } else if (this.state.phase === "paused" && e.code === "Escape") {
        this.resume();
      }
    });
    canvas.addEventListener("click", () => {
      if (this.state.phase === "playing" && !this.input.pointerLocked) {
        this.input.requestLock();
      }
    });
    window.addEventListener("blur", () => {
      if (this.state.phase === "playing") this.pause();
    });
    window.addEventListener("resize", () => this.onResize());
    this.onResize();

    // Menu best-time line.
    if (this.state.bestTime !== null) {
      this.menu.setBestLine(`BEST RUN: ${formatTime(this.state.bestTime)}`);
    }

    // Debug / headless-test hook (state reader + teleport only).
    const dbg: RFDebug = {
      pos: () => this.controller.feet(),
      vel: () => v3(this.controller.physics.vel.x, this.controller.physics.vel.y, this.controller.physics.vel.z),
      onGround: () => this.controller.physics.onGround,
      sliding: () => this.controller.physics.sliding,
      wallrun: () => this.controller.physics.wallActive,
      hSpeed: () => this.controller.physics.hSpeed,
      phase: () => this.state.phase,
      time: () => this.state.runTime,
      checkpoint: () => this.state.checkpointIndex,
      best: () => this.state.bestTime,
      teleport: (x, y, z, fx = 1, fz = 0) => {
        this.controller.spawn(v3(x, y, z), fx, fz);
      },
    };
    (window as unknown as { __RF__: RFDebug }).__RF__ = dbg;

    // Boot note removed; menu is shown by Menu constructor.
    this.menu.show("menu");
    this.hud.show(true);
    this.hud.setTimer("0:00.00");

    this.lastT = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------------------------------------------------------------- lifecycle

  startRun(): void {
    this.audio.ensure();
    this.state.resetRun();
    this.state.start();
    this.dyingTimer = 0;
    this.footAcc = 0;
    this.controller.spawn(this.level.spawn.pos, this.level.spawn.faceX, this.level.spawn.faceZ);
    this.controller.body.group.visible = true;
    this.lastFeet = this.controller.feet();
    this.menu.show(null);
    this.hud.show(true);
    this.hud.fade(0);
    this.hud.setTimer("0:00.00");
    this.input.requestLock();
  }

  pause(): void {
    if (this.state.phase !== "playing") return;
    this.state.phase = "paused";
    this.input.exitLock();
    this.hud.setInteract(null);
    this.menu.show("pause");
  }

  resume(): void {
    if (this.state.phase !== "paused") return;
    this.audio.ensure();
    this.state.phase = "playing";
    this.menu.show(null);
    this.input.requestLock();
    this.lastT = performance.now();
  }

  toMenu(): void {
    this.state.phase = "menu";
    this.input.exitLock();
    this.hud.setInteract(null);
    this.menu.show("menu");
    if (this.state.bestTime !== null) {
      this.menu.setBestLine(`BEST RUN: ${formatTime(this.state.bestTime)}`);
    }
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.controller.camera.camera.aspect = w / h;
    this.controller.camera.camera.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------- run logic

  private respawnAtCheckpoint(): void {
    const i = this.state.checkpointIndex;
    if (i < 0) {
      this.controller.spawn(this.level.spawn.pos, this.level.spawn.faceX, this.level.spawn.faceZ);
    } else {
      const cp = this.level.checkpoints[i];
      this.controller.spawn(cp.pos, cp.faceX, cp.faceZ);
    }
    this.lastFeet = this.controller.feet();
    this.footAcc = 0;
  }

  private complete(): void {
    if (this.state.phase !== "playing") return;
    this.state.phase = "finished";
    this.input.exitLock();
    this.audio.finish();
    const t = this.state.runTime;
    const isNewBest = this.state.saveRun(t);
    const best = this.state.bestTime ?? t;
    this.menu.showFinish(formatTime(t), `BEST: ${formatTime(best)}`, isNewBest);
    this.hud.setInteract(null);
    this.hud.setHint(null);
  }

  private tick(dt: number): void {
    const input = this.input;
    const p = this.controller.physics;

    // Scripted/global timers.
    if (this.dyingTimer > 0) {
      this.dyingTimer -= dt;
      if (this.dyingTimer <= 0) {
        this.respawnAtCheckpoint();
        this.hud.fade(0);
      }
      input.endFrame(); // drop keys pressed during the fade
      return;
    }

    const events = this.controller.step(dt, input);
    input.endFrame();

    // --- audio events -------------------------------------------------
    for (const ev of events) {
      switch (ev.type) {
        case "jump":
        case "wallJump":
          this.audio.jump();
          break;
        case "land":
          this.audio.land(ev.impact);
          break;
        case "vaultStart":
        case "mantleStart":
          this.audio.vault();
          break;
        default:
          break;
      }
    }

    // --- footsteps by distance ----------------------------------------
    const feet = this.controller.feet();
    const stepDist = Math.hypot(feet.x - this.lastFeet.x, feet.z - this.lastFeet.z);
    this.lastFeet = feet;
    if (p.onGround && !p.scripted) {
      this.footAcc += stepDist;
      const stride = p.sliding ? 2.6 : p.hSpeed > 7 ? 2.7 : 2.1;
      let guard = 0;
      while (this.footAcc >= stride && guard++ < 4) {
        this.footAcc -= stride;
        this.audio.footstep(clamp(p.hSpeed / 9.2, 0, 1));
      }
      if (guard >= 4) this.footAcc = 0;
    } else {
      this.footAcc = 0;
    }

    // --- checkpoints ------------------------------------------------------
    for (let i = this.state.checkpointIndex + 1; i < this.level.checkpoints.length; i++) {
      const cp = this.level.checkpoints[i];
      const c = cp.pos;
      if (
        Math.abs(p.pos.x - c.x) < 3 &&
        Math.abs(p.pos.z - c.z) < 3 &&
        p.pos.y < c.y + 3.5
      ) {
        this.state.checkpointIndex = i;
        this.hud.checkpoint(i + 1, this.level.checkpoints.length);
        this.audio.checkpoint();
        break;
      }
    }

    // --- hint zones ---------------------------------------------------------
    let hint: string | null = null;
    for (const z of this.level.hintZones) {
      if (
        p.pos.x > z.min.x && p.pos.x < z.max.x &&
        p.pos.y > z.min.y && p.pos.y < z.max.y &&
        p.pos.z > z.min.z && p.pos.z < z.max.z
      ) {
        hint = z.text;
        this.currentHintId = z.id;
        break;
      }
    }
    if (hint === null && this.currentHintId !== null) {
      this.currentHintId = null;
    }
    this.hud.setHint(hint);

    // --- contextual interaction prompt ----------------------------------------
    if (this.controller.vaultAvailable()) {
      this.hud.setInteract("E — VAULT");
    } else {
      this.hud.setInteract(null);
    }

    // --- finish & death -------------------------------------------------------
    const bb = p.boxMinMax();
    const f = this.level.finish;
    if (
      bb.max.x > f.min.x && bb.min.x < f.max.x &&
      bb.max.z > f.min.z && bb.min.z < f.max.z
    ) {
      this.complete();
      return;
    }
    if (p.pos.y < this.level.killY) {
      this.dyingTimer = 0.3;
      this.hud.fade(1);
    }
  }

  private loop = (t: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dtReal = clamp((t - this.lastT) / 1000, 0, 0.1);
    this.lastT = t;

    if (this.state.phase === "playing") {
      this.accum += dtReal;
      let steps = 0;
      while (this.accum >= FIXED_DT && steps < MAX_STEPS) {
        this.tick(FIXED_DT);
        this.accum -= FIXED_DT;
        steps++;
      }
      if (steps >= MAX_STEPS) this.accum = 0;
      this.state.runTime += dtReal;
      this.hud.setTimer(formatTime(this.state.runTime));
    } else {
      this.accum = 0;
      this.input.takeMouse(); // discard stray deltas while paused
      this.input.endFrame();
    }

    // Continuous audio beds follow the live movement state.
    const pp = this.controller.physics;
    this.audio.update(
      this.state.phase === "playing" ? clamp(pp.hSpeed / 9.2, 0, 1) : 0,
      this.state.phase === "playing" && pp.sliding,
      this.state.phase === "playing" && pp.wallActive,
    );

    // Sun & shadows stay with the runner.
    const feet = this.controller.feet();
    const snap = 0.5;
    this.sun.position.set(
      Math.round((feet.x + 60) / snap) * snap,
      Math.round((feet.y + 95) / snap) * snap,
      Math.round((feet.z + 35) / snap) * snap,
    );
    this.sun.target.position.set(feet.x, feet.y, feet.z);

    this.renderer.render(this.scene, this.controller.camera.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.audio.dispose();
    this.renderer.dispose();
  }
}
