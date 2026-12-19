import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface MaterialLibrary {
  concreteRoof: THREE.MeshStandardMaterial;
  concreteWall: THREE.MeshStandardMaterial;
  parapetTrim: THREE.MeshStandardMaterial;
  darkGrate: THREE.MeshStandardMaterial;
  runnerRed: THREE.MeshStandardMaterial;
  runnerRedGloss: THREE.MeshStandardMaterial;
  runnerRedDark: THREE.MeshStandardMaterial;
  runnerWallChevron: THREE.MeshStandardMaterial;
  redDuct: THREE.MeshStandardMaterial;
  redFinishGlow: THREE.MeshStandardMaterial;
  steelLight: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  glassRail: THREE.MeshPhysicalMaterial;
  glassTowerDark: THREE.MeshStandardMaterial;
  glassTowerCyan: THREE.MeshStandardMaterial;
  ribbonWhite: THREE.MeshStandardMaterial;
  ribbonOrange: THREE.MeshStandardMaterial;
  ribbonBlue: THREE.MeshStandardMaterial;
  billboardOrange: THREE.MeshStandardMaterial;
  billboardBlue: THREE.MeshStandardMaterial;
  flagOrange: THREE.MeshStandardMaterial;
  flagRed: THREE.MeshStandardMaterial;
  hvacUnit: THREE.MeshStandardMaterial;
  solarPanel: THREE.MeshStandardMaterial;
  cityGround: THREE.MeshBasicMaterial;
  skyMaterial: THREE.ShaderMaterial;
  chevronArrow: THREE.MeshBasicMaterial;
  concreteWallTextures: THREE.Texture[];
  dispose: () => void;
}

export function createMaterialLibrary(sunDirection: THREE.Vector3): MaterialLibrary {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.Texture) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- 1. Crisp white concrete rooftop slab + bump + roughness ---
  const [cCanvas, cCtx] = makeCanvas(512, 512);
  const [cBumpCanvas, cbCtx] = makeCanvas(512, 512);
  const [cRoughCanvas, crCtx] = makeCanvas(512, 512);
  const rng = mulberry32(42);

  cCtx.fillStyle = '#f1f5f9';
  cCtx.fillRect(0, 0, 512, 512);
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, 512, 512);
  crCtx.fillStyle = '#cfcfcf';
  crCtx.fillRect(0, 0, 512, 512);

  const panels = 4;
  const pSize = 512 / panels;
  for (let py = 0; py < panels; py++) {
    for (let px = 0; px < panels; px++) {
      const shade = Math.floor(236 + rng() * 14);
      const blueBias = Math.floor(rng() * 5);
      cCtx.fillStyle = `rgb(${shade}, ${Math.min(255, shade + 2)}, ${Math.min(255, shade + 4 + blueBias)})`;
      cCtx.fillRect(px * pSize + 2, py * pSize + 2, pSize - 4, pSize - 4);

      const rough = Math.floor(175 + rng() * 48);
      crCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
      crCtx.fillRect(px * pSize + 2, py * pSize + 2, pSize - 4, pSize - 4);

      // Subtle architectural tie holes in corners
      cCtx.fillStyle = 'rgba(130, 145, 165, 0.25)';
      cCtx.fillRect(px * pSize + 10, py * pSize + 10, 3, 3);
      cCtx.fillRect((px + 1) * pSize - 13, py * pSize + 10, 3, 3);
      cCtx.fillRect(px * pSize + 10, (py + 1) * pSize - 13, 3, 3);
      cCtx.fillRect((px + 1) * pSize - 13, (py + 1) * pSize - 13, 3, 3);
    }
  }

  // Fine mineral grain
  for (let i = 0; i < 4200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const v = rng() > 0.5 ? 255 : 195;
    cCtx.fillStyle = `rgba(${v},${v + 2 > 255 ? 255 : v + 2},${v + 5 > 255 ? 255 : v + 5},0.06)`;
    cCtx.fillRect(x, y, 2, 2);
  }

  // Subtle crisp expansion joints
  cCtx.strokeStyle = 'rgba(138, 154, 174, 0.42)';
  cCtx.lineWidth = 2;
  cbCtx.strokeStyle = '#3a3a3a';
  cbCtx.lineWidth = 3;
  crCtx.strokeStyle = '#f5f5f5';
  crCtx.lineWidth = 3;
  for (let i = 0; i <= panels; i++) {
    const pos = i * pSize;
    cCtx.beginPath();
    cCtx.moveTo(pos, 0);
    cCtx.lineTo(pos, 512);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, pos);
    cCtx.lineTo(512, pos);
    cCtx.stroke();

    cbCtx.beginPath();
    cbCtx.moveTo(pos, 0);
    cbCtx.lineTo(pos, 512);
    cbCtx.stroke();
    cbCtx.beginPath();
    cbCtx.moveTo(0, pos);
    cbCtx.lineTo(512, pos);
    cbCtx.stroke();

    crCtx.beginPath();
    crCtx.moveTo(pos, 0);
    crCtx.lineTo(pos, 512);
    crCtx.stroke();
    crCtx.beginPath();
    crCtx.moveTo(0, pos);
    crCtx.lineTo(512, pos);
    crCtx.stroke();
  }

  const concColor = trackTex(configureTexture(cCanvas, 1, 1, true));
  const concBump = trackTex(configureTexture(cBumpCanvas, 1, 1, false));
  const concRough = trackTex(configureTexture(cRoughCanvas, 1, 1, false));

  const concreteRoof = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: concColor,
      bumpMap: concBump,
      bumpScale: 0.025,
      roughnessMap: concRough,
      roughness: 0.88,
      metalness: 0.03,
    })
  );

  // Subtle architectural wall concrete (clamped repeat set per mesh or clean scale)
  const concreteWallTex = trackTex(configureTexture(cCanvas, 2, 4, true));
  const concreteWall = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeaf0f6,
      map: concreteWallTex,
      roughness: 0.82,
      metalness: 0.04,
    })
  );

  const parapetTrim = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2ccd6,
      roughness: 0.6,
      metalness: 0.16,
    })
  );

  // --- 2. Dark metallic floor grate (matching ref-2 foreground!) ---
  const [gCanvas, gCtx] = makeCanvas(512, 512);
  const [gBump, gbCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#0e1318';
  gCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = '#f0f0f0';
  gbCtx.fillRect(0, 0, 512, 512);

  const gCells = 8;
  const gSize = 512 / gCells;
  for (let gy = 0; gy < gCells; gy++) {
    for (let gx = 0; gx < gCells; gx++) {
      const cx = gx * gSize;
      const cy = gy * gSize;
      const pad = 8;
      // Recessed bright shaft glow below dark metal bars
      const grad = gCtx.createRadialGradient(
        cx + gSize * 0.5,
        cy + gSize * 0.5,
        4,
        cx + gSize * 0.5,
        cy + gSize * 0.5,
        gSize * 0.45
      );
      grad.addColorStop(0, '#c8d7e4');
      grad.addColorStop(0.55, '#6a7c8d');
      grad.addColorStop(1, '#1a222a');
      gCtx.fillStyle = grad;
      gCtx.fillRect(cx + pad, cy + pad, gSize - pad * 2, gSize - pad * 2);

      // Subtle bevel edge highlight on metal frame
      gCtx.strokeStyle = 'rgba(190, 205, 220, 0.35)';
      gCtx.lineWidth = 2;
      gCtx.strokeRect(cx + pad - 1, cy + pad - 1, gSize - pad * 2 + 2, gSize - pad * 2 + 2);

      gbCtx.fillStyle = '#181818';
      gbCtx.fillRect(cx + pad, cy + pad, gSize - pad * 2, gSize - pad * 2);
    }
  }
  // Scuff specks on dark grate frame
  for (let i = 0; i < 650; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    if (x % gSize < 8 || y % gSize < 8 || x % gSize > gSize - 8 || y % gSize > gSize - 8) {
      gCtx.fillStyle = 'rgba(220,230,240,0.22)';
      gCtx.fillRect(x, y, 3, 2);
    }
  }

  const grateTex = trackTex(configureTexture(gCanvas, 1, 1, true));
  const grateBump = trackTex(configureTexture(gBump, 1, 1, false));
  const darkGrate = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: grateTex,
      bumpMap: grateBump,
      bumpScale: 0.08,
      roughness: 0.42,
      metalness: 0.68,
    })
  );

  // --- 3. Runner Vision red painted metal materials ---
  const [rCanvas, rCtx] = makeCanvas(256, 256);
  rCtx.fillStyle = '#cf140e';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = rng() > 0.5 ? 235 : 120;
    rCtx.fillStyle = `rgba(${v}, 12, 8, 0.05)`;
    rCtx.fillRect(rng() * 256, rng() * 256, 4, 2);
  }
  rCtx.strokeStyle = 'rgba(100, 8, 6, 0.28)';
  rCtx.lineWidth = 2;
  rCtx.strokeRect(2, 2, 252, 252);
  const redTex = trackTex(configureTexture(rCanvas, 1, 1, true));

  const runnerRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4130c,
      map: redTex,
      roughness: 0.34,
      metalness: 0.14,
      emissive: 0x2b0201,
      emissiveIntensity: 0.32,
    })
  );

  const runnerRedGloss = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc110a,
      roughness: 0.22,
      metalness: 0.06,
      emissive: 0x360201,
      emissiveIntensity: 0.36,
    })
  );

  const runnerRedDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x960d09,
      roughness: 0.44,
      metalness: 0.24,
    })
  );

  // Wall-run panel with unmistakable white forward chevrons on vivid crimson
  const [wrCanvas, wrCtx] = makeCanvas(1024, 512);
  wrCtx.fillStyle = '#edf2f7';
  wrCtx.fillRect(0, 0, 1024, 512);

  // Upper & lower sleek white concrete border bands with crisp red runner zone
  wrCtx.fillStyle = '#c8120c';
  wrCtx.fillRect(0, 96, 1024, 320);

  // Subtle horizontal grip slats
  wrCtx.fillStyle = 'rgba(90, 6, 5, 0.2)';
  for (let y = 112; y < 410; y += 22) {
    wrCtx.fillRect(0, y, 1024, 3);
  }
  // Vertical panel seams
  wrCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let x = 0; x < 1024; x += 128) {
    wrCtx.fillRect(x, 0, 3, 512);
  }
  // Crisp horizontal white chevrons pointing RIGHT (+U) — oriented along forward travel
  wrCtx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  wrCtx.lineWidth = 24;
  wrCtx.lineCap = 'square';
  wrCtx.lineJoin = 'miter';
  for (let x = 130; x < 1024; x += 256) {
    wrCtx.beginPath();
    wrCtx.moveTo(x - 68, 178);
    wrCtx.lineTo(x + 38, 256);
    wrCtx.lineTo(x - 68, 334);
    wrCtx.stroke();
  }
  // Thin crimson trim lines on concrete borders
  wrCtx.fillStyle = '#b8100a';
  wrCtx.fillRect(0, 74, 1024, 10);
  wrCtx.fillRect(0, 428, 1024, 10);

  const wrTex = trackTex(configureTexture(wrCanvas, 1, 1, true));
  const runnerWallChevron = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wrTex,
      roughness: 0.44,
      metalness: 0.1,
      emissive: 0x1a0201,
      emissiveIntensity: 0.18,
    })
  );

  // Red overhead vent duct texture (louver ribs + white caution stripe at lower lip!)
  const [vdCanvas, vdCtx] = makeCanvas(512, 256);
  vdCtx.fillStyle = '#c8130d';
  vdCtx.fillRect(0, 0, 512, 256);
  vdCtx.fillStyle = '#990d08';
  for (let x = 16; x < 512; x += 64) {
    vdCtx.fillRect(x, 0, 8, 256);
  }
  // Crisp horizontal louver slats
  vdCtx.fillStyle = 'rgba(40, 5, 4, 0.42)';
  for (let y = 36; y < 185; y += 22) {
    vdCtx.fillRect(28, y, 456, 8);
  }
  // High-contrast bottom white clearance stripe so players judge slide height effortlessly!
  vdCtx.fillStyle = '#f8fbff';
  vdCtx.fillRect(0, 224, 512, 22);
  vdCtx.fillStyle = '#c8130d';
  for (let x = -32; x < 544; x += 48) {
    vdCtx.beginPath();
    vdCtx.moveTo(x, 246);
    vdCtx.lineTo(x + 22, 246);
    vdCtx.lineTo(x + 36, 224);
    vdCtx.lineTo(x + 14, 224);
    vdCtx.closePath();
    vdCtx.fill();
  }
  const vdTex = trackTex(configureTexture(vdCanvas, 2, 1, true));
  const redDuct = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: vdTex,
      roughness: 0.4,
      metalness: 0.22,
    })
  );

  const redFinishGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff261c,
      emissive: 0xff2b1f,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.1,
    })
  );

  // --- 4. Metals & glass railing ---
  const steelLight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe3ec,
      roughness: 0.35,
      metalness: 0.55,
    })
  );

  const steelDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b4856,
      roughness: 0.42,
      metalness: 0.72,
    })
  );

  const glassRail = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9bd2f5,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.15,
      reflectivity: 0.9,
      side: THREE.DoubleSide,
    })
  );

  // --- 5. City skyline building facade textures (matching ref-1 & ref-2!) ---
  const buildGlassTowerTexture = (baseHex: string, lightHex: string, darkHex: string, seed: number) => {
    const [cv, ctx] = makeCanvas(512, 512);
    const localRng = mulberry32(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    const cols = 8;
    const rows = 16;
    const cw = 512 / cols;
    const rh = 512 / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const pick = localRng();
        if (pick > 0.72) ctx.fillStyle = lightHex;
        else if (pick < 0.22) ctx.fillStyle = darkHex;
        else ctx.fillStyle = baseHex;
        ctx.fillRect(c * cw + 2, r * rh + 3, cw - 4, rh - 5);

        // Subtle interior blind / sky reflection band
        if (localRng() > 0.45) {
          ctx.fillStyle = 'rgba(215, 240, 255, 0.22)';
          ctx.fillRect(c * cw + 2, r * rh + 3, cw - 4, rh * (0.3 + localRng() * 0.28));
        }
      }
      // Crisp metallic floor spandrel
      ctx.fillStyle = 'rgba(22, 38, 56, 0.58)';
      ctx.fillRect(0, r * rh, 512, 4);
      ctx.fillStyle = 'rgba(200, 224, 245, 0.22)';
      ctx.fillRect(0, r * rh + 4, 512, 2);
    }
    // Vertical curtain-wall mullions
    ctx.fillStyle = 'rgba(220, 234, 246, 0.34)';
    for (let c = 0; c <= cols; c++) {
      ctx.fillRect(c * cw - 1, 0, 2, 512);
    }
    return trackTex(configureTexture(cv, 1, 1, true));
  };

  const glassTowerDark = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildGlassTowerTexture('#34526e', '#5d86ab', '#203448', 101),
      roughness: 0.16,
      metalness: 0.76,
    })
  );

  const glassTowerCyan = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildGlassTowerTexture('#5d94b8', '#98c7e4', '#3d6d8e', 202),
      roughness: 0.14,
      metalness: 0.68,
    })
  );

  // White concrete ribbon-window office buildings (very prominent in ref-1 & ref-2!)
  const buildRibbonTexture = (spandrel: string, accentBand: string | null, winColor: string, seed: number) => {
    const [cv, ctx] = makeCanvas(512, 512);
    const localRng = mulberry32(seed);
    ctx.fillStyle = spandrel;
    ctx.fillRect(0, 0, 512, 512);

    const floors = 10;
    const fh = 512 / floors;
    for (let f = 0; f < floors; f++) {
      const y = f * fh;
      // Optional crisp horizontal architectural band (orange or blue accents like refs!)
      if (accentBand && (f === 2 || f === 7)) {
        ctx.fillStyle = accentBand;
        ctx.fillRect(0, y, 512, fh);
      }
      // Dark window ribbon
      ctx.fillStyle = winColor;
      ctx.fillRect(0, y + fh * 0.24, 512, fh * 0.48);

      // Subtle vertical mullions + reflected sky glint
      for (let c = 0; c < 12; c++) {
        const x = (c * 512) / 12;
        if (localRng() > 0.65) {
          ctx.fillStyle = 'rgba(185, 222, 248, 0.25)';
          ctx.fillRect(x + 2, y + fh * 0.24, 512 / 12 - 4, fh * 0.44);
        }
        ctx.fillStyle = spandrel;
        ctx.fillRect(x, y + fh * 0.22, 3, fh * 0.52);
      }
      // Subtle floor overhang shadow line
      ctx.fillStyle = 'rgba(40, 62, 86, 0.22)';
      ctx.fillRect(0, y + fh * 0.72, 512, 3);
    }
    return trackTex(configureTexture(cv, 1, 1, true));
  };

  const ribbonWhite = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildRibbonTexture('#eef3f8', null, '#2e4a62', 303),
      roughness: 0.72,
      metalness: 0.14,
    })
  );

  const ribbonOrange = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildRibbonTexture('#eef2f6', '#e87e1e', '#2a455d', 404),
      roughness: 0.68,
      metalness: 0.14,
    })
  );

  const ribbonBlue = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildRibbonTexture('#edf2f7', '#2668c4', '#233b52', 505),
      roughness: 0.66,
      metalness: 0.16,
    })
  );

  // Abstract modernist rooftop billboards (inspired by ref-1 & ref-2 palette)
  const buildBillboard = (bg: string, accent: string, stripe: string) => {
    const [cv, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, 175);
    ctx.lineTo(512, 130);
    ctx.lineTo(512, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();
    // Minimalist geometric marks
    ctx.fillStyle = stripe;
    ctx.fillRect(36, 48, 170, 26);
    ctx.fillRect(36, 86, 112, 16);
    ctx.beginPath();
    ctx.arc(395, 108, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(395, 108, 28, 0, Math.PI * 2);
    ctx.fill();
    // Crisp white lower bar
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(36, 198, 240, 14);
    return trackTex(configureTexture(cv, 1, 1, true));
  };

  const billboardOrange = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildBillboard('#f5f7fa', '#eb7c1c', '#1e4268'),
      roughness: 0.35,
      metalness: 0.08,
    })
  );

  const billboardBlue = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildBillboard('#1c5ec4', '#31a1f0', '#f6f9fc'),
      roughness: 0.35,
      metalness: 0.08,
    })
  );

  const flagOrange = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf46d18,
      emissive: 0x3b1200,
      emissiveIntensity: 0.25,
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );

  const flagRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xea241b,
      emissive: 0x360402,
      emissiveIntensity: 0.3,
      roughness: 0.65,
      side: THREE.DoubleSide,
    })
  );

  // HVAC box texture with fan grill
  const [hvCanvas, hvCtx] = makeCanvas(256, 256);
  hvCtx.fillStyle = '#dde5ed';
  hvCtx.fillRect(0, 0, 256, 256);
  hvCtx.strokeStyle = '#9aa8b6';
  hvCtx.lineWidth = 4;
  hvCtx.strokeRect(8, 8, 240, 240);
  hvCtx.fillStyle = '#485665';
  for (let y = 32; y < 224; y += 16) {
    hvCtx.fillRect(28, y, 200, 7);
  }
  const hvTex = trackTex(configureTexture(hvCanvas, 1, 1, true));
  const hvacUnit = trackMat(
    new THREE.MeshStandardMaterial({
      map: hvTex,
      roughness: 0.56,
      metalness: 0.26,
    })
  );

  // Solar panel / skylight
  const [spCanvas, spCtx] = makeCanvas(256, 256);
  spCtx.fillStyle = '#1b4776';
  spCtx.fillRect(0, 0, 256, 256);
  spCtx.strokeStyle = '#8cc2ec';
  spCtx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    spCtx.beginPath();
    spCtx.moveTo(i * 64, 0);
    spCtx.lineTo(i * 64, 256);
    spCtx.stroke();
    spCtx.beginPath();
    spCtx.moveTo(0, i * 64);
    spCtx.lineTo(256, i * 64);
    spCtx.stroke();
  }
  const spTex = trackTex(configureTexture(spCanvas, 2, 1, true));
  const solarPanel = trackMat(
    new THREE.MeshStandardMaterial({
      map: spTex,
      roughness: 0.14,
      metalness: 0.65,
    })
  );

  // Deep street grid ground plane below the rooftops
  const [stCanvas, stCtx] = makeCanvas(512, 512);
  stCtx.fillStyle = '#bdd3e5';
  stCtx.fillRect(0, 0, 512, 512);
  stCtx.fillStyle = '#8fa9bf';
  stCtx.fillRect(0, 0, 512, 48);
  stCtx.fillRect(0, 256, 512, 42);
  stCtx.fillRect(0, 0, 48, 512);
  stCtx.fillRect(256, 0, 42, 512);
  stCtx.fillStyle = 'rgba(255,255,255,0.45)';
  stCtx.fillRect(22, 0, 4, 512);
  stCtx.fillRect(0, 22, 512, 4);
  const stTex = trackTex(configureTexture(stCanvas, 24, 24, true));
  const cityGround = trackMat(
    new THREE.MeshBasicMaterial({
      map: stTex,
      color: 0xdcebf7,
    })
  );

  // Directional floor chevron arrow decal
  const [arCanvas, arCtx] = makeCanvas(256, 256);
  arCtx.clearRect(0, 0, 256, 256);
  arCtx.strokeStyle = '#d4130c';
  arCtx.lineWidth = 38;
  arCtx.lineCap = 'square';
  arCtx.lineJoin = 'miter';
  arCtx.beginPath();
  arCtx.moveTo(42, 182);
  arCtx.lineTo(128, 74);
  arCtx.lineTo(214, 182);
  arCtx.stroke();
  const arTex = trackTex(configureTexture(arCanvas, 1, 1, true));
  arTex.wrapS = THREE.ClampToEdgeWrapping;
  arTex.wrapT = THREE.ClampToEdgeWrapping;
  const chevronArrow = trackMat(
    new THREE.MeshBasicMaterial({
      map: arTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );

  // --- 6. Bright sunlit procedural Sky Dome with cumulus clouds ---
  const skyMaterial = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSunDir: { value: sunDirection.clone().normalize() },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = rot * p * 2.03 + vec2(11.3, 4.7);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vWorldDir);
          float elev = clamp(d.y, 0.0, 1.0);

          // Mirror's Edge crisp vibrant cerulean sky -> luminous hazy horizon
          vec3 zenith = vec3(0.05, 0.39, 0.86);
          vec3 midSky = vec3(0.18, 0.60, 0.96);
          vec3 horizon = vec3(0.76, 0.90, 1.0);

          vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, elev));
          col = mix(col, zenith, smoothstep(0.22, 0.88, elev));

          // Below horizon soft hazy pale blue
          if (d.y < 0.0) {
            col = mix(horizon, vec3(0.68, 0.81, 0.93), clamp(-d.y * 4.0, 0.0, 1.0));
          }

          // Layered sunlit cumulus clouds near mid-horizon just like ref-2
          if (d.y > 0.02) {
            vec2 uv = d.xz / (d.y + 0.19) * 1.45 + vec2(uTime * 0.004, -uTime * 0.002);
            float n = fbm(uv);
            float n2 = fbm(uv * 2.1 + vec2(3.7, 9.2));
            float cloud = smoothstep(0.46, 0.76, n * 0.75 + n2 * 0.28);
            cloud *= smoothstep(0.02, 0.16, d.y) * smoothstep(0.95, 0.35, d.y);
            float sunLit = clamp(0.6 + 0.4 * dot(d, uSunDir), 0.0, 1.0);
            vec3 cloudColor = mix(vec3(0.82, 0.90, 0.98), vec3(1.0, 0.99, 0.97), sunLit);
            col = mix(col, cloudColor, cloud * 0.82);
          }

          // Crisp solar halo & bright sun disc
          float sunAmt = max(dot(d, uSunDir), 0.0);
          col += vec3(1.0, 0.96, 0.88) * pow(sunAmt, 14.0) * 0.28;
          col += vec3(1.0, 0.99, 0.95) * smoothstep(0.9985, 0.9997, sunAmt) * 1.4;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );

  return {
    concreteRoof,
    concreteWall,
    parapetTrim,
    darkGrate,
    runnerRed,
    runnerRedGloss,
    runnerRedDark,
    runnerWallChevron,
    redDuct,
    redFinishGlow,
    steelLight,
    steelDark,
    glassRail,
    glassTowerDark,
    glassTowerCyan,
    ribbonWhite,
    ribbonOrange,
    ribbonBlue,
    billboardOrange,
    billboardBlue,
    flagOrange,
    flagRed,
    hvacUnit,
    solarPanel,
    cityGround,
    skyMaterial,
    chevronArrow,
    concreteWallTextures: [concColor, concBump, concRough],
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Generates a bright sunlit sky PMREM environment map for reflective glass skyscrapers
 * and metallic surfaces without needing external HDR assets.
 */
export function buildSkyEnvironment(
  renderer: THREE.WebGLRenderer,
  skyMaterial: THREE.ShaderMaterial
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyMaterial);
  envScene.add(dome);
  // Subtle lower bright concrete bounce hemisphere
  const bounce = new THREE.Mesh(
    new THREE.CylinderGeometry(40, 40, 2, 24),
    new THREE.MeshBasicMaterial({ color: 0xc2d5e6 })
  );
  bounce.position.y = -12;
  envScene.add(bounce);

  const target = pmrem.fromScene(envScene, 0.04);
  dome.geometry.dispose();
  (bounce.geometry as THREE.BufferGeometry).dispose();
  (bounce.material as THREE.Material).dispose();
  pmrem.dispose();
  return target;
}

/**
 * Helper to clone concreteRoof material with proper UV tiling matched to physical surface size
 * so concrete panels are always crisp 2m x 2m squares without stretching!
 */
export function createScaledConcreteMaterial(
  base: THREE.MeshStandardMaterial,
  sizeX: number,
  sizeZ: number,
  cache: Map<string, THREE.MeshStandardMaterial>
): THREE.MeshStandardMaterial {
  const rx = Math.max(1, Math.round(sizeX / 4));
  const rz = Math.max(1, Math.round(sizeZ / 4));
  const key = `${rx}x${rz}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const mat = base.clone();
  if (base.map) {
    const map = base.map.clone();
    map.repeat.set(rx, rz);
    map.needsUpdate = true;
    mat.map = map;
  }
  if (base.bumpMap) {
    const bump = base.bumpMap.clone();
    bump.repeat.set(rx, rz);
    bump.needsUpdate = true;
    mat.bumpMap = bump;
  }
  if (base.roughnessMap) {
    const rough = base.roughnessMap.clone();
    rough.repeat.set(rx, rz);
    rough.needsUpdate = true;
    mat.roughnessMap = rough;
  }
  cache.set(key, mat);
  return mat;
}
