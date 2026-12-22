/**
 * Flow checks for Game.ts / DebugApi.ts: the real shell wired to faked collaborators (a toy
 * player on a straight toy route) and a faked DOM, so every state transition, the tick
 * rules, the pointer-lock and fullscreen event orders and the debug API can be driven
 * step by step in Node. The shell with the real modules is covered by assembly.test.ts.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeDom, type FakeDom } from './support/fakeDom';

vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    log: string[] = [];
    cameras: unknown[] = [];
    info = {
      autoReset: true,
      render: { calls: 0, triangles: 0 },
      reset() {
        this.render.calls = 0;
        this.render.triangles = 0;
      },
    };
    shadowMap = { enabled: false, type: -1 };
    capabilities = { getMaxAnisotropy: () => 8 };
    autoClear = true;
    outputColorSpace = '';
    toneMapping = -1;
    toneMappingExposure = 0;
    sizes: unknown[] = [];
    constructor(public params: unknown) {}
    setPixelRatio(ratio: number) {
      this.sizes.push(['ratio', ratio]);
    }
    setSize(width: number, height: number, updateStyle: boolean) {
      this.sizes.push([width, height, updateStyle]);
    }
    clear() {
      this.log.push('clear');
    }
    clearDepth() {
      this.log.push('clearDepth');
    }
    render(_scene: unknown, camera: unknown) {
      this.log.push('render');
      this.cameras.push(camera);
      this.info.render.calls += 7;
      this.info.render.triangles += 1000;
    }
    compile() {
      this.log.push('compile');
    }
    dispose() {
      this.log.push('dispose');
    }
  }
  return { ...actual, WebGLRenderer: FakeRenderer };
});

vi.mock('../../src/audio/AudioManager', () => ({
  AudioManager: class {
    calls: string[] = [];
    prepare() {
      this.calls.push('prepare');
    }
    unlock() {
      this.calls.push('unlock');
    }
    handlePlayerEvent(event: { type: string }) {
      this.calls.push(`event:${event.type}`);
    }
    update() {}
    play(cue: string) {
      this.calls.push(`play:${cue}`);
    }
    setPaused(paused: boolean) {
      this.calls.push(`paused:${paused}`);
    }
    dispose() {
      this.calls.push('dispose');
    }
  },
}));

vi.mock('../../src/player/PlayerBody', async () => {
  const THREE = await vi.importActual<typeof import('three')>('three');
  return {
    PlayerBody: class {
      viewScene = new THREE.Scene();
      viewCamera = new THREE.PerspectiveCamera();
      worldGroup = new THREE.Group();
      calls: string[] = [];
      updates = 0;
      visible = true;
      setReduceMotion(reduce: boolean) {
        this.calls.push(`reduce:${reduce}`);
      }
      setAspect(aspect: number) {
        this.calls.push(`aspect:${aspect.toFixed(3)}`);
      }
      setVisible(visible: boolean) {
        this.visible = visible;
      }
      handlePlayerEvent(event: { type: string }) {
        this.calls.push(`event:${event.type}`);
      }
      updateDts: number[] = [];
      updateAlphas: number[] = [];
      update(dt: number, _state: unknown, _camera: unknown, _yaw: number, _pitch: number, alpha: number) {
        this.updates++;
        this.updateDts.push(dt);
        this.updateAlphas.push(alpha);
      }
      reset() {
        this.calls.push('reset');
      }
      dispose() {
        this.calls.push('dispose');
      }
    },
  };
});

vi.mock('../../src/player/PlayerController', async () => {
  const THREE = await vi.importActual<typeof import('three')>('three');
  const { createPlayerConfig } = await vi.importActual<typeof import('../../src/player/PlayerConfig')>(
    '../../src/player/PlayerConfig',
  );
  return {
    PlayerController: class {
      state = {
        position: new THREE.Vector3(),
        prevPosition: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        mode: 'ground',
        grounded: true,
        sprinting: false,
        crouching: false,
        height: 1.8,
        eyeHeight: 1.62,
        prevEyeHeight: 1.62,
        speed: 0,
        flow: 0,
        wallSide: 0,
        wallNormal: new THREE.Vector3(),
        modeTime: 0,
        actionProgress: 0,
        airTime: 0,
        stridePhase: 0,
        context: 'none',
      };
      config = createPlayerConfig();
      listeners = new Set<(event: unknown) => void>();
      steps = 0;
      inputs: unknown[] = [];
      spawns: unknown[] = [];
      constructor(public world: unknown) {}
      /** Toy physics: 12 m/s wherever the input points, and holding slide sinks at 60 m/s. */
      step(input: {
        moveX: number;
        moveZ: number;
        yaw: number;
        jumpPressed: boolean;
        slideHeld: boolean;
      }) {
        this.steps++;
        this.inputs.push({ ...input });
        const s = this.state;
        const dt = this.config.fixedDt;
        s.prevPosition.copy(s.position);
        const speed = 12;
        s.position.x += (-Math.sin(input.yaw) * input.moveZ + Math.cos(input.yaw) * input.moveX) * speed * dt;
        s.position.z += (-Math.cos(input.yaw) * input.moveZ - Math.sin(input.yaw) * input.moveX) * speed * dt;
        if (input.slideHeld) s.position.y -= 60 * dt;
        s.speed = Math.hypot(input.moveX, input.moveZ) * speed;
        if (input.jumpPressed) for (const listener of this.listeners) listener({ type: 'jump', kind: 'ground' });
      }
      respawn(spawn: { x: number; y: number; z: number }) {
        this.spawns.push(spawn);
        this.state.position.set(spawn.x, spawn.y, spawn.z);
        this.state.prevPosition.copy(this.state.position);
        this.state.speed = 0;
      }
      onEvent(listener: (event: unknown) => void) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
      }
    },
  };
});

/** Order of the calls that the interface owner asked to be made in a fixed sequence. */
const uiOrder = vi.hoisted(() => [] as string[]);

vi.mock('../../src/ui/HUD', () => ({
  HUD: class {
    visible = false;
    timer: [number, boolean] = [0, false];
    progress: [number, number] = [0, 0];
    checkpointsShown: unknown[][] = [];
    flashes: string[] = [];
    hint: unknown = undefined;
    context = 'none';
    disposed = false;
    prewarmed = false;
    prewarm() {
      this.prewarmed = true;
    }
    setVisible(visible: boolean) {
      this.visible = visible;
    }
    setTimer(seconds: number, running: boolean) {
      this.timer = [seconds, running];
    }
    setMomentum() {}
    setProgress(reached: number, total: number) {
      this.progress = [reached, total];
    }
    showCheckpoint(...args: unknown[]) {
      this.checkpointsShown.push(args);
    }
    setHint(hint: unknown) {
      this.hint = hint;
    }
    setContextAction(action: string) {
      this.context = action;
    }
    flash(kind: string) {
      this.flashes.push(kind);
      uiOrder.push(`flash:${kind}`);
    }
    dispose() {
      this.disposed = true;
    }
  },
}));

vi.mock('../../src/ui/Menu', () => ({
  Menu: class {
    screen = 'none';
    shown: string[] = [];
    notice: string | null = null;
    finishes: unknown[] = [];
    disposed = false;
    constructor(
      public root: unknown,
      public settings: unknown,
      public callbacks: Record<string, (...args: unknown[]) => void>,
    ) {}
    show(screen: string) {
      this.screen = screen;
      this.shown.push(screen);
    }
    showFinish(summary: unknown) {
      this.finishes.push(summary);
      uiOrder.push('showFinish');
      this.show('finish');
    }
    setNotice(text: string | null) {
      this.notice = text;
    }
    dispose() {
      this.disposed = true;
    }
  },
}));

vi.mock('../../src/world/Level', () => ({
  buildLevel: () => ({
    cameraShots: [
      { x: 0, y: 30, z: 40, lookX: 0, lookY: 0, lookZ: 0 },
      { x: 200, y: 40, z: -100, lookX: 150, lookY: 0, lookZ: -150 },
      { x: 20, y: 20, z: -60, lookX: 0, lookY: 0, lookZ: -90 },
    ],
    parts: [],
    colliders: [],
    spawn: { x: 0, y: 0, z: 0, yaw: 0 },
    checkpoints: [
      {
        id: 'cp-a',
        label: 'Alpha',
        trigger: { minX: -5, maxX: 5, minY: -1, maxY: 3, minZ: -11, maxZ: -9 },
        respawn: { x: 1, y: 0, z: -10, yaw: 0.5 },
      },
      {
        id: 'cp-b',
        label: 'Bravo',
        trigger: { minX: -5, maxX: 5, minY: -1, maxY: 3, minZ: -21, maxZ: -19 },
        respawn: { x: 2, y: 0, z: -20, yaw: 0 },
      },
    ],
    finish: { minX: -5, maxX: 5, minY: -1, maxY: 3, minZ: -32, maxZ: -30 },
    killY: -20,
    hints: [{ id: 'hint-run', zone: { minX: -5, maxX: 5, minY: -1, maxY: 3, minZ: -4, maxZ: 4 }, keys: ['W'], text: 'Run' }],
    buildings: [],
    bounds: { minX: -5, maxX: 5, minY: -1, maxY: 3, minZ: -32, maxZ: 4 },
    streetY: -100,
  }),
}));

vi.mock('../../src/world/LevelMeshBuilder', async () => {
  const THREE = await vi.importActual<typeof import('three')>('three');
  const disposed: unknown[] = [];
  return {
    buildMergedMeshes: () => new THREE.Group(),
    disposeGroup: (group: unknown) => void disposed.push(group),
    __disposed: disposed,
  };
});

vi.mock('../../src/world/CityGenerator', async () => {
  const THREE = await vi.importActual<typeof import('three')>('three');
  const disposed: unknown[] = [];
  return {
    buildCity: () => new THREE.Group(),
    disposeCity: (city: unknown) => void disposed.push(city),
    __disposed: disposed,
  };
});

vi.mock('../../src/world/Materials', () => ({
  createMaterialLibrary: (options: unknown) => ({
    options,
    environments: [] as unknown[],
    disposed: false,
    get() {
      return null;
    },
    tileSize: () => 1,
    setEnvironment(texture: unknown) {
      this.environments.push(texture);
    },
    dispose() {
      this.disposed = true;
    },
  }),
}));

vi.mock('../../src/world/RouteMarkers', async () => {
  const THREE = await vi.importActual<typeof import('three')>('three');
  return {
    RouteMarkers: class {
      group = new THREE.Group();
      progress: number[] = [];
      updates = 0;
      disposed = false;
      setProgress(index: number) {
        this.progress.push(index);
      }
      update() {
        this.updates++;
      }
      dispose() {
        this.disposed = true;
      }
    },
  };
});

vi.mock('../../src/world/Sky', async () => {
  const THREE = await vi.importActual<typeof import('three')>('three');
  return {
    Sky: class {
      object = new THREE.Object3D();
      sunDirection = new THREE.Vector3(0.45, 0.55, 0.7).normalize();
      updates = 0;
      disposed = false;
      createEnvironment() {
        return { isTexture: true };
      }
      update() {
        this.updates++;
      }
      dispose() {
        this.disposed = true;
      }
    },
  };
});

import { Game } from '../../src/game/Game';
import {
  installDebugApi,
  isDebugApiEnabled,
  type DebugApiHandle,
  type UpdraftDebugApi,
} from '../../src/game/DebugApi';
import type { InputFrame } from '../../src/player/PlayerTypes';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const DT = 1 / 120;
let dom: FakeDom;
let game: Game;
let menu: Any;
let hud: Any;
let audio: Any;
let player: Any;
let body: Any;
let renderer: Any;
let markers: Any;

let uiRoot: { style: { display: string } };

function createUiRoot(): HTMLElement {
  uiRoot = { style: { display: '' } };
  return uiRoot as unknown as HTMLElement;
}

function boot(): void {
  dom = installFakeDom();
  uiOrder.length = 0;
  game = new Game(dom.canvas as unknown as HTMLCanvasElement, createUiRoot());
  menu = game.menu;
  hud = game.hud;
  audio = game.audio;
  player = game.player;
  body = game.body;
  renderer = game.renderer;
  markers = game.markers;
  game.start();
}

/** Clicks Start with a browser that grants the pointer lock. */
async function startRun(): Promise<void> {
  menu.callbacks.onStart();
  await dom.flush();
  expect(game.state.current).toBe('playing');
}

function frames(count: number, ms = 1000 / 60): void {
  for (let i = 0; i < count; i++) dom.frame(ms);
}

/** What the browser's storage holds of the player's records. */
function storedRecords(): { bestTime: string | null; bestSplits: string | null } {
  const storage = globalThis.localStorage as Storage;
  return { bestTime: storage.getItem('updraft.bestTime.v1'), bestSplits: storage.getItem('updraft.bestSplits.v1') };
}

describe('Game construction and menu', () => {
  beforeEach(boot);

  it('configures the renderer and starts on the main menu', () => {
    expect(renderer.params).toMatchObject({ antialias: true, powerPreference: 'high-performance' });
    expect(renderer.params.canvas).toBe(dom.canvas);
    expect(renderer.autoClear).toBe(false);
    expect(renderer.info.autoReset).toBe(false);
    expect(renderer.shadowMap.enabled).toBe(true);
    expect(renderer.shadowMap.type).toBe(1);
    expect(renderer.outputColorSpace).toBe('srgb');
    expect(renderer.toneMappingExposure).toBe(1);
    expect(renderer.sizes).toEqual([['ratio', 1], [1280, 720, false]]);
    expect(game.state.current).toBe('menu');
    expect(menu.screen).toBe('main');
    expect(hud.visible).toBe(false);
    expect(body.visible).toBe(false);
    expect(hud.progress).toEqual([0, 2]);
    expect(markers.progress).toEqual([-1]);
    expect((game.materials as Any).environments).toEqual([{ isTexture: true }]);
    expect((game.materials as Any).options).toEqual({ anisotropy: 8 });
    expect(audio.calls).toContain('paused:true');
    expect(game.hasRendered).toBe(false);
  });

  it('renders the menu backdrop with one pass and never simulates', () => {
    frames(30);
    expect(game.hasRendered).toBe(true);
    expect(player.steps).toBe(0);
    expect(renderer.log.filter((entry: string) => entry === 'render').length).toBe(30);
    expect(renderer.log).not.toContain('clearDepth');
    expect(renderer.cameras[0]).not.toBe(game.fpCamera.camera);
    expect(game.drawCalls).toBe(7);
    const camera = renderer.cameras[0];
    expect(Number.isFinite(camera.position.x + camera.position.y + camera.position.z)).toBe(true);
    expect(Number.isFinite(camera.quaternion.x + camera.quaternion.w)).toBe(true);
    expect(body.updates).toBe(0);
  });

  it('tours every menu shot without teleporting', () => {
    const camera = renderer.cameras;
    let previous: Any = null;
    let maxStep = 0;
    const visited = new Set<number>();
    const shots = game.blueprint.cameraShots;
    for (let i = 0; i < 60 * 150; i++) {
      dom.frame(1000 / 60);
      const position = camera[camera.length - 1].position;
      expect(Number.isFinite(position.x + position.y + position.z)).toBe(true);
      if (previous) maxStep = Math.max(maxStep, position.distanceTo(previous));
      previous = position.clone();
      shots.forEach((shot, index) => {
        if (Math.hypot(position.x - shot.x, position.y - shot.y, position.z - shot.z) < 2.5) visited.add(index);
      });
    }
    expect([...visited].sort()).toEqual([0, 1, 2]);
    // 30 m/s would be 0.5 m per frame: the glide stays well below a rush.
    expect(maxStep).toBeLessThan(0.6);
  });
});

describe('Game run flow', () => {
  beforeEach(boot);

  it('starts on a granted lock and plays in fixed ticks', async () => {
    menu.callbacks.onStart();
    expect(game.state.current).toBe('menu');
    expect(audio.calls).toContain('unlock');
    expect(dom.lockRequests.length).toBe(1);
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(menu.screen).toBe('none');
    expect(menu.notice).toBe(null);
    expect(hud.visible).toBe(true);
    expect(audio.calls).toContain('play:start');
    expect(audio.calls[audio.calls.length - 1]).toBe('play:start');

    frames(60);
    expect(player.steps).toBe(120);
    expect(game.stats.time).toBe(0);
    expect(game.stats.timerRunning).toBe(false);
    expect(hud.timer).toEqual([0, false]);
    expect(body.visible).toBe(true);
    expect(renderer.log.slice(-4)).toEqual(['clear', 'render', 'clearDepth', 'render']);
    expect(renderer.cameras[renderer.cameras.length - 2]).toBe(game.fpCamera.camera);
    expect(renderer.cameras[renderer.cameras.length - 1]).toBe(body.viewCamera);
    expect(game.drawCalls).toBe(14);
    expect(hud.hint).toMatchObject({ id: 'hint-run' });

    dom.key('keydown', 'KeyW');
    frames(30);
    expect(player.steps).toBe(180);
    expect(game.stats.timerRunning).toBe(true);
    expect(game.stats.time).toBeCloseTo(0.5, 9);
    expect(hud.timer[0]).toBeCloseTo(0.5, 9);
    expect(player.state.position.z).toBeCloseTo(-6, 6);
    // Out of the zone (it ends at z = -4) with nothing done about the hint: it stays to be read,
    // then goes.
    expect(game.hint).toBe(null);
    expect(hud.hint).toMatchObject({ id: 'hint-run' });
    frames(30);
    expect(hud.hint).toBe(null);
  });

  it('takes a hint down when the move it led into is over, or at a respawn', async () => {
    await startRun();
    frames(2);
    expect(hud.hint).toMatchObject({ id: 'hint-run' });

    // A jump, which the hint does not show, changes nothing about it...
    dom.key('keydown', 'Space');
    frames(1);
    dom.key('keyup', 'Space');
    dom.key('keydown', 'KeyW');
    frames(24); // 4.8 m: past the end of the zone at z = -4
    expect(game.hint).toBe(null);
    expect(hud.hint).toMatchObject({ id: 'hint-run' });

    // ...and a respawn puts the player back inside the zone, where it is simply still up.
    dom.key('keydown', 'KeyR');
    frames(1);
    dom.key('keyup', 'KeyR');
    dom.key('keyup', 'KeyW');
    frames(1);
    expect(game.stats.respawns).toBe(1);
    expect(hud.hint).toMatchObject({ id: 'hint-run' });

    // Past the first checkpoint the respawn point lies outside every zone: a hint that was
    // still up when the player fell is not carried there.
    dom.key('keydown', 'KeyW');
    frames(48); // 9.6 m: checkpoint Alpha, 1.3 s after the hint came up
    expect(game.checkpoints.index).toBe(0);
    expect(hud.hint).toMatchObject({ id: 'hint-run' });
    dom.key('keydown', 'KeyR');
    frames(1);
    expect(game.stats.respawns).toBe(2);
    expect(hud.hint).toBe(null);
  });

  it('is frame-rate independent and caps the catch-up', async () => {
    await startRun();
    dom.key('keydown', 'KeyW');
    frames(10, 100);
    expect(player.steps).toBe(120);
    const before = player.steps;
    dom.frame(250);
    expect(player.steps - before).toBe(12);
    // A stall is dropped entirely instead of being fast-forwarded.
    dom.frame(5000);
    expect(player.steps - before).toBe(12);
    dom.frame(1000 / 60);
    expect(player.steps - before).toBe(14);
    // Hidden tab: no simulation even if a frame slips through.
    dom.document.hidden = true;
    dom.frame(1000 / 60);
    expect(player.steps - before).toBe(14);
    dom.document.hidden = false;
  });

  it('240 Hz frames accumulate into the same number of ticks', async () => {
    await startRun();
    frames(240, 1000 / 240);
    expect(Math.abs(player.steps - 120)).toBeLessThanOrEqual(1);
  });

  it('a jump key still held from the menu does not start the clock', async () => {
    dom.key('keydown', 'Space');
    await startRun();
    frames(10);
    expect(player.inputs[0]).toMatchObject({ jumpHeld: true, jumpPressed: false });
    expect(game.stats.timerRunning).toBe(false);
    dom.key('keyup', 'Space');
    dom.key('keydown', 'Space');
    frames(1);
    expect(game.stats.timerRunning).toBe(true);
    expect(audio.calls).toContain('event:jump');
    expect(body.calls).toContain('event:jump');
  });

  it('a pause freezes the picture between two ticks where it was drawn, and a resume carries on from there', async () => {
    await startRun();
    // 10 ms frames against 8.33 ms ticks: every frame is drawn part-way between two ticks.
    frames(4, 10);
    const drawn = body.updateAlphas[body.updateAlphas.length - 1];
    expect(drawn).toBeGreaterThan(0.05);
    expect(drawn).toBeLessThan(0.95);
    const steps = player.steps;

    dom.releaseLock();
    expect(game.state.current).toBe('paused');
    frames(3, 10);
    // Not snapped to the end of the tick (alpha 1), which would hop the view forward.
    expect(body.updateAlphas.slice(-3)).toEqual([drawn, drawn, drawn]);
    expect(player.steps).toBe(steps);

    menu.callbacks.onResume();
    await dom.flush();
    expect(game.state.current).toBe('playing');
    // 0.8 of a tick was left over when the run was paused. Carried through the pause, a 12 ms
    // frame completes two ticks; started from zero it would only complete one.
    frames(1, 12);
    expect(player.steps).toBe(steps + 2);
  });

  it('pauses when the lock is lost and resumes on a new grant', async () => {
    await startRun();
    frames(5);
    const steps = player.steps;
    dom.releaseLock();
    expect(game.state.current).toBe('paused');
    expect(menu.screen).toBe('pause');
    expect(hud.visible).toBe(false);
    frames(20);
    expect(player.steps).toBe(steps);
    expect(body.visible).toBe(true);
    expect(renderer.log.slice(-4)).toEqual(['clear', 'render', 'clearDepth', 'render']);

    dom.lockBehaviour = 'reject';
    menu.callbacks.onResume();
    await dom.flush();
    expect(game.state.current).toBe('paused');
    expect(menu.notice).toBe('Click to capture the mouse');
    const requests = dom.lockRequests.length;
    frames(30);
    expect(dom.lockRequests.length).toBe(requests);

    dom.lockBehaviour = 'grant';
    menu.callbacks.onResume();
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(menu.notice).toBe(null);
    expect(menu.screen).toBe('none');
    frames(5);
    expect(player.steps).toBe(steps + 10);
    expect(audio.calls.filter((call: string) => call === 'play:start').length).toBe(1);
  });

  it('keys held through a pause keep working when the run resumes, without a phantom press', async () => {
    await startRun();
    dom.key('keydown', 'KeyW');
    dom.key('keydown', 'Space');
    frames(5);
    dom.releaseLock();
    expect(game.state.current).toBe('paused');
    // Pressed and released behind the pause menu: none of the run's business.
    dom.key('keydown', 'KeyE');
    dom.key('keyup', 'KeyE');
    menu.callbacks.onResume();
    await dom.flush();
    expect(game.state.current).toBe('playing');
    const before = player.inputs.length;
    frames(5);
    const resumed = player.inputs.slice(before);
    expect(resumed.length).toBe(10);
    for (const input of resumed) {
      expect(input).toMatchObject({ moveZ: 1, jumpHeld: true, jumpPressed: false, interactPressed: false });
    }
    dom.key('keyup', 'KeyW');
    dom.key('keyup', 'Space');
    frames(1);
    expect(player.inputs[player.inputs.length - 1]).toMatchObject({ moveZ: 0, jumpHeld: false });
  });

  it('pause and resume inside one task, before the browser reported either, still resumes', async () => {
    await startRun();
    // The lock is released and granted again before any pointerlockchange was delivered.
    dom.lockBehaviour = 'grantSync';
    dom.key('keydown', 'KeyP');
    dom.key('keyup', 'KeyP');
    dom.key('keydown', 'KeyP');
    dom.key('keyup', 'KeyP');
    await dom.flush();
    // Never the pause menu with a captured mouse that cannot click it.
    expect(game.input.isLocked).toBe(true);
    expect(game.state.current).toBe('playing');
    expect(menu.screen).toBe('none');
    expect(hud.visible).toBe(true);
  });

  it('a lock that is dropped the moment it was granted leaves Resume usable at once', async () => {
    await startRun();
    dom.releaseLock();
    dom.lockBehaviour = 'grantAndDrop';
    menu.callbacks.onResume();
    await dom.flush();
    expect(game.state.current).toBe('paused');
    expect(menu.screen).toBe('pause');
    // The very next click gets through: no dead second behind an answered request.
    dom.lockBehaviour = 'grant';
    menu.callbacks.onResume();
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(game.input.isLocked).toBe(true);
  });

  it('a refused start stays on the menu and a click on the view retries', async () => {
    dom.lockBehaviour = 'reject';
    menu.callbacks.onStart();
    await dom.flush();
    expect(game.state.current).toBe('menu');
    expect(menu.notice).toBe('Click to capture the mouse');
    frames(10);
    expect(player.steps).toBe(0);
    dom.lockBehaviour = 'grant';
    dom.canvas.dispatchEvent(new Event('click'));
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(menu.notice).toBe(null);
  });

  it('a click on the view does nothing on a fresh menu', async () => {
    dom.canvas.dispatchEvent(new Event('click'));
    await dom.flush();
    expect(game.state.current).toBe('menu');
    expect(dom.lockRequests.length).toBe(0);
  });

  it('Escape and P pause, P resumes, blur and hidden tab pause', async () => {
    await startRun();
    dom.key('keydown', 'Escape');
    expect(game.state.current).toBe('paused');
    await dom.flush();
    expect(game.input.isLocked).toBe(false);
    expect(game.state.current).toBe('paused');

    dom.key('keydown', 'KeyP');
    await dom.flush();
    expect(game.state.current).toBe('playing');
    dom.key('keydown', 'KeyP');
    await dom.flush();
    expect(game.state.current).toBe('paused');

    menu.callbacks.onResume();
    await dom.flush();
    dom.window.dispatchEvent(new Event('blur'));
    expect(game.state.current).toBe('paused');
    await dom.flush();
    expect(game.input.isLocked).toBe(false);

    menu.callbacks.onResume();
    await dom.flush();
    expect(game.state.current).toBe('playing');
    dom.document.hidden = true;
    dom.document.dispatchEvent(new Event('visibilitychange'));
    expect(game.state.current).toBe('paused');
    dom.document.hidden = false;
    await dom.flush();

    // Escape outside play is left alone.
    dom.key('keydown', 'Escape');
    expect(game.state.current).toBe('paused');
  });

  it('leaves the keys to the menu while the controls screen is open over a paused run', async () => {
    await startRun();
    dom.releaseLock();
    expect(game.state.current).toBe('paused');
    menu.show('controls');
    const requests = dom.lockRequests.length;
    dom.key('keydown', 'Escape');
    dom.key('keyup', 'Escape');
    dom.key('keydown', 'KeyP');
    dom.key('keyup', 'KeyP');
    dom.canvas.dispatchEvent(new Event('click'));
    await dom.flush();
    expect(game.state.current).toBe('paused');
    expect(dom.lockRequests.length).toBe(requests);
    menu.show('pause');
    dom.key('keydown', 'KeyP');
    await dom.flush();
    expect(game.state.current).toBe('playing');
  });

  it('freezes the view while paused and refreshes the HUD when play begins', async () => {
    await startRun();
    dom.key('keydown', 'KeyW');
    frames(30);
    dom.key('keyup', 'KeyW');
    expect(body.updateDts[body.updateDts.length - 1]).toBeGreaterThan(0);
    dom.releaseLock();
    frames(3);
    expect(body.updateDts.slice(-3)).toEqual([0, 0, 0]);
    const timeAtPause = game.stats.time;
    expect(timeAtPause).toBeGreaterThan(0);

    // A restart shows the new run's clock at once, before the next frame is drawn.
    menu.callbacks.onRestartRun();
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(hud.timer).toEqual([0, false]);
    expect(hud.hint).toBe(null);
  });

  it('reaches checkpoints, respawns on R and on the kill plane, keeps the clock', async () => {
    await startRun();
    dom.key('keydown', 'KeyW');
    frames(48); // 96 ticks * 0.1 m = 9.6 m
    expect(game.checkpoints.index).toBe(0);
    expect(hud.checkpointsShown.length).toBe(1);
    expect(hud.checkpointsShown[0][0]).toBe('Alpha');
    expect(hud.checkpointsShown[0][1]).toBe('0:00.75');
    expect(hud.checkpointsShown[0][2]).toBe(undefined);
    expect(hud.progress).toEqual([1, 2]);
    expect(markers.progress).toEqual([-1, -1, 0]);
    expect(audio.calls).toContain('play:checkpoint');
    // The toy player crosses z = -9 on its 91st moving tick (floating point leaves tick 90 just short).
    expect(game.stats.splits).toEqual([{ checkpointId: 'cp-a', label: 'Alpha', time: 91 * DT }]);

    dom.key('keyup', 'KeyW');
    const timeBefore = game.stats.time;
    dom.key('keydown', 'KeyR');
    expect(game.stats.respawns).toBe(1);
    expect(player.state.position.toArray()).toEqual([1, 0, -10]);
    expect(game.input.yaw).toBe(0.5);
    expect(game.input.pitch).toBe(0);
    expect(hud.flashes).toEqual(['respawn']);
    expect(audio.calls).toContain('play:respawn');
    frames(6);
    expect(game.stats.time).toBeCloseTo(timeBefore + 12 * DT, 9);

    // Fall: holding slide sinks the toy player 0.5 m per tick, the kill plane is at -20.
    dom.key('keydown', 'ControlLeft');
    frames(25);
    expect(game.stats.respawns).toBe(2);
    dom.key('keyup', 'ControlLeft');
    frames(1);
    expect(player.state.position.y).toBeGreaterThan(-20);
    expect(hud.flashes).toEqual(['respawn', 'respawn']);
    expect(game.state.current).toBe('playing');
    expect(game.checkpoints.index).toBe(0);
  });

  it('finishes: summary, best time, splits, lock released, no pause', async () => {
    await startRun();
    dom.key('keydown', 'KeyW');
    frames(200);
    expect(game.state.current).toBe('finished');
    await dom.flush();
    expect(game.state.current).toBe('finished');
    expect(game.input.isLocked).toBe(false);
    expect(menu.screen).toBe('finish');
    expect(hud.visible).toBe(false);
    expect(hud.flashes).toEqual(['finish']);
    // Requested by the interface owner: the wash starts before the finish screen is shown.
    expect(uiOrder).toEqual(['flash:finish', 'showFinish']);
    expect(audio.calls).toContain('play:finish');
    // The continuous sound layers are muted before the fanfare, never after it.
    expect(audio.calls.lastIndexOf('paused:true')).toBeLessThan(audio.calls.lastIndexOf('play:finish'));
    const summary = menu.finishes[0];
    expect(summary.time).toBeCloseTo(2.5, 9);
    expect(summary.best).toBe(summary.time);
    expect(summary.previousBest).toBe(null);
    expect(summary.isNewBest).toBe(true);
    expect(summary.respawns).toBe(0);
    expect(summary.splits.map((split: Any) => split.label)).toEqual(['Alpha', 'Bravo']);
    expect(game.settings.getBestTime()).toBeCloseTo(2.5, 9);
    expect(JSON.parse((globalThis.localStorage as Storage).getItem('updraft.bestSplits.v1')!)).toEqual({
      'cp-a': expect.closeTo(91 * DT, 9),
      'cp-b': expect.closeTo(1.5833333, 2),
    });
    const stepsAtFinish = player.steps;
    frames(60);
    expect(player.steps).toBe(stepsAtFinish);
    expect(game.stats.time).toBeCloseTo(2.5, 9);
    expect(body.visible).toBe(false);
    expect(renderer.log.slice(-2)).toEqual(['clear', 'render']);
    const camera = renderer.cameras[renderer.cameras.length - 1];
    expect(camera).not.toBe(game.fpCamera.camera);
    expect(Number.isFinite(camera.position.x + camera.position.y + camera.position.z)).toBe(true);

    // Second, slower run: deltas against the best run's splits, and no new best.
    dom.key('keyup', 'KeyW');
    menu.callbacks.onRestartRun();
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(game.stats.time).toBe(0);
    expect(game.checkpoints.index).toBe(-1);
    expect(player.state.position.toArray()).toEqual([0, 0, 0]);
    expect(hud.progress).toEqual([0, 2]);
    dom.key('keydown', 'KeyD');
    frames(1);
    dom.key('keyup', 'KeyD');
    frames(30);
    dom.key('keydown', 'KeyW');
    frames(200);
    expect(game.state.current).toBe('finished');
    expect(hud.checkpointsShown[2][2]).toBe('+0.52');
    const second = menu.finishes[1];
    expect(second.isNewBest).toBe(false);
    expect(second.previousBest).toBeCloseTo(2.5, 9);
    expect(second.best).toBeCloseTo(2.5, 9);
    expect(second.time).toBeGreaterThan(2.5);
  });

  it('restart from the finish screen with a refused lock waits behind the pause menu', async () => {
    await startRun();
    dom.key('keydown', 'KeyW');
    frames(200);
    dom.key('keyup', 'KeyW');
    await dom.flush();
    dom.lockBehaviour = 'reject';
    menu.callbacks.onRestartRun();
    await dom.flush();
    expect(game.state.current).toBe('paused');
    expect(menu.screen).toBe('pause');
    expect(menu.notice).toBe('Click to capture the mouse');
    expect(game.stats.time).toBe(0);
    dom.lockBehaviour = 'grant';
    dom.canvas.dispatchEvent(new Event('click'));
    await dom.flush();
    expect(game.state.current).toBe('playing');
  });

  it('pause menu: restart from checkpoint, restart run, quit to menu', async () => {
    await startRun();
    dom.key('keydown', 'KeyW');
    frames(60);
    dom.key('keyup', 'KeyW');
    dom.releaseLock();
    menu.callbacks.onRestartCheckpoint();
    expect(game.stats.respawns).toBe(1);
    expect(player.state.position.toArray()).toEqual([1, 0, -10]);
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(game.stats.time).toBeGreaterThan(0);

    dom.releaseLock();
    menu.callbacks.onRestartRun();
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(game.stats.time).toBe(0);
    expect(game.stats.respawns).toBe(0);
    expect(game.checkpoints.index).toBe(-1);
    expect(audio.calls.filter((call: string) => call === 'play:start').length).toBe(2);

    dom.key('keydown', 'KeyW');
    frames(10);
    dom.key('keyup', 'KeyW');
    expect(game.stats.timerRunning).toBe(true);
    dom.releaseLock();
    menu.callbacks.onQuitToMenu();
    expect(game.state.current).toBe('menu');
    expect(menu.screen).toBe('main');
    // The abandoned run's clock stops with it.
    expect(game.stats.timerRunning).toBe(false);
    frames(5);
    expect(body.visible).toBe(false);
    // A late grant that nobody waits for is handed straight back.
    (dom.document as Any).pointerLockElement = dom.canvas;
    dom.document.dispatchEvent(new Event('pointerlockchange'));
    await dom.flush();
    expect(game.input.isLocked).toBe(false);
    expect(game.state.current).toBe('menu');
  });

  describe('fullscreen switch', () => {
    beforeEach(() => {
      (dom.document as Any).fullscreenEnabled = true;
      dom.fullscreenMode = 'manual';
    });

    it('keeps playing when the browser holds the lock through the switch (Chrome)', async () => {
      await startRun();
      expect(dom.fullscreenRequests).toBe(1);
      frames(3);
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(dom.lockRequests.length).toBe(1);
      expect(dom.keyboardLockCalls.length).toBe(1);
      // Esc well after the switch is an ordinary pause.
      dom.now += 2000;
      dom.releaseLock();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(dom.lockRequests.length).toBe(1);
      // Resuming inside fullscreen asks for the lock only.
      menu.callbacks.onResume();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(dom.fullscreenRequests).toBe(1);
    });

    it('resumes by itself when the switch drops the lock before completing (Firefox)', async () => {
      await startRun();
      frames(3);
      dom.releaseLock();
      expect(game.state.current).toBe('paused');
      expect(dom.lockRequests.length).toBe(1);
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(dom.lockRequests.length).toBe(2);
      expect(menu.notice).toBe(null);
      // Only once: the next loss of the lock is the player's Esc.
      dom.releaseLock();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(dom.lockRequests.length).toBe(2);
    });

    it('resumes by itself when the lock drops just after the switch completed', async () => {
      await startRun();
      dom.completeFullscreen();
      dom.now += 100;
      dom.releaseLock();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(dom.lockRequests.length).toBe(2);
    });

    it('resumes by itself when the switch blurs the window', async () => {
      await startRun();
      dom.window.dispatchEvent(new Event('blur'));
      expect(game.state.current).toBe('paused');
      await dom.flush();
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('playing');
    });

    it('shows the notice when the automatic re-capture is refused', async () => {
      await startRun();
      dom.releaseLock();
      dom.lockBehaviour = 'reject';
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(menu.notice).toBe('Click to capture the mouse');
      const requests = dom.lockRequests.length;
      frames(20);
      await dom.flush();
      expect(dom.lockRequests.length).toBe(requests);
    });

    it('a deliberate pause during the switch stays paused', async () => {
      await startRun();
      dom.key('keydown', 'Escape');
      await dom.flush();
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(dom.lockRequests.length).toBe(1);
    });

    it('a denied fullscreen request changes nothing', async () => {
      dom.fullscreenMode = 'deny';
      await startRun();
      frames(2);
      expect(game.state.current).toBe('playing');
      dom.releaseLock();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(dom.lockRequests.length).toBe(1);
    });

    it('leaving fullscreen forgets a pending resume', async () => {
      await startRun();
      dom.releaseLock();
      dom.leaveFullscreen();
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('paused');
    });

    it('waits for the browser to report the switch before asking for the lock again (Firefox order)', async () => {
      await startRun();
      // Firefox: the page is fullscreen and the lock is gone before either event is delivered.
      dom.applyFullscreenSilently();
      dom.releaseLock();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(dom.lockRequests.length).toBe(1);
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(game.input.isLocked).toBe(true);
      expect(dom.lockRequests.length).toBe(2);
      expect(menu.screen).toBe('none');
      // The keyboard is locked for the run that is now being played in fullscreen.
      expect(dom.keyboardLockCalls.length).toBeGreaterThan(0);
    });

    it('a start whose lock request is refused in the middle of the switch begins by itself after it', async () => {
      dom.lockBehaviour = 'reject';
      menu.callbacks.onStart();
      await dom.flush();
      expect(game.state.current).toBe('menu');
      expect(menu.notice).toBe('Click to capture the mouse');
      expect(dom.fullscreenRequests).toBe(1);
      const requests = dom.lockRequests.length;

      dom.lockBehaviour = 'grant';
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(game.input.isLocked).toBe(true);
      expect(menu.notice).toBe(null);
      expect(dom.lockRequests.length).toBe(requests + 1);
      expect(dom.fullscreenRequests).toBe(1);
    });

    it('a resume whose lock request is refused in the middle of the switch resumes by itself after it', async () => {
      dom.fullscreenMode = 'deny';
      await startRun();
      dom.releaseLock();
      expect(game.state.current).toBe('paused');
      dom.fullscreenMode = 'manual';
      dom.lockBehaviour = 'legacyError';
      menu.callbacks.onResume();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(menu.notice).toBe('Click to capture the mouse');
      dom.lockBehaviour = 'legacyGrant';
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(menu.notice).toBe(null);
    });

    it('a restart from the finish screen whose lock request is refused mid-switch begins by itself after it', async () => {
      dom.fullscreenMode = 'deny';
      await startRun();
      dom.key('keydown', 'KeyW');
      frames(200);
      dom.key('keyup', 'KeyW');
      await dom.flush();
      expect(game.state.current).toBe('finished');
      dom.fullscreenMode = 'manual';
      dom.lockBehaviour = 'reject';
      menu.callbacks.onRestartRun();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      dom.lockBehaviour = 'grant';
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(game.stats.time).toBe(0);
    });

    it('asks only once more: a second refusal leaves the notice, and the next click plays', async () => {
      dom.lockBehaviour = 'reject';
      menu.callbacks.onStart();
      await dom.flush();
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('menu');
      expect(menu.notice).toBe('Click to capture the mouse');
      const requests = dom.lockRequests.length;
      frames(30);
      dom.now += 2000;
      frames(30);
      await dom.flush();
      expect(dom.lockRequests.length).toBe(requests);

      dom.lockBehaviour = 'grant';
      dom.canvas.dispatchEvent(new Event('click'));
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(dom.fullscreenRequests).toBe(1);
    });

    it('a refused lock and a refused fullscreen leave the notice and nothing else', async () => {
      dom.lockBehaviour = 'reject';
      menu.callbacks.onStart();
      await dom.flush();
      const requests = dom.lockRequests.length;
      dom.refuseFullscreen();
      await dom.flush();
      frames(10);
      expect(game.state.current).toBe('menu');
      expect(menu.notice).toBe('Click to capture the mouse');
      expect(dom.lockRequests.length).toBe(requests);
      // A lock that drops later is the player's Esc, not the switch that never happened.
      dom.lockBehaviour = 'grant';
      dom.canvas.dispatchEvent(new Event('click'));
      await dom.flush();
      expect(game.state.current).toBe('playing');
      dom.refuseFullscreen();
      await dom.flush();
      dom.releaseLock();
      await dom.flush();
      expect(game.state.current).toBe('paused');
    });

    it('a second click during the switch does not ask for fullscreen twice', async () => {
      dom.lockBehaviour = 'silent';
      menu.callbacks.onStart();
      menu.callbacks.onStart();
      dom.canvas.dispatchEvent(new Event('click'));
      await dom.flush();
      expect(dom.fullscreenRequests).toBe(1);
      expect(dom.lockRequests.length).toBe(1);
    });

    it('does not resume behind the controls screen', async () => {
      await startRun();
      dom.releaseLock();
      expect(game.state.current).toBe('paused');
      menu.show('controls');
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(dom.lockRequests.length).toBe(1);
      // Back on the pause menu the usual click resumes, inside fullscreen, lock only.
      menu.show('pause');
      menu.callbacks.onResume();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(dom.fullscreenRequests).toBe(1);
    });

    it('Esc right after entering fullscreen takes both away: paused, and nothing is asked for without a click', async () => {
      await startRun();
      dom.completeFullscreen();
      dom.now += 100;
      // The browser has already left fullscreen when it reports the lost lock.
      (dom.document as Any).fullscreenElement = null;
      dom.releaseLock();
      await dom.flush();
      dom.leaveFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('paused');
      expect(menu.screen).toBe('pause');
      expect(dom.lockRequests.length).toBe(1);
      expect(dom.fullscreenRequests).toBe(1);
      // The click on Resume asks for both again.
      menu.callbacks.onResume();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(dom.fullscreenRequests).toBe(2);
    });

    it('follows a browser whose fullscreen request returns no promise', async () => {
      dom.fullscreenMode = 'legacy';
      await startRun();
      expect(dom.fullscreenRequests).toBe(1);
      dom.releaseLock();
      expect(game.state.current).toBe('paused');
      dom.completeFullscreen();
      await dom.flush();
      expect(game.state.current).toBe('playing');
    });

    it('never plays without the lock and never keeps the lock behind a menu, whatever the order', async () => {
      // Every interleaving of: lock granted (G), lock dropped (D), fullscreen applied (A), fullscreen reported (R).
      const orders = ['GDAR', 'GADR', 'GARD', 'AGDR', 'AGRD', 'ARGD', 'AG', 'GAR', 'ARG'];
      for (const order of orders) {
        boot();
        (dom.document as Any).fullscreenEnabled = true;
        dom.fullscreenMode = 'manual';
        // The first request is answered by hand (G); any later one is granted by the browser.
        dom.lockBehaviour = 'silent';
        menu.callbacks.onStart();
        dom.lockBehaviour = 'grant';
        for (const step of order) {
          if (step === 'G') {
            (dom.document as Any).pointerLockElement = dom.canvas;
            dom.document.dispatchEvent(new Event('pointerlockchange'));
          } else if (step === 'D') dom.releaseLock();
          else if (step === 'A') dom.applyFullscreenSilently();
          else dom.completeFullscreen();
          await dom.flush();
          frames(1);
          const playing = game.state.current === 'playing';
          expect(game.input.isLocked, `${order} at ${step}: lock without play, or play without lock`).toBe(playing);
          expect(menu.screen === 'none', `${order} at ${step}: menu and state disagree`).toBe(playing);
        }
        // Whatever the switch did to the lock, the one click on Start was enough.
        expect(game.state.current, `${order}: ended outside play`).toBe('playing');
        game.dispose();
      }
    });
  });

  it('guards page unload only while a run is in progress', async () => {
    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      dom.window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(false);
    await startRun();
    expect(unload()).toBe(true);
    dom.releaseLock();
    expect(unload()).toBe(true);
    menu.callbacks.onQuitToMenu();
    expect(unload()).toBe(false);
  });

  it('applies settings and resizes both cameras', async () => {
    game.settings.set({ reduceMotion: true });
    expect(body.calls).toContain('reduce:true');
    (dom.canvas as Any).clientWidth = 1000;
    (dom.canvas as Any).clientHeight = 500;
    dom.window.dispatchEvent(new Event('resize'));
    frames(1);
    expect(renderer.sizes.slice(-2)).toEqual([['ratio', 1], [1000, 500, false]]);
    expect(game.fpCamera.camera.aspect).toBe(2);
    expect(body.calls).toContain('aspect:2.000');
    expect(renderer.cameras[renderer.cameras.length - 1].aspect).toBe(2);
    game.settings.set({ reduceMotion: false });
    expect(body.calls).toContain('reduce:false');
  });

  it('pays the one-off costs of drawing and of sound behind the title screen', () => {
    game.prewarm();
    expect(renderer.log.filter((entry: string) => entry === 'compile').length).toBe(2);
    expect(hud.prewarmed).toBe(true);
    // Sound: what needs no user gesture is done now; the context itself still waits for one.
    expect(audio.calls).toContain('prepare');
    expect(audio.calls).not.toContain('unlock');
    expect(game.state.current).toBe('menu');
  });

  it('rehearses one first-person frame while loading and leaves the run as it found it', async () => {
    const spawns = player.spawns.length;
    const resets = body.calls.filter((call: string) => call === 'reset').length;
    game.prewarm();
    // One tick of the movement code and one update of the view, with the clock standing still...
    expect(player.steps).toBe(1);
    expect(player.inputs[0]).toMatchObject({ moveX: 0, moveZ: 0, jumpPressed: false, slideHeld: false });
    expect(body.updates).toBe(1);
    expect(body.updateDts).toEqual([0]);
    // ...then everything is back at the start of a run that has not begun.
    expect(player.spawns.length).toBe(spawns + 1);
    expect(body.calls.filter((call: string) => call === 'reset').length).toBe(resets + 1);
    expect(game.state.current).toBe('menu');
    expect(game.stats.time).toBe(0);
    expect(game.stats.timerRunning).toBe(false);
    expect(game.checkpoints.index).toBe(-1);
    expect(game.hint).toBe(null);
    expect(hud.visible).toBe(false);
    // Nothing was drawn for it, and no sound was asked for.
    expect(renderer.log).not.toContain('render');
    expect(audio.calls.filter((call: string) => call.startsWith('play:') || call.startsWith('event:'))).toEqual([]);
    // The first real run starts exactly like one without the rehearsal.
    await startRun();
    frames(1);
    expect(game.state.current).toBe('playing');
    expect(game.stats.time).toBe(0);
    const spawn = player.spawns[player.spawns.length - 1];
    expect([player.state.position.x, player.state.position.y, player.state.position.z]).toEqual([spawn.x, spawn.y, spawn.z]);
  });

  it('starts sound on the press of the mouse button, ahead of the click it becomes', async () => {
    const press = (button: number): void => {
      dom.window.dispatchEvent(Object.assign(new Event('mousedown'), { button }));
    };
    // Not on a press that no click on a menu button follows.
    press(2);
    expect(audio.calls).not.toContain('unlock');
    press(0);
    expect(audio.calls.filter((call: string) => call === 'unlock').length).toBe(1);
    // The press is only the head start: nothing else has happened yet.
    expect(game.state.current).toBe('menu');
    expect(dom.lockRequests.length).toBe(0);
    await startRun();
    expect(game.state.current).toBe('playing');
    // During the run a press costs nothing more than the same harmless call.
    const calls = audio.calls.length;
    press(0);
    expect(audio.calls.slice(calls)).toEqual(['unlock']);
    expect(game.state.current).toBe('playing');
  });

  it('picks up a new device pixel ratio that comes without a resize', () => {
    frames(3);
    const settled = renderer.sizes.length;
    frames(5);
    // Nothing is resized while nothing changes.
    expect(renderer.sizes.length).toBe(settled);

    // The window is dragged to a display with another scale: its CSS size and the canvas'
    // stay as they were, so no resize event and no observer callback arrives.
    (dom.window as Any).devicePixelRatio = 1.5;
    frames(1);
    expect(renderer.sizes.slice(settled)).toEqual([['ratio', 1.5], [1280, 720, false]]);
    expect(game.fpCamera.camera.aspect).toBeCloseTo(1280 / 720, 6);
    frames(5);
    expect(renderer.sizes.length).toBe(settled + 2);

    // A very dense display is capped, once.
    (dom.window as Any).devicePixelRatio = 3;
    frames(1);
    expect(renderer.sizes.slice(settled + 2)).toEqual([['ratio', 2], [1280, 720, false]]);
    (dom.window as Any).devicePixelRatio = 4;
    frames(5);
    expect(renderer.sizes.length).toBe(settled + 4);

    // A frame drawn outside the loop (the debug API's screenshots) notices it as well.
    (dom.window as Any).devicePixelRatio = 1;
    game.renderOnce();
    expect(renderer.sizes.slice(settled + 4)).toEqual([['ratio', 1], [1280, 720, false]]);
  });

  it('handles context loss and restore', async () => {
    await startRun();
    frames(2);
    const lost = new Event('webglcontextlost', { cancelable: true });
    dom.canvas.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    expect(game.state.current).toBe('paused');
    expect(menu.notice).toContain('graphics');
    const renders = renderer.log.length;
    frames(5);
    expect(renderer.log.length).toBe(renders);
    menu.callbacks.onResume();
    await dom.flush();
    expect(game.state.current).toBe('paused');
    dom.canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(dom.reloads).toBe(1);
    const unload = new Event('beforeunload', { cancelable: true });
    dom.window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(false);
  });

  it('dispose tears everything down', async () => {
    await startRun();
    frames(3);
    game.dispose();
    await dom.flush();
    expect(dom.pendingFrames()).toBe(0);
    expect(menu.disposed && hud.disposed && markers.disposed).toBe(true);
    expect((game.sky as Any).disposed && (game.materials as Any).disposed).toBe(true);
    expect(audio.calls).toContain('dispose');
    expect(body.calls).toContain('dispose');
    expect(renderer.log).toContain('dispose');
    expect((game.materials as Any).environments).toEqual([{ isTexture: true }, null]);
    const cityModule: Any = await import('../../src/world/CityGenerator');
    const meshModule: Any = await import('../../src/world/LevelMeshBuilder');
    expect(cityModule.__disposed.length).toBeGreaterThan(0);
    expect(meshModule.__disposed.length).toBeGreaterThan(0);
    const steps = player.steps;
    dom.key('keydown', 'KeyR');
    dom.window.dispatchEvent(new Event('blur'));
    dom.frame();
    expect(player.steps).toBe(steps);
    expect(game.stats.respawns).toBe(0);
    game.dispose();
  });
});

describe('Debug API', () => {
  let api: UpdraftDebugApi;
  let handle: DebugApiHandle;

  beforeEach(() => {
    dom = installFakeDom();
    handle = installDebugApi();
    api = (dom.window as Any).__updraft;
    expect(api.ready).toBe(false);
    expect(api.game).toBe(null);
    expect(() => api.snapshot()).toThrow();
    game = new Game(dom.canvas as unknown as HTMLCanvasElement, createUiRoot());
    handle.attach(game);
    menu = game.menu;
    hud = game.hud;
    audio = game.audio;
    player = game.player;
    body = game.body;
    renderer = game.renderer;
    game.start();
  });

  it('reports readiness, errors and a snapshot', () => {
    expect(api.ready).toBe(false);
    frames(1);
    expect(api.ready).toBe(true);
    expect(api.game).toBe(game);
    const snapshot = api.snapshot();
    expect(snapshot).toMatchObject({
      gameState: 'menu',
      menuScreen: 'main',
      pointerLocked: false,
      time: 0,
      timerRunning: false,
      checkpointIndex: -1,
      checkpointCount: 2,
      respawns: 0,
      hint: null,
      drawCalls: 7,
      triangles: 1000,
    });
    expect(snapshot.player).toMatchObject({ x: 0, y: 0, z: 0, mode: 'ground', grounded: true, context: 'none', yawDeg: 0 });
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);

    const error = Object.assign(new Event('error'), { message: 'Uncaught boom', filename: 'x.ts', lineno: 3 });
    dom.window.dispatchEvent(error);
    dom.window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('nope') }));
    handle.reportError('manual');
    expect(api.errors[0]).toBe('Uncaught boom (x.ts:3)');
    expect(api.errors[1]).toContain('Unhandled rejection: Error: nope');
    expect(api.errors[2]).toBe('manual');
    for (let i = 0; i < 500; i++) handle.reportError('flood');
    expect(api.errors.length).toBe(100);
  });

  it('start() plays without the lock and simulate() is exact and deterministic', () => {
    api.simulate(1, { moveZ: 1 });
    expect(player.steps).toBe(0);
    api.start();
    expect(game.state.current).toBe('playing');
    expect(dom.lockRequests.length).toBe(0);
    frames(3);
    expect(player.steps).toBe(6);
    expect(game.state.current).toBe('playing');

    const snapshot = api.simulate(0.5, { moveZ: 1, sprint: true, jump: true, interact: true });
    expect(player.steps).toBe(66);
    expect(snapshot.time).toBeCloseTo(0.5, 9);
    expect(snapshot.timerRunning).toBe(true);
    expect(snapshot.player.z).toBeCloseTo(-6, 6);
    expect(player.inputs[6]).toMatchObject({ jumpPressed: true, jumpHeld: true, interactPressed: true, sprint: true });
    expect(player.inputs[7]).toMatchObject({ jumpPressed: false, jumpHeld: true, interactPressed: false });
    expect(audio.calls).not.toContain('event:jump');
    expect(body.calls).toContain('event:jump');

    // Real time no longer moves a run that is stepped by hand.
    frames(30);
    expect(player.steps).toBe(66);
    expect(api.snapshot().player.z).toBeCloseTo(-6, 6);

    api.simulate(0.3, { moveX: 1, yawDeg: 90, pitchDeg: -10 });
    const turned = api.snapshot();
    expect(turned.player.yawDeg).toBeCloseTo(90, 9);
    expect(turned.player.pitchDeg).toBeCloseTo(-10, 9);
    // yaw 90 degrees looks toward -X, so "right" is -Z.
    expect(turned.player.z).toBeCloseTo(-9.6, 6);
    expect(turned.player.x).toBeCloseTo(0, 6);
    expect(turned.checkpointIndex).toBe(0);
    expect(turned.time).toBeCloseTo(0.8, 9);
    expect(audio.calls).not.toContain('play:checkpoint');
    expect(hud.checkpointsShown.length).toBe(1);
  });

  it('simulate() runs the same rules: kill plane, finish, early stop', () => {
    api.start();
    const fallen = api.simulate(0.5, { slide: true });
    expect(fallen.respawns).toBe(1);
    expect(fallen.gameState).toBe('playing');
    expect(fallen.timerRunning).toBe(false);

    // The toy player kept sinking after its respawn: put it back on the route.
    api.teleport(0, 0, 0);
    const done = api.simulate(60, { moveZ: 1 });
    expect(done.gameState).toBe('finished');
    expect(done.menuScreen).toBe('finish');
    expect(done.time).toBeCloseTo(2.5, 6);
    expect(player.steps).toBeLessThan(60 + 60 + 320);
    const steps = player.steps;
    api.simulate(1, { moveZ: 1 });
    expect(player.steps).toBe(steps);
    expect(audio.calls).not.toContain('play:finish');
    expect(menu.finishes.length).toBe(1);
    // A run that was placed and stepped by the API is shown, never stored.
    expect(menu.finishes[0]).toMatchObject({ recorded: false, isNewBest: false, best: null, previousBest: null });
    expect(game.settings.getBestTime()).toBe(null);
    expect(storedRecords()).toEqual({ bestTime: null, bestSplits: null });

    // A restart from the finish screen of a debug run needs no lock either.
    menu.callbacks.onRestartRun();
    expect(game.state.current).toBe('playing');
    expect(dom.lockRequests.length).toBe(0);
    frames(2);
    // Two 60 Hz frames are four ticks, give or take the one that rounding leaves in the accumulator.
    expect(player.steps - steps).toBeGreaterThanOrEqual(3);
    expect(player.steps - steps).toBeLessThanOrEqual(4);
  });

  it('teleport() places the player and freezes real time; setLook() turns', () => {
    api.start();
    api.teleport(3, 4, -15, 45, 20);
    const placed = api.snapshot();
    expect(placed.player).toMatchObject({ x: 3, y: 4, z: -15 });
    expect(placed.player.yawDeg).toBeCloseTo(45, 9);
    expect(placed.player.pitchDeg).toBeCloseTo(20, 9);
    const steps = player.steps;
    frames(10);
    expect(player.steps).toBe(steps);
    api.setLook(-30, 5);
    expect(api.snapshot().player.yawDeg).toBeCloseTo(-30, 9);
    api.teleport(0, 0, 0);
    expect(api.snapshot().player.yawDeg).toBeCloseTo(0, 9);
    expect(api.snapshot().player.pitchDeg).toBeCloseTo(0, 9);
  });

  it('setInputSource() drives the real-time loop without the lock', async () => {
    let calls = 0;
    api.setInputSource((state) => {
      calls++;
      return {
        moveX: 0,
        moveZ: state.position.z > -5 ? 1 : 0,
        sprint: false,
        jumpHeld: false,
        jumpPressed: false,
        slideHeld: false,
        slidePressed: false,
        interactPressed: false,
        yaw: 0,
        pitch: 0.1,
      };
    });
    menu.callbacks.onStart();
    expect(game.state.current).toBe('playing');
    expect(dom.lockRequests.length).toBe(0);
    frames(60);
    expect(calls).toBe(120);
    expect(Math.abs(api.snapshot().player.z + 5)).toBeLessThan(0.11);
    expect(api.snapshot().player.pitchDeg).toBeCloseTo(0.1 * (180 / Math.PI), 9);
    // Without the source, a run that needs the mouse cannot go on.
    api.setInputSource(null);
    expect(game.state.current).toBe('paused');
  });

  it('setInputSource() hands a hand-stepped debug run back to real time', () => {
    api.start();
    api.simulate(0.1);
    const steps = player.steps;
    frames(5);
    expect(player.steps).toBe(steps);
    api.setInputSource(null);
    expect(game.state.current).toBe('playing');
    frames(5);
    expect(player.steps).toBe(steps + 10);
  });

  it('a test-driven run ignores window blur and renders identical frames between steps', () => {
    api.start();
    dom.window.dispatchEvent(new Event('blur'));
    expect(game.state.current).toBe('playing');
    api.simulate(0.2, { moveZ: 1 });
    // simulate() advances the view with the simulation, one tick of view time per tick.
    expect(body.updateDts.slice(-24).every((dt: number) => dt === DT)).toBe(true);
    api.renderOnce();
    api.renderOnce();
    frames(2);
    expect(body.updateDts.slice(-4)).toEqual([0, 0, 0, 0]);
    // A hidden tab still stops everything, test-driven or not.
    dom.document.hidden = true;
    dom.document.dispatchEvent(new Event('visibilitychange'));
    expect(game.state.current).toBe('paused');
    dom.document.hidden = false;
  });

  it('simulate() on a mouse-captured run keeps real time running', async () => {
    await startRun();
    api.simulate(0.1, { moveZ: 1 });
    expect(player.steps).toBe(12);
    frames(5);
    expect(player.steps).toBe(22);
  });

  it('renderOnce() and freeCamera()', () => {
    api.start();
    api.renderOnce();
    expect(renderer.log).toEqual(['clear', 'render', 'clearDepth', 'render']);
    expect(api.ready).toBe(true);
    api.freeCamera({ x: 10, y: 20, z: 30, lookX: 0, lookY: 0, lookZ: 0, fov: 35 });
    api.renderOnce();
    const camera = renderer.cameras[renderer.cameras.length - 1];
    expect(renderer.log.slice(-2)).toEqual(['clear', 'render']);
    expect(camera.position.toArray()).toEqual([10, 20, 30]);
    expect(camera.fov).toBe(35);
    expect(body.visible).toBe(false);
    // Nothing covers a beauty shot: the interface is taken off the screen.
    expect(uiRoot.style.display).toBe('none');
    api.freeCamera({ x: 1, y: 2, z: 3, lookX: 0, lookY: 0, lookZ: 0 });
    api.renderOnce();
    expect(renderer.cameras[renderer.cameras.length - 1].fov).toBe(55);
    api.freeCamera(null);
    api.renderOnce();
    expect(renderer.log.slice(-4)).toEqual(['clear', 'render', 'clearDepth', 'render']);
    expect(body.visible).toBe(true);
    expect(uiRoot.style.display).toBe('');
  });

  describe('records', () => {
    /** The toy route takes 2.5 s on foot: 30 m at 12 m/s. */
    const ROUTE_SECONDS = 2.5;

    /** Holds W through real-time frames until the finish screen is up. */
    function runToFinish(): Any {
      dom.key('keydown', 'KeyW');
      frames(200);
      dom.key('keyup', 'KeyW');
      expect(game.state.current).toBe('finished');
      return menu.finishes[menu.finishes.length - 1];
    }

    const forward = (): InputFrame => ({
      moveX: 0,
      moveZ: 1,
      sprint: false,
      jumpHeld: false,
      jumpPressed: false,
      slideHeld: false,
      slidePressed: false,
      interactPressed: false,
      yaw: 0,
      pitch: 0,
    });

    it.each<[string, () => void]>([
      ['teleport()', () => api.teleport(0, 0, -29)],
      ['simulate()', () => void api.simulate(0.1, { moveZ: 1 })],
      ['setLook()', () => api.setLook(0, 0)],
      ['setInputSource()', () => api.setInputSource(forward)],
    ])('%s on a run played with mouse and keyboard keeps it off the records', async (_name, interfere) => {
      await startRun();
      frames(3);
      interfere();
      const summary = runToFinish();
      expect(summary).toMatchObject({ recorded: false, isNewBest: false, best: null, previousBest: null });
      expect(summary.time).toBeGreaterThan(0);
      expect(game.settings.getBestTime()).toBe(null);
      expect(storedRecords()).toEqual({ bestTime: null, bestSplits: null });
    });

    it('a run driven by an input source from the Start button on is not recorded', async () => {
      api.setInputSource(forward);
      menu.callbacks.onStart();
      frames(200);
      expect(game.state.current).toBe('finished');
      expect(menu.finishes[0]).toMatchObject({ recorded: false, isNewBest: false, best: null });
      expect(storedRecords()).toEqual({ bestTime: null, bestSplits: null });

      // Nor is the next one, which the source drove half of before the keyboard took over.
      menu.callbacks.onRestartRun();
      frames(30);
      api.setInputSource(null);
      expect(game.state.current).toBe('paused');
      menu.callbacks.onResume();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(runToFinish().recorded).toBe(false);
      expect(storedRecords()).toEqual({ bestTime: null, bestSplits: null });
    });

    it('leaves a standing record alone, and the next clean run counts again', async () => {
      await startRun();
      const clean = runToFinish();
      expect(clean).toMatchObject({ recorded: true, isNewBest: true, previousBest: null });
      expect(clean.time).toBeCloseTo(ROUTE_SECONDS, 9);
      const records = storedRecords();
      expect(Number(records.bestTime)).toBeCloseTo(ROUTE_SECONDS, 9);

      // One step from the finish: 0.1 s would be a record by a wide margin.
      menu.callbacks.onRestartRun();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      api.teleport(0, 0, -29);
      const assisted = runToFinish();
      expect(assisted.time).toBeLessThan(0.5);
      expect(assisted).toMatchObject({ recorded: false, isNewBest: false });
      expect(assisted.best).toBeCloseTo(ROUTE_SECONDS, 9);
      expect(assisted.previousBest).toBeCloseTo(ROUTE_SECONDS, 9);
      expect(game.settings.getBestTime()).toBeCloseTo(ROUTE_SECONDS, 9);
      expect(storedRecords()).toEqual(records);

      // Restarting clears the mark: this run is the player's own again, and its checkpoint
      // deltas still compare with the splits of the clean run.
      menu.callbacks.onRestartRun();
      await dom.flush();
      const again = runToFinish();
      expect(again).toMatchObject({ recorded: true, isNewBest: false });
      expect(again.best).toBeCloseTo(ROUTE_SECONDS, 9);
      expect(hud.checkpointsShown[hud.checkpointsShown.length - 1][2]).toBe('+0.00');
    });

    it('start() runs stay off the records through a restart, and the Start button clears the mark', async () => {
      api.start();
      runToFinish();
      expect(menu.finishes[0].recorded).toBe(false);
      // Restarting a debug run is still a debug run (it needs no pointer lock).
      menu.callbacks.onRestartRun();
      expect(dom.lockRequests.length).toBe(0);
      expect(runToFinish().recorded).toBe(false);
      expect(storedRecords()).toEqual({ bestTime: null, bestSplits: null });

      menu.callbacks.onQuitToMenu();
      await startRun();
      expect(runToFinish()).toMatchObject({ recorded: true, isNewBest: true });
    });
  });
});

describe('Debug API switch', () => {
  it('is on in a development build and behind ?debug in a production build', () => {
    expect(isDebugApiEnabled(true, '')).toBe(true);
    expect(isDebugApiEnabled(true, '?anything=1')).toBe(true);
    expect(isDebugApiEnabled(false, '')).toBe(false);
    expect(isDebugApiEnabled(false, '?')).toBe(false);
    expect(isDebugApiEnabled(false, '?debug')).toBe(true);
    expect(isDebugApiEnabled(false, '?debug=1')).toBe(true);
    expect(isDebugApiEnabled(false, '?level=2&debug')).toBe(true);
    // Only the parameter itself counts, not a name or a value that merely contains the word.
    expect(isDebugApiEnabled(false, '?debugger')).toBe(false);
    expect(isDebugApiEnabled(false, '?mode=debug')).toBe(false);
    expect(isDebugApiEnabled(false, '?nodebug')).toBe(false);
  });
});
