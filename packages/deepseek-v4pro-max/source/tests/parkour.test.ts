import { describe, it, expect } from "vitest";
import { CollisionWorld } from "../src/world/CollisionWorld";
import { PlayerPhysics, ControlState, PhysEvent } from "../src/player/PlayerPhysics";
import { ParkourSystem, VAULT_MAX_HEIGHT } from "../src/player/ParkourSystem";
import { buildLevelData } from "../src/world/Level";
import { v3, V3 } from "../src/util/vec";

const DT = 1 / 120;

function ctrl(over: Partial<ControlState> = {}): ControlState {
  return {
    wishX: 0, wishZ: 0, sprint: false, jump: false, jumpHeld: false, slide: false,
    ...over,
  };
}

describe("vaulting", () => {
  const w = new CollisionWorld([
    { min: v3(0, -2, -6), max: v3(60, 0, 6) }, // floor with an obstacle on top
    { min: v3(20, 0, 2), max: v3(21.4, 1.05, 6) }, // vaultable duct (+1.05)
    { min: v3(40, 0, -6), max: v3(41, 2.4, 6) }, // tall wall: not vaultable
  ]);

  function playerOnFloor(x: number): PlayerPhysics {
    const p = new PlayerPhysics();
    p.teleport(v3(x, 0.02, 4));
    for (let i = 0; i < 60; i++) p.step(DT, ctrl({}), w); // settle onto the floor
    return p;
  }

  it("finds a vault candidate over a low duct", () => {
    const p = playerOnFloor(18.5);
    const ps = new ParkourSystem();
    const cand = ps.findVault(p, w, 1, 0);
    expect(cand).not.toBeNull();
    expect(cand!.end.x).toBeGreaterThan(21.9);
    expect(cand!.end.x).toBeLessThan(23);
    expect(cand!.apexY).toBeGreaterThan(1.0);
    expect(cand!.apexY).toBeLessThan(1.6);
  });

  it("rejects walls taller than the vault height", () => {
    const p = playerOnFloor(38.5);
    const ps = new ParkourSystem();
    expect(ps.findVault(p, w, 1, 0)).toBeNull();
  });

  it("carries the player over the duct in one scripted move", () => {
    const p = playerOnFloor(18.5);
    const ps = new ParkourSystem();
    const cand = ps.findVault(p, w, 1, 0)!;
    const x0 = p.pos.x;
    ps.startVault(p, cand);
    let done = false;
    for (let i = 0; i < 120; i++) {
      const evs = ps.tick(DT, p);
      if (evs.some((e) => e.type === "vaultEnd")) done = true;
      if (done) break;
    }
    expect(done).toBe(true);
    expect(p.pos.x).toBeGreaterThan(x0 + 2.5);
    expect(p.pos.y).toBeCloseTo(0.02, 1);
    expect(p.scripted).toBe(null);
  });
});

describe("ledge mantle", () => {
  const w = new CollisionWorld([
    { min: v3(0, -2, -6), max: v3(10, 0, 6) }, // roof top at 0
  ]);

  it("catches a falling player within reach and mantles them up", () => {
    const p = new PlayerPhysics();
    p.teleport(v3(9.4, -0.55, 0));
    p.vel = v3(1.2, -3, 0);
    p.hSpeed = 1.2;
    p.hDir = v3(1, 0, 0); // drifting eastward along the wall
    const ps = new ParkourSystem();
    const ledge = ps.detectLedge(p, w);
    expect(ledge).not.toBeNull();
    if (!ledge) return;
    ps.startMantle(p, ledge);
    let done = false;
    for (let i = 0; i < 120; i++) {
      const evs = ps.tick(DT, p);
      if (evs.some((e) => e.type === "mantleEnd")) {
        done = true;
        break;
      }
    }
    expect(done).toBe(true);
    expect(Math.abs(p.pos.y - 0)).toBeLessThan(0.02);
    expect(p.scripted).toBe(null);
  });

  it("ignores ledges that are too high", () => {
    const p = new PlayerPhysics();
    p.teleport(v3(9.4, -2.2, 0));
    p.vel = v3(1.2, -3, 0);
    const ps = new ParkourSystem();
    expect(ps.detectLedge(p, w)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Real level geometry (sections 3–5 numbers) with full physics.
// ---------------------------------------------------------------------------

describe("the real level", () => {
  const data = buildLevelData();
  const world = new CollisionWorld(data.colliders);

  it("spawn point and every checkpoint stand on solid ground", () => {
    const spots: V3[] = [data.spawn.pos, ...data.checkpoints.map((c) => c.pos)];
    for (const s of spots) {
      const p = new PlayerPhysics();
      p.teleport(v3(s.x, s.y, s.z));
      for (let i = 0; i < 90; i++) p.step(DT, ctrl({}), world);
      expect(p.onGround).toBe(true);
      expect(p.pos.y).toBeGreaterThan(s.y - 0.05);
    }
  });

  it("slide corridor forces sliding under all five barriers", () => {
    const p = new PlayerPhysics();
    p.teleport(v3(136, -1.18, 4)); // just before the corridor
    let started = false;
    for (let i = 0; i < 900; i++) {
      const evs = p.step(DT, ctrl({
        wishX: 1, wishZ: 0, sprint: true,
        slide: true, // players hold CTRL
      }), world);
      if (evs.some((e) => e.type === "slideStart")) started = true;
      if (p.pos.x > 172) break;
    }
    expect(started).toBe(true);
    expect(p.pos.x).toBeGreaterThan(170);
  });

  it("S4: sprint jump into the red wall wall-runs across the 9 m gap", () => {
    const p = new PlayerPhysics();
    p.teleport(v3(181, -1.18, 6.5));
    let wallrunSeen = false;
    let jumped = false;
    let minY = 99;
    for (let i = 0; i < 420; i++) {
      const atEdge = p.pos.x > 184.4 && !jumped;
      const evs = p.step(DT, ctrl({
        wishX: 0.9, wishZ: 0.45, sprint: true,
        jumpHeld: true, jump: atEdge,
      }), world);
      if (atEdge) jumped = true;
      if (evs.some((e) => e.type === "wallrunStart")) wallrunSeen = true;
      minY = Math.min(minY, p.pos.y);
      if (p.onGround && p.pos.x > 194.6) break;
    }
    expect(jumped).toBe(true);
    expect(wallrunSeen).toBe(true);
    expect(p.pos.x).toBeGreaterThan(194);
    expect(p.pos.y).toBeGreaterThan(-1.21); // landed on W2, never fell below it
    expect(minY).toBeGreaterThan(-3.5); // never plummeted into the gap
  });

  it("S5: wall-run + wall-jump reaches the raised roof", () => {
    const p = new PlayerPhysics();
    p.teleport(v3(223.6, -1.18, 11.6)); // past the slide barrier, in the launch lane
    let jumped = false;
    let wallrunSeen = false;
    let wallJumped = false;
    let minY = 99;
    for (let i = 0; i < 720; i++) {
      const atEdge = p.pos.x > 224.75 && !jumped;
      const jumpOff = p.wallActive && p.pos.x > 230.5 && !wallJumped;
      const evs = p.step(DT, ctrl({
        wishX: 0.97, wishZ: 0.24, sprint: true,
        jumpHeld: true, jump: atEdge || jumpOff,
      }), world);
      if (atEdge) jumped = true;
      if (evs.some((e) => e.type === "wallrunStart")) wallrunSeen = true;
      if (evs.some((e) => e.type === "wallJump")) wallJumped = true;
      minY = Math.min(minY, p.pos.y);
      if (p.onGround && p.pos.x > 234) break;
      if (p.pos.y < -6) break; // fell: give up
    }
    expect(jumped).toBe(true);
    expect(wallrunSeen).toBe(true);
    expect(wallJumped).toBe(true);
    expect(p.pos.x).toBeGreaterThan(234);
    expect(p.pos.y).toBeGreaterThan(0.65); // on the raised roof
    expect(minY).toBeGreaterThan(-3.0);
  });

  it("finish trigger sits above the last roof and below the gate", () => {
    const f = data.finish;
    expect(f.min.x).toBeLessThan(f.max.x);
    expect(f.min.y).toBeLessThan(-10);
    expect(f.max.y).toBeGreaterThan(10);
    expect(data.checkpoints).toHaveLength(5);
  });

  it("every collider needed by tests is consistent (no zero-size boxes)", () => {
    for (const c of world.colliders) {
      expect(c.max.x).toBeGreaterThan(c.min.x);
      expect(c.max.y).toBeGreaterThan(c.min.y);
      expect(c.max.z).toBeGreaterThan(c.min.z);
    }
  });
});

describe("wall-run rules", () => {
  it("does not wall-run on unmarked walls", () => {
    const w = new CollisionWorld([
      { min: v3(-10, -2, -6), max: v3(40, 0, 6) },
      { min: v3(25, 0, 6), max: v3(35, 4, 7.2) }, // plain (unmarked) tall wall
    ]);
    const p = new PlayerPhysics();
    p.teleport(v3(18, 0.02, 4));
    let jumped = false;
    for (let i = 0; i < 300; i++) {
      const atEdge = p.pos.x > 24.2 && !jumped;
      const evs = p.step(DT, ctrl({
        wishX: 1, wishZ: 0.35, sprint: true, jumpHeld: true, jump: atEdge,
      }), w);
      if (atEdge) jumped = true;
      expect(evs.some((e) => e.type === "wallrunStart")).toBe(false);
    }
    expect(jumped).toBe(true);
  });

  it("only starts when fast enough", () => {
    const w = new CollisionWorld([
      { min: v3(-10, -2, -6), max: v3(40, 0, 6) },
      { min: v3(25, 0, 6), max: v3(35, 4, 7.2), wallRun: true },
    ]);
    const p = new PlayerPhysics();
    p.teleport(v3(18, 0.02, 4));
    let wallrunSeen = false;
    for (let i = 0; i < 400; i++) {
      // walking speed only
      const evs = p.step(DT, ctrl({
        wishX: 1, wishZ: 0.35, jumpHeld: true, jump: p.pos.x > 24.4 && p.onGround,
      }), w);
      if (evs.some((e) => e.type === "wallrunStart")) wallrunSeen = true;
      if (p.pos.y < -4) break;
    }
    expect(wallrunSeen).toBe(false);
  });
});

void VAULT_MAX_HEIGHT;
