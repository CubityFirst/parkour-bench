import { el, keyCap } from './dom';

/** Groups of keys that do the same thing are separated by "or". */
const CONTROLS: { keys: string[][]; text: string }[] = [
  { keys: [['W', 'A', 'S', 'D'], ['Arrows']], text: 'Move' },
  { keys: [['Mouse']], text: 'Look around' },
  { keys: [['Shift']], text: 'Hold to sprint' },
  { keys: [['Space']], text: 'Jump. Hold it longer to go higher' },
  { keys: [['C'], ['Ctrl']], text: 'Slide. C is safer: Ctrl + W can close the tab' },
  { keys: [['E']], text: 'Vault a low obstacle, or grab a cable' },
  { keys: [['R']], text: 'Back to the last checkpoint. The clock keeps going' },
  { keys: [['Esc']], text: 'Pause and free the mouse' },
];

const TIPS: { title: string; text: string }[] = [
  { title: 'Run a wall', text: 'Sprint, jump alongside the red wall and hold W. Press Space to leap off.' },
  { title: 'Climb a ledge', text: 'Jump at it and keep holding W while you are in the air.' },
  { title: 'Ride a cable', text: 'Jump at it. Your hands do the rest.' },
];

export function createControlsContent(): HTMLElement {
  const list = el('dl', 'controls-list');
  for (const { keys, text } of CONTROLS) {
    const caps = el('dt', 'keys');
    keys.forEach((group, index) => {
      if (index > 0) caps.append(el('span', 'or', 'or'));
      caps.append(...group.map(keyCap));
    });
    list.append(el('div', '', caps, el('dd', '', text)));
  }
  const tips = el('div', 'tips');
  for (const { title, text } of TIPS) tips.append(el('div', '', el('h3', '', title), el('p', '', text)));
  return el('div', 'controls', list, tips);
}
