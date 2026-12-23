/**
 * A short fixed line with one of every move (vault, slide, a 4 m gap, a wall run across a 10 m
 * gap, a ledge to climb). It never changes, so `npm run verify -- --course test` tells movement
 * regressions apart from changes to the real course.
 */
import { aabb, vec3 } from '../src/core/math';
import { HEADING, LevelBuilder, rect, volume } from '../src/world/LevelBuilder';
import type { LevelData } from '../src/world/LevelTypes';

export function createTestLine(): LevelData {
  const b = new LevelBuilder('Test Line');

  // Roof A: start. North is -Z, so the line runs toward negative Z.
  const roofA = rect(-12, -30, 12, 6);
  b.building(roofA, 0, { name: 'A' });
  b.edges(roofA, 0, { openings: { n: [[-4, 4]] } });
  b.section('Start');
  b.checkpoint('Stop 01', volume(rect(-12, -2, 12, 6), 0), vec3(0, 0, 3), HEADING.north, -14);
  b.hint(volume(rect(-12, -8, 12, 2), 0), ['Shift'], 'Sprint');
  b.hurdle(aabb(-3, 0, -11, 3, 1.0, -10.4), { name: 'hurdle' });
  b.hint(volume(rect(-12, -10, 12, -6), 0), ['E'], 'Vault');
  b.lowDuct(aabb(-12, 1.05, -21, 12, 1.65, -19.8), { name: 'duct' });
  b.solid('support', aabb(-12, 0, -20.7, -11.4, 1.05, -20.1));
  b.solid('support', aabb(11.4, 0, -20.7, 12, 1.05, -20.1));
  b.hint(volume(rect(-12, -19, 12, -14), 0), ['Ctrl', 'C'], 'Slide');

  // Roof B: a 4 m gap, one metre lower.
  const roofB = rect(-9, -56, 9, -34);
  b.building(roofB, -1, { name: 'B' });
  b.edges(roofB, -1, { openings: { s: [[-4, 4]], n: [[-9, 9]] } });
  b.section('Wall run');
  b.checkpoint('Stop 02', volume(rect(-9, -44, 9, -36), -1), vec3(0, -1, -40), HEADING.north, -15);

  // A 10 m gap with a wall on the east side.
  b.wall(rect(9, -74, 9.6, -48), -3, 4, { name: 'run wall' });
  b.runBoard(aabb(8.95, -0.2, -70, 9, 1.6, -52), { name: 'run board' });
  const roofC = rect(-9, -90, 9, -66);
  b.building(roofC, -1.5, { name: 'C' });
  b.edges(roofC, -1.5, { openings: { s: [[-9, 9]] } });
  b.checkpoint('Stop 03', volume(rect(-9, -76, 9, -68), -1.5), vec3(6, -1.5, -70), HEADING.north, -16);
  b.wall(rect(-9, -90, 9, -89.4), -1.5, 0.6, { name: 'ledge' });
  b.deck(rect(-9, -100, 9, -89.4), 0.6, 0.4, { name: 'upper deck' });
  b.finish(volume(rect(-3, -98, 3, -96), 0.6), vec3(0, 0.6, -97), HEADING.north);

  b.node(0, 0, 3);
  b.node(0, 0, -9.6, { interact: true, label: 'hurdle' });
  b.node(0, 0, -17.5, { slide: true, label: 'duct' });
  b.node(0, 0, -23);
  b.node(0, 0, -29.6, { jump: true, label: 'gap A-B' });
  b.node(0, -1, -40);
  b.node(8.2, -1, -52);
  b.node(8.5, -1, -55.6, { jump: true, label: 'wall run' });
  b.node(6, -1.5, -70);
  b.node(0, -1.5, -86, { jump: true, label: 'ledge' });
  b.node(0, 0.6, -97);

  return b.build();
}
