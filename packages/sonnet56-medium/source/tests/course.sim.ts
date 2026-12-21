/**
 * Headless proof that the course can be finished: a scripted runner drives the real
 * controller and physics at the fixed timestep. No browser or input devices involved.
 */
import { buildLevel } from '../src/world/Level';
import { Checkpoints, inside } from '../src/world/Checkpoints';
import { PlayerController, type InputState } from '../src/player/PlayerController';

const DT = 1 / 120;
type Action = 'jump' | 'slide' | 'vault' | 'walljump';
/** Waypoints: steer toward (x,z); `do` fires once when the waypoint is reached. */
interface Way { x: number; z: number; do?: Action; hold?: number }

const route: Way[] = [
  { x: 0, z: -14.6, do: 'jump' },
  { x: 0, z: -26.5, do: 'slide', hold: 0.8 },
  { x: 0, z: -47.5, do: 'jump' },
  { x: 0, z: -69.4, do: 'jump' },
  { x: 0, z: -89.4, do: 'jump' },
  { x: 1, z: -109.4, do: 'jump' },
  { x: 0, z: -127, do: 'slide', hold: 1 },
  { x: 0, z: -140.5, do: 'slide', hold: 1 },
  { x: 0, z: -156, do: 'slide', hold: 1.3 },
  { x: 0, z: -176 },
  { x: 0, z: -188 },
  { x: 2.3, z: -200 },
  { x: 2.7, z: -205, do: 'jump' },
  { x: 3.1, z: -218.5, do: 'walljump' },
  { x: 1, z: -228 },
  { x: 2, z: -237 },
  { x: 10, z: -239.5 },
  { x: 11.7, z: -239.5 },
  { x: 18.6, z: -240, do: 'vault' },
  { x: 26, z: -241.6 },
  { x: 31, z: -242.4, do: 'jump' },
  { x: 43.5, z: -242.6, do: 'walljump' },
  { x: 53, z: -239, do: 'slide', hold: 0.9 },
  { x: 64, z: -239, do: 'vault' },
  { x: 73, z: -240 },
  { x: 76, z: -245.6, do: 'jump' },
  { x: 76, z: -262 },
  { x: 76, z: -280 },
  { x: 76, z: -298 },
  { x: 76, z: -346 },
  { x: 76, z: -357.4, do: 'jump' },
  { x: 76, z: -375.2, do: 'vault' },
  { x: 76, z: -386, do: 'slide', hold: 0.9 },
  { x: 76, z: -399.4, do: 'jump' },
  { x: 76, z: -416.2, do: 'jump' },
  { x: 73.6, z: -426 },
  { x: 73.3, z: -429, do: 'jump' },
  { x: 72.95, z: -441.5, do: 'walljump' },
  { x: 76, z: -452 },
  { x: 76, z: -461.3, do: 'vault' },
  { x: 76, z: -477.2, do: 'jump' },
  { x: 76, z: -510 },
];

const level = buildLevel();
const player = new PlayerController(level);
const checkpoints = new Checkpoints(level.checkpoints);
const start = checkpoints.current;
player.reset(start.spawn.x, start.spawn.y, start.spawn.z);

// The gap at the gap strip before the first eastward roof needs one more hop.
const extraJumps = [{ axis: 'x' as const, at: 7.5, done: false }];

let t = 0, i = 0, slideUntil = 0, jumpUntil = 0;
const log = process.env.TRACE === '1';
while (t < 150) {
  const p = player.body.pos;
  const way = route[i];
  const dx = way.x - p.x, dz = way.z - p.z;
  const dist = Math.hypot(dx, dz);
  const input: InputState = {
    forward: 1, right: 0, sprint: true, jumpHeld: false, jumpPressed: false,
    crouchHeld: false, crouchPressed: false, actionPressed: false,
    yaw: Math.atan2(-dx, -dz),
  };
  const next = route[i - 1];
  const vx = player.body.vel.x, vz = player.body.vel.z;
  // Reached, or passed it along the direction of travel.
  const passed = dist < 0.7 || (dist < 5 && dx * vx + dz * vz < 0) ||
    (next !== undefined && (way.x - next.x) * dx + (way.z - next.z) * dz < 0);
  if (passed) {
    if (way.do === 'jump' || way.do === 'walljump') { input.jumpPressed = true; jumpUntil = t + 0.5; }
    if (way.do === 'slide') { input.crouchPressed = true; slideUntil = t + way.hold!; }
    if (way.do === 'vault') input.actionPressed = true;
    if (i < route.length - 1) i++;
  }
  for (const j of extraJumps) {
    if (!j.done && p.x > j.at && p.x < 9 && p.z < -232) { input.jumpPressed = true; jumpUntil = t + 0.5; j.done = true; }
  }
  input.jumpHeld = t < jumpUntil;
  input.crouchHeld = t < slideUntil;

  player.update(input, DT);
  t += DT;
  if (log) for (const e of player.events) console.log(t.toFixed(2), e.type, p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1));
  player.events.length = 0;
  const c = checkpoints.update(player.body.pos, player.body.grounded);
  if (c) console.log(`checkpoint ${c.name} at ${t.toFixed(1)}s`);

  if (player.body.pos.y < level.killY) {
    console.error(`FAIL: fell near x=${p.x.toFixed(1)} z=${p.z.toFixed(1)} (waypoint ${i}) at ${t.toFixed(1)}s`);
    process.exit(1);
  }
  if (inside(level.finish, player.body.pos) && player.body.grounded) {
    console.log(`PASS: finished in ${t.toFixed(2)}s, ${checkpoints.index + 1}/${level.checkpoints.length} checkpoints`);
    process.exit(0);
  }
}
const p = player.body.pos;
console.error(`FAIL: timed out at x=${p.x.toFixed(1)} y=${p.y.toFixed(1)} z=${p.z.toFixed(1)} waypoint ${i}`);
process.exit(1);
