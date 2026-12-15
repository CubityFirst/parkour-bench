import {
  CanvasTexture,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  ClampToEdgeWrapping,
  type Texture,
} from 'three';

export type FacadeStyle = 'white' | 'gray' | 'glass';

export const PALETTE = {
  red: 0xe1252c,
  redDark: 0x9d151c,
  redDeep: 0x741017,
  white: 0xf1f3f5,
  whiteWarm: 0xf8f8f6,
  trim: 0xfafbfc,
  ink: 0x101922,
  charcoal: 0x1b2631,
  steel: 0x8794a1,
  darkSteel: 0x3b4650,
  rubber: 0x1a2027,
  glass: 0x2c70b4,
  glassLight: 0xa9cdea,
  sun: 0xfff3dc,
  fog: 0xc4e4fb,
};

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available in this browser.');
  return { canvas, ctx };
}

export function toTexture(
  canvas: HTMLCanvasElement,
  options: { repeat?: boolean; anisotropy?: number } = {},
): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = options.anisotropy ?? 8;
  if (options.repeat) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
  } else {
    texture.wrapS = ClampToEdgeWrapping;
    texture.wrapT = ClampToEdgeWrapping;
  }
  texture.needsUpdate = true;
  return texture;
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  weight: number | string,
  family: string,
): number {
  let size = startSize;
  while (size > 10) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  return size;
}

const HEAVY_FONT = '"Arial Black", "Franklin Gothic Heavy", "Segoe UI", Impact, sans-serif';
const UI_FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

export function createRoofTexture(anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rng = mulberry32(1337);
  ctx.fillStyle = '#edf0f3';
  ctx.fillRect(0, 0, 512, 512);

  const cells = 4;
  const cell = 512 / cells;
  for (let iy = 0; iy < cells; iy++) {
    for (let ix = 0; ix < cells; ix++) {
      const shade = 236 + Math.floor(rng() * 10);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
      ctx.fillRect(ix * cell + 1, iy * cell + 1, cell - 2, cell - 2);
    }
  }

  // Fine concrete speckle
  for (let i = 0; i < 2600; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const light = rng() > 0.5;
    ctx.fillStyle = light ? `rgba(255,255,255,${0.05 + rng() * 0.08})` : `rgba(90,105,122,${0.025 + rng() * 0.05})`;
    const s = 0.6 + rng() * 1.4;
    ctx.fillRect(x, y, s, s);
  }

  // Subtle scuffs / weather streaks
  for (let i = 0; i < 16; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const len = 30 + rng() * 90;
    const grad = ctx.createLinearGradient(x, y, x + len, y + rng() * 8);
    grad.addColorStop(0, 'rgba(120,135,150,0)');
    grad.addColorStop(0.5, `rgba(120,135,150,${0.05 + rng() * 0.05})`);
    grad.addColorStop(1, 'rgba(120,135,150,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rng() - 0.5) * 10);
    ctx.stroke();
  }

  // Panel seams
  for (let i = 0; i <= cells; i++) {
    const p = i * cell;
    ctx.strokeStyle = 'rgba(96, 112, 130, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p + 2.5, 0);
    ctx.lineTo(p + 2.5, 512);
    ctx.moveTo(0, p + 2.5);
    ctx.lineTo(512, p + 2.5);
    ctx.stroke();
  }

  // Small expansion joints at the centre of each panel
  ctx.strokeStyle = 'rgba(105, 120, 136, 0.2)';
  ctx.lineWidth = 1.5;
  for (let iy = 0; iy < cells; iy++) {
    for (let ix = 0; ix < cells; ix++) {
      const cx = ix * cell + cell / 2;
      const cy = iy * cell + cell / 2;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy);
      ctx.lineTo(cx + 18, cy);
      ctx.moveTo(cx, cy - 18);
      ctx.lineTo(cx, cy + 18);
      ctx.stroke();
    }
  }

  return toTexture(canvas, { repeat: true, anisotropy });
}

function createFacadeTexture(style: FacadeStyle, anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const rng = mulberry32(style === 'white' ? 101 : style === 'gray' ? 202 : 303);
  const bays = 4;
  const floors = 4;
  const bayW = 256 / bays;
  const floorH = 256 / floors;

  if (style === 'glass') {
    ctx.fillStyle = '#0f2c49';
    ctx.fillRect(0, 0, 256, 256);
    const cols = 4;
    const rows = 4;
    const pw = 256 / cols;
    const ph = 256 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * pw + 3;
        const y = r * ph + 3;
        const w = pw - 6;
        const h = ph - 6;
        const tone = rng();
        const grad = ctx.createLinearGradient(x, y, x + w, y + h);
        if (tone > 0.72) {
          grad.addColorStop(0, '#79c0f2');
          grad.addColorStop(1, '#2f7fc7');
        } else if (tone > 0.3) {
          grad.addColorStop(0, '#4f9bdc');
          grad.addColorStop(1, '#2265a8');
        } else {
          grad.addColorStop(0, '#367bbd');
          grad.addColorStop(1, '#174a82');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);
        // Diagonal sky reflection
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.fillStyle = 'rgba(215, 240, 255, 0.16)';
        ctx.beginPath();
        ctx.moveTo(x - 10, y + h * (0.55 + rng() * 0.3));
        ctx.lineTo(x + w * (0.4 + rng() * 0.3), y - 6);
        ctx.lineTo(x + w * (0.7 + rng() * 0.2), y - 6);
        ctx.lineTo(x + w + 10, y + h * (0.45 + rng() * 0.3));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        // Thin inner highlight
        ctx.strokeStyle = 'rgba(185, 225, 255, 0.25)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      }
    }
    // Heavy mullions
    ctx.strokeStyle = '#122f4d';
    ctx.lineWidth = 4;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * pw, 0);
      ctx.lineTo(i * pw, 256);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * ph);
      ctx.lineTo(256, r * ph);
      ctx.stroke();
    }
    return toTexture(canvas, { repeat: true, anisotropy });
  }

  const base = style === 'white' ? '#e6ebef' : '#c6cfd7';
  const panelLight = style === 'white' ? '#edf1f4' : '#ced6dd';
  const panelDark = style === 'white' ? '#dbe2e8' : '#b9c3cc';
  const ledge = style === 'white' ? '#f8f9fa' : '#e7ecf0';
  const ledgeEdge = style === 'white' ? '#b6c1cb' : '#98a5b1';
  const frame = style === 'white' ? '#3e5265' : '#2a3b4b';
  const paneA = style === 'white' ? '#7fa4c3' : '#557590';
  const paneB = style === 'white' ? '#b3cde0' : '#84a0b8';
  const paneC = style === 'white' ? '#5f84a6' : '#3d5c77';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let r = 0; r < floors; r++) {
    const y = r * floorH;
    // Spandrel panel area (top 39 px of the floor cell)
    ctx.fillStyle = base;
    ctx.fillRect(0, y, 256, 39);

    for (let c = 0; c < bays; c++) {
      const x = c * bayW;
      const shade = rng() > 0.5 ? panelLight : panelDark;
      ctx.fillStyle = shade;
      ctx.fillRect(x + 2, y + 3, bayW - 4, 33);
      // Two small recessed panel insets
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x + 7, y + 7, bayW - 14, 11);
      ctx.fillStyle = 'rgba(70,88,104,0.10)';
      ctx.fillRect(x + 7, y + 21, bayW - 14, 11);
    }

    // Panel seams
    ctx.strokeStyle = 'rgba(88, 104, 120, 0.28)';
    ctx.lineWidth = 1.5;
    for (let c = 0; c <= bays; c++) {
      ctx.beginPath();
      ctx.moveTo(c * bayW, y);
      ctx.lineTo(c * bayW, y + 39);
      ctx.stroke();
    }

    // Ribbon window band
    const wy = y + 39;
    const wh = 20;
    ctx.fillStyle = frame;
    ctx.fillRect(0, wy, 256, wh);
    for (let c = 0; c < bays; c++) {
      const x = c * bayW;
      const panes = 2;
      const gap = 3;
      const pw = (bayW - gap * (panes + 1)) / panes;
      for (let p = 0; p < panes; p++) {
        const px = x + gap + p * (pw + gap);
        const py = wy + 3;
        const ph = wh - 6;
        const t = rng();
        const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        const a = t > 0.66 ? paneB : t > 0.28 ? paneA : paneC;
        const b = t > 0.5 ? paneA : paneC;
        grad.addColorStop(0, a);
        grad.addColorStop(1, b);
        ctx.fillStyle = grad;
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = 'rgba(255,255,255,0.24)';
        ctx.fillRect(px, py, pw, 2.2);
      }
    }

    // Slab ledge at the bottom of each floor
    ctx.fillStyle = ledge;
    ctx.fillRect(0, wy + wh, 256, floorH - wh - 39);
    ctx.fillStyle = ledgeEdge;
    ctx.fillRect(0, y + floorH - 2, 256, 2);
  }

  // Vertical bay seams (light)
  ctx.strokeStyle = 'rgba(95, 110, 125, 0.22)';
  ctx.lineWidth = 1;
  for (let c = 0; c <= bays; c++) {
    ctx.beginPath();
    ctx.moveTo(c * bayW, 0);
    ctx.lineTo(c * bayW, 256);
    ctx.stroke();
  }

  return toTexture(canvas, { repeat: true, anisotropy });
}

function createRedPanelTexture(anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const rng = mulberry32(888);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#e82a31');
  grad.addColorStop(0.5, '#db2028');
  grad.addColorStop(1, '#c81921');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Metal panel seams
  ctx.strokeStyle = 'rgba(95, 8, 14, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.beginPath();
  ctx.moveTo(128, 4);
  ctx.lineTo(128, 252);
  ctx.moveTo(4, 128);
  ctx.lineTo(252, 128);
  ctx.stroke();

  // Rivets
  for (const [x, y] of [
    [18, 18],
    [110, 18],
    [146, 18],
    [238, 18],
    [18, 110],
    [110, 110],
    [146, 110],
    [238, 110],
    [18, 146],
    [110, 146],
    [146, 146],
    [238, 146],
    [18, 238],
    [110, 238],
    [146, 238],
    [238, 238],
  ]) {
    ctx.fillStyle = 'rgba(255,160,160,0.55)';
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(80,0,5,0.45)';
    ctx.beginPath();
    ctx.arc(x + 1.4, y + 1.4, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle brushed scratches
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.025 + rng() * 0.05})`;
    ctx.lineWidth = 1;
    const y = rng() * 256;
    const x = rng() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8 + rng() * 28, y + (rng() - 0.5) * 3);
    ctx.stroke();
  }
  return toTexture(canvas, { repeat: true, anisotropy });
}

export function createCloudTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  const rng = mulberry32(4242);
  const blobs: Array<[number, number, number]> = [
    [150, 160, 78],
    [220, 130, 92],
    [300, 118, 100],
    [372, 146, 82],
    [270, 168, 110],
    [200, 174, 82],
    [330, 176, 96],
  ];
  for (let i = 0; i < 9; i++) {
    blobs.push([90 + rng() * 330, 150 + rng() * 50, 34 + rng() * 46]);
  }
  for (const [x, y, r] of blobs) {
    const grad = ctx.createRadialGradient(x, y - r * 0.15, r * 0.1, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.58, 'rgba(248,252,255,0.72)');
    grad.addColorStop(0.85, 'rgba(232,244,255,0.2)');
    grad.addColorStop(1, 'rgba(230,243,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Flatten the cloud base
  ctx.globalCompositeOperation = 'destination-out';
  const baseGrad = ctx.createLinearGradient(0, 186, 0, 256);
  baseGrad.addColorStop(0, 'rgba(0,0,0,0)');
  baseGrad.addColorStop(1, 'rgba(0,0,0,0.95)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 184, 512, 72);
  ctx.globalCompositeOperation = 'source-over';
  return toTexture(canvas);
}

export function createSkyTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 1024);
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0.0, '#0a4fc4');
  grad.addColorStop(0.18, '#1467dc');
  grad.addColorStop(0.34, '#2e87ec');
  grad.addColorStop(0.46, '#63b2f6');
  grad.addColorStop(0.52, '#b7e1ff');
  grad.addColorStop(0.56, '#d7efff');
  grad.addColorStop(0.64, '#a7d0ef');
  grad.addColorStop(1.0, '#7da5c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 1024);
  const tex = toTexture(canvas);
  tex.wrapS = RepeatWrapping;
  return tex;
}

export function createSunTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,255,252,1)');
  grad.addColorStop(0.12, 'rgba(255,251,235,0.95)');
  grad.addColorStop(0.3, 'rgba(255,244,210,0.42)');
  grad.addColorStop(0.62, 'rgba(220,238,255,0.12)');
  grad.addColorStop(1, 'rgba(200,230,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(canvas);
}

export function createSectionSignTexture(
  sectionCode: string,
  title: string,
  subtitle: string,
  anisotropy = 8,
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 384);
  // Deep slate panel with a diagonal sheen
  const bg = ctx.createLinearGradient(0, 0, 1024, 384);
  bg.addColorStop(0, '#0c141d');
  bg.addColorStop(0.6, '#111d2a');
  bg.addColorStop(1, '#0a1118');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 384);

  // Red accent bar
  ctx.fillStyle = '#e6272f';
  ctx.fillRect(0, 0, 24, 384);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(24, 0, 3, 384);

  // Kicker
  ctx.fillStyle = '#e6272f';
  ctx.font = `800 30px ${UI_FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = '6px';
  ctx.fillText(`SECTION ${sectionCode}  //  ROOFTOP FLOW`, 70, 86);
  ctx.letterSpacing = '0px';

  // Title
  ctx.fillStyle = '#ffffff';
  fitFont(ctx, title, 690, 108, 900, HEAVY_FONT);
  ctx.fillText(title, 64, 220);

  // Subtitle
  ctx.fillStyle = '#a9bccf';
  ctx.font = `600 31px ${UI_FONT}`;
  ctx.letterSpacing = '2px';
  ctx.fillText(subtitle.toUpperCase(), 70, 302);
  ctx.letterSpacing = '0px';

  // Bottom ruler line
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(70, 338, 880, 2);
  ctx.fillStyle = '#e6272f';
  ctx.fillRect(70, 336, 150, 6);

  // Chevron motif on the right
  const chevron = (x: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 20;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(x, 108);
    ctx.lineTo(x + 74, 184);
    ctx.lineTo(x, 260);
    ctx.stroke();
  };
  chevron(798, '#e6272f');
  chevron(862, '#e6272f');
  chevron(926, 'rgba(255,255,255,0.9)');

  return toTexture(canvas, { anisotropy });
}

export function createCheckpointLabelTexture(index: number, anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(768, 180);
  ctx.clearRect(0, 0, 768, 180);
  // Rounded dark panel
  const rounded = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(10, 17, 25, 0.9)';
  rounded(10, 22, 710, 136, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#e6272f';
  rounded(10, 22, 22, 136, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.font = `900 58px ${HEAVY_FONT}`;
  ctx.fillText(`CHECKPOINT 0${index}`, 62, 82);
  ctx.fillStyle = '#9fb1c4';
  ctx.font = `600 24px ${UI_FONT}`;
  ctx.letterSpacing = '4px';
  ctx.fillText('PASS THROUGH TO SAVE YOUR RUN', 64, 129);
  ctx.letterSpacing = '0px';
  // Check mark badge
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(672, 86);
  ctx.lineTo(690, 104);
  ctx.lineTo(728, 62);
  ctx.stroke();
  return toTexture(canvas, { anisotropy });
}

export function createFinishBannerTexture(anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 300);
  ctx.fillStyle = '#dd2028';
  ctx.fillRect(0, 0, 1024, 300);
  // subtle panel gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, 'rgba(255,255,255,0.12)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(70,0,0,0.2)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 300);

  // Checkered strips
  const sq = 22;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 1024 / sq; i++) {
      ctx.fillStyle = (i + row) % 2 === 0 ? '#ffffff' : '#131b24';
      ctx.fillRect(i * sq, row === 0 ? 0 : 278, sq, sq);
    }
  }
  ctx.fillStyle = '#ffffff';
  fitFont(ctx, 'FINISH', 800, 178, 900, HEAVY_FONT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', 512, 136);
  ctx.font = `700 28px ${UI_FONT}`;
  ctx.letterSpacing = '8px';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('ROOFTOP FLOW  //  END OF THE LINE', 522, 236);
  ctx.letterSpacing = '0px';
  ctx.textAlign = 'left';
  return toTexture(canvas, { anisotropy });
}

export function createFloorDecalTexture(
  text: string,
  options: { color?: string; sub?: string; chevrons?: boolean; anisotropy?: number } = {},
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 320);
  const color = options.color ?? '#df2028';
  ctx.clearRect(0, 0, 1024, 320);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const textMax = options.chevrons === false ? 880 : 740;
  fitFont(ctx, text, textMax, 188, 900, HEAVY_FONT);
  ctx.fillStyle = color;
  ctx.fillText(text, 512, 148);

  if (options.chevrons !== false) {
    const drawChevron = (x: number, dir: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 26;
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      ctx.moveTo(x - 34 * dir, 74);
      ctx.lineTo(x + 26 * dir, 148);
      ctx.lineTo(x - 34 * dir, 222);
      ctx.stroke();
    };
    drawChevron(42, 1);
    drawChevron(982, -1);
  }

  if (options.sub) {
    ctx.font = `700 38px ${UI_FONT}`;
    ctx.letterSpacing = '6px';
    ctx.fillStyle = color;
    ctx.fillText(options.sub, 512, 280);
    ctx.letterSpacing = '0px';
  }
  return toTexture(canvas, { anisotropy: options.anisotropy ?? 8 });
}

export function createChevronTexture(color = '#e1252c', anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);
  ctx.strokeStyle = color;
  ctx.lineWidth = 30;
  ctx.lineJoin = 'miter';
  for (let i = 0; i < 2; i++) {
    const y = 170 + i * 185;
    ctx.beginPath();
    ctx.moveTo(38, y + 105);
    ctx.lineTo(128, y);
    ctx.lineTo(218, y + 105);
    ctx.stroke();
  }
  return toTexture(canvas, { anisotropy });
}

export function createRedStripeTexture(anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 64);
  ctx.fillStyle = '#e1252c';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(i * 40, 0);
    ctx.beginPath();
    ctx.moveTo(4, 64);
    ctx.lineTo(24, 0);
    ctx.lineTo(36, 0);
    ctx.lineTo(16, 64);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  return toTexture(canvas, { repeat: true, anisotropy });
}

/**
 * Red wall-run surface with guidance chevrons. `chevronRight` controls the arrow
 * direction in texture space so it points along travel (-Z) on either wall side.
 */
export function createWallRunTexture(chevronRight: boolean, anisotropy = 8): CanvasTexture {
  // Square 512px tile maps to a 3.6 m x 3.6 m painted steel panel on the wall.
  // Tiling in both axes keeps the pattern crisp when the camera is only ~0.5 m away.
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#e72a31');
  grad.addColorStop(0.5, '#de2129');
  grad.addColorStop(1, '#ce1a22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical panel shading
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = x % 128 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(70,0,4,0.04)';
    ctx.fillRect(x, 0, 64, 512);
  }

  // Raised steel panel border
  ctx.strokeStyle = 'rgba(92,8,13,0.62)';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 500, 500);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 472);

  // Corner rivets
  for (const [x, y] of [
    [44, 44],
    [468, 44],
    [44, 468],
    [468, 468],
  ] as const) {
    ctx.fillStyle = 'rgba(255,175,175,0.5)';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(70,0,5,0.45)';
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two crisp guidance chevrons pointing along the direction of travel
  const dir = chevronRight ? 1 : -1;
  ctx.save();
  ctx.translate(256, 256);
  ctx.scale(dir, 1);
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';

  const chevron = (offsetX: number, color: string, width: number) => {
    // Soft dark drop edge
    ctx.strokeStyle = 'rgba(86, 6, 11, 0.55)';
    ctx.lineWidth = width + 10;
    ctx.beginPath();
    ctx.moveTo(offsetX - 140, -96);
    ctx.lineTo(offsetX - 44, 0);
    ctx.lineTo(offsetX - 140, 96);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(offsetX - 140, -96);
    ctx.lineTo(offsetX - 44, 0);
    ctx.lineTo(offsetX - 140, 96);
    ctx.stroke();
  };

  chevron(-62, 'rgba(255,255,255,0.48)', 34);
  chevron(112, '#ffffff', 46);
  ctx.restore();

  // Small alignment ticks near the leading edge
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(256 - 30, 40, 60, 6);
  ctx.fillRect(256 - 30, 466, 60, 6);

  return toTexture(canvas, { repeat: true, anisotropy });
}

export function createDuctOverlayTexture(label: string, anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#e52a31');
  grad.addColorStop(0.5, '#d71f27');
  grad.addColorStop(1, '#bd171e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Panel flanges
  ctx.strokeStyle = 'rgba(92, 8, 14, 0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 1014, 246);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(14, 14, 996, 4);

  // Vent louvers on both sides
  const drawLouvers = (x0: number, x1: number) => {
    for (let y = 48; y <= 210; y += 23) {
      ctx.fillStyle = 'rgba(75, 5, 10, 0.55)';
      ctx.fillRect(x0, y, x1 - x0, 10);
      ctx.fillStyle = 'rgba(255, 150, 150, 0.32)';
      ctx.fillRect(x0, y - 3, x1 - x0, 2.5);
    }
  };
  drawLouvers(36, 236);
  drawLouvers(788, 988);

  // Center label block
  ctx.fillStyle = 'rgba(15, 22, 30, 0.9)';
  ctx.fillRect(272, 44, 480, 168);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 5;
  ctx.strokeRect(280, 52, 464, 152);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, label, 410, 54, 900, HEAVY_FONT);
  ctx.fillText(label, 512, 108);
  ctx.letterSpacing = '2px';
  fitFont(ctx, 'SLIDE UNDER  ·  1.1 M CLEARANCE', 430, 27, 700, UI_FONT);
  ctx.fillStyle = '#ffd7d8';
  ctx.fillText('SLIDE UNDER  ·  1.1 M CLEARANCE', 512, 160);
  ctx.letterSpacing = '0px';
  ctx.textAlign = 'left';

  return toTexture(canvas, { anisotropy });
}

export function createFinishLineTexture(anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 96);
  const cell = 32;
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f7f8f9' : '#131b24';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = '#e1252c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 88);
  return toTexture(canvas, { anisotropy });
}

export function createACGrilleTexture(anisotropy = 8): CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = '#e4e9ed';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(75, 90, 105, 0.65)';
  ctx.lineWidth = 2;
  for (let y = 20; y < 110; y += 10) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(112, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(70, 85, 100, 0.35)';
  ctx.strokeRect(8, 8, 112, 112);
  return toTexture(canvas, { repeat: true, anisotropy });
}

/**
 * Shared procedural materials + texture factories. Everything visual in the game is
 * generated here from geometry or 2D canvas drawing — no external assets are loaded.
 */
export class MaterialLibrary {
  readonly anisotropy: number;

  readonly roofBase: Texture;
  readonly facadeBases: Record<FacadeStyle, Texture>;
  readonly redPanelTex: Texture;
  readonly redStripeTex: Texture;
  readonly acGrilleTex: Texture;

  readonly redMat: MeshStandardMaterial;
  readonly redPanelMat: MeshStandardMaterial;
  readonly ductBottomMat: MeshStandardMaterial;
  readonly redDarkMat: MeshStandardMaterial;
  readonly redEmissiveMat: MeshStandardMaterial;
  readonly whiteMat: MeshStandardMaterial;
  readonly whiteTrimMat: MeshStandardMaterial;
  readonly grayWhiteMat: MeshStandardMaterial;
  readonly steelMat: MeshStandardMaterial;
  readonly darkSteelMat: MeshStandardMaterial;
  readonly inkMat: MeshStandardMaterial;
  readonly rubberMat: MeshStandardMaterial;
  readonly glassMat: MeshStandardMaterial;
  readonly glassFrostedMat: MeshStandardMaterial;
  readonly darkMat: MeshStandardMaterial;
  readonly acBodyMat: MeshStandardMaterial;
  readonly acGrilleMat: MeshStandardMaterial;
  readonly bulbMat: MeshStandardMaterial;
  readonly redLampMat: MeshStandardMaterial;

  constructor(anisotropy = 8) {
    this.anisotropy = anisotropy;
    this.roofBase = createRoofTexture(anisotropy);
    this.facadeBases = {
      white: createFacadeTexture('white', anisotropy),
      gray: createFacadeTexture('gray', anisotropy),
      glass: createFacadeTexture('glass', anisotropy),
    };
    this.redPanelTex = createRedPanelTexture(anisotropy);
    this.redStripeTex = createRedStripeTexture(anisotropy);
    this.acGrilleTex = createACGrilleTexture(anisotropy);

    this.redMat = new MeshStandardMaterial({ color: PALETTE.red, roughness: 0.42, metalness: 0.18 });
    this.redPanelMat = new MeshStandardMaterial({
      map: this.redPanelTex,
      color: 0xffffff,
      roughness: 0.46,
      metalness: 0.2,
    });
    // Slightly self-lit underside so sliding under a duct never turns into a black wall of shadow.
    this.ductBottomMat = new MeshStandardMaterial({
      color: 0xe4262e,
      emissive: 0x6a0d13,
      emissiveIntensity: 0.55,
      roughness: 0.56,
      metalness: 0.12,
    });
    this.redDarkMat = new MeshStandardMaterial({ color: PALETTE.redDark, roughness: 0.5, metalness: 0.2 });
    this.redEmissiveMat = new MeshStandardMaterial({
      color: PALETTE.red,
      emissive: 0xff2632,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.1,
    });
    this.whiteMat = new MeshStandardMaterial({ color: 0xe9edf0, roughness: 0.82, metalness: 0.02 });
    this.whiteTrimMat = new MeshStandardMaterial({ color: PALETTE.trim, roughness: 0.72, metalness: 0.03 });
    this.grayWhiteMat = new MeshStandardMaterial({ color: 0xd5dce2, roughness: 0.85, metalness: 0.02 });
    this.steelMat = new MeshStandardMaterial({ color: PALETTE.steel, roughness: 0.38, metalness: 0.55 });
    this.darkSteelMat = new MeshStandardMaterial({ color: PALETTE.darkSteel, roughness: 0.46, metalness: 0.45 });
    this.inkMat = new MeshStandardMaterial({ color: PALETTE.ink, roughness: 0.55, metalness: 0.15 });
    this.rubberMat = new MeshStandardMaterial({ color: PALETTE.rubber, roughness: 0.92, metalness: 0.0 });
    this.glassMat = new MeshStandardMaterial({
      color: 0x7dc4ef,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.glassFrostedMat = new MeshStandardMaterial({
      color: 0xbfe2f6,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    this.darkMat = new MeshStandardMaterial({ color: 0x25313d, roughness: 0.9, metalness: 0.0 });
    this.acBodyMat = new MeshStandardMaterial({ color: 0xe7ebee, roughness: 0.66, metalness: 0.16 });
    this.acGrilleMat = new MeshStandardMaterial({
      map: this.acGrilleTex,
      color: 0xffffff,
      roughness: 0.6,
      metalness: 0.2,
    });
    this.bulbMat = new MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    this.redLampMat = new MeshStandardMaterial({
      color: 0xff3b44,
      emissive: 0xff1e2a,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    });
  }

  createRoofMaterial(width: number, depth: number): MeshStandardMaterial {
    const map = this.roofBase.clone();
    map.needsUpdate = true;
    map.wrapS = RepeatWrapping;
    map.wrapT = RepeatWrapping;
    map.repeat.set(Math.max(1, width / 7.2), Math.max(1, depth / 7.2));
    return new MeshStandardMaterial({
      map,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.02,
    });
  }

  createFacadeMaterial(style: FacadeStyle, width: number, height: number): MeshStandardMaterial {
    const map = this.facadeBases[style].clone();
    map.needsUpdate = true;
    map.wrapS = RepeatWrapping;
    map.wrapT = RepeatWrapping;
    const tileW = style === 'glass' ? 12 : 12.5;
    const tileH = style === 'glass' ? 12.5 : 14;
    map.repeat.set(Math.max(0.5, width / tileW), Math.max(0.5, height / tileH));
    if (style === 'glass') {
      return new MeshStandardMaterial({
        map,
        color: 0xffffff,
        roughness: 0.2,
        metalness: 0.22,
      });
    }
    return new MeshStandardMaterial({
      map,
      color: 0xffffff,
      roughness: 0.8,
      metalness: 0.02,
    });
  }

  createWallRunMaterial(chevronRight: boolean, wallLength: number, wallHeight: number): MeshStandardMaterial {
    const map = createWallRunTexture(chevronRight, this.anisotropy);
    map.wrapS = RepeatWrapping;
    map.wrapT = RepeatWrapping;
    map.repeat.set(Math.max(1, wallLength / 3.6), Math.max(1, wallHeight / 3.6));
    return new MeshStandardMaterial({
      map,
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.16,
    });
  }

  createDuctFrontMaterial(label: string): MeshStandardMaterial {
    const map = createDuctOverlayTexture(label, this.anisotropy);
    return new MeshStandardMaterial({
      map,
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.18,
    });
  }

  createUnlitDecalMaterial(texture: Texture): MeshBasicMaterial {
    return new MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      toneMapped: true,
    });
  }

  createSignMaterial(texture: Texture): MeshStandardMaterial {
    return new MeshStandardMaterial({
      map: texture,
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.05,
      emissive: 0xffffff,
      emissiveMap: texture,
      emissiveIntensity: 0.22,
    });
  }
}
