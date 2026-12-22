import { formatDelta } from '../game/GameState';
import { element } from './dom';

/** Seconds ahead of the best run (negative) or behind it, which shows in red. */
export function timeGap(seconds: number): HTMLElement {
  return element('span', seconds > 0 ? 'line is-behind' : 'line', formatDelta(seconds));
}
