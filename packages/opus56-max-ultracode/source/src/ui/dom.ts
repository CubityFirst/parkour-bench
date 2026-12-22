/** Creates an element with a class name and children in one go. */
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K, className = '', ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

/** A line of text that is centred by its capitals; see `.line` in main.css. */
export function line(...children: (Node | string)[]): HTMLElement {
  return element('span', 'line', ...children);
}

/** Parses a snippet of trusted, hand-written SVG. */
export function drawing(markup: string): SVGSVGElement {
  const holder = document.createElement('div');
  holder.innerHTML = markup;
  return holder.firstElementChild as SVGSVGElement;
}

let lastId = 0;

/** A document-wide unique id, for tying labels and descriptions to controls. */
export function uniqueId(prefix: string): string {
  lastId += 1;
  return `${prefix}-${lastId}`;
}
