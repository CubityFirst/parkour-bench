/** Small DOM helpers shared by the HUD and the menus. */

type Child = Node | string;

/** Creates an element with a class name and children. */
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

/** Parses a piece of static SVG markup. Never pass anything dynamic that is not a number. */
export function svg(markup: string): SVGElement {
  const template = document.createElement('template');
  template.innerHTML = markup;
  return template.content.firstElementChild as SVGElement;
}

const MOUSE_ICON =
  '<svg viewBox="0 0 16 22" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="19" rx="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 5h2v5H7z" fill="currentColor"/></svg>';

/** A key cap. "Mouse" is drawn as a mouse. */
export function keyCap(name: string): HTMLElement {
  const cap = element('kbd', 'key');
  if (name === 'Mouse') {
    cap.classList.add('key-mouse');
    cap.append(svg(MOUSE_ICON), element('span', 'visually-hidden', name));
  } else {
    cap.textContent = name;
  }
  return cap;
}
