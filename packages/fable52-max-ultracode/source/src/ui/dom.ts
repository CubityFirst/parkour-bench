/**
 * Small DOM helpers shared by the menus and the HUD. The interface is plain elements and CSS
 * classes; every colour, size and motion lives in src/styles/main.css.
 */

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** Create an element with a class name and, optionally, text content. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Create an SVG element with the given attributes. */
export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number>> = {},
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const name in attributes) node.setAttribute(name, String(attributes[name]));
  return node;
}

/** Append several children and return the parent, so trees can be built as expressions. */
export function add<T extends Element>(parent: T, ...children: Array<Node | null>): T {
  for (const child of children) if (child) parent.appendChild(child);
  return parent;
}

let lastId = 0;

/** Document-unique id for wiring labels to their controls. */
export function uniqueId(prefix: string): string {
  lastId += 1;
  return `${prefix}-${lastId}`;
}

/** Two-digit stop number for a zero-based checkpoint index: 0 becomes "01". */
export function stopNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

const NUMBER_ONLY_NAME = /^(?:(?:stop|checkpoint|no\.?)\s*)?#?\s*\d+$/i;

/**
 * The name a stop goes by, or null when it has none of its own: an empty name, or one that is only
 * a number ("7", "Stop 07", "No. 7"). The interface numbers every stop itself, so a name like that
 * would only put a number on screen twice ("02 STOP 02").
 */
export function ownStopName(name: string): string | null {
  const trimmed = name.trim();
  return trimmed === '' || NUMBER_ONLY_NAME.test(trimmed) ? null : trimmed;
}

/**
 * A time difference with a true minus sign, which is as wide as the plus sign and so keeps
 * columns of differences aligned.
 */
export function signedDelta(formatted: string): string {
  return formatted.startsWith('-') ? '\u2212' + formatted.slice(1) : formatted;
}
