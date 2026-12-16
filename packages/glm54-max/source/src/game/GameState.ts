/**
 * GameState - the high-level states of the application and the allowed
 * transitions between them. Keeping the map in one place makes the flow
 * explicit: e.g. a finished run can only restart or go back to the menu.
 */

export type GameState = 'menu' | 'playing' | 'paused' | 'finished';

const TRANSITIONS: Record<GameState, readonly GameState[]> = {
  menu: ['playing', 'paused'],
  playing: ['paused', 'finished', 'menu'],
  paused: ['playing', 'menu', 'finished'],
  finished: ['playing', 'menu'],
};

export function canTransition(from: GameState, to: GameState): boolean {
  return TRANSITIONS[from].includes(to);
}
