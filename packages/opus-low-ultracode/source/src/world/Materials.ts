import * as THREE from 'three';

/** Procedural canvas textures + shared materials (one instance each, reused everywhere). */
function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function noise(c: CanvasRenderingContext2D, w: number, h: number, base: number, amt: number, n: number): void {
  c.fillStyle = `rgb(${base},${base},${base})`;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = base + (Math.random() - 0.5) * amt;
    c.fillStyle = `rgba(${v},${v},${v},0.35)`;
    c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
}

/** White office facade: horizontal window bands. One texture tile = 4m x 4m. */
export const facadeTex = canvasTex(256, 256, (c) => {
  c.fillStyle = '#eef1f4'; c.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 2; row++) {
    const y = row * 128 + 44;
    c.fillStyle = '#5d7d99'; c.fillRect(0, y, 256, 56);
    const g = c.createLinearGradient(0, y, 0, y + 56);
    g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, y, 256, 56);
    c.fillStyle = '#dfe4ea';
    for (let x = 0; x < 256; x += 32) c.fillRect(x, y, 4, 56);
  }
});

/** Blue glass curtain wall. */
export const glassTex = canvasTex(256, 256, (c) => {
  const g = c.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#6f9fc8'); g.addColorStop(1, '#3d6e9c');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = 'rgba(220,235,250,0.55)'; c.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
  for (let y = 0; y <= 256; y += 42) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
  for (let i = 0; i < 18; i++) {
    c.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.12})`;
    c.fillRect(Math.floor(Math.random() * 8) * 32, Math.floor(Math.random() * 6) * 42, 32, 42);
  }
});

export const roofTex = canvasTex(256, 256, (c) => {
  noise(c, 256, 256, 236, 30, 2500);
  c.strokeStyle = 'rgba(160,165,170,0.35)'; c.lineWidth = 1;
  for (let x = 0; x <= 256; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
  for (let y = 0; y <= 256; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
});

export const grateTex = canvasTex(128, 128, (c) => {
  c.fillStyle = '#2b3036'; c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#c7ccd2';
  for (let x = 0; x < 128; x += 16) for (let y = 0; y < 128; y += 16) c.fillRect(x + 3, y + 3, 10, 10);
});

export const MAT = {
  roof: new THREE.MeshStandardMaterial({ map: roofTex, color: 0xffffff, roughness: 0.85 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xdfe2e5, roughness: 0.9 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf6f7f8, roughness: 0.75 }),
  gray: new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.7, metalness: 0.2 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.6, metalness: 0.4 }),
  red: new THREE.MeshStandardMaterial({ color: 0xe0201b, roughness: 0.45, emissive: 0x3a0000 }),
  redGlow: new THREE.MeshStandardMaterial({ color: 0xff2a1f, roughness: 0.4, emissive: 0x8a0a05 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xf08a1c, roughness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ map: glassTex, color: 0xffffff, roughness: 0.15, metalness: 0.6 }),
  facade: new THREE.MeshStandardMaterial({ map: facadeTex, color: 0xffffff, roughness: 0.6 }),
  grate: new THREE.MeshStandardMaterial({ map: grateTex, roughness: 0.6, metalness: 0.4 }),
  checkpoint: new THREE.MeshBasicMaterial({ color: 0xff3322, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }),
  finish: new THREE.MeshBasicMaterial({ color: 0xff2a1f, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }),
};
