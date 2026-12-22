import { buildCity } from '../src/world/CityGenerator';
import { CLEARANCE, CourseLimits } from '../src/world/city/CourseLimits';
import { planLots } from '../src/world/city/lots';
import { gapBetween, overlaps, plot } from '../src/world/city/plot';
import { AVENUES, findBlocks, STREETS } from '../src/world/city/streets';
import { check, level, test } from './harness';

/** The city is scenery, but it stands close enough to spoil a run: these are the promises it has to keep. */
const limits = new CourseLimits(level);
const blocks = findBlocks();
const lots = planLots(blocks, limits);
const name = (p: { x0: number; x1: number; z0: number; z1: number }): string => `lot ${p.x0.toFixed(0)}..${p.x1.toFixed(0)}, ${p.z0.toFixed(0)}..${p.z1.toFixed(0)}`;

test('no building touches the course, another building or a road', () => {
  for (const [i, lot] of lots.entries()) {
    const gap = Math.min(...limits.roofs.map((roof) => gapBetween(lot, roof.plot)));
    check(gap >= CLEARANCE, `${name(lot)} is only ${gap.toFixed(1)} m from the course`);
    for (const other of lots.slice(i + 1)) check(!overlaps(lot, other, -0.01), `${name(lot)} overlaps ${name(other)}`);
    for (const road of AVENUES) check(!overlaps(lot, plot(road.near, road.far, road.from, road.to)), `${name(lot)} stands on an avenue`);
    for (const road of STREETS) check(!overlaps(lot, plot(road.from, road.to, road.near, road.far)), `${name(lot)} stands on a street`);
  }
  return `${lots.length} buildings`;
});

test('someone who misses a jump falls clear of every roof', () => {
  let tightest = Infinity;
  for (const lot of lots) {
    for (const roof of limits.roofs) {
      if (gapBetween(lot, roof.plot) >= 15) continue;
      tightest = Math.min(tightest, roof.top - lot.ceiling);
      check(roof.top - lot.ceiling > 20, `${name(lot)} reaches within ${(roof.top - lot.ceiling).toFixed(1)} m of a course roof beside it`);
    }
  }
  return `at least ${tightest.toFixed(1)} m down`;
});

test('nothing stands in the way of the cable', () => {
  for (const { ax, ay, az, bx, by, bz } of level.ziplines) {
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const feet = ay + (by - ay) * t - 2.4;
      for (const lot of lots) {
        if (gapBetween(lot, plot(x, x, z, z)) < 6) check(lot.ceiling < feet - 8, `${name(lot)} rises to ${lot.ceiling.toFixed(1)}, the rider's feet are at ${feet.toFixed(1)}`);
      }
    }
  }
});

test('the mast at the finish can be seen from the start and from the vents', () => {
  const { landmark } = level;
  const tip = { x: landmark.x, y: landmark.y + 20, z: landmark.z };
  for (const [from, section, r, f] of [['the start', level.sections.start, 0, 0], ['the vents', level.sections.vents, 0, 40]] as const) {
    const eye = { ...section.at(r, f), y: 1.65 };
    for (let i = 1; i < 400; i++) {
      const t = i / 400;
      const at = { x: eye.x + (tip.x - eye.x) * t, y: eye.y + (tip.y - eye.y) * t, z: eye.z + (tip.z - eye.z) * t };
      for (const lot of lots) {
        if (at.x > lot.x0 && at.x < lot.x1 && at.z > lot.z0 && at.z < lot.z1) {
          check(at.y > Math.max(lot.ceiling, lot.tower ?? -Infinity), `${name(lot)} hides the mast from ${from}`);
        }
      }
    }
  }
});

test('every building stays under its own height limit', () => {
  for (const lot of lots) check((lot.tower ?? lot.roof) <= lot.ceiling, `${name(lot)} is ${(lot.tower ?? lot.roof).toFixed(1)} m tall, limit ${lot.ceiling.toFixed(1)}`);
});

test('the city is the same every time, quick to build and light to draw', () => {
  const started = performance.now();
  const city = buildCity(level);
  const near = city.kit.build();
  const took = performance.now() - started;
  const triangles = near.reduce((sum, geometry) => sum + geometry.index!.count / 3, 0);
  const again = buildCity(level).kit.build();
  check(again.length === near.length, 'the second city came out differently');
  near.forEach((geometry, i) => {
    const a = geometry.getAttribute('position').array;
    const b = again[i]!.getAttribute('position').array;
    check(a.length === b.length && a.every((value, k) => value === b[k]), `area ${i} came out differently`);
  });
  check(triangles < 160_000, `${Math.round(triangles / 1000)}k triangles next to the course`);
  check(took < 1500, `took ${took.toFixed(0)} ms`);
  return `${Math.round(triangles / 1000)}k triangles next to the course in ${near.length} pieces, ${took.toFixed(0)} ms`;
});
