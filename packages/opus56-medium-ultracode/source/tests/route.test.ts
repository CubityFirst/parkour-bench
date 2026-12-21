import { Vector3 } from 'three';
import { Runner, assert } from './runner';
import { Checkpoints } from '../src/world/Checkpoints';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { createLevelLayout } from '../src/world/LevelLayout';

type Action = 'jump' | 'slide' | 'vault' | 'tap';
/** Run to (x, z); on arrival do something. Tolerances are along the travel line. */
interface Waypoint { x: number; z: number; then?: Action; }

/** Lines a careful player would take. */
export const ROUTE: Waypoint[] = [
  { x: 0, z: 10, then: 'vault' },
  { x: 0, z: -2.5, then: 'slide' },
  { x: 0, z: -21.4, then: 'jump' },
  { x: 0.8, z: -45, then: 'jump' },
  { x: 1.5, z: -69.4, then: 'jump' },
  { x: 1.8, z: -90 },
  { x: 1.8, z: -107 },
  { x: 2, z: -120 },
  { x: 2, z: -126.3, then: 'jump' },
  { x: 4, z: -145 },
  { x: 14.6, z: -147, then: 'jump' },
  { x: 24.6, z: -147, then: 'slide' },
  { x: 37.6, z: -145.5, then: 'slide' },
  { x: 51.4, z: -145.9, then: 'slide' },
  { x: 66, z: -145.6 },
  { x: 73.5, z: -145.8, then: 'jump' },
  { x: 89.4, z: -145.8, then: 'jump' },
  { x: 100, z: -143 },
  { x: 106.6, z: -150 },
  { x: 106.6, z: -159.4, then: 'jump' },
  { x: 107, z: -171.4, then: 'vault' },
  { x: 108.4, z: -181 },
  { x: 108.6, z: -186.5, then: 'jump' },
  { x: 108.6, z: -199, then: 'jump' },
  { x: 104, z: -214.6, then: 'jump' },
  { x: 106.4, z: -224.8, then: 'slide' },
  { x: 107, z: -237.8, then: 'jump' },
  { x: 107, z: -240.8, then: 'jump' },
  { x: 98, z: -325 },
  { x: 98, z: -341.4, then: 'jump' },
  { x: 97.4, z: -354.5, then: 'vault' },
  { x: 97, z: -365.4, then: 'jump' },
  { x: 97, z: -384 },
  { x: 97, z: -391.3, then: 'jump' },
  { x: 97, z: -410.8, then: 'slide' },
  { x: 97, z: -427.4, then: 'jump' },
  { x: 97, z: -470 },
];

export function runRoute(options: { early?: number; trace?: boolean } = {}): { time: number; splits: number[] } {
  const layout = createLevelLayout();
  const world = new CollisionWorld(layout.solids, layout.ramps);
  const progress = new Checkpoints(layout);
  const r = new Runner(world, layout.zipLines, layout.start.position);
  const splits: number[] = [];
  r.input.forward = 1;
  r.input.sprint = true;
  let index = 0;
  let crouchUntil = 0;
  let previous = { x: layout.start.position.x, z: layout.start.position.z };

  while (r.time < 200) {
    const { position } = r.state;
    const target = ROUTE[Math.min(index, ROUTE.length - 1)];
    const legX = target.x - previous.x;
    const legZ = target.z - previous.z;
    const length = Math.hypot(legX, legZ) || 1;
    const left = ((target.x - position.x) * legX + (target.z - position.z) * legZ) / length;
    // `early` moves every action back along the line, like a nervous player.
    if (left <= (target.then ? options.early ?? 0 : 0) && index < ROUTE.length) {
      if (options.trace) console.log(r.time.toFixed(2), index, target.then ?? 'pass', r.state.mode, position.toArray().map((v) => v.toFixed(1)).join(' '), 'v', r.state.horizontalSpeed.toFixed(1));
      if (target.then === 'jump') r.jump();
      if (target.then === 'vault') r.vault();
      if (target.then === 'slide') { r.crouch(); crouchUntil = r.time + 0.95; }
      previous = target;
      index++;
      continue;
    }
    if (r.state.mode === 'air' && r.state.velocity.y < 0) r.input.jumpHeld = false;
    if (r.time > crouchUntil) r.input.crouchHeld = false;

    // Look a little ahead along the leg, turning no faster than a mouse would.
    const wanted = Math.atan2(-(target.x - position.x), -(target.z - position.z));
    let turn = wanted - r.input.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (left > 0.6) r.input.yaw += Math.max(-0.05, Math.min(0.05, turn));

    r.step();
    if (progress.update(position)) splits.push(r.time);
    if (progress.hasFinished(position)) return { time: r.time, splits };
    if (progress.hasFallen(position)) {
      throw new Error(`fell after waypoint ${index} (${ROUTE[Math.max(0, index - 1)].then ?? 'pass'}) near ${position.x.toFixed(1)}, ${position.z.toFixed(1)}`);
    }
  }
  const p = r.state.position;
  throw new Error(`timed out on waypoint ${index} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} (${r.state.mode})`);
}

/** Starts anywhere on the course, sprinting along `yaw`. */
function sprinterAt(x: number, y: number, z: number, yaw: number): Runner {
  const layout = createLevelLayout();
  const r = new Runner(new CollisionWorld(layout.solids, layout.ramps), layout.zipLines, new Vector3(x, y, z));
  r.input.forward = 1;
  r.input.sprint = true;
  r.input.yaw = yaw;
  return r;
}

const EAST = -Math.PI / 2;
const DEGREE = Math.PI / 180;

export default {
  'the whole course can be finished without falling': () => {
    const { time, splits } = runRoute({ trace: !!process.env.TRACE });
    assert(splits.length === 6, `expected 6 checkpoints, got ${splits.length}`);
    return `${time.toFixed(1)} s`;
  },
  'every jump still works when taken well before the edge': () => {
    for (const early of [0.3, 0.6, 0.9, 1.2, 1.5]) runRoute({ early });
  },
  'the wall-run gap is too wide to simply jump': () => {
    const layout = createLevelLayout();
    const solids = layout.solids.filter((solid) => solid.kind !== 'wallrun');
    const r = new Runner(new CollisionWorld(solids, layout.ramps), [], layout.checkpoints[2].spawn);
    r.input.forward = 1;
    r.input.sprint = true;
    r.input.yaw = layout.checkpoints[2].yaw;
    r.until((x) => x.state.position.x > 74.1, 5);
    r.jump();
    r.run(2);
    assert(r.state.position.y < -5, 'crossed without the wall');
  },
  'every checkpoint puts the runner on clear, solid ground': () => {
    const layout = createLevelLayout();
    const world = new CollisionWorld(layout.solids, layout.ramps);
    for (const checkpoint of layout.checkpoints) {
      const r = new Runner(world, layout.zipLines, checkpoint.spawn);
      r.run(0.5);
      assert(r.state.grounded && r.state.position.distanceTo(checkpoint.spawn) < 0.05, `${checkpoint.name} spawn is bad`);
    }
  },
  'the red wall catches imperfect lines': () => {
    const missed: string[] = [];
    for (const z of [-146.2, -145.9, -145.6, -145.2, -144.8]) {
      for (const turn of [-4, 0, 4, 10]) {
        for (const jumpAt of [72.6, 73.4, 74.1]) {
          const r = sprinterAt(62, 2.3, z, EAST);
          r.until((x) => x.state.position.x > jumpAt, 4);
          r.input.yaw += turn * DEGREE;
          r.jump();
          if (!r.until((x) => x.state.position.x > 92 && x.state.grounded, 4)) missed.push(`z ${z} turn ${turn} jump ${jumpAt}`);
        }
      }
    }
    assert(missed.length === 0, `${missed.length} of 60 fell: ${missed.slice(0, 8).join('; ')}`);
  },
  'the second wall run and the leap across are fair': () => {
    const missed: string[] = [];
    for (const x of [107.8, 108.2, 108.6, 109]) {
      for (const look of [10, 20, 35, 50]) {
        for (const wait of [0.6, 0.9, 1.1]) {
          const r = sprinterAt(x, 0.4, -178, 0);
          r.until((s) => s.state.position.z < -186.4, 3);
          r.jump();
          const caught = r.until((s) => s.state.mode === 'wallrun', 1.2);
          r.run(wait);
          r.input.yaw = look * DEGREE;
          r.jump();
          r.until((s) => s.state.mode === 'wallrun' && s.state.wallSide === -1, 1.5);
          r.input.yaw = 0;
          // Leap off again before the grip runs out.
          r.until((s) => s.state.mode !== 'wallrun' || s.state.modeTime > 1.1, 2);
          if (r.state.position.z > -214) r.jump();
          if (!caught || !r.until((s) => s.state.position.z < -217.5 && s.state.grounded, 4)) missed.push(`x ${x} look ${look} wait ${wait}`);
        }
      }
    }
    assert(missed.length === 0, `${missed.length} of 48 fell: ${missed.slice(0, 8).join('; ')}`);
  },
  'the cable can be caught anywhere between the gantry legs': () => {
    for (let x = 105.65; x <= 108.4; x += 0.25) {
      for (const jumpAt of [-240.5, -243, -245]) {
        const r = sprinterAt(x, 1.5, -240, 0);
        r.until((s) => s.state.position.z < jumpAt, 2);
        r.jump();
        assert(r.until((s) => s.state.mode === 'zip', 1.5), `missed from x ${x.toFixed(2)}, jump at ${jumpAt}`);
        assert(r.until((s) => s.state.grounded, 8) && r.state.position.y > -13.1, 'did not land on the roof');
      }
    }
  },
};
