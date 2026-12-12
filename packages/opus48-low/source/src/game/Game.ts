import * as THREE from "three";
import { CollisionWorld } from "../world/CollisionWorld";
import { Level } from "../world/Level";
import { Player } from "../player/Player";
import { Input } from "../player/Input";
import { AudioManager } from "../audio/AudioManager";
import { HUD } from "../ui/HUD";
import { Menu, PauseMenu, FinishScreen, Settings } from "../ui/Menu";

type Mode = "menu" | "playing" | "paused" | "finished";

const FIXED = 1 / 120;
const BEST_KEY = "rooftopflow_best";

const HINTS = [
  "Sprint with SHIFT. Vault the red duct with E, then jump the gap.",
  "Keep your speed! Sprint and jump between the rooftops.",
  "Along the ridge — chain your jumps to hold momentum.",
  "Low red beams ahead — hold CTRL to SLIDE underneath.",
  "Gap's too wide. Sprint at the red wall and wall-run across (hold W).",
  "Combine it all: vault, jump, wall-run, slide.",
  "Final sprint — race to the red finish gate!",
];

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private world = new CollisionWorld();
  private level: Level;
  private player: Player;
  private input: Input;
  private audio = new AudioManager();
  private hud: HUD;
  private menu: Menu;
  private pause: PauseMenu;
  private finishScreen: FinishScreen;

  private mode: Mode = "menu";
  private accumulator = 0;
  private lastTime = 0;
  private runTime = 0;
  private curCheckpoint = 0;
  private sun!: THREE.DirectionalLight;

  private settings: Settings = { sensitivity: 1.0, reduceMotion: false, sound: true };

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 1200);

    this.setupSceneLook();

    this.level = new Level(this.world);
    this.scene.add(this.level.group);

    this.input = new Input(this.renderer.domElement, () => this.onEsc());
    this.player = new Player(this.camera, this.world, this.input, {
      jump: () => this.audio.jump(),
      land: (i) => this.audio.land(i),
      slideStart: () => this.audio.slide(),
      wallRun: () => this.audio.wallRun(),
      vault: () => this.audio.vault(),
      footstep: () => this.audio.footstep(),
      wind: (s) => this.audio.setWind(s),
    });
    this.scene.add(this.player.body);

    // UI
    this.hud = new HUD(container);
    this.hud.show(false);
    this.menu = new Menu(container, this.settings, () => this.start(), (s) => this.applySettings(s));
    this.pause = new PauseMenu(container, () => this.resume(), () => this.restartLevel(), () => this.toMenu());
    this.finishScreen = new FinishScreen(container, () => this.restartLevel(), () => this.toMenu());

    window.addEventListener("resize", () => this.onResize());
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyR" && this.mode === "playing") this.respawnToCheckpoint();
    });
    // clicking the canvas (re)locks the pointer during play
    this.renderer.domElement.addEventListener("click", () => {
      if (this.mode === "playing" && !this.input.locked) this.input.requestLock();
    });

    this.player.respawn(this.level.spawn.pos, -Math.PI / 2);
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  private setupSceneLook() {
    this.scene.background = new THREE.Color(0xbfe0f2);
    this.scene.fog = new THREE.Fog(0xcfe6f5, 120, 650);

    // Gradient sky dome
    const skyGeo = new THREE.SphereGeometry(900, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(0x4a9fe0) },
        bottom: { value: new THREE.Color(0xe8f4fb) },
      },
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 bottom;
        void main(){ float h = clamp((normalize(vP).y*0.5+0.5),0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)),1.0);} `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    const hemi = new THREE.HemisphereLight(0xdff0ff, 0x8899a6, 0.75);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6e8, 2.1);
    sun.position.set(120, 180, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const d = 80;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 500;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.15));
  }

  private applySettings(s: Settings) {
    this.settings = s;
    this.player.sensitivity = s.sensitivity;
    this.player.reduceMotion = s.reduceMotion;
    this.audio.enabled = s.sound;
  }

  private start() {
    this.audio.init();
    this.audio.resume();
    this.applySettings(this.settings);
    this.restartLevel();
    this.menu.show(false);
    this.mode = "playing";
    this.hud.show(true);
    this.input.requestLock();
  }

  private restartLevel() {
    this.curCheckpoint = 0;
    this.runTime = 0;
    this.player.respawn(this.level.spawn.pos, -Math.PI / 2);
    this.finishScreen.show(false);
    this.pause.show(false);
    this.mode = "playing";
    this.hud.show(true);
    this.hud.setHint(HINTS[0]);
    if (!this.input.locked) this.input.requestLock();
  }

  private respawnToCheckpoint() {
    const cp = this.level.checkpoints[this.curCheckpoint];
    this.player.respawn(cp.pos, -Math.PI / 2);
  }

  private onEsc() {
    if (this.mode === "playing") {
      this.mode = "paused";
      this.pause.show(true);
      this.input.exitLock();
    } else if (this.mode === "paused") {
      this.resume();
    }
  }

  private resume() {
    this.pause.show(false);
    this.mode = "playing";
    this.input.requestLock();
  }

  private toMenu() {
    this.mode = "menu";
    this.pause.show(false);
    this.finishScreen.show(false);
    this.hud.show(false);
    this.menu.show(true);
    this.input.exitLock();
  }

  private finish() {
    this.mode = "finished";
    this.audio.finish();
    this.input.exitLock();
    const best = parseFloat(localStorage.getItem(BEST_KEY) || "0");
    const isNewBest = best === 0 || this.runTime < best;
    if (isNewBest) localStorage.setItem(BEST_KEY, this.runTime.toFixed(2));
    this.finishScreen.setTimes(this.runTime, isNewBest ? this.runTime : best, isNewBest);
    this.hud.show(false);
    this.finishScreen.show(true);
  }

  private onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  private fixedUpdate(dt: number) {
    this.player.update(dt);
    this.runTime += dt;

    // keep sun following player for crisp shadows
    this.sun.position.set(this.player.pos.x + 120, 180, this.player.pos.z + 60);
    this.sun.target.position.copy(this.player.pos);

    // fall off -> respawn
    if (this.player.pos.y < this.level.killY) {
      this.respawnToCheckpoint();
      this.hud.notify("Respawn");
    }

    // checkpoints
    const cps = this.level.checkpoints;
    for (let i = this.curCheckpoint + 1; i < cps.length; i++) {
      const cp = cps[i];
      if (this.player.pos.distanceTo(cp.pos) < cp.radius + 1.5 && Math.abs(this.player.pos.y - cp.pos.y) < 3) {
        this.curCheckpoint = i;
        this.audio.checkpoint();
        this.hud.notify("Checkpoint " + i);
        if (HINTS[i]) this.hud.setHint(HINTS[i]);
      }
    }

    // finish
    if (this.world.triggerAt(this.player.pos, 0.35, this.player.height, "finish")) {
      this.finish();
    }
  }

  private loop = () => {
    requestAnimationFrame(this.loop);
    const now = performance.now();
    let frame = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (frame > 0.1) frame = 0.1; // clamp after tab switch

    if (this.mode === "playing") {
      this.accumulator += frame;
      let steps = 0;
      while (this.accumulator >= FIXED && steps < 8) {
        this.fixedUpdate(FIXED);
        this.accumulator -= FIXED;
        steps++;
      }
      this.hud.update(frame);
      this.hud.setTimer(this.runTime);
      this.hud.setSpeed(this.player.speed);
      this.hud.setState(this.player.stateLabel);
    }

    this.renderer.render(this.scene, this.camera);
  };
}
