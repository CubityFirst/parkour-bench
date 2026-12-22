/** Small DOM helpers shared by the HUD and the menus. Text always goes in as text, never as markup. */

export type Child = Node | string | null | undefined | false;

/** Create an element with a class list and children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child);
  }
  return node;
}

/** One keyboard key cap. */
export const keyCap = (label: string): HTMLElement => el('kbd', 'key', label);

/** Text in which key names written as [Key] become key caps. */
export function richText(text: string): Node[] {
  const out: Node[] = [];
  const parts = text.split(/\[([^\]]+)\]/);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;
    out.push(i % 2 === 1 ? keyCap(part) : document.createTextNode(part));
  }
  return out;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Forward arrow used on primary buttons. */
export function arrowIcon(className: string): SVGSVGElement {
  const root = document.createElementNS(SVG_NS, 'svg');
  root.setAttribute('class', className);
  root.setAttribute('viewBox', '0 0 24 24');
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('focusable', 'false');
  const shape = document.createElementNS(SVG_NS, 'path');
  shape.setAttribute('d', 'M4 12h15M13 5l7 7-7 7');
  root.appendChild(shape);
  return root;
}
