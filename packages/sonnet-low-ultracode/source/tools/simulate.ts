/**
 * Headless playthrough: a simple bot drives the *real* PlayerPhysics + ParkourSystem against the *real*
 * level data to prove the course is completable with the implemented movement values.
 *
 *   npm run sim            -> run the bot, print events, falls and the finish time
 *   npm run sim -- gaps    -> also print the jump-distance table
 */
import { buildLevelData } from '../src/world/LevelLayout';
import { PlayerPhysics, PlayerInput, TUNING } from '../src/player/PlayerPhysics';
import { ParkourSystem } from '../src/player/ParkourSystem';

const level = buildLevelData();
const world = level.world;
const body = new PlayerPhysics(world);
const parkour = new ParkourSystem(body, world);
const DT = 1 / 120;

// waypoints as [x, f]
const WAYPOINTS: [number, number][] = [
  [0, 60], [0, 94], [0, 118], [4, 140], [0, 147], [1.2, 160], [1.2, 176], [0, 192], [0, 218], [0, 262],
  [4.2, 270], [4.3, 288], [4.3, 312], [0, 322], [0, 346], [0, 352], [-7.3, 362], [-7.5, 380], [-7.5, 394],
  [0, 399], [0, 414], [0, 430], [0, 440], [0, 452], [-2, 470], [2, 492], [-2, 512], [0, 540], [0, 560],
];

let wp = 0;
let t = 0;
let cp = { x: level.spawn.x, y: level.spawn.y, z: level.spawn.z, id: 0 };
body.teleport(cp.x, cp.y, cp.z);
let yaw = 0;
let vaultCd = 0;
let slidePress = false;
let falls = 0;
let finished = false;
const log: string[] = [];
const fAt = () => -body.z;
const stamp = (m: string) => log.push(`${t.toFixed(2).padStart(6)}s f=${fAt().toFixed(1).padStart(6)} y=${body.y.toFixed(2)} v=${body.speed.toFixed(1)} ${m}`);

function respawn(why: string) {
  falls++;
  stamp(`FELL (${why}) -> checkpoint ${cp.id}`);
  body.teleport(cp.x, cp.y, cp.z);
  parkour.reset();
  // advance the waypoint index back to just after the checkpoint
  const f = -cp.z;
  wp = WAYPOINTS.findIndex(([, wf]) => wf > f + 1);
  if (wp < 0) wp = WAYPOINTS.length - 1;
  yaw = 0;
}

let lastProgressF = 0, lastProgressT = 0;
while (t < 300 && !finished) {
  if (fAt() > lastProgressF + 1) { lastProgressF = fAt(); lastProgressT = t; }
  if (t - lastProgressT > 8) { stamp(`STUCK mode=${body.mode} x=${body.x.toFixed(2)} wp=${wp}`); break; }
  // ---- waypoint steering
  while (wp < WAYPOINTS.length - 1 && fAt() > WAYPOINTS[wp][1] - 1.5) wp++;
  const [wx, wf] = WAYPOINTS[wp];
  const dx = wx - body.x, dz = -wf - body.z;
  if (body.mode !== 'wallrun') yaw = Math.atan2(-dx, -dz);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);

  const inp: PlayerInput = {
    moveX: 0, moveZ: 1, yaw, sprint: true,
    jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, vaultPressed: false,
  };
  vaultCd = Math.max(0, vaultCd - DT);

  if (body.mode === 'ground' && body.onGround) {
    // edge jump
    const ax = body.x + fx * 0.32, az = body.z + fz * 0.32;
    if (world.floorAt(ax, az, body.y + 0.4, 1.3, 0) === null) { inp.jumpPressed = true; inp.jumpHeld = true; }
    // low ceiling ahead -> slide
    const sx = body.x + fx * 2.3, sz = body.z + fz * 2.3;
    const ceiling = world.overlaps(sx - 0.3, body.y + 1.0, sz - 0.3, sx + 0.3, body.y + 1.7, sz + 0.3);
    const lowFree = !world.overlaps(sx - 0.3, body.y + 0.1, sz - 0.3, sx + 0.3, body.y + 0.85, sz + 0.3);
    if (ceiling && lowFree && body.speed > TUNING.slideMinSpeed) { inp.slidePressed = true; inp.slideHeld = true; }
    // vaultable block right ahead
    if (vaultCd <= 0) {
      const top = world.floorAt(body.x + fx * 0.95, body.z + fz * 0.95, body.y + 1.35, 1.55, 0.1);
      if (top !== null && top - body.y >= 0.5) { inp.vaultPressed = true; vaultCd = 0.6; }
    }
  }
  if (body.mode === 'slide') {
    // keep sliding while a low ceiling is above or close ahead
    let hold = !body.canStand();
    for (let d = 0.5; d <= 2.6 && !hold; d += 0.5) {
      const hx = body.x + fx * d, hz = body.z + fz * d;
      if (world.overlaps(hx - 0.3, body.y + 1.0, hz - 0.3, hx + 0.3, body.y + 1.7, hz + 0.3)) hold = true;
    }
    inp.slideHeld = hold;
  }
  if (body.mode === 'air' && body.vy > 0) inp.jumpHeld = true;
  void slidePress;

  body.events.length = 0;
  if (!parkour.update(DT, inp)) body.step(DT, inp);
  for (const e of body.events) {
    if (e.type !== 'land' || e.impact > 8) stamp(e.type + (e.type === 'land' ? ` impact=${e.impact.toFixed(1)}` : ''));
  }
  t += DT;

  // ---- checkpoints / finish / death
  for (const c of level.checkpoints) {
    if (c.id > cp.id && body.x > c.min[0] && body.x < c.max[0] && body.z > c.min[2] && body.z < c.max[2] &&
        body.y > c.min[1] - 0.5 && body.y < c.max[1]) {
      cp = { x: c.x, y: c.y, z: c.z, id: c.id };
      stamp(`checkpoint ${c.id}`);
    }
  }
  const F = level.finish;
  if (body.x > F.min[0] && body.x < F.max[0] && body.z > F.min[2] && body.z < F.max[2] && body.y < F.max[1] && body.y > F.min[1] - 1) {
    finished = true;
    stamp('FINISH');
  }
  if (body.y < cp.y - 12 || body.y < level.killY) respawn(`mode=${body.mode}`);
  if (falls > 12) break;
}

console.log(log.join('\n'));
console.log(`\nResult: ${finished ? 'COMPLETED' : 'NOT COMPLETED'} in ${t.toFixed(1)} s with ${falls} falls`);
process.exit(finished ? 0 : 1);
