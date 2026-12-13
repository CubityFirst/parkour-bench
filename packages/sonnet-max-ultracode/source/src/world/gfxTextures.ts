/**
 * Procedural canvas painters for the material library and the billboard atlas.
 * Every painter returns plain canvases; Materials.ts turns them into textures. All colour
 * canvases tile seamlessly (anything near the edge is drawn wrapped).
 *
 * Scale conventions (tile = world metres per texture repeat, see DEFAULT_TILE in Materials.ts):
 *  roof 6 m (3 m slabs), concrete 4 m, facade 16 m (4 floors of 4 m), glass 12 m (4 floors of 3 m,
 *  8 panels of 1.5 m), red 4 m, metal 2 m, dark 2 m.
 */
import { addNoise, makeCanvas, mulberry32, wrapBlob, wrapRect } from './gfxCanvas';

export interface PaintedMap {
  color: HTMLCanvasElement;
  /** Optional roughness map (green channel = roughness, linear). Same layout as `color`. */
  rough?: HTMLCanvasElement;
}

/** Light concrete roof: 3 m slabs with seams, faint stains and fine grain. Mean albedo ~0.84 linear. */
export function paintRoof(): PaintedMap {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(1101);
  ctx.fillStyle = '#ecedf0';
  ctx.fillRect(0, 0, S, S);
  // very faint per-slab tone variation
  for (let sy = 0; sy < 2; sy++) {
    for (let sx = 0; sx < 2; sx++) {
      const d = Math.floor(rng() * 8) - 4;
      ctx.fillStyle = `rgba(${d > 0 ? '255,255,255' : '120,135,155'},${Math.abs(d) * 0.012})`;
      ctx.fillRect(sx * 256, sy * 256, 256, 256);
    }
  }
  // soft stains / weathering
  for (let i = 0; i < 16; i++) {
    wrapBlob(ctx, S, S, rng() * S, rng() * S, 40 + rng() * 90, 25 + rng() * 70, '140,152,170', 0.035 + rng() * 0.04);
  }
  // faint vertical rain streaks
  for (let i = 0; i < 26; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const g = ctx.createLinearGradient(0, y, 0, y + 80 + rng() * 120);
    g.addColorStop(0, 'rgba(150,160,175,0)');
    g.addColorStop(0.4, `rgba(150,160,175,${0.035 + rng() * 0.03})`);
    g.addColorStop(1, 'rgba(150,160,175,0)');
    ctx.fillStyle = g;
    wrapRect(ctx, S, S, x, y, 2 + rng() * 3, 200);
  }
  // seams between 3 m slabs (dark groove + bright lip)
  for (const p of [0, 256]) {
    ctx.fillStyle = '#c4cad3';
    wrapRect(ctx, S, S, p - 1.5, 0, 3, S);
    wrapRect(ctx, S, S, 0, p - 1.5, S, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    wrapRect(ctx, S, S, p + 1.5, 0, 1.5, S);
    wrapRect(ctx, S, S, 0, p + 1.5, S, 1.5);
  }
  // fine control joints at 1.5 m (very faint)
  ctx.fillStyle = 'rgba(160,170,185,0.35)';
  for (const p of [128, 384]) {
    wrapRect(ctx, S, S, p - 0.5, 0, 1, S);
    wrapRect(ctx, S, S, 0, p - 0.5, S, 1);
  }
  addNoise(ctx, S, S, rng, 3.2);
  return { color: canvas };
}

/** Smooth white concrete with faint formwork lines and tie holes (4 m tile). */
export function paintConcrete(): PaintedMap {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(2202);
  ctx.fillStyle = '#f2f3f5';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) {
    wrapBlob(ctx, S, S, rng() * S, rng() * S, 30 + rng() * 60, 30 + rng() * 60, '150,160,175', 0.03 + rng() * 0.03);
  }
  // 1 m formwork panels
  ctx.fillStyle = 'rgba(190,198,210,0.55)';
  for (let p = 0; p < S; p += 64) {
    wrapRect(ctx, S, S, 0, p - 0.5, S, 1);
    wrapRect(ctx, S, S, p - 0.5, 0, 1, S);
  }
  // tie holes at panel corners every 2 m
  ctx.fillStyle = 'rgba(150,160,175,0.7)';
  for (let y = 32; y < S; y += 128) {
    for (let x = 32; x < S; x += 128) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  addNoise(ctx, S, S, rng, 2.4);
  return { color: canvas };
}

/**
 * White office facade with continuous ribbon windows. 1024 px = 16 m (64 px / m), 4 floors of
 * 4 m; window band from 0.95 m to 3.05 m above each floor level. v = world y / tile keeps rows
 * aligned at the same heights for every building.
 */
export function paintFacade(): PaintedMap {
  const S = 1024;
  const PPM = 64;
  const FLOOR = 256;
  const rng = mulberry32(3303);
  const draw = (ctx: CanvasRenderingContext2D, rough: boolean, scale: number): void => {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.fillStyle = rough ? 'rgb(205,205,205)' : '#f5f7fa';
    ctx.fillRect(0, 0, S, S);
    for (let f = 0; f < 4; f++) {
      const yb = (f + 1) * FLOOR; // floor level (bottom of this band, v continues upward)
      const wb = yb - 0.95 * PPM;
      const wt = yb - 3.05 * PPM;
      if (!rough) {
        // spandrel panel joints (2 m) and floor slab edge line
        ctx.fillStyle = 'rgba(190,200,212,0.55)';
        for (let x = 0; x < S; x += 128) ctx.fillRect(x - 1, wb, 2, yb - wb);
        for (let x = 0; x < S; x += 128) ctx.fillRect(x - 1, wt - 0.9 * PPM + 0, 2, 0.9 * PPM);
        ctx.fillStyle = 'rgba(176,188,202,0.8)';
        ctx.fillRect(0, yb - 1.5, S, 3);
        // window glass
        const g = ctx.createLinearGradient(0, wt, 0, wb);
        g.addColorStop(0, '#92b7da');
        g.addColorStop(0.55, '#5f8db9');
        g.addColorStop(1, '#3f6c98');
        ctx.fillStyle = g;
        ctx.fillRect(0, wt, S, wb - wt);
        // per 2 m bay reflection variation (sky / cloud / dark interior)
        for (let x = 0; x < S; x += 128) {
          const r = rng();
          ctx.fillStyle = r < 0.35 ? `rgba(255,255,255,${0.05 + rng() * 0.18})` : `rgba(20,40,70,${rng() * 0.16})`;
          ctx.fillRect(x, wt, 128, wb - wt);
          if (rng() < 0.4) {
            const dg = ctx.createLinearGradient(x, wt, x + 128, wb);
            dg.addColorStop(0, 'rgba(255,255,255,0)');
            dg.addColorStop(0.5, 'rgba(255,255,255,0.16)');
            dg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = dg;
            ctx.fillRect(x, wt, 128, wb - wt);
          }
        }
        // soft shadow under the slab overhang
        const sg = ctx.createLinearGradient(0, wt, 0, wt + 16);
        sg.addColorStop(0, 'rgba(15,40,80,0.4)');
        sg.addColorStop(1, 'rgba(15,40,80,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, wt, S, 16);
        // window frame + mullions every 2 m
        ctx.fillStyle = '#b4bfcc';
        ctx.fillRect(0, wt - 1.5, S, 3);
        ctx.fillRect(0, wb - 1.5, S, 3);
        ctx.fillStyle = '#e8edf3';
        for (let x = 0; x < S; x += 128) ctx.fillRect(x - 2.5, wt, 5, wb - wt);
      } else {
        ctx.fillStyle = 'rgb(28,28,28)'; // glossy glass
        ctx.fillRect(0, wt, S, wb - wt);
        ctx.fillStyle = 'rgb(120,120,120)'; // frames
        ctx.fillRect(0, wt - 1.5, S, 3);
        ctx.fillRect(0, wb - 1.5, S, 3);
        for (let x = 0; x < S; x += 128) ctx.fillRect(x - 2.5, wt, 5, wb - wt);
      }
    }
    ctx.restore();
  };
  const c = makeCanvas(S, S);
  draw(c.ctx, false, 1);
  addNoise(c.ctx, S, S, rng, 2);
  const r = makeCanvas(512, 512);
  draw(r.ctx, true, 0.5);
  return { color: c.canvas, rough: r.canvas };
}

/**
 * Blue reflective curtain wall. 1024 px = 12 m (85.3 px / m): 4 floors of 3 m, 8 panels of
 * 1.5 m. Each floor band: vision glass with a sky gradient over a darker 0.8 m spandrel.
 */
export function paintGlass(): PaintedMap {
  const S = 1024;
  const FLOOR = 256;
  const PANEL = 128;
  const SPAN = 68;
  const rng = mulberry32(4404);
  const panelTone: number[] = [];
  for (let i = 0; i < 4 * 8; i++) panelTone.push(rng());
  const draw = (ctx: CanvasRenderingContext2D, rough: boolean, scale: number): void => {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.fillStyle = rough ? 'rgb(60,60,60)' : '#4d7fae';
    ctx.fillRect(0, 0, S, S);
    for (let f = 0; f < 4; f++) {
      const yb = (f + 1) * FLOOR;
      const yt = yb - FLOOR;
      const vb = yb - SPAN; // bottom of vision glass
      for (let p = 0; p < 8; p++) {
        const x = p * PANEL;
        const t = panelTone[f * 8 + p]!;
        if (!rough) {
          const g = ctx.createLinearGradient(0, yt, 0, vb);
          g.addColorStop(0, '#b3d6f2');
          g.addColorStop(0.45, '#78aede');
          g.addColorStop(1, '#4f88bd');
          ctx.fillStyle = g;
          ctx.fillRect(x, yt, PANEL, vb - yt);
          // per-panel reflection variation
          if (t < 0.25) {
            ctx.fillStyle = `rgba(255,255,255,${0.1 + t * 0.5})`;
            ctx.fillRect(x, yt, PANEL, vb - yt);
          } else if (t > 0.75) {
            ctx.fillStyle = `rgba(10,35,70,${(t - 0.75) * 0.9})`;
            ctx.fillRect(x, yt, PANEL, vb - yt);
          }
          if (t > 0.4 && t < 0.62) {
            const dg = ctx.createLinearGradient(x, yt, x + PANEL, vb);
            dg.addColorStop(0, 'rgba(255,255,255,0)');
            dg.addColorStop(0.5, 'rgba(255,255,255,0.22)');
            dg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = dg;
            ctx.fillRect(x, yt, PANEL, vb - yt);
          }
          // spandrel
          const sg = ctx.createLinearGradient(0, vb, 0, yb);
          sg.addColorStop(0, '#41688e');
          sg.addColorStop(1, '#385b80');
          ctx.fillStyle = sg;
          ctx.fillRect(x, vb, PANEL, SPAN);
        } else {
          ctx.fillStyle = 'rgb(26,26,26)'; // vision glass: roughness ~0.1
          ctx.fillRect(x, yt, PANEL, vb - yt);
          ctx.fillStyle = 'rgb(115,115,115)'; // spandrel: ~0.45
          ctx.fillRect(x, vb, PANEL, SPAN);
        }
      }
      // transoms + mullions
      if (!rough) {
        ctx.fillStyle = '#2d4d70';
        ctx.fillRect(0, vb - 3, S, 6);
        ctx.fillRect(0, yb - 3, S, 6);
        ctx.fillStyle = 'rgba(160,200,235,0.6)';
        ctx.fillRect(0, vb + 3, S, 1.5);
        for (let p = 0; p < 8; p++) {
          ctx.fillStyle = '#2d4d70';
          ctx.fillRect(p * PANEL - 2, yt, 4, FLOOR);
          ctx.fillStyle = 'rgba(160,200,235,0.55)';
          ctx.fillRect(p * PANEL + 2, yt, 1.2, vb - yt);
        }
      } else {
        ctx.fillStyle = 'rgb(110,110,110)';
        ctx.fillRect(0, vb - 3, S, 6);
        ctx.fillRect(0, yb - 3, S, 6);
        for (let p = 0; p < 8; p++) ctx.fillRect(p * PANEL - 2, yt, 4, FLOOR);
      }
    }
    ctx.restore();
  };
  const c = makeCanvas(S, S);
  draw(c.ctx, false, 1);
  addNoise(c.ctx, S, S, rng, 1.6);
  const r = makeCanvas(512, 512);
  draw(r.ctx, true, 0.5);
  return { color: c.canvas, rough: r.canvas };
}

/** Saturated red steel panels with seams every 2 m (4 m tile). */
export function paintRed(): PaintedMap {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(5505);
  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#e5282d');
  g.addColorStop(0.5, '#e3262b');
  g.addColorStop(1, '#de2328');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#b81a20';
  for (const p of [0, 128]) {
    wrapRect(ctx, S, S, p - 1.5, 0, 3, S);
    wrapRect(ctx, S, S, 0, p - 1.5, S, 3);
  }
  ctx.fillStyle = 'rgba(255,120,120,0.45)';
  for (const p of [0, 128]) {
    wrapRect(ctx, S, S, p + 1.5, 0, 1, S);
    wrapRect(ctx, S, S, 0, p + 1.5, S, 1);
  }
  // rivets along the seams
  ctx.fillStyle = 'rgba(150,20,25,0.65)';
  for (let i = 0; i < 8; i++) {
    for (const p of [0, 128]) {
      ctx.beginPath();
      ctx.arc(p + 6, i * 32 + 16, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  addNoise(ctx, S, S, rng, 2);
  return { color: canvas };
}

/** Light brushed metal (2 m tile). */
export function paintMetal(): PaintedMap {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(6606);
  ctx.fillStyle = '#cdd2d8';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    const y = rng() * S;
    const l = 40 + rng() * 200;
    const x = rng() * S;
    ctx.fillStyle = rng() < 0.5 ? `rgba(255,255,255,${0.05 + rng() * 0.1})` : `rgba(110,120,135,${0.04 + rng() * 0.08})`;
    wrapRect(ctx, S, S, x, y, l, 1);
  }
  ctx.fillStyle = 'rgba(120,130,145,0.55)';
  wrapRect(ctx, S, S, -1, 0, 2, S);
  wrapRect(ctx, S, S, 0, -1, S, 2);
  addNoise(ctx, S, S, rng, 2.5);
  return { color: canvas };
}

/** Dark gray steel grate: 25 cm pitch, 6 cm bars (2 m tile). */
export function paintDark(): PaintedMap {
  const S = 256;
  const PITCH = 32;
  const BAR = 9;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(7707);
  ctx.fillStyle = '#16191d'; // gaps
  ctx.fillRect(0, 0, S, S);
  for (let p = 0; p < S; p += PITCH) {
    ctx.fillStyle = '#5b626b';
    wrapRect(ctx, S, S, p - BAR / 2, 0, BAR, S);
    wrapRect(ctx, S, S, 0, p - BAR / 2, S, BAR);
    ctx.fillStyle = 'rgba(150,158,168,0.55)';
    wrapRect(ctx, S, S, p - BAR / 2, 0, 1.5, S);
    wrapRect(ctx, S, S, 0, p - BAR / 2, S, 1.5);
  }
  addNoise(ctx, S, S, rng, 3);
  return { color: canvas };
}

/**
 * 2x2 atlas (1024x512) of four ORIGINAL abstract billboard designs (no text, no real brands).
 * Cell (col,row): variant & 3 -> col = v & 1, row = v >> 1 (row 0 = top).
 */
export function paintBillboardAtlas(): HTMLCanvasElement {
  const W = 1024;
  const H = 512;
  const { canvas, ctx } = makeCanvas(W, H);
  const cw = W / 2;
  const ch = H / 2;
  const ORANGE = '#f08a24';
  const NAVY = '#1d3557';
  const SKY = '#6fa8d6';
  const rng = mulberry32(8808);
  const cell = (v: number, fn: (w: number, h: number) => void): void => {
    ctx.save();
    ctx.translate((v & 1) * cw, (v >> 1) * ch);
    ctx.beginPath();
    ctx.rect(0, 0, cw, ch);
    ctx.clip();
    fn(cw, ch);
    ctx.restore();
  };
  // 0: orange field, big white ring with a navy sun-wedge and stripes
  cell(0, (w, h) => {
    ctx.fillStyle = ORANGE;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(w * 0.32, h * 0.5, h * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = NAVY;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h * 0.5);
    ctx.arc(w * 0.32, h * 0.5, h * 0.2, -Math.PI / 2, Math.PI / 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) ctx.fillRect(w * 0.58, h * (0.22 + i * 0.16), w * (0.34 - i * 0.05), h * 0.07);
  });
  // 1: pale field with diagonal navy / sky stripes and an orange chevron
  cell(1, (w, h) => {
    ctx.fillStyle = '#f2f6fb';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.5);
    for (let i = -6; i < 7; i++) {
      ctx.fillStyle = i % 2 === 0 ? NAVY : SKY;
      ctx.fillRect(i * 34 - 10, -h, 18, h * 2);
    }
    ctx.restore();
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.moveTo(w * 0.18, h * 0.2);
    ctx.lineTo(w * 0.62, h * 0.2);
    ctx.lineTo(w * 0.86, h * 0.5);
    ctx.lineTo(w * 0.62, h * 0.8);
    ctx.lineTo(w * 0.18, h * 0.8);
    ctx.lineTo(w * 0.42, h * 0.5);
    ctx.closePath();
    ctx.fill();
  });
  // 2: navy field, rising orange triangles and white dots
  cell(2, (w, h) => {
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? ORANGE : SKY;
      ctx.beginPath();
      ctx.moveTo(w * (0.1 + i * 0.2), h * 0.88);
      ctx.lineTo(w * (0.2 + i * 0.2), h * (0.62 - i * 0.14));
      ctx.lineTo(w * (0.3 + i * 0.2), h * 0.88);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * h * 0.45, 2 + rng() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // 3: white field, overlapping orange / sky circles with glyph-like bars
  cell(3, (w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.arc(w * 0.3, h * 0.45, h * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = SKY;
    ctx.beginPath();
    ctx.arc(w * 0.46, h * 0.45, h * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = NAVY;
    for (let i = 0; i < 5; i++) ctx.fillRect(w * 0.64, h * (0.2 + i * 0.12), w * (0.12 + ((i * 37) % 5) * 0.045), h * 0.06);
  });
  return canvas;
}
