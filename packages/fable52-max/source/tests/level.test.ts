/**
 * Level sanity: the data the game is built from has to be coherent before anything is
 * rendered. Spawns stand on something, the city keeps its distance, the menu fly-through
 * never clips a building, and nothing generated can be reached by the player.
 */
import { createLevel } from '../src/world/Level.ts';
import { generateCity } from '../src/world/CityGenerator.ts';
import { buildCollisionWorld } from '../src/world/buildCollision.ts';
import { CheckpointTracker } from '../src/world/Checkpoints.ts';
import { ClosedPath } from '../src/core/spline.ts';
import { zipLength, zipPoint } from '../src/world/LevelTypes.ts';
import { TUNING } from '../src/player/Tuning.ts';
import { assert } from './rig.ts';

export function testLevelData(): void {
  const level = createLevel();
  const city = generateCity(level);
  const world = buildCollisionWorld(level, city.solids);

  // --- checkpoints
  assert(level.checkpoints.length >= 6, 'a checkpoint after every major section');
  assert(level.checkpointLines.length === level.checkpoints.length - 1, 'one timing line per checkpoint after the start');
  const sections = new Set(level.checkpoints.map((c) => c.section));
  for (let s = 1; s <= 6; s++) assert(sections.has(s), `section ${s} has a checkpoint`);
  let previous = 0;
  for (const c of level.checkpoints) {
    assert(c.section >= previous, 'checkpoints are in course order');
    previous = c.section;
    assert(
      world.cylinderFree(c.spawnX, c.spawnY, c.spawnZ, TUNING.radius + 0.3, TUNING.heightStand + 0.3),
      `spawn ${c.index} has room to stand`,
    );
    const ground = world.groundBelow(c.spawnX, c.spawnZ, TUNING.radius, c.spawnY + 0.01, 0.05);
    assert(ground !== null, `spawn ${c.index} stands on something`);
    assert(c.killY < c.spawnY - 8, `kill plane ${c.index} is well below the spawn`);
    // Standing at the spawn must count as being at that checkpoint.
    const tracker = new CheckpointTracker(level);
    if (c.index > 0) {
      const hit = tracker.update(c.spawnX, c.spawnY, c.spawnZ);
      assert(hit !== null && hit.index === c.index, `spawn ${c.index} lies inside its own trigger`);
    }
  }
  const ids = new Set<string>();
  for (const h of level.hints) {
    assert(!ids.has(h.id), `duplicate hint id ${h.id}`);
    ids.add(h.id);
    assert(h.maxX > h.minX && h.maxZ > h.minZ && h.text.length > 0, `hint ${h.id} is well formed`);
  }
  const f = level.finish;
  assert(world.groundBelow((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2, 0.3, f.minY + 0.6, 0.2) !== null, 'the finish zone is on a roof');

  // --- visuals are well formed
  for (const v of level.visuals) {
    if (v.kind === 'box') {
      assert(v.maxX > v.minX && v.maxY > v.minY && v.maxZ > v.minZ, 'degenerate box visual');
    } else if (v.kind === 'cylinder') {
      assert(v.radius > 0 && v.length > 0, 'degenerate cylinder visual');
    } else {
      assert(v.w > 0 && v.h > 0, 'degenerate decal');
      assert(v.turns === undefined || (Number.isInteger(v.turns) && v.turns >= 0 && v.turns <= 3), 'decal turns must be 0-3');
      if (v.decal === 'text') assert(typeof v.text === 'string' && v.text.length > 0, 'text decal without text');
    }
  }

  // --- the generated city keeps out of the way
  for (const b of city.buildings) {
    for (const r of level.courseRoofs) {
      const dx = Math.max(r.minX - b.x1, b.x0 - r.maxX, 0);
      const dz = Math.max(r.minZ - b.z1, b.z0 - r.maxZ, 0);
      const d = Math.hypot(dx, dz);
      assert(d >= 14.9, 'generated building too close to the course');
      // Close neighbours of a playable roof are either far below or far too tall to get onto.
      if (d < 40 && r.topY < 5) assert(b.top < r.topY - 20 || b.top > r.topY + 12, `generated roof near the course is reachable (top ${b.top.toFixed(1)})`);
    }
  }
  assert(city.buildings.length > 250, 'the city is populated');
  assert(city.far.length > 300, 'the skyline is populated');

  // --- zip lines hang clear of everything
  const p = { x: 0, y: 0, z: 0 };
  for (const line of level.ziplines) {
    const len = zipLength(line);
    assert(line.ay > line.by, 'zip lines run downhill');
    for (let d = 0; d <= len - 1.7; d += 0.25) {
      zipPoint(line, d / len, p);
      const hit = world.overlapCylinder(p.x, p.y - TUNING.zipHang, p.z, TUNING.radius, TUNING.heightStand, 0.002);
      assert(hit === null, `a zip line rider would pass through geometry at (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`);
    }
  }

  // --- the menu fly-through never clips a building
  const path = new ClosedPath(level.flyPath);
  assert(path.length > 400, 'fly-through covers the course');
  for (let d = 0; d < path.length; d += 0.5) {
    path.atDistance(d, p);
    // A 1.2 m sphere around the camera, tested as a short cylinder.
    const hit = world.overlapCylinder(p.x, p.y - 1.2, p.z, 1.2, 2.4);
    assert(hit === null, `menu camera path clips geometry at (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`);
  }
  for (const b of city.buildings) {
    // Buildings without collision (far away) must not be on the path either.
    for (let d = 0; d < path.length; d += 2) {
      path.atDistance(d, p);
      if (p.x > b.x0 - 4 && p.x < b.x1 + 4 && p.z > b.z0 - 4 && p.z < b.z1 + 4) {
        assert(b.top < p.y - 3, `menu camera path passes through a generated building at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
      }
    }
  }
}
