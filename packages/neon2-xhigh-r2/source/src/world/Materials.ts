import * as THREE from 'three';

export interface MaterialPalette {
  rooftopConcrete: THREE.MeshStandardMaterial;
  rooftopConcreteAlt: THREE.MeshStandardMaterial;
  wallConcrete: THREE.MeshStandardMaterial;
  parapetDark: THREE.MeshStandardMaterial;
  signalRed: THREE.MeshStandardMaterial;
  signalRedRamp: THREE.MeshStandardMaterial;
  signalRedWallPanel: THREE.MeshStandardMaterial;
  signalRedGlow: THREE.MeshStandardMaterial;
  steelGrate: THREE.MeshStandardMaterial;
  brushedMetal: THREE.MeshStandardMaterial;
  ventLouver: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  glassTowerBlue: THREE.MeshStandardMaterial;
  glassPenthouse: THREE.MeshStandardMaterial;
  officeFacadeLight: THREE.MeshStandardMaterial;
  officeFacadeMid: THREE.MeshStandardMaterial;
  accentCobalt: THREE.MeshStandardMaterial;
  accentAmber: THREE.MeshStandardMaterial;
  flagOrange: THREE.MeshStandardMaterial;
  flagRed: THREE.MeshStandardMaterial;
  helipadDeck: THREE.MeshStandardMaterial;
  checkpointLight: THREE.MeshStandardMaterial;
  checkpointActive: THREE.MeshStandardMaterial;
  ziplineCable: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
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

function createConcreteTexture(baseHex: string, seamHex: string, subtleSpeckle: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural concrete micro-variation
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const s = 1 + rand() * 5;
    const shade = rand() > 0.5 ? 255 : 210;
    ctx.fillStyle = `rgba(${shade}, ${shade + (shade < 255 ? 4 : 0)}, ${shade + (shade < 255 ? 8 : 0)}, ${subtleSpeckle * rand()})`;
    ctx.fillRect(x, y, s, s);
  }

  // Soft tonal panel patches
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const tint = (gx + gy) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(180,198,218,0.06)';
      ctx.fillStyle = tint;
      ctx.fillRect(gx * 256 + 2, gy * 256 + 2, 252, 252);
    }
  }

  // Crisp concrete slab expansion joints
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 259);
  ctx.lineTo(512, 259);
  ctx.moveTo(259, 0);
  ctx.lineTo(259, 512);
  ctx.stroke();

  // Subtle corner drainage bolts
  ctx.fillStyle = 'rgba(120, 134, 152, 0.22)';
  const offsets = [14, 242, 270, 498];
  for (const ox of offsets) {
    for (const oy of offsets) {
      ctx.beginPath();
      ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return configureTexture(canvas, 1, 1, true);
}

function createWallConcreteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal precast panels
  for (let y = 0; y < 512; y += 128) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.18)');
    grad.addColorStop(0.5, 'rgba(235,240,246,0.0)');
    grad.addColorStop(1, 'rgba(155,172,194,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 512, 128);

    ctx.strokeStyle = 'rgba(128, 142, 160, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Vertical joints staggered
  ctx.strokeStyle = 'rgba(130, 144, 162, 0.25)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const offset = (row % 2) * 128;
    for (let x = offset; x < 512; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, row * 128);
      ctx.lineTo(x, (row + 1) * 128);
      ctx.stroke();
    }
  }

  return configureTexture(canvas, 1, 1, true);
}

function createSteelGrateTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  // Frosted luminous skylight backing
  ctx.fillStyle = '#c8d6e4';
  ctx.fillRect(0, 0, 256, 256);

  const cells = 8;
  const step = 256 / cells;

  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      const cx = gx * step + step * 0.5;
      const cy = gy * step + step * 0.5;
      const rad = ctx.createRadialGradient(cx, cy, 1, cx, cy, step * 0.5);
      rad.addColorStop(0, '#eef5fc');
      rad.addColorStop(0.65, '#8fa3b8');
      rad.addColorStop(1, '#20262e');
      ctx.fillStyle = rad;
      ctx.fillRect(gx * step, gy * step, step, step);
    }
  }

  // Heavy dark steel grate ribs
  ctx.strokeStyle = '#1b2028';
  ctx.lineWidth = 7;
  for (let i = 0; i <= cells; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  // Subtle metallic bevel edge
  ctx.strokeStyle = 'rgba(210, 224, 238, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(4, 4, 248, 248);

  return configureTexture(canvas, 1, 1, true);
}

function createRedRampTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#ef242b');
  grad.addColorStop(1, '#cc141b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Clean subtle anti-slip ribs & subtle bright chevrons pointing forward
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 10;
  for (let y = 76; y < 480; y += 116) {
    ctx.beginPath();
    ctx.moveTo(42, y + 48);
    ctx.lineTo(128, y);
    ctx.lineTo(214, y + 48);
    ctx.stroke();
  }

  // Crisp side trim strips
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(10, 0, 6, 512);
  ctx.fillRect(240, 0, 6, 512);

  return configureTexture(canvas, 1, 1, true);
}

function createRedWallRunTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  // Crisp architectural white concrete with bold crimson speed-guide band
  ctx.fillStyle = '#f2f5f8';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle panel lines
  ctx.strokeStyle = 'rgba(130, 145, 165, 0.3)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Bold Signal Red horizontal running stripe across center
  ctx.fillStyle = '#e51c24';
  ctx.fillRect(0, 82, 512, 86);

  // Thin crisp red accent line above & below
  ctx.fillStyle = '#e51c24';
  ctx.fillRect(0, 66, 512, 6);
  ctx.fillRect(0, 178, 512, 6);

  // Subtle directional white stripes inside band
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (let x = -64; x < 576; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 168);
    ctx.lineTo(x + 28, 168);
    ctx.lineTo(x + 60, 82);
    ctx.lineTo(x + 32, 82);
    ctx.closePath();
    ctx.fill();
  }

  return configureTexture(canvas, 1, 1, true);
}

function createVentLouverTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c8d1db';
  ctx.fillRect(0, 0, 256, 256);

  // Louver slats
  for (let y = 16; y < 240; y += 16) {
    ctx.fillStyle = '#4c5868';
    ctx.fillRect(16, y, 224, 7);
    ctx.fillStyle = '#eef3f8';
    ctx.fillRect(16, y + 7, 224, 3);
  }

  ctx.strokeStyle = '#7b899b';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  return configureTexture(canvas, 1, 1, true);
}

function createOfficeFacadeTexture(spandrelHex: string, glassHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = spandrelHex;
  ctx.fillRect(0, 0, 256, 512);

  const floors = 12;
  const floorH = 512 / floors;

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    // Ribbon window band (matches reference architectural horizontal strips)
    const grad = ctx.createLinearGradient(0, y + floorH * 0.34, 0, y + floorH * 0.86);
    grad.addColorStop(0, glassHex);
    grad.addColorStop(0.6, '#395778');
    grad.addColorStop(1, '#1e3046');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y + floorH * 0.32, 256, floorH * 0.56);

    // Subtle interior light variations across columns
    for (let col = 0; col < 8; col++) {
      const cx = col * 32;
      if (((f * 7 + col * 13) % 5) === 0) {
        ctx.fillStyle = 'rgba(176, 220, 252, 0.24)';
        ctx.fillRect(cx + 2, y + floorH * 0.36, 28, floorH * 0.48);
      }
      // Vertical mullion
      ctx.fillStyle = 'rgba(20, 32, 46, 0.65)';
      ctx.fillRect(cx, y + floorH * 0.32, 2.5, floorH * 0.56);
    }

    // Crisp sunlit spandrel bottom shadow lip
    ctx.fillStyle = 'rgba(85, 108, 134, 0.24)';
    ctx.fillRect(0, y + floorH * 0.28, 256, 2.5);
  }

  return configureTexture(canvas, 1, 1, true);
}

function createGlassTowerTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, '#78b8e6');
  grad.addColorStop(0.5, '#4b8ec4');
  grad.addColorStop(1, '#2b5f8f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle floor slab lines & diagonal sky reflection sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(140, 0);
  ctx.lineTo(0, 310);
  ctx.closePath();
  ctx.fill();

  const rows = 16;
  const cols = 8;
  const rw = 256 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = (r * 31 + c * 17) % 11;
      if (hash < 3) {
        ctx.fillStyle = 'rgba(215, 240, 255, 0.22)';
        ctx.fillRect(c * rw + 2, r * rh + 2, rw - 4, rh - 4);
      } else if (hash === 5) {
        ctx.fillStyle = 'rgba(18, 42, 68, 0.24)';
        ctx.fillRect(c * rw + 2, r * rh + 2, rw - 4, rh - 4);
      }
    }
  }

  ctx.strokeStyle = 'rgba(215, 236, 250, 0.42)';
  ctx.lineWidth = 2;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(256, r * rh);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(24, 52, 82, 0.45)';
  ctx.lineWidth = 1.5;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * rw, 0);
    ctx.lineTo(c * rw, 512);
    ctx.stroke();
  }

  return configureTexture(canvas, 1, 1, true);
}

function createHelipadTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 512, 512);

  // Outer red border ring
  ctx.strokeStyle = '#e51c24';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(256, 256, 200, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dark ring
  ctx.strokeStyle = '#262f3b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 174, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp architectural "H"
  ctx.fillStyle = '#1b222c';
  ctx.fillRect(174, 152, 34, 208);
  ctx.fillRect(304, 152, 34, 208);
  ctx.fillRect(174, 239, 164, 34);

  // Corner red directional markers
  ctx.fillStyle = '#e51c24';
  ctx.fillRect(24, 24, 52, 10);
  ctx.fillRect(24, 24, 10, 52);
  ctx.fillRect(436, 24, 52, 10);
  ctx.fillRect(478, 24, 10, 52);
  ctx.fillRect(24, 478, 52, 10);
  ctx.fillRect(24, 436, 10, 52);
  ctx.fillRect(436, 478, 52, 10);
  ctx.fillRect(478, 436, 10, 52);

  return configureTexture(canvas, 1, 1, true);
}

export function createMaterialPalette(): MaterialPalette {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const concreteTex = trackTex(createConcreteTexture('#f4f6f9', 'rgba(145, 160, 178, 0.42)', 0.14));
  const concreteAltTex = trackTex(createConcreteTexture('#e6ebf1', 'rgba(128, 142, 162, 0.46)', 0.18));
  const wallTex = trackTex(createWallConcreteTexture());
  const grateTex = trackTex(createSteelGrateTexture());
  const redRampTex = trackTex(createRedRampTexture());
  const redWallTex = trackTex(createRedWallRunTexture());
  const louverTex = trackTex(createVentLouverTexture());
  const officeLightTex = trackTex(createOfficeFacadeTexture('#e8edf2', '#263e58'));
  const officeMidTex = trackTex(createOfficeFacadeTexture('#ced7e2', '#1d324a'));
  const glassTowerTex = trackTex(createGlassTowerTexture());
  const helipadTex = trackTex(createHelipadTexture());

  const rooftopConcrete = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const rooftopConcreteAlt = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteAltTex,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.05,
    })
  );

  const wallConcrete = trackMat(
    new THREE.MeshStandardMaterial({
      map: wallTex,
      color: 0xf7f9fc,
      roughness: 0.76,
      metalness: 0.04,
    })
  );

  const parapetDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38424f,
      roughness: 0.62,
      metalness: 0.25,
    })
  );

  const signalRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe61c24,
      roughness: 0.38,
      metalness: 0.16,
    })
  );

  const signalRedRamp = trackMat(
    new THREE.MeshStandardMaterial({
      map: redRampTex,
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.12,
    })
  );

  const signalRedWallPanel = trackMat(
    new THREE.MeshStandardMaterial({
      map: redWallTex,
      color: 0xffffff,
      roughness: 0.58,
      metalness: 0.08,
    })
  );

  const signalRedGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff242c,
      emissive: 0xe51c24,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.1,
    })
  );

  const steelGrate = trackMat(
    new THREE.MeshStandardMaterial({
      map: grateTex,
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.48,
    })
  );

  const brushedMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd3dbe4,
      roughness: 0.36,
      metalness: 0.62,
    })
  );

  const ventLouver = trackMat(
    new THREE.MeshStandardMaterial({
      map: louverTex,
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.35,
    })
  );

  const darkSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262f3b,
      roughness: 0.48,
      metalness: 0.65,
    })
  );

  const glassTowerBlue = trackMat(
    new THREE.MeshStandardMaterial({
      map: glassTowerTex,
      color: 0xdff2ff,
      roughness: 0.14,
      metalness: 0.72,
    })
  );

  const glassPenthouse = trackMat(
    new THREE.MeshStandardMaterial({
      map: glassTowerTex,
      color: 0xbce2fc,
      roughness: 0.12,
      metalness: 0.78,
    })
  );

  const officeFacadeLight = trackMat(
    new THREE.MeshStandardMaterial({
      map: officeLightTex,
      color: 0xffffff,
      roughness: 0.66,
      metalness: 0.18,
    })
  );

  const officeFacadeMid = trackMat(
    new THREE.MeshStandardMaterial({
      map: officeMidTex,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.22,
    })
  );

  const accentCobalt = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c52b8,
      roughness: 0.5,
      metalness: 0.14,
    })
  );

  const accentAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe86c1c,
      roughness: 0.46,
      metalness: 0.12,
    })
  );

  const flagOrange = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf06518,
      roughness: 0.65,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const flagRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe51c24,
      roughness: 0.65,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const helipadDeck = trackMat(
    new THREE.MeshStandardMaterial({
      map: helipadTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.06,
    })
  );

  const checkpointLight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b42,
      emissive: 0xe51c24,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const checkpointActive = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x52e0b8,
      emissive: 0x18b888,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const ziplineCable = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262c34,
      emissive: 0x501014,
      emissiveIntensity: 0.25,
      roughness: 0.32,
      metalness: 0.85,
    })
  );

  return {
    rooftopConcrete,
    rooftopConcreteAlt,
    wallConcrete,
    parapetDark,
    signalRed,
    signalRedRamp,
    signalRedWallPanel,
    signalRedGlow,
    steelGrate,
    brushedMetal,
    ventLouver,
    darkSteel,
    glassTowerBlue,
    glassPenthouse,
    officeFacadeLight,
    officeFacadeMid,
    accentCobalt,
    accentAmber,
    flagOrange,
    flagRed,
    helipadDeck,
    checkpointLight,
    checkpointActive,
    ziplineCable,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
