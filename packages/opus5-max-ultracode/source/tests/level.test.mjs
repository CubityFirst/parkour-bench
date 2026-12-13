/**
 * Level audit + completability proof.
 *
 * The important test here is the last one: it drives the REAL PlayerController
 * through the REAL CollisionWorld built from the REAL level data, using the
 * level's own route as an autopilot, and asserts the finish line is crossed.
 * That is what "the level is completable from start to finish" means.
 *
 *   node tests/level.test.mjs
 */

import { describe, it, assert, near, ge, le, finishTests } from './harness.mjs';
import * as C from '../src/core/Constants.ts';
import { LEVEL } from '../src/world/LevelData.ts';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { RouteRunner } from '../src/dev/RouteRunner.ts';
import { CheckpointSystem } from '../src/world/Checkpoints.ts';

const DT = C.FIXED_DT;
const AIR_TIME = (2 * C.JUMP_SPEED) / C.GRAVITY;
const FLAT_REACH = C.SPRINT_SPEED * AIR_TIME;

/** Horizontal reach of a sprint jump that drops `drop` metres (0 for level). */
function reachForDrop(drop) {
  if (drop <= 0) return FLAT_REACH;
  // Solve 0 = v0*t - g/2*t^2 + drop for t.
  const g = C.GRAVITY;
  const v0 = C.JUMP_SPEED;
  const t = (v0 + Math.sqrt(v0 * v0 + 2 * g * drop)) / g;
  return C.SPRINT_SPEED * t;
}

/** Horizontal reach of a sprint jump that rises `rise` metres. */
function reachForRise(rise) {
  const g = C.GRAVITY;
  const v0 = C.JUMP_SPEED;
  const disc = v0 * v0 - 2 * g * rise;
  if (disc <= 0) return 0; // cannot get that high at all
  const t = (v0 + Math.sqrt(disc)) / g; // descending branch
  return C.SPRINT_SPEED * t;
}

const brushes = LEVEL.brushes;
const solids = brushes.filter((b) => b.solid !== false);

/* ------------------------------------------------------------------ */
describe('level data integrity', () => {
  it('has a meaningful amount of geometry', () => {
    ge(brushes.length, 400, 'brush count');
    le(brushes.length, 6000, 'brush count (keep draw calls sane)');
  });

  it('every brush has finite, positive dimensions', () => {
    for (const b of brushes) {
      assert(b.pos.length === 3 && b.size.length === 3, `bad brush shape: ${JSON.stringify(b)}`);
      for (let i = 0; i < 3; i++) {
        assert(Number.isFinite(b.pos[i]), `non-finite pos on ${b.tag}: ${b.pos}`);
        assert(Number.isFinite(b.size[i]) && b.size[i] > 0, `non-positive size on ${b.tag}: ${b.size}`);
      }
      assert(b.rotY === undefined || Number.isFinite(b.rotY), `non-finite rotY on ${b.tag}`);
    }
  });

  it('uses only declared material keys', () => {
    const valid = new Set(['roof', 'roofEdge', 'concrete', 'wall', 'glass', 'metal',
      'darkMetal', 'red', 'redDark', 'rubber', 'sign']);
    for (const b of brushes) assert(valid.has(b.mat), `unknown material "${b.mat}" on ${b.tag}`);
  });

  it('bounds enclose every brush', () => {
    const { min, max } = LEVEL.bounds;
    for (const b of brushes) {
      // Ignore the deep tower bodies that intentionally run far below the level.
      const top = b.pos[1] + b.size[1] / 2;
      if (top < min[1]) continue;
      // World-space half extents of a yaw-rotated box.
      const c = Math.abs(Math.cos(b.rotY || 0));
      const s = Math.abs(Math.sin(b.rotY || 0));
      const hx = (b.size[0] / 2) * c + (b.size[2] / 2) * s;
      const hz = (b.size[0] / 2) * s + (b.size[2] / 2) * c;
      assert(b.pos[0] - hx >= min[0] - 1 && b.pos[0] + hx <= max[0] + 1,
        `brush ${b.tag} outside bounds in x: ${b.pos[0]} +/- ${hx.toFixed(2)}`);
      assert(b.pos[2] - hz >= min[2] - 1 && b.pos[2] + hz <= max[2] + 1,
        `brush ${b.tag} outside bounds in z: ${b.pos[2]} +/- ${hz.toFixed(2)}`);
    }
  });

  it('has 7 checkpoints (start + 6 sections) and a finish', () => {
    ge(LEVEL.checkpoints.length, 7, 'checkpoint count');
    assert(LEVEL.finish && LEVEL.finish.trigger && LEVEL.finish.triggerSize, 'finish defined');
    LEVEL.checkpoints.forEach((cp, i) => {
      assert(cp.id === i, `checkpoint ${i} has id ${cp.id}`);
      assert(typeof cp.name === 'string' && cp.name.length > 0, `checkpoint ${i} needs a name`);
      assert(Number.isFinite(cp.yaw), `checkpoint ${i} yaw`);
    });
  });

  it('the finish gate stands on the deck and the line is where the gate is', () => {
    const fin = LEVEL.finish;
    assert(Number.isFinite(fin.deckY), 'finish declares the deck it stands on');

    // deckY must match the real deck under the gate, or the animated marker
    // mesh floats (or sinks into the roof).
    const [fx, , fz] = fin.trigger;
    let deck = -Infinity;
    for (const b of LEVEL.brushes) {
      if (b.solid === false) continue;
      const top = b.pos[1] + Math.abs(b.size[1]) * 0.5;
      const bottom = b.pos[1] - Math.abs(b.size[1]) * 0.5;
      // Only flat, roof-like brushes count as the deck, not the gate posts.
      if (top > fin.deckY + 0.01) continue;
      const hx = Math.abs(b.size[0]) * 0.5;
      const hz = Math.abs(b.size[2]) * 0.5;
      if (Math.abs(b.pos[0] - fx) > hx || Math.abs(b.pos[2] - fz) > hz) continue;
      if (bottom > fin.deckY) continue;
      deck = Math.max(deck, top);
    }
    near(deck, fin.deckY, 0.02, 'deckY is the actual deck top beneath the gate');

    // The run arrives travelling +Z, so an over-deep trigger stops the clock
    // metres before the gate. Keep the early edge inside a body length.
    const half = Math.abs(fin.triggerSize[2]) * 0.5;
    const gatePosts = LEVEL.brushes.filter((b) => b.tag === 'finish-gate');
    ge(gatePosts.length, 2, 'the gate is actually built');
    const gateZ = gatePosts.reduce((a, b) => a + b.pos[2], 0) / gatePosts.length;
    near(fin.trigger[2], gateZ, 0.5, 'the trigger is centred on the gate');
    le(half, 1.6, 'the clock stops within a body length of the gate');
    // ...but still far too deep to tunnel through at full sprint.
    ge(half, C.SPRINT_SPEED * C.FIXED_DT * 4, 'the trigger cannot be tunnelled through');
  });

  it('has contextual hints covering every mechanic', () => {
    ge(LEVEL.hints.length, 6, 'hint count');
    const all = LEVEL.hints.map((h) => h.text.toLowerCase()).join(' | ');
    for (const needle of ['sprint', 'slide', 'vault', 'wall']) {
      assert(all.includes(needle), `no hint mentions "${needle}": ${all}`);
    }
  });

  it('has a route with an action vocabulary that exercises every mechanic', () => {
    ge(LEVEL.route.length, 25, 'route node count');
    const actions = new Set(LEVEL.route.map((n) => n.action).filter(Boolean));
    for (const a of ['jump', 'slide', 'vault', 'wallrun']) {
      assert(actions.has(a), `route never uses "${a}"`);
    }
  });

  it('red is reserved for traversal (runner vision is not decoration)', () => {
    const red = brushes.filter((b) => b.mat === 'red' || b.mat === 'redDark');
    ge(red.length, 20, 'enough red accents to guide the player');
    const redArea = red.reduce((a, b) => a + b.size[0] * b.size[2], 0);
    const roofArea = brushes
      .filter((b) => b.mat === 'roof')
      .reduce((a, b) => a + b.size[0] * b.size[2], 0);
    le(redArea / Math.max(roofArea, 1), 0.2, 'red footprint vs roof footprint');
  });

  it('tags wall-run surfaces and vault obstacles', () => {
    ge(solids.filter((b) => b.wallrun).length, 2, 'wall-run surfaces');
    ge(solids.filter((b) => b.vault).length, 3, 'vaultable obstacles');
  });

  it('every wall-run surface is tall enough and long enough to be usable', () => {
    for (const b of solids.filter((x) => x.wallrun)) {
      ge(b.size[1], 4, `wall-run surface ${b.tag} height`);
      ge(Math.max(b.size[0], b.size[2]), 8, `wall-run surface ${b.tag} length`);
    }
  });
});

/* ------------------------------------------------------------------ */
describe('route feasibility (analytic)', () => {
  const route = LEVEL.route;

  it('every route node stands on, or just above, solid ground', () => {
    const world = new CollisionWorld(brushes);
    const offenders = [];
    for (let i = 0; i < route.length; i++) {
      const [x, y, z] = route[i].pos;
      const g = world.groundBelow(x, y + 0.6, z, C.PLAYER_RADIUS, 6);
      if (Number.isFinite(g.y) && g.y !== -Infinity) continue;
      // A node is allowed to hang over a void only when it is part of a
      // crossing: the take-off itself, the node that launches into a wall run,
      // or a node on the wall.
      const self = route[i].action;
      const next = route[i + 1] ? route[i + 1].action : undefined;
      if (self === 'wallrun' || self === 'jump' || next === 'wallrun') continue;
      offenders.push(`#${i} (${x},${y},${z}) action=${self || 'none'}`);
    }
    assert(offenders.length === 0, `route nodes with no ground under them: ${offenders.join('; ')}`);
  });

  it('every jump in the route is within the movement budget', () => {
    const problems = [];
    for (let i = 0; i < route.length - 1; i++) {
      if (route[i].action !== 'jump') continue;
      const a = route[i].pos;
      const b = route[i + 1].pos;
      const dist = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const dy = b[1] - a[1];

      // A jump whose landing node is a mantle is not required to clear the
      // ledge - the player catches it and pulls up, which is what the mantle
      // mechanic is for. It must still be within mantle reach and within the
      // horizontal distance the jump arc covers.
      if (route[i + 1].action === 'mantle') {
        if (dy > C.MANTLE_MAX_HEIGHT) {
          problems.push(`#${i}: mantle target rises ${dy.toFixed(2)} m > MANTLE_MAX_HEIGHT`);
        }
        if (dist > FLAT_REACH - 0.4) {
          problems.push(`#${i}: ${dist.toFixed(2)} m to the mantle ledge is beyond the jump arc`);
        }
        continue;
      }

      const budget = dy >= 0 ? reachForRise(dy) : reachForDrop(-dy);
      if (dy > 1.3) problems.push(`#${i}: rises ${dy.toFixed(2)} m (max 1.3 without a mantle)`);
      if (dist > budget - 0.4) {
        problems.push(`#${i}: ${dist.toFixed(2)} m gap, dy ${dy.toFixed(2)}, budget ${budget.toFixed(2)} m`);
      }
    }
    assert(problems.length === 0, `infeasible jumps:\n    ${problems.join('\n    ')}`);
  });

  it('the wall-run crossings really are beyond jumping range', () => {
    // The wallrun node sits ON the wall, mid-crossing. The crossing itself is
    // the launch node before it to the landing node after it.
    const crossings = [];
    for (let i = 1; i < route.length - 1; i++) {
      if (route[i].action !== 'wallrun') continue;
      const a = route[i - 1].pos;
      const b = route[i + 1].pos;
      crossings.push({ i, d: Math.hypot(b[0] - a[0], b[2] - a[2]), dy: b[1] - a[1] });
    }
    ge(crossings.length, 2, 'the brief asks for two wall-run crossings');
    for (const c of crossings) {
      process.stdout.write(`       wall-run crossing at node ${c.i}: ${c.d.toFixed(2)} m, dy ${c.dy.toFixed(2)}\n`);
      const jumpable = c.dy >= 0 ? reachForRise(c.dy) : reachForDrop(-c.dy);
      ge(c.d, jumpable + 1.0,
        `crossing at node ${c.i} is only ${c.d.toFixed(2)} m - a plain jump reaches ${jumpable.toFixed(2)} m, so the wall is optional`);
    }
  });

  it('each wall-run crossing has a wallrun-tagged surface beside it', () => {
    const panels = solids.filter((b) => b.wallrun);
    for (let i = 0; i < route.length; i++) {
      if (route[i].action !== 'wallrun') continue;
      const [x, , z] = route[i].pos;
      const near = panels.some((p) => Math.abs(p.pos[0] - x) < p.size[0] / 2 + 14 &&
        Math.abs(p.pos[2] - z) < p.size[2] / 2 + 14);
      assert(near, `route node ${i} says "wallrun" but no tagged surface is near ${x},${z}`);
    }
  });

  it('the route is continuous (no teleports between nodes)', () => {
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[i].pos;
      const b = route[i + 1].pos;
      const d = Math.hypot(b[0] - a[0], b[2] - a[2]);
      le(d, 40, `route gap #${i} is ${d.toFixed(1)} m - too far to be one move`);
    }
  });

  it('the route is long enough for a 60-120 s run', () => {
    let length = 0;
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[i].pos;
      const b = route[i + 1].pos;
      length += Math.hypot(b[0] - a[0], b[2] - a[2]);
    }
    const idealSeconds = length / C.SPRINT_SPEED;
    process.stdout.write(`       route length ${length.toFixed(0)} m, ideal ${idealSeconds.toFixed(1)} s\n`);
    ge(length, 380, 'route length');
    le(length, 1400, 'route length');
  });
});

/* ------------------------------------------------------------------ */
describe('completability (simulated run with the real physics)', () => {
  it('the autopilot finishes the level', () => {
    const world = new CollisionWorld(brushes);
    const controller = new PlayerController(world);
    const checkpoints = new CheckpointSystem(LEVEL);
    const runner = new RouteRunner(LEVEL.route);

    const start = LEVEL.checkpoints[0];
    controller.respawn(start.spawn[0], start.spawn[1], start.spawn[2], start.yaw);
    runner.reset(0);

    const MAX_SECONDS = 300;
    const steps = Math.round(MAX_SECONDS / DT);
    let respawns = 0;
    let finished = false;
    let finishTime = 0;
    let t = 0;
    const seen = [];

    for (let i = 0; i < steps; i++) {
      const snap = controller.snapshot;
      const out = runner.update(snap, DT);
      controller.setLook(out.desiredYaw, out.desiredPitch);
      controller.step(out.input, DT);
      t += DT;

      const s = controller.snapshot;
      assert(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z),
        `NaN position at t=${t.toFixed(2)}`);

      const cp = checkpoints.update(s.x, s.y, s.z);
      if (cp) seen.push(cp.id);

      if (checkpoints.atFinish(s.x, s.y, s.z)) {
        finished = true;
        finishTime = t;
        break;
      }

      if (s.y < C.KILL_PLANE_Y) {
        respawns++;
        const sp = checkpoints.spawn();
        controller.respawn(sp.x, sp.y, sp.z, sp.yaw);
        // Rewind the autopilot to the first route node at or after this checkpoint.
        let best = 0;
        let bestD = Infinity;
        for (let n = 0; n < LEVEL.route.length; n++) {
          const p = LEVEL.route[n].pos;
          const d = Math.hypot(p[0] - sp.x, p[2] - sp.z);
          if (d < bestD) { bestD = d; best = n; }
        }
        runner.reset(best);
        assert(respawns < 40, `autopilot fell ${respawns} times - the route is not reliably runnable`);
      }
    }

    process.stdout.write(
      `       autopilot: finished=${finished} time=${finishTime.toFixed(1)}s ` +
      `respawns=${respawns} checkpoints=${seen.length}/${LEVEL.checkpoints.length - 1} ` +
      `routeNode=${runner.index}/${LEVEL.route.length}\n`
    );

    assert(finished, `autopilot did not reach the finish within ${MAX_SECONDS}s ` +
      `(reached route node ${runner.index}/${LEVEL.route.length}, checkpoint ${checkpoints.active})`);
    ge(checkpoints.active, LEVEL.checkpoints.length - 1, 'all checkpoints activated on the way');
    le(respawns, 12, 'autopilot falls (a clean route should need very few)');
    le(finishTime, 240, 'autopilot run time');
  });

  it('a human-plausible run time lands in the 60-120 s target window', () => {
    // The autopilot is an unskilled driver: it brakes into turns and takes a few
    // retries. A skilled human is meaningfully faster, so use the route length at
    // a realistic 80% of sprint speed as the estimate.
    let length = 0;
    for (let i = 0; i < LEVEL.route.length - 1; i++) {
      const a = LEVEL.route[i].pos;
      const b = LEVEL.route[i + 1].pos;
      length += Math.hypot(b[0] - a[0], b[2] - a[2]);
    }
    const estimate = length / (C.SPRINT_SPEED * 0.8);
    process.stdout.write(`       estimated skilled run: ${estimate.toFixed(1)} s\n`);
    ge(estimate, 60, 'too short for the 60-120 s brief');
    le(estimate, 120, 'too long for the 60-120 s brief');
  });

  it('standing still at the spawn does not fall through the world', () => {
    const world = new CollisionWorld(brushes);
    const controller = new PlayerController(world);
    const start = LEVEL.checkpoints[0];
    controller.respawn(start.spawn[0], start.spawn[1], start.spawn[2], start.yaw);
    const idle = {
      forward: false, back: false, left: false, right: false,
      jump: false, jumpPressed: false, sprint: false,
      slide: false, slidePressed: false, interact: false, interactPressed: false,
      lookX: 0, lookY: 0,
    };
    for (let i = 0; i < 600; i++) controller.step(idle, DT);
    assert(controller.snapshot.grounded, 'still standing after 5 s');
    ge(controller.snapshot.y, start.spawn[1] - 0.6, 'did not sink');
  });

  it('every checkpoint spawn is on solid ground with headroom', () => {
    const world = new CollisionWorld(brushes);
    for (const cp of LEVEL.checkpoints) {
      const [x, y, z] = cp.spawn;
      const g = world.groundBelow(x, y + 0.5, z, C.PLAYER_RADIUS, 4);
      assert(Number.isFinite(g.y) && g.y > -Infinity,
        `checkpoint ${cp.id} "${cp.name}" spawns over a void at ${x},${y},${z}`);
      assert(Math.abs(g.y - y) < 1.5,
        `checkpoint ${cp.id} "${cp.name}" spawns ${(y - g.y).toFixed(2)} m above its ground`);
      assert(!world.overlaps(x, g.y + 0.02, z, C.PLAYER_RADIUS, C.PLAYER_HEIGHT_STAND),
        `checkpoint ${cp.id} "${cp.name}" spawns inside geometry`);
    }
  });
});

finishTests('level.test.mjs');
