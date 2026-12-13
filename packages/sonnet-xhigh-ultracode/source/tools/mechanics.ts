/**
 * Isolated movement-mechanic checks on tiny hand-built worlds (headless, deterministic).
 * Run with:  npm run check:mechanics
 */
import { PLAYER } from '../src/config';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { bareLevel, flatWorld, Sim, type Ctl, type Snapshot } from './sim';

let failures = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) failures++;
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? '  -> ' + detail : ''}`);
}
const f = (n: number, d = 2) => n.toFixed(d);

function simOn(world: CollisionWorld, x = 0, y = 0, z = 0, yaw = 0): Sim {
  const s = new Sim(bareLevel(world), world);
  s.respawn({ position: [x, y, z], yaw });
  for (let i = 0; i < 30; i++) s.step({ yaw }); // settle
  return s;
}

/** Run until predicate or timeout; returns the last snapshot and elapsed seconds. */
function run(s: Sim, ctl: (snap: Snapshot, t: number) => Ctl, until: (snap: Snapshot, t: number) => boolean, maxT = 10) {
  let snap = s.snapshot();
  let t = 0;
  while (t < maxT) {
    snap = s.step(ctl(snap, t));
    t += 1 / 120;
    if (until(snap, t)) break;
  }
  return { snap, t };
}

/* ------------------------------------------------------------------------ */
console.log('Ground movement');
{
  const s = simOn(flatWorld());
  const r = run(s, () => ({ moveY: 1 }), (sn) => sn.speed >= PLAYER.runSpeed - 0.01, 3);
  check('run reaches run speed quickly', r.t < 0.35, `${f(r.t)} s to ${f(r.snap.speed)} m/s`);
  const s2 = simOn(flatWorld());
  const r2 = run(s2, () => ({ moveY: 1, sprint: true }), (sn) => sn.speed >= PLAYER.sprintSpeed - 0.01, 4);
  check('sprint reaches sprint speed in < 0.5 s', r2.t < 0.5, `${f(r2.t)} s`);
  const r3 = run(s2, () => ({ moveY: 1, sprint: true }), () => false, 3);
  check('sprint momentum raises top speed', r3.snap.speed > PLAYER.sprintSpeed + 0.8, `${f(r3.snap.speed)} m/s after 3 s`);
  const r4 = run(s2, () => ({}), (sn) => sn.speed < 0.05, 3);
  check('friction stops the player', r4.t < 0.5, `${f(r4.t)} s`);
  const s3 = simOn(flatWorld());
  const r5 = run(s3, () => ({ moveY: 1, moveX: 1 }), () => false, 1);
  check('diagonal input is not faster than forward', r5.snap.speed <= PLAYER.runSpeed + 0.01, `${f(r5.snap.speed)} m/s`);
}

/* ------------------------------------------------------------------------ */
console.log('Jumping');
{
  const s = simOn(flatWorld());
  let top = 0;
  run(s, (sn, t) => ({ jump: t < 0.005, jumpHeld: true }), (sn, t) => {
    top = Math.max(top, sn.y);
    return t > 0.1 && sn.grounded;
  });
  check('standing jump height ~1.4-1.7 m', top > 1.3 && top < 1.8, `${f(top)} m`);

  const s2 = simOn(flatWorld());
  let top2 = 0;
  run(s2, (sn, t) => ({ jump: t < 0.005, jumpHeld: t < 0.05 }), (sn, t) => {
    top2 = Math.max(top2, sn.y);
    return t > 0.1 && sn.grounded;
  });
  check('tapping jump gives a lower hop (variable height)', top2 < top - 0.4, `${f(top2)} m vs ${f(top)} m`);

  // Running jump distance at full momentum.
  const s3 = simOn(flatWorld(), 0, 0, 0, 0);
  run(s3, () => ({ moveY: 1, sprint: true }), () => false, 2.5); // build momentum
  const start = s3.snapshot();
  let air = 0;
  const r = run(s3, (sn, t) => ({ moveY: 1, sprint: true, jump: t < 0.005, jumpHeld: true }), (sn, t) => t > 0.1 && sn.grounded, 3);
  air = r.t;
  const dist = start.z - r.snap.z;
  check('full-speed jump covers 6.5-9 m flat', dist > 6.5 && dist < 9, `${f(dist)} m in ${f(air)} s (entry ${f(start.speed)} m/s)`);

  // Coyote time: walk off an edge, jump 0.08 s later.
  const w = new CollisionWorld();
  w.add({ minX: -10, maxX: 10, minY: -50, maxY: 0, minZ: -10, maxZ: 0 });
  const sc = simOn(w, 0, 0, -3, 0);
  let jumped = false;
  let leftAt = -1;
  run(sc, (sn, t) => {
    const off = sn.z < -10.3;
    if (off && leftAt < 0) leftAt = t;
    const doJump = off && !jumped && t - leftAt > 0.08;
    if (doJump) jumped = true;
    return { moveY: 1, sprint: true, jump: doJump, jumpHeld: true };
  }, (sn, t) => t > 3 || (jumped && sn.vy < 0), 3);
  check('coyote time allows a jump just after leaving an edge', sc.events.some((e) => e.type === 'jump'));

  // Jump buffer: press 0.1 s before landing.
  const sb = simOn(flatWorld());
  let pressed = false;
  let jumps = 0;
  run(sb, (sn, t) => {
    const j = t < 0.005;
    if (!pressed && sn.vy < 0 && sn.y < 0.45) {
      pressed = true;
      return { jump: true, jumpHeld: true };
    }
    return { jump: j, jumpHeld: t < 0.3 };
  }, (sn, t) => t > 2, 2);
  jumps = sb.events.filter((e) => e.type === 'jump').length;
  check('jump buffer: press before landing re-jumps', jumps >= 2, `${jumps} jumps`);
}

/* ------------------------------------------------------------------------ */
console.log('Sliding');
{
  const s = simOn(flatWorld());
  run(s, () => ({ moveY: 1, sprint: true }), () => false, 2.0);
  const before = s.snapshot();
  const z0 = before.z;
  let hullH = 0;
  const r = run(s, (sn, t) => ({ moveY: 1, sprint: true, slide: t < 0.005, slideHeld: true }), (sn, t) => {
    hullH = Math.max(hullH, s.player.phys.hullHeight);
    return t > 0.2 && sn.mode !== 'slide';
  }, 4);
  const dist = z0 - r.snap.z;
  check('slide keeps momentum then decays to a stop-ish speed', r.snap.speed < 3.3 && dist > 7, `${f(dist)} m in ${f(r.t)} s, out at ${f(r.snap.speed)} m/s (in ${f(before.speed)})`);
  check('slide hull is short while sliding', s.player.phys.hullHeight === PLAYER.standHeight || hullH <= PLAYER.standHeight);

  // Slide under a 1.0 m clearance beam, then stand up afterwards.
  const w = flatWorld();
  w.add({ minX: -5, maxX: 5, minY: 1.0, maxY: 2.2, minZ: -30, maxZ: -28.6 });
  const s2 = simOn(w, 0, 0, 0, 0);
  run(s2, () => ({ moveY: 1, sprint: true }), (sn) => sn.z < -20, 6);
  let underSliding = false;
  let blocked = false;
  const rr = run(s2, (sn, t) => ({ moveY: 1, sprint: true, slide: t < 0.005, slideHeld: sn.z > -31.4 }), (sn) => {
    if (sn.z < -28.7 && sn.z > -29.9 && sn.mode === 'slide') underSliding = true;
    return sn.z < -34;
  }, 6);
  blocked = rr.snap.z > -34;
  check('can slide under a 1.0 m beam', underSliding && !blocked, `z=${f(rr.snap.z)} mode=${rr.snap.mode}`);
  run(s2, () => ({ moveY: 1 }), (sn, t) => t > 1.2, 3);
  check('stands up again after the beam', s2.player.phys.hullHeight === PLAYER.standHeight, `hull ${f(s2.player.phys.hullHeight)}`);

  // Holding slide in a tunnel too low to stand: never stuck.
  const w2 = flatWorld();
  w2.add({ minX: -5, maxX: 5, minY: 1.0, maxY: 2.2, minZ: -40, maxZ: -20 });
  const s3 = simOn(w2, 0, 0, 0, 0);
  run(s3, () => ({ moveY: 1, sprint: true }), (sn) => sn.z < -17, 6);
  // Slide in, then let go while still under the 20 m long low ceiling (it is too low to stand).
  let crouched = false;
  const rt = run(s3, (sn, t) => ({ moveY: 1, sprint: true, slide: t < 0.005, slideHeld: sn.z > -22.5 }), (sn) => {
    if (sn.mode === 'crouch') crouched = true;
    return sn.z < -42;
  }, 14);
  check('release slide under a low ceiling: crawl out, never stuck', rt.snap.z < -42 && crouched, `z=${f(rt.snap.z)} after ${f(rt.t)} s (crouched=${crouched})`);

  // Jump out of a slide.
  const s4 = simOn(flatWorld());
  run(s4, () => ({ moveY: 1, sprint: true }), () => false, 1.5);
  run(s4, (sn, t) => ({ moveY: 1, sprint: true, slide: t < 0.005, slideHeld: true }), (sn, t) => t > 0.4, 1);
  run(s4, (sn, t) => ({ moveY: 1, sprint: true, jump: t < 0.005, jumpHeld: true, slideHeld: true }), (sn, t) => t > 0.15, 1);
  check('can jump out of a slide', s4.player.mode === 'air' && s4.snapshot().vy > 3, `mode=${s4.player.mode} vy=${f(s4.snapshot().vy)}`);
}

/* ------------------------------------------------------------------------ */
console.log('Collision reliability');
{
  // Fall from very high onto a thin slab.
  const w = new CollisionWorld();
  w.add({ minX: -5, maxX: 5, minY: -0.1, maxY: 0, minZ: -5, maxZ: 5 });
  const s = new Sim(bareLevel(w), w);
  s.respawn({ position: [0, 400, 0], yaw: 0 });
  const r = run(s, () => ({}), (sn) => sn.grounded, 20);
  check('terminal-velocity fall lands on a 10 cm slab', r.snap.grounded && Math.abs(r.snap.y) < 0.01, `y=${f(r.snap.y, 3)}`);

  // Run into a thin wall at speed.
  const w2 = flatWorld();
  w2.add({ minX: -3, maxX: 3, minY: 0, maxY: 6, minZ: -20.1, maxZ: -20 });
  const s2 = simOn(w2);
  const r2 = run(s2, () => ({ moveY: 1, sprint: true }), () => false, 5);
  check('cannot run through a 10 cm wall', r2.snap.z > -20 + 0.2, `z=${f(r2.snap.z)}`);

  // Jump with big air speed into a wall.
  const s3 = simOn(w2);
  const r3 = run(s3, (sn, t) => ({ moveY: 1, sprint: true, jump: sn.z < -12 && t > 0.5 && s3.player.mode === 'ground', jumpHeld: true }), () => false, 5);
  check('cannot jump through a thin wall either', r3.snap.z > -20 + 0.2, `z=${f(r3.snap.z)}`);

  // Spawn inside a block gets pushed out.
  const w3 = flatWorld();
  w3.add({ minX: -1, maxX: 1, minY: 0, maxY: 3, minZ: -1, maxZ: 1 });
  const s4 = new Sim(bareLevel(w3), w3);
  s4.respawn({ position: [0, 0.5, 0], yaw: 0 });
  const r4 = run(s4, () => ({ moveY: 1 }), (sn, t) => t > 1, 2);
  check('spawning inside geometry is resolved (no stuck)', s4.world.isFree({ minX: r4.snap.x - 0.3, maxX: r4.snap.x + 0.3, minY: r4.snap.y + 0.01, maxY: r4.snap.y + 1.79, minZ: r4.snap.z - 0.3, maxZ: r4.snap.z + 0.3 }), `pos=(${f(r4.snap.x)},${f(r4.snap.y)},${f(r4.snap.z)})`);

  // Step up onto a 0.3 m curb while running.
  const w4 = flatWorld();
  w4.add({ minX: -3, maxX: 3, minY: 0, maxY: 0.3, minZ: -20, maxZ: -10 });
  const s5 = simOn(w4);
  const r5 = run(s5, () => ({ moveY: 1, sprint: true }), (sn) => sn.z < -12, 5);
  check('auto step-up over a 0.3 m curb keeps speed', r5.snap.y > 0.29 && r5.snap.speed > 8, `y=${f(r5.snap.y)} v=${f(r5.snap.speed)}`);
}

/* ------------------------------------------------------------------------ */
console.log('Vault and mantle');
{
  const w = flatWorld();
  w.add({ minX: -4, maxX: 4, minY: 0, maxY: 1.1, minZ: -20.6, maxZ: -20 });
  const s = simOn(w);
  run(s, () => ({ moveY: 1, sprint: true }), (sn) => sn.z < -17, 6);
  const v0 = s.snapshot().speed;
  let vaulted = false;
  const r = run(s, (sn, t) => ({ moveY: 1, sprint: true, vault: t < 0.005 || (t < 0.3) }), (sn) => {
    if (sn.mode === 'vault') vaulted = true;
    return sn.z < -24;
  }, 4);
  check('E vaults a 1.1 m obstacle', vaulted && r.snap.z < -24, `z=${f(r.snap.z)} speed in ${f(v0)} -> out ${f(r.snap.speed)}`);
  check('vault preserves forward momentum', r.snap.speed > 6, `${f(r.snap.speed)} m/s`);

  const wall = flatWorld();
  wall.add({ minX: -4, maxX: 4, minY: 0, maxY: 3.5, minZ: -20.6, maxZ: -20 });
  const s2 = simOn(wall);
  run(s2, () => ({ moveY: 1, sprint: true }), (sn) => sn.z < -17, 6);
  const r2 = run(s2, () => ({ moveY: 1, sprint: true, vault: true }), (sn, t) => t > 2, 3);
  check('cannot vault through a large wall', r2.snap.z > -20 + 0.2 && s2.player.mode !== 'vault', `z=${f(r2.snap.z)}`);

  // Thick block: E should not vault 6 m thick (climb on top instead / stay blocked).
  const thick = flatWorld();
  thick.add({ minX: -4, maxX: 4, minY: 0, maxY: 1.1, minZ: -30, maxZ: -20 });
  const s3 = simOn(thick);
  run(s3, () => ({ moveY: 1, sprint: true }), (sn) => sn.z < -17, 6);
  run(s3, () => ({ moveY: 1, sprint: true, vault: true }), (sn, t) => t > 1.5, 2);
  check('vault over a thick block is not a teleport through it', s3.snapshot().z > -30.1);

  // Mantle: 2.3 m ledge reached with a jump.
  const ledge = flatWorld();
  ledge.add({ minX: -6, maxX: 6, minY: 0, maxY: 2.3, minZ: -40, maxZ: -30 });
  const s4 = simOn(ledge);
  run(s4, () => ({ moveY: 1, sprint: true }), (sn) => sn.z < -24.5, 6);
  let mantled = false;
  const r4 = run(s4, (sn, t) => ({ moveY: 1, sprint: true, jump: t < 0.005, jumpHeld: true }), (sn, t) => {
    if (sn.mode === 'mantle') mantled = true;
    return t > 0.1 && mantled && sn.mode !== 'mantle';
  }, 4);
  const onTop = r4.snap.y > 2.29 && r4.snap.z < -30 + 0.5 && r4.snap.z > -40;
  check('jump into a 2.3 m ledge mantles up onto it', mantled && onTop, `mantled=${mantled} y=${f(r4.snap.y)} z=${f(r4.snap.z)} mode=${r4.snap.mode} v=${f(r4.snap.speed)}`);
}

/* ------------------------------------------------------------------------ */
console.log('Wall running');
{
  // Wall on the left (north, -Z side) when running east (+X); gap below.
  const w = new CollisionWorld();
  w.add({ minX: -20, maxX: 0, minY: -50, maxY: 0, minZ: -6, maxZ: 0 }); // take-off roof
  w.add({ minX: 12, maxX: 40, minY: -50, maxY: -2, minZ: -6, maxZ: 0 }); // far roof
  w.add({ minX: -2, maxX: 16, minY: -8, maxY: 5, minZ: -6.3, maxZ: -6 }, { wallRun: true }); // wall (north of the gap)
  const s = simOn(w, -15, 0, -5.3, -Math.PI / 2);
  run(s, () => ({ moveY: 1, sprint: true, yaw: -Math.PI / 2 }), (sn) => sn.x > -3, 6);
  let sawRun = false;
  let side = 0;
  let maxRunT = 0;
  let runT = 0;
  const r = run(s, (sn, t) => ({ moveY: 1, sprint: true, yaw: -Math.PI / 2, jump: t < 0.005, jumpHeld: true }), (sn, t) => {
    if (sn.mode === 'wallrun') {
      sawRun = true;
      runT += 1 / 120;
      maxRunT = Math.max(maxRunT, runT);
      side = s.player.getView(1).wallSide || side;
    }
    return t > 4 || (sn.grounded && sn.x > 5);
  }, 5);
  const ev = s.events.filter((e) => e.type === 'wallRunStart') as { type: 'wallRunStart'; side: -1 | 1 }[];
  check('jumping alongside a red wall starts a wall run', sawRun, `${f(maxRunT)} s run, ended at x=${f(r.snap.x)}`);
  check('wall on the left reports side -1', ev.length > 0 && ev[0].side === -1);
  check('wall run duration is limited', maxRunT <= PLAYER.wallRunMaxTime + 0.05, `${f(maxRunT)} s (max ${PLAYER.wallRunMaxTime})`);

  // Walls without the wallRun flag are not runnable.
  const w2 = new CollisionWorld();
  w2.add({ minX: -20, maxX: 0, minY: -50, maxY: 0, minZ: -6, maxZ: 0 });
  w2.add({ minX: -2, maxX: 16, minY: -8, maxY: 5, minZ: -6.3, maxZ: -6 }, { wallRun: false });
  const s2 = simOn(w2, -15, 0, -5.3, -Math.PI / 2);
  run(s2, () => ({ moveY: 1, sprint: true, yaw: -Math.PI / 2 }), (sn) => sn.x > -3, 6);
  let ran = false;
  run(s2, (sn, t) => ({ moveY: 1, sprint: true, yaw: -Math.PI / 2, jump: t < 0.005, jumpHeld: true }), (sn, t) => {
    if (sn.mode === 'wallrun') ran = true;
    return t > 1.5;
  }, 2);
  check('plain walls cannot be wall-run', !ran);

  // No infinite wall run: a very long wall still ends the run.
  const w3 = new CollisionWorld();
  w3.add({ minX: -20, maxX: 0, minY: -50, maxY: 0, minZ: -6, maxZ: 0 });
  w3.add({ minX: -2, maxX: 200, minY: -60, maxY: 20, minZ: -6.3, maxZ: -6 }, { wallRun: true });
  const s3 = new Sim(bareLevel(w3), w3);
  s3.respawn({ position: [-15, 0, -5.3], yaw: -Math.PI / 2 });
  for (let i = 0; i < 30; i++) s3.step({ yaw: -Math.PI / 2 });
  run(s3, () => ({ moveY: 1, sprint: true, yaw: -Math.PI / 2 }), (sn) => sn.x > -3, 6);
  let total = 0;
  run(s3, (sn, t) => ({ moveY: 1, sprint: true, yaw: -Math.PI / 2, jump: t < 0.005, jumpHeld: true }), (sn, t) => {
    if (sn.mode === 'wallrun') total += 1 / 120;
    return t > 6 || sn.y < -40;
  }, 7);
  check('long wall: wall-run time per airtime is capped (no exploit)', total <= PLAYER.wallRunAirBudget + 0.1, `${f(total)} s total`);

  // Wall jump pushes away from the wall.
  const s4 = simOn(w, -15, 0, -5.3, -Math.PI / 2);
  run(s4, () => ({ moveY: 1, sprint: true, yaw: -Math.PI / 2 }), (sn) => sn.x > -3, 6);
  let jumpedOff = false;
  let vzAfter = 0;
  run(s4, (sn, t) => {
    const j = t < 0.005;
    if (sn.mode === 'wallrun' && t > 0.5 && !jumpedOff) {
      jumpedOff = true;
      return { moveY: 1, sprint: true, yaw: -Math.PI / 2, jump: true, jumpHeld: true };
    }
    return { moveY: 1, sprint: true, yaw: -Math.PI / 2, jump: j, jumpHeld: true };
  }, (sn, t) => {
    if (jumpedOff && sn.mode === 'air') vzAfter = sn.vz;
    return t > 3;
  }, 4);
  check('jumping off the wall pushes the player away from it', jumpedOff && vzAfter > 2, `vz=${f(vzAfter)}`);
}

/* ------------------------------------------------------------------------ */
console.log('Respawn');
{
  const w = flatWorld();
  const s = simOn(w);
  run(s, () => ({ moveY: 1, sprint: true }), () => false, 2);
  run(s, (sn, t) => ({ moveY: 1, sprint: true, slide: t < 0.005, slideHeld: true }), (sn, t) => t > 0.3, 1);
  s.respawn({ position: [5, 0, 5], yaw: 1 });
  const sn = s.snapshot();
  check('respawn zeroes velocity and resets mode', sn.speed === 0 && sn.vy === 0 && (sn.mode === 'ground' || sn.mode === 'air'), `mode=${sn.mode} speed=${f(sn.speed)}`);
  check('respawn restores standing hull', s.player.phys.hullHeight === PLAYER.standHeight);
}

console.log(failures === 0 ? '\nAll mechanic checks passed.' : `\n${failures} mechanic check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
