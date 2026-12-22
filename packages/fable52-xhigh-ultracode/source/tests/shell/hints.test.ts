/**
 * HintTracker: which tutorial hint is up, tick by tick, on a toy strip of three zones.
 * (The real level's hints, with the pilot playing, are covered by realLevel.test.ts; what the
 * plate does with them by hud.test.ts.)
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { HINT_READ_SECONDS, HintTracker } from '../../src/game/HintTracker';
import type { PlayerEvent } from '../../src/player/PlayerTypes';
import type { HintZone } from '../../src/world/types';

const DT = 1 / 120;

function strip(id: string, fromZ: number, toZ: number, keys: string[]): HintZone {
  return { id, zone: { minX: -5, maxX: 5, minY: -0.5, maxY: 5, minZ: toZ, maxZ: fromZ }, keys, text: id };
}

/** North is -Z: "run" is entered first, "leap" follows it directly, "retry" lies further on behind a gap. */
const HINTS: HintZone[] = [
  strip('run', 0, -10, ['Shift']),
  strip('leap', -10, -20, ['Space']),
  strip('retry', -30, -40, ['R']),
];

const JUMP: PlayerEvent = { type: 'jump', kind: 'ground' };
const LAND: PlayerEvent = { type: 'land', impact: 3, hard: false };

let tracker: HintTracker;
let z: number;

/** Advances `seconds` with the player at a fixed height, moving north at `speed` m/s. */
function run(seconds: number, speed = 0, y = 0): void {
  const ticks = Math.round(seconds / DT);
  for (let i = 0; i < ticks; i++) {
    z -= speed * DT;
    tracker.update(DT, 0, y, z);
  }
}

function shown(): string | null {
  return tracker.shown?.id ?? null;
}

beforeEach(() => {
  tracker = new HintTracker(HINTS);
  z = -1;
});

describe('HintTracker', () => {
  it('shows the hint of the zone the player is in and swaps it where the next zone begins', () => {
    expect(shown()).toBe(null);
    run(DT);
    expect(shown()).toBe('run');
    expect(tracker.zone?.id).toBe('run');
    // However long the player stands there, the hint stays.
    run(HINT_READ_SECONDS * 3);
    expect(shown()).toBe('run');
    z = -10.05;
    run(DT);
    expect(shown()).toBe('leap');
  });

  it('keeps a hint that was not acted on until it has been up long enough to read', () => {
    z = -19.5;
    run(DT);
    expect(shown()).toBe('leap');
    // Out of the zone 0.1 s after the hint came up.
    run(0.1, 10);
    expect(tracker.zone).toBe(null);
    expect(shown()).toBe('leap');
    run(HINT_READ_SECONDS - 0.1 - 4 * DT);
    expect(shown()).toBe('leap');
    run(6 * DT);
    expect(shown()).toBe(null);
  });

  it('takes a hint that has been up long enough down the moment its zone is left', () => {
    z = -11;
    run(HINT_READ_SECONDS + 1);
    expect(shown()).toBe('leap');
    z = -20.05;
    run(DT);
    expect(shown()).toBe(null);
  });

  it('takes a hint down as its zone is left on foot, once the player has used a key it shows', () => {
    z = -19;
    run(0.05);
    tracker.handlePlayerEvent(JUMP);
    run(0.3);
    tracker.handlePlayerEvent(LAND);
    run(0.05);
    expect(shown()).toBe('leap');
    z = -20.05;
    run(DT);
    // Up for less than half a second, but the player has done what it says.
    expect(shown()).toBe(null);
  });

  it('keeps a hint through the move that carries the player out of its zone, and no longer', () => {
    z = -19.5;
    run(0.05);
    tracker.handlePlayerEvent(JUMP);
    run(0.6, 10);
    expect(tracker.zone).toBe(null);
    expect(shown()).toBe('leap');
    tracker.handlePlayerEvent(LAND);
    expect(shown()).toBe(null);
  });

  it('counts the end of a wall run as the end of the move, though the leap off the wall begins another', () => {
    z = -19.5;
    run(0.05);
    tracker.handlePlayerEvent(JUMP);
    run(0.1, 10);
    tracker.handlePlayerEvent({ type: 'wallRunStart', side: 1 });
    run(0.8, 10);
    expect(shown()).toBe('leap');
    // The controller reports the leap as the end of the run followed by a jump, in one tick.
    tracker.handlePlayerEvent({ type: 'wallRunEnd', jumped: true });
    tracker.handlePlayerEvent({ type: 'jump', kind: 'wall' });
    run(DT, 10);
    expect(shown()).toBe(null);
  });

  it('keeps a hint up through a climb that began in its zone until the climb is finished', () => {
    z = -19.9;
    run(0.05);
    tracker.handlePlayerEvent(JUMP);
    tracker.handlePlayerEvent({ type: 'mantleStart', duration: 0.5, height: 2 });
    // The climb lifts the feet out of the top of the zone.
    run(0.3, 0, 6);
    expect(tracker.zone).toBe(null);
    expect(shown()).toBe('leap');
    tracker.handlePlayerEvent({ type: 'mantleEnd' });
    expect(shown()).toBe(null);
  });

  it('does not take a move for acting on a hint that shows another key', () => {
    z = -39;
    run(0.05);
    expect(shown()).toBe('retry');
    // Jumps and slides through a hint about R: it has not been acted on.
    tracker.handlePlayerEvent(JUMP);
    run(0.4, 10);
    tracker.handlePlayerEvent(LAND);
    tracker.handlePlayerEvent({ type: 'slideStart', speed: 9 });
    run(0.3, 10);
    tracker.handlePlayerEvent({ type: 'slideEnd' });
    expect(tracker.zone).toBe(null);
    expect(shown()).toBe('retry');
    run(HINT_READ_SECONDS);
    expect(shown()).toBe(null);
  });

  it('takes a slide and a vault for the keys their hints show', () => {
    const both = new HintTracker([strip('slide', 0, -10, ['Ctrl', 'C']), strip('vault', -20, -30, ['E'])]);
    both.update(DT, 0, 0, -9.9);
    both.handlePlayerEvent({ type: 'slideStart', speed: 9 });
    both.handlePlayerEvent({ type: 'slideEnd' });
    both.update(DT, 0, 0, -10.1);
    expect(both.shown).toBe(null);

    both.update(DT, 0, 0, -29.9);
    both.handlePlayerEvent({ type: 'vaultStart', kind: 'over', duration: 0.4 });
    both.update(DT, 0, 0, -30.1);
    expect(both.shown?.id).toBe('vault');
    both.handlePlayerEvent({ type: 'vaultEnd' });
    expect(both.shown).toBe(null);
  });

  it('drops the hint of the place the player fell from at a respawn, unless they are put back inside its zone', () => {
    z = -19.5;
    run(0.05);
    run(0.3, 10);
    expect(tracker.zone).toBe(null);
    expect(shown()).toBe('leap');
    // Back to a checkpoint outside every zone.
    tracker.handleRelocation();
    z = -25;
    run(DT);
    expect(shown()).toBe(null);

    // Back to a checkpoint inside the zone: the hint is simply still up, and stays.
    z = -19.5;
    run(0.05);
    run(0.3, 10);
    tracker.handleRelocation();
    z = -15;
    run(DT);
    expect(shown()).toBe('leap');
    run(HINT_READ_SECONDS * 2);
    expect(shown()).toBe('leap');
  });

  it('forgets a jump that a respawn cut short', () => {
    z = -19.5;
    run(0.05);
    tracker.handlePlayerEvent(JUMP);
    run(0.3, 10, -3);
    // Fell out of the zone and was put back in it: no landing was ever reported.
    tracker.handleRelocation();
    z = -19.5;
    run(0.05);
    expect(shown()).toBe('leap');
    // Walking out now is leaving on foot, after having used the key.
    z = -20.05;
    run(DT);
    expect(shown()).toBe(null);
  });

  it('shows a hint again when the player comes back into its zone', () => {
    z = -11;
    run(HINT_READ_SECONDS + 0.5);
    z = -21;
    run(DT);
    expect(shown()).toBe(null);
    z = -19;
    run(DT);
    expect(shown()).toBe('leap');
  });

  it('starts every run with nothing on screen', () => {
    run(0.5);
    tracker.handlePlayerEvent(JUMP);
    expect(shown()).toBe('run');
    tracker.reset();
    expect(shown()).toBe(null);
    expect(tracker.zone).toBe(null);
  });
});
