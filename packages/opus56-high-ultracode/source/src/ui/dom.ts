type Child = Node | string;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  return element;
}

/** Parses trusted, hand-written SVG markup from this code base. */
export function svg(viewBox: string, className: string, markup: string): SVGSVGElement {
  const element = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  element.setAttribute('viewBox', viewBox);
  element.setAttribute('class', className);
  element.setAttribute('aria-hidden', 'true');
  element.innerHTML = markup;
  return element;
}

export function keyCaps(keys: readonly string[]): HTMLElement {
  return el('span', 'keys', ...keys.map((key) => el('kbd', key.length > 1 ? 'key key--wide' : 'key', key)));
}
