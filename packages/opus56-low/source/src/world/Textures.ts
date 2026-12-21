import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

/** Every texture in the game is drawn here on a canvas at start-up. */

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true, repeat = true): Texture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  if (color) t.colorSpace = SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 8 m x 8 m of roofing membrane: sheet seams, faint stains and grit. */
export function roofTexture(): Texture {
  return canvas(1024, 1024, (g) => {
    const r = seeded(11);
    g.fillStyle = '#f3f4f5';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 46; i++) {
      const x = r() * 1024, y = r() * 1024, s = 40 + r() * 190;
      const grad = g.createRadialGradient(x, y, 0, x, y, s);
      grad.addColorStop(0, `rgba(120,135,155,${0.02 + r() * 0.05})`);
      grad.addColorStop(1, 'rgba(120,135,155,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);
    }
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(70,84,104,${r() * 0.1})`;
      g.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2);
    }
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(80,95,115,${0.05 + r() * 0.12})`;
      g.lineWidth = 1 + r();
      const x = r() * 1024, y = r() * 1024, a = r() * 6.28, l = 12 + r() * 70;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    const seam = (x: number, y: number, w: number, h: number) => {
      g.fillStyle = 'rgba(96,110,130,0.42)';
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.fillRect(x + (w < h ? w : 0), y + (w < h ? 0 : h), w, h);
    };
    seam(0, 0, 3, 1024); seam(512, 0, 3, 1024); seam(0, 0, 512, 3); seam(512, 512, 512, 3);
  });
}

/** 4 m wall panel with fine joints. */
export function panelTexture(): Texture {
  return canvas(512, 512, (g) => {
    const r = seeded(5);
    g.fillStyle = '#f6f7f8';
    g.fillRect(0, 0, 512, 512);
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(110,125,150,0)');
    grad.addColorStop(1, 'rgba(110,125,150,0.06)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(80,95,115,${r() * 0.07})`;
      g.fillRect(r() * 512, r() * 512, 2, 2);
    }
    g.fillStyle = 'rgba(105,120,140,0.5)';
    g.fillRect(0, 0, 512, 2);
    g.fillRect(0, 256, 512, 2);
    g.fillRect(0, 0, 2, 256);
    g.fillRect(256, 256, 2, 256);
  });
}

export type FacadeStyle = 'bands' | 'punched' | 'curtain' | 'fins';

/** One facade tile covers 4 bays x 4 floors (14 m x 14 m). Returns colour and roughness/metalness maps. */
export function facadeTextures(style: FacadeStyle): { map: Texture; orm: Texture } {
  const S = 1024, cell = S / 4;
  const paint = (mask: boolean) => (g: CanvasRenderingContext2D) => {
    const r = seeded(style.length * 31 + style.charCodeAt(0));
    // In the mask: green = roughness, blue = metalness.
    const wall = (c: string) => (mask ? 'rgb(0,215,0)' : c);
    const pane = (x: number, y: number, w: number, h: number, dark: boolean) => {
      const v = r();
      if (mask) {
        g.fillStyle = `rgb(0,${22 + Math.floor(v * 30)},${dark ? 150 : 200})`;
        g.fillRect(x, y, w, h);
        return;
      }
      const l = dark ? 20 + v * 14 : 38 + v * 13;
      const grad = g.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, `hsl(${208 + v * 8} ${dark ? 34 : 48}% ${l * 0.72}%)`);
      grad.addColorStop(1, `hsl(${204 + v * 8} ${dark ? 30 : 46}% ${l * 1.2}%)`);
      g.fillStyle = grad;
      g.fillRect(x, y, w, h);
      if (v > 0.72) {
        // Half-drawn blinds.
        g.fillStyle = 'rgba(225,233,240,0.42)';
        g.fillRect(x, y, w, h * (0.25 + r() * 0.4));
      }
    };
    g.fillStyle = wall(style === 'fins' ? '#3a4757' : '#eef1f4');
    g.fillRect(0, 0, S, S);
    for (let f = 0; f < 4; f++) {
      const y = f * cell;
      if (style === 'bands') {
        for (let i = 0; i < 8; i++) pane(i * 128 + 3, y + 96, 122, 118, true);
        g.fillStyle = wall('#c3ccd6');
        g.fillRect(0, y + 214, S, 7);
        g.fillStyle = wall('rgba(60,75,95,0.35)');
        g.fillRect(0, y + 92, S, 5);
        g.fillStyle = wall('#d9dfe6');
        for (let i = 0; i < 4; i++) g.fillRect(i * cell - 5, y + 96, 10, 118);
      } else if (style === 'punched') {
        for (let i = 0; i < 4; i++) {
          g.fillStyle = wall('#c9d1da');
          g.fillRect(i * cell + 34, y + 58, 188, 146);
          pane(i * cell + 42, y + 66, 82, 130, true);
          pane(i * cell + 132, y + 66, 82, 130, true);
          g.fillStyle = wall('#ffffff');
          g.fillRect(i * cell + 28, y + 204, 200, 9);
        }
        g.fillStyle = wall('rgba(110,125,145,0.5)');
        g.fillRect(0, y, S, 3);
      } else if (style === 'curtain') {
        for (let i = 0; i < 8; i++) {
          pane(i * 128, y, 128, 190, false);
          pane(i * 128, y + 190, 128, 66, true);
        }
        g.fillStyle = mask ? 'rgb(0,120,120)' : '#dbe6ef';
        for (let i = 0; i < 8; i++) g.fillRect(i * 128 - 3, y, 6, 256);
        g.fillRect(0, y + 188, S, 5);
        g.fillRect(0, y, S, 5);
      } else {
        for (let i = 0; i < 8; i++) pane(i * 128 + 12, y + 10, 104, 212, true);
        g.fillStyle = wall('#e4e9ee');
        for (let i = 0; i < 8; i++) g.fillRect(i * 128 - 7, y, 14, 256);
        g.fillStyle = wall('#8f9cab');
        g.fillRect(0, y + 226, S, 14);
      }
    }
  };
  return { map: canvas(S, S, paint(false)), orm: canvas(S, S, paint(true), false) };
}

/** Billboards for made-up brands, stacked in one atlas (4 rows). */
export const SIGN_ROWS = 4;
export function signTexture(): Texture {
  return canvas(1024, 1640, (g) => {
    const H = 410;
    const font = (px: number, weight = 800) => `${weight} ${px}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
    const row = (i: number, bg: string, draw: () => void) => {
      g.save();
      g.beginPath();
      g.rect(0, i * H, 1024, H);
      g.clip();
      g.translate(0, i * H);
      g.fillStyle = bg;
      g.fillRect(0, 0, 1024, H);
      draw();
      g.restore();
    };
    row(0, '#f07a1c', () => {
      g.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(860, 205, 170 - i * 34, 0, 7); g.fillStyle = i % 2 ? '#f07a1c' : '#fff'; g.fill(); }
      g.fillStyle = '#fff';
      g.font = font(120);
      g.fillText('tangelo', 60, 205);
      g.font = font(40, 500);
      g.fillText('cold pressed, every morning', 66, 275);
    });
    row(1, '#1763c7', () => {
      g.fillStyle = '#fff';
      g.font = font(150, 300);
      g.fillText('Halden', 56, 220);
      g.font = font(38, 600);
      g.fillText('BUILT ABOVE THE WEATHER', 66, 295);
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(690 + i * 74, 330); g.lineTo(750 + i * 74, 80 + i * 25); g.lineTo(780 + i * 74, 330); g.fill(); }
    });
    row(2, '#f4f6f8', () => {
      g.fillStyle = '#d9141e';
      g.fillRect(0, 0, 300, H);
      g.fillStyle = '#fff';
      g.beginPath(); g.moveTo(80, 300); g.lineTo(150, 100); g.lineTo(220, 300); g.fill();
      g.fillStyle = '#1b2430';
      g.font = font(110);
      g.fillText('MERIDIAN', 350, 215);
      g.font = font(42, 500);
      g.fillText('transit, minus the wait', 354, 285);
    });
    row(3, '#12a5b8', () => {
      g.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(120 * i, 410, 110, 90 + (i % 3) * 50, 0, 0, 7); g.fill(); }
      g.fillStyle = '#fff';
      g.font = font(130);
      g.fillText('paloma air', 60, 190);
      g.font = font(44, 500);
      g.fillText('forty cities before lunch', 66, 260);
    });
  }, true, false);
}

export function chevronTexture(): Texture {
  return canvas(256, 384, (g) => {
    g.clearRect(0, 0, 256, 384);
    g.fillStyle = '#e0101c';
    for (let i = 0; i < 3; i++) {
      const y = 30 + i * 115;
      g.beginPath();
      g.moveTo(128, y); g.lineTo(240, y + 80); g.lineTo(240, y + 122 - 14); g.lineTo(128, y + 42 - 14); g.lineTo(16, y + 108); g.lineTo(16, y + 80);
      g.fill();
    }
  }, true, false);
}

export function finishTexture(): Texture {
  return canvas(1024, 160, (g) => {
    g.clearRect(0, 0, 1024, 160);
    g.fillStyle = '#fff';
    g.font = '800 140px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.letterSpacing = '34px';
    g.fillText('FINISH', 529, 86);
  }, true, false);
}

/** 48 m of street grid seen from far above. */
export function streetTexture(): Texture {
  return canvas(512, 512, (g) => {
    g.fillStyle = '#7f8c9b';
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#b9c3cd';
    g.fillRect(70, 70, 442, 442);
    g.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 16; i++) { g.fillRect(33, i * 32 + 4, 4, 16); g.fillRect(i * 32 + 4, 33, 16, 4); }
    for (let i = 0; i < 6; i++) { g.fillRect(6 + i * 10, 74, 5, 18); g.fillRect(74, 6 + i * 10, 18, 5); }
  });
}
