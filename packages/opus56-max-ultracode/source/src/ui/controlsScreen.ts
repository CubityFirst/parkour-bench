import { element, line } from './dom';
import { keyCaps } from './keyCaps';
import { actionRow } from './rows';
import { createScreen, rowList, screenHeading, type Screen } from './Screen';

const KEYS: readonly (readonly [keys: readonly string[], action: string])[] = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['MOUSE'], 'Look'],
  [['SHIFT'], 'Sprint, hold'],
  [['SPACE'], 'Jump, hold for height'],
  [['CTRL'], 'Slide, hold to stay low'],
  [['E'], 'Vault and grab'],
  [['R'], 'Last checkpoint'],
  [['ESC'], 'Pause'],
];

const TIPS: readonly (readonly [advice: string, reason: string])[] = [
  ['Land in a slide.', 'Hold slide while you fall and even a big drop costs no speed.'],
  ['Jump off walls.', 'Running along one carries you, jumping off it takes you further.'],
  ['Press E early.', 'A moment before the obstacle is soon enough.'],
  ['Stay fast.', 'Unbroken running builds momentum, and momentum raises your top speed.'],
];

export function createControlsScreen(back: () => void): Screen {
  const map = element('dl', 'key-map', ...KEYS.map(([keys, action]) => (
    element('div', 'key-map-line', element('dt', '', keyCaps(keys)), element('dd', '', line(action)))
  )));
  const tips = element('ul', 'tips', ...TIPS.map(([advice, reason]) => (
    element('li', '', element('strong', '', advice), ` ${reason}`)
  )));
  const done = actionRow('Back', back);
  return createScreen(
    'controls', screenHeading('Controls'), [done],
    element('div', 'columns', map, tips), rowList(done),
  );
}
