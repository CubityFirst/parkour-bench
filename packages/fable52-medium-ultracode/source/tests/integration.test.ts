/**
 * Integration: the real level's collision world + the real player controller + the game's
 * pure state machine, simulated headlessly (no DOM, no WebGL) at the game's fixed step.
 */
import { describe, expect, it } from 'vitest';
import type { InputState, Vec3Tuple } from '../src/core/types';
import { GameState, menuCameraPose, type CameraPose } from '../src/game/GameState';
import { createInputState } from '../src/input/Input';
import { MovementConfig as M } from '../src/player/MovementConfig';
import { PlayerController } from '../src/player/PlayerController';
import { Checkpoints } from '../src/world/Checkpoints';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { createLevelData } from '../src/world/LevelData';

const DT = 1 / 120;
const data = createLevelData();
const world = new CollisionWorld(data.boxes);

function spawnPlayer(position: Vec3Tuple, yaw: number): PlayerController {
  const player = new PlayerController(world);
  player.respawn(position, yaw);
  return player;
}

function simulate(
  player: PlayerController,
  seconds: number,
  input: InputState,
  perStep?: (step: number) => void,
): void {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    perStep?.(i);
    player.step(DT, input);
    expect(player.snapshot.position.y, 'never drops below the kill plane').toBeGreaterThan(data.killY);
  }
}

const respawnPoints: Array<{ label: string; position: Vec3Tuple; yaw: number }> = [
  { label: 'spawn', position: data.spawn.position, yaw: data.spawn.yaw },
  ...data.checkpoints.map((cp) => ({ label: `checkpoint ${cp.id}`, position: cp.position, yaw: cp.yaw })),
];

describe('standing still on the level', () => {
  it('has a spawn and at least five checkpoints', () => {
    expect(respawnPoints.length).toBeGreaterThanOrEqual(6);
  });

  for (const point of respawnPoints) {
    it(`${point.label}: rests on its roof for 3 s with no input`, () => {
      const player = spawnPlayer(point.position, point.yaw);
      simulate(player, 3, createInputState());
      const s = player.snapshot;
      expect(s.onGround).toBe(true);
      expect(s.state).toBe('ground');
      expect(Math.abs(s.position.x - point.position[0])).toBeLessThan(0.01);
      expect(Math.abs(s.position.z - point.position[2])).toBeLessThan(0.01);
      expect(Math.abs(s.position.y - point.position[1])).toBeLessThan(0.01);
      expect(s.speed).toBeLessThan(0.01);
      expect(s.height).toBeCloseTo(M.standHeight, 6);
      expect(s.eyeHeight).toBeCloseTo(M.standEye, 3);
      expect(s.yaw).toBe(point.yaw);
    });

    it(`${point.label}: the respawn body fits and can step off in its facing direction`, () => {
      const [x, y, z] = point.position;
      expect(world.isBodyFree(x, y + 1e-3, z, M.radius, M.standHeight)).toBe(true);
      const player = spawnPlayer(point.position, point.yaw);
      const input = createInputState();
      input.moveZ = 1;
      simulate(player, 0.5, input);
      const s = player.snapshot;
      const along = (s.position.x - x) * -Math.sin(point.yaw) + (s.position.z - z) * -Math.cos(point.yaw);
      expect(along, 'walks forward along the respawn yaw').toBeGreaterThan(1.5);
    });
  }

  it('every checkpoint respawn point lies inside its own trigger and activates it', () => {
    data.checkpoints.forEach((cp, index) => {
      const checkpoints = new Checkpoints(data);
      const player = spawnPlayer(cp.position, cp.yaw);
      simulate(player, 0.25, createInputState());
      const reached = checkpoints.update(player.snapshot.position);
      expect(reached?.id, `checkpoint ${cp.id}`).toBe(cp.id);
      expect(checkpoints.currentIndex).toBe(index);
      expect(checkpoints.respawn.position).toEqual(cp.position);
    });
  });
});

describe('sprinting from the spawn', () => {
  const forwardX = -Math.sin(data.spawn.yaw);
  const forwardZ = -Math.cos(data.spawn.yaw);
  const rightX = Math.cos(data.spawn.yaw);
  const rightZ = -Math.sin(data.spawn.yaw);

  // Distance from the spawn to the near face of the low tutorial wall (yaw 0 runs toward -Z).
  const vaultWall = data.boxes.find((box) => box.id === 'vault:A')!;
  const wallDistance = data.spawn.position[2] - (vaultWall.center[2] + vaultWall.size[2] / 2);

  function travelled(player: PlayerController): { along: number; across: number } {
    const dx = player.snapshot.position.x - data.spawn.position[0];
    const dz = player.snapshot.position.z - data.spawn.position[2];
    return { along: dx * forwardX + dz * forwardZ, across: dx * rightX + dz * rightZ };
  }

  it('covers 15+ m in 2 s along the spawn yaw (vaulting the tutorial wall with E)', () => {
    const player = spawnPlayer(data.spawn.position, data.spawn.yaw);
    const input = createInputState();
    input.moveZ = 1;
    input.sprint = true;
    let vaults = 0;
    player.on('vault', () => vaults++);
    let lowest = Infinity;
    let pressed = false;
    simulate(player, 2, input, () => {
      // One E press about a metre before the low wall that crosses the tutorial roof.
      input.interactPressed = false;
      if (!pressed && travelled(player).along > wallDistance - 1.1) {
        input.interactPressed = true;
        pressed = true;
      }
      lowest = Math.min(lowest, player.snapshot.position.y);
    });
    const { along, across } = travelled(player);
    expect(vaults).toBe(1);
    expect(along).toBeGreaterThan(15);
    expect(along).toBeLessThan(M.slideMaxSpeed * 2);
    expect(Math.abs(across)).toBeLessThan(0.05);
    expect(lowest, 'never sinks into the roof').toBeGreaterThan(data.spawn.position[1] - 1e-3);
    expect(player.snapshot.onGround).toBe(true);
    expect(Math.abs(player.snapshot.position.y - data.spawn.position[1])).toBeLessThan(0.01);
  });

  it('is stopped by the low wall without E - solid geometry is not tunnelled', () => {
    const player = spawnPlayer(data.spawn.position, data.spawn.yaw);
    const input = createInputState();
    input.moveZ = 1;
    input.sprint = true;
    simulate(player, 2, input);
    const { along } = travelled(player);
    expect(along).toBeGreaterThan(wallDistance - 1.2);
    expect(along).toBeLessThan(wallDistance);
    expect(player.snapshot.onGround).toBe(true);
  });

  it('gives the same result whether steps are batched like a 30 Hz or a 144 Hz display', () => {
    const run = (frameDt: number): number => {
      const player = spawnPlayer(data.spawn.position, data.spawn.yaw);
      const input = createInputState();
      input.moveZ = 1;
      input.sprint = true;
      // Same accumulator scheme as Game.ts.
      let accumulator = 0;
      let steps = 0;
      const total = Math.round(1.5 / DT);
      while (steps < total) {
        accumulator += frameDt;
        while (accumulator >= DT && steps < total) {
          accumulator -= DT;
          input.jumpPressed = steps === 60;
          input.jumpHeld = steps >= 60 && steps < 90;
          player.step(DT, input);
          steps++;
        }
      }
      return player.snapshot.position.z;
    };
    expect(run(1 / 30)).toBe(run(1 / 144));
  });
});

describe('look convention', () => {
  it('yaw 0 walks toward -Z, +90 deg yaw walks toward -X, strafe right at yaw 0 goes +X', () => {
    const start: Vec3Tuple = data.spawn.position;
    const walk = (yaw: number, moveX: number, moveZ: number): { dx: number; dz: number } => {
      const player = spawnPlayer(start, 0);
      player.setLook(yaw, 0);
      const input = createInputState();
      input.moveX = moveX;
      input.moveZ = moveZ;
      simulate(player, 0.4, input);
      return { dx: player.snapshot.position.x - start[0], dz: player.snapshot.position.z - start[2] };
    };
    const forward = walk(0, 0, 1);
    expect(forward.dz).toBeLessThan(-1);
    expect(Math.abs(forward.dx)).toBeLessThan(1e-6);
    const left = walk(Math.PI / 2, 0, 1);
    expect(left.dx).toBeLessThan(-1);
    expect(Math.abs(left.dz)).toBeLessThan(1e-6);
    const strafe = walk(0, 1, 0);
    expect(strafe.dx).toBeGreaterThan(1);
    expect(Math.abs(strafe.dz)).toBeLessThan(1e-6);
  });

  it('mouse-right (negative yaw delta) turns toward +X and pitch is clamped below vertical', () => {
    const player = spawnPlayer(data.spawn.position, 0);
    player.addLook(-0.5, 0);
    expect(-Math.sin(player.snapshot.yaw)).toBeGreaterThan(0);
    player.addLook(0, 10);
    expect(player.snapshot.pitch).toBeGreaterThan(1.5);
    expect(player.snapshot.pitch).toBeLessThan(Math.PI / 2);
  });
});

describe('respawn', () => {
  it('resets velocity and movement state mid-fall', () => {
    const player = spawnPlayer(data.spawn.position, data.spawn.yaw);
    const input = createInputState();
    input.moveZ = 1;
    input.sprint = true;
    input.jumpPressed = true;
    input.jumpHeld = true;
    player.step(DT, input);
    input.jumpPressed = false;
    simulate(player, 0.3, input);
    expect(player.snapshot.onGround).toBe(false);

    let events = 0;
    player.on('respawn', () => events++);
    const cp = data.checkpoints[0];
    player.respawn(cp.position, cp.yaw);
    const s = player.snapshot;
    expect(events).toBe(1);
    expect([s.position.x, s.position.y, s.position.z]).toEqual(cp.position);
    expect([s.velocity.x, s.velocity.y, s.velocity.z]).toEqual([0, 0, 0]);
    expect(s.pitch).toBe(0);
    expect(s.yaw).toBe(cp.yaw);
    expect(s.wallSide).toBe(0);
    expect(s.actionProgress).toBe(0);
  });
});

describe('GameState', () => {
  it('runs the menu -> playing -> paused -> playing -> finished cycle and freezes the timer', () => {
    const state = new GameState();
    const seen: string[] = [];
    state.onPhaseChange((phase) => seen.push(phase));
    expect(state.phase).toBe('menu');

    state.startRun();
    state.tick(1);
    expect(state.time, 'the clock waits for the first movement input').toBe(0);
    state.startTimer();
    for (let i = 0; i < 120; i++) state.tick(DT);
    expect(state.time).toBeCloseTo(1, 9);

    expect(state.reachCheckpoint(0)).toBe(true);
    expect(state.reachCheckpoint(0)).toBe(false);
    expect(state.pause()).toBe(true);
    state.tick(5);
    expect(state.time).toBeCloseTo(1, 9);
    expect(state.pause()).toBe(false);
    expect(state.resume()).toBe(true);
    state.tick(0.5);
    expect(state.reachCheckpoint(2)).toBe(true);
    expect(state.checkpointIndex).toBe(2);
    expect(state.splits[0]).toBeCloseTo(1, 9);
    expect(Number.isNaN(state.splits[1])).toBe(true);
    expect(state.splits[2]).toBeCloseTo(1.5, 9);

    expect(state.finish()).toBeCloseTo(1.5, 9);
    expect(state.finish()).toBeNull();
    state.tick(3);
    expect(state.time).toBeCloseTo(1.5, 9);

    state.startRun();
    expect(state.time).toBe(0);
    expect(state.timerStarted).toBe(false);
    expect(state.checkpointIndex).toBe(-1);
    expect(state.splits.length).toBe(0);
    expect(seen).toEqual(['playing', 'paused', 'playing', 'finished', 'playing']);
  });

  it('keeps the menu camera drift in free air above the start roof', () => {
    const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0] };
    for (let t = 0; t < 600; t += 0.5) {
      menuCameraPose(t, data.spawn.position, pose);
      const [x, y, z] = pose.position;
      expect(world.isFree(x - 0.5, y - 0.5, z - 0.5, x + 0.5, y + 0.5, z + 0.5), `t=${t}`).toBe(true);
      expect(y).toBeGreaterThan(data.spawn.position[1] + 5);
      expect(pose.target[2]).toBeLessThan(z);
    }
  });
});
