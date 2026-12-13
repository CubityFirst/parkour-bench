/**
 * Headless physics checks and a scripted route run over the real level.
 * Run with: npm run verify:level
 *
 * The bot only reads the layout (roof edges, vault blocks and slide beams) and presses the same
 * inputs a player would. A pass means the level is completable with this movement model.
 */
import { LEVEL_LAYOUT, type SolidSpec } from '../src/world/LevelLayout.js';
import { CollisionWorld } from '../src/world/CollisionWorld.js';
import { PlayerController, NO_INPUT, type PlayerEvent, type PlayerInput } from '../src/player/PlayerController.js';
import { BODY_HALF_WIDTH, boundsOf } from '../src/player/PlayerPhysics.js';
import * as THREE from 'three';
import { createMaterials } from '../src/render/Materials.js';
import { buildLevel, updateRunnerVision } from '../src/world/LevelBuilder.js';
import { BACKDROP_CLEARANCE_Z, buildCityBackdrop, buildSky, planBackdrop } from '../src/world/CityBackdrop.js';
import { FirstPersonCamera } from '../src/player/FirstPersonCamera.js';
import { CheckpointTracker, hintFor } from '../src/world/Checkpoints.js';
import type { ZoneSpec } from '../src/world/LevelLayout.js';
import {
  RunState,
  formatTime,
  loadBestTime,
  loadSettings,
  saveBestTime,
  saveSettings,
  type KeyValueStorage,
} from '../src/game/GameState.js';

// Minimal Node globals so this script type-checks without pulling in @types/node.
declare const console: { log(...args: unknown[]): void };
declare const process: { exitCode?: number };

const DT = 1 / 120;
const layout = LEVEL_LAYOUT;
const START = { x: 0, y: 0, z: 0, yaw: -Math.PI / 2 };

let failures = 0;
function check(label: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures++;
}

// ---- unit checks on small worlds -------------------------------------------------------

const floorSpec: SolidSpec = { name: 'floor', kind: 'roof', min: [-50, -1, -50], max: [50, 0, 50], material: 'roof' };

/** Runs a jump of `holdSeconds` from a settled start and returns the apex height above the floor. */
function jumpApex(holdSeconds: number): number {
  const c = new PlayerController(new CollisionWorld([floorSpec]), START);
  for (let i = 0; i < 6; i++) c.tick(DT, NO_INPUT);
  let apex = c.body.y;
  for (let i = 0; i < Math.round(1.2 / DT); i++) {
    const t = i * DT;
    c.tick(DT, { ...NO_INPUT, jumpPressed: i === 0, jumpHeld: t < holdSeconds });
    apex = Math.max(apex, c.body.y);
  }
  return apex;
}

{
  const c = new PlayerController(new CollisionWorld([floorSpec]), START);
  for (let i = 0; i < 240; i++) c.tick(DT, NO_INPUT);
  check('standing on a floor stays grounded and still', c.grounded && Math.abs(c.body.y) < 1e-6, `y=${c.body.y.toFixed(4)}`);
}
{
  const tap = jumpApex(0);
  check('tap jump gives a short hop', tap > 0.2 && tap < 0.8, `apex=${tap.toFixed(2)} m`);
  const held = jumpApex(0.5);
  check('held jump gives a full jump', held > 1.4 && held < 2.1, `apex=${held.toFixed(2)} m`);
}
{
  // A wall 5 m ahead. Running into it must stop at its face.
  const world = new CollisionWorld([floorSpec, { name: 'wall', kind: 'wall', min: [5, 0, -5], max: [5.5, 8, 5], material: 'facade' }]);
  const c = new PlayerController(world, START);
  for (let i = 0; i < 600; i++) c.tick(DT, { ...NO_INPUT, forward: 1, sprint: true });
  check('running into a wall stops at its face', Math.abs(c.body.x - (5 - BODY_HALF_WIDTH)) < 1e-3, `x=${c.body.x.toFixed(3)}`);
}
{
  // A fast fall of 30 m onto a 0.2 m thick slab must land on its top, not pass through it.
  const world = new CollisionWorld([{ name: 'thin slab', kind: 'roof', min: [-5, 9.8, -5], max: [5, 10, 5], material: 'roof' }]);
  const c = new PlayerController(world, { x: 0, y: 40, z: 0, yaw: 0 });
  for (let i = 0; i < 4000 && !c.grounded; i++) c.tick(DT, NO_INPUT);
  check('fast fall lands on a thin slab without tunnelling', c.grounded && Math.abs(c.body.y - 10) < 1e-3, `y=${c.body.y.toFixed(3)}`);
}

// ---- scripted route run ----------------------------------------------------------------

interface RouteEvent {
  type: 'edge' | 'vault' | 'slide';
  x: number;
  endX: number;
  label: string;
  triggered: boolean;
}

const world = new CollisionWorld(layout.solids);
const onRoute = (s: SolidSpec): boolean => s.min[2] <= 0 && s.max[2] >= 0;
const roofs = layout.solids.filter((s) => s.kind === 'roof' && onRoute(s)).sort((a, b) => a.min[0] - b.min[0]);
const routeEvents: RouteEvent[] = [];
for (let i = 0; i < roofs.length - 1; i++) {
  const roof = roofs[i];
  const next = roofs[i + 1];
  if (next.min[0] > roof.max[0] + 0.01) {
    routeEvents.push({ type: 'edge', x: roof.max[0], endX: next.min[0], label: `gap ${(next.min[0] - roof.max[0]).toFixed(1)} m`, triggered: false });
  }
}
for (const s of layout.solids) {
  if (!onRoute(s)) continue;
  if (s.kind === 'obstacle') routeEvents.push({ type: 'vault', x: s.min[0], endX: s.max[0], label: 'vault', triggered: false });
  if (s.kind === 'gantry') routeEvents.push({ type: 'slide', x: s.min[0], endX: s.max[0], label: 'slide', triggered: false });
}
routeEvents.sort((a, b) => a.x - b.x);

const controller = new PlayerController(world, layout.start);
const counts: Record<string, number> = {};
const falls: number[] = [];
const eventLog: string[] = [];
let activeCheckpoint = layout.checkpoints[0] ?? null;
let jumpHoldTimer = 0;
let finished = false;
let simTime = 0;
let progressX = controller.body.x;
let progressTime = 0;

function note(event: PlayerEvent): void {
  counts[event.type] = (counts[event.type] ?? 0) + 1;
  if (event.type === 'vault' || event.type === 'mantle' || event.type === 'wallRun' || event.type === 'wallJump') {
    eventLog.push(`  ${simTime.toFixed(2)} s  ${event.type.padEnd(8)} x=${controller.body.x.toFixed(1)} y=${controller.body.y.toFixed(2)}`);
  }
}

function botInput(): PlayerInput {
  const b = controller.body;
  const front = b.x + BODY_HALF_WIDTH;
  const input: PlayerInput = {
    forward: 1,
    strafe: Math.max(-1, Math.min(1, -b.z * 4 - b.vz * 0.6)),
    sprint: true,
    jumpHeld: false,
    jumpPressed: false,
    slidePressed: false,
    vaultPressed: false,
  };
  if (jumpHoldTimer > 0) {
    input.jumpHeld = true;
    jumpHoldTimer -= DT;
  }
  const next = routeEvents.find((e) => !e.triggered && e.endX + 0.5 > front);
  if (!next || !controller.grounded) return input;
  const d = next.x - front;
  if (next.type === 'edge' && d <= 0.12 && d >= -0.5) {
    // A real press also holds the key, so the press frame reports held as well.
    input.jumpPressed = true;
    input.jumpHeld = true;
    jumpHoldTimer = 0.2;
    next.triggered = true;
  } else if (next.type === 'vault' && d <= 0.7 && d >= 0.05) {
    input.vaultPressed = true;
    next.triggered = true;
  } else if (next.type === 'slide' && d <= 1.5 && d >= 0.75 && controller.horizontalSpeed >= 6) {
    input.slidePressed = true;
    next.triggered = true;
  }
  return input;
}

function insideZone(zone: { min: readonly number[]; max: readonly number[] }): boolean {
  const b = boundsOf(controller.body);
  return b.maxX > zone.min[0] && b.minX < zone.max[0] && b.maxY > zone.min[1] && b.minY < zone.max[1] && b.maxZ > zone.min[2] && b.minZ < zone.max[2];
}

const maxSimSeconds = 240;
let finishTime = 0;
while (!finished && simTime < maxSimSeconds) {
  controller.tick(DT, botInput());
  simTime += DT;
  for (const event of controller.drainEvents()) note(event);

  for (const cp of layout.checkpoints) {
    if (insideZone(cp.zone) && (!activeCheckpoint || cp.id > activeCheckpoint.id)) {
      activeCheckpoint = cp;
      eventLog.push(`  ${simTime.toFixed(2)} s  checkpoint ${cp.id} at x=${controller.body.x.toFixed(1)}`);
    }
  }

  const b = controller.body;
  if (b.x > progressX + 0.5) {
    progressX = b.x;
    progressTime = simTime;
  }
  if (b.y < layout.killY) {
    falls.push(b.x);
    if (falls.length > 12) break;
    const spawnX = activeCheckpoint ? activeCheckpoint.spawn.x : layout.start.x;
    controller.respawn(activeCheckpoint, layout.start);
    controller.drainEvents();
    jumpHoldTimer = 0;
    for (const e of routeEvents) if (e.x >= spawnX - 0.5) e.triggered = false;
    progressX = controller.body.x;
    progressTime = simTime;
    continue;
  }
  if (simTime - progressTime > 6) break;
  if (insideZone(layout.finish)) {
    finished = true;
    finishTime = simTime;
  }
}

console.log('');
console.log(`route: ${roofs.length} rooftops, ${routeEvents.length} scripted actions, ${layout.solids.length} solids`);
console.log(`run:   ${finished ? 'FINISHED' : 'NOT FINISHED'} (x=${controller.body.x.toFixed(1)}, ${simTime.toFixed(1)} s simulated)`);
console.log(`falls: ${falls.length}${falls.length ? ` at x=${falls.map((x) => x.toFixed(1)).join(', ')}` : ''}`);
console.log(`events: ${Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(' ')}`);
for (const line of eventLog) console.log(line);
check('route run reaches the finish', finished, finished ? `${finishTime.toFixed(1)} s` : 'not reached');
check('route run has no falls', falls.length === 0, `${falls.length} falls`);
check('wall-run engages on both gap walls', (counts.wallRun ?? 0) >= 2, `${counts.wallRun ?? 0} wall runs`);

// ---- scene, backdrop and state checks (no WebGL, no DOM) -------------------------------

function zoneBox(zone: ZoneSpec): { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number } {
  return {
    minX: zone.min[0] + 0.2,
    minY: zone.min[1] + 0.2,
    minZ: zone.min[2] + 0.2,
    maxX: zone.min[0] + 0.8,
    maxY: zone.min[1] + 0.8,
    maxZ: zone.min[2] + 0.8,
  };
}

{
  const built = buildLevel(layout, createMaterials(1));
  const byName = new Map<string, THREE.Object3D>();
  for (const child of built.group.children) byName.set(child.name, child);
  let worst = 0;
  let missing = 0;
  for (const solid of layout.solids) {
    const mesh = byName.get(solid.name);
    if (!mesh) {
      missing++;
      continue;
    }
    const box = new THREE.Box3().setFromObject(mesh);
    for (let i = 0; i < 3; i++) {
      worst = Math.max(worst, Math.abs(box.min.getComponent(i) - solid.min[i]), Math.abs(box.max.getComponent(i) - solid.max[i]));
    }
  }
  check('every solid has a mesh whose bounds match its layout box', missing === 0 && worst < 1e-3, `${missing} missing, worst error ${worst.toExponential(1)} m`);

  const launchPads = layout.decor.filter((d) => d.name.startsWith('Launch pad')).length;
  check('one runner-vision marker per launch pad', built.markers.length === launchPads, `${built.markers.length} markers for ${launchPads} pads`);
  check(
    'level mesh count matches solids, decor and markers',
    built.group.children.length === layout.solids.length + layout.decor.length + built.markers.length,
    `${built.group.children.length} meshes`,
  );
  updateRunnerVision(built.markers, 0, 0);
  const visible = built.markers.filter((m) => m.mesh.visible).length;
  check('runner vision shows only the next two markers', visible === 2, `${visible} visible at the start`);
}

{
  const buildings = planBackdrop(2026);
  const outsideRoute = buildings.every((b) => Math.abs(b.z) >= BACKDROP_CLEARANCE_Z && Math.abs(b.z) - b.depth / 2 > 14);
  check('city backdrop stays outside the playable corridor', buildings.length === 300 && outsideRoute, `${buildings.length} towers`);
}

{
  const first = new RunState(null);
  first.beginRun();
  first.advance(61234);
  const firstResult = first.complete();
  check('first completed run sets the best time', firstResult.newBest && firstResult.bestMs === 61234);

  const second = new RunState(firstResult.bestMs);
  second.beginRun();
  second.advance(70000);
  const slower = second.complete();
  check('a slower run keeps the stored best', !slower.newBest && slower.bestMs === 61234);

  const third = new RunState(slower.bestMs);
  third.beginRun();
  third.advance(50000);
  const faster = third.complete();
  check('a faster run replaces the best time', faster.newBest && faster.bestMs === 50000);

  const paused = new RunState(null);
  paused.beginRun();
  paused.pause();
  paused.advance(5000);
  check('the run timer stops while paused', paused.elapsedMs === 0 && paused.phase === 'paused');
  check('timer text is mm:ss.cc', formatTime(61234) === '01:01.23' && formatTime(0) === '00:00.00' && formatTime(3599999) === '59:59.99', formatTime(61234));
}

{
  const store = new Map<string, string>();
  const fake: KeyValueStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
  check('settings default when storage is empty', loadSettings(fake).sensitivity === 1 && loadSettings(fake).reducedMotion === false);
  saveSettings(fake, { sensitivity: 2, reducedMotion: true });
  check('settings survive a save and reload', loadSettings(fake).sensitivity === 2 && loadSettings(fake).reducedMotion === true);
  store.set('rooftop-flow.settings', '{"sensitivity": 99}');
  check('out-of-range sensitivity is clamped', loadSettings(fake).sensitivity === 2.5);
  store.set('rooftop-flow.settings', 'not json');
  check('corrupt settings fall back to defaults', loadSettings(fake).sensitivity === 1);
  check('missing storage (blocked by the browser) falls back to defaults', loadSettings(null).sensitivity === 1);
  saveBestTime(fake, 61234.4);
  check('best time round-trips through storage', loadBestTime(fake) === 61234);
  store.set('rooftop-flow.best-ms', 'abc');
  check('corrupt best time is ignored', loadBestTime(fake) === null);
}

{
  const tracker = new CheckpointTracker(layout.checkpoints);
  const hitOne = tracker.update(zoneBox(layout.checkpoints[0].zone));
  const repeatOne = tracker.update(zoneBox(layout.checkpoints[0].zone));
  const hitTwo = tracker.update(zoneBox(layout.checkpoints[1].zone));
  const backOne = tracker.update(zoneBox(layout.checkpoints[0].zone));
  check(
    'checkpoints fire once, in order, and never move backwards',
    hitOne?.id === 1 && repeatOne === null && hitTwo?.id === 2 && backOne === null && tracker.active?.id === 2,
  );

  const startBox = { minX: -0.32, minY: 0, minZ: -0.32, maxX: 0.32, maxY: 1.8, maxZ: 0.32 };
  check('the start zone shows the movement hint', hintFor(layout.hints, startBox) === layout.hints[0].text);

  const respawned = new PlayerController(new CollisionWorld(layout.solids), layout.start);
  respawned.respawn(layout.checkpoints[1], layout.start);
  const spawn = layout.checkpoints[1].spawn;
  check(
    'respawn places the player on the checkpoint with zero velocity',
    Math.abs(respawned.body.x - spawn.x) < 1e-9 && respawned.body.vx === 0 && respawned.body.vy === 0 && respawned.body.vz === 0,
  );
}

{
  const backdrop = buildCityBackdrop();
  const instanced = backdrop.children.filter((child) => child instanceof THREE.InstancedMesh).length;
  check('backdrop builds two instanced tower meshes plus clouds', instanced === 2 && backdrop.children.length > 2, `${backdrop.children.length} objects`);
  const sky = buildSky();
  check('sky dome carries one colour per vertex', sky.geometry.getAttribute('color').count === sky.geometry.getAttribute('position').count);
}

{
  const sim = new PlayerController(new CollisionWorld(layout.solids), layout.start);
  const rig = new FirstPersonCamera(16 / 9);
  let finite = true;
  let maxOffset = 0;
  let maxFov = 0;
  for (let i = 0; i < 600; i++) {
    sim.tick(DT, { ...NO_INPUT, forward: 1, sprint: true });
    rig.update(sim, DT, 0.5, 0, i % 2 === 0);
    const p = rig.camera.position;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) finite = false;
    maxOffset = Math.max(maxOffset, Math.hypot(p.x - sim.body.x, p.z - sim.body.z));
    maxFov = Math.max(maxFov, rig.camera.fov);
  }
  check('first-person camera stays finite and on the body through a sprint', finite && maxOffset < 0.6, `max sideways offset ${maxOffset.toFixed(2)} m`);
  check('sprinting widens the field of view within bounds', maxFov > 72 && maxFov <= 82.5, `peak fov ${maxFov.toFixed(1)}`);

  const yawBefore = sim.yaw;
  rig.look(sim, 100, -50, 1);
  check('mouse right turns the view right and mouse up raises the pitch', sim.yaw < yawBefore && rig.pitch > 0, `yaw ${(sim.yaw - yawBefore).toFixed(3)} rad, pitch ${rig.pitch.toFixed(3)}`);
}

if (failures > 0) {
  console.log(`\n${failures} check(s) failed`);
  process.exitCode = 1;
} else {
  console.log('\nall checks passed');
}
