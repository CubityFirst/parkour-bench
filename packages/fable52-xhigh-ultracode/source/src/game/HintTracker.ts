/**
 * Decides which tutorial hint is on screen.
 *
 * A hint is up for as long as the player is inside its zone, and the hint of the next zone
 * replaces it there and then. Once the player has left the zone, the hint goes
 * - when the move it led into is over, if the player used a key it shows (the climb is
 *   finished, the wall run has ended, the jump has landed);
 * - otherwise once it has been up long enough to have been read;
 * - and at once when the player is put somewhere else (a respawn).
 */
import type { PlayerEvent } from '../player/PlayerTypes';
import { pointInBox } from '../world/Checkpoints';
import type { HintZone } from '../world/types';

/**
 * A hint the player has not acted on is up for at least this many seconds of the run. A
 * sprint crosses the shortest zone in under a second, which is not enough for a key cap and
 * half a dozen words; much longer, and the hint is still there at the next obstacle.
 */
export const HINT_READ_SECONDS = 1.7;

const NO_KEYS: readonly string[] = [];
const JUMP_KEYS: readonly string[] = ['Space'];
const SLIDE_KEYS: readonly string[] = ['Ctrl', 'C'];
const INTERACT_KEYS: readonly string[] = ['E'];

/** The key caps, as the hints print them, of the keys that begin a move. */
function keyCapsOf(event: PlayerEvent): readonly string[] {
  switch (event.type) {
    case 'jump':
      return JUMP_KEYS;
    case 'slideStart':
      return SLIDE_KEYS;
    case 'vaultStart':
    case 'mantleStart':
      return INTERACT_KEYS;
    default:
      return NO_KEYS;
  }
}

export class HintTracker {
  private current: HintZone | null = null;
  private inside: HintZone | null = null;
  /** Seconds the current hint has been up. */
  private age = 0;
  /** Since the current hint came up, the player began a move with a key it shows. */
  private acted = false;
  /** The player is in the middle of a move: in the air, sliding, vaulting, climbing or on a wall. */
  private moving = false;
  /** The player was put somewhere else while the current hint was up. */
  private relocated = false;

  constructor(private readonly hints: readonly HintZone[]) {}

  /** The hint to display, if any. */
  get shown(): HintZone | null {
    return this.current;
  }

  /** The hint whose zone the player is in, if any. */
  get zone(): HintZone | null {
    return this.inside;
  }

  /** A new run: nothing is on screen. */
  reset(): void {
    this.current = null;
    this.inside = null;
    this.age = 0;
    this.acted = false;
    this.moving = false;
    this.relocated = false;
  }

  /** The player was put somewhere else (a respawn): the hint of the place they left has nothing to say there. */
  handleRelocation(): void {
    this.moving = false;
    this.relocated = true;
  }

  handlePlayerEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
      case 'slideStart':
      case 'vaultStart':
      case 'mantleStart':
      case 'wallRunStart': {
        this.moving = true;
        const current = this.current;
        if (current !== null && keyCapsOf(event).some((keyCap) => current.keys.includes(keyCap))) this.acted = true;
        break;
      }
      case 'land':
      case 'slideEnd':
      case 'vaultEnd':
      case 'mantleEnd':
      case 'wallRunEnd':
        this.moving = false;
        // The move that carried the player out of the zone is over. Taken down here rather than
        // on the next update, because a leap off a wall ends one move and begins another at once.
        if (this.acted && this.inside === null) this.current = null;
        break;
    }
  }

  /** One tick of `dt` seconds, with the player's feet at (x, y, z) after it. */
  update(dt: number, x: number, y: number, z: number): void {
    const zone = this.find(x, y, z);
    this.inside = zone;
    if (zone !== null) {
      if (zone !== this.current) {
        this.current = zone;
        this.age = 0;
        this.acted = false;
      } else {
        this.age += dt;
      }
      this.relocated = false;
      return;
    }
    if (this.current === null) return;
    this.age += dt;
    const done = this.relocated || (this.acted ? !this.moving : this.age >= HINT_READ_SECONDS);
    if (done) this.current = null;
  }

  private find(x: number, y: number, z: number): HintZone | null {
    const hints = this.hints;
    for (let i = 0; i < hints.length; i++) {
      if (pointInBox(x, y, z, hints[i].zone)) return hints[i];
    }
    return null;
  }
}
