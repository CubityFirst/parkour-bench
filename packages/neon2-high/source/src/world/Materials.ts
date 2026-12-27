import * as THREE from 'three';

export interface WorldMaterials {
  whiteConcrete: THREE.MeshStandardMaterial;
  whiteWall: THREE.MeshStandardMaterial;
  grayConcrete: THREE.MeshStandardMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  signalRed: THREE.MeshStandardMaterial;
  signalRedEmissive: THREE.MeshStandardMaterial;
  wallRunPanel: THREE.MeshStandardMaterial;
  roofGrate: THREE.MeshStandardMaterial;
  hvacMetal: THREE.MeshStandardMaterial;
  blueGlass: THREE.MeshPhysicalMaterial;
  skylineOffice: THREE.MeshStandardMaterial;
  skylineGlass: THREE.MeshStandardMaterial;
  skylineAccentOrange: THREE.MeshStandardMaterial;
  skylineAccentBlue: THREE.MeshStandardMaterial;
  cableDark: THREE.MeshStandardMaterial;
  checkpointIdle: THREE.MeshStandardMaterial;
  checkpointActive: THREE.MeshStandardMaterial;
  flagOrange: THREE.MeshStandardMaterial;
  flagRed: THREE.MeshStandardMaterial;
  finishChevron: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createWorldMaterials(): WorldMaterials {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Bright architectural white concrete slab texture
  const concreteTex = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = '#f3f5f8';
      ctx.fillRect(0, 0, s, s);

      const rand = seededRand(101);
      // Subtle concrete aggregate & tonal variation
      for (let i = 0; i < 3600; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const sz = 1 + rand() * 3.5;
        const v = 230 + Math.floor(rand() * 22);
        ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, 0.25)`;
        ctx.fillRect(x, y, sz, sz);
      }

      // Soft large concrete panel variation
      const cells = 4;
      const cell = s / cells;
      for (let gx = 0; gx < cells; gx++) {
        for (let gy = 0; gy < cells; gy++) {
          const shade = 240 + Math.floor((rand() - 0.5) * 10);
          ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.35)`;
          ctx.fillRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);
        }
      }

      // Crisp slab expansion joints
      ctx.strokeStyle = 'rgba(155, 168, 184, 0.36)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= cells; i++) {
        const p = i * cell;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, s);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(s, p);
        ctx.stroke();
      }
    }, 3, 3),
  );

  // 2. Dark metallic skylight / roof grate texture (inspired by foreground roof grates)
  const grateTex = trackTex(
    makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#1b2026';
      ctx.fillRect(0, 0, s, s);
      const grid = 8;
      const step = s / grid;
      for (let x = 0; x < grid; x++) {
        for (let y = 0; y < grid; y++) {
          const gx = x * step + 5;
          const gy = y * step + 5;
          const gw = step - 10;
          const grad = ctx.createRadialGradient(
            gx + gw * 0.5,
            gy + gw * 0.5,
            1,
            gx + gw * 0.5,
            gy + gw * 0.5,
            gw * 0.65,
          );
          grad.addColorStop(0, '#a8b7c7');
          grad.addColorStop(0.65, '#465362');
          grad.addColorStop(1, '#1c222a');
          ctx.fillStyle = grad;
          ctx.fillRect(gx, gy, gw, gw);
        }
      }
      // Metallic frame border highlight
      ctx.strokeStyle = '#6f7c8a';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, s - 4, s - 4);
    }),
  );

  // 3. Galvanized HVAC sheet metal texture
  const hvacTex = trackTex(
    makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#cfd6de';
      ctx.fillRect(0, 0, s, s);
      const rand = seededRand(202);
      for (let y = 0; y < s; y += 2) {
        const v = 198 + Math.floor(rand() * 20);
        ctx.fillStyle = `rgba(${v}, ${v + 3}, ${v + 7}, 0.35)`;
        ctx.fillRect(0, y, s, 2);
      }
      ctx.strokeStyle = 'rgba(110, 122, 136, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, s - 8, s - 8);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.5);
      ctx.lineTo(s, s * 0.5);
      ctx.stroke();
    }),
  );

  // 4. Wall-run architectural panel (crisp white + bold signal-red flow chevrons)
  const wallRunTex = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = '#f5f7fa';
      ctx.fillRect(0, 0, s, s);

      // Subtle architectural vertical panel seams
      ctx.strokeStyle = 'rgba(170, 182, 196, 0.5)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= s; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, s);
        ctx.stroke();
      }

      // Bold signal-red horizontal runner band across middle
      ctx.fillStyle = '#e31e1e';
      ctx.fillRect(0, s * 0.34, s, s * 0.24);

      // Crisp thin red accent lines above and below
      ctx.fillRect(0, s * 0.27, s, 10);
      ctx.fillRect(0, s * 0.62, s, 10);

      // Diagonal white motion stripes inside the red band
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      for (let x = -s; x < s * 2; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, s * 0.34);
        ctx.lineTo(x + 28, s * 0.34);
        ctx.lineTo(x + 56, s * 0.58);
        ctx.lineTo(x + 28, s * 0.58);
        ctx.closePath();
        ctx.fill();
      }
    }),
  );

  // 5. Blue reflective glass curtain wall texture
  const glassTex = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, '#5a9ed6');
      grad.addColorStop(0.5, '#3b7bb5');
      grad.addColorStop(1, '#265c8f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);

      // Window panes with subtle sky reflection variation
      const cols = 8;
      const rows = 8;
      const cw = s / cols;
      const rh = s / rows;
      const rand = seededRand(303);
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const alpha = 0.08 + rand() * 0.16;
          ctx.fillStyle = `rgba(220, 242, 255, ${alpha})`;
          ctx.fillRect(c * cw + 3, r * rh + 4, cw - 6, rh - 8);
        }
      }

      // Horizontal floor spandrels & thin vertical mullions
      ctx.fillStyle = '#d7e5f0';
      for (let r = 0; r < rows; r++) {
        ctx.fillRect(0, r * rh, s, 5);
      }
      ctx.fillStyle = 'rgba(205, 224, 240, 0.65)';
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(c * cw, 0, 3, s);
      }
    }),
  );

  // 6. Mid-rise office facade (white concrete horizontal bands + dark blue-gray glass windows)
  const skylineOfficeTex = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = '#e7edf2';
      ctx.fillRect(0, 0, s, s);

      const floors = 10;
      const fh = s / floors;
      const rand = seededRand(404);

      for (let f = 0; f < floors; f++) {
        const y = f * fh;
        // Dark horizontal window ribbon
        ctx.fillStyle = '#25394d';
        ctx.fillRect(0, y + fh * 0.34, s, fh * 0.56);

        // Subtle glass reflections / vertical window mullions
        const panes = 12;
        const pw = s / panes;
        for (let p = 0; p < panes; p++) {
          const bright = rand();
          if (bright > 0.62) {
            ctx.fillStyle = `rgba(130, 185, 232, ${0.18 + (bright - 0.62) * 0.55})`;
            ctx.fillRect(p * pw + 2, y + fh * 0.36, pw - 4, fh * 0.52);
          }
          ctx.fillStyle = 'rgba(218, 228, 238, 0.45)';
          ctx.fillRect(p * pw, y + fh * 0.34, 2, fh * 0.56);
        }

        // Crisp shadow lip under concrete spandrel
        ctx.fillStyle = 'rgba(25, 38, 52, 0.25)';
        ctx.fillRect(0, y + fh * 0.34, s, 3);
      }
    }),
  );

  // 7. Signal-red finish chevron pad texture
  const finishChevronTex = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = '#f5f7fa';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#e51d1d';
      const stripe = 64;
      for (let y = -s; y < s * 2; y += stripe * 2) {
        ctx.beginPath();
        ctx.moveTo(0, y + stripe);
        ctx.lineTo(s * 0.5, y);
        ctx.lineTo(s, y + stripe);
        ctx.lineTo(s, y + stripe * 2);
        ctx.lineTo(s * 0.5, y + stripe);
        ctx.lineTo(0, y + stripe * 2);
        ctx.closePath();
        ctx.fill();
      }
    }),
  );

  const whiteConcrete = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: concreteTex,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const whiteWall = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f7fa,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );

  const grayConcrete = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd3dc,
      map: concreteTex,
      roughness: 0.85,
      metalness: 0.05,
    }),
  );

  const darkTrim = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a313a,
      roughness: 0.55,
      metalness: 0.42,
    }),
  );

  const signalRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe61e1e,
      roughness: 0.38,
      metalness: 0.14,
    }),
  );

  const signalRedEmissive = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf02222,
      emissive: 0x9e0b0b,
      emissiveIntensity: 0.45,
      roughness: 0.32,
      metalness: 0.12,
    }),
  );

  const wallRunPanel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallRunTex,
      roughness: 0.5,
      metalness: 0.08,
    }),
  );

  const roofGrate = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: grateTex,
      roughness: 0.52,
      metalness: 0.55,
    }),
  );

  const hvacMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce2e8,
      map: hvacTex,
      roughness: 0.42,
      metalness: 0.58,
    }),
  );

  const blueGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xaad6fa,
      map: glassTex,
      roughness: 0.14,
      metalness: 0.22,
      reflectivity: 0.9,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
    }),
  );

  const skylineOffice = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: skylineOfficeTex,
      roughness: 0.65,
      metalness: 0.15,
    }),
  );

  const skylineGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x99c9f0,
      map: glassTex,
      roughness: 0.22,
      metalness: 0.38,
    }),
  );

  const skylineAccentOrange = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xee7c1f,
      roughness: 0.48,
      metalness: 0.08,
    }),
  );

  const skylineAccentBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a5cb8,
      roughness: 0.45,
      metalness: 0.12,
    }),
  );

  const cableDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1e24,
      roughness: 0.35,
      metalness: 0.8,
    }),
  );

  const checkpointIdle = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe82121,
      emissive: 0xaa1111,
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.15,
    }),
  );

  const checkpointActive = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x14c973,
      emissive: 0x0b8a4e,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.15,
    }),
  );

  const flagOrange = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0651a,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const flagRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe61e1e,
      roughness: 0.58,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const finishChevron = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: finishChevronTex,
      roughness: 0.55,
      metalness: 0.06,
    }),
  );

  return {
    whiteConcrete,
    whiteWall,
    grayConcrete,
    darkTrim,
    signalRed,
    signalRedEmissive,
    wallRunPanel,
    roofGrate,
    hvacMetal,
    blueGlass,
    skylineOffice,
    skylineGlass,
    skylineAccentOrange,
    skylineAccentBlue,
    cableDark,
    checkpointIdle,
    checkpointActive,
    flagOrange,
    flagRed,
    finishChevron,
    dispose: () => {
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
