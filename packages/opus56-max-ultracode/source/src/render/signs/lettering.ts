/**
 * Letters for the signs. The big words use letterforms drawn here, so a board
 * looks the same on every machine; only the small print relies on installed fonts.
 */

export interface Face {
  /** Width of the pen for letters given as lines. Without it, letters are outlines to fill. */
  pen?: number;
  /** Usual space between letters. */
  gap: number;
  /** Corrections to that space for pairs that would look too far apart. */
  pairs?: Readonly<Record<string, number>>;
  /**
   * Width and SVG path of each letter. Capitals stand 100 units tall on the line
   * y = 100. Lines are cut off flat at the top of the letter, which is y = 0
   * unless given, and at its foot.
   */
  letters: Readonly<Record<string, readonly [width: number, path: string, top?: number]>>;
}

/** Heavy poster capitals. */
export const BLOCK: Face = {
  gap: 8,
  pairs: { LY: -25, YA: -27, HA: -3, AL: -1, AR: -2, AT: -24, WA: -20, DV: -4, ST: -3, TR: -2 },
  letters: {
    A: [94, 'M0 100 32 0H62L94 100H68.500L62.500 80H31.500L25.500 100ZM37.500 61H56.500L47 29Z'],
    D: [86, 'M0 0H38C68 0 86 19 86 50S68 100 38 100H0ZM24 21V79H37C53 79 61 69 61 50S53 21 37 21Z'],
    E: [63, 'M0 0H62V21H24V39H57V59H24V79H63V100H0Z'],
    F: [60, 'M0 0H60V21H24V41H55V62H24V100H0Z'],
    H: [81, 'M0 0H24V39H57V0H81V100H57V60H24V100H0Z'],
    I: [24, 'M0 0H24V100H0Z'],
    K: [87, 'M0 0H24V38L56 0H85L50 42 87 100H59L34 60 24 72V100H0Z'],
    L: [61, 'M0 0H24V79H61V100H0Z'],
    M: [102, 'M0 0H31L51 53 71 0H102V100H79V37L60 86H42L23 37V100H0Z'],
    N: [84, 'M0 0H24L60 57V0H84V100H60L24 43V100H0Z'],
    O: [92, 'M46-1.500C74-1.500 92 19 92 50S74 101.500 46 101.500 0 81 0 50 18-1.500 46-1.500ZM46 20C32 20 25 31 25 50S32 80 46 80 67 69 67 50 60 20 46 20Z'],
    R: [84, 'M0 0H46C68 0 80 11 80 31 80 45 73.500 55 61 59L84 100H56.500L36 62H24V100H0ZM24 20V43H44C52 43 56 39 56 31.500 56 24 52 20 44 20Z'],
    S: [79, 'M75 31C73.500 10 60-1.500 39.500-1.500 16.500-1.500 2.500 10.500 2.500 29.500 2.500 47 13.500 54 33.500 58.500 48 61.500 53 64 53 70.500 53 77 48 80.500 40 80.500 31 80.500 25.500 76 24.500 67H0C1 89 16.500 101.500 40 101.500 64 101.500 79 89.500 79 69.500 79 51 67 44.500 46.500 40 32.500 37 27 34.500 27 28.500 27 22.500 31.500 19.500 38.500 19.500 46 19.500 50.500 23.500 51 31Z'],
    T: [77, 'M0 0H77V21H50.500V100H26.500V21H0Z'],
    U: [83, 'M0 0H24V60C24 74 30 80 41.500 80S59 74 59 60V0H83V60C83 88 67 101.500 41.500 101.500S0 88 0 60Z'],
    V: [92, 'M0 0H26L46 66 66 0H92L59 100H33Z'],
    W: [134, 'M0 0H26L40 64 54.500 0H79.500L94 64 108 0H134L107 100H81.500L67 39 52.500 100H27Z'],
    Y: [92, 'M0 0H27L46 37 65 0H92L58 62V100H34V62Z'],
  },
};

/** Small letters built from circles and straight lines. */
export const ROUND: Face = {
  pen: 17,
  gap: 11,
  pairs: { rb: -3, ta: -4, at: -5, te: -4, lv: -6, va: -9, ov: -6, ol: 1 },
  letters: {
    a: [70, 'M35 38.500A26.500 26.500 0 1 0 35 91.500 26.500 26.500 0 1 0 35 38.500ZM61.500 30V100'],
    b: [70, 'M35 38.500A26.500 26.500 0 1 0 35 91.500 26.500 26.500 0 1 0 35 38.500ZM8.500 0V100'],
    e: [70, 'M9 65H61.500A26.500 26.500 0 1 0 53.500 84'],
    i: [17, 'M8.500 30V100M8.500 1V18'],
    l: [17, 'M8.500 0V100'],
    n: [62, 'M8.500 100V30M8.500 61A22.500 22.500 0 0 1 53.500 61V100'],
    o: [70, 'M35 38.500A26.500 26.500 0 1 0 35 91.500 26.500 26.500 0 1 0 35 38.500Z'],
    r: [43, 'M8.500 100V30M8.500 65A26.500 26.500 0 0 1 35 38.500H43'],
    s: [54, 'M46 49C42 42 36 38.500 27.500 38.500 17 38.500 10.500 43 10.500 50.500 10.500 58.500 17.500 61.500 27.500 64 38.500 66.500 45.500 70 45.500 78.500 45.500 86.500 38 91.500 27.500 91.500 18 91.500 11 87.500 7 80'],
    t: [43, 'M19 8V100M0 38.500H43'],
    v: [66, 'M3 14 33 93 63 14', 30],
  },
};

/** Fine, wide capitals. */
export const FINE: Face = {
  pen: 7,
  gap: 34,
  letters: {
    A: [90, 'M-2 110 45-6 92 110M17 69H73'],
    D: [84, 'M3.500 3.500H34A46.500 46.500 0 0 1 34 96.500H3.500Z'],
    E: [58, 'M58 3.500H3.500V96.500H58M3.500 49H52'],
    I: [7, 'M3.500 0V100'],
    M: [98, 'M3.500 100V-8L49 78 94.500-8V100'],
    N: [82, 'M3.500 100V-8L78.500 108V0'],
    R: [64, 'M3.500 100V3.500H35A23 23 0 0 1 35 49.500H3.500M33 49.500 66 108'],
  },
};

/** Thick-and-thin capitals with hairline feet. */
export const SERIF: Face = {
  gap: 22,
  pairs: { PA: -20, AL: -4, LA: -10, AS: -4 },
  letters: {
    A: [92, 'M48 0 81 96H92V100H53V96H62L51.500 65H23.500L13.500 96H24V100H0V96H9L42 0ZM25 61H50L37.700 23Z'],
    L: [66, 'M0 0H39V4H28V96H43C55 96 60.500 87 62 70H66L65 100H0V96H10V4H0Z'],
    P: [74, 'M0 0H42C62 0 74 10 74 28S62 57 42 57H28V96H40V100H0V96H10V4H0ZM28 4V53H39C50.500 53 55 44.500 55 28.500S50.500 4 39 4Z'],
    S: [62, 'M55 0V32H51C48.500 14 41 3 28.500 3 19.500 3 14 8 14 16 14 25.500 20.500 29.500 35 36 53 44 62 53 62 70 62 89 49 101.500 30.500 101.500 22.500 101.500 17 99 12 96 9.500 94.500 8 95.500 6.500 100H3V65H7C9.500 85 17.500 98 31 98 40.500 98 46.500 92 46.500 83 46.500 73 39.500 68.500 24.500 61.500 8 54 0 45 0 29 0 10.500 11.500-1.500 28-1.500 34.500-1.500 40 .5 44 3 47.500 5 49.500 4.500 51 0Z'],
  },
};

export interface WordPlacement {
  /** Left end of the word, or its middle or right end if `align` says so. */
  x: number;
  /** The line the letters stand on. */
  y: number;
  /** Exact width to fill. The height follows from it. */
  width: number;
  align?: 'left' | 'centre' | 'right';
  /** Replaces the face's usual spacing. */
  gap?: number;
  /** Replaces the face's usual pen width. */
  pen?: number;
  /** Sideways lean, as a share of the height. */
  slant?: number;
}

/** Draws a word in the current fill colour. */
export function drawWord(g: CanvasRenderingContext2D, face: Face, word: string, placement: WordPlacement): void {
  const { x, y, width, align = 'left', slant = 0 } = placement;
  const gap = placement.gap ?? face.gap;
  const pen = placement.pen ?? face.pen;
  const letters = [...word].map((letter, i) => {
    const drawn = face.letters[letter];
    if (!drawn) throw new Error(`No "${letter}" in this face`);
    const next = word[i + 1];
    const [advance, path, top = 0] = drawn;
    return { path: new Path2D(path), top, advance: next ? advance + gap + (face.pairs?.[letter + next] ?? 0) : advance };
  });
  const natural = letters.reduce((sum, { advance }) => sum + advance, 0);
  const scale = width / natural;
  const left = align === 'left' ? x : align === 'centre' ? x - width / 2 : x - width;

  g.save();
  g.transform(scale, 0, -slant * scale, scale, left + slant * scale * 100, y - scale * 100);
  g.strokeStyle = g.fillStyle;
  g.lineCap = 'butt';
  g.lineJoin = 'miter';
  g.miterLimit = 20;
  for (const { path, top, advance } of letters) {
    if (pen) {
      g.save();
      g.beginPath();
      g.rect(-100, top, 400, 100 - top);
      g.clip();
      g.lineWidth = pen;
      g.stroke(path);
      g.restore();
    } else {
      g.fill(path);
    }
    g.translate(advance, 0);
  }
  g.restore();
}

/** Faces with the same measurements on Windows, macOS and Linux, so the small print barely changes between them. */
const CAPTION_FONTS = '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", "Nimbus Sans", sans-serif';

export interface CaptionPlacement {
  x: number;
  y: number;
  /** Exact width to fill, whichever font turns up. */
  width: number;
  align?: 'left' | 'centre' | 'right';
  weight?: 400 | 700;
  /** Extra space between letters, as a share of the type size. */
  spacing?: number;
}

/** One line of small print in the current fill colour. */
export function drawCaption(g: CanvasRenderingContext2D, text: string, placement: CaptionPlacement): void {
  const { x, y, width, align = 'left', weight = 700, spacing = 0 } = placement;
  g.save();
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = `${weight} 100px ${CAPTION_FONTS}`;
  const letters = [...text];
  // Measuring what comes before each letter keeps the font's own kerning.
  const starts = letters.map((_, i) => g.measureText(text.slice(0, i)).width + i * spacing * 100);
  const natural = g.measureText(text).width + (letters.length - 1) * spacing * 100;
  const scale = width / natural;
  g.translate(align === 'left' ? x : align === 'centre' ? x - width / 2 : x - width, y);
  g.scale(scale, scale);
  if (spacing === 0) g.fillText(text, 0, 0);
  else letters.forEach((letter, i) => g.fillText(letter, starts[i]!, 0));
  g.restore();
}
