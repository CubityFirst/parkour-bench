/**
 * The drawn parts of the identity: the stacked wordmark with "the skip" cut through it, "the
 * strip" (circles on a line) and the four route marks that are painted on the course.
 *
 * Everything here is built from rectangles and circles only. Shapes carry class names and take
 * their colours from the style sheet.
 */
import { GAME } from '../core/Meta';
import { add, el, svgEl } from './dom';

/** The four marks of the line: the pattern says what to do with the thing it is painted on. */
export type RouteMark = 'along' | 'over' | 'under' | 'through';

/** Side of the square the route marks are drawn in. */
const TILE = 48;

/**
 * The wordmark: the title split into two stacked rows of equal width. The skip itself is drawn by
 * the style sheet as a thin band of the ground colour laid over every letter.
 */
export function createWordmark(): HTMLElement {
  const title = GAME.title;
  const half = Math.ceil(title.length / 2);
  const mark = el('h1', 'wordmark');
  // Letters are separate boxes so both rows can be justified to the same width; the label keeps
  // the title in one piece for screen readers.
  mark.setAttribute('aria-label', title);
  for (const word of [title.slice(0, half), title.slice(half)]) {
    const row = el('span', 'wordmark-row');
    row.setAttribute('aria-hidden', 'true');
    for (const letter of word) row.appendChild(el('span', 'wordmark-letter', letter));
    mark.appendChild(row);
  }
  return mark;
}

/** The strip as a brand ornament: stops on a line, alternately served (filled) and skipped (open). */
export function createStrip(stops: number): HTMLElement {
  const strip = el('div', 'strip');
  strip.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < stops; i++) {
    strip.appendChild(el('span', i % 2 === 0 ? 'strip-stop is-served' : 'strip-stop'));
  }
  return strip;
}

/** A square of route enamel carrying one of the four marks, as painted on the course. */
export function createMarkTile(mark: RouteMark): HTMLElement {
  const tile = el('span', 'mark-tile');
  tile.setAttribute('aria-hidden', 'true');
  const drawing = svgEl('svg', { viewBox: `0 0 ${TILE} ${TILE}`, focusable: 'false' });

  if (mark === 'along') {
    // Dashes parallel to travel, three units on and one off, running off both edges of the tile.
    const on = 18;
    const off = 6;
    for (let x = -on / 2; x < TILE; x += on + off) {
      drawing.appendChild(svgEl('rect', { class: 'mark-paint', x, y: TILE / 2 - 2, width: on, height: 4 }));
    }
  } else if (mark === 'over') {
    // One bar across travel, just below the top edge of the thing to get over.
    drawing.appendChild(svgEl('rect', { class: 'mark-paint', x: 0, y: 8, width: TILE, height: 6 }));
  } else if (mark === 'under') {
    // A fringe of ticks hanging at the lower edge of the thing to get under.
    const pitch = 12;
    for (let x = 4; x < TILE; x += pitch) {
      drawing.appendChild(svgEl('rect', { class: 'mark-paint', x, y: TILE - 12, width: 4, height: 12 }));
    }
  } else {
    // A ring: its stroke is a fifth of its outer diameter, as on the course.
    const outer = 28;
    const stroke = outer / 5;
    drawing.appendChild(
      svgEl('circle', {
        class: 'mark-ring',
        cx: TILE / 2,
        cy: TILE / 2,
        r: (outer - stroke) / 2,
        'stroke-width': stroke,
      }),
    );
  }
  return add(tile, drawing);
}

/** The crosshair: a small ring whose centre fills with route colour when E would do something. */
export function createCrosshair(): SVGSVGElement {
  const size = 12;
  const centre = size / 2;
  const drawing = svgEl('svg', { class: 'hud-crosshair', viewBox: `0 0 ${size} ${size}`, focusable: 'false' });
  drawing.setAttribute('aria-hidden', 'true');
  // Outer diameter 8 with a 1.5 stroke, inside a 1 px outline that keeps it visible on pale walls.
  drawing.appendChild(svgEl('circle', { class: 'hud-crosshair-outline', cx: centre, cy: centre, r: 4.5 }));
  drawing.appendChild(svgEl('circle', { class: 'hud-crosshair-ring', cx: centre, cy: centre, r: 3.25 }));
  drawing.appendChild(svgEl('circle', { class: 'hud-crosshair-centre', cx: centre, cy: centre, r: 2.5 }));
  return drawing;
}
