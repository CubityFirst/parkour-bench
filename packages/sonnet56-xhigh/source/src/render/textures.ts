/** Every texture is painted onto a canvas at start-up; nothing is downloaded. */
import * as THREE from 'three';

let anisotropy = 4;

export function setAnisotropy(value: number): void {
  anisotropy = value;
}

/** Deterministic noise so the city looks the same every visit. */
export function seeded(seed: number): () => number {
  let state = seed % 2147483647 || 1;
  return () => {
    state = (state * 48271) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

type Painter = (g: CanvasRenderingContext2D, w: number, h: number, random: () => number) => void;

export function canvasTexture(
  width: number,
  height: number,
  paint: Painter,
  { repeat = true, seed = 11 } = {},
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d')!;
  paint(g, width, height, seeded(seed));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function fill(g: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

function speckle(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  random: () => number,
  count: number,
  light: number,
): void {
  for (let i = 0; i < count; i++) {
    const shade = random() < light ? 255 : 90;
    g.fillStyle = `rgba(${shade},${shade},${shade + 12},${0.04 + random() * 0.07})`;
    const size = 1 + random() * 2.5;
    g.fillRect(random() * w, random() * h, size, size);
  }
}

/** Pale membrane roofing with slab joints. One tile is 6 x 6 m. */
export function roofTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 512, (g, w, h, random) => {
    fill(g, '#e7ebf0', 0, 0, w, h);
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        const v = Math.floor(226 + random() * 12);
        fill(g, `rgb(${v},${v + 4},${v + 9})`, x * 256, y * 256, 256, 256);
      }
    }
    speckle(g, w, h, random, 2600, 0.45);
    // Soft weathering blotches.
    for (let i = 0; i < 26; i++) {
      const x = random() * w;
      const y = random() * h;
      const r = 20 + random() * 60;
      const blot = g.createRadialGradient(x, y, 0, x, y, r);
      blot.addColorStop(0, 'rgba(150,165,185,0.09)');
      blot.addColorStop(1, 'rgba(150,165,185,0)');
      fill(g, blot as unknown as string, x - r, y - r, r * 2, r * 2);
    }
    g.fillStyle = 'rgba(120,135,155,0.38)';
    for (const at of [0, 256]) {
      g.fillRect(at, 0, 3, h);
      g.fillRect(0, at, w, 3);
    }
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (const at of [3, 259]) {
      g.fillRect(at, 0, 2, h);
      g.fillRect(0, at, w, 2);
    }
  });
}

/** Painted render with faint panel joints. One tile is 3 x 3 m. */
export function plasterTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (g, w, h, random) => {
    fill(g, '#eef0f3', 0, 0, w, h);
    speckle(g, w, h, random, 700, 0.5);
    fill(g, 'rgba(110,125,150,0.22)', 0, 0, w, 2);
    fill(g, 'rgba(110,125,150,0.14)', 0, 0, 2, h);
  });
}

/** White office block with a ribbon window per floor. One tile is 3 x 3.5 m. */
export function facadeTexture(): THREE.CanvasTexture {
  return canvasTexture(192, 224, (g, w, h, random) => {
    fill(g, '#e2e6ec', 0, 0, w, h);
    speckle(g, w, h, random, 260, 0.5);
    const glass = g.createLinearGradient(0, 74, 0, 186);
    glass.addColorStop(0, '#173553');
    glass.addColorStop(0.55, '#2b5c88');
    glass.addColorStop(1, '#4d86b5');
    fill(g, glass as unknown as string, 0, 72, w, 116);
    fill(g, '#aeb8c4', 0, 68, w, 6);
    fill(g, '#f8fafc', 0, 188, w, 9);
    fill(g, 'rgba(60,75,100,0.35)', 0, 197, w, 7);
    fill(g, '#c9d1da', 0, 72, 7, 116);
    fill(g, '#8c99a9', 95, 72, 3, 116);
    fill(g, 'rgba(255,255,255,0.14)', 18, 78, 30, 104);
  });
}

/** Warmer block with punched windows. One tile is 3.2 x 3.4 m. */
export function facadeWarmTexture(): THREE.CanvasTexture {
  return canvasTexture(192, 204, (g, w, h, random) => {
    fill(g, '#ece9e3', 0, 0, w, h);
    speckle(g, w, h, random, 400, 0.5);
    fill(g, '#b7b2a8', 30, 46, 132, 118);
    const glass = g.createLinearGradient(0, 52, 0, 156);
    glass.addColorStop(0, '#1b3450');
    glass.addColorStop(1, '#5585ab');
    fill(g, glass as unknown as string, 38, 52, 116, 104);
    fill(g, '#dfe4e8', 93, 52, 6, 104);
    fill(g, '#ffffff', 28, 164, 136, 8);
    fill(g, 'rgba(60,70,90,0.28)', 28, 172, 136, 8);
    fill(g, 'rgba(90,100,120,0.18)', 0, 0, w, 3);
  });
}

/** Blue curtain wall. One tile is 3 x 3.6 m. */
export function glassTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 160, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#5c9bd0');
    sky.addColorStop(0.5, '#3a75ad');
    sky.addColorStop(1, '#28598c');
    fill(g, sky as unknown as string, 0, 0, w, h);
    fill(g, '#1c3f66', 0, h - 34, w, 34);
    fill(g, 'rgba(255,255,255,0.75)', 0, 0, w, 4);
    fill(g, 'rgba(255,255,255,0.75)', 0, 0, 4, h);
    fill(g, 'rgba(215,235,255,0.45)', 0, h - 36, w, 2);
    fill(g, 'rgba(215,235,255,0.3)', w / 2, 0, 2, h);
  });
}

/** Red wall-run panel: flat paint with horizontal ribs. One tile is 2 x 2 m. */
export function redPanelTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (g, w, h, random) => {
    fill(g, '#ffffff', 0, 0, w, h);
    speckle(g, w, h, random, 300, 0.2);
    for (let y = 0; y < h; y += 64) {
      fill(g, 'rgba(60,0,0,0.22)', 0, y, w, 4);
      fill(g, 'rgba(255,255,255,0.9)', 0, y + 4, w, 2);
    }
    fill(g, 'rgba(60,0,0,0.45)', 0, 0, 6, h);
    fill(g, 'rgba(255,255,255,0.85)', 6, 0, 3, h);
    for (let y = 26; y < h; y += 64) {
      for (const x of [14, 240]) {
        g.fillStyle = 'rgba(70,0,0,0.45)';
        g.beginPath();
        g.arc(x, y, 4, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

/** Ribbed galvanised ducting. One tile is 2 x 2 m. */
export function ductTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 128, (g, w, h, random) => {
    fill(g, '#d6dce4', 0, 0, w, h);
    speckle(g, w, h, random, 200, 0.5);
    for (let x = 0; x < w; x += 32) {
      fill(g, 'rgba(70,85,105,0.3)', x, 0, 3, h);
      fill(g, 'rgba(255,255,255,0.85)', x + 3, 0, 3, h);
    }
    fill(g, 'rgba(70,85,105,0.22)', 0, 0, w, 3);
  });
}

/** Dark steel grating with bright studs. One tile is 1.2 x 1.2 m. */
export function grateTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (g, w, h) => {
    fill(g, '#2a303b', 0, 0, w, h);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const px = x * 32 + 16;
        const py = y * 32 + 16;
        const stud = g.createRadialGradient(px - 3, py - 3, 1, px, py, 13);
        stud.addColorStop(0, '#dfe6ee');
        stud.addColorStop(0.5, '#6c7789');
        stud.addColorStop(1, '#1a1f28');
        fill(g, stud as unknown as string, x * 32 + 5, y * 32 + 5, 22, 22);
      }
    }
  });
}

/** Soft contact-shadow sheet used under rooftop objects. */
export function contactShadowTexture(): THREE.CanvasTexture {
  const texture = canvasTexture(
    128,
    128,
    (g, w, h) => {
      const data = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = Math.max(0, 32 - x, x - 95) / 32;
          const dy = Math.max(0, 32 - y, y - 95) / 32;
          const d = Math.min(1, Math.hypot(dx, dy));
          const i = (y * w + x) * 4;
          data.data[i] = 26;
          data.data[i + 1] = 40;
          data.data[i + 2] = 72;
          data.data[i + 3] = Math.round(115 * (1 - d) * (1 - d));
        }
      }
      g.putImageData(data, 0, 0);
    },
    { repeat: false },
  );
  return texture;
}

/** The three advertisements seen around the course. All brands are invented. */
export function billboardTexture(art: number): THREE.CanvasTexture {
  return canvasTexture(
    1024,
    340,
    (g, w, h) => {
      const designs = [
        { back: '#f4790b', ink: '#ffffff', title: 'HALCYON HEIGHTS', line: 'LIVE ABOVE IT ALL  ·  TOWER 9 NOW LEASING' },
        { back: '#1565c0', ink: '#ffffff', title: 'PALE SKY TEA', line: 'BREATHE SLOWER  ·  COLD BREWED IN PORT ALVERE' },
        { back: '#f4f6f8', ink: '#d9140a', title: 'PARCEL & CO.', line: 'SAME DAY  ·  ANY ROOF' },
      ];
      const design = designs[art % designs.length];
      fill(g, design.back, 0, 0, w, h);
      g.strokeStyle = design.ink;
      g.globalAlpha = 0.35;
      g.lineWidth = 26;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(w - 120, h + 30, 120 + i * 62, Math.PI, Math.PI * 1.75);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = design.ink;
      g.textBaseline = 'alphabetic';
      g.font = '700 108px "Bahnschrift", "Archivo Narrow", "Arial Narrow", sans-serif';
      g.fillText(design.title, 56, 190, w - 100);
      g.font = '500 36px "Bahnschrift", "Arial Narrow", sans-serif';
      g.fillText(design.line, 60, 262, w - 130);
      fill(g, design.ink, 60, 60, 120, 14);
    },
    { repeat: false },
  );
}

export function bannerTexture(text: string): THREE.CanvasTexture {
  return canvasTexture(
    1024,
    128,
    (g, w, h) => {
      fill(g, '#e0170c', 0, 0, w, h);
      g.fillStyle = '#ffffff';
      g.font = '700 84px "Bahnschrift", "Arial Narrow", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text.split('').join(' '), w / 2, h / 2 + 4, w - 140);
      for (const side of [40, w - 100]) {
        for (let i = 0; i < 3; i++) fill(g, '#ffffff', side + i * 22, 28, 12, 72);
      }
    },
    { repeat: false },
  );
}

/** Street plan seen far below the roofs. One tile is 120 x 120 m. */
export function streetTexture(): THREE.CanvasTexture {
  return canvasTexture(
    512,
    512,
    (g, w, h, random) => {
      fill(g, '#8d9aab', 0, 0, w, h);
      // Low blocks between two avenues.
      for (let i = 0; i < 90; i++) {
        const x = 40 + random() * (w - 100);
        const y = 40 + random() * (h - 100);
        const bw = 20 + random() * 60;
        const bh = 20 + random() * 60;
        fill(g, 'rgba(30,45,70,0.28)', x + 6, y + 6, bw, bh);
        const v = Math.floor(160 + random() * 70);
        fill(g, `rgb(${v},${v + 6},${v + 14})`, x, y, bw, bh);
      }
      fill(g, '#4b566a', 0, 0, w, 34);
      fill(g, '#4b566a', 0, 0, 34, h);
      fill(g, '#566277', 0, 260, w, 16);
      for (let x = 0; x < w; x += 24) fill(g, '#dfe5ec', x, 16, 12, 2);
      for (let y = 0; y < h; y += 24) fill(g, '#dfe5ec', 16, y, 2, 12);
      const cars = ['#ffffff', '#f4790b', '#d9140a', '#26344d', '#cfd8e3'];
      for (let i = 0; i < 46; i++) {
        const color = cars[Math.floor(random() * cars.length)];
        if (random() < 0.5) fill(g, color, random() * w, random() < 0.5 ? 6 : 24, 11, 5);
        else fill(g, color, random() < 0.5 ? 6 : 24, random() * h, 5, 11);
      }
    },
    { seed: 23 },
  );
}
