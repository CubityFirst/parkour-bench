import { drawing } from './dom';

/**
 * Figures in the letterforms of the wordmark: 100 units high, with stems of 24 and bars of 20. Each comes with its
 * width. Drawing the time instead of typing it lets it line up exactly with the margin and the mast.
 */
const FIGURES: Readonly<Record<string, readonly [width: number, path: string]>> = {
  '0': [74, 'M37 0C59 0 74 13 74 36V64C74 87 59 100 37 100S0 87 0 64V36C0 13 15 0 37 0ZM37 20C28.5 20 24 25.5 24 36V64C24 74.5 28.5 80 37 80S50 74.5 50 64V36C50 25.5 45.5 20 37 20Z'],
  '1': [46, 'M22 0H46V100H22V27L0 40V14Z'],
  '2': [72, 'M36 0C58 0 71 11 71 30 71 41 66 49 55 58L28 80H72V100H0V81L38 49C44 44 47 38 47 31 47 24 43 20 36 20 28 20 24 24.5 24 33H0C0 12 14 0 36 0Z'],
  '3': [72, 'M36 0C58 0 71 10 71 28 71 38 66 45 57 49 67 53 72 61 72 71 72 90 58 100 36 100 15 100 1 90 0 71H24C24.5 77 28.5 80 36 80 44 80 48 76.5 48 69.5 48 62.5 44 59 35 59H25V40H35C43 40 47 36.5 47 30 47 23.5 43.5 20 36 20 29 20 25 23 25 28H1C2 10 16 0 36 0Z'],
  '4': [77, 'M42 0H64V60H77V80H64V100H40V80H0V61ZM40 60V30L20 60Z'],
  '5': [71, 'M6 0H66V20H28L27 36C31 33 36 32 42 32 60 32 71 45 71 65 71 88 58 100 36 100 14 100 1 90 0 71H24C25 77 29 80 35.5 80 43.5 80 47 75 47 66 47 56.5 43 52 35.5 52 30.5 52 27 54 25.5 57H3Z'],
  '6': [73, 'M38 0H65L43 36C61 37 73 49 73 67 73 88 59 100 36.5 100S0 88 0 67C0 58 3 51 8 43ZM36.5 56C28.5 56 24 60 24 68S28.5 80 36.5 80 49 76 49 68 44.5 56 36.5 56Z'],
  '7': [70, 'M0 0H70V20L40 100H14L44 21H0Z'],
  '8': [74, 'M37 0C58 0 70 10 70 27 70 37 65 44 57 48 68 52 74 60 74 71 74 90 60 100 37 100S0 90 0 71C0 60 6 52 17 48 9 44 4 37 4 27 4 10 16 0 37 0ZM37 19C30.5 19 27.5 22.5 27.5 29S30.5 39.5 37 39.5 46.5 35.5 46.5 29 43.5 19 37 19ZM37 58C28.5 58 24 62 24 69.5S28.5 81 37 81 50 77 50 69.5 45.5 58 37 58Z'],
  '9': [73, 'M35 100H8L30 64C12 63 0 51 0 33 0 12 14 0 36.5 0S73 12 73 33C73 42 70 49 65 57ZM36.5 44C44.5 44 49 40 49 32S44.5 20 36.5 20 24 24 24 32 28.5 44 36.5 44Z'],
  ':': [32, 'M4 24H28V48H4ZM4 76H28V100H4Z'],
  '.': [32, 'M4 76H28V100H4Z'],
};
const HEIGHT = 100;
const GAP = 9;

/** Draws a time such as "1:08.21". `aspect` is its width divided by its height. */
export function drawTime(text: string): { art: SVGSVGElement; aspect: number } {
  let x = 0;
  let marks = '';
  for (const character of text) {
    const [width, path] = FIGURES[character]!;
    marks += `<path transform="translate(${x})" d="${path}"/>`;
    x += width + GAP;
  }
  const width = x - GAP;
  const art = drawing(`<svg class="result-time" viewBox="0 0 ${width} ${HEIGHT}" aria-hidden="true">${marks}</svg>`);
  return { art, aspect: width / HEIGHT };
}
