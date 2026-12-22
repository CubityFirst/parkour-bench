/**
 * The game shell assembled in Node: the REAL Game wired to the real player controller,
 * collision world, first-person camera and body, lighting, route markers, city generator,
 * mesh builder, checkpoint tracker and audio manager (on an offline Web Audio stand-in).
 * Only what cannot exist in Node is faked: the WebGL renderer, the canvas-painted material
 * library, the sky's reflection map and the DOM interface (HUD and Menu). The level is a
 * small hand-made blueprint, so every rule can be reached in a few steps; the real level
 * is covered by realLevel.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeDom, type FakeDom } from './support/fakeDom';
import { installMock, MockAudioContext, uninstallMock } from './support/webAudioMock';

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
    constructor(public params: unknown) {}
    setPixelRatio() {}
    setSize() {}
    clear() {
      this.log.push('clear');
    }
    clearDepth() {
      this.log.push('clearDepth');
    }
    /** Does what a renderer does before drawing: brings every world matrix up to date. */
    render(scene: { updateMatrixWorld(): void }, camera: { updateMatrixWorld(): void }) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      this.log.push('render');
      this.cameras.push(camera);
    }
    dispose() {
      this.log.push('dispose');
    }
  }
  return { ...actual, WebGLRenderer: FakeRenderer };
});

vi.mock('../../src/world/Materials', async () => {
  const THREE = await vi.importActual<typeof import('three')>('three');
  return {
    createMaterialLibrary: () => {
      const cache = new Map<string, InstanceType<typeof THREE.MeshStandardMaterial>>();
      return {
        environments: [] as unknown[],
        get(key: string) {
          let material = cache.get(key);
          if (!material) {
            material = new THREE.MeshStandardMaterial({ vertexColors: true });
            material.name = key;
            cache.set(key, material);
          }
          return material;
        },
        copy(key: string) {
          const material = this.get(key).clone();
          cache.set(`${key}#${cache.size}`, material);
          return material;
        },
        tileSize: () => 4,
        setEnvironment(texture: unknown) {
          this.environments.push(texture);
        },
        dispose() {
          for (const material of cache.values()) material.dispose();
        },
      };
    },
  };
});

vi.mock('../../src/world/Sky', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/world/Sky')>();
  const THREE = await vi.importActual<typeof import('three')>('three');
  class NodeSky extends actual.Sky {
    /** The real one renders the sky with the GPU. */
    override createEnvironment() {
      return new THREE.Texture();
    }
  }
  return { ...actual, Sky: NodeSky };
});

vi.mock('../../src/ui/HUD', () => ({
  HUD: class {
    visible = false;
    timer: [number, boolean] = [0, false];
    momentum: [number, number] = [0, 0];
    progress: [number, number] = [0, 0];
    checkpointsShown: unknown[][] = [];
    flashes: string[] = [];
    hint: unknown = undefined;
    context = 'none';
    setVisible(visible: boolean) {
      this.visible = visible;
    }
    setTimer(seconds: number, running: boolean) {
      this.timer = [seconds, running];
    }
    setMomentum(speed: number, flow: number) {
      this.momentum = [speed, flow];
    }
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
    }
    dispose() {}
  },
}));

vi.mock('../../src/ui/Menu', () => ({
  Menu: class {
    screen = 'none';
    notice: string | null = null;
    finishes: unknown[] = [];
    constructor(
      public root: unknown,
      public settings: unknown,
      public callbacks: Record<string, (...args: unknown[]) => void>,
    ) {}
    show(screen: string) {
      this.screen = screen;
    }
    showFinish(summary: unknown) {
      this.finishes.push(summary);
      this.show('finish');
    }
    setNotice(text: string | null) {
      this.notice = text;
    }
    dispose() {}
  },
}));

/**
 * Two flat roofs with their tops at y = 0, a 4 m gap between them, and a low crate to vault.
 * North is -Z: the route runs from the spawn at z = 0 to the finish at z = -84.
 */
vi.mock('../../src/world/Level', () => ({
  buildLevel: () => ({
    cameraShots: [
      { x: 30, y: 25, z: 30, lookX: 0, lookY: 0, lookZ: -20 },
      { x: -40, y: 30, z: -80, lookX: 0, lookY: 0, lookZ: -70 },
    ],
    parts: [
      { shape: 'box', x: 0, y: -10, z: -20, sx: 20, sy: 20, sz: 60, mat: 'plaster', collide: true },
      { shape: 'box', x: 0, y: -10, z: -72, sx: 20, sy: 20, sz: 36, mat: 'sandstone', collide: true },
      { shape: 'box', x: 6, y: 0.5, z: -30, sx: 3, sy: 1, sz: 0.8, mat: 'accent', collide: true },
      { shape: 'cylinder', x: -8, y: 1.5, z: -10, sx: 0.4, sy: 3, sz: 0.4, mat: 'metal' },
    ],
    colliders: [],
    spawn: { x: 0, y: 0, z: 0, yaw: 0 },
    checkpoints: [
      {
        id: 'cp-yard',
        label: 'Yard',
        trigger: { minX: -10, maxX: 10, minY: -1, maxY: 4, minZ: -22, maxZ: -18 },
        respawn: { x: 0, y: 0, z: -20, yaw: 0 },
      },
      {
        id: 'cp-far',
        label: 'Far Roof',
        trigger: { minX: -10, maxX: 10, minY: -1, maxY: 4, minZ: -60, maxZ: -56 },
        respawn: { x: 0, y: 0, z: -58, yaw: 0 },
      },
    ],
    finish: { minX: -10, maxX: 10, minY: -1, maxY: 4, minZ: -86, maxZ: -82 },
    killY: -30,
    hints: [
      { id: 'hint-sprint', zone: { minX: -10, maxX: 10, minY: -1, maxY: 4, minZ: -6, maxZ: 6 }, keys: ['Shift'], text: 'Sprint' },
    ],
    buildings: [
      { minX: -10, maxX: 10, minZ: -50, maxZ: 10, topY: 0 },
      { minX: -10, maxX: 10, minZ: -90, maxZ: -54, topY: 0 },
    ],
    bounds: { minX: -10, maxX: 10, minY: -20, maxY: 4, minZ: -90, maxZ: 10 },
    streetY: -110,
  }),
}));

import { Game } from '../../src/game/Game';
import { installDebugApi, type DebugSnapshot, type UpdraftDebugApi } from '../../src/game/DebugApi';
import { PLAYER } from '../../src/player/PlayerConfig';
import type { InputFrame, PlayerEvent, PlayerState } from '../../src/player/PlayerTypes';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const DT = PLAYER.fixedDt;

let dom: FakeDom;
let game: Game;
let api: UpdraftDebugApi;
let hud: Any;
let menu: Any;
let renderer: Any;
let consoleNoise: string[];

function frames(count: number, ms = 1000 / 60): void {
  for (let i = 0; i < count; i++) dom.frame(ms);
}

/** Keeps calling simulate() in short steps until `done(snapshot)` holds. */
function simulateUntil(
  done: (snapshot: DebugSnapshot) => boolean,
  input: Parameters<UpdraftDebugApi['simulate']>[1],
  maxSeconds = 20,
): DebugSnapshot {
  let snapshot = api.snapshot();
  for (let elapsed = 0; elapsed < maxSeconds && !done(snapshot); elapsed += 0.05) {
    snapshot = api.simulate(0.05, input);
  }
  expect(done(snapshot), `condition not reached within ${maxSeconds} s: ${JSON.stringify(snapshot.player)}`).toBe(true);
  return snapshot;
}

beforeEach(() => {
  dom = installFakeDom();
  installMock();
  MockAudioContext.instances.length = 0;
  consoleNoise = [];
  vi.spyOn(console, 'warn').mockImplementation((...args) => void consoleNoise.push(`warn: ${args.join(' ')}`));
  vi.spyOn(console, 'error').mockImplementation((...args) => void consoleNoise.push(`error: ${args.join(' ')}`));
  const handle = installDebugApi();
  game = new Game(dom.canvas as unknown as HTMLCanvasElement, { style: {} } as unknown as HTMLElement);
  handle.attach(game);
  api = (dom.window as Any).__updraft;
  hud = game.hud;
  menu = game.menu;
  renderer = game.renderer;
  game.start();
});

afterEach(() => {
  game.dispose();
  uninstallMock();
  vi.restoreAllMocks();
});

describe('Game with the real modules', () => {
  it('assembles the scene and tours the menu without console noise', () => {
    const names = game.scene.children.map((child) => child.name || child.type);
    expect(names).toContain('sky');
    expect(names).toContain('level');
    expect(names).toContain('city');
    expect(names).toContain('route-markers');
    expect(names).toContain('DirectionalLight');
    expect(names).toContain('HemisphereLight');
    expect(game.scene.fog).not.toBe(null);
    expect(game.world.colliders.length).toBe(3);
    expect((game.materials as Any).environments.length).toBe(1);

    frames(120);
    expect(api.ready).toBe(true);
    const camera = renderer.cameras[renderer.cameras.length - 1];
    expect(camera).not.toBe(game.fpCamera.camera);
    expect(Number.isFinite(camera.matrixWorld.elements.reduce((sum: number, value: number) => sum + value, 0))).toBe(true);
    // The sun follows the scripted camera's subject, and its shadow camera has a sane frame.
    const sun = game.lighting.sun;
    expect(sun.position.distanceTo(sun.target.position)).toBeGreaterThan(100);
    expect(renderer.log).not.toContain('clearDepth');
    expect(api.snapshot().gameState).toBe('menu');
    expect(api.errors).toEqual([]);
    expect(consoleNoise).toEqual([]);
  });

  it('plays a whole run through simulate(): sprint, checkpoint, vault prompt, gap jump, finish', () => {
    api.start();
    let snapshot = api.snapshot();
    expect(snapshot.gameState).toBe('playing');
    expect(snapshot.player).toMatchObject({ x: 0, y: 0, z: 0, grounded: true, mode: 'ground' });
    expect(snapshot.hint).toBe(null);

    // Standing still costs no time, and the tutorial hint of the start zone shows up.
    snapshot = api.simulate(0.5);
    expect(snapshot.time).toBe(0);
    expect(snapshot.timerRunning).toBe(false);
    expect(snapshot.hint).toBe('hint-sprint');
    expect(snapshot.player.grounded).toBe(true);
    expect(Math.abs(snapshot.player.y)).toBeLessThan(1e-6);

    // Sprint north: the clock counts exact ticks and the player reaches sprint speed.
    snapshot = api.simulate(2, { moveZ: 1, sprint: true });
    expect(snapshot.time).toBeCloseTo(2, 9);
    expect(snapshot.timerRunning).toBe(true);
    expect(snapshot.player.speed).toBeGreaterThan(PLAYER.runSpeed + 1);
    expect(snapshot.player.speed).toBeLessThanOrEqual(PLAYER.sprintSpeed + PLAYER.flowBonusSpeed + 1e-6);
    expect(snapshot.player.z).toBeLessThan(-10);
    expect(Math.abs(snapshot.player.x)).toBeLessThan(1e-6);
    expect(snapshot.player.sprinting).toBe(true);
    expect(snapshot.hint).toBe(null);

    snapshot = simulateUntil((s) => s.checkpointIndex === 0, { moveZ: 1, sprint: true });
    expect(hud.checkpointsShown.length).toBe(1);
    expect(hud.checkpointsShown[0][0]).toBe('Yard');
    expect(hud.checkpointsShown[0][2]).toBe(undefined);
    const yardSplit = game.stats.splits[0].time;
    expect(yardSplit).toBeGreaterThan(2);
    expect(yardSplit).toBeLessThan(4);

    // The view follows the simulation: eye above the feet, looking north.
    api.renderOnce();
    const eye = game.fpCamera.camera.position;
    expect(eye.x).toBeCloseTo(snapshot.player.x, 1);
    expect(eye.z).toBeCloseTo(snapshot.player.z, 1);
    expect(eye.y - snapshot.player.y).toBeGreaterThan(1.3);
    expect(eye.y - snapshot.player.y).toBeLessThan(1.8);
    expect(renderer.log.slice(-4)).toEqual(['clear', 'render', 'clearDepth', 'render']);
    // First person: the sun's shadow frame sits ahead of the player, not behind.
    expect(game.lighting.sun.target.position.z).toBeLessThan(snapshot.player.z);

    // Run up to the edge of the first roof (z = -50) and jump the 4 m gap.
    snapshot = simulateUntil((s) => s.player.z < -48.6, { moveZ: 1, sprint: true });
    expect(snapshot.player.grounded).toBe(true);
    snapshot = api.simulate(0.05, { moveZ: 1, sprint: true, jump: true });
    expect(snapshot.player.mode).toBe('air');
    expect(snapshot.player.vy).toBeGreaterThan(0);
    snapshot = simulateUntil((s) => s.player.grounded, { moveZ: 1, sprint: true, jump: true }, 3);
    expect(snapshot.player.z).toBeLessThan(-54);
    expect(Math.abs(snapshot.player.y)).toBeLessThan(1e-6);
    expect(snapshot.respawns).toBe(0);

    snapshot = simulateUntil((s) => s.gameState === 'finished', { moveZ: 1, sprint: true });
    expect(snapshot.checkpointIndex).toBe(1);
    expect(snapshot.menuScreen).toBe('finish');
    expect(snapshot.timerRunning).toBe(false);
    expect(hud.flashes).toEqual(['finish']);
    const summary = menu.finishes[0];
    expect(summary.time).toBeCloseTo(snapshot.time, 12);
    // Stepped by the debug API: the run is shown on the finish screen but is nobody's record.
    expect(summary).toMatchObject({ recorded: false, isNewBest: false, best: null, previousBest: null });
    expect(summary.splits.map((split: Any) => split.label)).toEqual(['Yard', 'Far Roof']);
    expect(summary.splits[0].time).toBe(yardSplit);
    // The whole 84 m at sprint speed takes about ten seconds.
    expect(summary.time).toBeGreaterThan(8);
    expect(summary.time).toBeLessThan(14);
    // The run time is a whole number of ticks.
    expect(Math.abs(summary.time / DT - Math.round(summary.time / DT))).toBeLessThan(1e-6);
    expect(game.settings.getBestTime()).toBe(null);

    // Finish screen: the orbiting camera takes over and nothing simulates any more.
    const z = snapshot.player.z;
    frames(30);
    expect(api.snapshot().player.z).toBe(z);
    expect(renderer.cameras[renderer.cameras.length - 1]).not.toBe(game.fpCamera.camera);
    expect(renderer.log.slice(-2)).toEqual(['clear', 'render']);

    // Second run, identical inputs up to the first checkpoint: the very same split, and no
    // best run to compare it with, because the first one left none behind.
    api.start();
    api.simulate(0.5);
    api.simulate(2, { moveZ: 1, sprint: true });
    simulateUntil((s) => s.checkpointIndex === 0, { moveZ: 1, sprint: true });
    expect(game.stats.splits[0].time).toBe(yardSplit);
    expect(hud.checkpointsShown[hud.checkpointsShown.length - 1][2]).toBe(undefined);

    expect(api.errors).toEqual([]);
    expect(consoleNoise).toEqual([]);
  });

  it('records a run played with mouse and keyboard, and measures the next one against it', async () => {
    /**
     * One whole run on the keyboard: sprint north from the Start (or Restart) button, jump
     * the gap, cross the finish. Whole-millisecond frames keep the two runs tick for tick alike.
     */
    const playRun = async (begin: () => void): Promise<Any> => {
      begin();
      await dom.flush();
      expect(game.state.current).toBe('playing');
      expect(game.input.isLocked).toBe(true);
      dom.key('keydown', 'KeyW');
      dom.key('keydown', 'ShiftLeft');
      let jumped = false;
      for (let frame = 0; frame < 4000 && game.state.current === 'playing'; frame++) {
        if (!jumped && game.player.state.position.z < -48.6) {
          dom.key('keydown', 'Space');
          jumped = true;
        }
        dom.frame(8);
      }
      for (const code of ['KeyW', 'ShiftLeft', 'Space']) dom.key('keyup', code);
      expect(game.state.current).toBe('finished');
      return menu.finishes[menu.finishes.length - 1];
    };

    const first = await playRun(() => menu.callbacks.onStart());
    expect(first).toMatchObject({ recorded: true, isNewBest: true, previousBest: null, respawns: 0 });
    expect(first.best).toBe(first.time);
    expect(first.time).toBeGreaterThan(8);
    expect(first.time).toBeLessThan(14);
    expect(game.settings.getBestTime()).toBe(first.time);
    expect(hud.checkpointsShown.map((shown: unknown[]) => shown[2])).toEqual([undefined, undefined]);

    // The same inputs again: level with the record at every checkpoint and at the finish.
    const second = await playRun(() => menu.callbacks.onRestartRun());
    expect(second.time).toBe(first.time);
    expect(second).toMatchObject({ recorded: true, isNewBest: false, best: first.time, previousBest: first.time });
    expect(hud.checkpointsShown.slice(2).map((shown: unknown[]) => shown[2])).toEqual(['+0.00', '+0.00']);
    expect(game.settings.getBestTime()).toBe(first.time);
    expect(consoleNoise).toEqual([]);
  });

  it('respawns from the kill plane and on R, with a settled player and view', () => {
    api.start();
    simulateUntil((s) => s.checkpointIndex === 0, { moveZ: 1, sprint: true });
    const timeAtCheckpoint = api.snapshot().time;

    // Over the void east of the roof: a 35 m fall to the kill plane.
    api.teleport(40, 5, -20, 90, -30);
    let snapshot = api.snapshot();
    expect(snapshot.player).toMatchObject({ x: 40, y: 5, z: -20, vx: 0, vy: 0, vz: 0, grounded: false, mode: 'air' });
    expect(snapshot.player.yawDeg).toBeCloseTo(90, 9);
    expect(snapshot.player.pitchDeg).toBeCloseTo(-30, 9);

    snapshot = simulateUntil((s) => s.respawns === 1, {}, 5);
    expect(snapshot.gameState).toBe('playing');
    expect(snapshot.player.x).toBeCloseTo(0, 6);
    expect(snapshot.player.z).toBeCloseTo(-20, 6);
    expect(snapshot.player.yawDeg).toBeCloseTo(0, 9);
    expect(snapshot.player.pitchDeg).toBeCloseTo(0, 9);
    expect(snapshot.player.speed).toBe(0);
    expect(hud.flashes).toEqual(['respawn']);
    // The clock kept running through the fall.
    expect(snapshot.time).toBeGreaterThan(timeAtCheckpoint + 1);

    snapshot = api.simulate(0.2);
    expect(snapshot.player.grounded).toBe(true);
    expect(Math.abs(snapshot.player.y)).toBeLessThan(1e-6);

    // R while sprinting: back at the checkpoint at once, standing still.
    api.simulate(1, { moveZ: 1, sprint: true });
    expect(api.snapshot().player.z).toBeLessThan(-22);
    dom.key('keydown', 'KeyR');
    dom.key('keyup', 'KeyR');
    snapshot = api.snapshot();
    expect(snapshot.respawns).toBe(2);
    expect(snapshot.player.z).toBeCloseTo(-20, 6);
    expect(snapshot.player.speed).toBe(0);
    expect(snapshot.player.vx === 0 && snapshot.player.vy === 0 && snapshot.player.vz === 0).toBe(true);
    api.renderOnce();
    expect(game.fpCamera.camera.position.z).toBeCloseTo(-20, 3);
    expect(game.fpCamera.camera.rotation.z).toBeCloseTo(0, 6);
    expect(consoleNoise).toEqual([]);
  });

  it('offers and performs a vault through the interact key', () => {
    api.start();
    // The crate is 1 m tall and 0.8 m deep, centred at x = 6, z = -30.
    api.teleport(6, 0, -27.5);
    api.simulate(0.1);
    let snapshot = simulateUntil((s) => s.player.context !== 'none' || s.player.z < -29.2, { moveZ: 1 }, 3);
    expect(snapshot.player.context).toBe('vault');
    api.renderOnce();
    expect(hud.context).toBe('vault');

    const modes = new Set<string>();
    const events: string[] = [];
    const off = game.player.onEvent((event: PlayerEvent) => events.push(event.type));
    snapshot = api.simulate(DT, { moveZ: 1, interact: true });
    modes.add(snapshot.player.mode);
    for (let i = 0; i < 40 && snapshot.player.z > -31; i++) {
      snapshot = api.simulate(0.05, { moveZ: 1 });
      modes.add(snapshot.player.mode);
    }
    off();
    expect(modes.has('vault')).toBe(true);
    expect(events).toContain('vaultStart');
    expect(events).toContain('vaultEnd');
    expect(snapshot.player.z).toBeLessThan(-30.4);
    expect(consoleNoise).toEqual([]);
  });

  it('runs the real-time loop from an input source, with frame-rate independent results', () => {
    const drive = (state: PlayerState): InputFrame => ({
      moveX: 0,
      moveZ: state.position.z > -12 ? 1 : 0,
      sprint: true,
      jumpHeld: false,
      jumpPressed: false,
      slideHeld: false,
      slidePressed: false,
      interactPressed: false,
      yaw: 0,
      pitch: 0,
    });

    const runAt = (frameMs: number, frameCount: number): DebugSnapshot => {
      api.setInputSource(drive);
      api.start();
      frames(frameCount, frameMs);
      const snapshot = api.snapshot();
      api.setInputSource(null);
      return snapshot;
    };

    const at60 = runAt(1000 / 60, 240);
    expect(at60.gameState).toBe('playing');
    expect(at60.player.z).toBeLessThan(-12);
    expect(at60.player.speed).toBeLessThan(0.01);
    expect(at60.fps).toBeGreaterThan(55);
    expect(hud.visible).toBe(true);
    expect(hud.timer[1]).toBe(true);

    const at144 = runAt(1000 / 144, 576);
    const at30 = runAt(1000 / 30, 120);
    // The player stops where the simulation says, whatever the frame rate was.
    expect(at144.player.z).toBeCloseTo(at60.player.z, 9);
    expect(at30.player.z).toBeCloseTo(at60.player.z, 9);
    expect(consoleNoise).toEqual([]);
  });

  it('drives the real audio manager in the order it asked for', async () => {
    // A real Start click: unlock, then the click sound, then the run begins on the lock.
    menu.callbacks.onStart();
    menu.callbacks.onUiSound('click');
    await dom.flush();
    expect(game.state.current).toBe('playing');
    expect(MockAudioContext.instances.length).toBe(1);
    const context = MockAudioContext.instances[0];
    expect(context.state).toBe('running');
    const nodesAfterStart = context.nodesCreated;
    expect(nodesAfterStart).toBeGreaterThan(10);

    dom.key('keydown', 'KeyW');
    dom.key('keydown', 'ShiftLeft');
    for (let i = 0; i < 180; i++) {
      dom.frame(1000 / 60);
      context.render(1 / 60);
    }
    // Footsteps were played while sprinting.
    expect(context.nodesCreated).toBeGreaterThan(nodesAfterStart);
    dom.key('keydown', 'Space');
    for (let i = 0; i < 60; i++) {
      dom.frame(1000 / 60);
      context.render(1 / 60);
    }
    dom.key('keyup', 'Space');
    dom.key('keyup', 'KeyW');
    dom.key('keyup', 'ShiftLeft');

    // Pause (Esc -> lock lost), hover a button, resume, respawn, quit.
    dom.releaseLock();
    expect(game.state.current).toBe('paused');
    menu.callbacks.onUiSound('hover');
    for (let i = 0; i < 30; i++) {
      dom.frame(1000 / 60);
      context.render(1 / 60);
    }
    menu.callbacks.onResume();
    menu.callbacks.onUiSound('click');
    await dom.flush();
    expect(game.state.current).toBe('playing');
    dom.key('keydown', 'KeyR');
    dom.key('keyup', 'KeyR');
    for (let i = 0; i < 30; i++) {
      dom.frame(1000 / 60);
      context.render(1 / 60);
    }
    dom.releaseLock();
    menu.callbacks.onQuitToMenu();
    for (let i = 0; i < 30; i++) {
      dom.frame(1000 / 60);
      context.render(1 / 60);
    }

    expect(context.violations).toEqual([]);
    expect(consoleNoise).toEqual([]);
    game.dispose();
    await dom.flush();
    expect(context.state).toBe('closed');
  });
});
