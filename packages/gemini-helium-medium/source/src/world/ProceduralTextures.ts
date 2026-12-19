import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Sunlit white rooftop concrete with expansion seams and subtle weathering. */
export function createRooftopConcreteTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);
  const rand = seededRand(101);

  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, 0, size, size);

  // Subtle large tonal patches
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 30 + rand() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const v = 228 + Math.floor(rand() * 20);
    g.addColorStop(0, `rgba(${v}, ${v + 2}, ${Math.min(255, v + 5)}, 0.16)`);
    g.addColorStop(1, 'rgba(242, 244, 247, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine mineral grain
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const shade = 212 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.22)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Clean architectural concrete panel grid
  ctx.strokeStyle = 'rgba(170, 182, 198, 0.45)';
  ctx.lineWidth = 2;
  const step = 128;
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Subtle seam highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  for (let p = 0; p < size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p + 2, 0);
    ctx.lineTo(p + 2, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p + 2);
    ctx.lineTo(size, p + 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Dark metallic rooftop hatch grate (inspired by ref-2-rooftop.png). */
export function createMetalGrateTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size, size);

  ctx.fillStyle = '#242a32';
  ctx.fillRect(0, 0, size, size);

  const cells = 8;
  const cell = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const gx = x * cell + 4;
      const gy = y * cell + 4;
      const gw = cell - 8;
      const gh = cell - 8;
      const grad = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
      grad.addColorStop(0, '#c8d0d8');
      grad.addColorStop(0.5, '#9aa5b2');
      grad.addColorStop(1, '#4c5664');
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, gw, gh);

      ctx.fillStyle = 'rgba(28, 34, 42, 0.5)';
      ctx.fillRect(gx + 3, gy + 3, gw - 6, gh - 6);
    }
  }

  ctx.strokeStyle = '#d5dbe2';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, size - 6, size - 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Bright blue-tinted glass skyscraper facade with horizontal floor bands. */
export function createGlassFacadeTexture(variant: 'blue' | 'banded' | 'office'): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const [canvas, ctx] = createCanvas(w, h);
  const rand = seededRand(variant === 'blue' ? 7 : variant === 'banded' ? 19 : 31);

  if (variant === 'blue') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#5a9fd0');
    bg.addColorStop(0.55, '#3b7aad');
    bg.addColorStop(1, '#265884');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle sky reflection diagonal
    ctx.fillStyle = 'rgba(220, 240, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.65, 0);
    ctx.lineTo(0, h * 0.55);
    ctx.closePath();
    ctx.fill();

    // Window grid
    const cols = 8;
    const rows = 24;
    const cw = w / cols;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bright = rand();
        if (bright > 0.78) {
          ctx.fillStyle = 'rgba(215, 240, 255, 0.25)';
          ctx.fillRect(c * cw + 2, r * rh + 3, cw - 4, rh - 5);
        } else if (bright < 0.2) {
          ctx.fillStyle = 'rgba(18, 45, 72, 0.28)';
          ctx.fillRect(c * cw + 2, r * rh + 3, cw - 4, rh - 5);
        }
      }
      // Floor slab line
      ctx.fillStyle = 'rgba(235, 244, 252, 0.45)';
      ctx.fillRect(0, r * rh, w, 3);
    }
    ctx.fillStyle = 'rgba(200, 224, 244, 0.28)';
    for (let c = 0; c < cols; c++) {
      ctx.fillRect(c * cw, 0, 2, h);
    }
  } else if (variant === 'banded') {
    // High-contrast white spandrels + dark blue glass ribbon windows (like ref-1 & ref-2)
    ctx.fillStyle = '#e7edf3';
    ctx.fillRect(0, 0, w, h);
    const floors = 16;
    const fh = h / floors;
    for (let f = 0; f < floors; f++) {
      ctx.fillStyle = '#25394f';
      ctx.fillRect(0, f * fh + 6, w, fh - 14);
      // Window mullions
      ctx.fillStyle = '#4c6d8e';
      for (let c = 0; c < 12; c++) {
        const x = c * (w / 12);
        ctx.fillRect(x, f * fh + 6, 2, fh - 14);
        if (rand() > 0.65) {
          ctx.fillStyle = 'rgba(165, 212, 245, 0.28)';
          ctx.fillRect(x + 2, f * fh + 6, w / 12 - 3, fh - 14);
          ctx.fillStyle = '#4c6d8e';
        }
      }
    }
  } else {
    // Cool concrete office facade with recessed window pairs
    ctx.fillStyle = '#cfd8e2';
    ctx.fillRect(0, 0, w, h);
    const floors = 14;
    const cols = 6;
    const fh = h / floors;
    const cw = w / cols;
    for (let f = 0; f < floors; f++) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(0, f * fh, w, 4);
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = rand() > 0.5 ? '#2f4f6d' : '#41698b';
        ctx.fillRect(c * cw + 6, f * fh + 9, cw - 12, fh - 15);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Crisp architectural white wall panel texture for wall-run surfaces. */
export function createWallRunTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const [canvas, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#e6241e';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal grip/speed lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let y = 24; y < h; y += 36) {
    ctx.fillRect(0, y, w, 4);
  }

  // Forward chevron indicators
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'square';
  for (let x = 64; x < w; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x - 24, h * 0.28);
    ctx.lineTo(x + 18, h * 0.5);
    ctx.lineTo(x - 24, h * 0.72);
    ctx.stroke();
  }

  // Clean panel frame
  ctx.strokeStyle = 'rgba(130, 10, 8, 0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Bright sky dome texture with wispy white clouds like ref-2-rooftop.png. */
export function createSkyTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const [canvas, ctx] = createCanvas(w, h);
  const rand = seededRand(404);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#1e80d6');
  grad.addColorStop(0.28, '#4ba8ea');
  grad.addColorStop(0.48, '#a4dbf8');
  grad.addColorStop(0.56, '#e6f5fd');
  grad.addColorStop(0.68, '#b9dcf2');
  grad.addColorStop(1.0, '#6c9ec4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit cirrus/cumulus cloud wisps near upper horizon
  for (let i = 0; i < 48; i++) {
    const cx = rand() * w;
    const cy = h * (0.28 + rand() * 0.23);
    const rx = 45 + rand() * 110;
    const ry = 10 + rand() * 24;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    cg.addColorStop(0.6, 'rgba(242, 250, 255, 0.22)');
    cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Bright sun disc glow
  const sx = w * 0.18;
  const sy = h * 0.26;
  const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 140);
  sg.addColorStop(0, 'rgba(255, 255, 245, 0.98)');
  sg.addColorStop(0.18, 'rgba(255, 252, 232, 0.65)');
  sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 150, sy - 150, 300, 300);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
