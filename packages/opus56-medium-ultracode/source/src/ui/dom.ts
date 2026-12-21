/** Tiny helpers so the interface can be built from real elements, not strings. */

type Child = Node | string;

/** Creates an element with a class and children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, className = '', ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

/** A key drawn as a key cap. Space gets its real, wide shape. */
export function keyCap(label: string): HTMLElement {
  return el('kbd', label === 'Space' ? 'key key-wide' : 'key', label);
}

/** Signed seconds with a true minus, so plus and minus take the same width. */
export function formatDelta(seconds: number): string {
  const text = Math.abs(seconds).toFixed(2);
  return `${seconds < 0 && text !== '0.00' ? '\u2212' : '+'}${text}`;
}
