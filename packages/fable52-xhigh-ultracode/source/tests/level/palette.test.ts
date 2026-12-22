import { describe, expect, it } from 'vitest';
import { PALETTE } from '../../src/world/Palette';
import type { PaletteKey } from '../../src/world/Palette';

interface Hsv {
  /** Degrees, 0 = red. */
  hue: number;
  saturation: number;
  value: number;
}

function hsv(hex: number): Hsv {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  const max = Math.max(r, g, b);
  const spread = max - Math.min(r, g, b);
  let hue = 0;
  if (spread > 0) {
    if (max === r) hue = ((g - b) / spread) % 6;
    else if (max === g) hue = (b - r) / spread + 2;
    else hue = (r - g) / spread + 4;
    hue = (hue * 60 + 360) % 360;
  }
  return { hue, saturation: max === 0 ? 0 : spread / max, value: max / 255 };
}

/** Every colour a surface of the city is painted in. Sky, light and interface colours are not surfaces. */
const SURFACES: readonly PaletteKey[] = [
  'plaster',
  'sandstone',
  'concrete',
  'roof',
  'paver',
  'metal',
  'metalDark',
  'grate',
  'solar',
  'foliage',
  'wood',
  'street',
  'glassBronze',
  'glassSmoke',
  'facadeIvory',
  'facadeSand',
  'facadeConcrete',
  'windowDark',
  'windowWarm',
];

/** What counts as a saturated colour on screen: the measure the look of the game is audited with. */
const SIGNAL_SATURATION = 0.6;
const SIGNAL_VALUE = 0.4;

describe('colour script: one signal colour', () => {
  it('paints no surface of the city in a saturated colour: only the Wayline is one', () => {
    const teal = hsv(PALETTE.accent);
    expect(teal.saturation).toBeGreaterThanOrEqual(SIGNAL_SATURATION);
    expect(teal.value).toBeGreaterThanOrEqual(SIGNAL_VALUE);

    // The first bronze glass (0xc48a3f, saturation 0.68) fails here: whole tower faces of it
    // showed as saturated orange on a quarter of the picture, next to the teal they carry.
    const loud = SURFACES.filter((key) => {
      const colour = hsv(PALETTE[key]);
      return colour.saturation >= SIGNAL_SATURATION && colour.value >= SIGNAL_VALUE;
    });
    expect(loud).toEqual([]);
  });

  it('keeps the tower glass a brown bronze: warm, light enough to mirror the evening, half as loud as the Wayline', () => {
    const bronze = hsv(PALETTE.glassBronze);
    const teal = hsv(PALETTE.accent);

    // Still bronze: a gold-orange hue, neither grey nor dark.
    expect(bronze.hue).toBeGreaterThan(25);
    expect(bronze.hue).toBeLessThan(42);
    expect(bronze.saturation).toBeGreaterThan(0.38);
    expect(bronze.value).toBeGreaterThan(0.6);

    // Well clear of the teal, so that the Wayline is the one colour that jumps out of a frame.
    expect(bronze.saturation).toBeLessThan(0.55);
    expect(bronze.saturation).toBeLessThanOrEqual(teal.saturation * 0.55);
  });
});
