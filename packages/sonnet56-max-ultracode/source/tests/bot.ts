/**
 * A scripted runner that plays the course through the real RunSession: it steers toward waypoints and
 * presses the same keys a player would. Used to prove every gap, gate and wall in the level works.
 */
import { RunSession } from '../src/game/RunSession.ts';
import type { PlayerEvent } from '../src/game/events.ts';
import { emptyInput } from '../src/input/InputFrame.ts';
import { createLevel } from '../src/world/Level.ts';

export const DT = 1 / 120;

export interface Leg {
  x: number;
  z: number;
  /** Key pressed on reaching the waypoint. */
  act?: 'jump' | 'slide' | 'use';
  /** Seconds the jump / slide key stays held. */
  hold?: number;
  sprint?: boolean;
}

export interface RouteResult {
  finished: boolean;
  time: number;
  falls: number;
  events: PlayerEvent[];
  /** Index of the leg the bot was on when it stopped. */
  leg: number;
  position: { x: number; y: number; z: number };
  log: string[];
}

export const yawToward = (dx: number, dz: number): number => Math.atan2(-dx, -dz);

export function playRoute(legs: Leg[], session = new RunSession(createLevel()), timeLimit = 200): RouteResult {
  const events: PlayerEvent[] = [];
  const log: string[] = [];
  const controller = session.controller;
  let index = 0;
  let jumpHold = 0;
  let slideHold = 0;
  let previous = { x: controller.position.x, z: controller.position.z };
  let yaw = session.spawnYaw;
  let elapsed = 0;

  while (elapsed < timeLimit && !session.finished && session.falls === 0) {
    const input = emptyInput();
    const p = controller.position;
    const leg = legs[Math.min(index, legs.length - 1)];
    const dx = leg.x - p.x;
    const dz = leg.z - p.z;
    const distance = Math.hypot(dx, dz);

    const legX = leg.x - previous.x;
    const legZ = leg.z - previous.z;
    const passed = (p.x - leg.x) * legX + (p.z - leg.z) * legZ >= 0;
    if (index < legs.length && (distance < 0.3 || passed)) {
      if (leg.act === 'jump') {
        input.jumpPressed = true;
        jumpHold = leg.hold ?? 0.4;
      } else if (leg.act === 'slide') {
        input.slidePressed = true;
        slideHold = leg.hold ?? 0.8;
      } else if (leg.act === 'use') {
        input.usePressed = true;
      }
      log.push(
        `leg ${index} at t=${elapsed.toFixed(2)} pos=(${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)}) speed=${controller.speed.toFixed(1)} state=${controller.state}${leg.act ? ` -> ${leg.act}` : ''}`,
      );
      previous = { x: leg.x, z: leg.z };
      index += 1;
    }

    const target = legs[Math.min(index, legs.length - 1)];
    const tx = target.x - p.x;
    const tz = target.z - p.z;
    if (Math.hypot(tx, tz) > 0.3) yaw = yawToward(tx, tz);

    input.moveForward = 1;
    input.sprint = target.sprint ?? true;
    input.jumpHeld = jumpHold > 0;
    input.slideHeld = slideHold > 0;
    jumpHold -= DT;
    slideHold -= DT;

    events.push(...session.step(input, yaw, DT));
    elapsed += DT;
  }

  return {
    finished: session.finished,
    time: session.time,
    falls: session.falls,
    events,
    leg: index,
    position: { ...controller.position },
    log,
  };
}

/** The intended line through the course, start to finish. */
export const ROUTE: Leg[] = [
  // 1. Warm-Up
  { x: 0, z: -21, act: 'jump' },
  { x: 0, z: -35.5, act: 'slide', hold: 0.7 },
  { x: 0, z: -59.6, act: 'jump' },
  // 2. Rooftops
  { x: 0, z: -66 },
  { x: 1.5, z: -87.6, act: 'jump' },
  { x: 1.5, z: -95 },
  { x: 4.5, z: -101 },
  { x: 4.5, z: -106 },
  { x: 0, z: -112.6, act: 'jump' },
  { x: 0, z: -120 },
  { x: 0, z: -136.6, act: 'jump' },
  // 3. Ductworks
  { x: 0, z: -146 },
  { x: 4, z: -155.5 },
  { x: 9, z: -156.75 },
  { x: 16, z: -156.75 },
  { x: 23.5, z: -156.75, act: 'slide', hold: 0.7 },
  { x: 33.2, z: -156.75, act: 'jump', hold: 0.2 },
  { x: 40, z: -156.75, act: 'slide', hold: 1.2 },
  { x: 56, z: -156.5, act: 'slide', hold: 0.7 },
  // 4. The Span
  { x: 68, z: -150 },
  { x: 77, z: -146.9 },
  { x: 83.4, z: -146.4, act: 'jump' },
  { x: 95, z: -146.38 },
  { x: 101, z: -148 },
  // 5. Gauntlet
  { x: 110, z: -157 },
  { x: 111, z: -171.6, act: 'jump' },
  { x: 111, z: -180 },
  { x: 111, z: -184.9, act: 'use' },
  { x: 110, z: -193, act: 'slide', hold: 0.7 },
  { x: 104.5, z: -200 },
  { x: 102.4, z: -205.6, act: 'jump' },
  { x: 102.37, z: -217 },
  { x: 107, z: -224 },
  { x: 109, z: -226.8, act: 'use' },
  { x: 111, z: -234.6, act: 'jump' },
  { x: 112, z: -241.5, act: 'slide', hold: 0.7 },
  { x: 112, z: -251.6, act: 'jump' },
  // 6. Last Delivery
  { x: 112, z: -262 },
  { x: 108, z: -271 },
  { x: 100.4, z: -271, act: 'jump' },
  { x: 92, z: -271 },
  { x: 86.6, z: -271, act: 'jump', hold: 0.25 },
  { x: 79.8, z: -271, act: 'jump', hold: 0.25 },
  { x: 73.4, z: -271, act: 'jump' },
  { x: 60, z: -271 },
  { x: 46.8, z: -271, act: 'jump' },
  { x: 30, z: -271 },
  { x: 16.2, z: -271, act: 'use' },
  { x: -30, z: -271 },
  { x: -50, z: -271 },
];
