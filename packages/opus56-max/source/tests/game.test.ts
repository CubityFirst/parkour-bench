import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { FixedStep } from '../src/core/FixedStep.ts';
import { formatDelta, formatTime, parseBestRun, RunState } from '../src/game/GameState.ts';
import { HintGuide } from '../src/game/HintGuide.ts';
import { EYE, FirstPersonCamera } from '../src/player/FirstPersonCamera.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { TICK } from '../src/player/tuning.ts';
import { Checkpoints } from '../src/world/Checkpoints.ts';
import { buildLevel, fallLimit, type CheckpointSpec } from '../src/world/Level.ts';
import { Bot, Driver } from './bot.ts';

describe('the clock', () => {
  it('is written with minutes, seconds and hundredths', () => {
    assert.equal(formatTime(0), '0:00.00');
    assert.equal(formatTime(7.049), '0:07.04');
    assert.equal(formatTime(59.999), '0:59.99');
    assert.equal(formatTime(72.345), '1:12.34');
    assert.equal(formatTime(605.1), '10:05.10');
  });

  it('compares splits with the best run', () => {
    assert.equal(formatDelta(-0.424), '\u22120.42');
    assert.equal(formatDelta(1.066), '+1.07');
    assert.equal(formatDelta(-0.001), '+0.00');
    const run = new RunState();
    run.time = 12.5;
    assert.equal(run.recordSplit(1, null), null);
    assert.equal(run.recordSplit(1, { time: 70, splits: [5, 13] }), -0.5);
    assert.equal(run.recordSplit(2, { time: 70, splits: [5, 13] }), null);
  });

  it('ignores damaged records in storage', () => {
    for (const broken of [null, 4, 'x', {}, { time: 'fast' }, { time: -3 }, { time: NaN }]) {
      assert.equal(parseBestRun(broken), null);
    }
    assert.deepEqual(parseBestRun({ time: 61.2, splits: [5.7] }), { time: 61.2, splits: [5.7] });
    assert.deepEqual(parseBestRun({ time: 61.2 }), { time: 61.2, splits: [] });
  });
});

describe('frame rate', () => {
  /** Plays the first twelve seconds with frames of the given lengths. */
  function play(frames: (i: number) => number): { at: Vector3; ticks: number } {
    const level = buildLevel();
    const { spawn, yaw } = level.spawn;
    const player = new PlayerController(level.kit.collision, level.kit.ziplines);
    player.respawn(spawn);
    const driver = new Driver({ x: spawn.x, z: spawn.z, yaw });
    const steps = new FixedStep(TICK);
    let ticks = 0;
    for (let i = 0; ticks < 1440; i++) {
      steps.advance(frames(i), () => {
        if (ticks >= 1440) return;
        ticks++;
        player.update(TICK, driver.steer(player.body.position));
      });
    }
    return { at: player.body.position, ticks };
  }

  it('makes no difference to where the player ends up', () => {
    const smooth = play(() => 1 / 60);
    assert.ok(smooth.at.z < -80);
    for (const frames of [() => 1 / 30, () => 1 / 144, () => 1 / 240, (i: number) => [0.004, 0.031, 0.016, 0.09][i % 4] as number]) {
      const other = play(frames);
      assert.ok(other.at.distanceTo(smooth.at) < 1e-9, `${other.at.toArray()} instead of ${smooth.at.toArray()}`);
    }
  });

  it('is evened out by blending between ticks', () => {
    const steps = new FixedStep(0.01);
    let ticks = 0;
    assert.ok(Math.abs(steps.advance(0.025, () => ticks++) - 0.5) < 1e-9);
    assert.equal(ticks, 2);
    steps.reset();
    assert.ok(Math.abs(steps.advance(0.004, () => ticks++) - 0.4) < 1e-9);
    assert.equal(ticks, 2);
  });
});

describe('the camera', () => {
  const DEGREE = Math.PI / 180;

  /** Films the whole route and notes how much the picture moves by itself. */
  function film(reducedMotion: boolean): { wallTilt: number; otherTilt: number; zoom: number; streaks: number; bob: number } {
    const bot = new Bot(buildLevel());
    const eyes = new FirstPersonCamera(bot.player);
    eyes.reducedMotion = reducedMotion;
    const lens = new PerspectiveCamera(66, 16 / 9);
    const seen = { wallTilt: 0, otherTilt: 0, zoom: 0, streaks: 0, bob: 0 };
    let narrowest = Infinity;
    bot.run({
      onTick: ({ player, driver }) => {
        eyes.yaw = driver.yaw;
        eyes.update(TICK);
        eyes.apply(lens, 1);
        const tilt = Math.abs(lens.rotation.z) / DEGREE;
        // Leaning away from the wall, so against the side it is on.
        if (player.state === 'wallrun') seen.wallTilt = Math.max(seen.wallTilt, (lens.rotation.z * player.wallSide) / DEGREE);
        else if (player.state === 'ground') seen.otherTilt = Math.max(seen.otherTilt, tilt);
        narrowest = Math.min(narrowest, lens.fov);
        seen.zoom = Math.max(seen.zoom, lens.fov - narrowest);
        seen.streaks = Math.max(seen.streaks, eyes.streaks);
        seen.bob = Math.max(seen.bob, Math.hypot(lens.position.x - eyes.eye.x, lens.position.z - eyes.eye.z));
        assert.ok(lens.position.toArray().every(Number.isFinite));
        assert.ok(lens.position.y > player.body.position.y + 0.3, 'the eyes sank into the floor');
      },
    });
    return seen;
  }

  it('leans away from walls, sways with the steps and widens with speed', () => {
    const { wallTilt, otherTilt, zoom, streaks, bob } = film(false);
    assert.ok(wallTilt > 6 && wallTilt < 14, `tilts ${wallTilt.toFixed(1)} degrees on a wall`);
    assert.ok(otherTilt < 12, `tilts ${otherTilt.toFixed(1)} degrees on foot`);
    assert.ok(zoom > 8 && zoom < 22, `widens by ${zoom.toFixed(1)} degrees`);
    assert.ok(bob > 0.005 && bob < 0.04, `sways ${bob.toFixed(3)} m`);
    assert.ok(streaks > 0.02);
  });

  it('stays calm when camera motion is reduced', () => {
    const { wallTilt, otherTilt, zoom, streaks, bob } = film(true);
    assert.ok(wallTilt > 0.3 && wallTilt < 2, `tilts ${wallTilt.toFixed(1)} degrees on a wall`);
    assert.ok(otherTilt < 1.5, `tilts ${otherTilt.toFixed(1)} degrees on foot`);
    assert.ok(zoom < 3, `widens by ${zoom.toFixed(1)} degrees`);
    assert.equal(streaks, 0);
    assert.equal(bob, 0);
  });

  it('dips after a landing and comes back up', () => {
    const player = new PlayerController(buildLevel().kit.collision, []);
    player.respawn(new Vector3(0, 0, -1.6));
    const dips = [false, true].map((reducedMotion) => {
      const eyes = new FirstPersonCamera(player);
      eyes.reducedMotion = reducedMotion;
      const lens = new PerspectiveCamera();
      let lowest: number = EYE.stand;
      eyes.react('land', 1);
      for (let i = 0; i < 180; i++) {
        eyes.update(TICK);
        eyes.apply(lens, 1);
        lowest = Math.min(lowest, lens.position.y);
      }
      assert.ok(Math.abs(lens.position.y - EYE.stand) < 0.01, 'back to standing height');
      return EYE.stand - lowest;
    }) as [number, number];
    assert.ok(dips[0] > 0.05 && dips[0] < 0.4, `dips ${dips[0].toFixed(3)} m`);
    assert.ok(dips[1] < dips[0] * 0.4, `dips ${dips[1].toFixed(3)} m when reduced`);
  });
});

describe('checkpoints', () => {
  const level = buildLevel();
  const middle = ({ area, floor }: CheckpointSpec): Vector3 => new Vector3((area[0] + area[1]) / 2, floor, (area[2] + area[3]) / 2);

  it('count once, only on foot, and never backwards', () => {
    const checkpoints = new Checkpoints(level);
    const [first, second, third] = level.checkpoints as [CheckpointSpec, CheckpointSpec, CheckpointSpec];
    assert.equal(checkpoints.respawnPoint, level.spawn);
    assert.equal(checkpoints.update(middle(first), false), null);
    assert.equal(checkpoints.update(middle(first), true), first);
    assert.equal(checkpoints.update(middle(first), true), null);
    assert.equal(checkpoints.update(middle(third), true), third);
    assert.equal(checkpoints.update(middle(second), true), null);
    assert.equal(checkpoints.respawnPoint, third);
    checkpoints.reset();
    assert.equal(checkpoints.respawnPoint, level.spawn);
  });

  it('put the player on solid ground with room to stand, facing the route', () => {
    for (const { spawn, yaw, name, floor } of [level.spawn, ...level.checkpoints]) {
      const player = new PlayerController(level.kit.collision, level.kit.ziplines);
      player.respawn(spawn);
      const driver = new Driver({ x: spawn.x, z: spawn.z, yaw });
      driver.input.forward = 0;
      for (let i = 0; i < 60; i++) player.update(TICK, driver.input);
      assert.equal(player.body.position.y, floor, name);
      assert.ok(player.body.position.distanceTo(spawn) < 1e-6, name);
      assert.ok(player.body.hasRoomFor(1.8), name);
      const ahead = { x: spawn.x - Math.sin(yaw) * 5, z: spawn.z - Math.cos(yaw) * 5 };
      assert.ok(level.kit.collision.isClear(ahead.x, ahead.z, 0.4, floor + 0.55, floor + 1.8), `${name}: something is in the way`);
    }
  });

  it('have a fall limit below every roof of the route', () => {
    for (const { x, y, z } of level.route) assert.ok(fallLimit(level, x, z) < y - 5);
  });
});

describe('hints', () => {
  it('disappear for good once the move has been made', () => {
    const jump = { area: [-1, 1, -1, 1], keys: ['Space'], text: '', goal: 'jump' } as const;
    const guide = new HintGuide([jump]);
    guide.update(new Vector3(0, 0, 0));
    assert.equal(guide.current, jump);
    guide.note('slide');
    assert.equal(guide.current, jump);
    guide.note('jump');
    guide.update(new Vector3(0, 0, 0));
    assert.equal(guide.current, null);
  });

  it('are gone outside their area', () => {
    const guide = new HintGuide([{ area: [-1, 1, -1, 1], keys: [], text: '', goal: 'jump' }]);
    guide.update(new Vector3(5, 0, 0));
    assert.equal(guide.current, null);
  });
});
