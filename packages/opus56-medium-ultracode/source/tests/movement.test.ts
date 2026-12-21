import { Vector3 } from 'three';
import { Runner, assert } from './runner';
import { FIXED_DT, MOVE } from '../src/config';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { createLevelLayout } from '../src/world/LevelLayout';

const FLOOR: [number, number, number, number, number, number] = [-50, 50, -2, 0, -200, 50];

function sprinting(r: Runner, seconds = 1.6): Runner {
  r.input.forward = 1;
  r.input.sprint = true;
  r.run(seconds);
  return r;
}

export default {
  'sprint reaches top speed quickly and stops cleanly': () => {
    const r = sprinting(Runner.box([FLOOR]), 1.2);
    assert(r.state.horizontalSpeed > MOVE.sprintSpeed - 0.1, `only ${r.state.horizontalSpeed.toFixed(2)} m/s`);
    r.input.forward = 0;
    r.run(0.4);
    assert(r.state.horizontalSpeed === 0, 'did not stop');
  },
  'holding jump goes higher than tapping it': () => {
    const apex = (hold: boolean): number => {
      const r = Runner.box([FLOOR]);
      r.jump();
      r.step();
      r.input.jumpHeld = hold;
      let top = 0;
      r.run(1, () => { top = Math.max(top, r.state.position.y); });
      return top;
    };
    const held = apex(true);
    const tapped = apex(false);
    assert(held > 1.35 && tapped < held * 0.7, `held ${held.toFixed(2)}, tapped ${tapped.toFixed(2)}`);
    return `${held.toFixed(2)} m held, ${tapped.toFixed(2)} m tapped`;
  },
  'coyote time and jump buffering are forgiving': () => {
    const r = sprinting(Runner.box([[-2, 2, -2, 0, -10, 5]]), 0.5);
    r.until((x) => !x.state.grounded, 3);
    r.run(0.08);
    r.jump();
    r.step();
    assert(r.state.velocity.y > 5, 'no coyote jump');
    const b = Runner.box([FLOOR], [], [], new Vector3(0, 0, 0));
    b.jump();
    b.until((x) => x.state.velocity.y < 0 && x.state.position.y < 0.4, 2);
    b.jump();
    b.run(0.2);
    assert(b.log.filter((e) => e.type === 'jump').length === 2, 'buffered jump was lost');
  },
  'nothing tunnels at any speed': () => {
    for (const speed of [10, 40, 200, 1000]) {
      const r = Runner.box([FLOOR, [-5, 5, 0, 5, -10.02, -10]]);
      r.state.velocity.z = -speed;
      r.run(1);
      assert(r.state.position.z > -10, `passed through a 2 cm wall at ${speed} m/s`);
      const d = Runner.box([[-5, 5, -0.02, 0, -5, 5]], [], [], new Vector3(0, 30, 0));
      d.state.grounded = false;
      d.state.velocity.y = -speed;
      d.run(2);
      assert(d.state.position.y > -0.01, `fell through a 2 cm floor at ${speed} m/s`);
    }
  },
  'sliding passes a low duct and stands up after it': () => {
    const r = sprinting(Runner.box([FLOOR, [-5, 5, 1.1, 3, -22, -18]]), 1.4);
    r.until((x) => x.state.position.z < -14.5, 3);
    r.crouch();
    r.run(1);
    r.input.crouchHeld = false;
    r.run(0.6);
    assert(r.state.position.z < -22.5, `stuck at ${r.state.position.z.toFixed(2)}`);
    assert(r.state.height === 1.8, 'did not stand up');
  },
  'stopping under a duct never traps the runner': () => {
    const r = Runner.box([FLOOR, [-5, 5, 1.1, 3, -30, -18]]);
    r.state.position.set(0, 0, -20);
    r.state.height = 0.9;
    r.input.forward = 1;
    r.run(6);
    assert(r.state.position.z < -31, `stuck at ${r.state.position.z.toFixed(2)}`);
  },
  'vault clears a low box and keeps speed, but never a tall one': () => {
    const low = sprinting(Runner.box([FLOOR, [-5, 5, 0, 1, -21, -20]]), 1.4);
    low.until((x) => x.state.position.z < -17.8, 3);
    low.vault();
    low.run(0.7);
    assert(low.has('vault') && low.state.position.z < -21.3, 'did not vault');
    assert(low.state.horizontalSpeed > 8.5, `slowed to ${low.state.horizontalSpeed.toFixed(1)}`);
    const tall = sprinting(Runner.box([FLOOR, [-5, 5, 0, 2.6, -21, -20]]), 1.4);
    tall.until((x) => x.state.position.z < -17.8, 3, (x) => x.vault());
    tall.run(1, (x) => x.vault());
    assert(!tall.has('vault') && tall.state.position.z > -20, 'went through a tall wall');
  },
  'mantle climbs a reachable ledge and refuses a blocked one': () => {
    const r = sprinting(Runner.box([FLOOR, [-5, 5, 0, 2.4, -40, -20]]), 1.4);
    r.until((x) => x.state.position.z < -18.6, 3);
    r.jump();
    r.run(1.4);
    assert(r.has('mantle') && r.state.position.y > 2.3, 'did not climb');
    const blocked = sprinting(Runner.box([FLOOR, [-5, 5, 0, 2.4, -40, -20], [-5, 5, 3, 6, -40, -20]]), 1.4);
    blocked.until((x) => x.state.position.z < -18.6, 3);
    blocked.jump();
    blocked.run(1.4);
    assert(!blocked.has('mantle'), 'climbed into a gap too small to hold the body');
  },
  'wall run works on both sides, is limited, and cannot be chained on one wall': () => {
    for (const side of [-1, 1]) {
      const wall: [number, number, number, number, number, number] = side < 0 ? [-3, -0.6, -20, 30, -300, -8] : [0.6, 3, -20, 30, -300, -8];
      const r = sprinting(Runner.box([[-5, 5, -2, 0, -7.5, 5], wall]), 0.1);
      r.until((x) => x.state.position.z < -7.2, 3);
      r.jump();
      assert(r.until((x) => x.state.mode === 'wallrun', 1), `no wall run on side ${side}`);
      assert(r.state.wallSide === side, 'wrong side reported');
      const from = r.time;
      r.until((x) => x.state.mode !== 'wallrun', 5);
      assert(r.time - from < 1.7, 'ran too long');
      r.run(3, (x) => x.jump());
      assert(r.log.filter((e) => e.type === 'wallStart').length === 1, 'the same wall was reused');
    }
  },
  'two facing walls cannot be climbed forever': () => {
    const r = sprinting(Runner.box([[-5, 5, -2, 0, -7.5, 5], [-3, -1.6, -200, 200, -900, -8], [1.6, 3, -200, 200, -900, -8]]), 0.1);
    r.input.strafe = 0.3;
    r.until((x) => x.state.position.z < -7.2, 3);
    r.jump();
    r.run(12, (x) => { if (x.state.modeTime > 0.3) x.jump(); });
    assert(r.state.position.y < -20, `still up at ${r.state.position.y.toFixed(1)}`);
  },
  'respawn clears all motion': () => {
    const r = sprinting(Runner.box([FLOOR]));
    r.crouch();
    r.run(0.1);
    r.player.respawn(new Vector3(3, 0, 3));
    assert(r.state.velocity.length() === 0 && r.state.height === 1.8 && r.state.mode === 'ground', 'state left over');
  },
  'results do not depend on how steps are grouped into frames': () => {
    // The game feeds whole fixed steps, so any frame rate gives the same path.
    const path = (fps: number): number => {
      const r = Runner.box([FLOOR]);
      r.input.forward = 1;
      r.input.sprint = true;
      let bank = 0;
      let steps = 0;
      while (steps < 360) {
        bank += 1 / fps;
        while (bank >= FIXED_DT && steps < 360) { if (steps === 200) r.jump(); r.step(); bank -= FIXED_DT; steps++; }
      }
      return r.state.position.z;
    };
    assert(path(30) === path(144) && path(60) === path(240), 'paths differ');
  },
  'a jump pressed during a vault, a climb or a slide happens afterwards': () => {
    const vault = sprinting(Runner.box([FLOOR, [-5, 5, 0, 1, -21, -20]]), 1.4);
    vault.until((x) => x.state.position.z < -17.8, 3);
    vault.vault();
    vault.run(0.05);
    vault.jump();
    vault.run(0.8);
    assert(vault.has('vault') && vault.has('jump'), 'lost during a vault');
    const slide = sprinting(Runner.box([FLOOR, [-5, 5, 1.1, 3, -21, -18]]), 1.4);
    slide.until((x) => x.state.position.z < -16, 3);
    slide.crouch();
    slide.until((x) => x.state.position.z < -19.5, 2);
    slide.jump();
    slide.run(0.5);
    assert(slide.has('jump'), 'lost under a duct');
  },
  'climbing keeps speed however late the jump': () => {
    for (const gap of [0.8, 1.4, 2, 2.8]) {
      const r = sprinting(Runner.box([FLOOR, [-5, 5, 0, 2.3, -60, -20]]), 1.2);
      r.until((x) => x.state.position.z < -19.65 + gap, 3);
      r.jump();
      r.until((x) => x.has('mantle'), 1);
      r.until((x) => x.state.mode !== 'mantle', 1);
      assert(r.state.horizontalSpeed > 7, `left at ${r.state.horizontalSpeed.toFixed(1)} m/s from ${gap} m`);
    }
  },
  'vents and posts do not start a wall run': () => {
    const short = sprinting(Runner.box([FLOOR, [0.7, 3, 0, 5, -16, -12.5]]), 0.8);
    short.until((x) => x.state.position.z < -10, 3);
    short.jump();
    short.run(0.8);
    assert(!short.has('wallStart'), 'ran along a vent');
  },
  'creeping against a wall never uses up the safety gap': () => {
    const r = Runner.box([FLOOR, [-5, 5, 0, 5, -3, -2]]);
    for (let i = 0; i < 3000; i++) {
      r.input.forward = i % 7 < 2 ? 1 : 0;
      r.input.strafe = i % 11 < 3 ? 1 : i % 11 < 6 ? -1 : 0;
      r.input.crouchHeld = i % 400 < 200;
      r.step();
    }
    assert(r.state.position.z > -1.65 + 0.0004, `gap is ${(r.state.position.z + 1.65).toExponential(2)}`);
  },
  'random input never breaks the simulation': () => {
    const layout = createLevelLayout();
    const world = new CollisionWorld(layout.solids, layout.ramps);
    let seed = 7;
    const random = (): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (const { spawn, yaw } of layout.checkpoints) {
      for (let round = 0; round < 12; round++) {
        const r = new Runner(world, layout.zipLines, spawn);
        r.input.yaw = yaw;
        r.until((x) => x.state.position.y < -40, 15, (x) => {
          if (random() > 0.04) return;
          x.input.forward = random() < 0.85 ? 1 : -1;
          x.input.strafe = Math.floor(random() * 3) - 1;
          x.input.sprint = random() < 0.8;
          x.input.yaw += (random() - 0.5) * 1.6;
          x.input.jumpHeld = x.input.crouchHeld = false;
          const action = random();
          if (action < 0.35) x.jump();
          else if (action < 0.55) x.crouch();
          else if (action < 0.7) x.vault();
        });
      }
    }
  },
};
