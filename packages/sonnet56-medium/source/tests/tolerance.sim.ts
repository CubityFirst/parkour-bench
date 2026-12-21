/** How forgiving are the wall gaps? Sweeps take-off point, lateral offset and leap timing. */
import { buildLevel } from '../src/world/Level';
import { PlayerController, type InputState } from '../src/player/PlayerController';

const level = buildLevel();
const DT = 1 / 120;

/** Sprint along -Z (or +X), press jump at `jumpAt` metres before the edge, optionally leap off. */
function attempt(east: boolean, offset: number, before: number, leapAfter: number | null): boolean {
  const player = new PlayerController(level);
  const edge = east ? 34 : -208;
  if (east) player.reset(edge - 12, 39.3, -243 + 0.35 + offset);
  else player.reset(3.4 - 0.35 - offset, 39.3, edge + 18);
  const yaw = east ? -Math.PI / 2 : 0;
  let jumped = false, onWall = 0, leapt = false;
  for (let t = 0; t < 6; t += DT) {
    const p = player.body.pos;
    const remaining = east ? edge - p.x : p.z - edge;
    const input: InputState = {
      forward: 1, right: 0, sprint: true, jumpHeld: jumped, jumpPressed: false,
      crouchHeld: false, crouchPressed: false, actionPressed: false, yaw,
    };
    if (!jumped && remaining <= before) { input.jumpPressed = input.jumpHeld = jumped = true; }
    if (player.state === 'wallrun') onWall += DT;
    if (leapAfter !== null && !leapt && onWall >= leapAfter && player.state === 'wallrun') input.jumpPressed = leapt = true;
    player.update(input, DT);
    if (p.y < 30) return false;
    if (player.body.grounded && (east ? p.x > 47 : p.z < -222)) return true;
  }
  return false;
}

for (const east of [false, true]) {
  for (const leap of [null, 0.4, 0.9, 1.2]) {
    let ok = 0, all = 0;
    const fails: string[] = [];
    for (const offset of [0.02, 0.2, 0.4]) {
      for (const before of [0.3, 1, 2, 3, 4]) {
        all++;
        if (attempt(east, offset, before, leap)) ok++;
        else fails.push(`${offset}/${before}`);
      }
    }
    console.log(`${east ? 'east ' : 'north'} leap=${leap}: ${ok}/${all} ${fails.join(' ')}`);
  }
}
