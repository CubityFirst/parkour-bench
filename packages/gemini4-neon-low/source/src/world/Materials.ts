import * as THREE from 'three';

export interface GameMaterials {
  rooftopWhite: THREE.MeshStandardMaterial;
  concreteLight: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  parapetWhite: THREE.MeshStandardMaterial;
  runnerRed: THREE.MeshStandardMaterial;
  runnerRedGlow: THREE.MeshStandardMaterial;
  grateDark: THREE.MeshStandardMaterial;
  metalGray: THREE.MeshStandardMaterial;
  glassFacade: THREE.MeshStandardMaterial;
  buildingOfficeWhite: THREE.MeshStandardMaterial;
  buildingOfficeBlue: THREE.MeshStandardMaterial;
  accentOrange: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createConcreteTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2f5f8';
  ctx.fillRect(0, 0, size, size);

  // Subtle concrete grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 230 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Clean architectural panel seams
  ctx.strokeStyle = 'rgba(180, 192, 204, 0.55)';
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

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createGrateTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1d242b';
  ctx.fillRect(0, 0, size, size);

  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      ctx.fillStyle = '#47535e';
      ctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
      ctx.fillStyle = '#11161b';
      ctx.fillRect(x + 5, y + 5, cell - 10, cell - 10);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOfficeFacadeTexture(baseColor: string, windowColor: string): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  // Horizontal glass window bands (Mirror's Edge architectural style)
  const floorH = 32;
  for (let y = 8; y < h; y += floorH) {
    ctx.fillStyle = windowColor;
    ctx.fillRect(0, y, w, 16);

    // Vertical mullions
    ctx.fillStyle = baseColor;
    for (let x = 0; x < w; x += 24) {
      ctx.fillRect(x, y, 2, 16);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(900, 32, 20);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Bright Mirror's Edge cerulean sky to luminous white-blue horizon
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#0d68c7');
  grad.addColorStop(0.32, '#2b95eb');
  grad.addColorStop(0.47, '#8ad0ff');
  grad.addColorStop(0.51, '#e8f5ff');
  grad.addColorStop(0.56, '#d8e8f5');
  grad.addColorStop(1.0, '#b9cde0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft high-altitude clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  for (let i = 0; i < 45; i++) {
    const cx = Math.random() * 512;
    const cy = 155 + Math.random() * 90;
    const rx = 25 + Math.random() * 65;
    const ry = 5 + Math.random() * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -1;
  return mesh;
}

export function createMaterials(): GameMaterials {
  const concreteTex = createConcreteTexture();
  const grateTex = createGrateTexture();
  const officeWhiteTex = createOfficeFacadeTexture('#e6edf3', '#234a6e');
  const officeBlueTex = createOfficeFacadeTexture('#c8dce9', '#163856');

  const rooftopWhite = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
  });

  const concreteLight = new THREE.MeshStandardMaterial({
    color: 0xe6ecf2,
    roughness: 0.85,
    metalness: 0.03,
  });

  const concreteDark = new THREE.MeshStandardMaterial({
    color: 0x8f9ba8,
    roughness: 0.88,
    metalness: 0.08,
  });

  const parapetWhite = new THREE.MeshStandardMaterial({
    color: 0xf7fafc,
    roughness: 0.65,
    metalness: 0.05,
  });

  const runnerRed = new THREE.MeshStandardMaterial({
    color: 0xe81c1c,
    roughness: 0.35,
    metalness: 0.12,
    emissive: 0x3a0505,
    emissiveIntensity: 0.35,
  });

  const runnerRedGlow = new THREE.MeshStandardMaterial({
    color: 0xff2424,
    roughness: 0.25,
    metalness: 0.1,
    emissive: 0xd81515,
    emissiveIntensity: 0.75,
  });

  const grateDark = new THREE.MeshStandardMaterial({
    map: grateTex,
    color: 0xffffff,
    roughness: 0.65,
    metalness: 0.55,
  });

  const metalGray = new THREE.MeshStandardMaterial({
    color: 0xc2ccd6,
    roughness: 0.42,
    metalness: 0.6,
  });

  const glassFacade = new THREE.MeshStandardMaterial({
    color: 0x4f90bd,
    roughness: 0.15,
    metalness: 0.65,
  });

  const buildingOfficeWhite = new THREE.MeshStandardMaterial({
    map: officeWhiteTex,
    roughness: 0.55,
    metalness: 0.18,
  });

  const buildingOfficeBlue = new THREE.MeshStandardMaterial({
    map: officeBlueTex,
    roughness: 0.4,
    metalness: 0.35,
  });

  const accentOrange = new THREE.MeshStandardMaterial({
    color: 0xf26b1d,
    roughness: 0.45,
    metalness: 0.08,
  });

  const allMats = [
    rooftopWhite,
    concreteLight,
    concreteDark,
    parapetWhite,
    runnerRed,
    runnerRedGlow,
    grateDark,
    metalGray,
    glassFacade,
    buildingOfficeWhite,
    buildingOfficeBlue,
    accentOrange,
  ];
  const allTex = [concreteTex, grateTex, officeWhiteTex, officeBlueTex];

  return {
    rooftopWhite,
    concreteLight,
    concreteDark,
    parapetWhite,
    runnerRed,
    runnerRedGlow,
    grateDark,
    metalGray,
    glassFacade,
    buildingOfficeWhite,
    buildingOfficeBlue,
    accentOrange,
    dispose: () => {
      allMats.forEach((m) => m.dispose());
      allTex.forEach((t) => t.dispose());
    },
  };
}
