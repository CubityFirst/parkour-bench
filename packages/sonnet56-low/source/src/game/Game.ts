/** Owns the renderer and the main loop; wires player, world, UI and audio together. */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerController } from '../player/PlayerController.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { buildCity, makeSky } from '../world/CityGenerator.ts';
import { Checkpoints } from '../world/Checkpoints.ts';
import { buildLevel } from '../world/Level.ts';
import { GameState } from './GameState.ts';
import { Input } from './Input.ts';

const STEP = 1 / 120;

export class Game {
  private renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  private scene = new THREE.Scene();
  private sun = new THREE.DirectionalLight(0xfff0d8, 3.4);
  private sky = makeSky();
  private view = new FirstPersonCamera();
  private level = buildLevel();
  private player = new PlayerController(this.level);
  private checkpoints = new Checkpoints(this.level.checkpoints);
  private state = new GameState();
  private audio = new AudioManager();
  private hud: HUD;
  private menu: Menu;
  private input: Input;
  private accumulator = 0;
  private last = performance.now();
  private clock = 0;
  private footstep = 0;

  constructor(app: HTMLElement, ui: HTMLElement) {
    const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.05;
    app.appendChild(r.domElement);

    this.scene.fog = new THREE.Fog(0xb4d3ea, 80, 620);
    const pmrem = new THREE.PMREMGenerator(r);
    const skyScene = new THREE.Scene();
    skyScene.add(makeSky());
    this.scene.environment = pmrem.fromScene(skyScene, 0, 1, 1200).texture;
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const sun = this.sun;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera;
    c.left = c.bottom = -38; c.right = c.top = 38; c.near = 1; c.far = 160;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    this.scene.add(
      this.sky, sun, sun.target, new THREE.HemisphereLight(0xcfe6ff, 0x8a94a3, 0.9),
      buildCity(this.level), this.view.camera, this.view.body,
    );

    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.state, {
      start: () => this.restart(),
      restart: () => this.restart(),
      resume: () => this.resume(),
      checkpoint: () => { this.respawn(); this.resume(); },
      quit: () => this.quit(),
      settings: (s) => { this.view.sensitivity = s.sensitivity; this.view.motion = s.motion; this.state.saveSettings(); },
    });
    this.view.sensitivity = this.state.settings.sensitivity;
    this.view.motion = this.state.settings.motion;

    this.input = new Input(r.domElement, {
      active: () => this.state.mode === 'playing',
      look: (x, y) => this.view.look(x, y),
      key: (code) => {
        if (code === 'KeyR') this.respawn();
        else if (code === 'Backspace') this.begin();
        else if (code === 'Escape') this.pause();
      },
      unlock: () => this.pause(),
    });
    r.domElement.addEventListener('click', () => { if (this.state.mode === 'playing') this.lock(); });
    addEventListener('beforeunload', (e) => { if (this.state.mode === 'playing') e.preventDefault(); });
    addEventListener('resize', () => this.resize());
    this.resize();
    this.begin();
    this.state.mode = 'menu';
    this.hud.show(false);
    r.setAnimationLoop((t) => this.frame(t));
  }

  private resize(): void {
    this.renderer.setSize(innerWidth, innerHeight);
    this.view.camera.aspect = innerWidth / innerHeight;
    this.view.camera.updateProjectionMatrix();
  }

  private lock(): void {
    const fail = () => {
      if (this.state.mode !== 'playing') return;
      this.pause();
      this.menu.warn('The browser did not capture the mouse. Click Resume to try again.');
    };
    try {
      const result = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
      result?.catch(fail);
    } catch { fail(); }
  }

  /** Resets the run without touching pointer lock. */
  private begin(): void {
    this.state.time = 0;
    this.state.falls = 0;
    this.checkpoints.reset();
    this.place();
    this.hud.clear();
    this.hud.setSection(this.checkpoints.current.name);
  }

  private restart(): void {
    this.begin();
    this.resume();
  }

  private resume(): void {
    this.state.mode = 'playing';
    (document.activeElement as HTMLElement | null)?.blur();
    this.menu.show('none');
    this.hud.show(true);
    this.audio.start();
    this.last = performance.now();
    this.lock();
  }

  private pause(): void {
    if (this.state.mode !== 'playing') return;
    this.state.mode = 'paused';
    this.input.clear();
    this.audio.ambience(0, false);
    this.menu.show('pause');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private quit(): void {
    this.begin();
    this.state.mode = 'menu';
    this.hud.show(false);
    this.menu.show('main');
  }

  private place(): void {
    const c = this.checkpoints.current;
    this.player.reset(0, c.y, c.z);
    this.view.face(0);
    this.accumulator = 0;
  }

  private respawn(): void {
    this.input.clear();
    this.place();
    this.hud.flash();
  }

  private frame(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.clock += dt;
    if (this.state.mode === 'playing') this.simulate(dt);

    const strafe = Number(this.input.state.right) - Number(this.input.state.left);
    this.view.update(dt, this.player, strafe, this.clock);
    const cam = this.view.camera;
    if (this.state.mode === 'menu') {
      // Slow establishing shot behind the menu.
      cam.position.set(Math.sin(this.clock * 0.1) * 5, 7, 14);
      cam.rotation.set(-0.2, Math.sin(this.clock * 0.07) * 0.25, 0);
    }
    this.view.body.visible &&= this.state.mode !== 'menu';
    cam.children.forEach((o) => (o.visible = this.state.mode !== 'menu'));

    const p = this.player.body;
    this.sun.position.set(p.x - 30, p.y + 55, p.z + 22);
    this.sun.target.position.set(p.x, p.y, p.z - 12);
    this.sky.position.copy(cam.position);
    this.renderer.render(this.scene, cam);
  }

  private simulate(dt: number): void {
    const player = this.player, p = player.body;
    this.accumulator += dt;
    while (this.accumulator >= STEP && this.state.mode === 'playing') {
      this.accumulator -= STEP;
      player.step(STEP, this.input.state, this.view.yaw);
      this.state.time += STEP;

      const reached = this.checkpoints.update(p.y, p.z, p.grounded);
      if (reached) {
        this.hud.setSection(reached.name);
        this.hud.notify(`Checkpoint · ${reached.name}`);
        this.audio.checkpoint();
      }
      if (p.y < this.checkpoints.current.killY) {
        this.state.falls++;
        this.respawn();
      }
      if (p.z <= this.level.finishZ && p.y < this.level.finishY + 4 && p.grounded) this.complete();
    }

    for (const e of player.events.splice(0)) {
      if (e === 'jump') this.audio.jump();
      else if (e === 'land') { this.audio.land(player.impact); this.view.onLand(player.impact); }
      else this.audio.move();
    }
    if (this.state.mode !== 'playing') return;

    if ((p.grounded && !player.sliding) || player.parkour.wall) {
      this.footstep += p.speed * dt;
      if (this.footstep > 2.3) { this.footstep = 0; this.audio.step(); }
    }
    this.audio.ambience(player.parkour.zip !== null ? 16 : p.speed, player.sliding && p.grounded);

    let hint = '';
    for (const h of this.level.hints) if (p.z <= h.z) hint = p.z > h.z - 18 ? h.text : '';
    this.hud.update(dt, this.state.time, hint);
  }

  private complete(): void {
    this.state.mode = 'finished';
    const record = this.state.finish();
    this.input.clear();
    this.hud.show(false);
    this.menu.show('finish', record);
    this.audio.ambience(0, false);
    this.audio.finish();
    document.exitPointerLock();
  }
}
