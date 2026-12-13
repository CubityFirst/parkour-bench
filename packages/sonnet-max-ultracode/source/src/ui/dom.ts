/**
 * Tiny DOM helpers shared by HUD.ts and Menu.ts (no framework, everything is built from TypeScript).
 * All text is assigned through textContent / text nodes, never innerHTML, so labels can never inject markup.
 */

/** Create an element with an optional class list and text content. */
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

/** A crisp key cap, e.g. keycap('Shift') -> <kbd class="keycap">Shift</kbd> (upper-cased by CSS). */
export function keycap(label: string): HTMLElement {
  return el('kbd', 'keycap', label);
}

export interface HintPart {
  /** true: render as a key cap, false: plain text. */
  key: boolean;
  text: string;
}

/** Matches [KEY] tokens. Brackets cannot nest; "[" without a closing "]" stays plain text. */
const TOKEN = /\[([^[\]]+)\]/g;

/**
 * Split "Hold [SHIFT] to sprint" into [{text:'Hold '}, {key, text:'SHIFT'}, {text:' to sprint'}].
 * Empty / whitespace-only tokens such as "[ ]" are kept as plain text.
 */
export function parseHintTokens(text: string): HintPart[] {
  const parts: HintPart[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const inner = (m[1] ?? '').trim();
    if (inner === '') continue; // leave "[ ]" inside the surrounding text run
    const start = m.index ?? 0;
    if (start > last) parts.push({ key: false, text: text.slice(last, start) });
    parts.push({ key: true, text: inner });
    last = start + m[0].length;
  }
  if (last < text.length) parts.push({ key: false, text: text.slice(last) });
  return parts;
}

/** Replace the children of `parent` with the parsed hint: text spans and key caps. */
export function renderHintInto(parent: HTMLElement, text: string): void {
  parent.textContent = '';
  for (const part of parseHintTokens(text)) {
    parent.appendChild(part.key ? keycap(part.text) : el('span', 'hint-text', part.text));
  }
}
