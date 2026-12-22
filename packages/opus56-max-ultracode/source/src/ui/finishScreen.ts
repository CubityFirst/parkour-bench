import { formatTime, type FinishSummary } from '../game/GameState';
import { element, line, uniqueId } from './dom';
import { drawTime } from './figures';
import { actionRow } from './rows';
import { createScreen, rowList, screenHeading, type Screen } from './Screen';
import { timeGap } from './timeGap';

export interface FinishScreen {
  readonly screen: Screen;
  /** Writes up a run. Returns how many times wider than high the big time is, which the pennant next to it needs. */
  fill(summary: FinishSummary): number;
}

export function createFinishScreen(restart: () => void, quit: () => void): FinishScreen {
  const result = element('p', 'result');
  result.id = uniqueId('result');
  const facts = element('dl', 'facts');
  const splits = element('ol', 'splits');
  splits.setAttribute('aria-label', 'Checkpoint times');
  const rows = [actionRow('Restart', restart), actionRow('Quit to title', quit)];
  const screen = createScreen(
    'finish', screenHeading('LEVEL COMPLETE'), rows, result, facts, splits, rowList(...rows),
  );
  screen.element.setAttribute('aria-describedby', result.id);
  return {
    screen,
    fill(summary) {
      const { best, isNewBest, delta, falls } = summary;
      const time = formatTime(summary.time);
      const { art, aspect } = drawTime(time);
      result.replaceChildren(art, element('span', 'unseen', `Time ${time}${isNewBest ? ', a new best' : ''}`));

      facts.replaceChildren(fact('Best', line(formatTime(best))));
      if (delta !== null) facts.append(fact(isNewBest ? 'On previous best' : 'To best', timeGap(delta)));
      facts.append(fact('Falls', line(String(falls))));

      splits.hidden = summary.splits.length === 0;
      splits.replaceChildren(...summary.splits.map((split) => element(
        'li', 'split', line(split.name), line(formatTime(split.time)), split.delta === null ? '' : timeGap(split.delta),
      )));
      return aspect;
    },
  };
}

function fact(name: string, value: HTMLElement): HTMLElement {
  return element('div', 'fact', element('dt', 'line', name), element('dd', '', value));
}
