/** Tiny helpers for building the interface without a framework. */

type Child = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  for (const child of children) {
    if (child) element.append(child);
  }
  return element;
}

const SVG = 'http://www.w3.org/2000/svg';

export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number> = {},
  ...children: SVGElement[]
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  element.append(...children);
  return element;
}

/** Key names drawn as caps, such as "Ctrl or C". */
export function keycaps(keys: readonly string[], joiner = 'or'): HTMLSpanElement {
  const group = el('span', 'keys');
  keys.forEach((key, i) => {
    if (i > 0 && joiner) group.append(el('span', 'keys-or', joiner));
    group.append(el('kbd', '', key));
  });
  return group;
}

/** The arrow marks that are painted on the roofs. */
export function chevrons(count = 3): SVGSVGElement {
  const icon = svg('svg', { viewBox: `0 0 ${count * 12 + 2} 20`, class: 'chevrons', 'aria-hidden': 'true' });
  for (let i = 0; i < count; i++) {
    const x = i * 12;
    icon.append(svg('path', { d: `M${x} 1h5.5l7 9-7 9H${x}l7-9z` }));
  }
  return icon;
}
