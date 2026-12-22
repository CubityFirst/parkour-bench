/** Small fixtures for simulation tests: hand-built worlds and a way to hold keys for a while. */
import type { PlayerEvent } from '../src/game/events.ts';
import { emptyInput, type InputFrame } from '../src/input/InputFrame.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import type { LevelDefinition, Solid, SolidKind } from '../src/world/types.ts';

export const DT = 1 / 120;
/** yaw 0 faces -Z. */
export const NORTH = 0;

export type BoxSpec = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number] & { extra?: Partial<Solid> };

export function solid(id: number, spec: number[], extra: Partial<Solid> = {}, kind: SolidKind = 'building'): Solid {
  const [x0, x1, y0, y1, z0, z1] = spec;
  return { id, kind, color: 'white', min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 }, ...extra };
}

export function emptyLevel(solids: Solid[], extra: Partial<LevelDefinition> = {}): LevelDefinition {
  return {
    name: 'test',
    solids,
    props: [],
    ziplines: [],
    springboards: [],
    checkpoints: [{ index: 0, name: 'start', spawn: { x: 0, y: 0, z: 0 }, yaw: 0, trigger: { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } } }],
    finish: { min: { x: 999, y: 999, z: 999 }, max: { x: 1000, y: 1000, z: 1000 } },
    hints: [],
    streetY: -30,
    ...extra,
  };
}

/** A large flat floor with its top at y = 0. */
export const floor = (id = 0): Solid => solid(id, [-50, 50, -10, 0, -200, 50]);

export function player(solids: Solid[], spawn = { x: 0, y: 0, z: 0 }, extra: Partial<LevelDefinition> = {}): PlayerController {
  const level = emptyLevel(solids, extra);
  const controller = new PlayerController(new CollisionWorld(level.solids), level);
  controller.respawn(spawn);
  controller.drainEvents();
  return controller;
}

/** Hold the given input for `seconds`; "pressed" flags fire on the first step only. */
export function hold(
  controller: PlayerController,
  seconds: number,
  input: Partial<InputFrame> = {},
  yaw = NORTH,
): PlayerEvent[] {
  const events: PlayerEvent[] = [];
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    const first = i === 0;
    controller.step(
      {
        ...emptyInput(),
        ...input,
        jumpPressed: first && (input.jumpPressed ?? false),
        slidePressed: first && (input.slidePressed ?? false),
        usePressed: first && (input.usePressed ?? false),
      },
      yaw,
      DT,
    );
    events.push(...controller.drainEvents());
  }
  return events;
}

export const run = { moveForward: 1, sprint: true } as const;
export const jump = { jumpPressed: true, jumpHeld: true } as const;
export const slide = { slidePressed: true, slideHeld: true } as const;
