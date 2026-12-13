import * as THREE from 'three';
import { Rng } from '../utils/random';

const makeCanvas = (width: number, height: number): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const toTexture = (
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
};

/* ------------------------------------------------------------------ */
/*  Sky + environment                                                  */
/* ------------------------------------------------------------------ */

export function createSkyTexture(): THREE.CanvasTexture {
  const width = 1536;
  const height = 768;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  const rng = new Rng(0x5eed1234);

  // Vertical sky gradient. Equirectangular: v=0 is the zenith.
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0.0, '#115cb3');
  grad.addColorStop(0.14, '#2478c7');
  grad.addColorStop(0.28, '#4b9bd5');
  grad.addColorStop(0.39, '#7dbee5');
  grad.addColorStop(0.46, '#b4dcf2');
  grad.addColorStop(0.495, '#e2f1fa');
  grad.addColorStop(0.52, '#eef6fa');
  grad.addColorStop(0.62, '#d3e0e5');
  grad.addColorStop(1.0, '#9da9ae');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Warm sun glow.
  const sunX = width * 0.7;
  const sunY = height * 0.235;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 230);
  glow.addColorStop(0, 'rgba(255,255,248,0.98)');
  glow.addColorStop(0.04, 'rgba(255,255,246,0.88)');
  glow.addColorStop(0.2, 'rgba(255,250,228,0.2)');
  glow.addColorStop(0.6, 'rgba(255,250,235,0.06)');
  glow.addColorStop(1, 'rgba(255,250,235,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(255,255,252,1)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 18, 0, Math.PI * 2);
  ctx.fill();

  // Soft cumulus banks along the horizon band.
  const puff = (x: number, y: number, radius: number, alpha: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color.replace('A', Math.min(1, alpha * 1.15).toFixed(3)));
    g.addColorStop(0.52, color.replace('A', (alpha * 0.78).toFixed(3)));
    g.addColorStop(0.78, color.replace('A', (alpha * 0.26).toFixed(3)));
    g.addColorStop(1, color.replace('A', '0'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawCloud = (x: number, y: number, scale: number, alpha: number) => {
    const puffs = rng.int(7, 13);
    for (let i = 0; i < puffs; i++) {
      const px = x + rng.range(-1.2, 1.2) * scale;
      const py = y + rng.range(-0.26, 0.26) * scale;
      const r = rng.range(0.32, 0.72) * scale;
      puff(px, py, r, alpha * rng.range(0.55, 1), 'rgba(255,255,255,A)');
    }
    // Flat shaded underside gives the cloud some volume.
    for (let i = 0; i < 5; i++) {
      const px = x + rng.range(-0.95, 0.95) * scale;
      const py = y + rng.range(0.08, 0.3) * scale;
      puff(px, py, rng.range(0.4, 0.72) * scale, alpha * 0.32, 'rgba(176,197,211,A)');
    }
  };

  for (let i = 0; i < 15; i++) {
    const x = rng.range(0, width);
    const y = rng.range(height * 0.24, height * 0.43);
    const scale = rng.range(46, 150) * (y / height + 0.4);
    const alpha = rng.range(0.42, 0.78);
    drawCloud(x, y, scale, alpha);
    // Wrap clouds that cross the seam so the sphere has no visible cut.
    if (x < 240) drawCloud(x + width, y, scale, alpha);
    if (x > width - 240) drawCloud(x - width, y, scale, alpha);
  }

  // Thin haze streaks near the horizon.
  for (let i = 0; i < 16; i++) {
    const y = rng.range(height * 0.44, height * 0.5);
    const x = rng.range(0, width);
    const w = rng.range(90, 320);
    const g = ctx.createLinearGradient(x - w / 2, y, x + w / 2, y);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${rng.range(0.08, 0.22).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, y, w, rng.range(4, 16));
  }

  const texture = toTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

/* ------------------------------------------------------------------ */
/*  Architecture                                                       */
/* ------------------------------------------------------------------ */

export function createConcreteTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rng = new Rng(0x0c0ffee1);

  ctx.fillStyle = '#eef0ec';
  ctx.fillRect(0, 0, size, size);

  // Large soft panels.
  for (let y = 0; y < size; y += 128) {
    for (let x = 0; x < size; x += 128) {
      const shade = rng.range(-4, 5);
      ctx.fillStyle = `rgba(${238 + shade},${240 + shade},${236 + shade},0.55)`;
      ctx.fillRect(x + 1, y + 1, 126, 126);
    }
  }

  // Fine grain.
  const image = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (rng.next() - 0.5) * 9;
    image.data[i] += n;
    image.data[i + 1] += n;
    image.data[i + 2] += n;
  }
  ctx.putImageData(image, 0, 0);

  // Panel joints.
  ctx.strokeStyle = 'rgba(150,156,150,0.28)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i <= size; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(size, i + 0.5);
    ctx.stroke();
  }

  // Occasional weather streaks.
  for (let i = 0; i < 22; i++) {
    const x = rng.range(0, size);
    const y = rng.range(0, size);
    const h = rng.range(12, 90);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(120,128,122,0.1)');
    g.addColorStop(1, 'rgba(120,128,122,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, rng.range(1, 5), h);
  }

  return toTexture(canvas, 2, 2);
}

export function createRoofTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rng = new Rng(0xbeefcafe);

  ctx.fillStyle = '#e7e9e5';
  ctx.fillRect(0, 0, size, size);

  // Broad slabs.
  const panel = 256;
  for (let y = 0; y < size; y += panel) {
    for (let x = 0; x < size; x += panel) {
      const shade = rng.range(-3, 3);
      ctx.fillStyle = `rgba(${231 + shade},${233 + shade},${229 + shade},0.6)`;
      ctx.fillRect(x + 1, y + 1, panel - 2, panel - 2);
    }
  }

  const image = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (rng.next() - 0.5) * 7;
    image.data[i] += n;
    image.data[i + 1] += n;
    image.data[i + 2] += n;
  }
  ctx.putImageData(image, 0, 0);

  ctx.strokeStyle = 'rgba(142,148,142,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += panel) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Expansion joint cross and small drains.
  ctx.strokeStyle = 'rgba(126,132,126,0.22)';
  ctx.lineWidth = 1;
  for (let i = 64; i < size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = 'rgba(110,116,112,0.28)';
    ctx.beginPath();
    ctx.arc(rng.range(20, size - 20), rng.range(20, size - 20), rng.range(1.5, 4), 0, Math.PI * 2);
    ctx.fill();
  }

  return toTexture(canvas, 1, 1);
}

export function createTowerTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 512;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  const rng = new Rng(0x70e12ab1);

  ctx.fillStyle = '#e3e7e4';
  ctx.fillRect(0, 0, width, height);

  // Vertical concrete piers.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let x = 0; x < width; x += 64) ctx.fillRect(x, 0, 10, height);
  ctx.fillStyle = 'rgba(160,168,166,0.22)';
  for (let x = 10; x < width; x += 64) ctx.fillRect(x, 0, 2, height);

  // Punched windows in horizontal bands.
  for (let row = 0; row < 22; row++) {
    const y = 12 + row * 22;
    for (let col = 0; col < 6; col++) {
      const x = 18 + col * 39;
      const shade = rng.range(70, 106);
      ctx.fillStyle = `rgb(${shade - 12},${shade + 4},${shade + 15})`;
      ctx.fillRect(x, y, 22, 11);
      if (rng.chance(0.25)) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x, y, 22, 4);
      }
      ctx.fillStyle = 'rgba(225,232,232,0.75)';
      ctx.fillRect(x, y + 11, 22, 2);
    }
  }

  // Floor shadow lines.
  ctx.fillStyle = 'rgba(120,128,126,0.16)';
  for (let row = 0; row < 22; row++) {
    ctx.fillRect(0, 24 + row * 22, width, 2);
  }

  const texture = toTexture(canvas, 1, 1);
  return texture;
}

export function createWindowTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 512;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  const rng = new Rng(0x51cade12);

  // Curtain wall: pale mullions with cool glass panes.
  ctx.fillStyle = '#dbe7ed';
  ctx.fillRect(0, 0, width, height);

  const cols = 8;
  const rows = 16;
  const cw = width / cols;
  const ch = height / rows;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const tint = rng.range(0, 1);
      const r = Math.round(142 + tint * 40);
      const g = Math.round(177 + tint * 36);
      const b = Math.round(196 + tint * 34);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x * cw + 2, y * ch + 2, cw - 4, ch - 4);

      // Slanted sky reflection in some panes.
      if (rng.chance(0.3)) {
        const g2 = ctx.createLinearGradient(x * cw, y * ch, (x + 1) * cw, (y + 1) * ch);
        g2.addColorStop(0, 'rgba(255,255,255,0.34)');
        g2.addColorStop(0.55, 'rgba(255,255,255,0)');
        g2.addColorStop(1, 'rgba(40,80,110,0.1)');
        ctx.fillStyle = g2;
        ctx.fillRect(x * cw + 2, y * ch + 2, cw - 4, ch - 4);
      }
    }
  }

  // Mullions.
  ctx.fillStyle = '#f2f4f4';
  for (let x = 0; x <= cols; x++) {
    ctx.fillRect(x * cw - 2, 0, 4, height);
  }
  ctx.fillStyle = 'rgba(240,243,243,0.9)';
  for (let y = 0; y <= rows; y++) {
    ctx.fillRect(0, y * ch - 1.5, width, 3);
  }

  // Stronger floor bands.
  ctx.fillStyle = 'rgba(205,214,217,0.8)';
  for (let y = 0; y <= rows; y += 4) {
    ctx.fillRect(0, y * ch - 3, width, 5);
  }

  return toTexture(canvas, 1, 1);
}

export function createGlassTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 512;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  const rng = new Rng(0x1ce1ce11);

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#a9d5ec');
  grad.addColorStop(0.35, '#6fa6c5');
  grad.addColorStop(0.6, '#88bdd9');
  grad.addColorStop(1, '#4c7f9f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft cloud reflections.
  for (let i = 0; i < 12; i++) {
    const x = rng.range(0, width);
    const y = rng.range(0, height);
    const r = rng.range(20, 100);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.13)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // Window grid.
  ctx.fillStyle = 'rgba(28,48,62,0.5)';
  for (let x = 0; x < width; x += 32) ctx.fillRect(x, 0, 2, height);
  for (let y = 0; y < height; y += 32) ctx.fillRect(0, y, width, 2);

  ctx.fillStyle = 'rgba(230,241,247,0.5)';
  for (let x = 32; x < width; x += 64) ctx.fillRect(x, 0, 1, height);

  return toTexture(canvas, 1, 1);
}

export function createGrilleTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#31383c';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#171c1f';
  for (let y = 8; y < size - 6; y += 7) {
    ctx.fillRect(8, y, size - 16, 2);
  }
  ctx.strokeStyle = '#4b5458';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, size - 6, size - 6);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = 'rgba(160,170,174,0.4)';
    ctx.fillRect(9 + i * 14, 8, 1, size - 16);
  }

  return toTexture(canvas, 1, 1);
}

export function createRedPanelTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const rng = new Rng(0x11223344);

  ctx.fillStyle = '#d51f18';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, 'rgba(255,255,255,0.1)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(60,0,0,0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Painted metal panel seams.
  ctx.strokeStyle = 'rgba(80,8,6,0.42)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= size; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let y = 0; y <= size; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  // Rivets.
  ctx.fillStyle = 'rgba(255,160,150,0.32)';
  for (let x = 16; x < size; x += 64) {
    for (let y = 20; y < size; y += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Scuffs.
  ctx.strokeStyle = 'rgba(255,220,215,0.2)';
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    const x = rng.range(0, size);
    const y = rng.range(0, size);
    ctx.moveTo(x, y);
    ctx.lineTo(x + rng.range(-30, 30), y + rng.range(-2, 2));
    ctx.stroke();
  }

  return toTexture(canvas, 1, 1);
}

/* ------------------------------------------------------------------ */
/*  Decals & signage                                                   */
/* ------------------------------------------------------------------ */

const decalTexture = (draw: (ctx: CanvasRenderingContext2D) => void, w = 512, h = 512) => {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

type LetterSpacedContext = CanvasRenderingContext2D & { letterSpacing: string };

export function createChevronDecalTexture(): THREE.CanvasTexture {
  return decalTexture((ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = '#e01f19';
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    for (let i = 0; i < 3; i++) {
      const y = 130 + i * 120;
      ctx.lineWidth = 42;
      ctx.beginPath();
      ctx.moveTo(130, y + 68);
      ctx.lineTo(256, y - 34);
      ctx.lineTo(382, y + 68);
      ctx.stroke();
    }
  });
}

export function createStartDecalTexture(): THREE.CanvasTexture {
  return decalTexture((ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = '#e01f19';
    ctx.fillRect(70, 336, 372, 12);
    ctx.font = '700 94px Bahnschrift, "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e01f19';
    ctx.fillText('START', 256, 270);
    ctx.font = '600 26px Bahnschrift, Arial, sans-serif';
    ctx.fillStyle = '#1a1d1f';
    ctx.fillText('RUN 01 · ROOFTOP FLOW', 256, 380);
  });
}

export function createFinishDecalTexture(): THREE.CanvasTexture {
  return decalTexture((ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = '#e01f19';
    ctx.fillRect(50, 330, 412, 14);
    ctx.font = '700 84px Bahnschrift, "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e01f19';
    ctx.fillText('FINISH', 256, 262);
    ctx.font = '600 25px Bahnschrift, Arial, sans-serif';
    ctx.fillStyle = '#1a1d1f';
    ctx.fillText('STEP OFF THE EDGE', 256, 382);
  });
}

export function createCheckpointDecalTexture(index: number): THREE.CanvasTexture {
  return decalTexture((ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = '#e01f19';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 256, 214, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 256, 168, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 168px Bahnschrift, "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e01f19';
    ctx.fillText(index.toString().padStart(2, '0'), 256, 262);
  });
}

export function createSignTexture(
  title: string,
  subtitle: string,
  options: { background?: string; ink?: string; accent?: string } = {},
): THREE.CanvasTexture {
  const background = options.background ?? '#e9ebe8';
  const ink = options.ink ?? '#171a1c';
  const accent = options.accent ?? '#e01f19';
  const canvas = makeCanvas(1024, 384);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1024, 384);

  // Panel seams and a graphic accent bar.
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 26, 384);
  ctx.fillRect(60, 300, 900, 8);
  ctx.strokeStyle = 'rgba(0,0,0,0.09)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 1021, 381);

  ctx.fillStyle = ink;
  ctx.font = '700 128px Bahnschrift, "Arial Narrow", Arial, sans-serif';
  (ctx as LetterSpacedContext).letterSpacing = '8px';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 64, 176);

  ctx.fillStyle = accent;
  ctx.font = '600 38px Bahnschrift, Arial, sans-serif';
  (ctx as LetterSpacedContext).letterSpacing = '10px';
  ctx.fillText(subtitle, 68, 268);

  ctx.fillStyle = 'rgba(20,24,27,0.4)';
  ctx.font = '500 20px "Cascadia Mono", Consolas, monospace';
  (ctx as LetterSpacedContext).letterSpacing = '4px';
  ctx.fillText('ROOFTOP FLOW / RF-01', 700, 346);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createBannerTexture(
  title: string,
  subtitle: string,
  background = '#d51f18',
  ink = '#ffffff',
): THREE.CanvasTexture {
  const canvas = makeCanvas(1024, 256);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 1000, 232);
  ctx.fillStyle = ink;
  ctx.font = '700 128px Bahnschrift, "Arial Narrow", Arial, sans-serif';
  (ctx as LetterSpacedContext).letterSpacing = '10px';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 118);
  ctx.font = '600 26px Bahnschrift, Arial, sans-serif';
  (ctx as LetterSpacedContext).letterSpacing = '14px';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  if (background === '#e9ebe8') ctx.fillStyle = 'rgba(20,24,27,0.55)';
  ctx.fillText(subtitle, 516, 204);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createFlowDecalTexture(): THREE.CanvasTexture {
  return decalTexture((ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = '#e01f19';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(140, 120);
    ctx.lineTo(370, 120);
    ctx.lineTo(230, 400);
    ctx.lineTo(400, 400);
    ctx.stroke();
  });
}
