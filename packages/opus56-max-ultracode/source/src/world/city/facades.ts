import { Pattern, type Finish } from '../Kit';
import { COLOR } from '../palette';
import type { Random } from './random';

export type FacadeKind = 'ribbon' | 'bands' | 'punched' | 'glass' | 'grid' | 'dark' | 'panel';

/** What a building is clad in. */
export interface Look {
  kind: FacadeKind;
  facade: Finish;
  /** Fascia, parapet and other plain trim. */
  trim: Finish;
  /** Inner side of the parapet, with its dark flashing. */
  upstand: Finish;
}

const PALE = [COLOR.white, COLOR.white, 0xecf0f4, COLOR.chalk, 0xd9e2ea, 0xcdd8e3, COLOR.mist] as const;
const DEEP = [0x2c3a47, 0x384a5b, 0x24313d] as const;

/** Chooses cladding of a given kind. `storey` stretches the pattern for buildings too far away to count floors on. */
export function chooseLook(kind: FacadeKind, random: Random, storey = 1): Look {
  const pale = random.pick(PALE);
  const seed = random.whole(1, 90);
  const b = random.range(3.4, 3.9) * storey;
  const facades: Record<FacadeKind, Finish> = {
    ribbon: { color: pale, pattern: Pattern.ribbon, a: random.range(1.5, 2.6) * storey, b, seed },
    // Unbroken strips of glass with hardly a mullion between them.
    bands: { color: pale, pattern: Pattern.ribbon, a: random.range(5, 8) * storey, b, seed },
    punched: { color: pale, pattern: Pattern.punched, a: random.range(1.9, 3) * storey, b, seed },
    glass: { color: COLOR.glass, pattern: Pattern.curtain, a: random.range(1.4, 2.2) * storey, b, seed },
    // Dark glazing in a thin pale frame.
    grid: { color: COLOR.chalk, pattern: Pattern.skylight, a: random.range(1.7, 2.4) * storey, seed },
    dark: { color: random.pick(DEEP), pattern: Pattern.ribbon, a: random.range(1.3, 1.8) * storey, b, seed },
    panel: { color: pale, pattern: Pattern.panel, a: 3.2 * storey, b: 2.8 * storey, seed },
  };
  const trim = kind === 'glass' || kind === 'grid' || kind === 'dark' ? COLOR.white : pale;
  return {
    kind,
    facade: facades[kind],
    trim: { color: trim },
    upstand: { color: trim, pattern: Pattern.parapet, a: 3 },
  };
}
