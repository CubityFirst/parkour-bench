import { describe, expect, it } from 'vitest';
import { CollisionWorld, createSweepHit } from '../../src/world/CollisionWorld';
import type { Collider } from '../../src/world/CollisionWorld';
import { ColliderFlags } from '../../src/world/types';
import type { AABB, Part } from '../../src/world/types';
import { box, buildWorld, createRandom } from '../support/TestWorld';

/** What `collect` reports for a box: the first `count` entries of the array it filled. */
function collected(world: CollisionWorld, bounds: AABB): Collider[] {
  const out: Collider[] = [];
  const count = world.collect(bounds.minX, bounds.minY, bounds.minZ, bounds.maxX, bounds.maxY, bounds.maxZ, out);
  return out.slice(0, count);
}

function overlaps(world: CollisionWorld, bounds: AABB): boolean {
  return world.overlapsBounds(bounds.minX, bounds.minY, bounds.minZ, bounds.maxX, bounds.maxY, bounds.maxZ);
}

describe('CollisionWorld', () => {
  it('finds overlapping boxes and ignores boxes that only touch', () => {
    const world = buildWorld([box(0, 0, 0, 1, 1, 1), box(5, 0, 5, 6, 1, 6)]);
    expect(collected(world, box(0.5, 0.5, 0.5, 2, 2, 2))).toHaveLength(1);
    expect(collected(world, box(1, 0, 0, 2, 1, 1))).toHaveLength(0);
    expect(collected(world, box(0, 1, 0, 1, 2, 1))).toHaveLength(0);
    expect(overlaps(world, box(0.99, 0.99, 0.99, 2, 2, 2))).toBe(true);
    expect(overlaps(world, box(1, 1, 1, 2, 2, 2))).toBe(false);
    expect(overlaps(world, box(-10, -10, -10, 10, 10, 10))).toBe(true);
  });

  it('fills a reused array from its start and never shrinks it', () => {
    const world = buildWorld([box(0, 0, 0, 1, 1, 1), box(5, 0, 5, 6, 1, 6)]);
    const out: Collider[] = [];
    expect(world.collect(-10, -10, -10, 10, 10, 10, out)).toBe(2);
    expect(out).toHaveLength(2);
    // A smaller result overwrites from index 0; what lies beyond the count is stale and is left alone.
    expect(world.collect(4, 0, 4, 7, 1, 7, out)).toBe(1);
    expect(out).toHaveLength(2);
    expect(out[0].id).toBe(1);
    expect(world.collect(20, 0, 20, 21, 1, 21, out)).toBe(0);
    expect(out).toHaveLength(2);
  });

  it('reports a box that spans many grid cells exactly once', () => {
    const world = buildWorld([box(-40, -1, -40, 40, 0, 40), box(-3000, -50, -3000, 3000, -49, 3000)]);
    const found = collected(world, box(-30, -100, -30, 30, 1, 30));
    expect(found).toHaveLength(2);
    expect(new Set(found.map((collider) => collider.id)).size).toBe(2);
  });

  it('keeps flags and ids, and normalises inverted boxes', () => {
    const world = new CollisionWorld();
    const first = world.addBox(box(1, 1, 1, 0, 0, 0), ColliderFlags.NoWallRun);
    const second = world.addBox(box(2, 0, 0, 3, 1, 1));
    expect(first.id).toBe(0);
    expect(second.id).toBe(1);
    expect(first.flags).toBe(ColliderFlags.NoWallRun);
    expect(second.flags).toBe(0);
    expect(first.minX).toBe(0);
    expect(first.maxX).toBe(1);
    expect(world.colliders).toHaveLength(2);
  });

  it('builds colliders only from parts flagged collide, plus the extra colliders', () => {
    const parts: Part[] = [
      { shape: 'box', x: 0, y: 0.5, z: 0, sx: 2, sy: 1, sz: 4, mat: 'plaster', collide: true, flags: ColliderFlags.NoLedge },
      { shape: 'box', x: 10, y: 0.5, z: 0, sx: 2, sy: 1, sz: 4, mat: 'plaster' },
      { shape: 'cylinder', x: 20, y: 0.5, z: 0, sx: 1, sy: 1, sz: 1, mat: 'metal', collide: false },
    ];
    const world = CollisionWorld.fromBlueprint({ parts, colliders: [box(30, 0, 0, 31, 1, 1)] });
    expect(world.colliders).toHaveLength(2);
    const first = world.colliders[0];
    expect([first.minX, first.minY, first.minZ, first.maxX, first.maxY, first.maxZ]).toEqual([-1, 0, -2, 1, 1, 2]);
    expect(first.flags).toBe(ColliderFlags.NoLedge);
    expect(overlaps(world, box(9.5, 0.2, -1, 10.5, 0.8, 1))).toBe(false);
    expect(overlaps(world, box(30.2, 0.2, 0.2, 30.8, 0.8, 0.8))).toBe(true);
  });

  it('raycasts to the nearest face and reports its normal', () => {
    const world = buildWorld([box(4, 0, -1, 5, 2, 1), box(8, 0, -1, 9, 2, 1), box(-1, -1, -1, 1, 0, 1)]);
    const hit = world.raycast(0, 1, 0, 1, 0, 0, 100);
    expect(hit).not.toBeNull();
    expect(hit!.distance).toBeCloseTo(4, 9);
    expect([hit!.nx, hit!.ny, hit!.nz]).toEqual([-1, 0, 0]);
    expect(hit!.collider.id).toBe(0);

    // Direction does not need to be normalised; distances stay in metres.
    expect(world.raycast(0, 1, 0, 25, 0, 0, 100)!.distance).toBeCloseTo(4, 9);
    expect(world.raycast(0, 1, 0, 1, 0, 0, 3.9)).toBeNull();
    expect(world.raycast(12, 1, 0, -1, 0, 0, 100)!.collider.id).toBe(1);
    expect(world.raycast(12, 1, 0, -1, 0, 0, 100)!.nx).toBe(1);

    const down = world.raycast(0, 5, 0, 0, -1, 0, 100)!;
    expect(down.distance).toBeCloseTo(5, 9);
    expect(down.ny).toBe(1);

    // Diagonal ray that reaches the second box across several grid cells.
    const diagonal = world.raycast(0, 1, -9.5, 8.5, 0, 9.5, 100)!;
    expect(diagonal.collider.id).toBe(1);
    expect(diagonal.nx).toBe(-1);
    expect(world.raycast(0, 1, 0, 0, 1, 0, 100)).toBeNull();
    expect(world.raycast(0, 1, 0, 0, 0, 0, 100)).toBeNull();
  });

  it('raycast agrees with a brute-force test over random boxes and rays', () => {
    const random = createRandom(7);
    const specs = [];
    for (let i = 0; i < 120; i++) {
      const x = (random() - 0.5) * 120;
      const y = random() * 10;
      const z = (random() - 0.5) * 120;
      specs.push(box(x, y, z, x + 0.5 + random() * 9, y + 0.5 + random() * 6, z + 0.5 + random() * 9));
    }
    const world = buildWorld(specs);
    for (let i = 0; i < 400; i++) {
      const ox = (random() - 0.5) * 140;
      const oy = random() * 14;
      const oz = (random() - 0.5) * 140;
      const dx = random() - 0.5;
      const dy = (random() - 0.5) * 0.4;
      const dz = random() - 0.5;
      const length = Math.hypot(dx, dy, dz);
      let expected = Infinity;
      for (const spec of specs) {
        let enter = -Infinity;
        let exit = Infinity;
        const axes: [number, number, number, number][] = [
          [ox, dx / length, spec.minX, spec.maxX],
          [oy, dy / length, spec.minY, spec.maxY],
          [oz, dz / length, spec.minZ, spec.maxZ],
        ];
        for (const [origin, dir, min, max] of axes) {
          const a = (min - origin) / dir;
          const b = (max - origin) / dir;
          enter = Math.max(enter, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
        }
        if (enter >= 0 && enter <= exit && enter < expected) expected = enter;
      }
      const hit = world.raycast(ox, oy, oz, dx, dy, dz, 60);
      if (expected < 60) {
        expect(hit).not.toBeNull();
        expect(hit!.distance).toBeCloseTo(expected, 8);
      } else {
        expect(hit).toBeNull();
      }
    }
  });

  it('sweeps a box to first contact', () => {
    const world = buildWorld([box(4, 0, -1, 5, 2, 1), box(-10, -1, -10, 10, 0, 10)]);
    const hit = createSweepHit();
    // Resting on the floor, moving +X: the floor it touches is not an obstacle, the wall is.
    expect(world.sweepBounds(-0.3, 0.001, -0.3, 0.3, 1.8, 0.3, 10, 0, 0, hit)).toBe(true);
    expect(hit.fraction).toBeCloseTo(0.37, 9);
    expect([hit.nx, hit.ny, hit.nz]).toEqual([-1, 0, 0]);
    expect(hit.collider!.id).toBe(0);

    expect(world.sweepBounds(-0.3, 1, -0.3, 0.3, 2.8, 0.3, 0, -5, 0, hit)).toBe(true);
    expect(hit.fraction).toBeCloseTo(0.2, 9);
    expect(hit.ny).toBe(1);

    expect(world.sweepBounds(-0.3, 3, -0.3, 0.3, 4.8, 0.3, 10, 0, 0, hit)).toBe(false);
    expect(hit.fraction).toBe(1);
    expect(hit.collider).toBeNull();
  });

  it('handles an empty world', () => {
    const world = new CollisionWorld();
    expect(overlaps(world, box(-1, -1, -1, 1, 1, 1))).toBe(false);
    expect(world.raycast(0, 0, 0, 1, 0, 0, 1000)).toBeNull();
    expect(collected(world, box(-1, -1, -1, 1, 1, 1))).toHaveLength(0);
  });
});
