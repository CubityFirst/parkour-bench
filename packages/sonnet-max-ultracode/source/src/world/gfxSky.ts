/**
 * Procedural equirectangular sky painter (drawn once, no per-frame cost).
 *
 * Canvas layout = three.js equirect mapping: u = atan2(dir.z, dir.x) / 2pi + 0.5 (u = 0.5 is +X,
 * u = 0.25 is -Z / north), v = asin(dir.y) / pi + 0.5 with the canvas top row = zenith.
 */
import { addNoise, makeCanvas, mulberry32 } from './gfxCanvas';

/** Sky colour straight at the horizon: the scene fog uses exactly this colour. */
export const SKY_HORIZON_HEX = 0xcfe6fa;
/** Sky colour at the zenith. */
export const SKY_ZENITH_HEX = 0x2f7fe0;

export const SKY_W = 2048;
export const SKY_H = 1024;

/** Canvas pixel of a world direction (unit-ish vector). */
export function skyPixel(dx: number, dy: number, dz: number): { x: number; y: number } {
  const l = Math.hypot(dx, dy, dz) || 1;
  const u = Math.atan2(dz / l, dx / l) / (Math.PI * 2) + 0.5;
  const el = Math.asin(Math.max(-1, Math.min(1, dy / l)));
  const v = el / Math.PI + 0.5;
  return { x: u * SKY_W, y: (1 - v) * SKY_H };
}

/** Paint the whole sky. `sun` is the direction towards the sun. */
export function paintSky(sun: readonly [number, number, number]): HTMLCanvasElement {
  const W = SKY_W;
  const H = SKY_H;
  const { canvas, ctx } = makeCanvas(W, H);
  const rng = mulberry32(90210);

  // --- gradient: saturated blue overhead, pale hazy band at the horizon (y = H/2) ---
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, '#2a74d6');
  g.addColorStop(0.16, '#2f7fe0');
  g.addColorStop(0.3, '#4d98e8');
  g.addColorStop(0.39, '#82bbef');
  g.addColorStop(0.45, '#b2d6f5');
  g.addColorStop(0.5, '#cfe6fa');
  g.addColorStop(0.56, '#d6e9fa');
  g.addColorStop(1.0, '#e4eef8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // --- soft sun glow (wrapped horizontally) ---
  const sp = skyPixel(sun[0], sun[1], sun[2]);
  const glow = (r: number, a0: number, a1: number, rgb: string): void => {
    for (const ox of [-W, 0, W]) {
      const cx = sp.x + ox;
      if (cx + r < 0 || cx - r > W) continue;
      const rg = ctx.createRadialGradient(cx, sp.y, 0, cx, sp.y, r);
      rg.addColorStop(0, `rgba(${rgb},${a0})`);
      rg.addColorStop(0.18, `rgba(${rgb},${a1})`);
      rg.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(cx - r, sp.y - r, r * 2, r * 2);
    }
  };
  glow(620, 0.5, 0.2, '255,246,224');
  glow(260, 0.9, 0.5, '255,248,230');
  glow(60, 1, 0.95, '255,255,255');

  // --- cumulus: banks of overlapping soft puffs, concentrated close to the horizon ---
  type Puff = { x: number; y: number; r: number };
  const puffs: Puff[] = [];
  const horizonY = H / 2;
  const degPx = H / 180;
  for (let c = 0; c < 26; c++) {
    const cx = rng() * W;
    const elev = 0.5 + Math.pow(rng(), 1.7) * 24; // degrees above the horizon
    const cy = horizonY - elev * degPx;
    const cw = 90 + rng() * 260;
    const chh = cw * (0.16 + rng() * 0.12);
    const n = 16 + Math.floor(cw / 9);
    for (let i = 0; i < n; i++) {
      const px = cx + (rng() - 0.5) * cw;
      const f = 1 - Math.abs((2 * (px - cx)) / cw); // 1 in the middle, 0 at the ends
      const r = (chh * 0.3 + chh * 0.6 * f) * (0.7 + rng() * 0.6);
      let py = cy - chh * 0.55 * f * rng();
      py = Math.min(py, cy + chh * 0.12 - r * 0.4); // flat-ish base
      puffs.push({ x: px, y: py, r });
    }
  }
  const drawPuff = (p: Puff, dy: number, rgb: string, a: number, rScale: number): void => {
    for (const ox of [-W, 0, W]) {
      const cx = p.x + ox;
      const rx = p.r * 1.35 * rScale;
      if (cx + rx < 0 || cx - rx > W) continue;
      ctx.save();
      ctx.translate(cx, p.y + dy);
      ctx.scale(1.35, 1);
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * rScale);
      rg.addColorStop(0, `rgba(${rgb},${a})`);
      rg.addColorStop(0.55, `rgba(${rgb},${a * 0.65})`);
      rg.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = rg;
      const rr = p.r * rScale;
      ctx.fillRect(-rr, -rr, rr * 2, rr * 2);
      ctx.restore();
    }
  };
  // pass 1: blue-gray shading offset downwards (underside / depth), pass 2: bright white tops
  for (const p of puffs) drawPuff(p, p.r * 0.32, '170,192,222', 0.5, 1.05);
  for (const p of puffs) drawPuff(p, -p.r * 0.12, '255,255,255', 0.92, 0.95);

  // --- haze veil: low clouds melt into the pale horizon ---
  const veil = ctx.createLinearGradient(0, horizonY - 26 * degPx, 0, horizonY + 1);
  veil.addColorStop(0, 'rgba(207,230,250,0)');
  veil.addColorStop(0.7, 'rgba(207,230,250,0.18)');
  veil.addColorStop(1, 'rgba(207,230,250,0.62)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, horizonY - 26 * degPx, W, 26 * degPx + 1);
  // below the horizon: clean haze (what shows through gaps / in reflections), covers cloud bleed
  const below = ctx.createLinearGradient(0, horizonY, 0, H);
  below.addColorStop(0, '#cfe6fa');
  below.addColorStop(0.15, '#d6e9fa');
  below.addColorStop(1, '#e4eef8');
  ctx.fillStyle = below;
  ctx.fillRect(0, horizonY + 1, W, H - horizonY);

  addNoise(ctx, W, H, rng, 1.6); // dither: no gradient banding
  return canvas;
}
