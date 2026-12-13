/**
 * Formatting and tiny DOM helpers shared by the HUD and the menus.
 * No state, no dependencies - everything here is safe to call from any UI module.
 */

/**
 * Converts seconds into whole hundredths of a second, rounding DOWN (a timer must never show
 * a time the player has not reached yet). The epsilon absorbs binary float error:
 * 0.29 * 100 === 28.999999999999996 would otherwise display as 0:00.28.
 * Negative / non-finite input is treated as zero.
 */
export function toCentiseconds(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.floor(seconds * 100 + 1e-6);
}

/** "m:ss.cc" - 83.456 -> "1:23.45", 5.2 -> "0:05.20". Minutes are not capped (75:03.45 is valid). */
export function formatTime(seconds: number): string {
  const total = toCentiseconds(seconds);
  const centis = total % 100;
  const whole = (total - centis) / 100;
  const secs = whole % 60;
  const mins = (whole - secs) / 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}.${centis < 10 ? '0' : ''}${centis}`;
}

/** Creates an element with an optional class list and text content. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** One key cap, e.g. keyCap('Shift'). Upper-casing is done in CSS. */
export function keyCap(label: string): HTMLElement {
  return el('kbd', 'rf-key', label);
}

/**
 * Renders text containing `{KEY}` tokens into `target`, replacing its previous content.
 *
 *   "{SHIFT} Sprint"        -> [SHIFT] Sprint
 *   "{W}{A}{S}{D} Move"     -> [W][A][S][D] Move      (adjacent tokens share one tight group)
 *   "{CTRL} / {C} Slide"    -> [CTRL] / [C] Slide
 *
 * Built with createElement/textContent only, so the text can never inject markup.
 */
export function renderKeyText(target: HTMLElement, text: string): void {
  target.replaceChildren();
  let group: HTMLElement | null = null;
  // split() with a capture group alternates plain text (even index) and tokens (odd index).
  text.split(/\{([^{}]+)\}/).forEach((part, index) => {
    if (index % 2 === 1) {
      if (!group) {
        group = el('span', 'rf-keys');
        target.appendChild(group);
      }
      group.appendChild(keyCap(part.trim()));
      return;
    }
    if (part.length === 0) return; // empty gap between adjacent tokens keeps the group open
    group = null;
    const label = part.trim();
    if (label) target.appendChild(el('span', 'rf-keytext', label));
  });
}
