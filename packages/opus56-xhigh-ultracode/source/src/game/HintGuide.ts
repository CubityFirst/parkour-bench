import type { PlayerController, PlayerEvent } from '../player/PlayerController';
import type { Obstacle } from '../player/ParkourSystem';

export interface Hint {
  /** Keys rendered as key caps. */
  keys: string[];
  text: string;
}

/** A hint stays readable for this long, even if the runner has long left the place it belongs to. */
const READING_TIME = 2.4;
/** Pushing against something for this long means that the player does not know how to get past it. */
const STUCK_TIME = 0.45;
const STUCK_SPEED = 0.8;
/** After this many wall jumps nobody needs to be told any more. */
const WALL_JUMPS_TO_LEARN = 2;

const HELP: Record<Obstacle, Hint> = {
  hop: { keys: ['Space'], text: 'Jump over it' },
  vault: { keys: ['E'], text: 'Vault over it' },
  slide: { keys: ['Ctrl', 'C'], text: 'Slide under it' },
  climb: { keys: ['Space'], text: 'Jump, then hold W to climb' },
};
const WALL_JUMP: Hint = { keys: ['Space'], text: 'Jump off the wall' };

/**
 * Decides which key hint is on screen. Hints belong to places on the course, but help that the player
 * needs right now goes first: how to leave a wall, and how to get past the thing they are stuck at.
 */
export class HintGuide {
  private shown: Hint | null = null;
  private place: Hint | null = null;
  private readingTime = 0;
  private stuckTime = 0;
  private help: Hint | null = null;
  private wallJumps = 0;

  /** Forgets what is on screen, e.g. after a respawn. What the player has learned stays learned. */
  reset(): void {
    this.shown = this.place = this.help = null;
    this.readingTime = this.stuckTime = 0;
  }

  handleEvent(event: PlayerEvent): void {
    if (event.type === 'wallJump') this.wallJumps++;
  }

  /** `place` is the hint that belongs to the current position, `pushing` whether W is held. */
  update(dt: number, player: PlayerController, pushing: boolean, place: Hint | null): Hint | null {
    this.readingTime -= dt;
    this.updateHelp(dt, player, pushing);
    if (place && place !== this.place) this.show(place);
    this.place = place;

    if (this.help) return this.help;
    if (player.state === 'wallRun' && this.wallJumps < WALL_JUMPS_TO_LEARN) return WALL_JUMP;
    if (this.shown && this.shown !== place && this.readingTime <= 0) this.shown = null;
    return this.shown;
  }

  private show(hint: Hint): void {
    this.shown = hint;
    this.readingTime = READING_TIME;
  }

  private updateHelp(dt: number, player: PlayerController, pushing: boolean): void {
    const obstacle = player.speed < STUCK_SPEED ? player.obstacleAhead() : null;
    if (!obstacle) {
      this.stuckTime = 0;
      // Any real movement, sideways or over it, ends the help.
      if (player.speed > STUCK_SPEED * 2) this.help = null;
      return;
    }
    this.stuckTime = pushing ? this.stuckTime + dt : 0;
    if (this.stuckTime > STUCK_TIME) this.help = HELP[obstacle];
  }
}
