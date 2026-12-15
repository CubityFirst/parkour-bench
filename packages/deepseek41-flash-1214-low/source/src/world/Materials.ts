import * as THREE from 'three';

/** Deterministic PRNG so the city looks identical on every load. */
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

export function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  options: { repeat?: boolean; anisotropy?: number } = {},
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available in this browser.');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = options.anisotropy ?? 8;
  if (options.repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  texture.needsUpdate = true;
  return texture;
}

/** Light, clean rooftop concrete with panel seams and subtle weathering. */
export function createRoofTexture(): THREE.CanvasTexture {
  const rnd = mulberry32(7411);
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#e9edf0');
      grad.addColorStop(0.5, '#dfe4e8');
      grad.addColorStop(1, '#d7dde2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft mottled weathering.
      for (let i = 0; i < 90; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 18 + rnd() * 70;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const shade = rnd() > 0.5 ? '255,255,255' : '110,125,138';
        g.addColorStop(0, `rgba(${shade},${0.03 + rnd() * 0.035})`);
        g.addColorStop(1, `rgba(${shade},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // Fine speckle.
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(80,95,108,0.07)' : 'rgba(255,255,255,0.12)';
        const s = rnd() > 0.9 ? 2 : 1;
        ctx.fillRect(rnd() * w, rnd() * h, s, s);
      }

      // Concrete panel joints (4 m grid when tiled).
      ctx.strokeStyle = 'rgba(88,102,116,0.34)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 4; i++) {
        const p = (i * w) / 4;
        ctx.beginPath();
        ctx.moveTo(p + 1, 0);
        ctx.lineTo(p + 1, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p + 1);
        ctx.lineTo(w, p + 1);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const p = (i * w) / 4;
        ctx.beginPath();
        ctx.moveTo(p - 1, 0);
        ctx.lineTo(p - 1, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p - 1);
        ctx.lineTo(w, p - 1);
        ctx.stroke();
      }
    },
    { repeat: true },
  );
}

export type FacadeStyle = 'offices' | 'glass' | 'concrete' | 'darkGlass';

/**
 * Tileable facade texture. One tile represents roughly 8 m × 8 m of wall with
 * four floors, so it reads as office glazing from a rooftop.
 */
export function createFacadeTexture(style: FacadeStyle, seed = 1): THREE.CanvasTexture {
  const rnd = mulberry32(seed * 977 + 13);
  return makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      if (style === 'glass' || style === 'darkGlass') {
        const baseA = style === 'glass' ? '#5aa3d8' : '#2c5f8c';
        const baseB = style === 'glass' ? '#2f75af' : '#173c61';
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, baseA);
        grad.addColorStop(0.55, baseB);
        grad.addColorStop(1, baseA);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        // Individual curtain-wall panes with slight tone variation.
        const cols = 8;
        const rows = 8;
        const pw = w / cols;
        const ph = h / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const v = rnd();
            ctx.fillStyle =
              v > 0.72
                ? 'rgba(210,238,255,0.20)'
                : v > 0.4
                  ? 'rgba(255,255,255,0.05)'
                  : 'rgba(7,30,56,0.16)';
            ctx.fillRect(c * pw, r * ph, pw, ph);
          }
        }
        // Diagonal sky reflection bands.
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(232,247,255,0.16)';
        ctx.beginPath();
        ctx.moveTo(w * 0.05, 0);
        ctx.lineTo(w * 0.28, 0);
        ctx.lineTo(w * 0.62, h);
        ctx.lineTo(w * 0.39, h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(232,247,255,0.09)';
        ctx.beginPath();
        ctx.moveTo(w * 0.58, 0);
        ctx.lineTo(w * 0.7, 0);
        ctx.lineTo(w * 1.04, h);
        ctx.lineTo(w * 0.92, h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        // Mullions.
        ctx.strokeStyle = 'rgba(232,244,252,0.68)';
        ctx.lineWidth = 3;
        for (let c = 0; c <= cols; c++) {
          ctx.beginPath();
          ctx.moveTo(c * pw, 0);
          ctx.lineTo(c * pw, h);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(224,240,251,0.55)';
        ctx.lineWidth = 2.5;
        for (let r = 0; r <= rows; r++) {
          ctx.beginPath();
          ctx.moveTo(0, r * ph);
          ctx.lineTo(w, r * ph);
          ctx.stroke();
        }
        // Thicker floor slabs every two rows.
        ctx.strokeStyle = 'rgba(18,53,86,0.5)';
        ctx.lineWidth = 7;
        for (let r = 0; r <= rows; r += 2) {
          ctx.beginPath();
          ctx.moveTo(0, r * ph);
          ctx.lineTo(w, r * ph);
          ctx.stroke();
        }
        return;
      }

      const bg = style === 'offices' ? '#e7ebee' : '#c3c9cf';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      if (style === 'concrete') {
        for (let i = 0; i < 1200; i++) {
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(70,82,96,0.06)' : 'rgba(255,255,255,0.1)';
          ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
        }
      }

      const floors = 4;
      const fh = h / floors;
      for (let f = 0; f < floors; f++) {
        const top = f * fh;
        if (style === 'offices') {
          // Continuous ribbon window with fine mullions.
          const wy = top + fh * 0.24;
          const wh = fh * 0.52;
          const g = ctx.createLinearGradient(0, wy, 0, wy + wh);
          g.addColorStop(0, '#1d4d76');
          g.addColorStop(0.55, '#347fb7');
          g.addColorStop(1, '#7ab7df');
          ctx.fillStyle = g;
          ctx.fillRect(0, wy, w, wh);
          // Lighter reflections inside some panes.
          const paneW = w / 8;
          for (let p = 0; p < 8; p++) {
            if (rnd() > 0.45) {
              ctx.fillStyle = `rgba(210,238,255,${0.08 + rnd() * 0.22})`;
              ctx.fillRect(p * paneW + 3, wy + 3, paneW - 6, wh * (0.3 + rnd() * 0.5));
            }
          }
          ctx.fillStyle = 'rgba(236,241,244,0.92)';
          for (let p = 0; p <= 8; p++) {
            ctx.fillRect(p * paneW - 2, wy, 4, wh);
          }
          ctx.fillStyle = 'rgba(78,96,112,0.42)';
          ctx.fillRect(0, wy + wh, w, 4);
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(0, wy - 3, w, 3);
          // Floor slab seam.
          ctx.fillStyle = 'rgba(95,110,124,0.3)';
          ctx.fillRect(0, top, w, 2);
        } else {
          const wy = top + fh * 0.3;
          const wh = fh * 0.38;
          ctx.fillStyle = '#294f72';
          ctx.fillRect(w * 0.06, wy, w * 0.88, wh);
          for (let p = 0; p < 5; p++) {
            const px = w * 0.06 + (w * 0.88 * p) / 5;
            ctx.fillStyle = rnd() > 0.5 ? 'rgba(130,184,224,0.34)' : 'rgba(16,40,66,0.35)';
            ctx.fillRect(px + 4, wy + 4, (w * 0.88) / 5 - 8, wh - 8);
          }
          ctx.fillStyle = 'rgba(240,246,250,0.8)';
          for (let p = 0; p <= 5; p++) {
            const px = w * 0.06 + (w * 0.88 * p) / 5;
            ctx.fillRect(px - 2, wy, 4, wh);
          }
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(w * 0.06, wy + wh - 3, w * 0.88, 3);
          ctx.fillStyle = 'rgba(74,88,103,0.28)';
          ctx.fillRect(0, top, w, 3);
        }
      }
      // Vertical panel joints.
      ctx.fillStyle = 'rgba(92,106,120,0.22)';
      for (let p = 0; p <= 4; p++) {
        ctx.fillRect((p * w) / 4, 0, 2, h);
      }
    },
    { repeat: true },
  );
}

/** Red launch pad: white direction chevrons pointing toward -Z (texture +V). */
export function createChevronPadTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ff303c');
    g.addColorStop(1, '#d41522');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 15;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    for (let i = 0; i < 3; i++) {
      const y = 58 + i * 68;
      ctx.globalAlpha = i === 0 ? 0.5 : 1;
      ctx.beginPath();
      ctx.moveTo(22, y + 30);
      ctx.lineTo(w / 2, y);
      ctx.lineTo(w - 22, y + 30);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  });
}

/** Red wall-run panel, tiled along the wall. `dir` is +1 when forward is +U. */
export function createWallRunTexture(dir: 1 | -1): THREE.CanvasTexture {
  const tex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ef2a36');
      g.addColorStop(0.5, '#d61a26');
      g.addColorStop(1, '#b9121d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Subtle vertical panel seams on the metal cladding.
      ctx.fillStyle = 'rgba(90,8,16,0.35)';
      for (let i = 0; i <= 4; i++) ctx.fillRect((i * w) / 4, 0, 2, h);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      for (let i = 0; i <= 4; i++) ctx.fillRect((i * w) / 4 + 2, 0, 1, h);

      // Two big chevrons per tile.
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 20;
      ctx.lineJoin = 'miter';
      ctx.lineCap = 'butt';
      for (let i = 0; i < 2; i++) {
        const cx = 64 + i * 128;
        ctx.beginPath();
        if (dir > 0) {
          ctx.moveTo(cx - 30, 56);
          ctx.lineTo(cx + 20, h / 2);
          ctx.lineTo(cx - 30, h - 56);
        } else {
          ctx.moveTo(cx + 30, 56);
          ctx.lineTo(cx - 20, h / 2);
          ctx.lineTo(cx + 30, h - 56);
        }
        ctx.stroke();
      }

      // Upper/lower dark trim rails.
      ctx.fillStyle = 'rgba(96,8,16,0.55)';
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h - 14, w, 14);
    },
    { repeat: true },
  );
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Soft procedural cloud billboard. */
export function createCloudTexture(seed = 1): THREE.CanvasTexture {
  const rnd = mulberry32(seed * 313 + 7);
  const tex = makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 22; i++) {
      const x = w * (0.12 + rnd() * 0.76);
      const y = h * (0.35 + rnd() * 0.32);
      const r = 14 + rnd() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.72)');
      g.addColorStop(0.55, 'rgba(244,250,255,0.34)');
      g.addColorStop(1, 'rgba(235,247,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export interface SignOptions {
  text: string;
  subtext?: string;
  bg?: string;
  fg?: string;
  width?: number;
  height?: number;
  accent?: string;
  fontSize?: number;
}

/** Flat, high-contrast wayfinding sign (tone-mapping disabled for crisp color). */
export function createSignMaterial(options: SignOptions): THREE.MeshBasicMaterial {
  const width = options.width ?? 512;
  const height = options.height ?? 160;
  const bg = options.bg ?? '#e51f2d';
  const fg = options.fg ?? '#ffffff';
  const accent = options.accent ?? 'rgba(0,0,0,0.22)';
  const texture = makeCanvasTexture(width, height, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // Diagonal speed-stripe motif on the left.
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.1, 0);
    ctx.lineTo(w * 0.04, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.13, 0);
    ctx.lineTo(w * 0.16, 0);
    ctx.lineTo(w * 0.1, h);
    ctx.lineTo(w * 0.07, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hasSub = Boolean(options.subtext);
    const fs = options.fontSize ?? (hasSub ? h * 0.46 : h * 0.5);
    ctx.font = `900 ${fs}px "Arial Narrow", "Bahnschrift", Impact, Arial, sans-serif`;
    ctx.fillText(options.text, w * 0.53, hasSub ? h * 0.42 : h * 0.52, w * 0.82);
    if (options.subtext) {
      ctx.font = `700 ${h * 0.19}px "Arial Narrow", "Bahnschrift", Arial, sans-serif`;
      ctx.globalAlpha = 0.88;
      ctx.fillText(options.subtext, w * 0.53, h * 0.76, w * 0.82);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(3, h * 0.025);
    ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, w - ctx.lineWidth * 2, h - ctx.lineWidth * 2);
    ctx.globalAlpha = 1;
  });
  return new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide,
    toneMapped: false,
    transparent: false,
  });
}

/** Small dark plaque material (used for building labels and checkpoint plates). */
export function createPlaqueMaterial(text: string, bg = '#111a24', fg = '#ffffff'): THREE.MeshBasicMaterial {
  const texture = makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ff2b38';
    ctx.fillRect(0, 0, 18, h);
    ctx.fillStyle = fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '800 58px "Arial Narrow", "Bahnschrift", Arial, sans-serif';
    ctx.fillText(text, 44, h * 0.52, w - 70);
  });
  return new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.DoubleSide });
}

export interface SharedMaterials {
  white: THREE.MeshStandardMaterial;
  whiteWarm: THREE.MeshStandardMaterial;
  offWhite: THREE.MeshStandardMaterial;
  lightGrey: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  black: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  metalLight: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  redDeep: THREE.MeshStandardMaterial;
  redGlow: THREE.MeshBasicMaterial;
  glass: THREE.MeshPhysicalMaterial;
  glassPane: THREE.MeshPhysicalMaterial;
  rubber: THREE.MeshStandardMaterial;
  redRoofTex: THREE.CanvasTexture;
}

export function createSharedMaterials(): SharedMaterials {
  return {
    white: new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.72, metalness: 0.02 }),
    whiteWarm: new THREE.MeshStandardMaterial({ color: 0xe9edf0, roughness: 0.78, metalness: 0.02 }),
    offWhite: new THREE.MeshStandardMaterial({ color: 0xd9dfe4, roughness: 0.82, metalness: 0.03 }),
    lightGrey: new THREE.MeshStandardMaterial({ color: 0xaeb7c0, roughness: 0.86, metalness: 0.05 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.93, metalness: 0.02 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b2530, roughness: 0.56, metalness: 0.42 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0d131a, roughness: 0.62, metalness: 0.3 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x52606e, roughness: 0.38, metalness: 0.72 }),
    metalLight: new THREE.MeshStandardMaterial({ color: 0xb6c2cd, roughness: 0.32, metalness: 0.65 }),
    red: new THREE.MeshStandardMaterial({ color: 0xe72431, roughness: 0.42, metalness: 0.16 }),
    redDeep: new THREE.MeshStandardMaterial({ color: 0xb5121d, roughness: 0.5, metalness: 0.15 }),
    redGlow: new THREE.MeshBasicMaterial({ color: 0xff2a38, toneMapped: false }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x6cb6e2,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.66,
      envMapIntensity: 1.5,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glassPane: new THREE.MeshPhysicalMaterial({
      color: 0x9ed3f0,
      roughness: 0.05,
      metalness: 0.2,
      transparent: true,
      opacity: 0.36,
      envMapIntensity: 1.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x13181e, roughness: 0.94, metalness: 0 }),
    redRoofTex: createWallRunTexture(-1),
  };
}
