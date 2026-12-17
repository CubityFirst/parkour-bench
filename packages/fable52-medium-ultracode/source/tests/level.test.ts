import { describe, expect, it } from 'vitest';
import type { BoxDef, Vec3Tuple } from '../src/core/types';
import { MovementConfig as M } from '../src/player/MovementConfig';
import { Checkpoints } from '../src/world/Checkpoints';
import {
  ROUTE_PLATFORM_IDS,
  WALL_RUN_CROSSINGS,
  boxBounds,
  createLevelData,
  createLevelDressing,
  horizontalGap,
  type BoxBounds,
} from '../src/world/LevelData';

const level = createLevelData();
const solid = level.boxes.filter((b) => b.collide !== false);
const solidBounds = solid.map(boxBounds);
const EPS = 1e-6;

function byId(id: string): BoxDef {
  const found = level.boxes.filter((b) => b.id === id);
  expect(found.length, `exactly one box with id ${id}`).toBe(1);
  return found[0];
}

/** Is there a solid box whose top is exactly under the feet, and 1.9 m of free space above? */
function checkStandingSpot(label: string, feet: Vec3Tuple): void {
  const [x, y, z] = feet;
  const r = M.radius;
  const floor = solidBounds.some(
    (b) => Math.abs(b.maxY - y) < 1e-4 && x - r >= b.minX && x + r <= b.maxX && z - r >= b.minZ && z + r <= b.maxZ,
  );
  expect(floor, `${label}: stands fully on top of a collidable box`).toBe(true);

  const blocked = solidBounds.filter(
    (b) =>
      b.minX < x + r - EPS &&
      b.maxX > x - r + EPS &&
      b.minZ < z + r - EPS &&
      b.maxZ > z - r + EPS &&
      b.minY < y + 1.9 - EPS &&
      b.maxY > y + EPS,
  );
  expect(blocked.length, `${label}: 1.9 m of headroom`).toBe(0);
}

/** Air time of a full jump that lands `rise` metres above the take-off height. */
function airTime(rise: number): number {
  const disc = M.jumpVelocity * M.jumpVelocity - 2 * M.gravity * rise;
  if (disc < 0) return 0;
  return (M.jumpVelocity + Math.sqrt(disc)) / M.gravity;
}

describe('level data', () => {
  it('spawn and every checkpoint stand on solid ground with headroom', () => {
    checkStandingSpot('spawn', level.spawn.position);
    expect(level.checkpoints.length).toBe(5);
    for (const cp of level.checkpoints) checkStandingSpot(cp.id, cp.position);
  });

  it('respawn points are well back from roof edges and inside their own trigger', () => {
    for (const cp of level.checkpoints) {
      const [x, y, z] = cp.position;
      const floor = solidBounds.find(
        (b) => Math.abs(b.maxY - y) < 1e-4 && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ,
      )!;
      const edge = Math.min(x - floor.minX, floor.maxX - x, z - floor.minZ, floor.maxZ - z);
      expect(edge, `${cp.id} distance to roof edge`).toBeGreaterThanOrEqual(3);
      const t = boxBounds(cp.trigger);
      expect(x > t.minX && x < t.maxX && z > t.minZ && z < t.maxZ && y >= t.minY && y < t.maxY).toBe(true);
    }
  });

  it('has no duplicated walking surfaces', () => {
    const ids = level.boxes.map((b) => b.id).filter((id): id is string => !!id);
    expect(new Set(ids).size).toBe(ids.length);

    const seen = new Set<string>();
    for (const b of solid) {
      const key = [...b.center, ...b.size].map((n) => n.toFixed(3)).join(',');
      expect(seen.has(key), `duplicate collidable box at ${key}`).toBe(false);
      seen.add(key);
    }

    // Roof slabs must not overlap one another in volume.
    const roofs = level.boxes.filter((b) => b.id?.startsWith('roof:') || b.id?.startsWith('bridge:'));
    for (let i = 0; i < roofs.length; i++) {
      for (let j = i + 1; j < roofs.length; j++) {
        const a = boxBounds(roofs[i]);
        const b = boxBounds(roofs[j]);
        const overlap =
          a.minX < b.maxX - EPS &&
          a.maxX > b.minX + EPS &&
          a.minY < b.maxY - EPS &&
          a.maxY > b.minY + EPS &&
          a.minZ < b.maxZ - EPS &&
          a.maxZ > b.minZ + EPS;
        expect(overlap, `${roofs[i].id} overlaps ${roofs[j].id}`).toBe(false);
      }
    }
  });

  it('every box is well formed', () => {
    for (const b of level.boxes) {
      for (const s of b.size) expect(s).toBeGreaterThan(0);
      for (const c of b.center) expect(Number.isFinite(c)).toBe(true);
    }
  });

  it('finish lies beyond the last checkpoint and kill plane is below every route roof', () => {
    const last = level.checkpoints[level.checkpoints.length - 1];
    const s = level.spawn.position;
    const dist = (p: Vec3Tuple) => Math.hypot(p[0] - s[0], p[2] - s[2]);
    expect(dist(level.finish.center)).toBeGreaterThan(dist(last.position) + 20);
    expect(level.finish.center[2]).toBeLessThan(boxBounds(last.trigger).minZ);
    for (let i = 1; i < level.checkpoints.length; i++) {
      expect(dist(level.checkpoints[i].position)).toBeGreaterThan(dist(level.checkpoints[i - 1].position));
    }
    for (const id of ROUTE_PLATFORM_IDS) {
      expect(boxBounds(byId(id)).maxY).toBeGreaterThan(level.killY + 5);
    }
    // Any roof the player could drop onto that is not part of the route must be below the kill plane
    // or far too high to reach.
    const routeTops = ROUTE_PLATFORM_IDS.map((id) => boxBounds(byId(id)).maxY);
    const lowest = Math.min(...routeTops);
    const highest = Math.max(...routeTops);
    for (const b of level.boxes) {
      if (!b.id?.startsWith('roof:') || ROUTE_PLATFORM_IDS.includes(b.id)) continue;
      const top = boxBounds(b).maxY;
      expect(top < level.killY || top > highest + 2.5, `${b.id} top ${top} vs route ${lowest}..${highest}`).toBe(true);
    }
  });

  it('every route gap is within the jump budget (or is a marked wall-run crossing)', () => {
    expect(ROUTE_PLATFORM_IDS.length).toBeGreaterThan(18);
    let wallRuns = 0;
    for (let i = 0; i < ROUTE_PLATFORM_IDS.length - 1; i++) {
      const fromId = ROUTE_PLATFORM_IDS[i];
      const toId = ROUTE_PLATFORM_IDS[i + 1];
      const from = boxBounds(byId(fromId));
      const to = boxBounds(byId(toId));
      const gap = horizontalGap(from, to);
      const rise = to.maxY - from.maxY;
      const label = `${fromId} -> ${toId} (gap ${gap.toFixed(2)}, rise ${rise.toFixed(2)})`;

      if (WALL_RUN_CROSSINGS.some(([a, b]) => a === fromId && b === toId)) {
        wallRuns++;
        expect(gap, label).toBeGreaterThanOrEqual(9);
        expect(gap, label).toBeLessThanOrEqual(10.5);
        expect(rise, label).toBeLessThanOrEqual(0);
        expect(rise, label).toBeGreaterThanOrEqual(-2);
        // A plain sprint jump (even out of a boosted slide) must not make it.
        expect(M.sprintSpeed * airTime(rise), label).toBeLessThan(gap - 1);
        expect(hasWallAlong(from, to), `${label}: wall-run wall spans the gap`).toBe(true);
        continue;
      }

      if (rise > 0.8) {
        // Deliberate climb-up: must be right next to the ledge and within mantle reach.
        expect(gap, label).toBeLessThanOrEqual(0.5);
        expect(rise, label).toBeLessThanOrEqual(2.0);
        continue;
      }
      expect(gap, label).toBeLessThanOrEqual(rise <= -1 ? 5.0 : 4.5);
      if (gap > 3) expect(rise, label).toBeLessThanOrEqual(0.8);
      // Physical reach with a 20 % margin.
      expect(gap, label).toBeLessThanOrEqual(0.8 * M.sprintSpeed * airTime(rise));
    }
    expect(wallRuns).toBe(WALL_RUN_CROSSINGS.length);
    expect(wallRuns).toBe(2);
  });

  it('wall runs are on opposite sides', () => {
    const sides = WALL_RUN_CROSSINGS.map(([a, b]) => wallSide(boxBounds(byId(a)), boxBounds(byId(b))));
    expect(sides).toEqual(['e', 'w']);
  });

  it('slide ducts leave a slide-only opening and vault walls are vaultable', () => {
    const ducts = level.boxes.filter((b) => b.id?.startsWith('duct:'));
    expect(ducts.length).toBeGreaterThanOrEqual(8);
    for (const d of ducts) {
      const bb = boxBounds(d);
      const floor = solidBounds
        .filter((b) => b.maxY <= bb.minY + EPS && b.minX <= d.center[0] && b.maxX >= d.center[0] && b.minZ <= d.center[2] && b.maxZ >= d.center[2])
        .reduce((m, b) => Math.max(m, b.maxY), -Infinity);
      const opening = bb.minY - floor;
      expect(opening, `${d.id} opening`).toBeGreaterThanOrEqual(1.15);
      expect(opening, `${d.id} opening`).toBeLessThanOrEqual(1.25);
      expect(opening).toBeGreaterThan(M.slideHeight);
      expect(opening).toBeLessThan(M.standHeight);
      expect(d.size[2], `${d.id} depth`).toBeLessThanOrEqual(2.5);
      expect(d.noMantle).toBe(true);
    }
    const vaults = level.boxes.filter((b) => b.id?.startsWith('vault:'));
    expect(vaults.length).toBe(3);
    for (const v of vaults) {
      expect(v.size[1]).toBeGreaterThanOrEqual(0.8);
      expect(v.size[1]).toBeLessThanOrEqual(1.1);
      expect(v.size[1]).toBeGreaterThanOrEqual(M.vaultMinHeight);
      expect(v.size[1]).toBeLessThanOrEqual(M.vaultMaxHeight);
      expect(v.size[2]).toBeGreaterThanOrEqual(0.4);
      expect(v.size[2]).toBeLessThanOrEqual(1.2);
      expect(v.material).toBe('accent');
    }
  });

  it('parapet lips never exceed the step height', () => {
    for (const b of solid) {
      if (b.material !== 'trim' || b.size[1] > 0.3) continue;
      expect(b.size[1]).toBeLessThan(M.stepHeight);
    }
  });

  it('builds fresh, identical copies and exposes dressing', () => {
    const again = createLevelData();
    expect(again).not.toBe(level);
    expect(again).toEqual(level);
    const dressing = createLevelDressing();
    expect(dressing.pipes.length).toBeGreaterThan(4);
    expect(dressing.arrows.length).toBeGreaterThan(6);
    expect(dressing.antennas.length).toBeGreaterThan(4);
  });
});

describe('checkpoints', () => {
  it('advance in order, never go back, and reset', () => {
    const cps = new Checkpoints(level);
    expect(cps.currentIndex).toBe(-1);
    expect(cps.respawn.position).toEqual(level.spawn.position);
    const at = (p: Vec3Tuple) => ({ x: p[0], y: p[1], z: p[2] });

    expect(cps.update(at(level.spawn.position))).toBeNull();
    const second = level.checkpoints[1];
    expect(cps.update(at(second.position))?.id).toBe(second.id);
    expect(cps.update(at(second.position))).toBeNull();
    expect(cps.update(at(level.checkpoints[0].position))).toBeNull();
    expect(cps.respawn.position).toEqual(second.position);
    expect(cps.current?.id).toBe(second.id);

    expect(cps.isInFinish(at(second.position))).toBe(false);
    const f = level.finish.center;
    expect(cps.isInFinish({ x: f[0], y: f[1], z: f[2] })).toBe(true);
    expect(cps.isBelowKillPlane({ x: 0, y: level.killY - 1, z: 0 })).toBe(true);

    expect(cps.activeHint(at(level.spawn.position))?.id).toBe('move');
    expect(cps.activeHint({ x: 500, y: 0, z: 500 })).toBeNull();

    cps.reset();
    expect(cps.currentIndex).toBe(-1);
    expect(cps.respawn.yaw).toBe(level.spawn.yaw);
  });
});

/* ---- helpers for the wall-run assertions ---- */

function wallSide(from: BoxBounds, to: BoxBounds): 'e' | 'w' | null {
  const gapMaxZ = from.minZ; // route runs toward -Z
  const gapMinZ = to.maxZ;
  for (const box of level.boxes) {
    if (!box.wallRun || box.collide === false) continue;
    const w = boxBounds(box);
    const spans = w.maxZ >= gapMaxZ + 3 && w.minZ <= gapMinZ - 3;
    const vertical = w.maxY >= from.maxY + 3 && w.minY <= to.maxY - 2;
    if (!spans || !vertical) continue;
    if (Math.abs(w.minX - from.maxX) < 0.05 && Math.abs(w.minX - to.maxX) < 0.05) return 'e';
    if (Math.abs(w.maxX - from.minX) < 0.05 && Math.abs(w.maxX - to.minX) < 0.05) return 'w';
  }
  return null;
}

function hasWallAlong(from: BoxBounds, to: BoxBounds): boolean {
  return wallSide(from, to) !== null;
}
