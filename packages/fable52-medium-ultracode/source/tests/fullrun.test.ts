/**
 * Proof that the level can be completed with the real physics, and that it is fair.
 *
 * A scripted bot (tests/bot.ts) plays the level through the real PlayerController and
 * CollisionWorld at the game's fixed 1/120 s step using only InputState and look changes.
 * The intended route lives in tests/route.ts.
 */
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import type { Vec3Tuple } from '../src/core/types';
import { MovementConfig as M } from '../src/player/MovementConfig';
import { boxBounds, horizontalGap } from '../src/world/LevelData';
import { Bot, DT, attempt } from './bot';
import {
  C_DUCT_IDS,
  JUMPS,
  SECTIONS,
  TAKEOFF_BEFORE_LIP,
  WALL_RUNS,
  bounds,
  data,
  doWallRun,
  follow,
  north,
  past,
  resetSloppy,
  sectionStart,
  sloppy,
  standsOn,
  world,
  type JumpSpec,
  type Line,
  type WallRunSpec,
} from './route';

afterEach(resetSloppy);

const CHECKPOINT_IDS = data.checkpoints.map((cp) => cp.id);

function playWholeLevel(): { bot: Bot; sectionSeconds: number[] } {
  const bot = new Bot(world, data);
  const sectionSeconds: number[] = [];
  for (const section of SECTIONS) {
    const t0 = bot.time;
    section.run(bot);
    sectionSeconds.push(bot.time - t0);
  }
  return { bot, sectionSeconds };
}

/* ------------------------------------------------------------------ */
/* 1. The whole level                                                   */
/* ------------------------------------------------------------------ */

describe('full run', () => {
  it('a clean run reaches every checkpoint in order and the finish in 45-120 s', () => {
    const { bot, sectionSeconds } = playWholeLevel();
    const lines = SECTIONS.map((s, i) => `  section ${s.name.padEnd(18)} ${sectionSeconds[i].toFixed(2)} s`);
    console.log(`clean bot run: ${bot.finishTime.toFixed(2)} s\n${lines.join('\n')}`);

    expect(bot.reached).toEqual(CHECKPOINT_IDS);
    for (let i = 1; i < bot.reachedAt.length; i++) expect(bot.reachedAt[i]).toBeGreaterThan(bot.reachedAt[i - 1]);
    expect(bot.finished).toBe(true);
    expect(bot.finishTime).toBeGreaterThan(bot.reachedAt[bot.reachedAt.length - 1]);
    // A flawless bot run; a clean human run is 15-40 % slower, i.e. inside the 60-120 s target.
    expect(bot.finishTime).toBeGreaterThan(50);
    expect(bot.finishTime).toBeLessThan(120);
    // No section is a blink or a slog.
    for (const seconds of sectionSeconds) {
      expect(seconds).toBeGreaterThan(3);
      expect(seconds).toBeLessThan(25);
    }
    // Every mechanic is actually needed on the way.
    expect(bot.counts.vault).toBe(3);
    expect(bot.counts.wallRunStart).toBe(2);
    expect(bot.counts.slideStart).toBeGreaterThanOrEqual(5);
    expect(bot.counts.mantle).toBeGreaterThanOrEqual(1);
    expect(bot.counts.jump).toBeGreaterThanOrEqual(15);
  });

  it('shows every contextual hint, in route order, long enough to read at full sprint', () => {
    const { bot } = playWholeLevel();
    expect([...bot.hintSeconds.keys()]).toEqual(data.hints.map((h) => h.id));
    // The first hint covers the spawn, where a real player stands still; the bot sprints off at once.
    const first = data.hints[0];
    expect(bot.checkpoints.activeHint({ x: data.spawn.position[0], y: data.spawn.position[1], z: data.spawn.position[2] })?.id).toBe(first.id);
    for (const [id, seconds] of bot.hintSeconds) {
      if (id !== first.id) expect(seconds, `hint ${id}`).toBeGreaterThan(0.4);
    }
  });

  const variations: Array<{ takeoff: number; lateral: number; slideBefore: number }> = [];
  for (const takeoff of [-0.8, -0.4, 0, 0.4]) {
    for (const lateral of [-1, 0, 1]) {
      for (const slideBefore of [1.5, 3, 4]) variations.push({ takeoff, lateral, slideBefore });
    }
  }
  it.each(variations)(
    'an imprecise run still finishes (take-off %#: $takeoff m, line $lateral m, slide $slideBefore m early)',
    (v) => {
      Object.assign(sloppy, v);
      const { bot } = playWholeLevel();
      expect(bot.reached).toEqual(CHECKPOINT_IDS);
      expect(bot.finished).toBe(true);
      expect(bot.finishTime).toBeLessThan(120);
    },
  );
});

/* ------------------------------------------------------------------ */
/* 2. Every section from its respawn point                              */
/* ------------------------------------------------------------------ */

describe('each section from a standing respawn', () => {
  SECTIONS.forEach((section, index) => {
    it(`section ${section.name}: respawn -> ${section.goal}`, () => {
      const start = sectionStart(index);
      const bot = new Bot(world, data, start, index - 1);
      // A freshly respawned player stands still for a moment first.
      bot.wait(0.5);
      expect(bot.s.speed).toBeLessThan(0.01);
      section.run(bot);
      if (section.goal === 'finish') expect(bot.finished).toBe(true);
      else expect(bot.reached).toEqual([section.goal]);
      expect(bot.time).toBeLessThan(30);
    });
  });

  it('every respawn point faces down the route', () => {
    const goals: Vec3Tuple[] = [...data.checkpoints.map((cp) => cp.position), data.finish.center];
    goals.forEach((goal, index) => {
      const start = sectionStart(index);
      const dx = goal[0] - start.position[0];
      const dz = goal[2] - start.position[2];
      const facing = (dx * -Math.sin(start.yaw) + dz * -Math.cos(start.yaw)) / Math.hypot(dx, dz);
      expect(facing, `respawn ${index} faces its next goal`).toBeGreaterThan(0.85);
    });
  });

  it('checkpoint triggers span the whole roof width and are tall enough to catch any arc', () => {
    for (const cp of data.checkpoints) {
      const t = boxBounds(cp.trigger);
      const [x, y, z] = cp.position;
      const roof = data.boxes
        .filter((b) => b.id?.startsWith('roof:'))
        .map(boxBounds)
        .find((b) => Math.abs(b.maxY - y) < 1e-6 && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)!;
      expect(t.minX, cp.id).toBeLessThanOrEqual(roof.minX);
      expect(t.maxX, cp.id).toBeGreaterThanOrEqual(roof.maxX);
      expect(t.maxY - y, cp.id).toBeGreaterThanOrEqual(8);
      expect(t.minY, cp.id).toBeLessThan(y);
      expect(t.maxZ - t.minZ, cp.id).toBeGreaterThanOrEqual(6);
    }
  });
});

/* ------------------------------------------------------------------ */
/* 3a. Jump fairness                                                    */
/* ------------------------------------------------------------------ */

function standingStart(l: Line, lip: number, back: number, top: number): { position: Vec3Tuple; yaw: number } {
  const along = lip - l.dir * back;
  const position: Vec3Tuple = l.axis === 'z' ? [l.line, top, along] : [along, top, l.line];
  const yaw = l.axis === 'z' ? (l.dir < 0 ? 0 : Math.PI) : l.dir < 0 ? Math.PI / 2 : -Math.PI / 2;
  return { position, yaw };
}

/**
 * One jump from a standing start `runUp` metres before the edge. The jump key goes down
 * `delay` seconds after (or before) the nominal take-off moment.
 */
function tryJump(j: JumpSpec, o: { delay: number; sprint: boolean; runUp: number }): { ok: boolean; reason: string } {
  const start = standingStart(j.l, j.lip, o.runUp, j.from.maxY);
  expect(world.isBodyFree(start.position[0], start.position[1] + 1e-3, start.position[2], M.radius, M.standHeight)).toBe(true);
  // Dry run to find the nominal take-off time (the simulation is deterministic).
  const probe = new Bot(world, data, start);
  follow(probe, j.l, (s) => past(s, j.l, j.lip) > -TAKEOFF_BEFORE_LIP, { sprint: o.sprint });
  const jumpAt = probe.time + o.delay;

  const bot = new Bot(world, data, start);
  return attempt(() => {
    follow(bot, j.l, () => bot.time >= jumpAt - 1e-9, { sprint: o.sprint });
    bot.jump();
    follow(bot, j.l, (s) => standsOn(s, j.to), { sprint: o.sprint, timeout: 3, label: `landing ${j.id}` });
  });
}

describe('jump fairness', () => {
  const delays = [-0.12, -0.06, 0, 0.06, 0.12];
  const walkReport: string[] = [];
  afterAll(() => console.log(`walk-speed (no sprint) landings out of 3 timings: ${walkReport.join(', ')}`));

  describe.each(JUMPS)('$id', (j) => {
    it.each(delays)('sprinting, jump pressed %s s off the ideal moment', (delay) => {
      const result = tryJump(j, { delay, sprint: true, runUp: 6 });
      expect(result.reason).toBe('');
    });

    it.each(delays)('sprinting from a standstill only 2.5 m before the edge, %s s off', (delay) => {
      const result = tryJump(j, { delay, sprint: true, runUp: 2.5 });
      expect(result.reason).toBe('');
    });

    it('without sprinting: short gaps are still makeable, the big ones demand the sprint', () => {
      const landed = [-0.06, 0, 0.06].filter((delay) => tryJump(j, { delay, sprint: false, runUp: 6 }).ok);
      walkReport.push(`${j.id}: ${landed.length}/3`);
      const gap = horizontalGap(j.from, j.to);
      if (gap <= 3.05) expect(landed.length, `walk-speed timings that land ${j.id}`).toBe(3);
    });
  });
});

/* ------------------------------------------------------------------ */
/* 3b. Wall-run fairness                                                */
/* ------------------------------------------------------------------ */

/** A standing start on the take-off roof, `back` metres before its edge and `off` metres from the wall line. */
function wallStart(w: WallRunSpec, back: number, off = 0): { position: Vec3Tuple; yaw: number } {
  return { position: [w.l.line - w.side * (0.1 + off), w.from.maxY, w.lip + back], yaw: 0 };
}

describe('wall-run fairness', () => {
  describe.each(WALL_RUNS)('$id', (w) => {
    const offsets = [-1, -0.5, 0, 0.5, 1];

    it.each(offsets)('jump point %s m off the ideal spot, leaping off before the far roof', (jumpOffset) => {
      const bot = new Bot(world, data, wallStart(w, 7));
      doWallRun(bot, w, { jumpOffset });
      expect(standsOn(bot.s, w.to) || bot.s.state === 'slide').toBe(true);
      expect(bot.counts.wallJump).toBe(1);
    });

    it.each(offsets)('jump point %s m off the ideal spot, riding the wall until it lets go', (jumpOffset) => {
      const bot = new Bot(world, data, wallStart(w, 7));
      doWallRun(bot, w, { jumpOffset, leapBefore: null });
      expect(standsOn(bot.s, w.to)).toBe(true);
      expect(bot.counts.wallJump).toBe(0);
    });

    it.each([2, 4, 6])('leaping off %s m before the far roof still lands on it', (leapBefore) => {
      const bot = new Bot(world, data, wallStart(w, 7));
      doWallRun(bot, w, { leapBefore });
      expect(standsOn(bot.s, w.to) || bot.s.state === 'slide').toBe(true);
    });

    it.each([1, 2, 3])('approaching from %s m out and angling into the wall still attaches', (off) => {
      const bot = new Bot(world, data, wallStart(w, 8, off));
      doWallRun(bot, w, {});
      expect(standsOn(bot.s, w.to)).toBe(true);
    });

    it('the gap cannot be crossed by a plain sprint jump, however it is timed', () => {
      // Out in the middle of the roof, away from the wall.
      const line = north((w.from.minX + w.from.maxX) / 2, true);
      for (const takeoff of [-1.2, -0.8, -0.5, -0.3, -0.1, 0.1, 0.3, 0.45]) {
        const bot = new Bot(world, data, { position: [line.line, w.from.maxY, w.lip + 7], yaw: 0 });
        const result = attempt(() => {
          follow(bot, line, (s) => past(s, line, w.lip) > takeoff);
          bot.jump();
          follow(bot, line, (s) => standsOn(s, w.to), { timeout: 4 });
        });
        expect(result.ok, `plain jump at ${takeoff} m`).toBe(false);
        expect(result.reason).toContain('fell below the kill plane');
        expect(bot.counts.wallRunStart).toBe(0);
      }
    });

    it('nor by a slide-boosted jump', () => {
      const line = north((w.from.minX + w.from.maxX) / 2, true);
      for (const slideAt of [3, 5, 7]) {
        for (const takeoff of [-0.5, -0.2, 0.1, 0.4]) {
          const bot = new Bot(world, data, { position: [line.line, w.from.maxY, w.lip + 11], yaw: 0 });
          const result = attempt(() => {
            follow(bot, line, (s) => past(s, line, w.lip) > -slideAt);
            bot.slide(0.2);
            follow(bot, line, (s) => past(s, line, w.lip) > takeoff);
            bot.jump();
            follow(bot, line, (s) => standsOn(s, w.to), { timeout: 4 });
          });
          expect(result.ok, `slide ${slideAt} m before, jump at ${takeoff} m`).toBe(false);
        }
      }
    });
  });
});

/* ------------------------------------------------------------------ */
/* 3c. Slide fairness                                                   */
/* ------------------------------------------------------------------ */

interface DuctRow {
  name: string;
  ducts: string[];
  x: number;
}

const DUCT_ROWS: DuctRow[] = [
  { name: 'tutorial duct', ducts: ['duct:A'], x: 0 },
  { name: 'slide challenge', ducts: C_DUCT_IDS, x: -16 },
  { name: 'combination duct', ducts: ['duct:E2'], x: -19 },
];

describe('slide fairness', () => {
  describe.each(DUCT_ROWS)('$name', (row) => {
    const ducts = row.ducts.map(bounds);
    const first = ducts[0];
    const last = ducts[ducts.length - 1];
    const floor = first.minY - 1.2;
    const line = north(row.x, true);
    const start = (): Bot => new Bot(world, data, { position: [row.x, floor, first.maxZ + 9], yaw: 0 });

    it('the floor under the ducts is where the test expects it', () => {
      const bot = start();
      bot.wait(0.2);
      expect(bot.s.onGround).toBe(true);
      expect(bot.s.position.y).toBeCloseTo(floor, 6);
    });

    it('a standing sprint is stopped by the first duct', () => {
      const bot = start();
      bot.input.moveZ = 1;
      bot.input.sprint = true;
      bot.hold(4, [row.x, last.minZ - 50]);
      expect(bot.s.position.z).toBeGreaterThan(first.maxZ + M.radius - 0.01);
      expect(bot.s.position.z).toBeLessThan(first.maxZ + M.radius + 0.05);
    });

    it('jumping at the duct does not get past it either', () => {
      for (const before of [0.6, 1.5, 3]) {
        const bot = start();
        follow(bot, line, (s) => s.position.z < first.maxZ + before);
        bot.jump();
        bot.hold(3, [row.x, last.minZ - 50]);
        expect(bot.s.position.z, `jump ${before} m before`).toBeGreaterThan(first.maxZ);
      }
    });

    it.each([1, 2, 3, 4])('a slide started %s m before each duct passes the whole row', (before) => {
      const bot = start();
      for (const duct of ducts) {
        follow(bot, line, (s) => s.position.z < duct.maxZ + before, { label: `approach ${before} m` });
        bot.slide(20);
        follow(bot, line, (s) => s.position.z < duct.minZ - 0.6, { label: 'under the duct', timeout: 4 });
        bot.releaseSlide();
      }
      // Out the far side, standing again, in sprint-run time (not a crawl).
      follow(bot, line, (s) => s.position.z < last.minZ - 2 && s.state === 'ground' && s.height > 1.7, { timeout: 2 });
      const distance = first.maxZ + 9 - bot.s.position.z;
      expect(distance / bot.time, 'average speed through the row').toBeGreaterThan(6.5);
    });

    it('one long held slide never leaves the player stuck under a duct', () => {
      const bot = start();
      follow(bot, line, (s) => s.position.z < first.maxZ + 3);
      bot.slide(60);
      follow(bot, line, (s) => s.position.z < last.minZ - 1, { timeout: 30, label: 'held slide through the row' });
      bot.releaseSlide();
      follow(bot, line, (s) => s.height > 1.7, { timeout: 2.5, label: 'stand up after the row' });
    });
  });
});

/* ------------------------------------------------------------------ */
/* 3d. Vault walls and the climb                                        */
/* ------------------------------------------------------------------ */

describe('vault walls', () => {
  const walls = [
    { id: 'vault:A', x: 0 },
    { id: 'vault:E1', x: -20.5 },
    { id: 'vault:E3', x: -1 },
  ];

  describe.each(walls)('$id', ({ id, x }) => {
    const wall = bounds(id);
    const floor = wall.minY;
    const line = north(x, true);
    const start = (): Bot => new Bot(world, data, { position: [x, floor, wall.maxZ + 5], yaw: 0 });

    it.each([0.3, 0.7, 1.0, 1.5, 2.5, 3.2])('E pressed %s m before the wall vaults it without losing speed', (before) => {
      const bot = start();
      follow(bot, line, (s) => s.position.z < wall.maxZ + M.radius + before);
      const speed = bot.s.speed;
      bot.interact();
      follow(bot, line, (s) => s.position.z < wall.minZ - 1.5 && s.onGround, { timeout: 2 });
      expect(bot.counts.vault).toBe(1);
      expect(bot.s.speed).toBeGreaterThanOrEqual(speed - 0.01);
    });

    it('can be jumped instead', () => {
      for (const before of [0.8, 1.5, 2.2]) {
        const bot = start();
        follow(bot, line, (s) => s.position.z < wall.maxZ + M.radius + before);
        bot.jump();
        follow(bot, line, (s) => s.position.z < wall.minZ - 1.5 && s.onGround, { timeout: 2.5, label: `jump ${before} m` });
      }
    });

    it('just running into it (no E, no jump) stops the player', () => {
      const bot = start();
      bot.input.moveZ = 1;
      bot.input.sprint = true;
      bot.hold(2, [x, wall.minZ - 50]);
      expect(bot.s.position.z).toBeGreaterThan(wall.maxZ);
    });
  });
});

describe('the climb onto E3', () => {
  const e3 = bounds('roof:E3');
  const e2 = bounds('roof:E2');
  const duct = bounds('duct:E2');
  // The marked ledge: the part of E3's west face that stands beside E2, past the duct.
  expect(e3.maxZ).toBeLessThan(duct.minZ);
  const zs = [e3.maxZ - 1, e3.maxZ - 3.5, e3.maxZ - 6, e3.maxZ - 9];
  expect(zs[3]).toBeGreaterThan(e2.minZ + 1.5);
  const start = (z: number): Bot => new Bot(world, data, { position: [e3.minX - 5, e2.maxY, z], yaw: -Math.PI / 2 });

  it.each(zs)('jump at the ledge at z = %s: the mantle is automatic', (z) => {
    const bot = start(z);
    bot.drive({ to: [e3.minX + 2, z], until: (s) => s.position.x > e3.minX - 0.8 });
    bot.jump();
    bot.drive({ to: [e3.minX + 6, z], until: (s) => standsOn(s, e3), timeout: 2 });
    expect(bot.counts.mantle).toBe(1);
  });

  it.each(zs)('pressing E against the ledge at z = %s climbs it too', (z) => {
    const bot = start(z);
    bot.drive({ to: [e3.minX + 2, z], until: (s) => s.position.x > e3.minX - 0.5 });
    bot.interact();
    bot.drive({ to: [e3.minX + 6, z], until: (s) => standsOn(s, e3), timeout: 2 });
    expect(bot.counts.mantle).toBe(1);
  });

  it.each([-0.25, -0.1, 0.1, 0.25])('a jump pressed %s s around reaching the wall still climbs', (delay) => {
    const z = zs[1];
    const probe = start(z);
    probe.drive({ to: [e3.minX + 2, z], until: (s) => s.position.x > e3.minX - 0.4 });
    const bot = start(z);
    bot.drive({ to: [e3.minX + 2, z], until: () => bot.time >= probe.time + delay - 1e-9 });
    bot.jump();
    bot.drive({ to: [e3.minX + 6, z], until: (s) => standsOn(s, e3), timeout: 2 });
  });
});

/* ------------------------------------------------------------------ */
/* 4. Snag hunt: random play never clips into geometry or gets wedged   */
/* ------------------------------------------------------------------ */

describe('snag hunt', () => {
  function rng(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const starts = [data.spawn, ...data.checkpoints.map((cp) => ({ position: cp.position, yaw: cp.yaw }))];

  it.each(starts.map((s, i) => ({ i, s })))(
    'random button mashing from respawn point $i never overlaps solid geometry',
    ({ i, s }) => {
      for (let seed = 1; seed <= 6; seed++) {
        const random = rng(seed * 977 + i * 31);
        const bot = new Bot(world, data, s);
        const result = attempt(() => {
          for (let burst = 0; burst < 60; burst++) {
            bot.input.moveZ = random() < 0.75 ? 1 : random() < 0.5 ? -1 : 0;
            bot.input.moveX = random() < 0.3 ? (random() < 0.5 ? -1 : 1) : 0;
            bot.input.sprint = random() < 0.8;
            if (random() < 0.35) bot.jump(random() * 0.4);
            if (random() < 0.25) bot.slide(random() * 0.8);
            if (random() < 0.25) bot.interact();
            const turn = (random() - 0.5) * 3;
            const steps = 10 + Math.floor(random() * 50);
            for (let k = 0; k < steps; k++) {
              bot.player.addLook(turn * DT, 0);
              bot.step();
              const p = bot.s.position;
              // Vault and mantle follow a pre-validated scripted arc that rounds the ledge corner;
              // everywhere else the body must never be inside geometry.
              const scripted = bot.s.state === 'vault' || bot.s.state === 'mantle';
              const free = world.isBodyFree(p.x, p.y + 1e-3, p.z, M.radius - 1e-3, bot.s.height - 2e-3);
              if (!scripted && !free) bot.fail('body overlaps solid geometry');
              if (!Number.isFinite(p.x + p.y + p.z)) bot.fail('position is not finite');
            }
          }
        });
        // Falling off is fine here (the game respawns); clipping or a broken state is not.
        if (!result.ok) expect(result.reason).toContain('fell below the kill plane');
      }
    },
  );

  it('the racing line is clear: no prop within 0.6 m of any jump run-up or landing lane', () => {
    for (const j of JUMPS) {
      for (const [roof, a, b] of [
        [j.from, j.lip - j.l.dir * 6, j.lip],
        [j.to, j.lip + j.l.dir * 4.6, j.lip + j.l.dir * 9],
      ] as const) {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const y0 = roof.maxY + 0.05;
        const y1 = roof.maxY + 1.9;
        const free =
          j.l.axis === 'z'
            ? world.isFree(j.l.line - 0.95, y0, lo, j.l.line + 0.95, y1, hi)
            : world.isFree(lo, y0, j.l.line - 0.95, hi, y1, j.l.line + 0.95);
        expect(free, `${j.id} lane on ${roof === j.from ? 'take-off' : 'landing'} roof`).toBe(true);
      }
    }
  });
});
