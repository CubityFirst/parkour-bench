/**
 * Just enough of a CSS reader for the shell tests to check what src/styles/main.css lays out:
 * there is no CSS engine under Vitest (it even hands an imported stylesheet over as an empty
 * string), so the file is read as text and the few rules a test cares about are worked out
 * by hand for a given window size.
 */
import { readFileSync } from 'node:fs';

/** src/styles/main.css without its comments. */
export function readStylesheet(): string {
  return readFileSync(new URL('../../../src/styles/main.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

/** The declarations of the rule with exactly this selector, or null when there is none. */
export function findCssRule(css: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(css);
  return match ? match[1] : null;
}

/** The declarations of the rule with exactly this selector. */
export function cssRule(css: string, selector: string): string {
  const rule = findCssRule(css, selector);
  if (rule === null) throw new Error(`main.css has no rule "${selector}"`);
  return rule;
}

/** The value a rule gives a property (or a custom property), or null. */
export function cssValue(rule: string, property: string): string | null {
  for (const declaration of rule.split(';')) {
    const colon = declaration.indexOf(':');
    if (colon >= 0 && declaration.slice(0, colon).trim() === property) return declaration.slice(colon + 1).trim();
  }
  return null;
}

export interface Viewport {
  width: number;
  height: number;
}

/** What a length is measured against. */
export interface LengthContext {
  viewport: Viewport;
  /** The root font size in px. */
  rem: number;
  /** Custom properties in reach, by name (`--menu-gutter`). */
  properties: ReadonlyMap<string, string>;
}

/** Splits at the separators (commas, or the spaces of a shorthand) that are not inside brackets. */
export function splitTopLevel(list: string, separator: ',' | ' ' = ','): string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < list.length; i++) {
    const char = list[i];
    if (char === '(') depth++;
    else if (char === ')') depth--;
    else if (char === separator && depth === 0) {
      parts.push(list.slice(from, i).trim());
      from = i + 1;
    }
  }
  parts.push(list.slice(from).trim());
  return parts.filter((part) => part !== '');
}

/** Text between the bracket at `open` and the one that closes it. */
function bracketed(text: string, open: number): string {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return text.slice(open + 1, i);
  }
  throw new Error(`unbalanced brackets in "${text}"`);
}

/**
 * A CSS length in px: numbers in px / rem / vw / vh, sums and differences, calc(), min(),
 * max(), clamp() and var(). Anything else throws, so a rule that outgrows this is noticed.
 */
export function cssLength(expression: string, context: LengthContext): number {
  const text = expression.trim();
  let at = 0;

  const term = (): number => {
    while (text[at] === ' ') at++;
    const rest = text.slice(at);
    const call = /^(calc|min|max|clamp|var)\(/.exec(rest);
    if (call) {
      const inner = bracketed(text, at + call[1].length);
      at += call[1].length + inner.length + 2;
      if (call[1] === 'var') {
        const value = context.properties.get(inner.trim());
        if (value === undefined) throw new Error(`no custom property ${inner.trim()}`);
        return cssLength(value, context);
      }
      const values = splitTopLevel(inner).map((part) => cssLength(part, context));
      if (call[1] === 'min') return Math.min(...values);
      if (call[1] === 'max') return Math.max(...values);
      if (call[1] === 'clamp') return Math.max(values[0], Math.min(values[1], values[2]));
      return values[0];
    }
    const number = /^(-?\d*\.?\d+)(px|rem|vw|vh)?/.exec(rest);
    if (!number) throw new Error(`cannot read the length "${rest}" in "${text}"`);
    at += number[0].length;
    const value = Number(number[1]);
    switch (number[2]) {
      case 'rem':
        return value * context.rem;
      case 'vw':
        return (value * context.viewport.width) / 100;
      case 'vh':
        return (value * context.viewport.height) / 100;
      default:
        return value;
    }
  };

  let total = term();
  for (;;) {
    const operator = /^\s+([+-])\s+/.exec(text.slice(at));
    if (!operator) break;
    at += operator[0].length;
    total += operator[1] === '+' ? term() : -term();
  }
  if (text.slice(at).trim() !== '') throw new Error(`cannot read "${text.slice(at)}" in "${text}"`);
  return total;
}

/** The root font size (the fluid `rem`) the stylesheet gives a window, in px. */
export function rootFontSize(css: string, viewport: Viewport): number {
  const value = cssValue(cssRule(css, 'html'), 'font-size');
  if (value === null) throw new Error('the html rule has no font-size');
  return cssLength(value, { viewport, rem: 0, properties: new Map() });
}

/** The custom properties a rule declares, added to (and overriding) the ones given. */
export function withCustomProperties(rule: string, base: ReadonlyMap<string, string> = new Map()): Map<string, string> {
  const properties = new Map(base);
  for (const declaration of rule.split(';')) {
    const colon = declaration.indexOf(':');
    const name = declaration.slice(0, Math.max(colon, 0)).trim();
    if (name.startsWith('--')) properties.set(name, declaration.slice(colon + 1).trim());
  }
  return properties;
}

export interface GradientStop {
  /** Distance from the gradient's start, px. */
  at: number;
  alpha: number;
}

/** The stops of a one-colour `linear-gradient(90deg, rgb(... / alpha) position, ...)`. */
export function gradientStops(background: string, context: LengthContext): GradientStop[] {
  const open = background.indexOf('linear-gradient(');
  if (open < 0) throw new Error(`not a linear gradient: "${background}"`);
  const [direction, ...stops] = splitTopLevel(bracketed(background, open + 'linear-gradient'.length));
  if (direction !== '90deg') throw new Error(`expected a left-to-right gradient, got "${direction}"`);
  return stops.map((stop) => {
    const match = /^rgb\([^/]*\/\s*([\d.]+)\s*\)\s+(.+)$/.exec(stop);
    if (!match) throw new Error(`cannot read the gradient stop "${stop}"`);
    return { at: cssLength(match[2], context), alpha: Number(match[1]) };
  });
}

/** The gradient's opacity at a distance from its start. */
export function alphaAt(stops: readonly GradientStop[], at: number): number {
  if (at <= stops[0].at) return stops[0].alpha;
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1];
    const to = stops[i];
    if (at <= to.at) return to.at === from.at ? to.alpha : from.alpha + ((to.alpha - from.alpha) * (at - from.at)) / (to.at - from.at);
  }
  return stops[stops.length - 1].alpha;
}
