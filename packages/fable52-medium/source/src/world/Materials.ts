import * as THREE from 'three';

/** Small deterministic RNG so the city looks the same on every load. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** White rooftop membrane: faint speckle plus panel seams. One tile = 4 m. */
function roofTexture(): THREE.CanvasTexture {
  const rand = seededRandom(11);
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#f3f4f5';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const v = 226 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgba(${v},${v},${v + 2},0.5)`;
      ctx.fillRect(rand() * s, rand() * s, 1 + rand() * 2, 1 + rand() * 2);
    }
    ctx.strokeStyle = 'rgba(150,160,170,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, s, s);
  });
}

/** White office facade with a ribbon of dark windows. One tile = 4 m wide, 3.5 m tall (one storey). */
function facadeTexture(): THREE.CanvasTexture {
  const rand = seededRandom(23);
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#eef0f2';
    ctx.fillRect(0, 0, s, s);
    // Window ribbon across the middle of the storey.
    const top = s * 0.34;
    const h = s * 0.46;
    for (let i = 0; i < 4; i++) {
      const shade = 52 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgb(${shade},${shade + 22},${shade + 48})`;
      ctx.fillRect(i * (s / 4) + 3, top, s / 4 - 6, h);
      ctx.fillStyle = 'rgba(190,220,245,0.25)';
      ctx.fillRect(i * (s / 4) + 3, top, s / 4 - 6, h * 0.3);
    }
    ctx.fillStyle = 'rgba(120,130,140,0.35)';
    ctx.fillRect(0, s - 3, s, 3);
  });
}

/** Blue curtain-wall glass: a grid of panes with thin mullions. One tile = 4 m. */
function glassTexture(): THREE.CanvasTexture {
  const rand = seededRandom(37);
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#24486e';
    ctx.fillRect(0, 0, s, s);
    const n = 4;
    const cell = s / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const l = 44 + rand() * 16;
        ctx.fillStyle = `hsl(${205 + rand() * 8}, 62%, ${l}%)`;
        ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
      }
    }
  });
}

export interface LevelMaterials {
  roof: THREE.MeshStandardMaterial;
  facade: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
  grey: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  rail: THREE.MeshStandardMaterial;
  dispose(): void;
}

export function createMaterials(): LevelMaterials {
  const roofMap = roofTexture();
  roofMap.repeat.set(1 / 4, 1 / 4);
  const facadeMap = facadeTexture();
  facadeMap.repeat.set(1 / 4, 1 / 3.5);
  const glassMap = glassTexture();
  glassMap.repeat.set(1 / 4, 1 / 4);

  const mats = {
    roof: new THREE.MeshStandardMaterial({ map: roofMap, roughness: 0.92, metalness: 0 }),
    facade: new THREE.MeshStandardMaterial({ map: facadeMap, roughness: 0.8, metalness: 0 }),
    glass: new THREE.MeshStandardMaterial({ map: glassMap, roughness: 0.12, metalness: 0.75, envMapIntensity: 1.6 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf1f2f4, roughness: 0.85 }),
    grey: new THREE.MeshStandardMaterial({ color: 0xb4bcc5, roughness: 0.7, metalness: 0.15 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3b424b, roughness: 0.6, metalness: 0.3 }),
    red: new THREE.MeshStandardMaterial({ color: 0xe0111c, roughness: 0.5, metalness: 0.05, emissive: 0x3a0002 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xd4d9df, roughness: 0.4, metalness: 0.5 }),
  };
  return {
    ...mats,
    dispose(): void {
      roofMap.dispose();
      facadeMap.dispose();
      glassMap.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
}
