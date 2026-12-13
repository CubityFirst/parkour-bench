/**
 * Level validation and description. Pure data checks (no rendering), used by the debug API and by the
 * headless playtest in development. Nothing here runs in the normal game loop.
 */
import { PLAYER } from '../config';
import { SurfaceFlag, type AABB, type LevelData } from '../types';
import { CollisionWorld } from './CollisionWorld';
import { getLevelInfo } from './Level';

const finite = (n: number): boolean => Number.isFinite(n);
const boxOk = (b: AABB): boolean => finite(b.minX) && finite(b.minY) && finite(b.minZ) && finite(b.maxX) && finite(b.maxY) && finite(b.maxZ) && b.maxX > b.minX && b.maxY > b.minY && b.maxZ > b.minZ;
const overlap = (a: AABB, b: AABB, e = 0.01): boolean => a.minX < b.maxX - e && a.maxX > b.minX + e && a.minY < b.maxY - e && a.maxY > b.minY + e && a.minZ < b.maxZ - e && a.maxZ > b.minZ + e;
const inside = (b: AABB, x: number, y: number, z: number): boolean => x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY && z >= b.minZ && z <= b.maxZ;

/** Plan length of the intended route in metres. */
export function routeLength(level: LevelData): number {
  let len = 0;
  for (let i = 1; i < level.route.length; i++) len += Math.hypot(level.route[i].x - level.route[i - 1].x, level.route[i].z - level.route[i - 1].z);
  return len;
}

/**
 * Returns a list of problems (empty = fine). Lines starting with "warn:" are suspicious but not fatal.
 */
export function validateLevel(level: LevelData): string[] {
  const out: string[] = [];
  const err = (m: string): void => void out.push(m);
  const warn = (m: string): void => void out.push('warn: ' + m);

  // ---- ids and finite boxes
  const ids = new Set<number>();
  for (const s of level.solids) {
    if (ids.has(s.id)) err(`duplicate solid id ${s.id}`);
    ids.add(s.id);
    if (!boxOk(s)) err(`bad solid box id ${s.id}`);
  }
  level.boxes.forEach((b, i) => {
    if (!boxOk(b)) err(`bad visual box #${i} (${b.group})`);
  });
  for (const p of level.props) {
    if (![p.x, p.y, p.z, p.w, p.h, p.d, p.rotY].every(finite)) err(`bad prop ${p.kind}`);
  }
  const hintIds = new Set<string>();
  for (const h of level.hints) {
    if (hintIds.has(h.id)) err(`duplicate hint id ${h.id}`);
    hintIds.add(h.id);
    if (!boxOk(h.box)) err(`bad hint box ${h.id}`);
  }

  // ---- spawns: standing on something with headroom
  const world = new CollisionWorld(level.solids);
  const checkSpawn = (label: string, x: number, y: number, z: number): void => {
    const sup = world.topAt(x, z, y + 0.3, 0.6);
    if (!sup) err(`${label}: nothing to stand on at (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`);
    else if (Math.abs(sup.y - y) > 0.05) err(`${label}: spawn y ${y.toFixed(2)} but support at ${sup.y.toFixed(2)}`);
    const hw = PLAYER.HALF_WIDTH;
    const body: AABB = { minX: x - hw, maxX: x + hw, minY: y + 0.02, maxY: y + PLAYER.STAND_HEIGHT, minZ: z - hw, maxZ: z + hw };
    if (!world.isFree(body)) err(`${label}: spawn is blocked`);
  };
  checkSpawn('start', level.start.x, level.start.y, level.start.z);
  level.checkpoints.forEach((c, i) => {
    if (c.id !== i + 1) err(`checkpoint ${i} has id ${c.id}`);
    checkSpawn(`checkpoint ${c.id}`, c.spawn.x, c.spawn.y, c.spawn.z);
    if (!boxOk(c.trigger)) err(`checkpoint ${c.id}: bad trigger`);
  });
  if (!boxOk(level.finish.trigger)) err('finish: bad trigger');
  {
    const f = level.finish.gate;
    const sup = world.topAt(f.x, f.z, f.y + 0.3, 0.6);
    if (!sup) err('finish gate has no ground under it');
  }

  // ---- checkpoints must be ordered along the route
  let lastIdx = -1;
  for (const c of level.checkpoints) {
    let best = 0;
    let bestD = Infinity;
    level.route.forEach((w, i) => {
      const d = Math.hypot(w.x - c.spawn.x, w.z - c.spawn.z);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best <= lastIdx) err(`checkpoint ${c.id} is not after checkpoint ${c.id - 1} along the route`);
    lastIdx = best;
    if (inside(level.finish.trigger, c.spawn.x, c.spawn.y + 1, c.spawn.z)) err(`checkpoint ${c.id} spawns inside the finish trigger`);
  }

  // ---- route sanity
  if (level.route.length < 10) err('route has fewer than 10 waypoints');
  level.route.forEach((w, i) => {
    if (![w.x, w.y, w.z].every(finite)) err(`route waypoint ${i} is not finite`);
  });
  const rl = routeLength(level);
  const estimate = rl / 10.5 + level.checkpoints.length * 0.5;
  if (estimate < 45 || estimate > 130) warn(`route length ${rl.toFixed(0)} m ~ ${estimate.toFixed(0)} s at sprint speed (target 60-120 s)`);

  // ---- bounds and kill height
  const b = level.bounds;
  if (!boxOk(b)) err('bad level bounds');
  if (level.killY > b.minY - 25) warn(`killY ${level.killY.toFixed(0)} is less than 25 m under the lowest roof ${b.minY.toFixed(0)}`);

  // ---- hints inside the level and one trigger per box
  for (const h of level.hints) {
    if (h.box.maxX < b.minX - 5 || h.box.minX > b.maxX + 5 || h.box.maxZ < b.minZ - 5 || h.box.minZ > b.maxZ + 5) warn(`hint ${h.id} lies outside the level`);
  }

  // ---- geometry: no accidental overlapping of solids (z-fighting / invisible blockers)
  // Roof bodies and towers are the large boxes (ids from the builder); check every pair that is not touching.
  const big = level.solids.filter((s) => s.maxY - s.minY > 6 && s.minY === 0);
  for (let i = 0; i < big.length; i++) {
    for (let j = i + 1; j < big.length; j++) {
      if (overlap(big[i], big[j], 0.05)) err(`buildings overlap: solid ${big[i].id} and ${big[j].id}`);
    }
  }
  // Solids poking out of the playable volume.
  for (const s of level.solids) {
    if (s.maxY > 400) warn(`solid ${s.id} is very tall (${s.maxY.toFixed(0)} m)`);
  }

  // ---- roofs and gaps (from the builder)
  const info = getLevelInfo(level);
  if (info) {
    const wallRunSolids = level.solids.filter((s) => (s.flags & SurfaceFlag.WALL_RUN) !== 0);
    info.gaps.forEach((g) => {
      const hasWall = wallRunSolids.length > 0 && g.gap >= 9;
      // Hard limits from the measured jump reach (sprint with momentum, flat 7.7 m, +1 m 6.3 m, -2 m 9.6 m).
      const reach = 7.7 - 1.4 * Math.max(0, g.dy) + 0.9 * Math.max(0, -g.dy);
      if (!hasWall && g.gap > reach - 1.2) warn(`gap ${g.from} -> ${g.to}: ${g.gap.toFixed(1)} m with dy ${g.dy.toFixed(1)} is more than ~85% of the reach (${reach.toFixed(1)} m)`);
      if (!hasWall && g.gap > reach) err(`gap ${g.from} -> ${g.to}: ${g.gap.toFixed(1)} m is beyond the jump reach ${reach.toFixed(1)} m`);
      if (g.dy > 2.0) err(`gap ${g.from} -> ${g.to}: ${g.dy.toFixed(1)} m step up is too high`);
      if (g.gap < 1.5) warn(`gap ${g.from} -> ${g.to}: only ${g.gap.toFixed(1)} m (no real gap)`);
    });
    // non-adjacent roofs should keep their distance (the route must not shortcut across the level)
    for (let i = 0; i < info.roofs.length; i++) {
      for (let j = i + 2; j < info.roofs.length; j++) {
        const a = info.roofs[i];
        const c = info.roofs[j];
        const dx = Math.max(0, Math.max(a.minX - c.maxX, c.minX - a.maxX));
        const dz = Math.max(0, Math.max(a.minZ - c.maxZ, c.minZ - a.maxZ));
        const d = Math.hypot(dx, dz);
        const dy = Math.abs(a.top - c.top);
        if (d < 9 && dy < 4) warn(`roofs ${a.name} and ${c.name} are only ${d.toFixed(1)} m apart (route shortcut?)`);
      }
    }
  } else {
    warn('no builder info for this level (gap checks skipped)');
  }

  return out;
}

/** A readable summary: sections, roofs, gaps, counts. */
export function describeLevel(level: LevelData): string {
  const lines: string[] = [];
  const info = getLevelInfo(level);
  lines.push(`${level.name}: ${level.solids.length} solids, ${level.boxes.length} visual boxes, ${level.cylinders.length} cylinders, ${level.props.length} props, ${level.hints.length} hints, ${level.checkpoints.length} checkpoints, ${level.route.length} waypoints`);
  lines.push(`bounds x ${level.bounds.minX.toFixed(0)}..${level.bounds.maxX.toFixed(0)}, z ${level.bounds.minZ.toFixed(0)}..${level.bounds.maxZ.toFixed(0)}, y ${level.bounds.minY.toFixed(0)}..${level.bounds.maxY.toFixed(0)}, killY ${level.killY.toFixed(0)}`);
  lines.push(`route ${routeLength(level).toFixed(0)} m (plan), start (${level.start.x.toFixed(1)}, ${level.start.y.toFixed(1)}, ${level.start.z.toFixed(1)})`);
  if (info) {
    let section = -1;
    for (const r of info.roofs) {
      if (r.section !== section) {
        section = r.section;
        lines.push(`-- section ${section}: ${info.sectionNames[section] ?? ''}`);
      }
      const gap = info.gaps.find((g) => g.to === r.name);
      const g = gap ? `gap ${gap.gap.toFixed(1)} m ${gap.dy >= 0 ? '+' : ''}${gap.dy.toFixed(1)}  -> ` : '';
      lines.push(`   ${g}${r.name.padEnd(10)} ${r.kind === 'bridge' ? 'bridge' : 'roof  '} ${r.len.toFixed(0)}x${r.width.toFixed(0)} top ${r.top.toFixed(1)} at x ${r.minX.toFixed(0)}..${r.maxX.toFixed(0)} z ${r.minZ.toFixed(0)}..${r.maxZ.toFixed(0)}`);
    }
  }
  level.checkpoints.forEach((c) => lines.push(`checkpoint ${c.id} "${c.label}" spawn (${c.spawn.x.toFixed(1)}, ${c.spawn.y.toFixed(1)}, ${c.spawn.z.toFixed(1)})`));
  const f = level.finish.gate;
  lines.push(`finish gate at (${f.x.toFixed(1)}, ${f.y.toFixed(1)}, ${f.z.toFixed(1)}) ${f.width} x ${f.height}`);
  return lines.join('\n');
}
