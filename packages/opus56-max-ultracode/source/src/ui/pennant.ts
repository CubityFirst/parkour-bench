import { drawing, element } from './dom';

/** Drawing size of the pennant. The proportions match `--fly` in index.html. */
const LENGTH = 165;
const HEIGHT = 100;
/** How far the tip swings, how many waves fit along the cloth, and how long a cycle takes, in milliseconds. */
const SWING = 7;
const WAVES = 0.85;
const PERIOD = 2400;
/** Places along the cloth that are worked out exactly, and pictures per cycle. The browser fills in the rest. */
const SEGMENTS = 4;
const FRAMES = 16;
/** Where the words sit. Their length is fixed, so that they fit the cloth in any font. */
const WORDS = { start: 13, length: 88 };

/** The red pennant from the HALYARD mark, with words on it that menu.css shows when there is something to say. */
export class Pennant {
  readonly element: HTMLElement;
  private readonly ripple: readonly Animation[];
  private still = false;

  constructor(words: string) {
    const art = drawing(
      `<svg class="pennant" viewBox="0 0 ${LENGTH} ${HEIGHT}"><path d="M0 0 ${LENGTH} ${HEIGHT / 2} 0 ${HEIGHT}"/>`
      + `<text class="pennant-words" x="${WORDS.start}" y="${HEIGHT / 2}" textLength="${WORDS.length}"`
      + ` lengthAdjust="spacingAndGlyphs">${words}</text></svg>`,
    );
    this.element = element('div', 'flag-cloth', art);
    this.element.setAttribute('aria-hidden', 'true');
    const [cloth, text] = art.children;
    this.ripple = [
      play(cloth!, (moment) => ({ d: `path("${outline(moment)}")` })),
      play(text!, (moment) => ({ transform: `skewY(${tilt(moment).toFixed(2)}deg)` })),
    ];
  }

  /** Lets the wind into the cloth, or holds it still. */
  setStill(still: boolean): void {
    this.still = still;
    for (const animation of this.ripple) {
      if (still) animation.cancel();
      else animation.play();
    }
  }

  /** Climbs to its place from wherever a CSS transform puts it. */
  hoist(from: string, duration: number): void {
    if (this.still) return;
    this.element.animate([{ transform: from }, { transform: 'none' }], {
      duration, easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    });
  }
}

/** Repeats a cycle for good. `frame` draws a moment of it, from 0 to 1. */
function play(target: Element, frame: (moment: number) => Keyframe): Animation {
  const cycle = Array.from({ length: FRAMES + 1 }, (_, i) => frame(i / FRAMES));
  return target.animate(cycle, { duration: PERIOD, iterations: Infinity });
}

/** How far the wave lifts the cloth at `x`. It runs to the tip, grows on the way, and starts with the tip level. */
function lift(x: number, moment: number): number {
  const along = x / LENGTH;
  return SWING * along * Math.sin(2 * Math.PI * (WAVES * (along - 1) - moment));
}

/** Slope in degrees that keeps the words in line with the cloth under them. */
function tilt(moment: number): number {
  const end = WORDS.start + WORDS.length;
  return Math.atan(lift(end, moment) / end) * 180 / Math.PI;
}

/** Outline of the cloth at a moment of the cycle. */
function outline(moment: number): string {
  const step = LENGTH / SEGMENTS;
  const edge = (x: number, side: -1 | 1): number => HEIGHT / 2 * (1 + side * (1 - x / LENGTH)) + lift(x, moment);
  /** One cubic curve between two points that leaves and arrives along the edge itself. */
  const curve = (from: number, to: number, side: -1 | 1): string => {
    const third = (to - from) / 3;
    const slope = (x: number): number => (edge(x + 0.5, side) - edge(x - 0.5, side)) * third;
    return `C${[
      from + third, edge(from, side) + slope(from), to - third, edge(to, side) - slope(to), to, edge(to, side),
    ].map((value) => value.toFixed(2)).join(' ')}`;
  };
  let path = 'M0 0';
  for (let i = 0; i < SEGMENTS; i++) path += curve(i * step, (i + 1) * step, -1);
  for (let i = SEGMENTS; i > 0; i--) path += curve(i * step, (i - 1) * step, 1);
  return `${path}Z`;
}
