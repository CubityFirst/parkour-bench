/** Headless route bot: drives the real controller through the real course in Node. */
import { MOVE } from '../src/config.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { idleIntent, type Intent } from '../src/player/types.ts';
import { Checkpoints, inside } from '../src/world/Checkpoints.ts';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { buildLevel } from '../src/world/Level.ts';

/** A route action fires once, when the player crosses `at` along the current heading. */
export interface Step {
  /** face this point */
  to: [number, number];
  jump?: number;  // hold jump for this long
  slide?: number; // hold slide for this long
  use?: boolean;
}

export const ROUTE: Step[] = [
  { to: [0, -12.6], use: true },
  { to: [0, -22.5], slide: 0.75 },
  { to: [0, -39.3], jump: 0.5 },
  { to: [0, -57.3], jump: 0.5 },
  { to: [0, -75.3], jump: 0.5 },
  { to: [0, -94] },
  { to: [0, -109] },
  { to: [0, -117.5], slide: 0.8 },
  { to: [0, -128] },
  { to: [1.5, -131.5], slide: 0.8 },
  { to: [-1, -141] },
  { to: [-1, -144.5], slide: 0.8 },
  { to: [2.75, -154] },
  { to: [2.75, -159.2], jump: 0.4 },
  { to: [2.75, -176] },
  { to: [0, -183] },
  { to: [-4, -186] },
  { to: [-9.5, -186], jump: 0.5 },
  { to: [-22.4, -186], use: true },
  { to: [-33, -189.75] },
  { to: [-37.4, -189.75], jump: 0.4 },
  { to: [-53, -189.75] },
  { to: [-60.8, -187], slide: 0.8 },
  { to: [-78.6, -186], jump: 0.5 },
  { to: [-86, -184] },
  { to: [-92, -187] },
  { to: [-92, -190.5], jump: 0.5 },
  { to: [-92, -236] },
  { to: [-92, -252.3], jump: 0.5 },
  { to: [-92, -268.4], use: true },
  { to: [-92, -277.3], jump: 0.5 },
  { to: [-92, -311.3], jump: 0.5 },
  { to: [-92, -349.3], jump: 0.5 },
  { to: [-92, -364.6], use: true },
  { to: [-92, -372], slide: 0.8 },
  { to: [-92, -379] },
  { to: [-93.95, -385] },
  { to: [-93.95, -389.2], jump: 0.4 },
  { to: [-93.95, -406] },
  { to: [-92, -416] },
  { to: [-92, -430.4], jump: 0.5 },
  { to: [-92, -443], slide: 0.8 },
  { to: [-92, -456.6], use: true },
  { to: [-92, -467.3], jump: 0.5 },
  { to: [-92, -483], slide: 0.8 },
  { to: [-92, -499.5], jump: 0.5 },
  { to: [-92, -539] },
];

export interface Run {
  finished: boolean; time: number; respawns: number; step: number;
  pos: { x: number; y: number; z: number }; log: string[];
}

export function runRoute(route: Step[] = ROUTE, opts: { trace?: boolean; sprint?: boolean } = {}): Run {
  const level = buildLevel();
  const world = new CollisionWorld(level.solids);
  const player = new PlayerController(world, level.ziplines);
  const cps = new Checkpoints(level);
  player.respawn(level.start.pos, level.start.yaw);

  const log: string[] = [];
  let i = 0;
  let t = 0;
  let respawns = 0;
  let jumpFor = 0;
  let slideFor = 0;
  let wasZip = false;
  while (t < 150 && i < route.length && respawns === 0) {
    const s = route[i]!;
    const dx = s.to[0] - player.pos.x;
    const dz = s.to[1] - player.pos.z;
    const intent: Intent = idleIntent();
    intent.forward = 1;
    intent.sprint = opts.sprint ?? true;
    if (player.state !== 'wallrun') player.yaw = Math.atan2(-dx, -dz);
    // reached: close to the point, or past it
    const prev = i > 0 ? route[i - 1]!.to : [level.start.pos.x, level.start.pos.z];
    const passed = (player.pos.x - s.to[0]) * (s.to[0] - prev[0]!) + (player.pos.z - s.to[1]) * (s.to[1] - prev[1]!) >= 0;
    if (Math.hypot(dx, dz) < 0.35 || passed) {
      if (s.jump) { jumpFor = s.jump; intent.jumpPressed = true; }
      if (s.slide) { slideFor = s.slide; intent.slidePressed = true; }
      if (s.use) intent.usePressed = true;
      i++;
      if (opts.trace) log.push(`t=${t.toFixed(2)} step ${i} at (${player.pos.x.toFixed(2)}, ${player.pos.y.toFixed(2)}, ${player.pos.z.toFixed(2)}) v=${player.speed.toFixed(1)} ${player.state}`);
    }
    if (jumpFor > 0) { intent.jumpHeld = true; jumpFor -= MOVE.step; }
    if (slideFor > 0) { intent.slideHeld = true; slideFor -= MOVE.step; }
    player.update(intent);
    t += MOVE.step;
    for (const e of player.events) {
      if (opts.trace && e.type !== 'step') log.push(`  t=${t.toFixed(2)} ${e.type} (${player.pos.x.toFixed(2)}, ${player.pos.y.toFixed(2)}, ${player.pos.z.toFixed(2)})`);
    }
    player.events.length = 0;
    wasZip ||= player.state === 'zip';
    if (cps.update(player.pos) && opts.trace) log.push(`  checkpoint ${cps.current.name}`);
    if (inside(player.pos, level.finish.min, level.finish.max)) {
      return { finished: true, time: t, respawns, step: i, pos: { ...player.pos }, log };
    }
    if (cps.fellOff(player.pos)) respawns++;
  }
  return { finished: false, time: t, respawns, step: i, pos: { ...player.pos }, log };
}
