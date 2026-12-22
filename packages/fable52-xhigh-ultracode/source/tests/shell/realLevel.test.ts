/**
 * The game shell against the REAL level blueprint (src/world/Level.ts), in Node. Same fakes
 * as assembly.test.ts (renderer, material library, sky reflection map, HUD, Menu), but
 * nothing about the level is faked. Besides the state flow it measures what
 * the shell's scripted cameras do in this particular level: whether the menu tour or the
 * finish orbit ever puts the camera inside geometry, and how often the orbit's view of the
 * finish is blocked.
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
    clear() {}
    clearDepth() {}
    render(scene: { updateMatrixWorld(): void }, camera: { updateMatrixWorld(): void }) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      this.cameras.push(camera);
      if (this.cameras.length > 8) this.cameras.shift();
    }
    dispose() {}
  }
  return { ...actual, WebGLRenderer: FakeRenderer };
});

vi.mock('../../src/world/Materials', async () => {
  const THREE = await vi.importActual<typeof import('three')>('three');
  return {
    createMaterialLibrary: () => {
      const cache = new Map<string, InstanceType<typeof THREE.MeshStandardMaterial>>();
      return {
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
        setEnvironment() {},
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
    override createEnvironment() {
      return new THREE.Texture();
    }
  }
  return { ...actual, Sky: NodeSky };
});

vi.mock('../../src/ui/HUD', () => ({
  HUD: class {
    visible = false;
    progress: [number, number] = [0, 0];
    checkpointsShown: unknown[][] = [];
    flashes: string[] = [];
    hint: unknown = undefined;
    setVisible(visible: boolean) {
      this.visible = visible;
    }
    setTimer() {}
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
    setContextAction() {}
    flash(kind: string) {
      this.flashes.push(kind);
    }
    dispose() {}
  },
}));

vi.mock('../../src/ui/Menu', () => ({
  Menu: class {
    screen = 'none';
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
    setNotice() {}
    dispose() {}
  },
}));

import { Game } from '../../src/game/Game';
import { installDebugApi, type UpdraftDebugApi } from '../../src/game/DebugApi';
import { buildLevel } from '../../src/world/Level';
import type { AABB, CameraShot, LevelBlueprint } from '../../src/world/types';
import { createRoutePilot } from '../support/RoutePilot';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const DEG = 180 / Math.PI;
/** The scripted cameras' near plane is 0.3 m: anything closer than this is cut open. */
const CAMERA_CLEARANCE = 0.35;
/** The most the menu camera's drift may turn its view away from where the tour points it. */
const DRIFT_ALLOWANCE_DEG = 4;

let dom: FakeDom;
let game: Game;
let api: UpdraftDebugApi;
let hud: Any;
let menu: Any;
let level: LevelBlueprint;
let consoleNoise: string[];

function frames(count: number, ms = 1000 / 60): void {
  for (let i = 0; i < count; i++) dom.frame(ms);
}

/** Bounds of every unrotated box of the level, colliding or not, plus the collision-only boxes. */
function solidBoxes(blueprint: LevelBlueprint): AABB[] {
  const boxes: AABB[] = blueprint.colliders.map((box) => ({ ...box }));
  for (const part of blueprint.parts) {
    if (part.shape !== 'box' || part.rotX || part.rotY || part.rotZ) continue;
    boxes.push({
      minX: part.x - part.sx / 2,
      maxX: part.x + part.sx / 2,
      minY: part.y - part.sy / 2,
      maxY: part.y + part.sy / 2,
      minZ: part.z - part.sz / 2,
      maxZ: part.z + part.sz / 2,
    });
  }
  return boxes;
}

/** Signed gap between a point and the nearest box surface: negative when the point is inside one. */
function clearance(boxes: readonly AABB[], x: number, y: number, z: number): number {
  let best = Infinity;
  for (const box of boxes) {
    const dx = Math.max(box.minX - x, x - box.maxX);
    const dy = Math.max(box.minY - y, y - box.maxY);
    const dz = Math.max(box.minZ - z, z - box.maxZ);
    const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0));
    const gap = outside > 0 ? outside : Math.max(dx, dy, dz);
    if (gap < best) best = gap;
  }
  return best;
}

/** Smallest signed turn (degrees) that is the same change of heading as `degrees`. */
function shortTurn(degrees: number): number {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

/** A shot's line of sight in degrees: heading around Y (0 = +Z) and pitch above level. */
function lineOfSight(shot: CameraShot): { heading: number; pitch: number } {
  const dx = shot.lookX - shot.x;
  const dz = shot.lookZ - shot.z;
  return { heading: Math.atan2(dx, dz) * DEG, pitch: Math.atan2(shot.lookY - shot.y, Math.hypot(dx, dz)) * DEG };
}

/** What the menu camera's view does on the way from one shot to the next. Angles in degrees. */
interface GlideView {
  label: string;
  seconds: number;
  /** The turn between the two shots' lines of sight, the short way round. */
  turn: number;
  pitchFrom: number;
  pitchTo: number;
  lowestPitch: number;
  /** How far the view's pitch leaves the range between the two shots' pitches. */
  pitchOutside: number;
  /** How far the view's heading leaves the arc between the two shots' headings. */
  headingOutside: number;
  fastestTurn: number;
}

/** Follows every glide of a menu tour, start to end, drift included. */
function watchGlides(cinematic: Any, tour: Any, shots: readonly CameraShot[]): GlideView[] {
  const STEP = 0.05;
  const glides: number[] = tour.glideSeconds;
  const hold = (tour.cycleSeconds - glides.reduce((sum, seconds) => sum + seconds, 0)) / shots.length;
  const camera = cinematic.camera;
  const direction = camera.position.clone();
  const views: GlideView[] = [];
  let start = 0;
  shots.forEach((shot, index) => {
    const next = (index + 1) % shots.length;
    const from = lineOfSight(shot);
    const to = lineOfSight(shots[next]);
    const turn = shortTurn(to.heading - from.heading);
    const view: GlideView = {
      label: `glide ${index} -> ${next}`,
      seconds: glides[index],
      turn,
      pitchFrom: from.pitch,
      pitchTo: to.pitch,
      lowestPitch: Infinity,
      pitchOutside: 0,
      headingOutside: 0,
      fastestTurn: 0,
    };
    let previous: Any = null;
    for (let time = start + hold; time <= start + hold + glides[index]; time += STEP) {
      cinematic.followTour(tour, time);
      camera.updateMatrixWorld();
      camera.getWorldDirection(direction);
      const pitch = Math.asin(direction.y) * DEG;
      view.lowestPitch = Math.min(view.lowestPitch, pitch);
      view.pitchOutside = Math.max(view.pitchOutside, Math.min(from.pitch, to.pitch) - pitch, pitch - Math.max(from.pitch, to.pitch));
      // How far round the turn the view has come, counted in the turn's own direction.
      const along = shortTurn(Math.atan2(direction.x, direction.z) * DEG - from.heading) * (turn < 0 ? -1 : 1);
      view.headingOutside = Math.max(view.headingOutside, -along, along - Math.abs(turn));
      if (previous) view.fastestTurn = Math.max(view.fastestTurn, (direction.angleTo(previous) * DEG) / STEP);
      previous = direction.clone();
    }
    views.push(view);
    start += hold + glides[index];
  });
  return views;
}

function describeGlide(view: GlideView): string {
  return (
    `${view.label}: ${view.seconds.toFixed(1)} s, turns ${view.turn.toFixed(0)} deg, pitch ${view.pitchFrom.toFixed(1)} -> ${view.pitchTo.toFixed(1)} deg; ` +
    `lowest pitch on the way ${view.lowestPitch.toFixed(1)} deg, ${view.pitchOutside.toFixed(1)} deg outside the two pitches, ` +
    `${view.headingOutside.toFixed(1)} deg outside the turn, fastest turn ${view.fastestTurn.toFixed(1)} deg/s`
  );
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
  hud = (game as Any).hud;
  menu = (game as Any).menu;
  level = buildLevel();
  game.start();
});

afterEach(() => {
  game.dispose();
  uninstallMock();
  vi.restoreAllMocks();
});

describe('Game with the real level', () => {
  it('boots, tours the menu and starts a run on solid ground', () => {
    const names = game.scene.children.map((child) => child.name || child.type);
    for (const name of ['sky', 'level', 'city', 'route-markers', 'DirectionalLight', 'HemisphereLight']) {
      expect(names, name).toContain(name);
    }
    expect((game as Any).world.colliders.length).toBeGreaterThan(20);

    frames(180);
    expect(api.ready).toBe(true);
    expect(api.snapshot().gameState).toBe('menu');
    expect(api.snapshot().checkpointCount).toBe(level.checkpoints.length);

    api.start();
    let snapshot = api.simulate(0.5);
    expect(snapshot.gameState).toBe('playing');
    expect(snapshot.player.grounded).toBe(true);
    expect(snapshot.player.x).toBeCloseTo(level.spawn.x, 6);
    expect(snapshot.player.y).toBeCloseTo(level.spawn.y, 3);
    expect(snapshot.player.z).toBeCloseTo(level.spawn.z, 6);
    expect(snapshot.player.yawDeg).toBeCloseTo(level.spawn.yaw * DEG, 6);
    expect(snapshot.time).toBe(0);
    console.log(`spawn hint: ${snapshot.hint}`);

    // Walking forward from the spawn works and stays on the roof.
    snapshot = api.simulate(1.5, { moveZ: 1, sprint: true });
    expect(snapshot.player.grounded).toBe(true);
    expect(snapshot.player.speed).toBeGreaterThan(5);
    expect(snapshot.time).toBeCloseTo(1.5, 9);
    frames(30);
    expect(hud.visible).toBe(true);
    expect(api.errors).toEqual([]);
    expect(consoleNoise).toEqual([]);
  });

  it('reaches every checkpoint and the finish, and respawns on solid ground at each', () => {
    api.start();
    const report: string[] = [];
    level.checkpoints.forEach((checkpoint, index) => {
      const { respawn } = checkpoint;
      api.teleport(respawn.x, respawn.y + 0.02, respawn.z, respawn.yaw * DEG);
      let snapshot = api.simulate(0.4);
      expect(snapshot.checkpointIndex, `${checkpoint.id}: respawn point lies inside its trigger`).toBe(index);
      expect(snapshot.player.grounded, `${checkpoint.id}: respawn point is on solid ground`).toBe(true);
      expect(Math.abs(snapshot.player.y - respawn.y), `${checkpoint.id}: feet at the respawn height`).toBeLessThan(0.05);
      expect(hud.progress).toEqual([index + 1, level.checkpoints.length]);
      expect(hud.checkpointsShown[index][0]).toBe(checkpoint.label);

      // Fall below the kill plane from far outside the level: back at this checkpoint.
      const respawnsBefore = snapshot.respawns;
      api.teleport(level.bounds.minX - 60, level.killY + 3, level.bounds.minZ - 60);
      for (let i = 0; i < 100 && api.snapshot().respawns === respawnsBefore; i++) api.simulate(0.05);
      snapshot = api.simulate(0.4);
      expect(snapshot.respawns).toBe(respawnsBefore + 1);
      expect(snapshot.player.x).toBeCloseTo(respawn.x, 3);
      expect(snapshot.player.z).toBeCloseTo(respawn.z, 3);
      expect(snapshot.player.grounded).toBe(true);
      expect(snapshot.player.speed).toBeLessThan(0.01);
      expect(snapshot.player.yawDeg).toBeCloseTo(respawn.yaw * DEG, 6);
      report.push(`${checkpoint.id} "${checkpoint.label}" ok`);
    });

    // The finish is a line under the light curtain across the middle of the pad: standing on the
    // pad four metres short of it ends nothing, walking through it does.
    const finish = level.finish;
    const lineX = (finish.minX + finish.maxX) / 2;
    api.teleport(lineX + 4, finish.minY + 0.52, (finish.minZ + finish.maxZ) / 2, 90);
    expect(api.simulate(0.2).gameState).toBe('playing');
    const snapshot = api.simulate(1.5, { moveZ: 1 });
    expect(snapshot.gameState).toBe('finished');
    expect(snapshot.player.grounded).toBe(true);
    expect(Math.abs(snapshot.player.x - lineX)).toBeLessThan(0.5);
    expect(snapshot.menuScreen).toBe('finish');
    expect(hud.flashes[hud.flashes.length - 1]).toBe('finish');
    const summary = menu.finishes[0];
    expect(summary.splits.map((split: Any) => split.label)).toEqual(level.checkpoints.map((c) => c.label));
    expect(summary.respawns).toBe(level.checkpoints.length);
    frames(120);
    expect(api.snapshot().gameState).toBe('finished');

    // Back to the menu and into a fresh run.
    menu.callbacks.onQuitToMenu();
    frames(10);
    expect(api.snapshot().gameState).toBe('menu');
    api.start();
    const fresh = api.simulate(0.3);
    expect(fresh.checkpointIndex).toBe(-1);
    expect(fresh.respawns).toBe(0);
    expect(fresh.time).toBe(0);
    console.log(report.join('\n'));
    expect(api.errors).toEqual([]);
    expect(consoleNoise).toEqual([]);
  });

  it('shows every tutorial hint in order at a sprint, long enough to read, and none after its move is done', () => {
    // The route pilot plays the first five sections in the real-time loop, flat out: the least
    // time anybody has to read a hint. Every frame records what the HUD was told to show.
    const pilot = createRoutePilot(game.blueprint);
    const events: { time: number; type: string; hintUp: string | null; inZone: string | null; wallLeap: boolean }[] = [];
    const up = new Map<string, { from: number; to: number; spells: number }>();
    /** The latest moment the player was inside each hint's zone. */
    const lastInZone = new Map<string, number>();
    const order: string[] = [];
    let time = 0;
    let previous: string | null = null;
    const hintUp = (): string | null => (hud.hint as { id: string } | null)?.id ?? null;
    game.player.onEvent((event) => {
      if (event.type === 'footstep') return;
      const wallLeap = event.type === 'jump' && event.kind === 'wall';
      events.push({ time, type: event.type, hintUp: hintUp(), inZone: game.hint?.id ?? null, wallLeap });
    });
    api.start();
    api.setInputSource(pilot);
    for (let frame = 0; frame < 60 * 45 && game.checkpoints.index < 4; frame++) {
      dom.frame(1000 / 60);
      time = game.stats.time;
      if (game.hint) lastInZone.set(game.hint.id, time);
      const id = hintUp();
      if (id !== null && id !== previous) {
        order.push(id);
        up.set(id, { from: time, to: time, spells: (up.get(id)?.spells ?? 0) + 1 });
      }
      const spell = id === null ? undefined : up.get(id);
      if (spell) spell.to = time;
      previous = id;
    }
    expect(game.checkpoints.index, 'the pilot reaches checkpoint 5').toBe(4);
    expect(game.stats.respawns).toBe(0);
    console.log(
      [...up.entries()].map(([id, spell]) => `${id.padEnd(10)} up ${spell.from.toFixed(2)} - ${spell.to.toFixed(2)} s (${(spell.to - spell.from).toFixed(2)} s)`).join('\n'),
    );

    // Each hint of the level once, in the order the route meets them.
    expect(order).toEqual(level.hints.map((hint) => hint.id));
    for (const [id, spell] of up) {
      expect(spell.spells, id).toBe(1);
      expect(spell.to - spell.from, `${id}: seconds on screen`).toBeGreaterThanOrEqual(1);
    }

    const after = (type: string, from: number): (typeof events)[number] => {
      const found = events.find((event) => event.type === type && event.time >= from);
      if (!found) throw new Error(`no ${type} after ${from.toFixed(2)} s`);
      return found;
    };
    const spellOf = (id: string): { from: number; to: number } => {
      const spell = up.get(id);
      if (!spell) throw new Error(`hint ${id} never came up`);
      return spell;
    };
    // The hint about R is not something to act on: it is read and gone before the next jump.
    const retry = spellOf('retry');
    const firstJumpAfterRetry = events.find((event) => event.type === 'jump' && event.time > retry.from && event.inZone === null);
    expect(firstJumpAfterRetry?.hintUp, 'hint up at the first jump after the restart hint').toBe(null);
    // The climb hint goes when the climb is finished...
    const climb = spellOf('climb');
    const climbed = after('mantleEnd', climb.from);
    expect(climb.to).toBeGreaterThanOrEqual(after('mantleStart', climb.from).time);
    expect(climb.to).toBeLessThanOrEqual(climbed.time + 1 / 60);
    // ...and the two wall-run hints stay for the wall run they are about, and go as it ends.
    for (const id of ['wall-run', 'wall-jump']) {
      const spell = spellOf(id);
      const onWall = after('wallRunStart', spell.from);
      const offWall = after('wallRunEnd', onWall.time);
      expect(onWall.hintUp, `${id}: up when the wall is caught`).toBe(id);
      expect(spell.to, `${id}: up until the run ends`).toBeGreaterThanOrEqual(offWall.time - 1 / 60);
      expect(spell.to, `${id}: gone once the run has ended`).toBeLessThanOrEqual(offWall.time + 1 / 60);
    }
    // No move is ever begun under a hint whose zone was left a while ago. (The leap off a wall
    // is the one exception by design: it is the move its hint was kept up for.)
    const stale = events.filter((event) => {
      if (event.hintUp === null || event.wallLeap) return false;
      if (event.type !== 'jump' && event.type !== 'slideStart' && event.type !== 'vaultStart') return false;
      return event.time - (lastInZone.get(event.hintUp) ?? -Infinity) > 0.5;
    });
    expect(stale.map((event) => `${event.type} at ${event.time.toFixed(2)} s under "${event.hintUp}"`)).toEqual([]);
    expect(api.errors).toEqual([]);
    expect(consoleNoise).toEqual([]);
  });

  it('rehearses a first-person frame behind the title screen without leaving a trace', () => {
    // What `prewarm()` does besides the renderer's and the interface's own warm-up (those are
    // faked here): one real tick from the spawn and one update of the real camera and body.
    const before = JSON.stringify(api.snapshot());
    (game as Any).rehearseFirstPersonFrame();
    expect(JSON.stringify(api.snapshot())).toBe(before);
    expect(game.state.current).toBe('menu');
    expect(hud.hint).toBe(undefined);
    expect(menu.screen).toBe('main');
    // The run that follows is the same run: the pilot's first second from the Start button.
    api.start();
    api.setInputSource(createRoutePilot(level, {}));
    frames(60);
    const after = api.snapshot();
    expect(after.gameState).toBe('playing');
    expect(after.time).toBeGreaterThan(0.9);
    expect(after.player.speed).toBeGreaterThan(4);
    expect(api.errors).toEqual([]);
    expect(consoleNoise).toEqual([]);
  });

  it('keeps the menu tour camera out of the geometry', () => {
    const boxes = solidBoxes(level);
    const cinematic = (game as Any).cinematic;
    const tour = (game as Any).menuTour;
    const cycle: number = tour.cycleSeconds;
    let worst = Infinity;
    let worstAt = '';
    let inside = 0;
    let samples = 0;
    let fastestMove = 0;
    let fastestTurn = 0;
    let highest = -Infinity;
    let previousPosition: Any = null;
    let previousDirection: Any = null;
    // Three cycles: the drift runs on its own clock, so each lap passes slightly different points.
    for (let time = 0; time < cycle * 3; time += 0.1) {
      cinematic.followTour(tour, time);
      const { x, y, z } = cinematic.camera.position;
      const gap = clearance(boxes, x, y, z);
      samples++;
      if (gap < CAMERA_CLEARANCE) inside++;
      if (gap < worst) {
        worst = gap;
        worstAt = `t=${time.toFixed(1)} s at (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`;
      }
      highest = Math.max(highest, y);
      const position = cinematic.camera.position.clone();
      const direction = cinematic.camera.getWorldDirection(position.clone());
      if (previousPosition) {
        fastestMove = Math.max(fastestMove, position.distanceTo(previousPosition) / 0.1);
        fastestTurn = Math.max(fastestTurn, (direction.angleTo(previousDirection) * DEG) / 0.1);
      }
      previousPosition = position;
      previousDirection = direction;
    }
    console.log(
      `menu tour: cycle ${cycle.toFixed(1)} s, ${samples} samples, ${inside} closer than ${CAMERA_CLEARANCE} m, ` +
        `smallest clearance ${worst.toFixed(2)} m ${worstAt}\n` +
        `fastest move ${fastestMove.toFixed(1)} m/s, fastest turn ${fastestTurn.toFixed(1)} deg/s, highest point y=${highest.toFixed(1)}\n` +
        `glide control points: ${tour.controls.map((c: Any) => `(${c.x.toFixed(0)}, ${c.y.toFixed(0)}, ${c.z.toFixed(0)})`).join(' ')}; ` +
        `glide seconds: ${tour.glideSeconds.map((s: number) => s.toFixed(1)).join(', ')}`,
    );
    expect(fastestMove).toBeLessThan(30);
    expect(fastestTurn).toBeLessThan(25);
    // Clearance of the resting shots themselves, with the drift at its extremes.
    level.cameraShots.forEach((shot, index) => {
      console.log(`shot ${index}: clearance at rest ${clearance(boxes, shot.x, shot.y, shot.z).toFixed(2)} m`);
    });
    expect(inside).toBe(0);
  });

  it('turns from one menu shot to the next by heading and pitch, without dipping towards the roofs', () => {
    const views = watchGlides((game as Any).cinematic, (game as Any).menuTour, level.cameraShots);
    console.log(views.map(describeGlide).join('\n'));
    for (const view of views) {
      // The view stays between the two shots' lines of sight all the way: the allowance is the
      // drift, which moves the camera 1.6 m across a line of sight that is tens of metres long.
      expect(view.pitchOutside, view.label).toBeLessThan(DRIFT_ALLOWANCE_DEG);
      expect(view.headingOutside, view.label).toBeLessThan(DRIFT_ALLOWANCE_DEG);
    }
  });

  it('turns between two menu shots that face opposite ways without looking down, and takes its time', () => {
    // Forty metres apart, each looking past the other: the point half-way between their two
    // look points lies straight below the middle of the glide.
    const shots: CameraShot[] = [
      { x: -20, y: 50, z: 0, lookX: 40, lookY: 40, lookZ: 0 },
      { x: 20, y: 50, z: 0, lookX: -40, lookY: 40, lookZ: 10 },
    ];
    const ShotTour = (game as Any).menuTour.constructor;
    const tour = new ShotTour(shots, () => false);
    const views = watchGlides((game as Any).cinematic, tour, shots);
    console.log(views.map(describeGlide).join('\n'));
    expect(views).toHaveLength(2);
    for (const view of views) {
      expect(Math.abs(view.turn), view.label).toBeGreaterThan(160);
      expect(view.pitchOutside, view.label).toBeLessThan(DRIFT_ALLOWANCE_DEG);
      expect(view.headingOutside, view.label).toBeLessThan(DRIFT_ALLOWANCE_DEG);
      // Half a turn in the six seconds this short hop would get for its distance would be a whirl.
      expect(view.fastestTurn, view.label).toBeLessThan(25);
    }
  });

  it('keeps the finish orbit out of the geometry and in sight of the finish', () => {
    const boxes = solidBoxes(level);
    const world = (game as Any).world;
    const cinematic = (game as Any).cinematic;
    const centre = (game as Any).finishCentre;
    const rows: string[] = [];
    let insideTotal = 0;
    for (let step = 0; step < 16; step++) {
      const startAngle = (step / 16) * Math.PI * 2;
      let inside = 0;
      let blocked = 0;
      let samples = 0;
      let worst = Infinity;
      cinematic.planOrbit(centre, startAngle, (game as Any).isObstructed);
      for (let time = 0; time < 120; time += 0.1) {
        cinematic.orbit(time);
        const { x, y, z } = cinematic.camera.position;
        const gap = clearance(boxes, x, y, z);
        samples++;
        if (gap < CAMERA_CLEARANCE) inside++;
        if (gap < worst) worst = gap;
        const tx = centre.x - x;
        const ty = centre.y + 1.4 - y;
        const tz = centre.z - z;
        const distance = Math.hypot(tx, ty, tz);
        if (world.raycast(x, y, z, tx, ty, tz, distance - 0.2)) blocked++;
      }
      insideTotal += inside;
      rows.push(
        `start ${(startAngle * DEG).toFixed(0).padStart(3)} deg: lift ${cinematic.orbitLift.toFixed(1)} m, inside ${inside}/${samples}, ` +
          `view blocked ${((blocked / samples) * 100).toFixed(0)}%, smallest clearance ${worst.toFixed(2)} m`,
      );
    }
    console.log(`finish centre (${centre.x.toFixed(1)}, ${centre.y.toFixed(1)}, ${centre.z.toFixed(1)})\n${rows.join('\n')}`);
    expect(insideTotal).toBe(0);
  });

  it('frames the finish against the skyline: the orbit looks across the pad, not down on it', () => {
    const cinematic = (game as Any).cinematic;
    const camera = cinematic.camera;
    const centre = (game as Any).finishCentre;
    const halfFov = (camera.fov / 2) / DEG;
    const direction = camera.position.clone();
    // The pad is the top of the finish roof, half a metre above the floor of the finish box.
    const padCentre = camera.position.clone();
    const rows: string[] = [];
    // Shares of the view, 0 = its top (or left) edge, 1 = its bottom (or right) edge.
    let horizonHighest = Infinity;
    let horizonLowest = -Infinity;
    let padHighest = Infinity;
    let padLowest = -Infinity;
    let padLeftmost = Infinity;
    let padRightmost = -Infinity;
    for (let step = 0; step < 16; step++) {
      const startAngle = (step / 16) * Math.PI * 2;
      cinematic.planOrbit(centre, startAngle, (game as Any).isObstructed);
      let steepest = 0;
      for (let time = 0; time < 120; time += 0.25) {
        cinematic.orbit(time);
        camera.updateMatrixWorld();
        const down = -Math.asin(camera.getWorldDirection(direction).y);
        steepest = Math.max(steepest, down * DEG);
        // The level line of sight: where the far horizon falls, whatever stands on it.
        const horizon = (1 - Math.tan(down) / Math.tan(halfFov)) / 2;
        horizonHighest = Math.min(horizonHighest, horizon);
        horizonLowest = Math.max(horizonLowest, horizon);
        padCentre.set(centre.x, centre.y + 0.5, centre.z).project(camera);
        const padDown = (1 - padCentre.y) / 2;
        const padAcross = (1 + padCentre.x) / 2;
        padHighest = Math.min(padHighest, padDown);
        padLowest = Math.max(padLowest, padDown);
        padLeftmost = Math.min(padLeftmost, padAcross);
        padRightmost = Math.max(padRightmost, padAcross);
      }
      rows.push(`start ${(startAngle * DEG).toFixed(0).padStart(3)} deg: lift ${cinematic.orbitLift.toFixed(1)} m, looks at most ${steepest.toFixed(1)} deg below level`);
    }
    console.log(
      `${rows.join('\n')}\nhorizon ${(horizonHighest * 100).toFixed(0)}-${(horizonLowest * 100).toFixed(0)} % down the view, ` +
        `pad centre ${(padHighest * 100).toFixed(0)}-${(padLowest * 100).toFixed(0)} % down and ${(padLeftmost * 100).toFixed(0)}-${(padRightmost * 100).toFixed(0)} % across`,
    );
    // Everything above the horizon is skyline and sky: at least the top fifth of the view, at most two fifths.
    expect(horizonHighest).toBeGreaterThanOrEqual(0.2);
    expect(horizonLowest).toBeLessThanOrEqual(0.4);
    // The pad stays in the lower half of the view, clear of its bottom edge, and right of the results panel.
    expect(padHighest).toBeGreaterThanOrEqual(0.5);
    expect(padLowest).toBeLessThanOrEqual(0.85);
    expect(padLeftmost).toBeGreaterThanOrEqual(0.6);
    expect(padRightmost).toBeLessThanOrEqual(0.7);
  });
});
