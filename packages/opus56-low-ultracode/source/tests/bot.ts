import { Vector3 } from 'three';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { createLevel } from '../src/world/Level.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import type { PlayerInput } from '../src/player/PlayerTypes.ts';

export const DT = 1 / 120;
export const level = createLevel();
export const world = new CollisionWorld(level.solids);

export const idle = (yaw = 0): PlayerInput => ({
  strafe: 0, forward: 0, sprint: false, jumpHeld: false, slideHeld: false,
  jumpPressed: false, slidePressed: false, usePressed: false, yaw,
});

export type Act = 'go' | 'jump' | 'slide' | 'vault' | 'leap';
/** Steer to (x, z); on arrival run the action. */
export interface Leg { x: number; z: number; act: Act }

/** The intended route, written the way a player would describe it. */
export const ROUTE: Leg[] = [
  { x: 0, z: -13, act: 'jump' }, { x: 0, z: -28, act: 'slide' }, { x: 0, z: -49, act: 'jump' },
  { x: 0, z: -65, act: 'vault' }, { x: 0, z: -83, act: 'jump' }, { x: 1, z: -108, act: 'jump' },
  { x: 4, z: -135, act: 'jump' }, { x: 4, z: -156, act: 'go' }, { x: 11, z: -163.5, act: 'go' }, { x: 32, z: -164, act: 'go' },
  { x: 37, z: -166, act: 'slide' }, { x: 48, z: -167, act: 'jump' }, { x: 55, z: -168, act: 'slide' },
  { x: 68, z: -168.5, act: 'slide' }, { x: 85, z: -169.8, act: 'jump' }, { x: 101.5, z: -170.8, act: 'leap' },
  { x: 112, z: -164, act: 'go' }, { x: 123, z: -162.2, act: 'jump' }, { x: 139.5, z: -161.2, act: 'leap' },
  { x: 150, z: -166, act: 'go' }, { x: 155, z: -172, act: 'go' }, { x: 155, z: -175.8, act: 'vault' }, { x: 155, z: -189, act: 'jump' },
  { x: 154, z: -200.5, act: 'slide' }, { x: 151.2, z: -224, act: 'jump' }, { x: 150.2, z: -239.5, act: 'leap' },
  { x: 153, z: -254.5, act: 'jump' }, { x: 153, z: -271, act: 'jump' }, { x: 153, z: -361, act: 'jump' },
  { x: 153, z: -374.5, act: 'jump' }, { x: 153, z: -389, act: 'jump' }, { x: 155, z: -402, act: 'vault' },
  { x: 155, z: -419, act: 'jump' }, { x: 155, z: -436, act: 'slide' }, { x: 155, z: -451, act: 'jump' }, { x: 155, z: -484, act: 'go' },
];

export interface RunResult { finished: boolean; time: number; leg: number; falls: number; pos: Vector3; seen: Set<string>; log: string[] }

export function runRoute(opts: { dt?: number; jitter?: () => number; skip?: Act } = {}): RunResult {
  const dt = opts.dt ?? DT;
  const jitter = opts.jitter ?? (() => 0);
  const p = new PlayerController(world, level.cables);
  p.reset(level.checkpoints[0].spawn);
  let yaw = 0, leg = 0, time = 0, falls = 0, cp = 0, jumpHold = 0, slideHold = 0, legTime = 0;
  let offset = jitter();
  const seen = new Set<string>();
  const log: string[] = [];
  const { pos } = p.body;
  while (time < 200 && falls < 6) {
    const input = idle();
    const t = ROUTE[Math.min(leg, ROUTE.length - 1)];
    const prev = ROUTE[leg - 1] ?? { x: 0, z: 5 };
    // Progress along the leg's main axis decides arrival.
    const alongX = Math.abs(t.x - prev.x) > Math.abs(t.z - prev.z);
    const arrived = alongX ? pos.x >= t.x + offset : pos.z <= t.z - offset;
    if (arrived && leg < ROUTE.length && (p.state === 'ground' || p.state === 'slide' || t.act === 'leap' || t.act === 'go')) {
      if (t.act !== opts.skip) {
        if (t.act === 'jump' || t.act === 'leap') { input.jumpPressed = true; jumpHold = 0.5; }
        if (t.act === 'slide') { input.slidePressed = true; slideHold = 0.85; }
        if (t.act === 'vault') input.usePressed = true;
      }
      log.push(`${time.toFixed(1)}s leg ${leg} ${t.act} ${pos.x.toFixed(1)},${pos.y.toFixed(1)},${pos.z.toFixed(1)} v=${p.speed.toFixed(1)}`);
      leg++; legTime = 0; offset = jitter();
    }
    const goal = ROUTE[Math.min(leg, ROUTE.length - 1)];
    const want = Math.atan2(-(goal.x - pos.x), -(goal.z - pos.z));
    let d = want - yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yaw += Math.max(-6 * dt, Math.min(6 * dt, d));
    if (p.state === 'wallrun') { // look along the wall
      const alongZ = p.wallNormal!.x !== 0;
      yaw = alongZ ? 0 : -Math.PI / 2;
    }
    input.yaw = yaw;
    input.forward = 1; input.sprint = true;
    jumpHold -= dt; slideHold -= dt;
    input.jumpHeld = jumpHold > 0; input.slideHeld = slideHold > 0;
    p.step(dt, input);
    p.events.length = 0;
    seen.add(p.state);
    time += dt; legTime += dt;
    level.checkpoints.forEach((c, i) => {
      if (i > cp && inside(pos, c.trigger)) cp = i;
    });
    if (inside(pos, level.finish)) return { finished: true, time, leg, falls, pos, seen, log };
    if (pos.y < level.checkpoints[cp].killY || legTime > 12) {
      log.push(`FALL at leg ${leg} ${pos.toArray().map((n) => n.toFixed(1))}`);
      falls++;
      const c = level.checkpoints[cp];
      p.reset(c.spawn);
      yaw = c.yaw;
      legTime = 0;
      leg = ROUTE.findIndex((r, i) => c.yaw === 0 ? r.z < c.spawn.z && i > 0 : r.x > c.spawn.x && i > 8);
    }
  }
  return { finished: false, time, leg, falls, pos, seen, log };
}

export const inside = (p: Vector3, b: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }): boolean =>
  p.x > b.minX && p.x < b.maxX && p.y >= b.minY && p.y < b.maxY && p.z > b.minZ && p.z < b.maxZ;
