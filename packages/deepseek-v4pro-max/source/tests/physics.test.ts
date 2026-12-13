import { describe, it, expect } from "vitest";
import { CollisionWorld } from "../src/world/CollisionWorld";
import {
  PlayerPhysics,
  ControlState,
  PhysEvent,
  SLIDE_HEIGHT,
  STAND_HEIGHT,
  JUMP_SPEED,
  WALK_SPEED,
  SPRINT_SPEED,
} from "../src/player/PlayerPhysics";
import { v3 } from "../src/util/vec";

const DT = 1 / 120;

function ctrl(over: Partial<ControlState> = {}): ControlState {
  return {
    wishX: 0,
    wishZ: 0,
    sprint: false,
    jump: false,
    jumpHeld: false,
    slide: false,
    ...over,
  };
}

/** Helper: step and collect all events. */
function run(p: PlayerPhysics, w: CollisionWorld, steps: number, c: Partial<ControlState> = {}): PhysEvent[] {
  const out: PhysEvent[] = [];
  for (let i = 0; i < steps; i++) out.push(...p.step(DT, ctrl(c), w));
  return out;
}

function flatWorld(top = 0): CollisionWorld {
  return new CollisionWorld([
    { min: v3(-100, top - 2, -100), max: v3(400, top, 500) },
  ]);
}

describe("gravity and floor", () => {
  it("settles onto the floor without sinking", () => {
    const w = flatWorld();
    const p = new PlayerPhysics();
    p.teleport(v3(10, 6, 10));
    run(p, w, 400);
    expect(p.onGround).toBe(true);
    expect(p.pos.y).toBeGreaterThan(0);
    expect(p.pos.y).toBeLessThan(0.02);
    expect(p.vel.y).toBe(0);
  });

  it("cannot pass through a wall while walking", () => {
    const w = flatWorld();
    w.addBox(v3(10, 0, -5), v3(11, 5, 5));
    const p = new PlayerPhysics();
    p.teleport(v3(4, 0.02, 0));
    run(p, w, 500, { wishX: 1, wishZ: 0, sprint: true });
    expect(p.pos.x).toBeLessThan(10 - 0.349); // face minus half width
    expect(p.pos.y).toBeLessThan(0.03);
  });

  it("head bumps a low ceiling", () => {
    const w = flatWorld();
    w.addBox(v3(0, 1.0, -2), v3(20, 2, 2)); // ceiling at 1.0
    const p = new PlayerPhysics();
    p.teleport(v3(5, 0.02, 0));
    const events = run(p, w, 200, { jump: true, jumpHeld: true });
    expect(events.some((e) => e.type === "jump")).toBe(true);
    expect(p.pos.y + p.height).toBeLessThan(1.001);
  });
});

describe("jumping", () => {
  it("reaches a full arc when holding jump", () => {
    const w = flatWorld();
    const p = new PlayerPhysics();
    p.teleport(v3(0, 0.02, 0));
    let maxY = 0;
    let jumped = false;
    for (let i = 0; i < 180; i++) {
      const ev = p.step(DT, ctrl({ jump: i === 0, jumpHeld: true }), w);
      if (ev.some((e) => e.type === "jump")) jumped = true;
      maxY = Math.max(maxY, p.pos.y);
    }
    expect(jumped).toBe(true);
    expect(maxY).toBeGreaterThan(1.55); // ~1.8 theoretical
    expect(maxY).toBeLessThan(1.95);
  });

  it("tap-jump is much lower than held jump (variable height)", () => {
    const w = flatWorld();
    const held = new PlayerPhysics();
    held.teleport(v3(0, 0.02, 0));
    const tap = new PlayerPhysics();
    tap.teleport(v3(20, 0.02, 0));
    let maxHeld = 0;
    let maxTap = 0;
    for (let i = 0; i < 180; i++) {
      held.step(DT, ctrl({ jump: i === 0, jumpHeld: true }), w);
      tap.step(DT, ctrl({ jump: i === 0, jumpHeld: false }), w);
      maxHeld = Math.max(maxHeld, held.pos.y);
      maxTap = Math.max(maxTap, tap.pos.y);
    }
    expect(maxHeld).toBeGreaterThan(1.55);
    expect(maxTap).toBeLessThan(0.65);
  });

  it("preserves horizontal momentum: sprint jump clears 5 m, walk jump does not", () => {
    const w = new CollisionWorld([
      { min: v3(-10, -2, -5), max: v3(15, 0, 5) }, // A
      { min: v3(20, -2, -5), max: v3(45, 0, 5) }, // B (5 m gap)
    ]);
    const p = new PlayerPhysics();
    p.teleport(v3(0, 0.02, 0));
    // run to the edge then jump
    let jumped = false;
    for (let i = 0; i < 600; i++) {
      const atEdge = p.pos.x > 13.4 && !jumped; // edge of A is at x=15
      p.step(DT, ctrl({ wishX: 1, wishZ: 0, sprint: true, jumpHeld: true, jump: atEdge }), w);
      if (atEdge) jumped = true;
    }
    expect(jumped).toBe(true);
    expect(p.pos.x).toBeGreaterThan(20);
    expect(p.pos.y).toBeGreaterThan(-0.05);
  });

  it("coyote time forgives a late jump off an edge", () => {
    const w = new CollisionWorld([
      { min: v3(-10, -2, -5), max: v3(8, 0, 5) }, // edge at x=8
      { min: v3(11, -2, -5), max: v3(40, 0, 5) },
    ]);
    const p = new PlayerPhysics();
    p.teleport(v3(0, 0.02, 0));
    const ev: PhysEvent[] = [];
    let fired = false;
    for (let i = 0; i < 400; i++) {
      // first airborne frame triggers the (late) jump
      let jumpNow = false;
      if (!fired && !p.onGround && p.vel.y < -1) {
        jumpNow = true;
        fired = true;
      }
      ev.push(...p.step(DT, ctrl({ wishX: 1, wishZ: 0, sprint: true, jumpHeld: true, jump: jumpNow }), w));
    }
    expect(fired).toBe(true);
    expect(ev.some((e) => e.type === "jump")).toBe(true);
    expect(p.pos.x).toBeGreaterThan(11);
  });

  it("jump buffering: a buffered jump fires on landing", () => {
    const w = flatWorld();
    const p = new PlayerPhysics();
    p.teleport(v3(0, 0.02, 0));
    run(p, w, 60); // settle onto the floor
    const ev: PhysEvent[] = [];
    ev.push(...run(p, w, 1, { jump: true, jumpHeld: true })); // take off
    expect(ev.some((e) => e.type === "jump")).toBe(true);
    // near the apex, ask for another jump — it must buffer and fire on landing
    let buffered = false;
    for (let i = 0; i < 240; i++) {
      let j = false;
      if (!buffered && p.vel.y < 0 && p.pos.y > 0.3) {
        j = true;
        buffered = true;
      }
      const evs = p.step(DT, ctrl({ jump: j, jumpHeld: j }), w);
      ev.push(...evs);
      if (p.onGround && i > 100) break;
    }
    const jumps = ev.filter((e) => e.type === "jump").length;
    expect(jumps).toBe(2);
  });
});

describe("sprinting and friction", () => {
  it("sprint is meaningfully faster than walking", () => {
    const w = flatWorld();
    const walk = new PlayerPhysics();
    walk.teleport(v3(0, 0.02, 0));
    const sprint = new PlayerPhysics();
    sprint.teleport(v3(0, 0.02, 0));
    run(walk, w, 240, { wishX: 1, wishZ: 0 });
    run(sprint, w, 240, { wishX: 1, wishZ: 0, sprint: true });
    expect(sprint.pos.x).toBeGreaterThan(walk.pos.x * 1.35);
    expect(sprint.hSpeed).toBeGreaterThan(WALK_SPEED + 2);
  });

  it("decelerates when the input stops", () => {
    const w = flatWorld();
    const p = new PlayerPhysics();
    p.teleport(v3(0, 0.02, 0));
    run(p, w, 240, { wishX: 1, wishZ: 0, sprint: true });
    const speedBefore = p.hSpeed;
    run(p, w, 120);
    expect(p.hSpeed).toBeLessThan(0.6);
    expect(speedBefore).toBeGreaterThan(7);
  });
});

describe("sliding", () => {
  const barrier = { min: v3(50, -0.05, -4), max: v3(50.5, 0.85, 12) }; // clearance 1.15 at floor -1.2
  const world = () => {
    const w = flatWorld(-1.2);
    w.colliders.push(barrier);
    return w;
  };

  it("standing player is blocked by a low barrier", () => {
    const w = world();
    const p = new PlayerPhysics();
    p.teleport(v3(40, -1.18, 4));
    run(p, w, 400, { wishX: 1, wishZ: 0, sprint: true });
    expect(p.pos.x).toBeLessThan(50 - 0.349);
  });

  it("slides underneath the barrier and never clips it", () => {
    const w = world();
    const p = new PlayerPhysics();
    p.teleport(v3(40, -1.18, 4));
    let started = false;
    let minH = 99;
    for (let i = 0; i < 500; i++) {
      const events = p.step(DT, ctrl({
        wishX: 1, wishZ: 0, sprint: true,
        slide: true, // players hold CTRL
      }), w);
      if (events.some((e) => e.type === "slideStart")) started = true;
      if (p.pos.x > 49.5 && p.pos.x < 51.5) minH = Math.min(minH, p.height);
    }
    expect(started).toBe(true);
    expect(p.pos.x).toBeGreaterThan(51.6); // made it through
    expect(minH).toBeLessThan(SLIDE_HEIGHT + 0.05);
    expect(minH).toBeGreaterThan(0.9);
  });

  it("stands back up after the slide", () => {
    const w = world();
    const p = new PlayerPhysics();
    p.teleport(v3(43, -1.18, 4));
    // sprint+sprint slide through, then release and let the height restore
    for (let i = 0; i < 220; i++) {
      p.step(DT, ctrl({ wishX: 1, wishZ: 0, sprint: true, slide: true }), w);
    }
    run(p, w, 200, { wishX: 1, wishZ: 0, sprint: true });
    expect(p.height).toBeGreaterThan(STAND_HEIGHT - 0.02);
    expect(p.pos.x).toBeGreaterThan(60);
  });

  it("jump out of a slide works", () => {
    const w = flatWorld();
    const p = new PlayerPhysics();
    p.teleport(v3(0, 0.02, 0));
    run(p, w, 60); // settle
    run(p, w, 50, { wishX: 1, wishZ: 0, sprint: true, slide: true });
    expect(p.sliding).toBe(true);
    const ev = run(p, w, 1, { wishX: 1, wishZ: 0, jump: true });
    expect(ev.some((e) => e.type === "jump")).toBe(true);
    expect(p.sliding).toBe(false);
  });
});

describe("determinism and teleport", () => {
  it("teleport resets velocity and state", () => {
    const w = flatWorld();
    const p = new PlayerPhysics();
    p.teleport(v3(0, 5, 0));
    run(p, w, 200, { wishX: 1, wishZ: 0, sprint: true });
    p.teleport(v3(100, 0.02, 0));
    expect(p.vel.x).toBe(0);
    expect(p.vel.y).toBe(0);
    expect(p.hSpeed).toBe(0);
    expect(p.onGround).toBe(false);
    expect(p.sliding).toBe(false);
    expect(p.wallRun).toBe(null);
    run(p, w, 60);
    expect(p.onGround).toBe(true);
  });

  it("same input sequence gives identical results", () => {
    const mk = () => {
      const w = flatWorld();
      const p = new PlayerPhysics();
      p.teleport(v3(0, 0.02, 0));
      return { p, w };
    };
    const a = mk();
    const b = mk();
    for (let i = 0; i < 300; i++) {
      const c: Partial<ControlState> = {
        wishX: 1, wishZ: i > 100 ? 0 : 0,
        sprint: i % 7 !== 0,
        jump: i === 120,
        jumpHeld: i > 120 && i < 160,
        slide: i > 200,
      };
      a.p.step(DT, ctrl(c), a.w);
      b.p.step(DT, ctrl(c), b.w);
    }
    expect(a.p.pos).toEqual(b.p.pos);
    expect(a.p.vel).toEqual(b.p.vel);
  });
});
