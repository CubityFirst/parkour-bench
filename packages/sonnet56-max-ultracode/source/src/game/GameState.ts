/** Which screen the game is on, and the transitions allowed between them. */

export type GameMode = 'menu' | 'playing' | 'paused' | 'finished';

/** What should happen once the browser grants pointer lock. */
export type PendingPlay = 'new' | 'resume' | 'checkpoint' | null;

const TRANSITIONS: Record<GameMode, readonly GameMode[]> = {
  menu: ['playing'],
  playing: ['paused', 'finished', 'menu'],
  paused: ['playing', 'menu'],
  finished: ['playing', 'menu'],
};

export class GameState {
  mode: GameMode = 'menu';
  pending: PendingPlay = null;

  /** Switch mode if the transition is legal; returns whether it happened. */
  to(next: GameMode): boolean {
    if (next === this.mode || !TRANSITIONS[this.mode].includes(next)) return false;
    this.mode = next;
    return true;
  }
}
