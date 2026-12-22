import { element, line } from './dom';

/** Keys that do the same job. Both are shown, since Ctrl is awkward to reach on some keyboards. */
const ALTERNATIVES: Readonly<Record<string, string>> = { CTRL: 'C' };

/**
 * Draws keys as caps. Single letters form a cluster (W A S D), longer names a
 * chord (Shift + Space), and keys with a twin show both (Ctrl / C).
 */
export function keyCaps(keys: readonly string[]): HTMLElement {
  const group = element('span', 'keys');
  const cluster = keys.every((key) => key.length === 1);
  keys.forEach((key, index) => {
    if (index > 0 && !cluster) group.append(join('+'));
    group.append(cap(key));
    const twin = ALTERNATIVES[key];
    if (twin) group.append(join('/'), cap(twin));
  });
  return group;
}

function cap(key: string): HTMLElement {
  return element('kbd', 'key', line(key));
}

function join(sign: string): HTMLElement {
  return element('span', 'keys-join line', sign);
}
