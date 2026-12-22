/**
 * Every texture in the game, painted on 2D canvases at startup. Textures are cached by
 * name, shared between the course and the city, and released by disposeTextures().
 */
import * as THREE from 'three';
import { createRandom, type Random } from './random';

/** Size in metres covered by one repeat of each tiling texture: [width, height]. */
export const TILE = {
  roof: [8, 8],
  concrete: [6, 6],
  facade: [12.8, 14],
  curtain: [6.4, 7],
  redPanel: [2.4, 2.4],
  louvre: [1, 1],
  grate: [1, 1],
  cityRoof: [12, 12],
} as const;

/** Facade variants used by both the course buildings and the city. */
export const FACADE_STYLES = ['ribbon', 'punched', 'banded', 'fins', 'accent'] as const;
export type FacadeStyle = (typeof FACADE_STYLES)[number];

const cache = new Map<string, THREE.Texture>();

export function disposeTextures(): void {
  for (const texture of cache.values()) texture.dispose();
  cache.clear();
}

type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number, random: Random) => void;

function canvasTexture(name: string, width: number, height: number, paint: Paint, repeat = true): THREE.Texture {
  let texture = cache.get(name);
  if (texture) return texture;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const seed = [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) | 0, 7);
  paint(canvas.getContext('2d')!, width, height, createRandom(seed));
  texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  cache.set(name, texture);
  return texture;
}

function fill(ctx: CanvasRenderingContext2D, style: string | CanvasGradient, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = style;
  ctx.fillRect(x, y, w, h);
}

/** Soft blotches and speckle that keep big flat surfaces from looking like plastic. */
function weather(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  random: Random,
  { blotches = 40, speckle = 2500, dark = '60,75,95', strength = 0.06 } = {},
): void {
  for (let i = 0; i < blotches; i++) {
    const x = random.next() * width;
    const y = random.next() * height;
    const radius = random.range(width * 0.03, width * 0.16);
    // Draw wrapped copies so the tile stays seamless.
    for (const dx of [-width, 0, width]) {
      for (const dy of [-height, 0, height]) {
        if (x + dx + radius < 0 || x + dx - radius > width || y + dy + radius < 0 || y + dy - radius > height) continue;
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, radius);
        g.addColorStop(0, `rgba(${dark},${strength})`);
        g.addColorStop(1, `rgba(${dark},0)`);
        fill(ctx, g, x + dx - radius, y + dy - radius, radius * 2, radius * 2);
      }
    }
  }
  for (let i = 0; i < speckle; i++) {
    const shade = random.chance(0.5) ? `rgba(255,255,255,0.35)` : `rgba(${dark},0.12)`;
    fill(ctx, shade, random.next() * width, random.next() * height, 2, 2);
  }
}

/** White roof deck: 2 m panels with seams, grime and water streaks. */
export function roofTexture(): THREE.Texture {
  return canvasTexture('roof', 1024, 1024, (ctx, w, h, random) => {
    fill(ctx, '#d7dce3', 0, 0, w, h);
    const panel = w / 4;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const tone = random.int(-8, 5);
        fill(ctx, `rgb(${213 + tone},${218 + tone},${226 + tone})`, i * panel, j * panel, panel, panel);
      }
    }
    weather(ctx, w, h, random, { blotches: 60, speckle: 5500, strength: 0.07 });
    // Seams: a dark joint with a bright chamfer beside it, strong enough to streak past at speed.
    for (let i = 0; i <= 4; i++) {
      fill(ctx, 'rgba(74,90,116,0.66)', i * panel - 3, 0, 5, h);
      fill(ctx, 'rgba(255,255,255,0.8)', i * panel + 2, 0, 3, h);
      fill(ctx, 'rgba(74,90,116,0.66)', 0, i * panel - 3, w, 5);
      fill(ctx, 'rgba(255,255,255,0.8)', 0, i * panel + 2, w, 3);
    }
    // Fixing screws in the panel corners.
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        for (const [dx, dy] of [[18, 18], [panel - 22, 18], [18, panel - 22], [panel - 22, panel - 22]]) {
          fill(ctx, 'rgba(70,86,110,0.5)', i * panel + dx, j * panel + dy, 5, 5);
        }
      }
    }
    // Streaks left by draining water.
    for (let i = 0; i < 16; i++) {
      const x = random.next() * w;
      const y = random.next() * h;
      fill(ctx, 'rgba(90,100,112,0.09)', x, y, random.range(30, 140), random.range(3, 9));
    }
  });
}

/** Off-white concrete cladding with faint panel joints and rain streaks. */
export function concreteTexture(): THREE.Texture {
  return canvasTexture('concrete', 512, 512, (ctx, w, h, random) => {
    fill(ctx, '#e4e6e8', 0, 0, w, h);
    weather(ctx, w, h, random, { blotches: 36, speckle: 3000, strength: 0.07 });
    for (let i = 0; i < 40; i++) {
      const x = random.next() * w;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(90,105,125,0.10)');
      g.addColorStop(random.range(0.2, 0.8), 'rgba(90,105,125,0)');
      fill(ctx, g, x, 0, random.range(2, 7), h);
    }
    for (let i = 0; i < 3; i++) {
      fill(ctx, 'rgba(100,116,138,0.45)', (i * w) / 3, 0, 2, h);
      fill(ctx, 'rgba(100,116,138,0.45)', 0, (i * h) / 3, w, 2);
      fill(ctx, 'rgba(255,255,255,0.7)', 0, (i * h) / 3 + 2, w, 2);
    }
  });
}

/** One pane of glass with a sky reflection baked in, so it reads even without lighting. */
function pane(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, random: Random): void {
  const roll = random.next();
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  if (roll < 0.08) {
    g.addColorStop(0, '#d5e6f2');
    g.addColorStop(1, '#8fb3d4');
  } else if (roll < 0.3) {
    g.addColorStop(0, '#6f9cca');
    g.addColorStop(1, '#2f5684');
  } else {
    g.addColorStop(0, '#47709f');
    g.addColorStop(0.55, '#223d60');
    g.addColorStop(1, '#1a2c46');
  }
  fill(ctx, g, x, y, w, h);
  // Window head casts a shadow onto the recessed glass.
  fill(ctx, 'rgba(8,16,32,0.45)', x, y, w, Math.max(2, h * 0.09));
}

/**
 * Office facade: 4 bays by 4 floors. `style` picks ribbon windows, punched windows,
 * strong horizontal bands, vertical fins or the orange accent cladding.
 */
export function facadeTexture(style: FacadeStyle): THREE.Texture {
  return canvasTexture(`facade-${style}`, 512, 512, (ctx, w, h, random) => {
    const bay = w / 4;
    const floor = h / 4;
    fill(ctx, '#e6e9ec', 0, 0, w, h);
    weather(ctx, w, h, random, { blotches: 20, speckle: 1200, strength: 0.05 });
    for (let j = 0; j < 4; j++) {
      const y = j * floor;
      if (style === 'ribbon') {
        for (let i = 0; i < 16; i++) pane(ctx, (i * w) / 16, y + floor * 0.34, w / 16, floor * 0.54, random);
        for (let i = 0; i < 16; i++) fill(ctx, '#c9d1da', (i * w) / 16, y + floor * 0.34, 3, floor * 0.54);
        fill(ctx, '#ffffff', 0, y + floor * 0.88, w, 5);
        fill(ctx, 'rgba(60,78,104,0.4)', 0, y + floor * 0.93, w, 3);
      } else if (style === 'punched') {
        for (let i = 0; i < 8; i++) {
          const x = (i * w) / 8 + 10;
          fill(ctx, '#aeb8c4', x - 3, y + floor * 0.24 - 3, w / 8 - 14, floor * 0.56 + 6);
          pane(ctx, x, y + floor * 0.24, w / 8 - 20, floor * 0.56, random);
          fill(ctx, '#ffffff', x - 3, y + floor * 0.8, w / 8 - 14, 4);
        }
        fill(ctx, 'rgba(60,78,104,0.22)', 0, y + floor - 3, w, 3);
      } else if (style === 'banded') {
        for (let i = 0; i < 24; i++) pane(ctx, (i * w) / 24, y + floor * 0.48, w / 24, floor * 0.52, random);
        for (let i = 0; i < 24; i++) fill(ctx, '#5a6b80', (i * w) / 24, y + floor * 0.48, 2, floor * 0.52);
        fill(ctx, '#f4f6f8', 0, y, w, floor * 0.42);
        fill(ctx, '#9da9b8', 0, y + floor * 0.42, w, floor * 0.06);
      } else if (style === 'fins') {
        for (let i = 0; i < 16; i++) pane(ctx, (i * w) / 16, y, w / 16, floor, random);
        fill(ctx, '#d8dde3', 0, y + floor * 0.86, w, floor * 0.14);
      } else {
        for (let i = 0; i < 12; i++) pane(ctx, (i * w) / 12, y + floor * 0.36, w / 12, floor * 0.5, random);
        for (let i = 0; i < 12; i++) fill(ctx, '#dfe4e9', (i * w) / 12, y + floor * 0.36, 4, floor * 0.5);
        if (j === 1) {
          fill(ctx, '#f08a1d', 0, y + floor * 0.04, w, floor * 0.28);
          for (let i = 0; i < 8; i++) fill(ctx, 'rgba(120,50,0,0.35)', (i * w) / 8, y + floor * 0.04, 2, floor * 0.28);
        }
      }
    }
    if (style === 'fins') {
      for (let i = 0; i < 8; i++) {
        const x = (i * w) / 8 + 4;
        fill(ctx, '#f3f5f7', x, 0, 13, h);
        fill(ctx, 'rgba(30,45,70,0.5)', x + 13, 0, 5, h);
      }
    }
    // Columns between bays.
    if (style === 'ribbon' || style === 'punched') {
      fill(ctx, '#eef0f2', 0, 0, bay * 0.05, h);
      fill(ctx, 'rgba(60,78,104,0.35)', bay * 0.05, 0, 2, h);
    }
  });
}

/** Blue curtain-wall glass: 8 slim panes by 2 floors, with soft reflections of the sky. */
export function curtainTexture(): THREE.Texture {
  return canvasTexture('curtain', 512, 512, (ctx, w, h, random) => {
    const panes = 8;
    const floor = h / 2;
    for (let j = 0; j < 2; j++) {
      const y = j * floor;
      const g = ctx.createLinearGradient(0, y, 0, y + floor);
      g.addColorStop(0, '#3567a4');
      g.addColorStop(0.75, '#5b8fc6');
      g.addColorStop(1, '#4a7fb9');
      fill(ctx, g, 0, y, w, floor);
      for (let i = 0; i < panes; i++) {
        const tone = random.range(-1, 1);
        fill(ctx, tone > 0 ? `rgba(190,220,250,${tone * 0.14})` : `rgba(8,26,60,${-tone * 0.16})`, (i * w) / panes, y, w / panes, floor);
      }
    }
    // Cloud-like reflections drifting across several panes, wrapped so the tile is seamless.
    for (let i = 0; i < 16; i++) {
      const x = random.next() * w;
      const y = random.next() * h;
      const radius = random.range(36, 110);
      for (const dx of [-w, 0, w]) {
        for (const dy of [-h, 0, h]) {
          ctx.save();
          ctx.translate(x + dx, y + dy);
          ctx.scale(1.7, 0.7);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
          g.addColorStop(0, 'rgba(225,240,255,0.2)');
          g.addColorStop(1, 'rgba(225,240,255,0)');
          fill(ctx, g, -radius, -radius, radius * 2, radius * 2);
          ctx.restore();
        }
      }
    }
    for (let j = 0; j < 2; j++) {
      const y = j * floor;
      // Spandrel band hiding the floor slab.
      fill(ctx, 'rgba(24,52,98,0.55)', 0, y, w, floor * 0.22);
      fill(ctx, 'rgba(232,242,252,0.9)', 0, y, w, 5);
      fill(ctx, 'rgba(205,224,244,0.6)', 0, y + floor * 0.22, w, 3);
    }
    for (let i = 0; i < panes; i++) {
      fill(ctx, 'rgba(218,234,250,0.6)', (i * w) / panes, 0, 3, h);
      fill(ctx, 'rgba(8,24,54,0.3)', (i * w) / panes + 3, 0, 2, h);
    }
  });
}

/** Red sheet metal with seams and rivets, for ducts and cabinets. */
export function redPanelTexture(): THREE.Texture {
  return canvasTexture('redPanel', 256, 256, (ctx, w, h, random) => {
    fill(ctx, '#ffffff', 0, 0, w, h);
    weather(ctx, w, h, random, { blotches: 18, speckle: 500, dark: '40,0,0', strength: 0.09 });
    fill(ctx, 'rgba(60,0,0,0.45)', 0, 0, 3, h);
    fill(ctx, 'rgba(60,0,0,0.45)', 0, 0, w, 3);
    fill(ctx, 'rgba(255,255,255,0.9)', 3, 0, 2, h);
    for (let i = 0; i < 8; i++) {
      for (const [x, y] of [
        [i * 32 + 16, 10],
        [10, i * 32 + 16],
      ]) {
        ctx.fillStyle = 'rgba(70,0,0,0.4)';
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

/** Horizontal ventilation slats (tinted by the material colour). */
export function louvreTexture(): THREE.Texture {
  return canvasTexture('louvre', 128, 128, (ctx, w, h) => {
    fill(ctx, '#e8e8e8', 0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const y = i * 16;
      fill(ctx, '#ffffff', 0, y, w, 6);
      fill(ctx, '#9a9a9a', 0, y + 6, w, 4);
      fill(ctx, '#363636', 0, y + 10, w, 4);
    }
    fill(ctx, '#d0d0d0', 0, 0, 7, h);
    fill(ctx, '#d0d0d0', w - 7, 0, 7, h);
  });
}

/** Black floor grating, as used on service decks. */
export function grateTexture(): THREE.Texture {
  return canvasTexture('grate', 256, 256, (ctx, w, h, random) => {
    fill(ctx, '#7d8896', 0, 0, w, h);
    const cell = w / 5;
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        const x = i * cell + 9;
        const y = j * cell + 9;
        fill(ctx, '#2b333f', x - 3, y - 3, cell - 12, cell - 12);
        fill(ctx, 'rgba(225,235,248,0.7)', x - 3, y + cell - 15, cell - 12, 4);
        for (let k = 0; k < 8; k++) {
          fill(ctx, 'rgba(160,175,195,0.3)', x + random.next() * (cell - 20), y + random.next() * (cell - 20), 2, 2);
        }
      }
    }
  });
}

/** Round extractor fan seen from above. */
export function fanTexture(): THREE.Texture {
  return canvasTexture(
    'fan',
    256,
    256,
    (ctx, w) => {
      const c = w / 2;
      const disc = (radius: number, style: string) => {
        ctx.fillStyle = style;
        ctx.beginPath();
        ctx.arc(c, c, radius, 0, Math.PI * 2);
        ctx.fill();
      };
      disc(c, '#cfd5dc');
      disc(c * 0.9, '#1c222b');
      ctx.fillStyle = '#4b5665';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(c, c);
        ctx.arc(c, c, c * 0.82, a, a + 0.5);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(210,220,232,0.7)';
      ctx.lineWidth = 3;
      for (let r = 0.25; r < 0.9; r += 0.16) {
        ctx.beginPath();
        ctx.arc(c, c, c * r, 0, Math.PI * 2);
        ctx.stroke();
      }
      disc(c * 0.2, '#9aa5b3');
    },
    false,
  );
}

export function checkerTexture(): THREE.Texture {
  return canvasTexture('checker', 128, 128, (ctx) => {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) fill(ctx, (i + j) % 2 ? '#10141b' : '#f4f6f8', i * 32, j * 32, 32, 32);
    }
  });
}

/** White dot fading to nothing, for steam and glows. */
export function puffTexture(): THREE.Texture {
  return canvasTexture(
    'puff',
    128,
    128,
    (ctx, w, h, random) => {
      for (let i = 0; i < 14; i++) {
        const x = w / 2 + random.range(-22, 22);
        const y = h / 2 + random.range(-22, 22);
        const radius = random.range(20, 40);
        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, 'rgba(255,255,255,0.45)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        fill(ctx, g, 0, 0, w, h);
      }
    },
    false,
  );
}

interface Advert {
  background: string;
  ink: string;
  accent: string;
  brand: string;
  tagline: string;
  art: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

/** Invented brands for Calder Heights. */
const ADVERTS: Advert[] = [
  {
    background: '#f4871c',
    ink: '#ffffff',
    accent: '#ffd89a',
    brand: 'SOLBERRY',
    tagline: 'cold pressed, roof grown',
    art: (ctx, w, h) => {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#ffb24d' : '#ffd07a';
        ctx.beginPath();
        ctx.arc(w * 0.82, h * 0.5, h * (0.42 - i * 0.06), 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    background: '#eef3f8',
    ink: '#10243f',
    accent: '#1f7ae0',
    brand: 'NORTHLINE',
    tagline: 'sky tram every four minutes',
    art: (ctx, w, h) => {
      ctx.fillStyle = '#1f7ae0';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const x = w * 0.66 + i * w * 0.075;
        ctx.moveTo(x, h * 0.16);
        ctx.lineTo(x + w * 0.04, h * 0.16);
        ctx.lineTo(x - w * 0.03, h * 0.84);
        ctx.lineTo(x - w * 0.07, h * 0.84);
        ctx.fill();
      }
    },
  },
  {
    background: '#0f4c9c',
    ink: '#ffffff',
    accent: '#7fc6ff',
    brand: 'HALCYON',
    tagline: 'quiet homes above the noise',
    art: (ctx, w, h) => {
      ctx.fillStyle = '#2f7bd4';
      for (let i = 0; i < 7; i++) {
        const height = h * (0.3 + ((i * 37) % 50) / 100);
        ctx.fillRect(w * 0.62 + i * w * 0.05, h * 0.92 - height, w * 0.038, height);
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w * 0.88, h * 0.22, h * 0.09, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    background: '#f6f7f8',
    ink: '#1b2530',
    accent: '#f4871c',
    brand: 'MERIDIAN',
    tagline: 'savings that climb',
    art: (ctx, w, h) => {
      ctx.strokeStyle = '#f4871c';
      ctx.lineWidth = h * 0.07;
      ctx.beginPath();
      ctx.moveTo(w * 0.6, h * 0.8);
      ctx.lineTo(w * 0.72, h * 0.55);
      ctx.lineTo(w * 0.8, h * 0.66);
      ctx.lineTo(w * 0.93, h * 0.2);
      ctx.stroke();
    },
  },
];

export function billboardTexture(variant: number): THREE.Texture {
  const advert = ADVERTS[((variant % ADVERTS.length) + ADVERTS.length) % ADVERTS.length];
  return canvasTexture(
    `billboard-${advert.brand}`,
    1024,
    512,
    (ctx, w, h) => {
      fill(ctx, advert.background, 0, 0, w, h);
      advert.art(ctx, w, h);
      ctx.fillStyle = advert.ink;
      ctx.textBaseline = 'alphabetic';
      ctx.font = '900 118px "Arial Black", Arial, sans-serif';
      ctx.fillText(advert.brand, 56, h * 0.52, w * 0.56);
      ctx.font = '600 44px Arial, sans-serif';
      ctx.fillText(advert.tagline, 60, h * 0.68, w * 0.56);
      fill(ctx, advert.accent, 60, h * 0.76, w * 0.22, 14);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 16;
      ctx.strokeRect(8, 8, w - 16, h - 16);
    },
    false,
  );
}

/** Banner over the finish gate. */
export function finishBannerTexture(): THREE.Texture {
  return canvasTexture(
    'finish-banner',
    1024,
    160,
    (ctx, w, h) => {
      fill(ctx, '#d9121b', 0, 0, w, h);
      const size = h / 4;
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 4; j++) {
          const style = (i + j) % 2 ? '#10141b' : '#ffffff';
          fill(ctx, style, i * size, j * size, size, size);
          fill(ctx, style, w - (i + 1) * size, j * size, size, size);
        }
      }
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 104px "Arial Black", Arial, sans-serif';
      ctx.fillText('FINISH', w / 2, h / 2 + 4);
    },
    false,
  );
}

/** One city block plus the streets around it, seen from above. */
export function groundTexture(pitch: number, street: number): THREE.Texture {
  return canvasTexture('ground', 1024, 1024, (ctx, w, h, random) => {
    const scale = w / pitch;
    const half = (street / 2) * scale;
    fill(ctx, '#3f4c60', 0, 0, w, h);
    weather(ctx, w, h, random, { blotches: 30, speckle: 4000, dark: '10,20,35', strength: 0.12 });
    // Sidewalk and plaza.
    fill(ctx, '#8d99ab', half, half, w - half * 2, h - half * 2);
    const inner = half + 3 * scale;
    fill(ctx, '#7c899d', inner, inner, w - inner * 2, h - inner * 2);
    // Paving joints give the plazas a readable scale from above.
    for (let t = inner; t < w - inner; t += 4 * scale) {
      fill(ctx, 'rgba(225,233,245,0.35)', t, inner, 2, h - inner * 2);
      fill(ctx, 'rgba(225,233,245,0.35)', inner, t, w - inner * 2, 2);
    }
    for (let i = 0; i < 60; i++) {
      const x = random.range(inner, w - inner - 40);
      const y = random.range(inner, h - inner - 40);
      const bed = random.range(14, 50);
      fill(ctx, 'rgba(20,30,50,0.3)', x + 5, y + 5, bed, bed);
      fill(ctx, random.chance(0.45) ? '#5f7f68' : random.chance(0.5) ? '#d3dae4' : '#63718a', x, y, bed, bed);
    }
    // Lane markings down the middle of each street (split across the tile edges).
    ctx.fillStyle = '#e8edf3';
    for (let t = 0; t < w; t += 5 * scale) {
      ctx.fillRect(t, 0, 2.4 * scale, 3);
      ctx.fillRect(t, h - 3, 2.4 * scale, 3);
      ctx.fillRect(0, t, 3, 2.4 * scale);
      ctx.fillRect(w - 3, t, 3, 2.4 * scale);
    }
    for (let i = 0; i < 8; i++) {
      fill(ctx, '#dfe5ec', half + 4 + i * 1.1 * scale, 4, 0.6 * scale, half - 8);
      fill(ctx, '#dfe5ec', 4, half + 4 + i * 1.1 * scale, half - 8, 0.6 * scale);
    }
  });
}

/** Pale gravel roof for surrounding buildings. */
export function cityRoofTexture(): THREE.Texture {
  return canvasTexture('cityRoof', 512, 512, (ctx, w, h, random) => {
    fill(ctx, '#dfe4ea', 0, 0, w, h);
    weather(ctx, w, h, random, { blotches: 45, speckle: 4000, strength: 0.11 });
    for (let i = 0; i < 9; i++) {
      const x = random.range(0, w - 90);
      const y = random.range(0, h - 90);
      const bw = random.range(30, 90);
      const bh = random.range(30, 90);
      fill(ctx, 'rgba(60,75,100,0.3)', x + 6, y + 6, bw, bh);
      fill(ctx, random.chance(0.5) ? '#c3ccd8' : '#f1f3f6', x, y, bw, bh);
    }
    for (let i = 0; i <= 4; i++) {
      fill(ctx, 'rgba(100,116,138,0.3)', (i * w) / 4, 0, 2, h);
      fill(ctx, 'rgba(100,116,138,0.3)', 0, (i * h) / 4, w, 2);
    }
  });
}
