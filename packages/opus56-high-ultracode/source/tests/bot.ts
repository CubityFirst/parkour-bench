import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { addColliders, CHECKPOINTS, FINISH, ZIPLINES } from '../src/world/Course.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import type { PlayerInput } from '../src/player/PlayerController.ts';
import type { PlayerEvent } from '../src/player/PlayerState.ts';
import { TUNING } from '../src/player/Tuning.ts';

/** Run towards a point; on reaching it (or passing its plane) do something. */
export interface Waypoint {
  x: number;
  z: number;
  do?: 'jump' | 'slide' | 'action' | 'wait-ground' | 'wait-wall' | 'wait-air';
  /** Seconds to keep the jump or slide key down. */
  hold?: number;
  radius?: number;
  /** Look at this point instead of at the waypoint. */
  look?: { x: number; z: number };
  jog?: boolean;
}

export interface BotResult {
  finished: boolean;
  time: number;
  waypoint: number;
  topSpeed: number;
  events: { time: number; event: PlayerEvent; x: number; y: number; z: number; speed: number }[];
  player: PlayerController;
}

export function createPlayer(): PlayerController {
  const world = new CollisionWorld();
  addColliders(world);
  return new PlayerController(world, ZIPLINES);
}

export const idleInput = (): PlayerInput => ({
  forward: 0, strafe: 0, sprint: false, jumpHeld: false, jumpPressed: false,
  slideHeld: false, slidePressed: false, actionPressed: false, yaw: 0, pitch: 0,
});

/** Plays a list of waypoints with the same inputs a player has. */
export function runBot(waypoints: Waypoint[], options: { start?: number; maxTime?: number; dt?: number; trace?: boolean } = {}): BotResult {
  const player = createPlayer();
  const start = CHECKPOINTS[options.start ?? 0];
  player.respawn(start.x, start.y, start.z, start.yaw);
  const dt = options.dt ?? TUNING.step;
  const input = idleInput();
  const result: BotResult = { finished: false, time: 0, waypoint: 0, topSpeed: 0, events: [], player };
  let jumpUntil = 0;
  let slideUntil = 0;
  let lastGroundY = start.y;
  let previous = { x: start.x, z: start.z };

  while (result.time < (options.maxTime ?? 200)) {
    const { body } = player;
    const target = waypoints[result.waypoint];
    input.jumpPressed = input.slidePressed = input.actionPressed = false;
    if (target) {
      const look = target.look ?? target;
      input.yaw = Math.atan2(-(look.x - body.x), -(look.z - body.z));
      input.forward = 1;
      input.sprint = !target.jog;
      const dx = target.x - body.x;
      const dz = target.z - body.z;
      const legX = target.x - previous.x;
      const legZ = target.z - previous.z;
      const passed = dx * legX + dz * legZ <= 0;
      const waiting =
        (target.do === 'wait-ground' && !body.grounded) ||
        (target.do === 'wait-wall' && player.mode !== 'wallrun') ||
        (target.do === 'wait-air' && player.mode !== 'air');
      if (!waiting && (passed || Math.hypot(dx, dz) < (target.radius ?? 0.2))) {
        if (target.do === 'jump') {
          input.jumpPressed = true;
          jumpUntil = result.time + (target.hold ?? 0.5);
        } else if (target.do === 'slide') {
          input.slidePressed = true;
          slideUntil = result.time + (target.hold ?? 0.6);
        } else if (target.do === 'action') {
          input.actionPressed = true;
        }
        if (options.trace) {
          console.log(`${result.time.toFixed(2)}s wp${result.waypoint} ${target.do ?? 'run'} at ${body.x.toFixed(1)}, ${body.y.toFixed(2)}, ${body.z.toFixed(1)} v=${body.speed.toFixed(1)} ${player.mode}`);
        }
        previous = { x: target.x, z: target.z };
        result.waypoint++;
      }
    } else {
      input.forward = 0;
    }
    input.jumpHeld = result.time < jumpUntil;
    input.slideHeld = result.time < slideUntil;
    player.step(dt, input);
    result.time += dt;
    result.topSpeed = Math.max(result.topSpeed, body.speed);
    player.drainEvents((event) => {
      result.events.push({ time: result.time, event, x: body.x, y: body.y, z: body.z, speed: body.speed });
      if (options.trace && event.type !== 'footstep') {
        console.log(`  ${result.time.toFixed(2)}s ${JSON.stringify(event)} at ${body.x.toFixed(1)}, ${body.y.toFixed(2)}, ${body.z.toFixed(1)} v=${body.speed.toFixed(1)}`);
      }
    });
    if (body.grounded || player.mode === 'zipline') lastGroundY = body.y;
    if (body.y < lastGroundY - 9) break;
    if (body.x < FINISH.x && body.z > FINISH.minZ && body.z < FINISH.maxZ && body.y > FINISH.minY && body.y < FINISH.maxY) {
      result.finished = true;
      break;
    }
  }
  return result;
}

/** The intended line through the course. */
export const ROUTE: Waypoint[] = [
  // Tutorial
  { x: 0, z: -19.6, do: 'jump' },
  { x: 0, z: -31.5, do: 'slide' },
  { x: 0.4, z: -43.8, do: 'action' },
  { x: 0.5, z: -59.6, do: 'jump' },
  // Rooftop jumps
  { x: 3, z: -81.6, do: 'jump' },
  { x: 3.5, z: -90 },
  { x: 3.5, z: -106.1, do: 'jump' },
  { x: 4, z: -121.5 },
  { x: 4, z: -127.8, do: 'jump' },
  { x: 3.2, z: -152.5 },
  { x: 3.2, z: -171.5 },
  // Vent field
  { x: 8, z: -181.5 },
  { x: 12, z: -182, do: 'slide' },
  { x: 21, z: -182, do: 'slide', hold: 0.9 },
  { x: 34, z: -183, do: 'slide' },
  // Glass wall
  { x: 51.6, z: -186.3, do: 'jump' },
  { x: 54, z: -187, do: 'wait-wall', look: { x: 70, z: -187.1 } },
  { x: 65, z: -187.1, do: 'jump', look: { x: 80, z: -184.5 } },
  { x: 74, z: -182.5 },
  { x: 81, z: -180.5 },
  // Switchback
  { x: 83, z: -187, do: 'jump' },
  { x: 83, z: -197.5, do: 'action' },
  { x: 85, z: -210.1, do: 'jump' },
  { x: 85.6, z: -212.5, do: 'wait-wall', look: { x: 85.6, z: -224.5 } },
  { x: 85.6, z: -221, do: 'jump', look: { x: 79.5, z: -230.5 } },
  { x: 81, z: -227.5, do: 'wait-wall', look: { x: 80.9, z: -238.5 } },
  { x: 81, z: -234.5, do: 'jump', look: { x: 83, z: -244.5 } },
  { x: 83.5, z: -244.3, do: 'slide' },
  { x: 84, z: -257.1, do: 'jump' },
  { x: 84, z: -259.5 },
  { x: 83.5, z: -268.7, do: 'jump' },
  { x: 82, z: -272.1 },
  { x: 78, z: -274.3 },
  { x: 76.3, z: -274.9, do: 'action' },
  { x: 0, z: -312.5, do: 'wait-ground' },
  // Final sprint
  { x: -15.6, z: -312.5, do: 'jump' },
  { x: -28.5, z: -312.5, do: 'slide' },
  { x: -41.6, z: -312.5, do: 'jump' },
  { x: -53.2, z: -312.5, do: 'action' },
  { x: -62, z: -312 },
  { x: -68.3, z: -312, do: 'jump' },
  { x: -91, z: -312.5 },
  { x: -105.6, z: -312.5, do: 'jump' },
  { x: -146, z: -312.5 },
];
