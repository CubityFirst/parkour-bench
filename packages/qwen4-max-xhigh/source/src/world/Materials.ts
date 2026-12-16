import * as THREE from 'three';

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** White rooftop membrane with faint panel seams. */
export function roofTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(160,170,180,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo((i * s) / 2, 0);
      ctx.lineTo((i * s) / 2, s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (i * s) / 2);
      ctx.lineTo(s, (i * s) / 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(150,160,170,0.10)';
    for (let i = 0; i < 90; i++) ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  });
}

/** Light concrete facade with floor bands. */
export function concreteTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#eef1f4';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(140,150,162,0.30)';
    for (let y = 0; y < s; y += 32) ctx.fillRect(0, y, s, 5);
    ctx.fillStyle = 'rgba(120,132,146,0.16)';
    for (let y = 8; y < s; y += 32) for (let x = 0; x < s; x += 24) ctx.fillRect(x, y, 14, 16);
  });
}

/** Blue reflective glazing with mullion grid. */
export function glassTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#7fb2d9');
    g.addColorStop(0.5, '#5d94c4');
    g.addColorStop(1, '#8fc0e4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(230,242,250,0.5)';
    for (let y = 0; y < s; y += 16) for (let x = 0; x < s; x += 16) if (Math.random() < 0.22) ctx.fillRect(x + 2, y + 2, 12, 12);
    ctx.strokeStyle = 'rgba(28,48,66,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= s; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
    }
  });
}

/** Dark ventilation grate. */
export function grateTexture(): THREE.CanvasTexture {
  return canvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#2b3036';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#4a5158';
    for (let y = 4; y < s; y += 12) for (let x = 4; x < s; x += 12) ctx.fillRect(x, y, 8, 8);
  });
}

export interface Materials {
  white: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  redGlow: THREE.MeshStandardMaterial;
  gray: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  grate: THREE.MeshStandardMaterial;
}

export function createMaterials(): Materials {
  const roofMap = roofTexture();
  roofMap.repeat.set(3, 3);
  const concreteMap = concreteTexture();
  concreteMap.repeat.set(2, 3);
  const glassMap = glassTexture();
  glassMap.repeat.set(3, 6);
  const grateMap = grateTexture();
  grateMap.repeat.set(2, 2);
  return {
    white: new THREE.MeshStandardMaterial({ color: 0xf3f5f7, roughness: 0.92 }),
    roof: new THREE.MeshStandardMaterial({ map: roofMap, roughness: 0.95 }),
    concrete: new THREE.MeshStandardMaterial({ map: concreteMap, roughness: 0.9 }),
    red: new THREE.MeshStandardMaterial({ color: 0xe8322e, roughness: 0.5 }),
    redGlow: new THREE.MeshStandardMaterial({ color: 0xff2d20, roughness: 0.4, emissive: 0x5a0d0a }),
    gray: new THREE.MeshStandardMaterial({ color: 0xa7adb4, roughness: 0.8 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.7 }),
    glass: new THREE.MeshStandardMaterial({
      map: glassMap,
      metalness: 0.65,
      roughness: 0.16,
      envMapIntensity: 1.3,
    }),
    grate: new THREE.MeshStandardMaterial({ map: grateMap, roughness: 0.8 }),
  };
}
