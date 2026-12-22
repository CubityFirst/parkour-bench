/** The key reference and movement tips shown on the Controls screen. */
import { el, richText } from './dom.ts';

const BINDINGS: readonly [keys: string, action: string][] = [
  ['[W] [A] [S] [D]', 'Move'],
  ['Mouse', 'Look'],
  ['[Shift]', 'Sprint'],
  ['[Space]', 'Jump — hold to go higher'],
  ['[C] or [Ctrl]', 'Slide'],
  ['[E]', 'Vault / interact'],
  ['[R]', 'Restart from checkpoint'],
  ['[Esc] or [P]', 'Pause'],
  ['[F]', 'Fullscreen'],
];

const TECHNIQUES: readonly [name: string, tip: string][] = [
  ['Wall run', 'Jump alongside a red wall while sprinting and hold [W]. [Space] kicks off.'],
  ['Ledge grab', 'Jump at a ledge while holding [W] and you pull yourself up.'],
  ['Zipline', 'Jump into the cable, or press [E] beneath it. [Space] leaps off; [C] drops, so wait for a roof below.'],
  ['Springboard', 'Sprint over a red ramp and it launches you.'],
  ['Roll', 'Press or hold [C] as you come down from a big drop to keep your speed.'],
];

export function buildControls(): HTMLElement {
  const bindings = el('ul', 'bindings');
  for (const [keys, action] of BINDINGS) {
    bindings.append(el('li', '', el('span', 'bindings-keys', ...richText(keys)), el('span', 'bindings-action', action)));
  }

  const techniques = el('ul', 'techniques');
  for (const [name, tip] of TECHNIQUES) {
    techniques.append(el('li', '', el('strong', '', name), el('p', '', ...richText(tip))));
  }

  return el(
    'div',
    'controls',
    el('div', 'controls-column', el('h3', 'subhead', 'Keys'), bindings),
    el('div', 'controls-column', el('h3', 'subhead', 'Techniques'), techniques),
    el(
      'p',
      'controls-warning',
      ...richText('[Ctrl]+[W] is a browser shortcut that closes the tab, so [C] is the safe slide key. Fullscreen ([F]) lets the game capture Ctrl+W.'),
    ),
  );
}
