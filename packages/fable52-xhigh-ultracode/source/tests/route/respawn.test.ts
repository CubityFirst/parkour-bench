/**
 * Respawns work as a way back into the run: from every checkpoint's respawn point the pilot
 * resumes and finishes, and a fall in any section puts the player back at the latest
 * checkpoint, from where the run still completes.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { createNeutralInput } from '../../src/player/PlayerTypes';
import { CheckpointTracker, pointInBox } from '../../src/world/Checkpoints';
import { ROOFS, buildLevel } from '../../src/world/Level';
import { PARAPET_HEIGHT } from '../../src/world/LevelKit';
import { ROUTE_LEGS } from '../support/RouteGuide';
import { runRoute, worldOf } from '../support/RoutePilot';
import type { RunOptions } from '../support/RoutePilot';
import { Sim } from '../support/TestWorld';

const level = buildLevel();
const world = worldOf(level);
const checkpoints = level.checkpoints.map((checkpoint, index) => [checkpoint.id, index] as const);

describe('respawn: resuming from every checkpoint', () => {
  const full = runRoute(level);

  it.each(checkpoints)('from %s the pilot finishes without falling', (_id, index) => {
    const run = runRoute(level, { startCheckpoint: index });
    expect(run.stuck).toBe('');
    expect(run.finished).toBe(true);
    expect(run.respawns).toBe(0);
    // It starts exactly where the game puts the player, and passes the remaining checkpoints in order.
    const respawn = level.checkpoints[index].respawn;
    expect(run.path[0].x).toBeCloseTo(respawn.x, 1);
    expect(run.path[0].z).toBeCloseTo(respawn.z, 1);
    expect(run.path[0].y).toBeCloseTo(respawn.y, 2);
    expect(run.checkpointOrder).toEqual(level.checkpoints.map((_, i) => i).filter((i) => i > index));

    // Starting from a standstill costs a few seconds at most against the same stretch of a full run.
    const sameStretch = full.time - full.checkpointTimes[index];
    console.log(`from ${level.checkpoints[index].id}: ${run.time.toFixed(2)} s to the finish (${sameStretch.toFixed(2)} s in a full run)`);
    expect(run.time).toBeLessThan(sameStretch + 4);
  });

  it.each(checkpoints)('from %s the pilot finishes without any flow as well', (_id, index) => {
    const run = runRoute(level, { startCheckpoint: index, config: { flowBonusSpeed: 0 } });
    expect(run.stuck).toBe('');
    expect(run.finished).toBe(true);
    expect(run.respawns).toBe(0);
  });
});

describe('respawn: a checkpoint cannot be walked around', () => {
  it('is taken by a player who balances past it along the top of a parapet', () => {
    // The triggers used to end at the inner faces of the parapets. Whoever went by on top of one
    // (0.3 m wide, a jump up from the floor) fell later and was put back a whole section early.
    let walks = 0;
    level.checkpoints.forEach((checkpoint, index) => {
      const { trigger, respawn } = checkpoint;
      const dirX = -Math.sin(respawn.yaw);
      const dirZ = -Math.cos(respawn.yaw);
      const alongX = Math.abs(dirX) > 0.5;
      const roof = Object.values(ROOFS).find(
        (candidate) => respawn.x > candidate.minX && respawn.x < candidate.maxX && respawn.z > candidate.minZ && respawn.z < candidate.maxZ && candidate.y === respawn.y,
      )!;
      // Both side parapets, as seen along the direction of travel: down the middle of the top, and
      // along its outer rim with the middle of the body out over the roof edge.
      const overhang = PLAYER.radius - 0.05;
      const sides = alongX
        ? [roof.minZ + 0.15, roof.maxZ - 0.15, roof.minZ - overhang, roof.maxZ + overhang]
        : [roof.minX + 0.15, roof.maxX - 0.15, roof.minX - overhang, roof.maxX + overhang];
      for (const side of sides) {
        // From up to 4 m before the trigger (but on this roof) to 4 m beyond it.
        const before = alongX
          ? Math.min(roof.maxX - 0.4, Math.max(roof.minX + 0.4, (trigger.minX + trigger.maxX) / 2 - dirX * 4))
          : Math.min(roof.maxZ - 0.4, Math.max(roof.minZ + 0.4, (trigger.minZ + trigger.maxZ) / 2 - dirZ * 4));
        const start = alongX ? { x: before, z: side } : { x: side, z: before };
        const sim = new Sim(world, { spawn: { ...start, y: roof.y + PARAPET_HEIGHT, yaw: respawn.yaw } });
        sim.step({ yaw: respawn.yaw });
        // No parapet on this side here (an opening, or a tower in its place).
        if (!sim.state.grounded || sim.penetration() > 1e-4) continue;
        walks++;
        const tracker = new CheckpointTracker(level.checkpoints, level.spawn);
        for (let i = 0; i < index; i++) {
          const earlier = level.checkpoints[i].respawn;
          tracker.update(earlier.x, earlier.y, earlier.z);
        }
        expect(tracker.index, checkpoint.id).toBe(index - 1);
        let travelled = 0;
        for (let tick = 0; tick < 4 / PLAYER.fixedDt && travelled < 8; tick++) {
          sim.step({ moveZ: 1, yaw: respawn.yaw });
          const { x, y, z } = sim.state.position;
          tracker.update(x, y, z);
          travelled = (x - start.x) * dirX + (z - start.z) * dirZ;
          if (!sim.state.grounded || y < roof.y + PARAPET_HEIGHT - 0.05) break;
        }
        const where = `${checkpoint.id}: along the parapet at ${alongX ? 'z' : 'x'} ${side.toFixed(2)}`;
        // The walk really got to the gate on top of the parapet (one parapet ends at the tower, inside the box)...
        const toGate = alongX ? Math.abs((trigger.minX + trigger.maxX) / 2 - start.x) : Math.abs((trigger.minZ + trigger.maxZ) / 2 - start.z);
        expect(travelled, where).toBeGreaterThan(toGate);
        // ...and the checkpoint counts.
        expect(tracker.index, where).toBe(index);
      }
    });
    expect(walks).toBeGreaterThanOrEqual(20);
  });

  it('ends the run for a player who crosses the finish line on top of a parapet', () => {
    const pad = ROOFS.finish;
    const line = level.finish;
    const overhang = PLAYER.radius - 0.05;
    for (const z of [pad.minZ + 0.15, pad.maxZ - 0.15, pad.minZ - overhang, pad.maxZ + overhang]) {
      const sim = new Sim(world, { spawn: { x: pad.maxX - 0.4, y: pad.y + PARAPET_HEIGHT, z, yaw: Math.PI / 2 } });
      sim.step({ yaw: Math.PI / 2 });
      expect(sim.state.grounded, `on the parapet at z ${z.toFixed(2)}`).toBe(true);
      let crossed = false;
      sim.runUntil((s) => s.state.position.x < line.minX - 1, { moveZ: 1, yaw: Math.PI / 2 }, 4, () => {
        const { x, y, z: at } = sim.state.position;
        if (pointInBox(x, y, at, line)) crossed = true;
      });
      // Still up on the parapet, beyond the line, and the line counted.
      expect(sim.state.position.x).toBeLessThan(line.minX - 1);
      expect(sim.state.position.y).toBe(pad.y + PARAPET_HEIGHT);
      expect(crossed, `along the parapet at z ${z.toFixed(2)}`).toBe(true);
    }
  });
});

/**
 * A script that, the first time the pilot nears the take-off of the jump leg `name`, brakes,
 * walks off the edge without jumping and gives the controls back once the fall is past saving.
 */
function walkOffTheEdge(name: string): NonNullable<RunOptions['script']> {
  const jumpIndex = ROUTE_LEGS.findIndex((leg) => leg.name === name);
  const jump = ROUTE_LEGS[jumpIndex];
  const yaw = Math.atan2(-(jump.to[0] - jump.from[0]), -(jump.to[2] - jump.from[2]));
  const input = createNeutralInput(yaw);
  let phase: 'waiting' | 'braking' | 'walking' | 'done' = 'waiting';
  let airTime = 0;
  return (state, _time, legIndex) => {
    const toEdge = Math.hypot(jump.from[0] - state.position.x, jump.from[2] - state.position.z);
    if (phase === 'waiting' && legIndex === jumpIndex - 1 && state.grounded && toEdge < 4) phase = 'braking';
    if (phase === 'waiting' || phase === 'done') return null;
    if (phase === 'braking' && state.speed < 1) phase = 'walking';
    airTime = state.grounded ? 0 : airTime + PLAYER.fixedDt;
    // Half a second into the fall no ledge is within reach any more (or the respawn has happened).
    if (airTime > 0.5 || toEdge > 6) {
      phase = 'done';
      return null;
    }
    // Hands off the keys in the air: holding forward would steer into a ledge grab on the short gaps.
    input.moveZ = phase === 'walking' && state.grounded ? 0.5 : 0;
    return input;
  };
}

describe('respawn: a fall puts the player back at the latest checkpoint', () => {
  const firstJumps = [1, 2, 3, 4, 5, 6].map((section) => {
    const leg = ROUTE_LEGS.find((candidate) => candidate.section === section && (candidate.move === 'jump' || candidate.move.startsWith('wallrun')));
    if (!leg) throw new Error(`section ${section} has no jump`);
    return [leg.name, section] as const;
  });

  it.each(firstJumps)('after walking off the edge at %s (section %i) the run still completes', (name, section) => {
    const teleports: Array<{ x: number; y: number; z: number }> = [];
    let last = { x: level.spawn.x, y: level.spawn.y, z: level.spawn.z };
    const run = runRoute(level, {
      script: walkOffTheEdge(name),
      observe: (state) => {
        const { x, y, z } = state.position;
        if (Math.hypot(x - last.x, y - last.y, z - last.z) > 1) teleports.push({ x, y, z });
        last = { x, y, z };
      },
    });
    expect(run.stuck).toBe('');
    expect(run.finished).toBe(true);
    expect(run.respawns).toBe(1);
    expect(run.respawnLog[0].leg).toBe(name);
    expect(run.respawnLog[0].y).toBeLessThan(level.killY);

    // Put back at the checkpoint that opens the section (the spawn point in section 1).
    const expected = section === 1 ? level.spawn : level.checkpoints[section - 2].respawn;
    expect(teleports).toHaveLength(1);
    expect(teleports[0].x).toBeCloseTo(expected.x, 1);
    expect(teleports[0].y).toBeCloseTo(expected.y, 1);
    expect(teleports[0].z).toBeCloseTo(expected.z, 1);
    expect(run.checkpointOrder).toEqual(level.checkpoints.map((_, i) => i));
  });
});
