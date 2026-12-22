/**
 * The finish panel against the menu's scrim, worked out from src/styles/main.css.
 *
 * The splits table ends in a column of small dim figures at the panel's right edge, and the
 * view behind the finish screen is the teal finish pad. The scrim has to be at full strength
 * under all of the panel, at every window size, and still leave the view to its right open.
 */
import { describe, expect, it } from 'vitest';
import {
  alphaAt,
  cssLength,
  cssRule,
  cssValue,
  findCssRule,
  gradientStops,
  readStylesheet,
  rootFontSize,
  splitTopLevel,
  withCustomProperties,
  type LengthContext,
  type Viewport,
} from './support/stylesheet';

const CSS = readStylesheet();

const WINDOWS: readonly Viewport[] = [
  { width: 1024, height: 600 },
  { width: 1280, height: 720 },
  { width: 1280, height: 1024 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
  { width: 3440, height: 1440 },
];

function required(rule: string, property: string): string {
  const value = cssValue(rule, property);
  if (value === null) throw new Error(`the rule has no "${property}"`);
  return value;
}

/** How a menu screen is laid out in a window: its panel's edges and the scrim's opacity along x. */
function layOut(css: string, screen: string, viewport: Viewport) {
  const shared = cssRule(css, '.menu__scrim');
  // The screen's own scrim rule wins over the shared one, as in the cascade.
  const own = findCssRule(css, `.menu[data-screen='${screen}'] .menu__scrim`) ?? '';
  const context: LengthContext = {
    viewport,
    rem: rootFontSize(css, viewport),
    properties: withCustomProperties(own, withCustomProperties(shared, withCustomProperties(cssRule(css, '.menu')))),
  };

  const padding = splitTopLevel(required(cssRule(css, '.menu__screen'), 'padding'), ' ');
  const gutter = cssLength(padding[1], context);
  const panelWidth = Math.min(cssLength(required(cssRule(css, '.menu__panel'), 'width'), context), viewport.width - 2 * gutter);

  const stops = gradientStops(cssValue(own, 'background') ?? required(shared, 'background'), context);
  const shift = /^translateX\((.+)\)$/.exec(cssValue(own, 'transform') ?? '');
  const scrimLeft = cssLength(required(shared, 'left'), context) + (shift ? cssLength(shift[1], context) : 0);

  return {
    rem: context.rem,
    panelLeft: gutter,
    panelRight: gutter + panelWidth,
    scrimAlphaAt: (x: number): number => alphaAt(stops, x - scrimLeft),
  };
}

describe('finish screen scrim', () => {
  it('reads the layout the stylesheet documents (15px rem and a 26rem panel at 1280x720)', () => {
    const layout = layOut(CSS, 'finish', { width: 1280, height: 720 });
    expect(layout.rem).toBeCloseTo(15, 2);
    expect(layout.panelLeft).toBeCloseTo(83.2, 1);
    expect(layout.panelRight).toBeCloseTo(473.2, 1);
  });

  it.each(WINDOWS)('is at full strength under the whole splits table at $width x $height', (viewport) => {
    const layout = layOut(CSS, 'finish', viewport);
    const full = layout.scrimAlphaAt(0);
    expect(full).toBeGreaterThanOrEqual(0.85);
    expect(layout.scrimAlphaAt(layout.panelLeft)).toBe(full);
    // The Section column ends at the panel's edge: the full strength has to reach past it.
    expect(layout.scrimAlphaAt(layout.panelRight)).toBe(full);
    expect(layout.scrimAlphaAt(layout.panelRight + layout.rem)).toBe(full);
  });

  it.each(WINDOWS)('leaves the view right of the panel open at $width x $height', (viewport) => {
    const layout = layOut(CSS, 'finish', viewport);
    const halfWayToTheEdge = (layout.panelRight + viewport.width) / 2;
    expect(layout.scrimAlphaAt(halfWayToTheEdge)).toBeLessThanOrEqual(0.1);
    expect(layout.scrimAlphaAt(viewport.width * 0.8)).toBe(0);
  });
});
