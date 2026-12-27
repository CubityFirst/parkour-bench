import * as THREE from 'three';

export interface MaterialPalette {
  rooftopWhite: THREE.MeshStandardMaterial;
  concreteLight: THREE.MeshStandardMaterial;
  concreteTrim: THREE.MeshStandardMaterial;
  signalRed: THREE.MeshStandardMaterial;
  signalRedEmissive: THREE.MeshStandardMaterial;
  wallRunPanel: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  skylightGrate: THREE.MeshStandardMaterial;
  glassFacade: THREE.MeshStandardMaterial;
  glassBlue: THREE.MeshStandardMaterial;
  accentOrange: THREE.MeshStandardMaterial;
  ventMetal: THREE.MeshStandardMaterial;
  checkpointIdle: THREE.MeshStandardMaterial;
  checkpointActive: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createMaterialPalette(): MaterialPalette {
  const textures: THREE.Texture[] = [];

  // Crisp bright white rooftop concrete with subtle architectural panel seams
  const roofTex = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#f3f5f8';
      ctx.fillRect(0, 0, w, h);

      // Subtle micro-grain
      ctx.fillStyle = 'rgba(180, 192, 208, 0.08)';
      for (let i = 0; i < 400; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        ctx.fillRect(x, y, 4, 4);
      }

      // Clean panel grid lines
      ctx.strokeStyle = 'rgba(185, 195, 208, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    },
    1,
    1
  );
  textures.push(roofTex);

  // Wall-run panel: crisp white with bold red directional chevrons / stripes
  const wallRunTex = makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#eef1f6';
      ctx.fillRect(0, 0, w, h);

      // Bold signal red horizontal runner band
      ctx.fillStyle = '#e5192c';
      ctx.fillRect(0, h * 0.34, w, h * 0.32);

      // Clean white diagonal speed stripes across the red band
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      for (let x = -h; x < w + h; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, h * 0.34);
        ctx.lineTo(x + 22, h * 0.34);
        ctx.lineTo(x + 48, h * 0.66);
        ctx.lineTo(x + 26, h * 0.66);
        ctx.closePath();
        ctx.fill();
      }

      // Top and bottom subtle gray borders
      ctx.fillStyle = '#cfd6e0';
      ctx.fillRect(0, 0, w, 12);
      ctx.fillRect(0, h - 12, w, 12);
    },
    1,
    1
  );
  textures.push(wallRunTex);

  // Dark metallic skylight grate (inspired by rooftop skylight grates)
  const grateTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#1d242e';
      ctx.fillRect(0, 0, w, h);
      const cell = 32;
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          ctx.fillStyle = '#3b495c';
          ctx.fillRect(x + 5, y + 5, cell - 10, cell - 10);
          ctx.fillStyle = '#6c85a3';
          ctx.fillRect(x + 8, y + 8, cell - 16, cell - 16);
        }
      }
    },
    1,
    1
  );
  textures.push(grateTex);

  // Skyscraper glass facade with clean horizontal window bands
  const glassTex = makeCanvasTexture(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#d7e2ee';
      ctx.fillRect(0, 0, w, h);

      const floors = 16;
      const floorH = h / floors;
      for (let i = 0; i < floors; i++) {
        const y = i * floorH;
        // Reflective blue-slate window strip
        ctx.fillStyle = '#3e6284';
        ctx.fillRect(0, y + 6, w, floorH - 12);

        // Subtle sky reflection highlight
        ctx.fillStyle = 'rgba(170, 215, 255, 0.22)';
        ctx.fillRect(0, y + 6, w, (floorH - 12) * 0.45);

        // Vertical mullions
        ctx.fillStyle = '#b9c7d6';
        for (let x = 0; x < w; x += 32) {
          ctx.fillRect(x, y + 6, 3, floorH - 12);
        }
      }
    },
    1,
    1
  );
  textures.push(glassTex);

  const rooftopWhite = new THREE.MeshStandardMaterial({
    color: 0xf6f8fb,
    map: roofTex,
    roughness: 0.72,
    metalness: 0.04,
  });

  const concreteLight = new THREE.MeshStandardMaterial({
    color: 0xe6ebf2,
    roughness: 0.82,
    metalness: 0.03,
  });

  const concreteTrim = new THREE.MeshStandardMaterial({
    color: 0x9aa5b4,
    roughness: 0.7,
    metalness: 0.12,
  });

  const signalRed = new THREE.MeshStandardMaterial({
    color: 0xe81729,
    roughness: 0.36,
    metalness: 0.12,
  });

  const signalRedEmissive = new THREE.MeshStandardMaterial({
    color: 0xff1e32,
    emissive: 0xd90b1c,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.1,
  });

  const wallRunPanel = new THREE.MeshStandardMaterial({
    map: wallRunTex,
    roughness: 0.48,
    metalness: 0.08,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x2b3340,
    roughness: 0.45,
    metalness: 0.65,
  });

  const skylightGrate = new THREE.MeshStandardMaterial({
    map: grateTex,
    roughness: 0.35,
    metalness: 0.5,
  });

  const glassFacade = new THREE.MeshStandardMaterial({
    map: glassTex,
    roughness: 0.18,
    metalness: 0.45,
  });

  const glassBlue = new THREE.MeshStandardMaterial({
    color: 0x4b87b8,
    roughness: 0.12,
    metalness: 0.6,
  });

  const accentOrange = new THREE.MeshStandardMaterial({
    color: 0xf07818,
    roughness: 0.45,
    metalness: 0.1,
  });

  const ventMetal = new THREE.MeshStandardMaterial({
    color: 0xd4dbe3,
    roughness: 0.42,
    metalness: 0.45,
  });

  const checkpointIdle = new THREE.MeshStandardMaterial({
    color: 0x1b222c,
    emissive: 0xe81729,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.3,
  });

  const checkpointActive = new THREE.MeshStandardMaterial({
    color: 0x18c964,
    emissive: 0x12a854,
    emissiveIntensity: 0.6,
    roughness: 0.3,
    metalness: 0.2,
  });

  const allMaterials = [
    rooftopWhite,
    concreteLight,
    concreteTrim,
    signalRed,
    signalRedEmissive,
    wallRunPanel,
    darkMetal,
    skylightGrate,
    glassFacade,
    glassBlue,
    accentOrange,
    ventMetal,
    checkpointIdle,
    checkpointActive,
  ];

  return {
    rooftopWhite,
    concreteLight,
    concreteTrim,
    signalRed,
    signalRedEmissive,
    wallRunPanel,
    darkMetal,
    skylightGrate,
    glassFacade,
    glassBlue,
    accentOrange,
    ventMetal,
    checkpointIdle,
    checkpointActive,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
