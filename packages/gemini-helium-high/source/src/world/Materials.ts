import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureRepeat(tex: THREE.CanvasTexture, repeatX: number, repeatY: number, isColor = true): THREE.CanvasTexture {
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

/** Sunlit white architectural concrete with subtle panel seams & light scuffing */
function createConcreteTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);

  ctx.fillStyle = '#edf1f5';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, size, size);

  // Subtle tonal noise / concrete blotches
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 8 + rand() * 34;
    const v = 228 + Math.floor(rand() * 20);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const rv = 170 + Math.floor(rand() * 60);
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.18)`;
    rctx.beginPath();
    rctx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
    rctx.fill();
  }

  // Fine expansion joints (2x2 slab grid)
  ctx.strokeStyle = 'rgba(130, 148, 168, 0.34)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= size; p += 256) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    rctx.strokeStyle = 'rgba(240,240,240,0.6)';
    rctx.lineWidth = 3;
    rctx.beginPath();
    rctx.moveTo(p, 0);
    rctx.lineTo(p, size);
    rctx.stroke();
    rctx.beginPath();
    rctx.moveTo(0, p);
    rctx.lineTo(size, p);
    rctx.stroke();
  }

  // Fine scuff marks for scale cues
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = `rgba(110,126,144,${0.04 + rand() * 0.08})`;
    ctx.fillRect(x, y, 2 + rand() * 14, 1 + rand() * 3);
  }

  return {
    map: configureRepeat(new THREE.CanvasTexture(c), 1, 1, true),
    roughnessMap: configureRepeat(new THREE.CanvasTexture(rc), 1, 1, false),
  };
}

/** Dark industrial skylight / metal grate (inspired by ref-2-rooftop.png) */
function createGrateTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);

  ctx.fillStyle = '#18222c';
  ctx.fillRect(0, 0, size, size);

  const cells = 8;
  const step = size / cells;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const px = gx * step + 5;
      const py = gy * step + 5;
      const w = step - 10;
      const grad = ctx.createRadialGradient(px + w * 0.5, py + w * 0.45, 1, px + w * 0.5, py + w * 0.5, w * 0.6);
      grad.addColorStop(0, '#c8d6e3');
      grad.addColorStop(0.55, '#6b7e91');
      grad.addColorStop(1, '#263340');
      ctx.fillStyle = grad;
      ctx.fillRect(px, py, w, w);
    }
  }

  // Crisp outer metal frame border
  ctx.strokeStyle = '#33414f';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  return configureRepeat(new THREE.CanvasTexture(c), 1, 1, true);
}

/** Mid-rise office building horizontal window ribbons (inspired by both reference images) */
function createOfficeFacadeTexture(accentHex: string | null = null): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const [c, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#dce4ec';
  ctx.fillRect(0, 0, w, h);

  const floors = 8;
  const fh = h / floors;
  let seed = accentHex ? 9123 : 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    // Concrete spandrel band
    ctx.fillStyle = accentHex && (f === 1 || f === 5) ? accentHex : f % 2 === 0 ? '#e6ecf2' : '#d8e2eb';
    ctx.fillRect(0, y, w, fh * 0.44);

    // Subtle cornice shadow
    ctx.fillStyle = 'rgba(70, 92, 118, 0.25)';
    ctx.fillRect(0, y + fh * 0.41, w, fh * 0.04);

    // Continuous dark blue-slate window ribbon
    const winY = y + fh * 0.45;
    const winH = fh * 0.50;
    const grad = ctx.createLinearGradient(0, winY, 0, winY + winH);
    grad.addColorStop(0, '#3a6282');
    grad.addColorStop(0.45, '#5f8eb0');
    grad.addColorStop(1, '#26445d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, winY, w, winH);

    // Window pane variations & vertical mullions
    const panes = 16;
    const pw = w / panes;
    for (let p = 0; p < panes; p++) {
      const r = rand();
      if (r > 0.72) {
        ctx.fillStyle = 'rgba(210, 236, 255, 0.24)';
        ctx.fillRect(p * pw + 2, winY + 2, pw - 4, winH - 4);
      } else if (r < 0.22) {
        ctx.fillStyle = 'rgba(20, 38, 56, 0.30)';
        ctx.fillRect(p * pw + 2, winY + 2, pw - 4, winH - 4);
      }
      ctx.fillStyle = '#c9d5e0';
      ctx.fillRect(p * pw, winY, 3, winH);
    }
  }

  return configureRepeat(new THREE.CanvasTexture(c), 1, 1, true);
}

/** Reflective blue-tinted glass skyscraper curtain wall */
function createGlassTowerTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const [c, ctx] = makeCanvas(w, h);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#7ebee8');
  grad.addColorStop(0.35, '#4c88b8');
  grad.addColorStop(0.7, '#2d6291');
  grad.addColorStop(1, '#79bce8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  let seed = 777;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cols = 12;
  const rows = 16;
  const cw = w / cols;
  const rh = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const v = rand();
      if (v > 0.72) {
        ctx.fillStyle = 'rgba(235, 248, 255, 0.28)';
      } else if (v < 0.28) {
        ctx.fillStyle = 'rgba(18, 52, 84, 0.28)';
      } else {
        continue;
      }
      ctx.fillRect(col * cw + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }

  // Diagonal sky reflection sheen
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(w * 0.12, 0);
  ctx.lineTo(w * 0.36, 0);
  ctx.lineTo(w * 0.08, h);
  ctx.lineTo(-w * 0.12, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crisp curtain-wall mullions
  ctx.fillStyle = 'rgba(215, 236, 252, 0.42)';
  for (let col = 0; col <= cols; col++) {
    ctx.fillRect(col * cw - 1, 0, 2, h);
  }
  ctx.fillStyle = 'rgba(26, 56, 86, 0.48)';
  for (let r = 0; r <= rows; r++) {
    ctx.fillRect(0, r * rh - 1, w, 3);
  }

  return configureRepeat(new THREE.CanvasTexture(c), 1, 1, true);
}

/** Red wall-run billboard texture with bold directional chevrons */
function createWallRunTexture(direction: 1 | -1): THREE.CanvasTexture {
  const w = 1024;
  const h = 384;
  const [c, ctx] = makeCanvas(w, h);

  // Bold runner-vision red base
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f52b2b');
  grad.addColorStop(0.5, '#e61818');
  grad.addColorStop(1, '#b80f0f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal architectural groove lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let y = 24; y < h; y += 36) {
    ctx.fillRect(0, y, w, 2);
  }

  // Crisp white top and bottom stripes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 14, w, 12);
  ctx.fillRect(0, h - 26, w, 12);

  // Forward-pointing speed chevrons
  ctx.save();
  if (direction === -1) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
  ctx.lineWidth = 24;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  for (let x = 90; x < w; x += 190) {
    ctx.beginPath();
    ctx.moveTo(x - 42, h * 0.25);
    ctx.lineTo(x + 34, h * 0.5);
    ctx.lineTo(x - 42, h * 0.75);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Subtle white & red floor runner chevron strip */
function createChevronStripTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const [c, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#e61c1c';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 26;
  for (let y = 64; y < h + 128; y += 128) {
    ctx.beginPath();
    ctx.moveTo(36, y + 48);
    ctx.lineTo(w * 0.5, y - 16);
    ctx.lineTo(w - 36, y + 48);
    ctx.stroke();
  }

  return configureRepeat(new THREE.CanvasTexture(c), 1, 1, true);
}

/** Clean futuristic billboard texture (orange/white or blue/white, like references) */
function createBillboardTexture(variant: 'orange' | 'blue'): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const [c, ctx] = makeCanvas(w, h);

  if (variant === 'orange') {
    ctx.fillStyle = '#f26b1d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, 138);
    ctx.fillStyle = '#f26b1d';
    ctx.font = 'bold 54px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SKYLINE', 36, 86);
    ctx.fillStyle = '#1f2d3d';
    ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText('ELEVATED LIVING', 38, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    ctx.fillText('FLOW // DISTRICT 04', 36, 208);
    // Decorative diagonal stripes
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(380 + i * 24, 152, 12, 82);
    }
  } else {
    ctx.fillStyle = '#1864ab';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#74c0fc';
    ctx.fillRect(0, 170, w, 86);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(310, 48);
    ctx.lineTo(390, 48);
    ctx.lineTo(360, 148);
    ctx.lineTo(280, 148);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 62px "Segoe UI", Arial, sans-serif';
    ctx.fillText('AERO', 36, 118);
    ctx.fillStyle = '#0b3559';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText('TRANSIT // GLASS CORE', 36, 224);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Finish gate striped banner texture */
function createFinishBannerTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const [c, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#e81717';
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal stripes
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let x = -256; x < w + 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 28, 0);
    ctx.lineTo(x - 64, h);
    ctx.lineTo(x - 92, h);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, 16);
  ctx.fillRect(0, h - 16, w, 16);
  ctx.font = '800 108px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', w * 0.5, h * 0.54);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Bright cyan-blue sky dome with glowing sun & soft procedural clouds */
export function createSkyDome(): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(950, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.42, 0.56, -0.71).normalize() },
      uZenithColor: { value: new THREE.Color('#1e88e5') },
      uMidColor: { value: new THREE.Color('#69c2fa') },
      uHorizonColor: { value: new THREE.Color('#e6f5ff') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        sky = mix(sky, uZenithColor, smoothstep(0.22, 0.92, h));

        // Soft cloud layer above horizon
        if (dir.y > 0.02) {
          vec2 uv = dir.xz / (dir.y + 0.22) * 1.45;
          float c = fbm(uv + vec2(2.4, -1.7));
          float cloud = smoothstep(0.50, 0.78, c) * smoothstep(0.02, 0.22, dir.y) * (1.0 - smoothstep(0.62, 0.95, dir.y));
          sky = mix(sky, vec3(0.97, 0.99, 1.0), cloud * 0.72);
        }

        // Crisp sun glow and halo
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        sky += vec3(1.0, 0.97, 0.90) * pow(sunAmt, 14.0) * 0.28;
        sky += vec3(1.0, 0.99, 0.95) * pow(sunAmt, 380.0) * 1.15;

        // Subtle below-horizon fade to clean mist
        if (dir.y < 0.0) {
          sky = mix(uHorizonColor, vec3(0.76, 0.88, 0.96), clamp(-dir.y * 4.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.frustumCulled = false;
  return mesh;
}

export interface MaterialLibrary {
  rooftopWhite: THREE.MeshStandardMaterial;
  rooftopTrim: THREE.MeshStandardMaterial;
  buildingConcrete: THREE.MeshStandardMaterial;
  parapetDark: THREE.MeshStandardMaterial;
  metalLight: THREE.MeshStandardMaterial;
  metalDark: THREE.MeshStandardMaterial;
  grate: THREE.MeshStandardMaterial;
  runnerRed: THREE.MeshStandardMaterial;
  runnerRedGlow: THREE.MeshStandardMaterial;
  ziplineCable: THREE.MeshStandardMaterial;
  runnerOrange: THREE.MeshStandardMaterial;
  railing: THREE.MeshStandardMaterial;
  glassTower: THREE.MeshStandardMaterial;
  glassBluePanel: THREE.MeshStandardMaterial;
  officeNeutral: THREE.MeshStandardMaterial;
  officeOrangeBand: THREE.MeshStandardMaterial;
  wallRunRight: THREE.MeshStandardMaterial;
  wallRunLeft: THREE.MeshStandardMaterial;
  chevronStrip: THREE.MeshStandardMaterial;
  billboardOrange: THREE.MeshBasicMaterial;
  billboardBlue: THREE.MeshBasicMaterial;
  finishBanner: THREE.MeshBasicMaterial;
  checkpointIdle: THREE.MeshStandardMaterial;
  checkpointActive: THREE.MeshStandardMaterial;
  flagOrange: THREE.MeshStandardMaterial;
  flagRed: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createDaylightEnvTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1e8be8');
  grad.addColorStop(0.32, '#79c8fc');
  grad.addColorStop(0.50, '#eef8ff');
  grad.addColorStop(0.58, '#c5dcef');
  grad.addColorStop(1.0, '#82a7c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Bright sun spot for crisp glass highlights
  const sun = ctx.createRadialGradient(340, 72, 4, 340, 72, 76);
  sun.addColorStop(0, 'rgba(255,255,248,0.95)');
  sun.addColorStop(0.35, 'rgba(255,250,235,0.45)');
  sun.addColorStop(1, 'rgba(255,250,235,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createMaterialLibrary(): MaterialLibrary {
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

  const concrete = createConcreteTextures();
  trackTex(concrete.map);
  trackTex(concrete.roughnessMap);

  const grateTex = trackTex(createGrateTexture());
  const officeTex = trackTex(createOfficeFacadeTexture(null));
  const officeOrangeTex = trackTex(createOfficeFacadeTexture('#eb6f1c'));
  const glassTex = trackTex(createGlassTowerTexture());
  const wallRightTex = trackTex(createWallRunTexture(1));
  const wallLeftTex = trackTex(createWallRunTexture(-1));
  const chevronTex = trackTex(createChevronStripTexture());
  const billboardOrangeTex = trackTex(createBillboardTexture('orange'));
  const billboardBlueTex = trackTex(createBillboardTexture('blue'));
  const finishBannerTex = trackTex(createFinishBannerTexture());

  const lib: MaterialLibrary = {
    rooftopWhite: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f7f9fc',
        map: concrete.map,
        roughnessMap: concrete.roughnessMap,
        roughness: 0.78,
        metalness: 0.04,
      }),
    ),
    rooftopTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#cfd8e3',
        roughness: 0.65,
        metalness: 0.12,
      }),
    ),
    buildingConcrete: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e6edf4',
        roughness: 0.85,
        metalness: 0.05,
      }),
    ),
    parapetDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#506070',
        roughness: 0.52,
        metalness: 0.35,
      }),
    ),
    metalLight: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#c8d2dc',
        roughness: 0.42,
        metalness: 0.45,
      }),
    ),
    metalDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#323e4a',
        roughness: 0.48,
        metalness: 0.55,
      }),
    ),
    grate: trackMat(
      new THREE.MeshStandardMaterial({
        map: grateTex,
        roughness: 0.38,
        metalness: 0.45,
      }),
    ),
    runnerRed: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#eb1a1a',
        roughness: 0.36,
        metalness: 0.16,
        emissive: '#380303',
        emissiveIntensity: 0.25,
      }),
    ),
    runnerRedGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ff2424',
        emissive: '#ff1e1e',
        emissiveIntensity: 0.7,
        roughness: 0.25,
        metalness: 0.1,
      }),
    ),
    ziplineCable: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f52020',
        emissive: '#6e0505',
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.6,
      }),
    ),
    runnerOrange: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f26b1d',
        roughness: 0.45,
        metalness: 0.1,
      }),
    ),
    railing: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#dde5ed',
        roughness: 0.35,
        metalness: 0.55,
      }),
    ),
    glassTower: trackMat(
      new THREE.MeshStandardMaterial({
        map: glassTex,
        color: '#e8f6ff',
        roughness: 0.16,
        metalness: 0.48,
        envMapIntensity: 1.35,
      }),
    ),
    glassBluePanel: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#73b9eb',
        roughness: 0.12,
        metalness: 0.5,
        transparent: true,
        opacity: 0.62,
      }),
    ),
    officeNeutral: trackMat(
      new THREE.MeshStandardMaterial({
        map: officeTex,
        color: '#f7fafd',
        roughness: 0.62,
        metalness: 0.1,
        envMapIntensity: 0.8,
      }),
    ),
    officeOrangeBand: trackMat(
      new THREE.MeshStandardMaterial({
        map: officeOrangeTex,
        color: '#f7fafd',
        roughness: 0.62,
        metalness: 0.1,
        envMapIntensity: 0.8,
      }),
    ),
    wallRunRight: trackMat(
      new THREE.MeshStandardMaterial({
        map: wallRightTex,
        roughness: 0.36,
        metalness: 0.14,
        emissive: '#2e0202',
        emissiveIntensity: 0.22,
      }),
    ),
    wallRunLeft: trackMat(
      new THREE.MeshStandardMaterial({
        map: wallLeftTex,
        roughness: 0.36,
        metalness: 0.14,
        emissive: '#2e0202',
        emissiveIntensity: 0.22,
      }),
    ),
    chevronStrip: trackMat(
      new THREE.MeshStandardMaterial({
        map: chevronTex,
        roughness: 0.44,
        metalness: 0.08,
        emissive: '#240202',
        emissiveIntensity: 0.16,
      }),
    ),
    billboardOrange: trackMat(
      new THREE.MeshBasicMaterial({ map: billboardOrangeTex }),
    ),
    billboardBlue: trackMat(
      new THREE.MeshBasicMaterial({ map: billboardBlueTex }),
    ),
    finishBanner: trackMat(
      new THREE.MeshBasicMaterial({ map: finishBannerTex, side: THREE.DoubleSide }),
    ),
    checkpointIdle: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ff2b2b',
        emissiveIntensity: 0.55,
        roughness: 0.25,
      }),
    ),
    checkpointActive: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#d4f5ff',
        emissive: '#00a8ff',
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
    ),
    flagOrange: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f2651d',
        roughness: 0.85,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
    flagRed: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ee1d1d',
        roughness: 0.82,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  return lib;
}
