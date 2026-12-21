import { svg } from './dom.ts';

/** Lettering drawn for the title only: cap height 100, stem about 24. */
const GLYPHS = {
  P: { width: 60, path: 'M0 0H29a31 31 0 0 1 0 62H24V100H0ZM24 21V41H28a10 10 0 0 0 0-20Z' },
  A: { width: 68, path: 'M20 0H48L68 100H43.5L40 82H28L24.5 100H0ZM33 25L29.5 62H38.5L35 25Z' },
  R: { width: 63, path: 'M0 0H29a31 31 0 0 1 14 58.66L63 100H37L24 72V100H0ZM24 21V41H28a10 10 0 0 0 0-20Z' },
  E: { width: 49, path: 'M0 0H49V21H24V39H45V60H24V79H49V100H0Z' },
  T: { width: 59, path: 'M0 0H59V21H42V100H18V21H0Z' },
} as const;

/** Letters with the space that follows each one, tightened where the slopes of the A leave a hole. */
const TITLE: readonly [keyof typeof GLYPHS, number][] = [['P', -5], ['A', 6], ['R', 1], ['A', 6], ['P', 7], ['E', 6], ['T', 0]];

export function createWordmark(): SVGSVGElement {
  let x = 0;
  let markup = '';
  for (const [letter, space] of TITLE) {
    const glyph = GLYPHS[letter];
    markup += `<path fill-rule="evenodd" transform="translate(${x} 0)" d="${glyph.path}"/>`;
    x += glyph.width + space;
  }
  return svg(`0 0 ${x} 100`, 'wordmark', markup);
}

const head = (x: number, y: number) => `<circle class="solid" cx="${x}" cy="${y}" r="4.6"/>`;
const limb = (path: string) => `<path class="limb" d="${path}"/>`;
const line = (path: string) => `<path class="line" d="${path}"/>`;

/** Sign-style figures on a 48 unit grid, always travelling to the right. */
const FIGURES = {
  move: head(27, 7.5) + limb('M25 17L23 29') + limb('M25 17L31 24L36 22') + limb('M25 17L17 22L16 28') + limb('M23 29L30 35L30 44') + limb('M23 29L20 38L12 42'),
  look: line('M24 5V43M5 24H43M18 11L24 5L30 11M18 37L24 43L30 37M11 18L5 24L11 30M37 18L43 24L37 30'),
  sprint: head(34, 8) + limb('M30 16L21 27') + limb('M30 16L37 23L44 19') + limb('M30 16L20 15L14 21') + limb('M21 27L32 31L30 42') + limb('M21 27L17 37L6 37'),
  jump: head(31, 7) + limb('M27 15L20 25') + limb('M27 15L36 18L43 13') + limb('M27 15L17 13L11 18') + limb('M20 25L31 26L40 31') + limb('M20 25L13 32L4 33') + line('M2 44H15M33 44H46'),
  slide: head(13, 19) + limb('M14 28L20 37') + limb('M14 28L7 37') + limb('M20 37L30 30L36 38') + limb('M20 38L43 39') + line('M22 10H46M22 17H46M2 45H46'),
  vault: head(38, 9) + limb('M32 14L20 15') + limb('M32 14L31 26') + limb('M20 15L12 22L4 18') + limb('M20 15L14 11L5 9') + line('M22 45V32H40V45M2 45H46'),
  land: head(25, 15) + limb('M21 23L17 33') + limb('M21 23L30 28L37 25') + limb('M17 33L28 33L28 42') + limb('M17 33L17 42L8 42') + line('M10 2V15M3.5 9L10 15.5L16.5 9M2 46H46'),
  wall: head(12, 12) + limb('M17 19L23 29') + limb('M17 19L28 18L36 12') + limb('M17 19L9 23L7 30') + limb('M23 29L31 24L38 27') + limb('M23 29L27 38L37 41') + line('M44 2V46'),
  restart: line('M11 14A17 17 0 1 1 7 27M11 4V14H21'),
  pause: limb('M17 12V36') + limb('M31 12V36'),
} as const;

export type FigureName = keyof typeof FIGURES;

export function createFigure(name: FigureName): SVGSVGElement {
  return svg('0 0 48 48', 'figure', FIGURES[name]);
}

/** A dark mark inside a white outline: the dark holds on white roofs, the outline on glass and shade. */
export function createOutlinedGlyph(path: string, className: string): SVGSVGElement {
  return svg('0 0 64 64', className, `<path class="glyph-edge" d="${path}"/><path class="glyph-line" d="${path}"/>`);
}
